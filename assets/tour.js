// DREN 2.66.2 desktop captures. The timeline has no playback clock. Its sole input is scroll.
(() => {
  const root = document.querySelector('#tour');
  if (!root || !window.IntersectionObserver || !window.ResizeObserver) return;
  const frame = root.querySelector('.tour-frame');
  const plane = root.querySelector('.tour-plane');
  const screen = root.querySelector('.tour-screen');
  const pointer = root.querySelector('.tour-pointer');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const end = 20.4;
  const clamp = x => Math.min(1, Math.max(0, x));
  const mix = (a, b, f) => a + (b - a) * f;
  const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const ramp = (value, a, b) => ease((value - a) / (b - a));

  // Time, focus in the native 1320 × 800 window, landscape and portrait widths,
  // pitch, yaw and roll. A smooth tangent through each key keeps the dolly moving.
  const camera = [
    [0, 516, 644, 694, 365, 17, -19, -6],
    [.85, 571, 665, 490, 289, 10, -11, -3],
    [1.36, 589, 730, 427, 241, 6, -6, -2],
    [1.73, 576, 722, 415, 260, 4, -4, -1],
    [2.22, 463, 619, 512, 344, 3, 6, 1],
    [2.94, 464, 615, 535, 355, 4, 8, 1.6],
    [3.55, 820, 620, 1030, 682, 13, 1, 1],
    [4.11, 1181, 667, 305, 189, 5, -11, -4],
    [4.38, 1196, 673, 243, 164, 4, -8, -3],
    [5.95, 795, 386.5, 271, 172, 0, 0, 0],
    [6.16, 795, 386.5, 305, 183, 0, 0, 0],
    [6.49, 721, 324, 1080, 662, 6, 9, 3],
    [6.85, 492, 133, 630, 397, 7, 13, 4],
    [7.46, 449, 95, 434, 309, -9, 11, 3],
    [7.89, 457, 92, 344, 260, -8, 7, 2],
    [8.46, 481, 95, 390, 292, -4, 1, 0],
    [9.09, 459, 145, 481, 336, -3, -6, -1],
    [9.63, 445, 153, 504, 326, -3, -7, -1],
    [10.26, 179, 118, 421, 311, -6, 12, 3],
    [10.7, 160, 126, 386, 295, -5, 9, 2],
    [11.38, 183, 168, 428, 323, 4, 4, 1],
    [12.15, 679, 205, 1156, 646, -10, -4, -2],
    [12.91, 447, 204, 504, 365, -1, 7, 2],
    [13.36, 453, 206, 550, 363, 2, 4, 1],
    [14.05, 785, 345, 1110, 634, 4, -4, -1],
    [14.55, 763, 345, 1102, 602, 3, -4, -1],
    [15.2, 485, 265, 530, 354, 1, 8, 2],
    [15.93, 486, 321, 531, 371, 3, 10, 2],
    [16.37, 503, 349, 578, 405, 5, 9, 2],
    [17.05, 180, 194, 415, 313, 1, 13, 3],
    [17.54, 200, 227, 513, 359, 6, 7, 1],
    [18.17, 672, 372, 1102, 601, 8, -9, -3],
    [18.79, 1032, 380, 581, 414, 4, -12, -3],
    [19.37, 1039, 423, 590, 431, 2, -8, -2],
    [19.78, 1016, 455, 716, 496, 4, -7, -1],
    [end, 701, 384, 1650, 1014, 8, -10, -3]
  ];
  const slopes = camera.map((row, i) => row.map((v, k) => {
    const a = camera[i - 1], b = camera[i + 1];
    if (!a || !b || (v - a[k]) * (b[k] - v) <= 0) return 0;
    const left = (v - a[k]) / (row[0] - a[0]);
    const right = (b[k] - v) / (b[0] - row[0]);
    return 2 * left * right / (left + right);
  }));
  function lens(t) {
    const i = Math.max(1, camera.findIndex(row => row[0] >= t));
    const a = camera[i - 1], b = camera[i];
    const span = b[0] - a[0], u = (t - a[0]) / span;
    return a.map((v, k) => mix(v, b[k], ease(u)) + u * (1 - u) * span *
      ((1 - u) * slopes[i - 1][k] - u * slopes[i][k]));
  }

  // Cursor pressure is keyed to the original press, drag and release events.
  const gestures = [
    [0, 730, 610], [.84, 640, 689], [1.04, 640, 689, 1], [1.25, 640, 689],
    [1.53, 592, 761], [1.67, 592, 761, 1], [1.8, 592, 761], [2.12, 390, 636],
    [2.21, 390, 636, 1], [2.51, 583, 660], [2.95, 611, 661],
    [3.63, 1020, 619], [4.11, 1240, 690], [4.32, 1240, 690, 1], [4.52, 1240, 690],
    [6.64, 723, 349], [7.48, 392, 61], [7.68, 392, 61, 1], [8.36, 491, 61, 1],
    [8.52, 491, 61], [9.35, 463, 213], [9.67, 455, 210],
    [10.35, 138, 80], [10.53, 138, 80, 1], [11.29, 153, 175, 1], [11.48, 153, 175],
    [12.1, 300, 167], [12.55, 337, 194], [12.74, 337, 194, 1],
    [13.27, 438, 194, 1], [13.44, 438, 194], [14.19, 736, 420],
    [14.89, 523, 194], [15.02, 523, 194, 1], [15.25, 368, 251],
    [15.38, 368, 251, 1], [15.77, 513, 291], [16.22, 554, 352],
    [16.98, 145, 176], [17.12, 145, 176, 1], [17.53, 156, 224, 1],
    [17.68, 156, 224], [18.17, 533, 328], [18.67, 1119, 368],
    [18.8, 1119, 368, 1], [19.05, 1119, 398], [19.2, 1119, 398, 1],
    [19.41, 1119, 398], [end, 1187, 543]
  ];
  function cursor(t, width) {
    const i = Math.max(1, gestures.findIndex(row => row[0] >= t));
    const [ta, ax, ay, down = 0] = gestures[i - 1];
    const [tb, bx, by, up = 0] = gestures[i];
    const f = ramp(t, ta, tb);
    const arc = down && up ? 0 : Math.min(46, Math.abs(bx - ax) / 6) * Math.sin(f * Math.PI);
    const size = Math.min(1.13, Math.max(.58, width / 590)) * (1 - .22 * mix(down, up, f));
    const x = mix(ax, bx, f), y = mix(ay, by, f) - arc;
    pointer.style.transform = `translate(${x*3-9}px,${y*3-7}px) scale(${size})`;
    pointer.style.opacity = (1 - ramp(t, 4.4, 4.63) + ramp(t, 6.85, 7.35)) * (1 - ramp(t, 19.45, 20.13));
  }

  // Keep native resolution in close-ups. Only the regions under a moving glass
  // control or text caret need a sequence of frames.
  const captures = new Map();
  const make = (name, x = 0, y = 0, width = 1320, height = 800, cols = 1, rows = 1) => {
    const image = new Image();
    image.alt = '';
    image.decoding = 'async';
    image.width = 3 * width * cols;
    image.height = 3 * height * rows;
    const node = cols === 1 ? image : document.createElement('span');
    if (node !== image) {
      node.style.width = width * 3 + 'px';
      node.style.height = height * 3 + 'px';
      node.append(image);
    }
    node.style.left = x * 3 + 'px';
    node.style.top = y * 3 + 'px';
    captures.set(name, {node, image, cols, width, height});
  };
  make('chat');
  make('mode', 521, 706, 142, 111);
  make('agent');
  make('hover', 1219, 670, 43, 42);
  make('press', 1219, 670, 43, 42);
  make('typing', 320, 615, 218, 37, 6, 6);
  make('swarm');
  make('blur', 282, 12, 1026, 749);
  make('flight', 0, 0, 228, 228);
  make('lens', 330, 30, 290, 66, 5, 6);
  make('team', 0, 0, 1320, 528);
  make('insight-drag', 12, 46, 254, 170, 5, 6);
  make('model', 0, 0, 1320, 615);
  make('arch-drag', 282, 160, 296, 70, 5, 6);
  make('arch', 0, 0, 1320, 720);
  make('tensors', 0, 0, 1320, 620);
  make('filter', 298, 240, 104, 25, 3, 2);
  make('query', 286, 222, 1034, 398);
  make('tune-drag', 12, 134, 254, 132, 5, 6);
  make('training');
  make('rank', 900, 300, 372, 172);
  make('adapt', 794, 329, 494, 338);

  const visible = new Set();
  const add = (name, opacity = 1, index = 0) => {
    const {node, image, width, height, cols} = captures.get(name);
    visible.add(node);
    node.style.opacity = opacity;
    if (cols > 1) {
      const x = -width * 3 * (index % cols);
      const y = -height * 3 * Math.floor(index / cols);
      image.style.transform = `translate(${x}px,${y}px)`;
    }
    return node;
  };

  function paint(t) {
    const [, cx, cy, wide, narrow, pitch, yaw, roll] = lens(t);
    const portrait = ramp(aspect, 1.43, .76);
    let width = mix(wide, narrow, portrait);
    let x = cx, y = cy;
    visible.clear();

    function menu(name, from, to) {
      if (t <= from || t >= to) return;
      const progress = ramp(t, from, from + .16) * (1 - ramp(t, to - .08, to));
      const sheet = add(name, progress);
      sheet.style.transformOrigin = name === 'mode' ? '80% top' : '60% 40%';
      sheet.style.transform = 'scale(' + (.82 + .18 * progress) + ')';
    }
    function drag(name, from, to) {
      if (t < from || t >= to + .16) return;
      const i = t < to ? 24 * ramp(t, from, to) : 24 + 5 * (t - to) / .16;
      add(name, 1, Math.round(i));
    }

    if (t < 5.89) {
      if (t < 1.87) add('chat');
      if (t > 1.69) add('agent', ramp(t, 1.69, 1.87));
      menu('mode', 1.05, 1.76);
      if (t > 2.24) add('typing', 1, Math.round(31 * clamp((t - 2.24) / .83)));
    }
    if (t > 4.05 && t < 4.72) add('hover', ramp(t, 4.05, 4.13) * (1 - ramp(t, 4.48, 4.72)));
    if (t > 4.23 && t < 4.41) add('press', ramp(t, 4.23, 4.30) * (1 - ramp(t, 4.36, 4.41)));

    // The 590 ms SwarmEntrance timing curve, captured blur and glass emblem.
    // Track the actual arc in window space so it stays framed through the dive.
    if (t >= 4.38 && t < 6.76) {
      const k = t < 5.95 ? .54 * (t - 4.38) / 1.57 : .54 + .46 * (t - 5.95) / .81;
      const u = ease(k / .54), fade = 1 - ramp(k, .58, 1);
      const bx = 1239 - 444 * u, by = 689 - 302.5 * u - 136 * u * (1 - u);
      const size = 34 + 85 * (1 - (1 - u) ** 2) - 10 * ramp(k, .42, .61);
      if (t < 5.95) {
        x = bx - 43 * (1 - u);
        y = by - 16 * (1 - u);
        width += Math.sin(Math.PI * u) * (115 - 65 * portrait);
      }
      if (t >= 5.89) add('swarm');
      add('blur', ease(k / .44) * fade);
      const emblem = add('flight', fade * ramp(t, 4.38, 4.46));
      emblem.style.transform = `translate(${3*(bx - 114)}px,${3*(by - 114)}px) scale(${size/111.656})`;
    }
    if (t >= 6.76 && t < 8.56) add('swarm');
    if (t > 8.36 && t < 11.49) add('team', ramp(t, 8.36, 8.56));
    drag('lens', 7.68, 8.36);
    if (t > 11.29 && t < 13.46) add('model', ramp(t, 11.29, 11.49));
    drag('insight-drag', 10.53, 11.29);
    if (t > 13.27 && t < 15.16) add('arch', ramp(t, 13.27, 13.46));
    drag('arch-drag', 12.74, 13.27);
    if (t > 15.02 && t < 17.74) {
      add('tensors', ramp(t, 15.02, 15.16));
      if (t > 15.4 && t < 15.85) add('filter', 1, Math.floor(6 * (t - 15.4) / .45));
      if (t >= 15.85) add('query');
    }
    if (t > 17.53) add('training', ramp(t, 17.53, 17.74));
    drag('tune-drag', 17.12, 17.53);
    menu('rank', 18.8, 19.25);
    if (t >= 19.2) add('adapt');

    let i = 0;
    for (const node of visible) {
      const old = screen.children[i++];
      if (old !== node) screen.insertBefore(node, old || null);
    }
    while (screen.children.length > i) screen.lastChild.remove();
    const zoom = frameWidth / (3 * width);
    plane.style.transform = `perspective(${frameWidth * 1.12}px) rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${roll}deg) scale(${zoom}) translate(${-3*x}px,${-3*y}px)`;
    cursor(t, width);
  }

  let frameWidth, aspect, distance, position, target = 0, raf = 0, last = 0;
  let loaded = false, nearby = false;
  function animate(now) {
    raf = 0;
    const dt = Math.min(64, now - last);
    last = now;
    const gap = target - position;
    position = Math.abs(gap) < .002 ? target : mix(position, target, 1 - Math.exp(-dt / 65));
    paint(position);
    if (position !== target) raf = requestAnimationFrame(animate);
  }
  function update() {
    if (!nearby || root.hidden || motion.matches || !distance) return;
    target = end * clamp(-root.getBoundingClientRect().top / distance);
    if (position === undefined || Math.abs(position - target) > 3.5) position = target;
    if (!raf) {
      last = performance.now() - 16;
      raf = requestAnimationFrame(animate);
    }
  }
  function measure() {
    frameWidth = frame.clientWidth;
    aspect = frameWidth / Math.max(1, frame.clientHeight);
    distance = root.offsetHeight - root.firstElementChild.offsetHeight;
    update();
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    position = undefined;
  }
  function start() {
    if (!nearby || motion.matches || root.hidden) return stop();
    if (!loaded) {
      loaded = true;
      for (const [key, {image}] of captures) {
        image.onerror = () => { root.hidden = true; stop(); };
        // Prioritize the opening shot without competing with all four gallery videos.
        if (key !== 'chat' && key !== 'mode' && key !== 'agent') image.fetchPriority = 'low';
        image.src = 'assets/tour-' + key + '.webp';
      }
    }
    measure();
  }
  new IntersectionObserver(([entry]) => {
    nearby = entry.isIntersecting;
    start();
  }, {rootMargin: '65% 0px'}).observe(root);
  new ResizeObserver(measure).observe(root);
  motion.addEventListener('change', start);
  window.addEventListener('scroll', update, {passive: true});
  window.addEventListener('resize', measure);
  root.hidden = false;
})();
