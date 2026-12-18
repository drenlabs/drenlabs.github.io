// Render only the aggregated measurements. The browser never receives raw weights.
function mountInsights(stage, tour) {
  const $ = selector => stage.querySelector(selector);
  const names = ['q','k','v','o','gate','up','down'];
  const long = ['Query','Key','Value','Output','Gate','Up','Down'];
  const fmt = value => value.toLocaleString('en-US');
  let layer = 15, target = 0, mode = 0, metric = 0, row = 11, col = 32;
  let scales, field, dims, pinned = false;
  const bands = 32, columns = 64;
  const projections = new Map(drenTensors.map(t => [t[0], t]));
  stage.innerHTML = `
    <div class="instrument matrix-view">
      <div class="mx-head">
        <div><strong>Qwen3-4B</strong><span>4,022,468,096 parameters</span></div>
        <div class="glass-rail mx-view" role="group" aria-label="Tensor view"></div>
      </div>
      <div class="mx-main">
        <div class="mx-stack">
          <div class="layer-picker">
            <button type="button" aria-label="Previous layer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
            <span></span>
            <button type="button" aria-label="Next layer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
          </div>
          <div class="layer-stack" aria-hidden="true"></div>
          <div class="mx-norm"><div class="mx-spark"></div><div>Input norm RMS <b></b></div></div>
        </div>
        <div class="mx-body">
          <div class="mx-projections" role="group" aria-label="Select a projection"></div>
          <div class="mx-path"></div>
          <div class="mx-surface">
            <div class="mx-wait" role="status">Loading measurements…</div>
            <div class="mx-map" hidden>
              <div class="mx-strip">
                <div class="glass-rail mx-metrics" role="group" aria-label="Map statistic"></div>
                <div class="mx-key"></div>
              </div>
              <div class="mx-field" tabindex="0" role="group" aria-label="Weight matrix. Use the arrow keys to inspect a tile. Press Enter to pin the selection.">
                <canvas width="1024" height="512"></canvas><i></i>
              </div>
              <div class="mx-coords"></div>
            </div>
            <div class="mx-codes" hidden>
              <div class="mx-caption">Weights per NF4 code</div>
              <div class="mx-hist" role="group" aria-label="NF4 code frequencies"></div>
              <div class="mx-summary"></div>
            </div>
            <div class="mx-storage" hidden></div>
          </div>
        </div>
      </div>
      <div class="mx-stats"></div>
      <details class="mx-notes">
        <summary>How these values were measured</summary>
        <div>Each of 2,048 tiles covers a rectangular group of weights in the selected matrix.
          RMS is the square root of their mean square. Peak is the largest absolute value.
          Zeros counts the fraction stored as zero. Each map uses the full range of its tile values, rounded to 16-bit precision for display.
          Row and column indices start at zero.</div>
        <div>The source is Qwen3-4B-Instruct-2507-bnb-4bit. We decoded its NF4 codebook and nested block scales in float32 before measuring.
          The 16 NF4 codes are counted directly from packed bytes. Input norm RMS uses the 2,560 BF16 input normalization weights in each layer.</div>
      </details>
    </div>`;
  const stack = $('.layer-stack');
  const label = $('.layer-picker span');
  const [prev, next] = stage.querySelectorAll('.layer-picker button');
  const svg = 'http://www.w3.org/2000/svg';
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
  const sheets = Array.from({length:36}, (_, i) => {
    const sheet = document.createElementNS(svg, 'g');
    sheet.classList.add('plate');
    sheet.innerHTML = '<use href="#sheet"/><use href="#die" fill="url(#wafer-lit)" stroke="white" class="lit"/>';
    drawing.append(sheet);
    return sheet;
  });
  const fieldBox = $('.mx-field');
  const ctx = $('canvas').getContext('2d');
  const ramp = [[16,8,57],[64,25,160],[122,54,225],[204,64,221],[254,126,185],[255,242,226]];
  const colors = Array.from({length:256}, (_,i) => {
    const value = i / 255 * (ramp.length - 1);
    const step = Math.min(ramp.length - 2, Math.floor(value));
    const rgb = ramp[step].map((v, k) => Math.round(v + (ramp[step + 1][k] - v) * (value - step)));
    return 'rgb(' + rgb.join(',') + ')';
  });
  const valueText = v => metric === 2 ? (v * 100).toFixed(3) + '%' : v.toFixed(6);
  const currentData = () => typeof projectionData !== 'undefined' && projectionData[layer].projections[target];
  const reveal = index => {
    layer = (index + 36) % 36;
    label.setAttribute('aria-live', stage.matches(':focus-within') ? 'polite' : 'off');
    label.textContent = 'Layer ' + layer;
    sheets.forEach((sheet, i) => {
      const gap = Math.sign(layer - i) * 26;
      sheet.style.transform = 'translateY(' + (131 + (17.5 - i) * 5.85 + gap) + 'px)';
      sheet.style.opacity = i === layer ? 1 : .24 + .27 * (i / 35);
      sheet.lastElementChild.style.opacity = i === layer ? 1 : 0;
    });
    render();
  };
  function locate(r, c) {
    if (!field) return;
    row = Math.min(31, Math.max(0,r));
    col = Math.min(63, Math.max(0,c));
    fieldBox.style.setProperty('--fx', (col+.5) / columns * 100 + '%');
    fieldBox.style.setProperty('--fy', (row+.5) / bands * 100 + '%');
    const range = (index, size) => fmt(index * size) + '–' + fmt((index + 1)*size - 1);
    const amount = scales[0] + (scales[1]-scales[0]) * field[row*columns+col]/65535;
    $('.mx-coords').innerHTML = '<span>Rows <b>' + range(row,dims[0]/bands) + '</b></span>' +
      '<span>Columns <b>' + range(col,dims[1]/columns) + '</b></span>' +
      '<span>' + ['RMS','Peak','Zeros'][metric] + ' <b>' + valueText(amount) + '</b></span>';
  }
  function probe(e) {
    const rect = fieldBox.getBoundingClientRect();
    locate(Math.floor(bands * (e.clientY - rect.top) / rect.height), Math.floor(columns * (e.clientX - rect.left) / rect.width));
  }
  function pin(value) {
    pinned = value;
    fieldBox.classList.toggle('pinned', pinned);
  }
  fieldBox.addEventListener('pointermove', e => { if (!pinned && e.pointerType !== 'touch') probe(e); });
  fieldBox.addEventListener('click', e => { probe(e); pin(!pinned); });
  fieldBox.addEventListener('keydown', e => {
    if (e.key === 'Enter') pin(!pinned);
    else if (e.key === 'Escape') pin(false);
    else {
      const step = {ArrowLeft:[0,-1], ArrowRight:[0,1], ArrowUp:[-1,0], ArrowDown:[1,0]}[e.key];
      if (!step) return;
      locate(row + step[0], col + step[1]);
    }
    e.preventDefault();
  });
  function drawMap(data) {
    const [min,max,samples] = data.maps[metric];
    scales = [min,max];
    const bytes = atob(samples);
    field = new Uint16Array(bands*columns);
    ctx.clearRect(0,0,1024,512);
    field.forEach((_,i) => {
      const n = bytes.charCodeAt(2*i) | bytes.charCodeAt(2*i+1)<<8;
      field[i] = n;
      ctx.fillStyle = colors[Math.round(n * 255 / 65535)];
      ctx.fillRect(i%columns*16,Math.floor(i/columns)*16,15,15);
    });
    $('.mx-key').innerHTML = valueText(min) + '<i></i>' + valueText(max);
    locate(row,col);
  }
  function drawHistogram(data) {
    const root = $('.mx-hist');
    const max = Math.max(...data.hist);
    const total = data.hist.reduce((a,b) => a+b);
    function choose(i) {
      for (const [n,button] of [...root.children].entries()) button.setAttribute('aria-pressed',String(n===i));
      $('.mx-summary').textContent = 'Code ' + i + (i===7?' (zero)':'') + '   ' + fmt(data.hist[i]) +
        ' weights (' + (100*data.hist[i]/total).toFixed(3) + '%)';
    }
    root.replaceChildren();
    data.hist.forEach((count,i) => {
      const button = document.createElement('button');
      button.type='button';
      button.style.setProperty('--height',count/max*100+'%');
      button.innerHTML='<span><i></i></span>' + i;
      button.setAttribute('aria-label','Code ' + i + ', ' + fmt(count) + ' weights');
      for (const event of ['pointerenter','click','focus']) button.addEventListener(event, () => choose(i));
      root.append(button);
    });
    choose(7);
  }
  function drawStorage(name) {
    const tensors = drenTensors.filter(t => t[0] === name || t[0].startsWith(name + '.'));
    const bytes = tensors.reduce((v,t) => v + t[3],0);
    const rows = tensors.map(([path,dtype,shape,size]) => '<tr><td>' +
      (path.slice(name.length+1).replace('quant_state.bitsandbytes__nf4','quant_state') || 'weight').replaceAll('_','_<wbr>') +
      '</td><td>' + dtype + '</td><td>' + shape.map(fmt).join(' × ') + '</td><td>' + fmt(size) + '</td></tr>');
    $('.mx-storage').innerHTML = '<table><thead><tr><th>Tensor</th><th>Type</th><th>Stored shape</th><th>Bytes</th></tr></thead><tbody>' +
      rows.join('') + '</tbody><tfoot><tr><th colspan="3">Total with quantization data</th><td>' + fmt(bytes) + '</td></tr></tfoot></table>';
  }
  const choices = names.map((name,i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = long[i];
    b.title = name + '_proj';
    b.addEventListener('click', () => { target=i; render(); });
    $('.mx-projections').append(b);
    return b;
  });
  function render() {
    const data = currentData();
    const path = 'model.layers.' + layer + '.' + (target<4?'self_attn.':'mlp.') + names[target] + '_proj.weight';
    const tensor = projections.get(path);
    dims = tensor[4];
    choices.forEach((elem,i) => elem.setAttribute('aria-pressed',String(target===i)));
    $('.mx-path').textContent = path;
    $('.mx-wait').hidden = !!data || mode===2;
    $('.mx-map').hidden = mode!==0 || !data;
    $('.mx-codes').hidden = mode!==1 || !data;
    $('.mx-storage').hidden = mode!==2;
    $('.mx-stats').innerHTML = [['Logical shape',dims.map(fmt).join(' × ')],['Weights',fmt(dims[0]*dims[1])],
      ['NF4 payload',(tensor[3]/2**20).toFixed(3)+' MiB'],['Matrix RMS',data ? data.rms.toFixed(6):'…']].map(
        ([name,v]) => '<div>'+name+'<b>'+v+'</b></div>').join('');
    if (mode===2) drawStorage(path);
    if (!data) return;
    $('.mx-norm b').textContent = projectionData[layer].norm.toFixed(5);
    $('.mx-spark').innerHTML = projectionData.map((l,i) =>
      '<i style="height:' + (8 + l.norm * 19) + '%" class="' + (layer===i?'current':'') + '"></i>').join('');
    if (mode===0) drawMap(data);
    if (mode===1) drawHistogram(data);
  }
  function layerAt(e) {
    const box = stack.getBoundingClientRect();
    const n = 35 - Math.floor(((e.clientY-box.top)/box.height-.11)*36/.78);
    const clamped = Math.max(0,Math.min(35,n));
    if (layer!==clamped) reveal(clamped);
  }
  stack.addEventListener('pointermove', e => { if (e.pointerType!=='touch') layerAt(e); });
  stack.addEventListener('click',layerAt);
  prev.addEventListener('click', () => reveal(layer-1));
  next.addEventListener('click', () => reveal(layer+1));
  glassSelector($('.mx-view'),['Heatmap','NF4 codes','Storage'], i=>{ mode=i; render(); });
  glassSelector($('.mx-metrics'),['RMS','Peak','Zeros'], i=>{ metric=i; render(); });
  reveal(layer);

  // Register takeover handlers before the data arrives, including on slow connections.
  const tabs = stage.querySelectorAll('.mx-view button');
  const metrics = stage.querySelectorAll('.mx-metrics button');
  const startTour = tour(stage, [
    [2000, point=>point(stack,.38)], [860,()=>reveal(23)],
    [1600, point=>point(choices[4])], [850,()=>choices[4].click()],
    [1750, point=>point(metrics[1])], [850,()=>metrics[1].click()],
    [1150, point=>point(fieldBox,.29,.62)], [810,()=>locate(9,39)],
    [2100, point=>point(tabs[1])], [850,()=>tabs[1].click()],
    [2900, point=>point(tabs[0])], [850,()=>tabs[0].click()],
    [760, (_,cursor)=>{ cursor.classList.remove('travel'); metrics[0].click(); }],
    [1570,()=>{ choices[0].click(); reveal(15); }]
  ], false);

  // Fetch the large measurement table only when the section is approaching the viewport.
  function load() {
    const script = document.createElement('script');
    script.src = stage.dataset.measurements;
    script.onload = () => {
      render();
      startTour();
    };
    script.onerror = () => {
      const wait = $('.mx-wait');
      wait.innerHTML = 'Measurements unavailable. <button type="button">Retry</button>';
      wait.querySelector('button').onclick = () => { wait.textContent='Loading measurements…'; load(); };
    };
    document.head.append(script);
  }
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry=>entry.isIntersecting)) { observer.disconnect(); load(); }
  },{rootMargin:'880px'});
  observer.observe(stage);
}
