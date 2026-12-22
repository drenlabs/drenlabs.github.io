// One recorded Goal loop. The alternate views use DREN 2.68.21's native panels.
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
  const media = section.querySelector('.run-film');
  const hint = panel.querySelector('[data-pick=assignment]');
  const wide = ['Watch','Task','Agent 2','Agent 3','Agent 4','Agent 5','Lead'];
  const small = ['Watch','Notes','Task','Agents','Lead'];
  const keys = labels => labels.map(x => x.toLowerCase().replace(' ', ''));
  const wideKeys = keys(wide), compactKeys = keys(small);
  let view = 'watch', agent = 'agent3', role = agent;
  let inView = false, playing = null;
  const setPoster = () => {
    media.poster = 'assets/native/caption-review' + (compact.matches ? '-mobile' : '') + '.webp';
  };
  function syncFilm() {
    const run = inView && !document.hidden && view === 'watch' && (playing ?? !reduce.matches);
    if (run) media.play().catch(() => {}); else media.pause();
  }
  function toggleFilm() {
    playing = media.paused;
    syncFilm();
  }
  function playbackState() {
    media.setAttribute('aria-pressed', String(!media.paused));
  }
  media.tabIndex = 0;
  media.setAttribute('role','button');
  media.addEventListener('play',playbackState);
  media.addEventListener('pause',playbackState);
  media.addEventListener('click',toggleFilm);
  media.addEventListener('keydown', e => {
    if (!['Enter',' '].includes(e.key)) return;
    e.preventDefault();
    toggleFilm();
  });
  media.addEventListener('error', () => {
    if (view === 'watch') choose('task');
  });
  setPoster();
  playbackState();
  new IntersectionObserver(entries => {
    // Anchor jumps can queue both the pre-scroll and final state together.
    const entry = entries.at(-1);
    inView = entry.isIntersecting && entry.intersectionRatio >= .05;
    syncFilm();
  }, {threshold: 0.05}).observe(media);
  reduce.addEventListener('change', () => { playing = null; syncFilm(); });
  document.addEventListener('visibilitychange',syncFilm);

  function show(name, assignment = false) {
    view = name === 'agents' ? agent : name;
    if (view.startsWith('agent')) agent = view;
    if (view === 'lead' || view.startsWith('agent')) role = view;
    work.hidden = view === 'watch';
    media.hidden = !work.hidden;
    work.toggleAttribute('data-notes', view === 'notes');
    panel.dataset.view = view;
    const capture = view + (assignment ? 'assignment' : '');
    shots.forEach(img => { img.hidden = img.dataset.shot !== capture; });
    const label = assignment ? 'Show reply' : 'Show assignment';
    hint.setAttribute('aria-label', label);
    hint.setAttribute('aria-pressed',String(assignment));
    hint.title = label;
    for (const cell of work.querySelectorAll('[data-result]')) {
      cell.classList.toggle('measured',cell.dataset.result === view);
    }
    syncFilm();
  }
  const useWide = glassSelector(tabs, wide, i => show(wideKeys[i]));
  const useSmall = glassSelector(mobileTabs, small, i => show(compactKeys[i]));
  function choose(name) {
    if (name.startsWith('agent')) agent = name;
    if (compact.matches) useSmall(compactKeys.indexOf(name.startsWith('agent') ? 'agents' : name));
    else useWide(wideKeys.indexOf(name));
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
    if (name === 'assignment') show(role, hint.getAttribute('aria-pressed') !== 'true');
    else if (name) choose(name === 'agents' ? role : name);
  });
  section.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !grab && view !== 'watch') {
      choose('watch');
      media.focus({preventScroll:true});
    }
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

  compact.addEventListener('change', () => {
    release(false);
    const at = media.currentTime;
    setPoster();
    if (media.currentSrc) {
      media.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(at) && at > 0) media.currentTime = at;
        syncFilm();
      },{once: true});
      media.load();
    }
    layout();
  });
})();
