// The held lens samples the same frame that is already on screen.
for (const lens of document.querySelectorAll(".media > .glass-lens")) {
  const media = lens.closest(".media");
  const video = media.querySelector("video");
  const canvas = lens.querySelector("canvas");
  const context = canvas.getContext("2d");
  const wideShot = !media.closest('.gallery');
  let poster;
  let grip;
  let frame;
  let suppressClick = false;

  let holdTimer;

  function place() {
    const bounds = media.getBoundingClientRect();
    const width = lens.offsetWidth, height = lens.offsetHeight;
    // Bring the touch lens just above the finger so its contents stay visible.
    const offset = grip.touch ? height / 2 + 12 : 0;
    const x = Math.max(0, Math.min(bounds.width - width, grip.x - bounds.left - width / 2));
    const y = Math.max(0, Math.min(bounds.height - height, grip.y - bounds.top - height / 2 - offset));
    lens.style.setProperty("--lens-x", x + "px");
    lens.style.setProperty("--lens-y", y + "px");
  }

  function paint() {
    if (!grip || !context) return;
    const source = video.readyState >= 2 && video.videoWidth ? video : poster;
    const width = source === video ? video.videoWidth : poster?.naturalWidth;
    const height = source === video ? video.videoHeight : poster?.naturalHeight;
    if (width && height) {
      const view = video.getBoundingClientRect();
      const sample = canvas.getBoundingClientRect();
      const fit = Math.min(view.width / width, view.height / height);
      if (fit > 0 && sample.width > 0 && sample.height > 0) {
        // Match the video's object-fit: contain, including any letterbox margins.
        const imageLeft = view.left + (view.width - width * fit) / 2;
        const imageTop = view.top + (view.height - height * fit) / 2;
        // On a wide desktop recording, magnify the point under the pointer.
        // The raised glass itself moves away from the fingertip.
        const magnification = wideShot ? Math.max(1.65, Math.min(3.8, .9 / fit)) : 1.073;
        const x = wideShot ? grip.x : sample.left + sample.width / 2;
        const y = wideShot ? grip.y : sample.top + sample.height / 2;
        const sw = sample.width / (fit * magnification);
        const sh = sample.height / (fit * magnification);
        const centerX = Math.max(sw / 2, Math.min(width - sw / 2, (x - imageLeft) / fit));
        const centerY = Math.max(sh / 2, Math.min(height - sh / 2, (y - imageTop) / fit));
        const density = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.round(sample.width * density);
        const h = Math.round(sample.height * density);
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        context.clearRect(0, 0, w, h);
        context.drawImage(source, centerX - sw / 2, centerY - sh / 2, sw, sh, 0, 0, w, h);
      }
    }
    frame = requestAnimationFrame(paint);
  }

  function lift() {
    if (!grip || grip.active) return;
    clearTimeout(holdTimer);
    grip.active = true;
    if (video.readyState < 2 && video.poster && poster?.src !== video.poster) {
      poster = new Image();
      poster.src = video.poster;
    }
    place();
    lens.dataset.held = "";
    paint();
  }

  function finish(cancelled) {
    if (!grip) return;
    suppressClick = cancelled || grip.active;
    const id = grip.id;
    grip = null;
    clearTimeout(holdTimer);
    cancelAnimationFrame(frame);
    lens.removeAttribute("data-held");
    if (video.hasPointerCapture(id)) video.releasePointerCapture(id);
  }

  video.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || grip) return;
    suppressClick = false;
    grip = {
      id: event.pointerId, touch: event.pointerType === "touch", active: false,
      startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY
    };
    video.setPointerCapture(event.pointerId);
    holdTimer = setTimeout(lift, 175);
  });

  video.addEventListener("pointermove", event => {
    if (event.pointerId !== grip?.id) return;
    grip.x = event.clientX;
    grip.y = event.clientY;
    if (grip.active) {
      place();
    } else if (Math.hypot(grip.x - grip.startX, grip.y - grip.startY) >= 7) {
      if (grip.touch) finish(true);
      else lift();
    }
  });
  // An early swipe scrolls the page. A deliberate long hold
  // claims subsequent touch moves so the visitor can steer the raised lens.
  video.addEventListener("touchmove", event => {
    if (grip?.active && event.cancelable) event.preventDefault();
  }, {passive:false});
  video.addEventListener("contextmenu", event => {
    if (grip?.active) event.preventDefault();
  });
  video.addEventListener("pointerup", event => {
    if (event.pointerId === grip?.id) finish(false);
  });
  for (const type of ["pointercancel", "lostpointercapture"]) {
    video.addEventListener(type, event => {
      if (event.pointerId === grip?.id) finish(true);
    });
  }
  video.addEventListener("keydown", event => {
    if (event.key === "Escape") finish(true);
  });
  window.addEventListener("blur", () => finish(true));
  window.addEventListener("resize", () => finish(true));
  video.addEventListener("click", event => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.stopImmediatePropagation();
    event.preventDefault();
  }, true);
}
