// These workspaces use local, read-only checkpoint metadata. No runtime or model download.
const {createDrenDemo, glassSelector} = (() => {
  const number = n => n.toLocaleString('en-US');
  const MiB = 2 ** 20, GiB = 2 ** 30;
  function size(bytes) {
    if (bytes >= GiB) return (bytes / GiB).toFixed(2) + ' GiB';
    if (bytes >= MiB) return (bytes / MiB).toFixed(2) + ' MiB';
    if (bytes >= 1024) return (bytes / 1024).toFixed(2) + ' KiB';
    return bytes + ' B';
  }
  const options = values => values.map(v => `<option>${v}</option>`).join('');
  const logo = '<img width="32" height="32" src="assets/dren-mark.svg" alt="">';
  const title = text => `<div class="app-title"><strong>${text}</strong>${logo}</div>`;
  const paths = [
    'M3 21V9m6 12V3m6 18V7m6 14V13',
    'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
    'M3 5h18M12 5v14M8 19h8',
  ];
  const icon = i => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[i]}"/></svg>`;

  // One continuous selector. The lens follows the hand while held and settles
  // onto a committed selection only when the gesture is released.
  function glassSelector(rail, labels, select, initial = 0) {
    rail.innerHTML = `<span class="selection-glass" aria-hidden="true"></span>` + labels.map((label, i) =>
      `<button type="button">${rail.classList.contains('inspector-nav') ? icon(i) : ''}<span>${label}</span></button>`).join('');
    const buttons = [...rail.querySelectorAll('button')];
    const lens = rail.firstElementChild;
    let selected = initial;
    let gesture, relax;
    const vertical = () => buttons[0].offsetTop !== buttons[1].offsetTop;
    const position = i => vertical() ? buttons[i].offsetTop : buttons[i].offsetLeft;
    function move(offset) {
      lens.style.transform = vertical() ? `translateY(${offset}px)` : `translateX(${offset}px)`;
    }
    function align() {
      lens.style.left = vertical() ? buttons[selected].offsetLeft + 'px' : '0';
      lens.style.top = vertical() ? '0' : buttons[selected].offsetTop + 'px';
      lens.style.width = buttons[selected].offsetWidth + 'px';
      lens.style.height = buttons[selected].offsetHeight + 'px';
      move(position(selected));
    }
    function commit(i) {
      selected = i;
      buttons.forEach((btn, index) => {
        btn.setAttribute('aria-pressed', String(index === i));
        btn.tabIndex = i === index ? 0 : -1;
      });
      align();
      select(i);
    }
    buttons.forEach((button, i) => {
      button.addEventListener('click', () => { if (selected !== i) commit(i); });
      button.addEventListener('keydown', e => {
        const delta = {ArrowUp:-1, ArrowLeft:-1, ArrowDown:1, ArrowRight:1}[e.key];
        if (!delta) return;
        e.preventDefault();
        commit((selected + delta + buttons.length) % buttons.length);
        buttons[selected].focus({preventScroll:true});
      });
    });
    function releaseStretch() {
      lens.style.removeProperty('--wide');
      lens.style.removeProperty('--tall');
    }
    function drag(e) {
      if (!gesture || gesture.id !== e.pointerId) return;
      const bounds = rail.getBoundingClientRect();
      const y = vertical();
      const coord = y ? (e.clientY - bounds.top) * rail.offsetHeight / bounds.height
                      : (e.clientX - bounds.left) * rail.offsetWidth / bounds.width;
      const span = y ? lens.offsetHeight : lens.offsetWidth;
      const end = position(buttons.length - 1);
      const offset = Math.max(position(0), Math.min(end, coord - span / 2));
      const length = end - position(0);
      if (length <= 0) return;
      const progress = (offset-position(0)) / length;
      const delta = offset - (gesture.previous ?? offset);
      const speed = Math.min(1, Math.abs(delta) / Math.max(8,e.timeStamp-gesture.time));
      move(offset);
      lens.style.setProperty('--shine', (22+progress*56)+'%');
      if (speed > .015) {
        const along = 1.045 + speed*.095, across = 1.12 - speed*.08;
        lens.style.setProperty('--wide', y ? across : along);
        lens.style.setProperty('--tall', y ? along : across);
        clearTimeout(relax);
        relax = setTimeout(releaseStretch,80);
      }
      gesture.previous = offset;
      gesture.time = e.timeStamp;
      gesture.next = Math.round((buttons.length-1)*progress);
      buttons.forEach((button,i) => button.classList.toggle('nearest', i === gesture.next));
    }
    function finish(e, cancelled) {
      if (!gesture || (e.pointerId != null && gesture.id !== e.pointerId)) return;
      const {id, next} = gesture;
      gesture = null;
      clearTimeout(relax);
      releaseStretch();
      lens.style.removeProperty('--shine');
      buttons.forEach(button => button.classList.remove('nearest'));
      rail.classList.remove('is-held');
      if (rail.hasPointerCapture(id)) rail.releasePointerCapture(id);
      if (!cancelled && next !== selected) commit(next);
      else align();
    }
    rail.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || gesture) return;
      gesture = {id:e.pointerId, next:selected, time:e.timeStamp};
      rail.setPointerCapture(e.pointerId);
      rail.classList.add('is-held');
      drag(e);
    });
    rail.addEventListener('pointermove', drag);
    rail.addEventListener('pointerup', e => finish(e, false));
    ['lostpointercapture','pointercancel'].forEach(name => rail.addEventListener(name, e => finish(e, true)));
    rail.addEventListener('demoexit', e => finish(e, true));
    window.addEventListener('blur', e => finish(e, true));
    new ResizeObserver(() => { if (rail.clientWidth) align(); }).observe(rail);
    commit(initial);
  }

  function inspector(app) {
    const sections = [
      ['Model identity', [
        ['Architecture', 'qwen3'], ['File format','SAFETENSORS'], ['Capabilities','Text, Tools'],
        ['Quantization','NF4'], ['Vocabulary entries','151,936'], ['License','apache-2.0']
      ]],
      ['Architecture', [
        ['Hidden size','2,560'], ['Feed-forward size','9,728'], ['Attention heads','32'],
        ['KV heads','8'], ['Head dimension','128'], ['RoPE base','5,000,000']
      ]],
      ['Tokenizer', [
        ['Tokenizer family','Qwen2Tokenizer'], ['Vocabulary entries','151,936'],
        ['End token','<|im_end|>'], ['End token ID','151,645'], ['Padding token','<|vision_pad|>'], ['Padding ID','151,654']
      ]]
    ];
    const stats = [['Parameters','4.02B'],['Storage','2.47 GiB'],['Layers','36'],['Max context','262,144']];
    app.innerHTML = `${title('Qwen3-4B')}
      <div class="app-panel app-stats">${stats.map(([label, value]) => `<div>${label}<b>${value}</b></div>`).join('')}</div>
      <div class="inspector-layout">
        <div class="app-panel workspace"><strong>Model insights</strong>
          <div class="glass-rail inspector-nav" role="group" aria-label="Model details"></div>
        </div>
        <div class="app-panel app-details" aria-live="polite"></div>
      </div>`;
    const details = app.querySelector('.app-details');
    glassSelector(app.querySelector('.glass-rail'), ['Overview','Architecture','Tokenizer'], i => {
      const [heading, rows] = sections[i];
      details.innerHTML = `<strong>${heading}</strong><dl>${rows.map(([key]) =>
        `<div><dt>${key}</dt><dd></dd></div>`).join('')}</dl>`;
      details.querySelectorAll('dd').forEach((dd, j) => dd.textContent = rows[j][1]);
    });
  }

  // Carry over values from the paused recording until the visitor makes
  // their own edits. Re-entering a demo then restores their work.
  function onTakeover(app, fps, sync) {
    function follow(event) { sync(Math.floor(event.detail * fps)); }
    app.addEventListener('demoenter', follow);
    const keep = () => app.removeEventListener('demoenter', follow);
    app.addEventListener('input', keep, {once:true});
    app.addEventListener('pointerdown', keep, {once:true});
    app.addEventListener('keydown', keep, {once:true});
  }

  function memory(app) {
    const weights = 2653133894;
    const bytesPerElement = {F16:2, Q8_0:1.0625, Q4_0:.5625};
    app.innerHTML = `<div class="app-panel planner">
      ${title('Memory planner')}
      <div class="app-fields">
        <label>Context tokens<input type="number" value="4096" min="256" max="262144" inputmode="numeric"></label>
        <label>KV-cache type<select>${options(Object.keys(bytesPerElement))}</select></label>
      </div>
      <div class="app-estimates" aria-live="polite">
        <div class="memory-bar" aria-hidden="true"><i></i></div>
        <div>Weight proxy<b>${size(weights)}</b></div>
        <div>Attention KV estimate<b class="kv"></b></div>
        <div>Combined estimate<b class="combined"></b></div>
      </div>
      <small>Qwen3-4B estimates exclude working buffers and runtime overhead.</small>
    </div>`;
    const tokens = app.querySelector('input[type=number]');
    const format = app.querySelector('select');
    let length = 4096;
    function calculate() {
      // K and V, 36 layers, 8 KV heads, 128 numbers per head.
      const kv = length * 2 * 36 * 8 * 128 * bytesPerElement[format.value];
      app.querySelector('.kv').textContent = size(kv);
      app.querySelector('.combined').textContent = size(kv + weights);
      app.querySelector('.memory-bar i').style.width = (100 * weights / (kv + weights)) + '%';
    }
    // Match the native spin box and popup at their recorded frame numbers.
    onTakeover(app, 50, frame => {
      const edits = [[0, 4096], [69, 327], [72, 3276], [76, 32768], [410, 409], [415, 4096]];
      length = edits.filter(([start]) => frame >= start).pop()[1];
      tokens.value = length;
      format.value = frame >= 207 && frame < 343 ? 'Q8_0' : 'F16';
      calculate();
    });
    tokens.addEventListener('input', () => {
      if (tokens.value && tokens.validity.valid) { length = tokens.valueAsNumber; calculate(); }
    });
    tokens.addEventListener('change', () => {
      length = tokens.value ? Math.max(256, Math.min(262144, Math.round(tokens.valueAsNumber))) : length;
      tokens.value = length;
      calculate();
    });
    format.addEventListener('change', calculate);
    calculate();
  }

  function tensors(app) {
    app.innerHTML = `${title('Tensors')}
      <div class="search-row">
        <input type="search" aria-label="Filter tensors by name" placeholder="Search e.g. q_proj" autocomplete="off" autocorrect="off" spellcheck="false">
        <select aria-label="Tensor data type"><option value="">All types</option>${options(['BF16','F32','U8'])}</select>
      </div>
      <small class="matches" aria-live="polite"></small>
      <div class="tensor-header"><span>Tensor</span><span>Type</span><span>Dimensions</span><span>Payload</span></div>
      <div class="tensor-list" tabindex="0" role="listbox" aria-label="Matching tensors"><div></div></div>
      <div class="app-panel tensor-detail" aria-live="polite"></div>`;
    const list = app.querySelector('.tensor-list');
    const rows = list.firstChild;
    const search = app.querySelector('input');
    const type = app.querySelector('select');
    const detail = app.querySelector('.tensor-detail');
    let matches, selected, height;
    const dims = shape => shape.join(' × ');
    // Keep just the visible rows and a small margin in the DOM.
    function draw() {
      const from = Math.max(0, Math.floor(list.scrollTop / height) - 4);
      const end = Math.min(matches.length, Math.ceil((list.scrollTop + list.clientHeight) / height) + 5);
      let html = '';
      for (let i = from; i < end; i++) {
        const [name, dtype, shape, bytes] = matches[i];
        const shortName = name.replace(/^model\.layers\.(\d+\.)(mlp\.|self_attn\.)?/, '<span class="tensor-prefix">model.layers.</span>$1<span class="tensor-prefix">$2</span>');
        html += `<div class="tensor-row${i % 2 ? ' even' : ''}" id="tensor-${i}" role="option"
          aria-selected="${i === selected}" aria-posinset="${i+1}" aria-setsize="${matches.length}"
          style="top:${i*height}px;height:${height}px" data-index="${i}">
          <span>${shortName}</span><span>${dtype}</span><span>${dims(shape)}</span><span>${size(bytes)}</span>
        </div>`;
      }
      rows.innerHTML = html;
      if (selected >= from && selected < end) list.setAttribute('aria-activedescendant', 'tensor-' + selected);
      else list.removeAttribute('aria-activedescendant');
    }
    function choose(i) {
      selected = i;
      if (!matches.length) {
        detail.textContent = 'No matching tensors';
      } else {
        const [name, dtype, shape, bytes, logical] = matches[i];
        detail.innerHTML = `<b>${name}</b><span>${logical ? 'Logical shape ' + dims(logical) : dims(shape)} in ${dtype} (${size(bytes)})</span>`;
        if (i * height < list.scrollTop) list.scrollTop = i * height;
        if ((i+1)*height > list.scrollTop + list.clientHeight) list.scrollTop = (i+1)*height - list.clientHeight;
      }
      draw();
    }
    function layout() {
      height = Math.max(30, Math.round(parseFloat(getComputedStyle(list).fontSize) * 2.65));
      rows.style.height = matches.length * height + 'px';
      draw();
    }
    function filter() {
      const query = search.value.toLowerCase().trim();
      matches = drenTensors.filter(([name,dtype]) =>
        (!type.value || type.value === dtype) && name.toLowerCase().includes(query));
      app.querySelector('.matches').textContent = `${matches.length === drenTensors.length ? '' : number(matches.length) + ' of '}${number(drenTensors.length)} tensors`;
      list.scrollTop = 0;
      layout();
      choose(0);
    }
    onTakeover(app, 30, frame => {
      const typed = [46, 56, 65, 69, 74, 78].filter(start => frame >= start).length;
      search.value = frame >= 256 ? '' : 'q_proj'.slice(0, typed);
      filter();
    });
    search.addEventListener('input', filter);
    type.addEventListener('change', filter);
    list.addEventListener('scroll', draw, {passive:true});
    list.addEventListener('click', e => {
      const row = e.target.closest('[data-index]');
      if (row) choose(+row.dataset.index);
    });
    list.addEventListener('keydown', e => {
      const page = Math.max(1, Math.floor(list.clientHeight / height));
      const i = {ArrowUp:selected-1, ArrowDown:selected+1, Home:0, End:matches.length-1,
        PageUp:selected-page, PageDown:selected+page}[e.key];
      if (i === undefined || !matches.length) return;
      e.preventDefault();
      choose(Math.max(0, Math.min(i, matches.length-1)));
    });
    filter();
    new ResizeObserver(layout).observe(list);
  }

  function tune(app) {
    const documents = [
      'A lens bends light as it passes between materials with different refractive indices.',
      'A shorter exposure records less motion blur from a moving subject.',
      'The aperture sets the diameter of the opening that admits light.',
      'A focal plane is the surface on which a lens brings light into focus.'
    ];
    const targets = ['q_proj','k_proj','v_proj','o_proj','gate_proj','up_proj','down_proj'];
    const factors = [6656,3584,3584,6656,12288,12288,12288];
    app.innerHTML = `${title('Model Workshop')}
      <div class="glass-rail tune-switch" role="group" aria-label="Fine-tuning panels"></div>
      <div class="tune-panels">
        <div class="app-panel sample-data">
          <strong>Training data</strong>
          <small>Separate documents with a blank line.</small>
          <textarea aria-label="Training samples" spellcheck="false" maxlength="10000"></textarea>
          <output class="validation"></output>
          <div class="sample-actions">
            <button class="app-action validate" type="button">Validate dataset</button>
            <button class="app-action restore" type="button">Reset</button>
          </div>
        </div>
        <div class="app-panel settings">
          <strong>Adapter settings</strong>
          <label class="rank">Rank<select>${options([4,8,16,32,64,128])}</select></label>
          <fieldset><legend>Target modules</legend><div class="target-grid">${targets.map(name =>
            `<label><input type="checkbox" checked>${name}</label>`).join('')}</div></fieldset>
          <div class="blocks">
            <label>First block<input type="number" min="0" max="35" value="0" inputmode="numeric"></label>
            <label>Last block<input type="number" min="0" max="35" value="35" inputmode="numeric"></label>
          </div>
          <output class="adapter-count"></output>
        </div>
      </div>`;
    const text = app.querySelector('textarea');
    const status = app.querySelector('.validation');
    const rank = app.querySelector('select');
    const checks = [...app.querySelectorAll('[type=checkbox]')];
    const [first, last] = app.querySelectorAll('[type=number]');
    const out = app.querySelector('.adapter-count');
    rank.value = '16';
    function validate() {
      const samples = text.value.trim().split(/\n\s*\n/).filter(Boolean);
      const chars = samples.reduce((n,s) => n + [...s].length, 0);
      status.textContent = samples.length
        ? `${number(chars)} character${chars === 1 ? '' : 's'} across ${samples.length} document${samples.length === 1 ? '' : 's'}`
        : 'Enter at least one document.';
    }
    function reset() {
      text.value = documents.join('\n\n');
      text.scrollTop = 0;
      validate();
    }
    text.addEventListener('input', () => status.textContent = 'Changes not yet validated');
    app.querySelector('.validate').addEventListener('click', validate);
    app.querySelector('.restore').addEventListener('click', reset);
    function estimate() {
      const lo = first.valueAsNumber, hi = last.valueAsNumber;
      if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < 0 || hi > 35 || lo > hi) {
        out.textContent = 'Choose a block range from 0 to 35.';
        return;
      }
      // The two low-rank matrices add rank × (input + output) weights per target.
      const perRank = checks.reduce((n,box,i) => n + (box.checked ? factors[i] : 0),0);
      const count = perRank * Number(rank.value) * (hi - lo + 1);
      out.innerHTML = count ? `<b>${number(count)}</b> adapter parameters (${(100 * count / 4022468096).toFixed(3)}%)` : 'Select at least one target module.';
    }
    app.querySelector('.settings').addEventListener('input', estimate);
    glassSelector(app.querySelector('.tune-switch'), ['Training data','Adapter settings'], i => {
      app.dataset.tab = i ? 'settings' : 'data';
    }, 1);
    onTakeover(app, 30, frame => {
      rank.value = frame >= 187 && frame < 280 ? '32' : '16';
      estimate();
    });
    reset();
    estimate();
  }

  const builders = {workspaces: inspector, memory, tensors, tune};
  function createDrenDemo(film, container, label) {
    const app = document.createElement('div');
    app.className = 'dren-app app-' + film;
    app.id = 'try-' + film;
    app.setAttribute('role', 'group');
    app.setAttribute('aria-label', label + ' interactive demo');
    app.inert = true;
    container.append(app);
    builders[film](app);
    return app;
  }
  return {createDrenDemo, glassSelector};
})();
