// The two faces follow the sweep and blade in dren-mark.svg (256 × 256).
(() => {
  const canvas = document.querySelector('.point-mark');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sweep = 'M24 45H145C194 45 232 79 232 125C232 174 193 211 143 211H24';
  const inner = 'M49 74H143C177 74 202 95 202 126C202 158 177 183 141 183H45';
  const blade = 'M26 114H174L155 140H26Z';
  const cuts = new Path2D('M133 121H137L129 132H125ZM143 121H147L139 132H135Z');

  const points = [];
  const clamp = x => Math.min(1, Math.max(0, x));
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  function sample(d, count) {
    path.setAttribute('d', d);
    const length = path.getTotalLength();
    return Array.from({length: count + 1}, (_, i) => path.getPointAtLength(length * i / count));
  }

  function build(step) {
    points.length = 0;
    // Keep the outline's arc length (u) and width (v) through the extrusion.
    // This lets an entire row curl and unfold together, down to the bevel.
    function point(x, y, z, rim, power, u, v, bar = false) {
      const turn = bar ? 2.9 * u + 2.4 : 8.4 * (u - .5);
      const twist = turn + 1.04 * (v - .5) + z / 88;
      const radius = (bar ? 52 : 80) + 17 * (v - .5) + .8 * z;
      const side = Math.abs(2 * u - 1);
      const start = bar ? .43 + u * .19 : .22 * side + .055 * v;
      const end = bar ? .82 + u * .18 : .53 + side * .25 + .055 * v;
      points.push({
        x: x - 128, y: y - 128, z, rim, power, band: Math.round((y - 45) * 32 / 166),
        // Each stream has a 3D orbit and approaches the finished mark tangentially.
        x0: Math.cos(twist) * radius, z0: Math.sin(twist) * radius,
        y0: (u - .5) * (bar ? 88 : 150) + Math.sin(turn * 2) * 12 + (v - .5) * 26 + z * .45,
        bend: (bar ? -1 : 1) * 39 * Math.sin(twist),
        start, speed: 1 / (end - start)
      });
    }
    function bladePoint(x, y, z, rim, power) {
      const v = (y - 114) / 26;
      point(x, y, z, rim, power, (x - 26) / (148 - 19 * v), v, true);
    }
    // Rows wrap the bend, continuing down the extruded edges.
    const n = Math.round(439 / step), m = Math.round(28 / step);
    const outerRow = sample(sweep, n), innerRow = sample(inner, n);
    const side = sample(blade, Math.round(334 / step));
    for (let z = -14; z < 13; z += 3.5) {
      const power = z === -14 ? .83 : .33 + .24 * Math.cos(z / 5);
      for (let i = 0; i <= n; i++) {
        point(outerRow[i].x, outerRow[i].y, z, true, power, i / n, 0);
        point(innerRow[i].x, innerRow[i].y, z, true, power, i / n, 1);
      }
      for (const p of side) bladePoint(p.x, p.y, z, true, power);
      for (let j = 1; j < m; j++) {
        const t = j / m;
        point(24 + t * 25, 45 + t * 29, z, true, power, 0, t);
        point(24 + t * 21, 211 - t * 28, z, true, power, 1, t);
      }
    }
    for (let i = 0; i <= n; i++) {
      const a = outerRow[i], b = innerRow[i];
      for (let j = 0; j <= m; j++) {
        const t = j / m;
        point(a.x + t * (b.x - a.x), a.y + t * (b.y - a.y), 14, false,
          i === 0 || i === n || j === 0 || j === m ? 1.17 : .86, i / n, t);
      }
    }
    const height = Math.round(26 / step), width = Math.round(139 / step);
    for (let j = 0; j <= height; j++) {
      const y = 114 + 26 * j / height;
      for (let i = 0; i <= width; i++) {
        const x = 26 + (148 - 19 * j / height) * i / width;
        if (!ctx.isPointInPath(cuts, x, y))
          bladePoint(x, y, 14, false, i === 0 || i === width || j === 0 || j === height ? 1.17 : .87);
      }
    }
  }

  // A sprite atlas keeps the soft light and pin-sharp centers off the hot path.
  const dots = document.createElement('canvas');
  dots.width = 32 * 16;
  dots.height = 32 * 33;
  const brush = dots.getContext('2d');
  for (let row = 0; row <= 32; row++) {
    for (let col = 0; col < 16; col++) {
      const x = col * 32 + 16, y = row * 32 + 16;
      const glow = brush.createRadialGradient(x, y, 0, x, y, 16);
      const hue = 327 - row * 2.05;
      const intensity = col / 15;
      const color = (l, alpha) => `hsla(${hue},100%,${l}%,${alpha})`;
      glow.addColorStop(0, color(61 + intensity * 39, intensity));
      glow.addColorStop(.22, color(52 + intensity * 35, intensity));
      glow.addColorStop(.34, color(60, intensity * .37));
      glow.addColorStop(.49, color(56, intensity * .12));
      glow.addColorStop(1, color(50, 0));
      brush.fillStyle = glow;
      brush.fillRect(x - 16, y - 16, 32, 32);
    }
  }

  const smooth = x => x * x * (3 - 2 * x);
  let visible = false, frame = 0, previous = 0, time = 0;
  let lastProgress = -1, lastScroll = -1;
  let targetX = 0, targetY = 0, dx = 0, dy = 0, spacing;
  function resize() {
    const w = canvas.clientWidth;
    const unit = Math.max(1, Math.min(172, Math.round(w * Math.max(2, devicePixelRatio) / 7)));
    canvas.width = unit * 7;
    canvas.height = unit * 6;
    lastProgress = -1;
    spacing = w < 300 ? 3.3 : 2.35;
    build(spacing);
    if (visible) paint();
  }

  function paint() {
    const {width, height} = canvas;
    const bounds = canvas.getBoundingClientRect();
    // Scrub the assembly in both directions. Hand off to idle tilt only
    // once the silhouette is in place, without replaying on a deep link.
    const center = bounds.top + bounds.height / 2;
    const start = innerHeight + .34 * bounds.height;
    // Small, stacked marks fit in the viewport sooner than large ones.
    const end = Math.max(.57 * innerHeight, Math.min(.72 * innerHeight, .84 * innerHeight - bounds.height / 2));
    const progress = reduced.matches ? 1 : clamp((start - center) / (start - end));
    if (progress === lastProgress && progress <= .82) return;
    lastProgress = progress;
    const turn = 1 - smooth(progress);
    const free = smooth(clamp((progress - .82) / .18));
    const yaw = -.24 + free * (.12 * Math.sin(time * .47) + dx * .25) - turn * .75;
    const pitch = -.15 + free * (.08 * Math.sin(time * .71) + dy * .2) + turn * .24;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const light = free * (102 * Math.sin(.64 * time + .38) + dx * 59) + (1 - free) * (135 - progress * 205);
    const scale = width / (262 + 30 * turn);
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of points) {
      const s = smooth(clamp((progress - p.start) * p.speed));
      const arc = 4 * s * (1 - s);
      const px = p.x0 + (p.x - p.x0) * s + arc * p.bend;
      const py = p.y0 + (p.y - p.y0) * s;
      const pz = p.z0 + (p.z - p.z0) * s + arc * 29;
      const x = cy * px + sy * pz;
      const depth = cy * pz - sy * px;
      const y = cp * py + sp * depth;
      const z = cp * depth - sp * py;
      const k = scale * 600 / (600 - z);
      const shine = (x + y * .48 - light) / 26;
      const gloss = 1 / (1 + shine * shine);
      const brightness = p.power * (.52 + s * .17 + gloss * .45 + z / 420 + arc * .12);
      const index = Math.min(15, Math.round(brightness * (p.rim ? 8 : 15)));
      const size = spacing * k * (p.rim ? 1.48 : 1.85 + gloss * .38) * (.79 + .21 * s);
      ctx.drawImage(dots, index * 32, p.band * 32, 32, 32,
        width / 2 + x * k - size / 2, height / 2 + y * k - size / 2, size, size);
    }
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    // Follow scrolling every frame. Limit the quieter idle motion separately.
    if (scrollY === lastScroll && now - previous < 1000 / 36) return;
    lastScroll = scrollY;
    const elapsed = Math.min(80, now - previous) / 1000;
    previous = now;
    time += elapsed;
    const follow = 1 - Math.exp(-elapsed * 4);
    dx += (targetX - dx) * follow;
    dy += (targetY - dy) * follow;
    paint();
  }
  function update() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden) return;
    if (reduced.matches) {
      time = dx = dy = 0;
      paint();
    } else {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  canvas.addEventListener('pointermove', event => {
    targetX = event.offsetX / canvas.clientWidth * 2 - 1;
    targetY = event.offsetY / canvas.clientHeight * 2 - 1;
  });
  canvas.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  reduced.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting;
    update();
  }).observe(canvas);
})();
