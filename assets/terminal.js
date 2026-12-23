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
    Invoke-WebRequest -UseBasicParsing "https://drenlabs.github.io/downloads/$name.zip" -OutFile $zip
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
  url="https://drenlabs.github.io/downloads/$name.zip"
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
  url="https://drenlabs.github.io/downloads/$name.tar.gz"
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
  mount.innerHTML = `
    <label for="terminal-platform">System or Linux distribution</label>
    <div class="shell-picker">
      <select id="terminal-platform">
        <option value="windows">Windows x64</option>
        <option value="macos">macOS (Apple silicon)</option>
        <option value="linux">Linux x86-64</option>
        <optgroup label="Linux distributions">
          <option value="ubuntu" data-deps="apt">Ubuntu 24.04 / 26.04</option>
          <option value="debian" data-deps="apt">Debian 12 / 13</option>
          <option value="mint" data-deps="apt">Linux Mint 22</option>
          <option value="pop" data-deps="apt">Pop!_OS 24.04</option>
          <option value="zorin" data-deps="apt">Zorin OS 18</option>
          <option value="fedora" data-deps="fedora">Fedora 43 / 44</option>
          <option value="fedora45" data-deps="fedora45">Fedora 45</option>
          <option value="arch" data-deps="pacman">Arch Linux</option>
          <option value="manjaro" data-deps="pacman">Manjaro</option>
          <option value="endeavour" data-deps="pacman">EndeavourOS</option>
          <option value="opensuse" data-deps="zypper">openSUSE Tumbleweed</option>
        </optgroup>
      </select>
      <svg aria-hidden="true" viewBox="0 0 20 20"><path d="m5 8 5 5 5-5"/></svg>
    </div>
    <p class="shell-guide"></p>
    <details class="shell-deps" hidden>
      <summary>Install missing packages</summary>
      <p>Optional. Review the package list before running this with administrator access.</p>
      ${block('shell-packages', 'Prerequisites')}
    </details>
    ${block('shell-main', 'Install')}`;
  const picker = mount.querySelector('select');
  const main = mount.querySelector('#shell-main');
  const deps = mount.querySelector('details');
  const hint = mount.querySelector('.shell-guide');
  const platform = navigator.userAgentData?.platform || navigator.platform || '';
  picker.value = /Win/i.test(platform) ? 'windows' : /Mac/i.test(platform) ? 'macos' : 'linux';

  function reset(box) {
    clearTimeout(box.timer);
    box.querySelector('button span').textContent = 'Copy';
    box.querySelector('.shell-status').textContent = '';
    box.querySelector('pre').scrollTo(0, 0);
  }
  function showCommands() {
    const family = picker.selectedOptions[0].dataset.deps;
    const target = family ? 'linux' : picker.value;
    const python314 = family === 'fedora45' || family === 'zypper';
    const shell = {windows:'PowerShell',macos:'Terminal',linux:'Bash'}[target];
    const advice = {
      windows: 'Use 64-bit Python and the Python launcher.',
      macos: 'Use native arm64 Python on macOS 13 or later.',
      linux: 'Choose your distro above for package commands.',
    };
    let message = advice[target];
    if (family) message = 'Requires x86-64 and glibc 2.34 or newer.';
    if (python314) message = 'Setup uses Python 3.14 on x86-64.';
    if (family === 'pacman') message = 'Check that python3 is version 3.11–3.14 first.';
    hint.textContent = message + ' Paste the full block into ' + shell + '.';
    deps.open = false;
    deps.hidden = !family;
    deps.querySelector('code').textContent = prerequisites[family] || '';
    main.querySelector('strong').textContent = 'Install with ' + shell;
    main.querySelector('code').textContent = python314
      ? commands.linux.replace('  ./install-linux.sh', '  DREN_SETUP_PYTHON=python3.14 ./install-linux.sh')
      : commands[target];
    mount.querySelectorAll('.shell-block').forEach(reset);
  }
  picker.addEventListener('change', showCommands);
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
  const [files, terminal] = modes.querySelectorAll('button');
  function switchMode(useTerminal) {
    files.setAttribute('aria-pressed', String(!useTerminal));
    terminal.setAttribute('aria-pressed', String(useTerminal));
    dialog.querySelector('.platforms').hidden = useTerminal;
    mount.hidden = !useTerminal;
    dialog.scrollTop = 0;
  }
  modes.hidden = false;
  files.addEventListener('click', () => switchMode(false));
  terminal.addEventListener('click', () => switchMode(true));
  dialog.addEventListener('close', () => {
    switchMode(false);
    if (location.hash === '#terminal') history.replaceState(null, '', location.pathname + location.search);
  });
  function openTerminal() {
    if (location.hash !== '#terminal') return;
    switchMode(true);
    if (!dialog.open) dialog.showModal();
  }
  window.addEventListener('hashchange', openTerminal);
  openTerminal();
})();

