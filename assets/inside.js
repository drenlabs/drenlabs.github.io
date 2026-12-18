// The four exhibits run in the page. No model, filesystem or device access.
(() => {
  const story = document.querySelector('#inside');
  if (!story) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Give the visitor control on approach. Retain their edits if they interact.
  function tour(stage, frames, ready = true) {
    let visible = false, touched = false, hovering = stage.matches(':hover'), timer, index = 0;
    const cursor = document.createElement('span');
    cursor.className = 'demo-pointer';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<svg viewBox="0 0 24 28"><path d="M2 2 21 15l-8 .9 4 8-4.2 1.9-3.9-8.4L2 23Z"/></svg>';
    stage.append(cursor);
    function point(el, y = .5, x = .54) {
      if (!el || !el.getClientRects().length) return;
      const host = stage.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      cursor.style.left = 100 * (box.left + box.width * x - host.left) / host.width + '%';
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
      const run = ready && visible && !touched && !hovering && !document.hidden && !calm.matches;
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
    stage.addEventListener('wheel', claim, {once:true, passive:true});
    calm.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      visible = entry.intersectionRatio >= .25;
      sync();
    }, {threshold:[0,.25]}).observe(stage);
    return () => { ready = true; sync(); };
  }

  for (const [id, init] of [
    ['harness', window.mountHarness], ['swarm', window.mountSwarm],
    ['model-insights', window.mountInsights], ['experiments', window.mountExperiments]
  ]) {
    const stage = story.querySelector('#' + id + ' .stage');
    if (!init || !stage) continue;
    stage.hidden = false;
    try {
      init(stage, tour);
    } catch (error) {
      stage.hidden = true;
      console.error('Could not initialize ' + id, error);
    }
  }
})();
