// Native DREN 2.66.2 captures. Playback follows the selected chapter.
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
    [19.78, 1027, 525, 688, 513, 4, -7, -1],
    [end, 701, 384, 1650, 1014, 8, -10, -3]
  ];
  function path(camera) {
    const slopes = camera.map((row, i) => row.map((v, k) => {
      const a = camera[i - 1], b = camera[i + 1];
      if (!a || !b || (v - a[k]) * (b[k] - v) <= 0) return 0;
      const left = (v - a[k]) / (row[0] - a[0]);
      const right = (b[k] - v) / (b[0] - row[0]);
      return 2 * left * right / (left + right);
    }));
    return t => {
      const i = Math.max(1, camera.findIndex(row => row[0] >= t));
      const a = camera[i - 1], b = camera[i];
      const span = b[0] - a[0], u = (t - a[0]) / span;
      return a.map((v, k) => mix(v, b[k], ease(u)) + u * (1 - u) * span *
        ((1 - u) * slopes[i - 1][k] - u * slopes[i][k]));
    };
  }
  const lens = path(camera);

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
  function cursor(t, width, gestures, opacity) {
    const i = Math.max(1, gestures.findIndex(row => row[0] >= t));
    const [ta, ax, ay, down = 0] = gestures[i - 1];
    const [tb, bx, by, up = 0] = gestures[i];
    const f = ramp(t, ta, tb);
    const arc = down && up ? 0 : Math.min(46, Math.abs(bx - ax) / 6) * Math.sin(f * Math.PI);
    const size = Math.min(1.13, Math.max(.58, width / 590)) * (1 - .22 * mix(down, up, f));
    const x = mix(ax, bx, f), y = mix(ay, by, f) - arc;
    pointer.style.transform = `translate(${x*3-9}px,${y*3-7}px) scale(${size})`;
    pointer.style.opacity = opacity;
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

  make('research', 0, 0, 1320, 760);
  make('search-keys', 310, 217, 172, 26, 5, 3);
  make('results', 0, 0, 1320, 760);
  make('prompt', 0, 0, 1320, 760);
  make('tokens', 0, 0, 1320, 760);
  make('choose', 0, 0, 1320, 740);
  make('weights', 0, 0, 1320, 740);
  make('plan', 0, 0, 1320, 663);
  make('long', 804, 325, 481, 204);
  make('quant', 804, 325, 481, 204);
  make('cache', 1172, 343, 99, 97);
  make('context', 806, 330, 360, 54, 3, 2);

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

  // Each chapter has its own edit in seconds. 'cut' maps the edited time back
  // to the long desktop take. Inserts have independent camera and pointer keys.
  const film = [
    {
      tab: 'Harness', title: ['Agent', 'Harness'], seconds: 5.6, still: 4.65,
      caption: 'Choose the Optics folder and give the agent read-only access to review a training file.',
      assets: 'chat mode agent typing',
      cut: [[0,0], [1.1,.99], [2.2,1.55], [2.9,1.94], [4.5,3.07], [5.6,3.33]]
    },
    {
      tab: 'Swarm', title: ['Agent', 'Swarm'], seconds: 7.4, still: 6.9,
      caption: 'Select the pink icon beside Send to plan a multi-agent review.',
      cue: 3.82, detail: 'An analyst, a critic and an editor each have a role in the review.',
      assets: 'agent typing hover press blur flight swarm lens team',
      cut: [[0,3.33], [1,4.34], [2.45,5.88], [3.08,6.16], [3.8,7.25], [5.4,8.44], [6.1,8.92], [7.4,9.69]]
    },
    {
      tab: 'Web', title: ['Web', 'Access'], seconds: 6.5, still: 5.4,
      caption: 'Search for “adaptive optics” with Mwmbl from inside DREN.',
      cue: 3.43, detail: 'Each match includes a source link and an excerpt you can use in your prompt.',
      assets: 'research search-keys results',
      lens: [
        [0,490,192,664,406,-10,16,4], [1.45,446,204,477,326,-4,7,2],
        [2.9,534,305,560,395,3,-5,-2], [3.47,529,365,552,411,5,-8,-2],
        [4.38,506,559,619,425,2,6,2], [6.5,486,604,475,338,-3,11,2.5]
      ],
      moves: [[0,627,321],[.8,408,230],[.96,408,230,1],[1.47,496,263],[2.18,509,265],
        [2.89,539,356],[3.06,539,356,1],[3.24,539,356],[4.21,581,546],[6.5,596,582]],
      shot(t) {
        if (t < 3.53) {
          add('research');
          if (t > 1.04) add('search-keys', 1, Math.round(14 * clamp((t - 1.04) / 1.24)));
        }
        if (t > 3.25) add('results', ramp(t, 3.25, 3.53));
      }
    },
    {
      tab: 'Tokens', title: ['Prompt', 'Tokens'], seconds: 5.7, still: 4.8,
      caption: 'Qwen splits the request into seven tokens, each with its own vocabulary ID.',
      assets: 'prompt tokens',
      lens: [
        [0,1021,315,722,526,-7,-12,-3], [1.12,1001,336,524,388,-3,-5,-1],
        [2.21,1033,397,592,449,3,6,2], [2.92,852,493,872,610,8,-3,0],
        [3.8,495,606,614,472,3,8,2], [5.7,489,630,549,452,0,3,1]
      ],
      moves: [[0,1179,274],[1.26,1135,337],[2,1046,452],[2.18,1046,452,1],
        [2.39,1046,451],[3.83,593,580],[5.7,535,657]],
      shot(t) {
        if (t < 2.62) add('prompt');
        if (t > 2.32) add('tokens', ramp(t, 2.32, 2.62));
      }
    },
    {
      tab: 'Inspection', title: ['Model', 'Inspection'], seconds: 8.4, still: 4.55,
      caption: 'Follow the path from token embeddings through Qwen3-4B’s 36 layers.',
      cue: 5.11, detail: 'Filtering for q_proj narrows 1,658 tensors to 216 matches.',
      assets: 'team insight-drag model arch-drag arch tensors filter query',
      cut: [[0,10.1],[1.45,11.4],[2.12,12.06],[2.83,12.38],[3.85,13.39],
        [4.6,14.05],[5.68,14.55],[6.43,15.26],[7.32,15.91],[8.4,16.33]]
    },
    {
      tab: 'Weights', title: ['Weight', 'Distribution'], seconds: 5.9, still: 4.9,
      caption: 'Inspect the distribution of 256 decoded weights from the first layer’s query projection.',
      assets: 'choose weights',
      lens: [
        [0,825,260,1100,678,-7,10,3], [1.1,906,275,734,454,-3,6,1],
        [2.17,1139,283,496,346,1,-8,-3], [2.9,988,413,894,540,6,-9,-3],
        [4.09,1030,483,676,515,3,-7,-1], [5.9,1032,477,611,511,0,2,.5]
      ],
      moves: [[0,730,351],[1.16,862,286],[1.99,1200,285],[2.14,1200,285,1],
        [2.37,1197,291],[3.81,1098,548],[5.9,1222,605]],
      shot(t) {
        if (t < 2.76) add('choose');
        if (t > 2.34) add('weights', ramp(t, 2.34, 2.76));
      }
    },
    {
      tab: 'Memory', title: ['Memory', 'Planner'], seconds: 7.2, still: 6.51,
      caption: 'Increase the context from 4,096 to 32,768 tokens and watch the KV cache grow.',
      cue: 3.64, detail: 'At 32,768 tokens, switching to Q8_0 lowers the cache estimate from 4.50 to 2.39 GiB.',
      assets: 'plan context long cache quant',
      lens: [
        [0,987,368,813,530,-7,-13,-3], [1.36,966,355,491,358,-2,6,1],
        [2.35,964,373,506,377,3,10,2], [3.43,1031,411,714,520,3,1,0],
        [4.4,1171,396,351,261,-3,-12,-3], [5.07,1173,395,346,266,-2,-8,-2],
        [5.96,1013,434,649,520,2,7,1.5], [7.2,994,430,570,481,4,3,1]
      ],
      moves: [[0,1171,433],[1,876,358],[1.12,876,358,1],[1.6,955,383],[2.47,982,386],
        [3.31,1049,417],[4.22,1254,360],[4.34,1254,360,1],[4.79,1249,391],
        [4.98,1249,391,1],[5.2,1249,391],[6.1,1189,492],[7.2,1219,532]],
      shot(t) {
        add('plan');
        if (t >= 1.15 && t < 2.49) add('context', 1, Math.floor(5.99 * clamp((t - 1.34) / 1.04)));
        if (t >= 2.49) add(t < 5.05 ? 'long' : 'quant');
        if (t > 4.32 && t < 5.08) add('cache', ramp(t, 4.32, 4.49) * (1 - ramp(t, 4.99, 5.08)));
      }
    },
    {
      tab: 'Fine-tuning', title: ['LoRA', 'Fine-Tuning'], seconds: 7.1, still: 5.89,
      caption: 'DREN checks four training documents before you configure the LoRA adapter.',
      cue: 3.57, detail: 'Rank 32 gives this adapter an estimated 66 million trainable parameters, double the count at rank 16.',
      assets: 'tensors query tune-drag training rank adapt',
      cut: [[0,16.69],[1.3,17.62],[2.07,18.13],[2.9,18.32],[3.62,18.8],[4.8,19.24],
        [5.6,19.67],[6.43,19.78],[7.1,20.4]]
    }
  ];

  function paint(chapter, time) {
    const t = chapter.cut ? chapter.track(time)[1] : time;
    const [, cx, cy, wide, narrow, pitch, yaw, roll] = chapter.cut ? lens(t) : chapter.track(t);
    const portrait = ramp(aspect, 1.50, .90);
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

    if (chapter.shot) {
      chapter.shot(t);
    } else {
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
    }

    let i = 0;
    for (const node of visible) {
      const old = screen.children[i++];
      if (old !== node) screen.insertBefore(node, old || null);
    }
    while (screen.children.length > i) screen.lastChild.remove();
    const zoom = frameWidth / (3 * width);
    plane.style.transform = `perspective(${frameWidth * 1.12}px) rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${roll}deg) scale(${zoom}) translate(${-3*x}px,${-3*y}px)`;
    const visibility = chapter.moves ? 1 :
      (1 - ramp(t, 4.4, 4.63) + ramp(t, 6.85, 7.35)) * (1 - ramp(t, 19.45, 20.13));
    cursor(t, width, chapter.moves || gestures, visibility * (1 - ramp(time, chapter.seconds - .70, chapter.seconds)));
  }

  const rail = root.querySelector('.tour-chapters');
  const copy = root.querySelector('.tour-copy');
  const title = copy.querySelector('h2');
  const description = copy.querySelector('p');
  const toggle = root.querySelector('.tour-toggle');
  let frameWidth, aspect, current = 0, elapsed = 0, previous = 0, request = 0;
  let active = false, paused = false, ready = false, selection = 0, initialized = false;

  function load(chapter) {
    return Promise.all(chapter.assets.split(' ').map(name => {
      const source = captures.get(name);
      if (!source.pending) {
        source.pending = new Promise((resolve, reject) => {
          source.image.onload = resolve;
          source.image.onerror = reject;
          source.image.src = 'assets/tour-' + name + '.webp';
        });
      }
      return source.pending;
    }));
  }

  function show() {
    if (!ready || !frameWidth) return;
    const chapter = film[current];
    const time = motion.matches ? chapter.still : elapsed;
    const caption = time >= chapter.cue ? chapter.detail : chapter.caption;
    if (description.textContent !== caption) {
      description.textContent = caption;
      if (!motion.matches) {
        description.animate([{opacity: 0, transform: 'translateY(9px)'}, {opacity: 1, transform: 'none'}],
                            {duration: 350, easing: 'ease-out'});
      }
    }
    paint(chapter, time);
    chapter.button.style.setProperty('--progress', motion.matches ? 1 : Math.max(.012, elapsed / chapter.seconds));
  }
  function tick(now) {
    request = 0;
    if (previous) elapsed += Math.min(.10, (now - previous) / 1000);
    previous = now;
    if (elapsed >= film[current].seconds) {
      select(current + 1, true);
      return;
    }
    show();
    request = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(request);
    request = previous = 0;
    toggle.setAttribute('aria-label', paused ? 'Resume feature film' : 'Pause feature film');
    if (active && !paused && ready && !motion.matches && !document.hidden) {
      request = requestAnimationFrame(tick);
    }
  }
  function measure() {
    frameWidth = frame.clientWidth;
    aspect = frameWidth / Math.max(1, frame.clientHeight);
    show();
  }

  async function select(index, advance = false) {
    const id = ++selection;
    const next = (index + film.length) % film.length;
    const chapter = film[next];
    ready = false;
    sync();
    try {
      await load(chapter);
    } catch {
      // A missing shot must never trap the page or leave empty controls.
      if (selection === id) root.hidden = true;
      return;
    }
    if (selection !== id) return;
    film[current].button.removeAttribute('aria-current');
    film[current].button.style.removeProperty('--progress');
    current = next;
    chapter.button.setAttribute('aria-current', 'true');
    const word = document.createElement('span');
    word.textContent = chapter.title[1];
    title.replaceChildren(chapter.title[0] + ' ', word);
    description.textContent = '';
    elapsed = 0;
    ready = true;
    measure();
    if (!motion.matches) {
      title.animate([{opacity: 0, transform: 'translateY(16px)'}, {opacity: 1, transform: 'none'}],
                    {duration: 510, easing: 'cubic-bezier(.16,.84,.28,1)'});
      // Harness and Swarm are a single uninterrupted camera move.
      if (!advance || next !== 1) {
        frame.animate([{opacity: .15, transform: 'translateX(1.7%) scale(.99)'}, {opacity: 1, transform: 'none'}],
                      {duration: 400, easing: 'cubic-bezier(.19,.76,.36,1)'});
      }
    }
    sync();
    if (!motion.matches) load(film[(current + 1) % film.length]).catch(() => {});
  }

  film.forEach((chapter, i) => {
    chapter.track = path(chapter.cut || chapter.lens);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = chapter.tab;
    button.setAttribute('aria-label', chapter.title.join(' '));
    button.addEventListener('click', () => {
      paused = false;
      select(i);
    });
    rail.append(button);
    chapter.button = button;
  });
  root.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const focusIndex = film.findIndex(item => item.button === event.target);
    const base = focusIndex < 0 ? current : focusIndex;
    const targets = {ArrowLeft: base - 1, ArrowRight: base + 1, Home: 0, End: film.length - 1};
    if (!(event.key in targets)) return;
    event.preventDefault();
    const next = (targets[event.key] + film.length) % film.length;
    if (focusIndex >= 0) film[next].button.focus({preventScroll:true});
    paused = false;
    select(next);
  });
  let down = null, swiped = false;
  frame.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    swiped = false;
    down = [event.clientX, event.clientY];
  });
  frame.addEventListener('pointercancel', () => { down = null; });
  frame.addEventListener('pointerup', event => {
    if (!down || !event.isPrimary) return;
    const dx = event.clientX - down[0], dy = event.clientY - down[1];
    down = null;
    if (Math.abs(dx) < Math.max(40, Math.abs(dy) * 1.5)) return;
    swiped = true;
    paused = false;
    select(current + Math.sign(-dx));
  });
  toggle.addEventListener('click', event => {
    if (swiped && event.detail) return;
    paused = !paused;
    sync();
  });
  root.hidden = false;
  // An inbound chapter link can arrive before the browser positions the page.
  if (location.hash === '#tour') {
    initialized = true;
    select(0);
  }
  new ResizeObserver(measure).observe(frame);
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !initialized) {
      initialized = true;
      select(0);
    }
  }, {rootMargin: '250px 0px'}).observe(root);
  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting && entry.intersectionRatio >= .36;
    sync();
  }, {threshold: [0, .36]}).observe(frame);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', () => { show(); sync(); });
})();
