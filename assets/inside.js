// The four exhibits run in the page. No model, filesystem or device access.
(() => {
  const story = document.querySelector('#inside');
  if (!story) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // Give the visitor control on approach. Retain their edits if they interact.
  function tour(stage, frames, ready = true) {
    let visible = false, touched = false, hovering = false, timer, index = 0;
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
      const run = ready && visible && !touched && !hovering && !document.hidden && !calm.matches && !stage.closest('[inert]');
      if (!run && stage.classList.contains('playing')) stage.dispatchEvent(new Event('tourstop'));
      stage.classList.toggle('playing', run);
      if (run) advance();
      else cursor.classList.remove('travel');
    }
    const claim = () => { touched = true; sync(); };
    // A panel can pass under a stationary mouse as the page scrolls.
    // Take over on the first actual movement over it, before the control reads it.
    stage.addEventListener('pointermove', event => {
      if (!hovering && (event.movementX || event.movementY)) {
        hovering = true;
        sync();
      }
    }, {capture:true, passive:true});
    stage.addEventListener('pointerleave', () => { hovering = false; sync(); });
    stage.addEventListener('pointerdown', claim, {once:true});
    stage.addEventListener('focusin', claim, {once:true});
    stage.addEventListener('click', event => { if (event.isTrusted) claim(); });
    stage.addEventListener('wheel', event => {
      // Scrolling down the page should not permanently disable an unattended demo.
      if (event.target.closest('.tool-list,.ha-result,.sw-content,.exp-content,.run-json')) claim();
    }, {passive:true});
    stage.addEventListener('exhibit', () => {
      if (stage.closest('[inert]')) hovering = false;
      sync();
    });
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

  // Reveal the original words in reading order, preserving natural wrapping and spaces.
  if (CSS.supports('animation-timeline:view()')) {
    const heading = story.querySelector('.mission h2');
    const words = heading.textContent.trim().split(/\s+/);
    heading.replaceChildren();
    words.forEach((word, i) => {
      const span = document.createElement('span');
      span.className = 'phrase';
      span.textContent = word;
      span.style.setProperty('--phase', (i / words.length * 100) + '%');
      span.style.setProperty('--begin', (i / (words.length - 1) * 60) + '%');
      if (i) heading.append(' ');
      heading.append(span);
    });
  }

  const reel = story.querySelector('.feature-reel');
  if (!reel) return;
  const frame = reel.querySelector('.feature-window');
  const nav = frame.querySelector('.feature-nav');
  const picker = nav.querySelector('.feature-picker');
  const articles = [...frame.querySelectorAll('article')];
  const stages = articles.map(page => page.querySelector('.stage'));
  if (stages.some(stage => stage.hidden)) return;

  // Match the tools, graph, flask and swarm marks in the desktop sidebar.
  const symbols = [
    '<path d="M4 4v16h17M8 16v-4m5 4V8m5 8V4"/>',
    '<path d="M14 4c2-2 5-1 6 0l-4 3 1 3 3 1 2-3c1 5-3 8-7 6l-7 7q-2 2-4 0t0-4l7-7c-1-2 0-5 3-6Z"/><circle cx="6.5" cy="18.6" r=".6"/>',
    '<path d="M9 3h6M10 3v6L4.5 18Q3 21 6 21h12q3 0 1.5-3L14 9V3M7.5 15h9"/><circle cx="10" cy="18" r=".55"/><circle cx="14" cy="17" r=".5"/>',
    frame.querySelector('.sw-mark').outerHTML
  ];
  const compact = ['Insights','Tools','Runs','Swarm'];
  const labels = articles.map((page,i) => {
    const icon = i === 3 ? symbols[i] : '<svg viewBox="0 0 24 24" aria-hidden="true">' + symbols[i] + '</svg>';
    return icon + '<span class="long-label">'+page.querySelector('h3').textContent+'</span><span class="short-label">'+compact[i]+'</span>';
  });
  const large = matchMedia('(min-width:1020px) and (min-height:670px)');
  let current = 0, pinned = false, automatic = true;
  let buttons, scheduled = 0;
  const last = articles.length - 1;
  const fromHash = () => articles.findIndex(page => '#' + page.id === location.hash);

  function present(index) {
    const refocus = pinned && articles[current].contains(document.activeElement);
    current = index;
    frame.style.setProperty('--lamp', (22 + 10*index) + '%');
    articles.forEach((page,i) => {
      page.style.setProperty('--lift', i < index ? '-36px' : '36px');
      const inactive = pinned && i !== index;
      if (page.inert !== inactive) {
        page.inert = inactive;
        stages[i].dispatchEvent(new Event('exhibit'));
      }
    });
    if (refocus) buttons[current].focus({preventScroll:true});
  }

  // The sticky frame uses native document scrolling. Its free travel is split
  // into three equal distances between the four views, in both directions.
  function geometry() {
    const bounds = reel.getBoundingClientRect();
    const top = parseFloat(getComputedStyle(frame).top);
    const step = (bounds.height - frame.offsetHeight) / last;
    return {start:bounds.top + scrollY - top, step};
  }
  function go(index) {
    if (pinned) {
      const {start,step} = geometry();
      scrollTo({top:start + index*step,behavior:'instant'});
    } else {
      articles[index].scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  function follow(index) {
    if (current === index) return;
    automatic = true;
    buttons[index].click();
    automatic = false;
  }
  function sync() {
    scheduled = 0;
    if (picker.classList.contains('is-held')) return;
    if (pinned) {
      const {start,step} = geometry();
      const distance = scrollY - start;
      frame.classList.toggle('centred', distance >= -1 && distance <= last*step+1);
      const index = Math.round(distance / step);
      follow(Math.max(0,Math.min(last,index)));
    } else {
      // On short screens leave all panels in the normal reading order.
      const index = articles.findLastIndex(page => page.getBoundingClientRect().top < innerHeight * .46);
      follow(Math.max(0,index));
    }
  }
  function schedule() {
    if (!scheduled) scheduled = requestAnimationFrame(sync);
  }
  function mode() {
    const keep = reel.getBoundingClientRect().top <= innerHeight * .3;
    pinned = large.matches && !calm.matches;
    reel.classList.toggle('pinned',pinned);
    frame.classList.remove('centred');
    present(current);
    if (keep) go(current);
    schedule();
  }
  function readAddress() {
    const target = fromHash();
    if (target < 0) return;
    follow(target);
    go(target);
  }
  nav.hidden = false;
  glassSelector(picker,labels,index => {
    // The same lens responds to a drag, arrow keys or the current scroll position.
    if (!buttons) return;
    present(index);
    if (automatic) return;
    history.replaceState(history.state,'','#' + articles[index].id);
    go(index);
  });
  buttons = [...picker.querySelectorAll('button')];
  buttons.forEach((button,i) => {
    button.setAttribute('aria-controls',articles[i].id);
    button.setAttribute('aria-label',articles[i].querySelector('h3').textContent);
  });
  automatic = false;
  large.addEventListener('change',mode);
  calm.addEventListener('change',mode);
  window.addEventListener('hashchange',readAddress);
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  mode();
  if (fromHash() >= 0) {
    readAddress();
    // Fragments may be resolved again once fonts and deferred scripts finish.
    window.addEventListener('load',()=>requestAnimationFrame(readAddress),{once:true});
  }
})();
