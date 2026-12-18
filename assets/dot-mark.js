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
    const point = (x, y, z, rim, power) => points.push({
      x: x - 128, y: y - 128, z, rim, power, band: Math.round((y - 45) * 32 / 166)
    });
    // Rows wrap the bend, continuing down the extruded edges.
    const n = Math.round(439 / step), m = Math.round(28 / step);
    const outerRow = sample(sweep, n), innerRow = sample(inner, n);
    const side = sample(blade, Math.round(334 / step));
    for (let z = -14; z < 13; z += 3.5) {
      const power = z === -14 ? .83 : .33 + .24 * Math.cos(z / 5);
      for (const row of [outerRow, innerRow, side])
        for (const p of row) point(p.x, p.y, z, true, power);
      for (let j = 1; j < m; j++) {
        const t = j / m;
        point(24 + t * 25, 45 + t * 29, z, true, power);
        point(24 + t * 21, 211 - t * 28, z, true, power);
      }
    }
    for (let i = 0; i <= n; i++) {
      const a = outerRow[i], b = innerRow[i];
      for (let j = 0; j <= m; j++) {
        const t = j / m;
        point(a.x + t * (b.x - a.x), a.y + t * (b.y - a.y), 14, false,
          i === 0 || i === n || j === 0 || j === m ? 1.17 : .86);
      }
    }
    const height = Math.round(26 / step), width = Math.round(139 / step);
    for (let j = 0; j <= height; j++) {
      const y = 114 + 26 * j / height;
      for (let i = 0; i <= width; i++) {
        const x = 26 + (148 - 19 * j / height) * i / width;
        if (!ctx.isPointInPath(cuts, x, y))
          point(x, y, 14, false, i === 0 || i === width || j === 0 || j === height ? 1.17 : .87);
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

  let visible = false, frame = 0, previous = 0, time = 0;
  let targetX = 0, targetY = 0, dx = 0, dy = 0, spacing;
  function resize() {
    const w = canvas.clientWidth;
    const unit = Math.max(1, Math.min(172, Math.round(w * Math.max(2, devicePixelRatio) / 7)));
    canvas.width = unit * 7;
    canvas.height = unit * 6;
    spacing = w < 300 ? 3.3 : 2.35;
    build(spacing);
    if (visible) paint();
  }

  function paint() {
    const {width, height} = canvas;
    const bounds = canvas.getBoundingClientRect();
    const entry = reduced.matches ? 0 : clamp((bounds.top + bounds.height * .5 - innerHeight * .56) /
      (innerHeight * .44 + bounds.height * .5));
    const yaw = -.26 + .125 * Math.sin(time * .47) + dx * .24 - entry * entry * .94;
    const pitch = -.16 + .08 * Math.sin(time * .71) + dy * .2 + entry * .23;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const light = 102 * Math.sin(.64 * time + .38) + dx * 59;
    const scale = width / 262;
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of points) {
      const x = cy * p.x + sy * p.z;
      const depth = cy * p.z - sy * p.x;
      const y = cp * p.y + sp * depth;
      const z = cp * depth - sp * p.y;
      const k = scale * 600 / (600 - z);
      const shine = (x + y * .48 - light) / 26;
      const gloss = 1 / (1 + shine * shine);
      const brightness = p.power * (.69 + gloss * .45 + z / 430);
      const index = Math.min(15, Math.round(brightness * (p.rim ? 8 : 15)));
      const size = spacing * k * (p.rim ? 1.48 : 1.85 + gloss * .38);
      ctx.drawImage(dots, index * 32, p.band * 32, 32, 32,
        width / 2 + x * k - size / 2, height / 2 + y * k - size / 2, size, size);
    }
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - previous < 1000 / 36) return;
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
