const gallery = document.querySelector(".gallery");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const cards = [...document.querySelectorAll(".gallery .demo[data-film], .lab-shot .demo, .desktop-preview, .web-demo")].map(element => ({
  name: element.querySelector("h3")?.textContent ?? element.querySelector("video").getAttribute("aria-label"),
  shot: element.closest(".lab-shot, .desktop-preview, .web-demo"),
  container: element.querySelector(".media"),
  video: element.querySelector("video"),
  film: element.dataset.film,
  exploring: false,
  preference: "auto",
  playRequest: 0,
  pendingPlay: false,
  blocked: false,
  failed: false,
}));

let galleryVisible = false;
let pageActive = true;

function syncCard(card) {
  const playing = !card.video.paused && !card.video.ended;
  const expectsPlayback = wantsPlayback(card) && !card.blocked && !card.exploring;
  const pausedState = expectsPlayback ? "loading" : "idle";
  card.container.dataset.state = card.failed ? "failed" : playing ? "playing" : pausedState;
  card.video.setAttribute("aria-pressed", String(playing));
}

function wantsPlayback(card) {
  return card.preference === "auto" ? !reducedMotion.matches : card.preference === "play";
}

function pauseCard(card) {
  if (card.pendingPlay || !card.video.paused) {
    card.playRequest++;
    card.pendingPlay = false;
    card.video.pause();
  }
  syncCard(card);
}

function updateCard(card) {
  const visible = card.shot ? card.inView && !card.shot.inert : galleryVisible;
  if (preview.open || document.getElementById("replay")?.open || !visible || !pageActive || document.hidden || card.failed || card.exploring || !wantsPlayback(card)) {
    pauseCard(card);
    return;
  }
  if (card.blocked || card.pendingPlay || !card.video.paused) return;
  const request = ++card.playRequest;
  card.pendingPlay = true;
  card.video.play().catch(() => {
    // The video surface remains available for a gesture if autoplay is blocked.
    if (card.playRequest === request) card.blocked = true;
  }).finally(() => {
    if (card.playRequest !== request) return;
    card.pendingPlay = false;
    syncCard(card);
  });
}

function updateCards() {
  cards.forEach(updateCard);
}

function toggleCard(card) {
  if (card.failed) return;
  if (card.returnToFilm) { card.returnToFilm(); return; }
  if (!card.video.paused || card.pendingPlay) {
    card.preference = "pause";
  } else {
    card.preference = "play";
    card.blocked = false;
  }
  updateCard(card);
}

// A tiny, slowly blended copy of each film lights its own glass surround.
// Use the existing decoded frames without a pixel readback or a second player.
function edgeLight(card) {
  const surface = document.createElement('canvas');
  surface.className = 'edge-light';
  surface.setAttribute('aria-hidden', 'true');
  surface.width = 16;
  surface.height = 20;
  const light = surface.getContext('2d');
  if (!light) return () => {};
  card.container.before(surface);
  const frame = card.container.closest('figure');
  frame.addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.pointerType === 'touch') return;
    const bounds = frame.getBoundingClientRect();
    frame.style.setProperty('--lx', (event.clientX-bounds.left)/bounds.width*100 + '%');
    frame.style.setProperty('--ly', (event.clientY-bounds.top)/bounds.height*100 + '%');
  }, {passive:true});
  frame.addEventListener('pointerleave', () => {
    frame.style.removeProperty('--lx');
    frame.style.removeProperty('--ly');
  });
  let last;
  return source => {
    const now = performance.now();
    if (last != null && (reducedMotion.matches || now-last < 100)) return;
    light.globalAlpha = last == null ? 1 : .28;
    light.drawImage(source, 0, 0, surface.width, surface.height);
    last = now;
  };
}

// Paint decoded frames into the page so an embedded browser can composite them
// alongside the glass. A native video surface can be blank even while its clock advances.
function attachFrameSurface(card) {
  const video = card.video;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;
  canvas.className = "film-frame";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.backgroundImage = 'url("' + video.poster + '")';
  video.after(canvas);
  const reflect = edgeLight(card);
  let pendingFrame = null;
  const useVideoFrames = typeof video.requestVideoFrameCallback === "function";

  function paint() {
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth) return;
    if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth;
    if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    reflect(canvas);
  }
  function schedule() {
    if (pendingFrame !== null || video.paused || video.ended) return;
    pendingFrame = useVideoFrames ? video.requestVideoFrameCallback(next) : requestAnimationFrame(next);
  }
  function next() {
    pendingFrame = null;
    paint();
    schedule();
  }
  function stop() {
    if (pendingFrame !== null) {
      if (useVideoFrames) video.cancelVideoFrameCallback(pendingFrame);
      else cancelAnimationFrame(pendingFrame);
      pendingFrame = null;
    }
    paint();
  }
  video.addEventListener("loadeddata", paint);
  video.addEventListener("seeked", paint);
  video.addEventListener("playing", () => { paint(); schedule(); });
  video.addEventListener("pause", stop);
  video.addEventListener("ended", stop);
}

// The film keeps its place underneath the working controls. Changing a setting
// only affects this demo, and leaving it never restarts a manually paused film.
const preview = document.querySelector('.demo-window');
const expandedApp = preview.querySelector('.expanded-app');
const back = preview.querySelector('.back-to-film');
back.addEventListener('click', () => preview.close());
preview.addEventListener('click', event => {
  if (event.target !== preview) return;
  const rect = preview.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) preview.close();
});
let activeDemo;
function installDemo(card) {
  const {container, video, name, film} = card;
  const figure = container.closest('figure');
  const app = createDrenDemo(film, container, name);
  const action = document.createElement('button');
  action.type = 'button';
  action.className = 'demo-action';
  action.setAttribute('aria-controls', app.id);
  action.setAttribute('aria-haspopup', 'dialog');
  figure.querySelector('h3').after(action);
  let mode = '';
  let ignoreHover = false;
  let leaveTimer;
  function label() {
    action.textContent = card.exploring ? 'Expand demo' : 'Try it';
    action.setAttribute('aria-expanded', String(mode === 'expanded'));
    action.setAttribute('aria-label', action.textContent + ' — ' + name);
  }
  function close(focus = false) {
    clearTimeout(leaveTimer);
    if (!card.exploring || mode === 'expanded') return;
    if (focus) ignoreHover = true;
    activeDemo = null;
    mode = '';
    card.exploring = false;
    app.querySelectorAll('.glass-rail').forEach(rail => rail.dispatchEvent(new Event('demoexit')));
    app.inert = true;
    container.removeAttribute('data-interactive');
    container.removeAttribute('data-preview');
    video.tabIndex = card.failed ? -1 : 0;
    label();
    if (focus && !card.failed) video.focus({preventScroll:true});
    gallery.dispatchEvent(new Event('democlosed'));
    updateCard(card);
  }
  function open(reason) {
    clearTimeout(leaveTimer);
    if (mode === 'expanded' || (card.exploring && reason === 'hover')) return;
    if (!card.exploring) {
      activeDemo?.close();
      activeDemo = {figure, close};
      card.exploring = true;
      pauseCard(card);
      video.tabIndex = -1;
      app.dispatchEvent(new CustomEvent('demoenter', {detail:video.currentTime}));
      app.inert = false;
      container.dataset.interactive = '';
      label();
    }
    mode = reason;
    if (reason === 'hover') {
      container.dataset.preview = '';
      return;
    }

    // Move the live panel so expanding keeps the same edits and selection.
    preview.querySelector('h2').textContent = name;
    expandedApp.append(app);
    container.removeAttribute('data-preview');
    preview.addEventListener('close', () => {
      container.append(app);
      mode = '';
      close();
      ignoreHover = container.matches(':hover');
      action.focus({preventScroll:true});
      updateCards();
    }, {once:true});
    label();
    preview.showModal();
    updateCards();
  }
  function leave() {
    if (mode !== 'hover') return;
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(() => {
      if (mode === 'hover' && !figure.matches(':hover')) close();
    }, 120);
  }
  container.addEventListener('pointermove', e => {
    if (!ignoreHover && !e.buttons && (e.pointerType === 'mouse' || e.pointerType === 'pen')) open('hover');
  });
  container.addEventListener('pointerleave', () => { ignoreHover = false; leave(); });
  app.addEventListener('pointerdown', () => container.removeAttribute('data-preview'));
  app.addEventListener('focusin', event => {
    container.removeAttribute('data-preview');
    if (mode !== 'expanded' && event.target.matches('input, textarea, select, [role=listbox]')) mode = 'keyboard';
  });
  figure.addEventListener('pointerleave', leave);
  action.addEventListener('click', () => open('expanded'));
  video.addEventListener('click', e => {
    if (!e.defaultPrevented) open('expanded');
  });
  // Reveal the whole panel when keyboard focus moves into the clipped part of the row.
  figure.addEventListener('focusin', e => {
    if (!e.target.matches(':focus-visible')) return;
    const rect = figure.getBoundingClientRect();
    const rail = gallery.getBoundingClientRect();
    if (rect.left < rail.left || rect.right > rail.right) {
      figure.scrollIntoView({block:'nearest', inline:'start'});
    }
  });
  figure.addEventListener('keydown', e => {
    if (e.key === 'Escape' && card.exploring) {
      e.preventDefault();
      close(true);
    } else if (e.target === video && e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) open('expanded');
    } else if (card.exploring && e.key === 'Tab') mode = 'keyboard';
  });
  figure.addEventListener('focusout', e => {
    if (mode === 'keyboard' && e.relatedTarget && !figure.contains(e.relatedTarget)) close();
  });
  new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    if (!entry.isIntersecting && card.exploring) close();
  }).observe(container);
  label();
}
document.addEventListener('pointerdown', e => {
  if (!preview.open && activeDemo && !activeDemo.figure.contains(e.target)) activeDemo.close();
}, true);

for (const card of cards) {
  if (!card.shot?.matches(".desktop-preview,.web-demo")) attachFrameSurface(card);
  card.video.tabIndex = 0;
  card.video.setAttribute("role", "button");
  card.video.removeAttribute("aria-labelledby");
  card.video.setAttribute("aria-keyshortcuts", "Enter Space");
  if (card.film && typeof createDrenDemo === 'function'
      && (card.film !== 'inspect' || typeof drenRuns !== 'undefined')
      && (card.film !== 'tensors' || typeof drenSamples !== 'undefined') && (card.film !== 'tensors' || typeof drenTensors !== 'undefined')) {
    card.video.setAttribute("aria-label", 'Try ' + card.name + '. Space toggles playback.');
    installDemo(card);
  } else {
    card.video.setAttribute("aria-label", card.name + ' playback');
    card.video.addEventListener('click', () => toggleCard(card));
    card.video.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.repeat) toggleCard(card);
    });
  }
  card.video.addEventListener("keydown", event => {
    if (event.key === " ") event.preventDefault();
  });
  card.video.addEventListener("keyup", event => {
    if (event.key === " ") {
      event.preventDefault();
      toggleCard(card);
    }
  });
  for (const type of ["play", "pause", "ended"]) card.video.addEventListener(type, () => syncCard(card));
  const fallback = card.video.querySelector('source[type="video/mp4"]:not([media])');
  const failed = () => {
    if (card.failed) return;
    card.failed = true;
    pauseCard(card);
    const message = document.createElement("p");
    message.className = "media-failure";
    message.setAttribute("role", "status");
    const link = document.createElement("a");
    link.href = fallback.src;
    link.textContent = "Open the recording";
    message.append("This video could not play. ", link);
    card.container.append(message);
    card.video.tabIndex = -1;
    card.video.setAttribute("aria-disabled", "true");
  };
  card.video.addEventListener("error", failed);
  fallback.addEventListener("error", failed);
  syncCard(card);
}

// Bring one complete demo in from the left. Keep native snapping for swipes.
function installDemoCarousel() {
  let timer;
  let visible = false;
  let overAction = false;
  let touching = false;
  let dwell = 2200;
  gallery.dataset.rotate = '';
  function ready() {
    return visible && !reducedMotion.matches && !document.hidden && pageActive &&
      !overAction && !touching && !activeDemo && !document.querySelector('dialog[open]') &&
      !gallery.matches(':focus-visible') && !gallery.querySelector(':focus-visible, :target');
  }
  function schedule() {
    clearTimeout(timer);
    if (ready()) timer = setTimeout(advance, dwell);
  }
  function advance() {
    if (!ready()) return;
    const [first, second] = gallery.children;
    const stride = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    if (gallery.scrollWidth - gallery.clientWidth < stride - 1) return;
    dwell = 4600;
    const next = Math.max(0, gallery.scrollLeft - stride);
    if (gallery.scrollLeft <= 1) {
      // Place the offscreen card just left of the viewport without moving the
      // visible cards. Reuse the original controls, edits and video playheads.
      const last = gallery.lastElementChild;
      if (gallery.moveBefore) gallery.moveBefore(last, first);
      else {
        gallery.prepend(last);
        updateCards();
      }
      gallery.scrollLeft = stride;
    }
    requestAnimationFrame(() => {
      if (ready()) gallery.scrollTo({left: next, behavior: 'smooth'});
    });
    schedule();
  }
  new IntersectionObserver(entries => {
    visible = entries.at(-1).intersectionRatio >= .32;
    if (visible) dwell = 2200;
    schedule();
  }, {threshold:[0, .32]}).observe(gallery);
  // Leave time to click the action even after leaving the live preview.
  for (const action of gallery.querySelectorAll('.demo-action')) {
    action.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') { overAction = true; schedule(); }
    });
    action.addEventListener('pointerleave', () => { overAction = false; schedule(); });
  }
  gallery.addEventListener('pointerdown', () => { touching = true; schedule(); }, {passive:true});
  function release() {
    if (!touching) return;
    touching = false;
    schedule();
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  gallery.addEventListener('scroll', () => schedule(), {passive:true});
  gallery.addEventListener('focusin', () => schedule());
  gallery.addEventListener('focusout', () => requestAnimationFrame(() => schedule()));
  gallery.addEventListener('democlosed', () => schedule());
  for (const modal of document.querySelectorAll('dialog')) modal.addEventListener('close', () => schedule());
  document.addEventListener('visibilitychange', () => schedule());
  reducedMotion.addEventListener('change', () => schedule());
  window.addEventListener('pageshow', () => schedule());
  window.addEventListener('hashchange', () => schedule());
}
installDemoCarousel();

// A deep link or a fast scroll can deliver several visibility changes together.
// This observer watches one element, so only its last entry is current.
const view = new IntersectionObserver(entries => {
  const entry = entries[entries.length - 1];
  galleryVisible = entry.isIntersecting && entry.intersectionRatio > 0;
  updateCards();
}, {threshold:[0, .001]});
view.observe(gallery);

const visible = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const card = cards.find(item => item.container === entry.target);
    card.inView = entry.isIntersecting;
    updateCard(card);
  }
});
for (const card of cards) if (card.shot) visible.observe(card.container);

// Let scroll position choose the demonstration. Each film keeps its own clock.
function installLabTour(tour) {
  const shots = cards.filter(card => card.shot && tour.contains(card.shot));
  const wide = matchMedia('(min-width: 940px) and (min-height: 580px)');
  const boundary = tour.querySelectorAll('.lab-story')[1];
  function setHidden(card, hidden) {
    if (card.shot.inert === hidden) return;
    card.shot.inert = hidden;
    updateCard(card);
  }
  let frame = 0;
  let last = null;
  function position() {
    frame = 0;
    const y = boundary.getBoundingClientRect().top / window.innerHeight;
    if (last === y) return;
    // A small dead zone keeps touchpad jitter from repeatedly switching films.
    const showSecond = last === null ? y < .5 : y < (shots[0].shot.inert ? .54 : .46);
    last = y;
    const t = Math.max(0, 1 - Math.abs(.5 - y) / .32);
    tour.style.setProperty('--depth', t * t * (3 - 2 * t));
    setHidden(shots[0], showSecond);
    setHidden(shots[1], !showSecond);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(position);
  }
  function layout() {
    const height = shots[0].container.offsetHeight;
    const pin = wide.matches && !reducedMotion.matches && height + 100 < window.innerHeight;
    tour.toggleAttribute('data-pinned', pin);
    if (pin) {
      window.addEventListener('scroll', schedule, { passive: true });
      position();
    } else {
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
      frame = 0;
      last = null;
      for (const card of shots) setHidden(card, false);
    }
  }
  new ResizeObserver(layout).observe(tour);
  window.addEventListener('resize', layout);
  reducedMotion.addEventListener('change', layout);
  layout();
}
const labTour = document.querySelector('.lab-tour');
if (labTour) installLabTour(labTour);

document.addEventListener("visibilitychange", updateCards);
window.addEventListener("pagehide", () => { pageActive = false; updateCards(); });
window.addEventListener("pageshow", () => { pageActive = true; updateCards(); });
reducedMotion.addEventListener("change", () => {
  for (const card of cards) {
    if (card.preference === "play") card.preference = "auto";
  }
  updateCards();
});
