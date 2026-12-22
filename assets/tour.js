// The original six captures and two DREN 2.68.21 recordings share one chapter rail.
(() => {
  const root = document.querySelector('#tour');
  if (!root || !window.IntersectionObserver || !window.ResizeObserver) return;
  const frame = root.querySelector('.tour-frame');
  const plane = root.querySelector('.tour-plane');
  const screen = root.querySelector('.tour-screen');
  const pointer = root.querySelector('.tour-pointer');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0, x));
  const mix = (a, b, f) => a + (b - a) * f;
  const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const ramp = (value, a, b) => ease((value - a) / (b - a));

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
  function cursor(t, width, gestures, opacity) {
    const i = Math.max(1, gestures.findIndex(row => row[0] >= t));
    const [ta, ax, ay, down = 0] = gestures[i - 1];
    const [tb, bx, by, up = 0] = gestures[i];
    const f = ramp(t, ta, tb);
    const arc = down && up ? 0 : Math.min(46, Math.abs(bx - ax) / 6) * Math.sin(f * Math.PI);
    const size = Math.min(1.09, Math.max(.47, width / 720)) * (1 - .22 * mix(down, up, f));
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
    image.decoding = 'sync';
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
  make('chat', 0, 120, 1000, 600);
  make('mode', 438, 473, 142, 111);
  make('ask', 0, 120, 1320, 600);
  make('permissions', 993, 352, 201, 78);
  make('agent', 0, 120, 1320, 600);
  make('typing', 396, 416, 227, 40, 6, 6);
  make('plus', 394, 505, 297, 175);
  make('blur', 282, 12, 1026, 776);
  make('flight', 0, 0, 228, 228);
  make('swarm');
  make('lens', 325, 29, 299, 66, 5, 6);
  make('team', 250, 0, 820, 413);
  make('editor', 250, 0, 820, 413);
  // End the two role-list shots at the column divider. The neighbouring
  // detail pane is only partially present in these native captures.
  for (const name of ['team', 'editor']) {
    const {node} = captures.get(name);
    node.style.mask = 'linear-gradient(to right, black 73%, transparent) top left / 59% 22% no-repeat, ' +
                      'linear-gradient(to right, black 69%, transparent) top left / 40% 100% no-repeat';
  }
  make('library', 700, 0, 620, 760);
  make('doc0', 700, 0, 620, 760);
  make('doc1', 700, 0, 620, 760);
  make('browser');
  make('markup');
  make('bubble', 709, 353, 54, 54);
  make('floating', 526, 125, 420, 510);
  make('edge', 900, 245, 420, 510);
  make('docked');
  make('capsule', 376, 318, 568, 165, 3, 8);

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

  // Camera keys use time, centre x and y, then wide and portrait framing widths.
  function popup(name, t, start, end) {
    if (t <= start || t >= end) return;
    const k = ramp(t, start, start + .15) * (1 - ramp(t, end - .09, end));
    const sheet = add(name, k);
    sheet.style.transformOrigin = '22% top';
    sheet.style.transform = 'scale(' + (.88 + .12 * k) + ')';
  }

  function draft(t) {
    add('agent');
    if (t > 0) add('typing', 1, Math.round(31 * clamp(t)));
  }

  const film = [
    {
      title: ['Harness', 'Inspector'], clip: 'harness', seconds: 13,
      caption: 'Qwen3 4B hit its 512-token limit without showing an answer. Compare two runs of the same prompt.',
      cue: 7.9, detail: 'With a 3,072-token limit, Qwen finished after 2,636 tokens and returned an answer.'
    },
    {
      title: ['Model', 'Controls'], clip: 'model-menu', seconds: 9,
      caption: 'Choose Concise for a shorter answer.',
      cue: 4.5, detail: 'Raise Agent effort to allow more research while keeping the reply short.'
    },
    {
      title: ['Agent', 'Harness'], seconds: 7.2, still: 7.14,
      caption: 'Give an agent read-only access to review a training file.',
      assets: 'chat mode ask permissions agent typing',
      lens: [
        [0,560,422,690,435], [.95,519,460,515,355],
        [1.67,519,491,482,322], [2.36,763,425,1198,947],
        [3.02,1078,346,527,349], [3.83,1096,363,467,334],
        [4.45,769,394,1208,945], [5.23,501,431,588,362],
        [7.2,505,448,512,351]
      ],
      moves: [[0,715,402],[.86,495,456],[1,495,456,1],[1.47,493,528],[1.73,493,528,1],
        [1.92,506,520],[2.96,1139,334],[3.12,1139,334,1],[3.56,1058,372],[3.81,1058,372,1],
        [4.03,1050,367],[5.01,439,430],[5.15,439,430,1],[5.53,544,465],[7.2,601,461]],
      shot(t) {
        if (t < 1.96) add('chat');
        if (t > 1.77 && t < 3.86) add('ask', ramp(t, 1.77, 1.96));
        if (t >= 3.86) draft((t - 5.24) / 1.36);
        popup('mode', t, 1.03, 1.86);
        popup('permissions', t, 3.14, 3.93);
      }
    },
    {
      title: ['Agent', 'Swarm'], seconds: 10.3, still: 7.84,
      caption: 'Bring a team into your chat to review a training file.',
      cue: 5.58, detail: 'The analyst and critic work in parallel. The editor combines their replies.',
      assets: 'agent typing plus blur flight swarm lens team editor',
      lens: [
        [0,505,448,512,351], [.88,504,505,545,368],
        [1.64,524,553,607,396], [2.22,524,555,593,377],
        [2.32,480,516,512,360], [3.88,795,400,293,188],
        [4.22,795,400,320,204], [4.85,703,304,1084,737],
        [5.52,469,115,652,443], [6.21,439,87,506,357],
        [7.11,445,90,460,344], [7.85,434,129,546,371],
        [8.71,421,137,506,355], [10.3,432,131,555,398]
      ],
      moves: [[0,601,461],[.79,410,487],[.94,410,487,1],[1.38,487,530],[1.95,503,532],
        [2.15,503,532,1],[2.32,505,531],[4.97,704,365],[6.1,396,61],[6.3,396,61,1],
        [7.13,489,61,1],[7.28,489,61],[8.31,411,201],[8.64,411,201,1],[9.24,517,239],[10.3,525,242]],
      pointer: t => (1-ramp(t,2.18,2.37)) + ramp(t,5.15,5.67),
      shot(t) {
        if (t < 3.86) draft(1);
        popup('plus', t, .98, 2.25);
        if (t >= 3.86 && t < 7.38) add('swarm');
        // Keep the native SwarmEntrance arc and two-stage easing. Slow the
        // original 590 ms reveal so the camera can follow the glass emblem.
        if (t >= 2.32 && t < 4.88) {
          const k = t < 3.88 ? .54 * (t - 2.32) / 1.56 : .54 + .46 * (t - 3.88);
          const u = ease(k / .54), fade = 1 - ramp(k, .58, 1);
          const bx = 411 + 384*u, by = 487 - 87*u - 136*u*(1-u);
          const size = 34 + 85 * (1 - (1-u)**2) - 10 * ramp(k,.42,.61);
          add('blur', ease(k/.44) * fade);
          const emblem = add('flight', fade * ramp(t, 2.32, 2.44));
          emblem.style.transform = `translate(${3*(bx-114)}px,${3*(by-114)}px) scale(${size/111.656})`;
          if (t < 3.88) return [bx + 69*(1-u), by + 29*(1-u), 115*Math.sin(Math.PI*u)];
        }
        if (t > 7.13 && t < 8.86) add('team', ramp(t, 7.13, 7.38));
        if (t >= 8.64) add('editor', ramp(t, 8.64, 8.86));
        if (t >= 6.30 && t < 7.34) {
          const pos = t < 7.13 ? 24*ramp(t,6.30,7.13) : 24+5*(t-7.13)/.21;
          add('lens',1,Math.round(pos));
        }
      }
    },
    {
      title: ['Document', 'Sources'], seconds: 5.9, still: 3.74,
      caption: 'Choose which notes DREN can use in the next reply.',
      assets: 'library doc0 doc1',
      lens: [
        [0,1109,257,618,417],[1.35,1095,296,505,369],
        [2.68,1098,349,455,349],[3.74,1108,376,507,376],
        [5.22,1111,573,521,391],[5.9,1117,580,547,412]
      ],
      moves: [[0,1190,245],[1.32,990,317],[1.49,990,317,1],[1.78,997,331],
        [2.58,990,361],[2.80,990,361,1],[3.4,1160,399],[5.9,1210,600]],
      shot(t) {
        if (t < 1.70) add('library');
        if (t >= 1.49 && t < 3.01) add('doc0', ramp(t,1.49,1.70));
        if (t >= 2.80) add('doc1', ramp(t,2.80,3.01));
      }
    },
    {
      title: ['Web', 'Access'], seconds: 7.6, still: 1.41,
      caption: 'Inspect the visible structure of a page in DREN’s browser.',
      assets: 'browser markup',
      lens: [
        [0,670,350,1085,823],[1.56,735,416,1256,911],
        [2.5,1117,158,735,460],[3.34,1222,129,392,296],
        [3.68,1212,130,410,309],[4.57,704,382,1433,1140],
        [5.64,694,501,1296,975],[7.60,699,542,1160,925]
      ],
      moves:[[0,552,294],[1.5,713,417],[3.09,1257,142],[3.33,1257,142,1],
        [3.62,1240,154],[5.45,517,534],[7.6,600,635]],
      shot(t) {
        if (t < 3.61) add('browser').style.filter = '';
        if (t >= 3.37) add('markup',ramp(t,3.37,3.61));
      }
    },
    {
      title: ['Floating', 'Chat'], seconds: 7.65, still: 6.99,
      caption: 'Drag the floating chat to either side of DREN to dock it.',
      assets: 'browser bubble floating edge docked',
      lens: [
        [0,684,412,1134,850],[1.02,734,394,469,326],
        [2.04,724,392,737,503],[2.76,716,386,642,464],
        [3.62,700,292,975,545],[4.86,1010,393,1094,644],
        [5.47,1063,478,1146,699],[6.89,1064,508,785,516],
        [7.65,1023,519,918,563]
      ],
      moves:[[0,577,333],[1.01,737,381],[1.22,737,381,1],[1.84,765,437],
        [2.76,801,438],[3.59,708,143],[3.87,708,143,1],[5.20,1082,263,1],
        [5.42,1082,263],[6.31,1159,392],[7.65,1180,553]],
      shot(t) {
        if (t < 5.69) {
          // Pull the underlying article out of focus while the chat moves.
          const fade = ramp(t,.08,.74) - .5*ramp(t,4.4,5.6);
          const backdrop = add('browser', 1 - .67*fade);
          backdrop.style.filter = 'blur(' + 12 * fade + 'px)';
        }
        const open=ramp(t,1.23,1.67);
        if (open < 1) add('bubble',1-open);
        if (open > 0 && t < 5.69) {
          const drag = ramp(t,3.87,5.20), dock = ramp(t,5.22,5.57);
          const name = t < 5.1 ? 'floating' : 'edge';
          const card = add(name,open*(1-ramp(t,5.48,5.69)));
          const dx = 374*drag - 8*dock - (name==='edge' ? 374 : 0);
          const dy = 120*drag + 37*dock - (name==='edge' ? 120 : 0);
          card.style.transform = `translate(${3*dx}px,${3*dy}px) scale(${.4+.6*open})`;
        }
        if (t >= 5.48) add('docked',ramp(t,5.48,5.69));
      }
    },
    {
      title: ['DREN', 'Live'], seconds: 6.6, still: 4.27,
      caption: 'Voice control for your laptop is experimental and still under development.',
      assets: 'capsule',
      lens: [
        [0,660,347,647,446], [1.35,651,346,479,380],
        [1.95,650,346,536,427], [2.86,646,388,847,661],
        [4.46,648,402,787,649], [5.55,664,353,529,421],
        [6.6,660,346,577,401]
      ],
      moves: [[0,734,411],[1.72,528,346],[1.92,528,346,1],[2.27,517,351],
        [3.19,495,409],[4.16,718,431],[6.6,801,447]],
      shot(t) {
        // The real Live panel opens with the mic off. Scrub its native reveal in both directions.
        const k = clamp((t - 1.95) / .98) * (1 - clamp((t - 4.55) / .93));
        add('capsule', 1, Math.round(23 * k));
      }
    }
  ];

  function paint(chapter, time) {
    const [, cx, cy, wide, narrow] = chapter.track(time);
    const portrait = ramp(aspect, 1.50, .90);
    visible.clear();
    const [x, y, extra] = chapter.shot(time) || [cx, cy, 0];
    // Short ultrawide stages need additional vertical headroom at close range.
    const headroom = Math.max(1, aspect / 1.86);
    const width = (mix(wide, narrow, portrait) + extra * (1 - .57 * portrait)) * headroom;

    let i = 0;
    for (const node of visible) {
      const old = screen.children[i++];
      if (old !== node) screen.insertBefore(node, old || null);
    }
    while (screen.children.length > i) screen.lastChild.remove();
    const zoom = frameWidth / (3 * width);
    plane.style.transform = `scale(${zoom}) translate(${-3*x}px,${-3*y}px)`;
    const visibility = chapter.pointer ? chapter.pointer(time) : 1;
    const hideAt = chapter.title[1] === 'Live' ? 3.2 : chapter.seconds - .65;
    cursor(time, width, chapter.moves, visibility * (1 - ramp(time, hideAt, hideAt + .65)));
  }

  const rail = root.querySelector('.tour-chapters');
  const copy = root.querySelector('.tour-copy');
  const title = copy.querySelector('h3');
  const description = copy.querySelector('p');
  const toggle = root.querySelector('.tour-toggle');
  let frameWidth, aspect, current = 0, elapsed = 0, previous = 0, request = 0;
  let active = false, paused = false, ready = false, selection = 0, initialized = false;

  // Posters are enough for reduced motion. Wait until a chapter is visible
  // to fetch its video, and use its playback clock to time the second caption.
  function clipFor(chapter) {
    if (chapter.video) return chapter.video;
    const video = document.createElement('video');
    video.className = 'tour-clip';
    video.muted = video.playsInline = video.defaultMuted = true;
    video.preload = 'none';
    video.setAttribute('aria-hidden','true');
    video.poster = 'assets/native/' + chapter.clip + '.webp';
    for (const [ext,type] of [['webm','video/webm; codecs="vp9"'],['mp4','video/mp4']]) {
      const source = document.createElement('source');
      source.src = 'assets/native/' + chapter.clip + '.' + ext;
      source.type = type;
      video.append(source);
    }
    video.hidden = true;
    frame.insertBefore(video, toggle);
    chapter.video = video;
    return video;
  }

  function load(chapter) {
    if (chapter.clip) {
      clipFor(chapter);
      return Promise.resolve();
    }
    return Promise.all(chapter.assets.split(' ').map(name => {
      const source = captures.get(name);
      if (!source.pending) {
        source.pending = new Promise((resolve, reject) => {
          source.image.onload = () => {
            if (source.image.decode) source.image.decode().then(resolve, reject);
            else resolve();
          };
          source.image.onerror = reject;
          source.image.src = 'assets/tour-' + name + '.webp?v=2684';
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
    if (!chapter.clip) paint(chapter, time);
  }
  function tick(now) {
    request = 0;
    const chapter = film[current];
    const video = chapter.video;
    if (video && !chapter.stillOnly) {
      elapsed = video.ended ? chapter.seconds : video.currentTime;
      // Avoid stalling the whole tour if a host cannot serve the clip.
      if (video.readyState < 2 && now - chapter.startedAt > 6000) {
        chapter.stillOnly = true;
        video.pause();
      }
    } else if (previous) elapsed += Math.min(.25, (now - previous) / 1000);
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
    const chapter = film[current];
    const running = active && !paused && ready && !motion.matches && !document.hidden;
    if (chapter.video) {
      if (running && !chapter.stillOnly) {
        chapter.startedAt = performance.now();
        chapter.video.play().catch(error => {
          if (error.name !== 'AbortError') chapter.stillOnly = true;
        });
      } else chapter.video.pause();
    }
    if (running) request = requestAnimationFrame(tick);
  }
  function measure() {
    frameWidth = frame.clientWidth;
    aspect = frameWidth / Math.max(1, frame.clientHeight);
    show();
  }

  async function select(index, advance = false) {
    frame.dispatchEvent(new Event('chapterchange'));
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
    if (film[current].video) film[current].video.hidden = true;
    current = next;
    plane.hidden = Boolean(chapter.clip);
    frame.classList.toggle('has-clip', Boolean(chapter.clip));
    if (chapter.video) {
      chapter.stillOnly = false;
      if (chapter.video.readyState) chapter.video.currentTime = 0;
      chapter.video.hidden = false;
    }
    screen.classList.toggle('is-live', chapter.title[1] === 'Live');
    chapter.button.setAttribute('aria-current', 'true');
    const word = document.createElement('span');
    word.textContent = chapter.title.at(-1);
    title.replaceChildren(chapter.title[0] + ' ', word);
    description.textContent = '';
    elapsed = 0;
    ready = true;
    measure();
    if (!motion.matches) {
      title.animate([{opacity: 0, transform: 'translateY(16px)'}, {opacity: 1, transform: 'none'}],
                    {duration: 510, easing: 'cubic-bezier(.16,.84,.28,1)'});
      // Harness and Swarm are a single uninterrupted camera move.
      if (!advance || chapter.title[1] !== 'Swarm') {
        frame.animate([{opacity: .15, transform: 'translateX(1.7%) scale(.99)'}, {opacity: 1, transform: 'none'}],
                      {duration: 400, easing: 'cubic-bezier(.19,.76,.36,1)'});
      }
    }
    sync();
    if (!motion.matches) load(film[(current + 1) % film.length]).catch(() => {});
  }

  film.forEach((chapter, i) => {
    if (chapter.lens) chapter.track = path(chapter.lens);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = chapter.title.join(' ');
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
  frame.addEventListener('lenshold', () => { down = null; });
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
  const duration = Math.round(film.reduce((total, chapter) => total + chapter.seconds, 0));
  const clock = copy.querySelector('h2 span');
  clock.textContent = Math.floor(duration / 60) + ':' + String(duration % 60).padStart(2,'0');
  clock.setAttribute('aria-label', duration + ' second film');
  root.hidden = false;
  // An inbound chapter link can arrive before the browser positions the page.
  if (location.hash === '#tour') {
    initialized = true;
    select(0);
  }
  new ResizeObserver(measure).observe(frame);
  new IntersectionObserver(entries => {
    // Anchor jumps can queue both the pre-scroll and final state together.
    const entry = entries.at(-1);
    if (entry.isIntersecting && !initialized) {
      initialized = true;
      select(0);
    }
  }, {rootMargin: '250px 0px'}).observe(root);
  new IntersectionObserver(entries => {
    // Anchor jumps can queue both the pre-scroll and final state together.
    const entry = entries.at(-1);
    active = entry.isIntersecting && entry.intersectionRatio >= .36;
    sync();
  }, {threshold: [0, .36]}).observe(frame);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', () => { show(); sync(); });
})();
