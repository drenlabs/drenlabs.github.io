// Keep the archive names and SHA-256 pins in sync with downloads/SHA256SUMS.txt.
(() => {
  const mount = document.querySelector('#terminal-install');
  if (!mount) return;
  const commands = {
    windows: `& {
  $ErrorActionPreference = 'Stop'
  $name = 'DREN-2.68.33-windows-x64'
  $dir = Join-Path $env:LOCALAPPDATA $name
  if (Test-Path -LiteralPath $dir) { throw "Folder already exists at $dir" }
  $zip = Join-Path $env:TEMP "$([guid]::NewGuid()).zip"
  try {
    Invoke-WebRequest -UseBasicParsing "https://github.com/drenlabs/drenlabs.github.io/releases/download/v2.68.33-beta.1/$name.zip" -OutFile $zip
    $hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
    if ($hash -ne '322bb014a26a4fa3c924221a9f5ef7463ff4a05ca7ed7602fedb291d3543f9ae') { throw 'Checksum mismatch' }
    Expand-Archive -LiteralPath $zip -DestinationPath $env:LOCALAPPDATA
  } finally {
    if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip }
  }
  & (Join-Path $dir 'DREN.cmd')
}`,
    macos: `(
  set -eu
  name=DREN-2.68.33-macos
  url="https://github.com/drenlabs/drenlabs.github.io/releases/download/v2.68.33-beta.1/$name.zip"
  dir=$(mktemp -d "\${TMPDIR:-/tmp}/dren.XXXXXXXX")
  cd "$dir"
  curl -fSL "$url" -o DREN.zip
  echo 'ce011f02cdf759c764e7af586ab4dd9f71f57fde7ca2e8f648bf49bd9cc7db59  DREN.zip' | shasum -a 256 -c -
  ditto -x -k DREN.zip .
  "./$name/Install DREN.command"
)`,
    linux: `(
  set -eu
  name=DREN-2.68.33-linux-x86_64
  url="https://github.com/drenlabs/drenlabs.github.io/releases/download/v2.68.33-beta.1/$name.tar.gz"
  dir="$HOME/.local/opt/$name"
  if [ -e "$dir" ]; then
    echo "Folder already exists at $dir"
    exit 1
  fi
  pkg=$(mktemp)
  trap 'rm -f "$pkg"' EXIT
  curl -fSL "$url" -o "$pkg"
  echo "f871026b44b9b65c6f9cd19988742e79d8101e2dec2399fdde6a43d17e8f18db  $pkg" | sha256sum -c -
  mkdir -p "$HOME/.local/opt"
  mkdir "$dir"
  tar -xzf "$pkg" -C "$dir" --strip-components=1
  cd "$dir"
  ./install-linux.sh
  ./run-linux.sh
)`,
  };
  const prerequisites = {
    apt: 'sudo apt update && sudo apt install python3 python3-venv python3-pip curl tar gzip coreutils libxcb-cursor0 libxcb-icccm4 libxcb-keysyms1 libxkbcommon-x11-0 libgl1 libnss3',
    fedora: 'sudo dnf install python3 python3-pip curl tar gzip coreutils xcb-util-cursor xcb-util-wm xcb-util-keysyms libxkbcommon-x11 libglvnd-glx nss',
    fedora45: 'sudo dnf install python3.14 curl tar gzip coreutils xcb-util-cursor xcb-util-wm xcb-util-keysyms libxkbcommon-x11 libglvnd-glx nss',
    pacman: 'sudo pacman -S --needed python python-pip curl tar gzip coreutils xcb-util-cursor xcb-util-wm xcb-util-keysyms libxkbcommon-x11 libglvnd nss',
    zypper: 'sudo zypper install python314 python314-pip python314-pip-wheel curl tar gzip coreutils libxcb-cursor0 libxcb-icccm4 libxcb-keysyms1 libxkbcommon-x11-0 libglvnd mozilla-nss',
  };
  const dialog = document.querySelector('#download-info');
  const guide = document.querySelector('#terminal');
  const copyIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M4 13H3a1 1 0 0 1-1-1V4a2 2 0 0 1 2-2h8a1 1 0 0 1 1 1v1"/></svg>';
  const block = (id, title) => `
    <div class="shell-block" id="${id}">
      <div class="shell-head">
        <strong>${title}</strong>
        <button type="button" class="shell-copy" aria-label="Copy ${title.toLowerCase()} command">${copyIcon}<span>Copy</span></button>
      </div>
      <pre tabindex="0" aria-label="${title} command"><code></code></pre>
      <div class="shell-status" role="status"></div>
    </div>`;
  // DREN's Obsidian selector. The lens moves independently of the selection,
  // so dragging across the grid never changes the command until release.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function glassTabs(rail, initial, change) {
    const tabs = Array.from(rail.querySelectorAll('button'));
    const lens = document.createElement('i');
    lens.setAttribute('aria-hidden', 'true');
    rail.prepend(lens);
    let selected = initial, gesture, animation;
    const columns = () => Math.round(rail.clientWidth / tabs[0].offsetWidth);
    function align(animate) {
      const button = tabs[selected];
      if (!button.offsetWidth) return;
      const x = button.offsetLeft, y = button.offsetTop;
      const current = animate && !reduced.matches ? new DOMMatrix(getComputedStyle(lens).transform) : null;
      animation?.cancel();
      lens.style.transform = `translate(${x}px,${y}px)`;
      if (!current) return;
      const dx = x - current.e, dy = y - current.f;
      if (!dx && !dy) return;
      // Give the leading edge a head start, then let the far edge catch up.
      const frames = [0, .25, .5, .75, 1].map(p => {
        const lead = Math.min(9, Math.abs(dx) * .07) * 4 * p * (1 - p);
        const left = current.e + dx * p + Math.sign(dx) * lead / 2;
        const top = current.f + dy * p;
        const width = 1 + (current.a - 1) * (1 - p) + lead / button.offsetWidth;
        return {transform:`translate(${left}px,${top}px) scaleX(${width})`};
      });
      animation = lens.animate(frames, {duration:190, easing:'cubic-bezier(.333,1,.667,1)'});
    }
    function select(index, initialize = false) {
      selected = index;
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-pressed', String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
      });
      align(!initialize);
      if (!initialize) change(tabs[index]);
    }
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => { if (i !== selected) select(i); });
      tab.addEventListener('keydown', e => {
        const cols = columns();
        const step = cols === tabs.length ? 1 : cols;
        const next = {ArrowLeft:i-1, ArrowRight:i+1, ArrowUp:i-step, ArrowDown:i+step,
                      Home:0, End:tabs.length-1}[e.key];
        if (next == null || gesture) return;
        e.preventDefault();
        select((next + tabs.length) % tabs.length);
        tabs[selected].focus({preventScroll:true});
      });
    });
    rail.addEventListener('pointerdown', e => {
      const tab = e.target.closest('button');
      if (!tab || gesture || e.button !== 0 || !e.isPrimary) return;
      rail.setPointerCapture(e.pointerId);
      gesture = {id:e.pointerId, tab, x:e.clientX, y:e.clientY};
    });
    const hit = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('button');
    rail.addEventListener('pointermove', e => {
      if (gesture?.id !== e.pointerId) return;
      const {tab} = gesture;
      const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
      if (!gesture.moving && Math.hypot(dx, dy) < 9) return;
      gesture.moving = true;
      animation?.cancel();
      const x = Math.max(0, Math.min(rail.clientWidth - tab.offsetWidth, tab.offsetLeft + dx));
      const y = Math.max(0, Math.min(rail.clientHeight - tab.offsetHeight, tab.offsetTop + dy));
      rail.classList.add('dragging');
      lens.style.transform = `translate(${x}px,${y}px)`;
      const over = hit(e);
      tabs.forEach(t => t.classList.toggle('under-lens', t === over));
    });
    function end(e, apply = false) {
      if (!gesture || (e.pointerId != null && gesture.id !== e.pointerId)) return;
      const id = gesture.id;
      gesture = null;
      if (rail.hasPointerCapture(id)) rail.releasePointerCapture(id);
      rail.classList.remove('dragging');
      tabs.forEach(t => t.classList.remove('under-lens'));
      const next = apply ? tabs.indexOf(hit(e)) : -1;
      if (next >= 0 && next !== selected) select(next);
      else align(true);
      if (next >= 0) tabs[selected].focus({preventScroll:true});
    }
    rail.addEventListener('pointerup', e => end(e, true));
    rail.addEventListener('pointercancel', end);
    rail.addEventListener('lostpointercapture', end);
    window.addEventListener('blur', end);
    window.addEventListener('keydown', e => {
      if (gesture && e.key === 'Escape') {
        e.preventDefault();
        end(e);
      }
    });
    new ResizeObserver(() => align(false)).observe(rail);
    select(initial, true);
    return select;
  }

  const systems = [
    ['windows', 'Windows', 'x64'],
    ['macos', 'macOS', 'Apple silicon'],
    ['linux', 'Linux', 'x86-64'],
  ];
  const distributions = [
    ['linux', 'Generic'],
    ['ubuntu', 'Ubuntu', '24.04 / 26.04', 'apt'],
    ['debian', 'Debian', '12 / 13', 'apt'],
    ['mint', 'Linux Mint', '22', 'apt'],
    ['pop', 'Pop!_OS', '24.04', 'apt'],
    ['zorin', 'Zorin OS', '18', 'apt'],
    ['fedora', 'Fedora', '43 / 44', 'fedora'],
    ['fedora45', 'Fedora', '45', 'fedora45'],
    ['arch', 'Arch Linux', '', 'pacman'],
    ['manjaro', 'Manjaro', '', 'pacman'],
    ['endeavour', 'EndeavourOS', '', 'pacman'],
    ['opensuse', 'openSUSE', 'Tumbleweed', 'zypper'],
  ];
  const options = list => list.map(([key, name, detail, deps]) => `
    <button type="button" value="${key}" data-deps="${deps || ''}">
      <span>${name}${detail ? ` <small>${detail}</small>` : ''}</span>
    </button>`).join('');
  mount.innerHTML = `
    <div id="terminal-platform" class="install-tabs" role="group" aria-label="Operating system">
      ${options(systems)}
    </div>
    <div id="terminal-distro" class="install-tabs" role="group" aria-label="Linux distribution" hidden>
      ${options(distributions)}
    </div>
    <p class="shell-guide"></p>
    <details class="shell-deps" hidden>
      <summary>Install missing packages</summary>
      <p>Optional. Review the package list before running this with administrator access.</p>
      ${block('shell-packages', 'Prerequisites')}
    </details>
    ${block('shell-main', 'Install')}`;
  const picker = mount.querySelector('#terminal-platform');
  const distros = mount.querySelector('#terminal-distro');
  const main = mount.querySelector('#shell-main');
  const deps = mount.querySelector('details');
  const hint = mount.querySelector('.shell-guide');
  const platform = navigator.userAgentData?.platform || navigator.platform || '';
  const defaultSystem = /Win/i.test(platform) ? 0 : /Mac/i.test(platform) ? 1 : 2;

  function reset(box) {
    clearTimeout(box.timer);
    box.querySelector('button span').textContent = 'Copy';
    box.querySelector('.shell-status').textContent = '';
    box.querySelector('pre').scrollTo(0, 0);
  }
  function showCommands() {
    const target = picker.querySelector('[aria-pressed=true]').value;
    distros.hidden = target !== 'linux';
    const family = distros.hidden ? '' : distros.querySelector('[aria-pressed=true]').dataset.deps;
    const python314 = family === 'fedora45' || family === 'zypper';
    const shell = {windows:'PowerShell',macos:'Terminal',linux:'Bash'}[target];
    const advice = {
      windows: 'Use 64-bit Python and the Python launcher.',
      macos: 'Use native arm64 Python on macOS 13 or later.',
      linux: 'Requires glibc 2.34 or newer.',
    };
    let message = advice[target];
    if (python314) message = 'Setup uses Python 3.14 on x86-64.';
    if (family === 'pacman') message = 'Check that python3 is version 3.11–3.14 first.';
    hint.textContent = message;
    deps.open = false;
    deps.hidden = !family;
    deps.querySelector('code').textContent = prerequisites[family] || '';
    main.querySelector('strong').textContent = 'Install with ' + shell;
    main.querySelector('code').textContent = python314
      ? commands.linux.replace('  ./install-linux.sh', '  DREN_SETUP_PYTHON=python3.14 ./install-linux.sh')
      : commands[target];
    mount.querySelectorAll('.shell-block').forEach(reset);
  }
  glassTabs(picker, defaultSystem, showCommands);
  glassTabs(distros, 0, showCommands);
  showCommands();

  for (const box of mount.querySelectorAll('.shell-block')) {
    const btn = box.querySelector('button');
    const code = box.querySelector('code');
    const status = box.querySelector('.shell-status');
    btn.addEventListener('click', async () => {
      const command = code.textContent;
      clearTimeout(box.timer);
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(command);
        if (code.textContent !== command) return;
        btn.querySelector('span').textContent = 'Copied';
        status.classList.add('confirmed');
        status.textContent = 'Command copied.';
        if (box === main) {
          const system = picker.querySelector('[aria-pressed=true]').value;
          document.dispatchEvent(new CustomEvent('dren:install-copy', {detail: system}));
        }
        box.timer = setTimeout(() => {
          btn.querySelector('span').textContent = 'Copy';
          status.textContent = '';
        }, 2400);
      } catch {
        if (code.textContent !== command) return;
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(code);
        selection.removeAllRanges();
        selection.addRange(range);
        status.classList.remove('confirmed');
        status.textContent = 'Copy the selected command with Ctrl+C or ⌘C.';
      }
    });
  }

  if (guide) {
    guide.hidden = false;
    document.querySelector('[data-terminal-link]').hidden = false;
    return;
  }
  if (!dialog?.showModal) return;
  const modes = dialog.querySelector('.install-modes');
  modes.hidden = false;
  const switchMode = glassTabs(modes, 0, button => {
    const useTerminal = button.getAttribute('aria-controls') === mount.id;
    dialog.querySelector('.platforms').hidden = useTerminal;
    mount.hidden = !useTerminal;
    dialog.scrollTop = 0;
  });
  dialog.addEventListener('close', () => {
    switchMode(0);
    if (location.hash === '#terminal') history.replaceState(null, '', location.pathname + location.search);
  });
  function openTerminal() {
    if (location.hash !== '#terminal') return;
    switchMode(1);
    if (!dialog.open) dialog.showModal();
  }
  window.addEventListener('hashchange', openTerminal);
  openTerminal();
})();

