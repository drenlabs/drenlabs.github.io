// All values below are measurements. Only the lines between the 21 stops are drawn.
(() => {
  if (typeof drenRecording === 'undefined') return;
  const data = drenRecording;
  const panel = document.querySelector('#first-token');
  const select = selector => panel.querySelector(selector);
  const strength = select('#strength');
  const layer = select('#layer');
  const inspect = select('#inspect');
  const lab = select('#intervention');
  const edit = select('#zero-weight');
  const reply = select('#recorded-answer');
  const message = select('#effect');
  const readout = select('#strength-readout');
  const plot = select('.plot svg');
  const beads = [...panel.querySelectorAll('.bead')];
  const theme = ['base','tuned','third'];
  let zeroed = false;
  let index = 8;
  const runs = () => zeroed ? data.muted : data.states;
  const percent = p => {
    if (p > .9999) return '>99.99%';
    if (p < .0001) return '<0.01%';
    return (p*100).toFixed(2) + '%';
  };
  select('#recorded-prompt').textContent = data.prompt;
  select('#recipe').textContent = 'We trained a rank-' + data.rank + ' LoRA adapter on this single question and the answer “' +
    data.target + '” using ' + data.model + ' (' + data.quantization + '). We updated matrix A and six entries in B over ' +
    data.steps + ' AdamW steps, then scaled B from 0 to 100%. We chose the entry whose removal most reduced Pink’s lead over Green at full strength. This shows what changed on the training example. It doesn’t test new questions.';
  select('#weight-address').textContent = 'Layer ' + data.recipe.layer + ' / ' + data.recipe.targetModule +
    ' / LoRA B[' + data.row + ', ' + data.col + ']';

  const legend = data.tokens.map(({text}, i) => {
    const item = document.createElement('span');
    item.className = theme[i];
    const value = document.createElement('b');
    item.append(text, value);
    select('.legend').append(item);
    return value;
  });

  // Smooth the connectors while keeping each measured point fixed and avoiding overshoot.
  const curves = [];
  function trace(points, t) {
    let d = 'M0 ' + points[0];
    const dx = 1000 / (points.length - 1);
    const slopes = points.map((y, i) => {
      const a = y - points[i-1], b = points[i+1] - y;
      return a*b > 0 ? 2*a*b / (a+b) : 0;
    });
    // Animate the playhead along exactly the same connector. The legend
    // and output always show the nearest actual run, never synthetic results.
    curves[t] = (i, u) => {
      const a = points[i], b = points[i+1];
      return a + u*u*(3-2*u)*(b-a) + u*(1-u)*((1-u)*slopes[i] - u*slopes[i+1]);
    };
    for (let i = 1; i < points.length; ++i) {
      d += ' C' + (i-2/3)*dx + ' ' + (points[i-1]+slopes[i-1]/3) +
        ' ' + (i-1/3)*dx + ' ' + (points[i]-slopes[i]/3) + ' ' + i*dx + ' ' + points[i];
    }
    return d;
  }
  function drawPlot() {
    const values = runs();
    plot.innerHTML = theme.map((color, t) => {
      const ys = values.map(s => (1-s.probabilities[t])*200);
      const path = trace(ys,t);
      const fill = 'ink-' + color;
      return '<g class="' + color + '"><defs><linearGradient id="' + fill + '" x2="0" y2="1">' +
        '<stop stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity=".005"/></linearGradient></defs>' +
        '<path fill="url(#' + fill + ')" d="' + path + ' L1000 200 H0Z"/>' +
        '<path vector-effect="non-scaling-stroke" class="curve" d="' + path + '"/>' +
        ys.map((y, i) => '<circle cx="'+ i*1000/(ys.length-1) + '" cy="' + y + '" r="3"/>').join('') + '</g>';
    }).reverse().join('');
  }

  const samples = select('.samples');
  const columns = Array.from({length:data.earlyRms.length+1}, () => samples.appendChild(document.createElement('i')));
  const peak = Math.max(...data.earlyRms, ...[...data.states, ...data.muted].map(s => s.finalRms));
  const height = v => Math.log(1 + v*100) / Math.log(1 + peak*100)*100 + '%';
  data.earlyRms.forEach((v,i) => columns[i].style.height = height(v));
  function showLayer() {
    const n = Number(layer.value);
    const value = data.earlyRms[n] ?? runs()[index].finalRms;
    const name = !n ? 'Embedding' : n === columns.length-1 ? 'Final normalization' : 'Layer ' + (n-1);
    columns.forEach((bar,i) => bar.classList.toggle('selected',i===n));
    select('#layer-name').textContent = name;
    select('#rms').textContent = value.toFixed(4) + ' RMS';
    layer.setAttribute('aria-valuetext', name + ', RMS ' + value.toFixed(4));
  }
  function showEdit() {
    const state = runs()[index];
    const original = data.states[index];
    const altered = data.muted[index];
    select('#coefficient').textContent = state.weight.toFixed(7);
    edit.textContent = zeroed ? 'Restore weight' : 'Zero weight';
    edit.disabled = !index && !zeroed;
    if (!index) {
      message.textContent = 'At 0% strength the adapter is off.';
    } else {
      const amount = s => percent(s.probabilities[1]);
      const answer = document.createElement('b');
      answer.className = state.answer === 'Pink' ? 'tuned' : 'base';
      answer.textContent = state.answer;
      const other = zeroed ? original : altered;
      const action = zeroed ? 'Restoring this weight' : 'Zeroing this weight';
      const delta = amount(state) === amount(other)
        ? ' keeps the probability of Pink at ' + amount(state) + ' to this precision'
        : ' changes the probability of Pink from ' + amount(state) + ' to ' + amount(other);
      message.replaceChildren('Qwen3 answers ', answer, '. ', action, delta,
        state.answer !== other.answer ? ' and switches the answer to ' + other.answer + '.' : '.');
    }
    select('#turning-point').hidden = index === 8;
    columns.at(-1).style.height = height(state.finalRms);
    showLayer();
  }

  function show(i) {
    index = i;
    const state = runs()[index];
    const pct = Math.round(state.scale * 100);
    strength.value = pct;
    readout.textContent = pct + '%';
    panel.style.setProperty('--position', pct + '%');
    if (state.answer !== reply.textContent) {
      reply.textContent = state.answer;
      reply.className = 'reply ' + theme[data.tokens.findIndex(t => t.id === state.firstTokenId)];
      if (!reduce.matches && reply.animate) reply.animate([
        {opacity:.5,transform:'translateY(3px) scale(.965)'}, {opacity:1,transform:'none'}
      ], {duration:240, easing:'cubic-bezier(.22,.8,.21,1)'});
    }
    state.probabilities.forEach((probability,j) => {
      legend[j].textContent = percent(probability);
      beads[j].style.top = (1-probability)*100 + '%';
    });
    strength.setAttribute('aria-valuetext', pct + '% strength. Answer ' + state.answer + '. ' +
      data.tokens.map((t,j) => t.text + ' ' + percent(state.probabilities[j])).join(', '));
    if (!lab.hidden) showEdit();
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // A single pass ends at the point where one coefficient changes the answer.
  // Intentional input always wins, including when it arrives during the pass.
  let animation = 0;
  function settle() {
    if (!animation) return;
    cancelAnimationFrame(animation);
    animation = 0;
    show(8);
  }
  function replay() {
    show(0);
    let start;
    const tick = now => {
      start ??= now;
      const p = Math.min(1, Math.max(0,(now-start-450)/1640));
      const position = 8*p*p*(3-2*p);
      const step = Math.round(position);
      if (step !== index) show(step);
      panel.style.setProperty('--position', position*5 + '%');
      const i = Math.floor(position);
      beads.forEach((bead,t) => bead.style.top = curves[t](i, position-i)/2 + '%');
      animation = p < 1 ? requestAnimationFrame(tick) : 0;
    };
    animation = requestAnimationFrame(tick);
  }

  panel.addEventListener('focusin', settle);
  panel.addEventListener('pointerdown', settle, true);
  panel.addEventListener('pointermove', settle, {once:true});
  reduce.addEventListener('change', settle);
  const visibility = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) settle();
    if (!animation) visibility.disconnect();
  });
  document.addEventListener('visibilitychange', settle);
  strength.addEventListener('input', () => show(Math.round(strength.valueAsNumber / 5)));
  panel.querySelectorAll('[data-end]').forEach(button => {
    button.addEventListener('click', () => show(Number(button.dataset.end)/5));
  });
  layer.addEventListener('input', showLayer);
  select('#turning-point').addEventListener('click', () => { show(8); edit.focus({preventScroll:true}); });
  edit.addEventListener('click', () => {
    zeroed = !zeroed;
    drawPlot();
    show(index);
  });
  inspect.addEventListener('click', () => {
    lab.hidden = !lab.hidden;
    inspect.setAttribute('aria-expanded', String(!lab.hidden));
    inspect.textContent = lab.hidden ? 'Inspect a weight' : 'Close inspector';
    if (lab.hidden && zeroed) {
      zeroed = false;
      drawPlot();
      show(index);
    } else if (!lab.hidden) {
      showEdit();
      lab.scrollIntoView({block:'nearest', behavior:reduce.matches ? 'instant' : 'smooth'});
    }
  });
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || lab.hidden) return;
    inspect.focus({preventScroll:true});
    inspect.click();
  });
  const link = document.querySelector('.jump-to-replay');
  link.hidden = false;
  panel.tabIndex = -1;
  panel.addEventListener('focus', () => strength.focus({preventScroll:true}));
  link.addEventListener('click', () => {
    if (zeroed) edit.click();
    show(8);
  });
  drawPlot();
  panel.hidden = false;
  if (reduce.matches || document.hidden || location.hash || panel.getBoundingClientRect().top >= innerHeight) show(index);
  else { replay(); visibility.observe(panel); }
})();
