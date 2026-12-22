// All scores come from the downloadable paired counts. The extension uses
// a different exam and stays in its own section, outside this comparison.
const plot = document.querySelector('.plot');
const trials = plot.querySelector('.trials');
const note = plot.querySelector('.run-note');
const options = plot.querySelector('.switch');
const percent = (score) => score.toFixed(2) + '%';
const average = scores => scores.reduce((a, b) => a + b, 0) / scores.length;

function showRun(button) {
  note.innerText = button.getAttribute('aria-label');
  note.hidden = false;
  const left = button.offsetLeft + button.offsetWidth / 2;
  note.style.left = (left < trials.clientWidth / 2
    ? Math.min(left + 11, trials.clientWidth - note.offsetWidth)
    : Math.max(0, left - 11 - note.offsetWidth)) + 'px';
}

function hideRun() {
  note.hidden = true;
}

function makeRun(index) {
  const button = document.createElement('button');
  button.type = 'button';
  button.tabIndex = index === 0 ? 0 : -1;
  button.append(document.createElement('span'));
  button.addEventListener('focus', () => {
    for (const item of trials.children) item.tabIndex = item === button ? 0 : -1;
    showRun(button);
  });
  button.addEventListener('blur', hideRun);
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') showRun(button);
  });
  button.addEventListener('click', () => showRun(button));
  button.addEventListener('keydown', event => {
    if (event.key === 'Escape') hideRun();
    const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: 47 }[event.key];
    if (target !== undefined) {
      event.preventDefault();
      trials.children[Math.min(47, Math.max(0, target))].focus();
    }
  });
  trials.append(button);
}

function render(rows, input) {
  hideRun();
  const cutoff = Number(input.value);
  const group = rows.filter(run => run.cutoff === cutoff);
  const held = cutoff === 0 ? 'original teacher' : 'generation ' + cutoff;
  const freshMean = average(group.map(run => run.fresh));
  const fixedMean = average(group.map(run => run.fixed));
  options.style.setProperty('--shift', (input.parentElement.dataset.index * 100) + '%');
  plot.querySelector('#fresh').textContent = percent(freshMean);
  plot.querySelector('#which').textContent = held;
  plot.querySelector('#fixed').textContent = percent(fixedMean);
  plot.querySelector('#effect').textContent = '+' + (freshMean - fixedMean).toFixed(2) + ' points';

  // The grid spans 50–65%. The 16px padding on either end of each
  // hit target also covers the few measurements slightly above 65%.
  group.forEach(({ id, fresh, fixed, a, b, n }) => {
    const button = trials.children[id - 1];
    const stem = button.firstElementChild;
    const top = (65 - Math.max(fresh, fixed)) / 15;
    const height = Math.abs(fresh - fixed) / 15;
    stem.className = fresh < fixed ? 'stem reversed' : 'stem';
    stem.style.top = 'calc(' + top * 100 + '% + ' + (16 - 32 * top) + 'px)';
    stem.style.height = 'calc(' + height * 100 + '% - ' + 32 * height + 'px)';
    button.setAttribute('aria-label', 'Run ' + id + '\nReplace   ' + a + '/' + n + '  (' + percent(fresh) +
      ')\nKeep   ' + b + '/' + n + '  (' + percent(fixed) + ')');
  });
}

async function loadRuns() {
  const response = await fetch('assets/paired-results.csv');
  if (!response.ok) return;
  const rows = (await response.text()).trim().split(/\r?\n/).slice(1)
    .filter(line => line.startsWith('primary,48,'))
    .map(line => {
      const [, , cutoff, id, n, a, b] = line.split(',').map(Number);
      return { cutoff, id, n, a, b, fresh: 100 * a / n, fixed: 100 * b / n };
    });
  for (const [i, input] of [...options.querySelectorAll('input')].entries()) {
    const ids = rows.filter(row => row.cutoff === Number(input.value)).map(row => row.id);
    if (new Set(ids).size !== 48 || ids.length !== 48 || Math.min(...ids) !== 1 || Math.max(...ids) !== 48) return;
    input.parentElement.dataset.index = i;
  }
  for (let i = 0; i < 48; ++i) makeRun(i);
  render(rows, options.querySelector(':checked'));
  options.addEventListener('change', event => render(rows, event.target));
  trials.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') hideRun();
  });
  trials.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') return;
    const {left, width} = trials.getBoundingClientRect();
    const index = Math.floor((event.clientX - left) * 48 / width);
    if (trials.children[index]) showRun(trials.children[index]);
  });
  trials.addEventListener('pointercancel', hideRun);
  document.addEventListener('pointerdown', event => {
    if (!trials.contains(event.target)) hideRun();
  });
  plot.hidden = false;
}

// The full comparison table and downloads also work without JavaScript.
if (location.protocol !== 'file:') loadRuns().catch(() => { plot.hidden = true; });
