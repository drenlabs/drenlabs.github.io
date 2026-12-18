// Orthographic view of a sampled height field. Elevation projects upward on the screen.
(() => {
  const canvas = document.querySelector(".height-field");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const base = document.createElement("canvas");
  const baseCtx = base.getContext("2d");
  const shadeCount = 48;
  const paths = new Array(shadeCount);
  const shades = [];
  // Deep violet across the plane, saturated purple on slopes, pale lilac at the crest.
  const stops = [[96, 62, 166, .34], [142, 75, 219, .62], [194, 111, 255, .92], [249, 221, 255, 1]];
  for (let i = 0; i < shadeCount; i++) {
    const position = i / (shadeCount - 1) * (stops.length - 1);
    const left = Math.min(stops.length - 2, Math.floor(position));
    const rgba = stops[left].map((v, j) => v + (stops[left + 1][j] - v) * (position - left));
    shades.push('rgba(' + rgba.join(',') + ')');
  }

  const points = [];
  let width, height, rise, spreadX, spreadY, spacing, density;
  let pointer = null;
  let shoulderX = 0, shoulderY = 0;
  let grip = 0, gripTarget = 0, heldId = null, holdTimer = 0;
  let lastTime = 0;
  let frame = 0;

  function flush(surface) {
    for (let i = 0; i < paths.length; i++) {
      if (!paths[i]) continue;
      surface.fillStyle = shades[i];
      surface.fill(paths[i]);
      paths[i] = null;
    }
  }

  function dot(x, y, h, tone) {
    const shade = Math.max(0, Math.min(shadeCount - 1, Math.round(tone * (shadeCount - 1))));
    const path = paths[shade] || (paths[shade] = new Path2D());
    const radius = spacing * (.062 + .055 * h);
    path.moveTo(x + radius, y);
    path.arc(x, y, radius, 0, 2 * Math.PI);
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(base, 0, 0, width, height);
    const wide = width >= 1100;
    const peakX = pointer?.x ?? width * (wide ? .128 : .83);
    const peakY = pointer?.y ?? height * (wide ? .47 : .115);
    // Invert the projection at h=1 so the summit lands directly under the pointer.
    const elevation = rise * (1 + .45 * grip);
    const originY = peakY + elevation;
    const spanX = spreadX * (1 + .43 * grip);
    const spanY = spreadY * (1 + .48 * grip);
    const lagX = (shoulderX - peakX) / spanX;
    const lagY = (shoulderY - peakY + .23 * (shoulderX - peakX)) / spanY;
    const lag = pointer ? Math.hypot(lagX, lagY) : 0;
    const axisX = lag ? lagX / lag : 0, axisY = lag ? lagY / lag : 0;
    const stretch = lag / (1 + lag);
    const radiusX = spanX * (3.5 + 3.5 * stretch);
    const radiusY = spanY * (3.5 + 3.5 * stretch) + elevation;
    const left = peakX - radiusX, top = originY - radiusY;
    const patchW = radiusX * 2, patchH = radiusY * 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, patchW, patchH);
    ctx.clip();
    ctx.clearRect(left, top, patchW, patchH);

    for (const p of points) {
      if (p.x < left - 3 || p.x > left + patchW + 3 || p.y < top - 3 || p.y > top + patchH + elevation + 3) continue;
      const u = (p.x - peakX) / spanX;
      const v = (p.y - originY + .23 * (p.x - peakX)) / spanY;
      // Broaden the trailing face and tighten the leading one. Positive scaling
      // along the motion axis leaves the Gaussian's only maximum at the pointer.
      const along = u * axisX + v * axisY;
      const trailing = .5 + .5 * along / Math.sqrt(along * along + .12);
      const scale = 1 + stretch * (1.6 * trailing - .30);
      const distanceSquared = u * u + v * v + along * along * (1 / (scale * scale) - 1);
      const bump = Math.exp(-.5 * distanceSquared);
      const h = p.floor + (1 - p.floor) * bump;
      // Hold lifts the hill without displacing the surrounding terrain floor.
      const screenY = p.y - p.floor * rise - (elevation - p.floor * rise) * bump;
      if (Math.abs(p.x - peakX) < 3 && Math.abs(screenY - peakY) < 3) continue;
      const light = bump * (1 - p.floor) * (.82 - .11 * Math.max(-1, Math.min(1, v)));
      dot(p.x, screenY, h, Math.min(.91, p.tone + light));
    }
    flush(ctx);
    // Sample the exact maximum as well as the regular lattice points.
    dot(peakX, peakY, 1.2, 1);
    flush(ctx);
    ctx.restore();
  }

  function resize() {
    cancelAnimationFrame(frame);
    frame = 0;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    density = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2800000 / (width * height)));
    canvas.width = base.width = Math.round(width * density);
    canvas.height = base.height = Math.round(height * density);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    baseCtx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);

    spacing = Math.max(9, Math.min(14, width / 100), Math.sqrt(width * height / 14500));
    rise = Math.max(88, Math.min(168, width * .128, height * .215));
    spreadX = rise * 1.12;
    spreadY = rise * .65;
    const angle = -.36, cos = Math.cos(angle), sin = Math.sin(angle);
    const tilt = .62;
    // Derive the plane bounds from the viewport so raised points can enter from below.
    const farEdge = height + rise * 1.45 + spacing;
    const bounds = [[-spacing, -spacing], [width + spacing, -spacing],
      [-spacing, farEdge], [width + spacing, farEdge]];
    const columns = bounds.map(([x,y]) => (cos * x + sin * y / tilt) / spacing);
    const rows = bounds.map(([x,y]) => (-sin * x + cos * y / tilt) / spacing);
    const firstColumn = Math.floor(Math.min(...columns)), lastColumn = Math.ceil(Math.max(...columns));
    const firstRow = Math.floor(Math.min(...rows)), lastRow = Math.ceil(Math.max(...rows));
    points.length = 0;
    for (let row = firstRow; row <= lastRow; row++) {
      for (let col = firstColumn; col <= lastColumn; col++) {
        const x = (col * cos - row * sin) * spacing;
        const y = (col * sin + row * cos) * spacing * tilt;
        if (x < -3 || x > width + 3 || y < -3 || y > farEdge) continue;
        const ridge = Math.sin(x / 183 + y / 149 + .65 * Math.sin(y / 203));
        const cross = Math.cos(x / 133 - y / 184);
        const floor = .15 + .095 * ridge + .05 * cross;
        const tone = .025 + .62 * floor;
        points.push({x, y, floor, tone});
        dot(x, y - floor * rise, floor, tone);
      }
    }
    flush(baseCtx);
    if (pointer && (pointer.x > width || pointer.y > height)) pointer = null;
    shoulderX = pointer?.x ?? 0;
    shoulderY = pointer?.y ?? 0;
    clearTimeout(holdTimer);
    heldId = null;
    grip = gripTarget = 0;
    draw();
  }

  function animate(now) {
    frame = 0;
    if (!pointer || reduced.matches || document.hidden) return;
    const elapsed = Math.min(80, Math.max(0, now - lastTime));
    lastTime = now;
    const follow = -Math.expm1(-elapsed / 235);
    shoulderX += (pointer.x - shoulderX) * follow;
    shoulderY += (pointer.y - shoulderY) * follow;
    grip += (gripTarget - grip) * -Math.expm1(-elapsed / (gripTarget ? 380 : 310));
    const moving = Math.hypot(pointer.x - shoulderX, pointer.y - shoulderY) > .5;
    const lifting = Math.abs(grip - gripTarget) > .003;
    if (!moving) { shoulderX = pointer.x; shoulderY = pointer.y; }
    if (!lifting) grip = gripTarget;
    draw();
    if (moving || lifting) frame = requestAnimationFrame(animate);
  }

  function schedule() {
    if (frame || reduced.matches || document.hidden) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(animate);
  }

  function track(event) {
    if (!event.isPrimary || reduced.matches || document.hidden) return;
    if (event.pointerId === heldId && !event.buttons) release(event);
    if (pointer?.x === event.clientX && pointer?.y === event.clientY) return;
    if (!pointer) { shoulderX = event.clientX; shoulderY = event.clientY; }
    pointer = {x: event.clientX, y: event.clientY};
    schedule();
  }

  function press(event) {
    if (!event.isPrimary || event.button !== 0 || reduced.matches) return;
    track(event);
    heldId = event.pointerId;
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => { gripTarget = 1; schedule(); }, 170);
  }

  function release(event) {
    if (event.pointerId !== undefined && event.pointerId !== heldId) return;
    clearTimeout(holdTimer);
    heldId = null;
    gripTarget = 0;
    if (grip) schedule();
  }

  window.addEventListener("pointermove", track, {passive: true, capture: true});
  window.addEventListener("pointerdown", press, {passive: true, capture: true});
  window.addEventListener("pointerup", release, {passive: true, capture: true});
  window.addEventListener("pointercancel", release, {passive: true, capture: true});
  window.addEventListener("blur", release);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      clearTimeout(holdTimer);
      heldId = null;
      gripTarget = 0;
    } else if (pointer) schedule();
  });
  window.addEventListener("resize", resize);
  reduced.addEventListener("change", () => { pointer = null; resize(); });
  resize();
})();
