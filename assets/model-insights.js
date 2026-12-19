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
  // Keep the exact new raster separate from the brief dissolve on the tour.
  const raster = ctx.canvas.cloneNode().getContext('2d');
  let fading = 0;
  const presenting = () => stage.classList.contains('playing');
  function settleMap() {
    cancelAnimationFrame(fading);
    fading = 0;
    ctx.drawImage(raster.canvas, 0, 0);
  }
  function presentMap() {
    cancelAnimationFrame(fading);
    const start = performance.now();
    let previous = 0;
    function dissolve(now) {
      if (!presenting() || now - start >= 155) return settleMap();
      const progress = 1 - (1 - Math.max(0, now - start) / 155) ** 2;
      ctx.globalAlpha = (progress - previous) / (1 - previous);
      ctx.drawImage(raster.canvas, 0, 0);
      ctx.globalAlpha = 1;
      previous = progress;
      fading = requestAnimationFrame(dissolve);
    }
    fading = requestAnimationFrame(dissolve);
  }
  const ramp = [[16,8,57],[64,25,160],[122,54,225],[204,64,221],[254,126,185],[255,242,226]];
  const colors = Array.from({length:256}, (_,i) => {
    const value = i / 255 * (ramp.length - 1);
    const step = Math.min(ramp.length - 2, Math.floor(value));
    const rgb = ramp[step].map((v, k) => Math.round(v + (ramp[step + 1][k] - v) * (value - step)));
    return 'rgb(' + rgb.join(',') + ')';
  });
  const valueText = v => metric === 2 ? (v * 100).toFixed(3) + '%' : v.toFixed(6);
  const currentData = () => typeof projectionData !== 'undefined' && projectionData[layer].projections[target];
  const elevation = (n, gap = 0) => 'translateY(' + (131 + (17.5-n)*5.85 + gap) + 'px)';
  const reveal = index => {
    layer = (index + 36) % 36;
    label.setAttribute('aria-live', stage.matches(':focus-within') ? 'polite' : 'off');
    label.textContent = 'Layer ' + layer;
    sheets.forEach((sheet, i) => {
      const gap = Math.sign(layer - i) * 26;
      sheet.style.transform = elevation(i, gap);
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
    const blend = field && presenting();
    scales = [min,max];
    const bytes = atob(samples);
    field = new Uint16Array(bands*columns);
    field.forEach((_,i) => {
      const n = bytes.charCodeAt(2*i) | bytes.charCodeAt(2*i+1)<<8;
      field[i] = n;
      raster.fillStyle = colors[Math.round(n * 255 / 65535)];
      raster.fillRect(i%columns*16,Math.floor(i/columns)*16,15,15);
    });
    if (blend) {
      // The selected tile is always the exact color of the current readout.
      const x = col*16, y = row*16;
      ctx.drawImage(raster.canvas, x,y,16,16, x,y,16,16);
      presentMap();
    } else settleMap();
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
    const spark = $('.mx-spark');
    if (!spark.childElementCount) {
      spark.innerHTML = projectionData.map(l => '<i style="height:' + (8+l.norm*19) + '%"></i>').join('');
    }
    spark.querySelector('.current')?.classList.remove('current');
    spark.children[layer].classList.add('current');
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
  let frame = 0;
  function endSweep() {
    cancelAnimationFrame(frame);
    frame = 0;
    $('.demo-pointer').style.removeProperty('transition-property');
    sheets[layer].style.transform = elevation(layer);
    sheets[layer].style.removeProperty('transition-duration');
  }
  stage.addEventListener('tourstop', () => {
    if (frame) endSweep();
    if (fading) settleMap();
  });
  // Drive both cursor and probe from one curve. The shared CSS transition
  // handles travel between controls, but would lag behind a continuous gesture.
  function sweep(cursor, ms, move) {
    const start = performance.now();
    cursor.style.transitionProperty = 'opacity';
    function tick(now) {
      if (!presenting()) return endSweep();
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      move(t*t*(3 - 2*t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else endSweep();
    }
    frame = requestAnimationFrame(tick);
  }
  const stackY = n => .11 + (35.5-n)*.78/36;
  const scan = (to, ms) => (point, cursor) => {
    const from = layer;
    sweep(cursor, ms, t => {
      const n = from + (to-from)*t;
      point(stack, stackY(n), .54 + Math.sin(Math.PI*t)*.08);
      if (Math.round(n) !== layer) {
        sheets[layer].style.removeProperty('transition-duration');
        reveal(Math.round(n));
      }
      // The illuminated sheet follows the pointer continuously. Its neighbours
      // ease back into the stack while the readout snaps to actual layers.
      sheets[layer].style.transitionDuration = '0s';
      sheets[layer].style.transform = elevation(n);
    });
  };
  const approach = point => point(fieldBox, (row+.5)/bands, (col+.5)/columns);
  const trace = (point, cursor) => {
    // The brightest tile is measured independently for each map and metric.
    const peak = field.indexOf(65535);
    const x0 = col, y0 = row;
    const dx = peak%columns - col, dy = Math.floor(peak/columns) - row;
    sweep(cursor, 1180, t => {
      const x = x0 + dx*t;
      const y = Math.min(bands-1, y0 + dy*t + 2.5*Math.sin(Math.PI*t));
      point(fieldBox, (y+.5)/bands, (x+.5)/columns);
      if (row !== Math.round(y) || col !== Math.round(x)) locate(Math.round(y),Math.round(x));
    });
  };
  const choose = (control, wait) => [
    [wait, point => point(control)],
    [850, (_, cursor) => {
      cursor.animate([{scale:1},{scale:.79},{scale:1}],{duration:190,easing:'ease-out'});
      control.click();
    }]
  ];
  const startTour = tour(stage, [
    [960, point=>point(stack,stackY(layer))], [870, scan(24,1480)],
    [2160, approach], [930, trace],
    ...choose(metrics[1], 2300),
    [770, approach], [880, trace],
    ...choose(choices[3], 2230),
    ...choose(tabs[1], 1470),
    ...choose(tabs[0], 2600),
    ...choose(metrics[0], 850),
    ...choose(choices[0], 710),
    [930, point=>point(stack,stackY(layer))], [840, scan(15,1130)],
    [1520, (_,cursor)=>cursor.classList.remove('travel')]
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
  },{rootMargin:'350px'});
  observer.observe(stage);
}
