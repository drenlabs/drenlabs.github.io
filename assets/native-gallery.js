const gallery = document.querySelector(".gallery");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const cards = [...gallery.querySelectorAll(".demo")].map(element => ({
  name: element.querySelector("h2").textContent,
  container: element.querySelector(".media"),
  video: element.querySelector("video"),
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
  const expectsPlayback = wantsPlayback(card) && !card.blocked;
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
  if (!galleryVisible || !pageActive || document.hidden || card.failed || !wantsPlayback(card)) {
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
  if (!card.video.paused || card.pendingPlay) {
    card.preference = "pause";
  } else {
    card.preference = "play";
    card.blocked = false;
  }
  updateCard(card);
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
  let pendingFrame = null;
  const useVideoFrames = typeof video.requestVideoFrameCallback === "function";

  function paint() {
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth) return;
    if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth;
    if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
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
  return canvas;
}

// Video sources are selected at load time. Re-select on a layout change,
// keeping the visitor's place and any manual pause.
function watchLayout(card, surface) {
  const video = card.video;
  const wideSource = video.querySelector("source[media]");
  if (!wideSource) return;
  const wide = matchMedia(wideSource.media);
  const portraitPoster = video.poster;
  function updatePoster() {
    video.poster = wide.matches ? video.dataset.widePoster : portraitPoster;
    if (surface) surface.style.backgroundImage = 'url("' + video.poster + '")';
  }
  updatePoster();
  wide.addEventListener("change", () => {
    if (card.failed) return;
    const time = video.currentTime;
    pauseCard(card);
    updatePoster();
    if (surface) surface.getContext("2d").clearRect(0, 0, surface.width, surface.height);
    video.load();
    if (time > 0) video.currentTime = time;
    updateCard(card);
  });
}

for (const card of cards) {
  const surface = attachFrameSurface(card);
  watchLayout(card, surface);
  card.video.tabIndex = 0;
  card.video.setAttribute("role", "button");
  card.video.removeAttribute("aria-labelledby");
  card.video.setAttribute("aria-label", card.name + " playback");
  card.video.addEventListener("click", event => {
    if (!event.defaultPrevented) toggleCard(card);
  });
  card.video.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (!event.repeat && event.key === "Enter") toggleCard(card);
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

// Both recordings keep their clocks running as the visitor scrolls between them.
const view = new IntersectionObserver(([entry]) => {
  galleryVisible = entry.isIntersecting && entry.intersectionRatio > 0;
  updateCards();
}, {threshold:[0, .001]});
view.observe(gallery);

document.addEventListener("visibilitychange", updateCards);
window.addEventListener("pagehide", () => { pageActive = false; updateCards(); });
window.addEventListener("pageshow", () => { pageActive = true; updateCards(); });
reducedMotion.addEventListener("change", () => {
  for (const card of cards) {
    if (card.preference === "play") card.preference = "auto";
  }
  updateCards();
});
