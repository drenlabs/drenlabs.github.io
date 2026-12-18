// The four exhibits run in the page. No model, filesystem or device access.
(() => {
  const story = document.querySelector('#inside');
  if (!story) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const svg = 'http://www.w3.org/2000/svg';

  // Give the visitor control on approach. Retain their edits if they interact.
  function tour(stage, frames) {
    let visible = false, touched = false, hovering = false, timer, index = 0;
    const cursor = document.createElement('span');
    cursor.className = 'demo-pointer';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<svg viewBox="0 0 24 28"><path d="M2 2 21 15l-8 .9 4 8-4.2 1.9-3.9-8.4L2 23Z"/></svg>';
    stage.append(cursor);
    function point(el, y = .5) {
      const host = stage.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      cursor.style.left = 100 * (box.left + box.width * .54 - host.left) / host.width + '%';
      cursor.style.top = 100 * (box.top + box.height * y - host.top) / host.height + '%';
      cursor.classList.add('travel');
    }
    function advance() {
      const [delay, action] = frames[index];
      timer = setTimeout(() => {
        action(point, cursor);
        index = (index + 1) % frames.length;
        advance();
      }, delay);
    }
    function sync() {
      clearTimeout(timer);
      const run = visible && !touched && !hovering && !document.hidden && !calm.matches;
      stage.classList.toggle('playing', run);
      if (run) advance();
      else cursor.classList.remove('travel');
    }
    const claim = () => { touched = true; sync(); };
    stage.addEventListener('pointerenter', () => { hovering = true; sync(); });
    stage.addEventListener('pointerleave', () => { hovering = false; sync(); });
    stage.addEventListener('pointerdown', claim, {once:true});
    stage.addEventListener('focusin', claim, {once:true});
    stage.addEventListener('click', event => { if (event.isTrusted) claim(); });
    stage.querySelector('.tool-list')?.addEventListener('scroll', claim, {once:true, passive:true});
    calm.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      visible = entry.intersectionRatio >= .36;
      sync();
    }, {threshold:[0,.36]}).observe(stage);
  }

  function tools(stage) {
    const names = ['Search documents', 'Inspect model', 'Dataset quality', 'Preview dataset split',
      'Inspect dataset', 'Calculator', 'Inspect JSON', 'Model files', 'Training preflight',
      'Current recipe', 'Estimate training work', 'GPU inventory'];
    const list = stage.querySelector('.tool-list');
    const search = stage.querySelector('input[type=search]');
    const count = stage.querySelector('.tool-count');
    const switches = names.map((name, i) => {
      const row = document.createElement('label');
      const control = document.createElement('input');
      control.type = 'checkbox';
      control.setAttribute('role', 'switch');
      control.checked = i === 0 || i === 1;
      row.append(name, control);
      list.append(row);
      return control;
    });
    const empty = document.createElement('span');
    empty.className = 'no-tools';
    empty.textContent = 'No matching tools';
    empty.hidden = true;
    list.append(empty);
    function update() {
      count.textContent = switches.filter(control => control.checked).length + ' of ' + names.length + ' selected';
    }
    function toggle(i) {
      switches[i].checked = !switches[i].checked;
      update();
    }
    list.addEventListener('change', update);
    search.addEventListener('input', () => {
      const query = search.value.trim().toLowerCase();
      switches.forEach((control, i) => {
        control.parentElement.hidden = !names[i].toLowerCase().includes(query);
      });
      empty.hidden = switches.some(control => !control.parentElement.hidden);
      list.scrollTop = 0;
    });
    update();
    tour(stage, [
      [950, point => point(switches[2])], [850, () => toggle(2)],
      [800, point => point(switches[3])], [910, () => toggle(3)],
      [2900, () => toggle(3)], [540, point => point(switches[2])],
      [870, () => toggle(2)], [740, (_, cursor) => cursor.classList.remove('travel')]
    ]);
  }

  function swarm(stage) {
    const root = stage.querySelector('.team');
    const diagram = root.querySelector('.workflow');
    const detail = root.querySelector('.role-detail');
    const rail = root.querySelector('.glass-rail');
    const workflows = [
      [
        ['Planner', 'The planner drafts a response to your request.'],
        ['Critic', 'The critic reviews the draft for gaps and errors.'],
        ['Editor', 'The editor uses the draft and the critique to write the final answer.']
      ], [
        ['Analyst', 'The analyst works through your request independently.'],
        ['Critic', 'The critic looks for pitfalls without seeing the analyst’s reply.'],
        ['Editor', 'The editor waits for both replies and reconciles them.']
      ]
    ];
    diagram.querySelectorAll('path').forEach(path => {
      const signal = path.cloneNode();
      signal.classList.add('signal');
      path.after(signal);
    });
    let mode = 1;
    function select(i) {
      agents.forEach((node, j) => node.setAttribute('aria-pressed', String(i === j)));
      detail.textContent = workflows[mode][i][1];
    }
    const agents = workflows[0].map((_, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.innerHTML = '<svg viewBox="0 0 256 256" aria-hidden="true"><path fill-rule="evenodd" d="M24 45H145C194 45 232 79 232 125C232 174 193 211 143 211H24L45 183H141C177 183 202 158 202 126C202 95 177 74 143 74H49ZM26 114H174L155 140H26ZM133 121H137L129 132H125ZM143 121H147L139 132H135Z"/></svg><span></span>';
      button.addEventListener('click', () => select(i));
      diagram.append(button);
      return button;
    });
    glassSelector(rail, ['Sequential','Concurrent'], i => {
      mode = i;
      root.dataset.mode = i ? 'parallel' : 'serial';
      agents.forEach((button, j) => { button.lastElementChild.textContent = workflows[i][j][0]; });
      select(0);
    }, 1);
    const tabs = rail.querySelectorAll('button');
    tour(stage, [0,1].flatMap(i => [
      [2300, () => select(1)], [2700, () => select(2)],
      [2400, point => point(tabs[i])], [900, () => tabs[i].click()],
      [540, (_, cursor) => cursor.classList.remove('travel')]
    ]));
  }

  function insights(stage) {
    const stack = stage.querySelector('.layer-stack');
    const panel = stage.querySelector('.shapes');
    const label = stage.querySelector('.layer-picker span');
    const [prev, next] = stage.querySelectorAll('.layer-picker button');
    // Per-layer root mean square of the 2,560 BF16 input_layernorm weights
    // measured on the same Qwen3-4B-Instruct-2507-bnb-4bit checkpoint.
    const normRms = [
      .02541,.04198,.07175,.08783,.12256,.12623,.17625,.23950,.30730,.31119,.42530,.30459,
      .33064,.29848,.41456,.43964,.63509,.58541,.62314,.76337,.69495,.76198,1.01591,.94373,
      1.09495,1.04767,1.29203,1.41434,1.37781,1.88546,2.29768,2.61166,3.23802,4.65747,4.70915,4.09225
    ];
    const layers = Array.from({length:36}, () => ({}));
    for (const [name, , , bytes, logical] of drenTensors) {
      const hit = name.match(/^model\.layers\.(\d+)\.self_attn\.([qkvo])_proj\.weight$/);
      if (hit) layers[Number(hit[1])][hit[2]] = {bytes, logical};
    }
    stack.innerHTML = `<svg viewBox="0 0 245 348">
      <defs>
        <linearGradient id="wafer" x1="0" x2="1" y1="0" y2=".5">
          <stop stop-color="#fcbaff"/><stop offset=".26" stop-color="#8145ff"/>
          <stop offset=".63" stop-color="#3b1e96"/><stop offset="1" stop-color="#e780ff"/>
        </linearGradient>
        <linearGradient id="wafer-lit" x1="0" y1="0" x2=".95" y2=".1">
          <stop stop-color="#fff0ff"/><stop offset=".29" stop-color="#ff44b5"/>
          <stop offset=".85" stop-color="#f993ff"/><stop offset="1" stop-color="#fff"/>
        </linearGradient>
        <pattern id="core" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="matrix(1 .38 -1 .38 0 0)">
          <path stroke="#ffdfff" stroke-width=".65" d="M0 8V0H8"/>
        </pattern>
        <path id="die" d="M122 0 230 41 122 82 14 41Z"/>
        <g id="sheet">
          <path d="M14 41v4l108 41 108-41v-4l-108 41Z" fill="#19064d" stroke="#ae70fa"/>
          <use href="#die" fill="url(#wafer)" stroke="#e7ccff"/>
          <use href="#die" fill="url(#core)" stroke="none"/>
        </g>
      </defs>
    </svg>`;
    const drawing = stack.querySelector('svg');
    const sheets = layers.map((_, i) => {
      const sheet = document.createElementNS(svg, 'g');
      sheet.classList.add('plate');
      sheet.innerHTML = '<use href="#sheet"/><use href="#die" fill="url(#wafer-lit)" stroke="white" class="lit"/>';
      drawing.append(sheet);
      return sheet;
    });
    const projections = {q:'Query',k:'Key',v:'Value',o:'Output'};
    let current;
    function show(layer) {
      if (layer === current) return;
      current = layer;
      label.setAttribute('aria-live', stage.matches(':focus-within') ? 'polite' : 'off');
      label.textContent = 'Layer ' + layer;
      sheets.forEach((sheet, i) => {
        const gap = Math.sign(layer - i) * 26;
        sheet.style.transform = 'translateY(' + (131 + (17.5 - i) * 5.85 + gap) + 'px)';
        sheet.style.opacity = i === layer ? 1 : .24 + .27 * (i / 35);
        sheet.lastElementChild.style.opacity = i === layer ? 1 : 0;
      });
      const weights = layers[layer];
      panel.innerHTML = Object.entries(projections).map(([name, caption]) =>
        '<div><dt>' + caption + '</dt><dd>' + weights[name].logical.join(' × ') + '</dd></div>').join('');
      const total = Object.values(weights).reduce((sum, tensor) => sum + tensor.bytes, 0);
      panel.insertAdjacentHTML('beforeend', '<div class="size"><dt>Packed weights</dt><dd>' +
        (total / 2**20).toFixed(2) + ' MiB</dd></div>' +
        '<div class="payload"><dt title="Root mean square of input normalization weights">Input norm RMS</dt><dd>' +
        normRms[layer].toFixed(5) + '</dd></div>');
    }
    function inspect(event) {
      const bounds = stack.getBoundingClientRect();
      const pos = (event.clientY - bounds.top) / bounds.height;
      show(Math.max(0, Math.min(35, 35 - Math.floor((pos - .11) * 36 / .78))));
    }
    stack.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') inspect(e); });
    stack.addEventListener('click', inspect);
    prev.addEventListener('click', () => show((current + 35) % 36));
    next.addEventListener('click', () => show((current + 1) % 36));
    show(15);
    tour(stage, [22,27,28,18,9,15].map((i,j) => [[2200,1100,690,2800,1480,1590][j], () => show(i)]));
  }

  function experiments(stage) {
    // DREN worker, benchmarks/results/training-gpu-2026-11-17.json, first trial.
    // Validation was measured twice, so only training has per-step points.
    const data = [
      [3.832395315170288,3.8577358722686768,3.7851474285125732,3.8386144638061523,3.760453224182129,3.683093786239624],
      [3.997769355773926,3.8506906032562256]
    ];
    const plot = stage.querySelector('.loss-plot');
    const value = stage.querySelector('.loss-reading');
    const caption = stage.querySelector('.step-reading');
    const rail = stage.querySelector('.glass-rail');
    let points, index;
    const clamp = n => Math.min(1,Math.max(0,n));
    const label = i => index ? ['Before','After'][i] : 'Step ' + (i + 1);
    function select(i) {
      value.textContent = 'Loss ' + data[index][i].toFixed(4);
      caption.textContent = label(i);
      points.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    }
    function draw(mode) {
      index = mode;
      const range = mode ? [3.8,3.9,4] : [3.65,3.75,3.85];
      const x = i => (mode ? .17 + .66*i : .04 + .184*i);
      const y = v => (.025 + range[2] - v) / .25;
      const coords = data[mode].map((v,i) => [600*x(i),200*y(v)]);
      const curve = 'M' + coords.join(' L');
      const fill = curve + ' V200 H' + coords[0][0] + ' Z';
      plot.innerHTML = range.map(v => `<div class="tick" style="top:${100*y(v)}%"><span>${v.toFixed(2)}</span></div>`).join('') +
        `<svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="loss-color"><stop stop-color="#ff72cb"/><stop offset=".55" stop-color="#ffbeee"/><stop offset="1" stop-color="#aa84ff"/></linearGradient>
            <linearGradient id="loss-fill" x1="0" x2="0" y1="0" y2="1">
              <stop stop-color="#ee75ff" stop-opacity=".4"/><stop offset="1" stop-color="#bc5aff" stop-opacity=".01"/>
            </linearGradient>
          </defs>
          <path class="fill" d="${fill}"/><path class="curve" d="${curve}"/>
        </svg>`;
      points = data[mode].map((v,i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = mode ? label(i) : i + 1;
        b.setAttribute('aria-label', label(i) + ', loss ' + v.toFixed(6));
        b.style.left = x(i)*100 + '%';
        b.style.setProperty('--y', 'calc((100% - 2.2em) * ' + y(v) + ')');
        b.addEventListener('click', () => select(i));
        b.addEventListener('focus', () => select(i));
        plot.append(b);
        return b;
      });
      select(points.length - 1);
    }
    plot.addEventListener('pointermove', event => {
      const box = plot.getBoundingClientRect();
      const p = (event.clientX - box.left) / box.width;
      select(index ? Number(p > .5) : Math.round(5 * clamp((p - .04)/.92)));
    });
    glassSelector(rail, ['Training','Validation'], draw);
    tour(stage, data[0].map((_, i) => [i === 0 ? 2700 : 1150, () => { if (!index) select(i); }]));
  }

  for (const [id, init] of Object.entries({harness:tools, swarm, 'model-insights':insights, experiments})) {
    const stage = story.querySelector('#' + id + ' .stage');
    stage.hidden = false;
    init(stage);
  }
})();
