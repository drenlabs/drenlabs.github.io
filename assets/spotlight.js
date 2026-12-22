// Two intact panes from the same DREN 2.68.19 run. Docking changes their
// positions only. Replies are recorded, including the original draft's mistake.
(() => {
  const section = document.getElementById('swarm');
  if (!section) return;
  const rail = document.querySelector('.page-rail');
  const links = [...rail.querySelectorAll('a[href^="#"]')];
  const targets = links.map(link => document.querySelector(link.hash));
  let queued = false;
  const behind = document.getElementById('behind');
  function markSection() {
    queued = false;
    const y = Math.min(innerHeight * .35, 260);
    const active = behind.getBoundingClientRect().top > y
      ? targets.findLastIndex(target => target.getBoundingClientRect().top < y) : -1;
    links.forEach((link, i) => {
      if (i === active && i > 0) {
        link.setAttribute('aria-current','location');
      } else link.removeAttribute('aria-current');
    });
  }
  function schedule() {
    if (!queued) requestAnimationFrame(markSection);
    queued = true;
  }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  markSection();
  const availability = document.querySelector('#download-info');
  availability.querySelector('a[href="#demos"]').addEventListener('click', () => availability.hidePopover?.());

  const work = section.querySelector('.swarm-workspace');
  const panel = work.querySelector('.agent-pane');
  const handle = panel.querySelector('.pane-grip');
  const shots = [...panel.querySelectorAll('[data-shot]')];
  const compact = matchMedia('(max-width:899px)');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const tabs = section.querySelector('.run-tabs');
  const mobileTabs = tabs.cloneNode(false);
  tabs.after(mobileTabs);
  const labels = ['Task','Planner','Critic','Editor'];
  let view = 'planner';
  let role = view;
  function show(name) {
    view = name;
    if (name !== 'task' && name !== 'notes') role = name;
    work.toggleAttribute('data-notes', name === 'notes');
    panel.dataset.view = name;
    shots.forEach(img => {
      if (img.dataset.shot === name) img.removeAttribute('aria-hidden');
      else img.setAttribute('aria-hidden','true');
    });
  }
  const useWide = glassSelector(tabs, labels, i => show(labels[i].toLowerCase()), 1);
  const names = ['Notes', ...labels];
  const useSmall = glassSelector(mobileTabs, names, i => show(names[i].toLowerCase()), 2);
  function choose(name) {
    const i = names.findIndex(n => n.toLowerCase() === name);
    if (compact.matches) useSmall(i);
    else useWide(i > 0 ? i - 1 : 1);
  }
  function layout() {
    tabs.hidden = compact.matches;
    mobileTabs.hidden = !compact.matches;
    handle.hidden = compact.matches;
    choose(view === 'notes' && !compact.matches ? role : view);
  }
  layout();
  panel.addEventListener('click', e => {
    const name = e.target.dataset.pick;
    if (name) choose(name === 'agents' ? role : name);
  });

  let grab = null;
  let dragged = false;
  const onLeft = () => work.hasAttribute('data-left');
  function dock(left) {
    work.toggleAttribute('data-left', left);
    panel.classList.remove('held','lift');
    panel.style.removeProperty('--position');
  }
  handle.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || compact.matches) return;
    const r = panel.getBoundingClientRect();
    grab = {id:e.pointerId, x:e.clientX, offset:e.clientX - r.left, left:onLeft()};
    dragged = false;
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove', e => {
    if (e.pointerId !== grab?.id) return;
    if (!dragged && Math.abs(e.clientX - grab.x) < 5) return;
    dragged = true;
    const area = work.getBoundingClientRect();
    const distance = area.width - panel.offsetWidth;
    const x = Math.min(distance, Math.max(0, e.clientX - area.left - grab.offset));
    panel.classList.add('held','lift');
    panel.style.setProperty('--position', x + 'px');
    grab.left = x < distance / 2;
  });
  function release(commit) {
    if (!grab) return;
    const previous = grab;
    grab = null;
    if (handle.hasPointerCapture(previous.id)) handle.releasePointerCapture(previous.id);
    dock(commit ? previous.left : onLeft());
  }
  handle.addEventListener('pointerup', () => release(true));
  ['pointercancel','lostpointercapture'].forEach(type => handle.addEventListener(type, () => release(false)));
  window.addEventListener('blur', () => release(false));
  handle.addEventListener('click', e => {
    if (!dragged || e.detail === 0) dock(!onLeft());
    dragged = false;
  });
  handle.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      dock(e.key === 'ArrowLeft');
    } else if (e.key === 'Escape') release(false);
  });

  // Demonstrate the native side swap once, then leave the selected reply alone.
  const pointer = document.querySelector('.tour-pointer').cloneNode(true);
  pointer.setAttribute('class','swarm-pointer');
  pointer.setAttribute('aria-hidden','true');
  pointer.removeAttribute('height');
  pointer.removeAttribute('width');
  let started = false;
  let stopped = false;
  let sequence;
  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(sequence);
    pointer.remove();
    panel.classList.remove('lift');
    observer.disconnect();
  }
  function cue(delay, fn) {
    sequence = setTimeout(() => { if (!stopped) fn(); },delay);
  }
  function guide() {
    if (reduce.matches || stopped || document.hidden) return;
    if (!compact.matches) {
      work.append(pointer);
      pointer.animate([
        {left:'61%',top:'38%',opacity:0,offset:0},
        {left:'75.7%',top:'3.3%',opacity:1,offset:.23,easing:'ease-in-out'},
        {left:'75.7%',top:'3.3%',opacity:1,offset:.32,easing:'cubic-bezier(.18,.84,.17,1)'},
        {left:'27.15%',top:'3.3%',opacity:1,offset:.62},
        {left:'27.15%',top:'3.3%',opacity:1,offset:.7,easing:'ease-in-out'},
        {left:'12%',top:'34%',opacity:1,offset:.96},
        {left:'12%',top:'34%',opacity:0}
      ], {duration:2550,fill:'forwards'});
    }
    cue(575, () => {
      if (!compact.matches) panel.classList.add('lift');
      cue(240, () => {
        if (!compact.matches) work.setAttribute('data-left','');
        cue(770, () => {
          panel.classList.remove('lift');
          cue(875, () => {
            choose('critic');
            cue(2900, () => { choose('editor'); stop(); });
          });
        });
      });
    });
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (started) {
      if (!entry.isIntersecting) stop();
    } else if (entry.intersectionRatio >= .58 && !document.hidden) {
      started = true;
      Promise.all([...work.querySelectorAll('img')].map(img => img.decode())).then(() => {
        if (!stopped) cue(1800, guide);
      },stop);
    }
  },{threshold:[0,.58]});
  if (!reduce.matches) observer.observe(work);
  for (const type of ['pointerdown','focusin','keydown']) section.addEventListener(type, stop, {once:true,capture:true});
  compact.addEventListener('change', () => {stop(); release(false); layout();});
  reduce.addEventListener('change',stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden && started) stop(); });
})();
