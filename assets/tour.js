// The clips are screen recordings. Playback keeps the entire DREN window in view.
(() => {
  const root = document.querySelector('#tour');
  if (!root) return;
  const frame = root.querySelector('.tour-frame');
  const toggle = frame.querySelector('.tour-toggle');
  const rail = root.querySelector('.tour-chapters');
  const heading = root.querySelector('.tour-copy h3');
  const description = root.querySelector('.tour-copy p');
  const clock = root.querySelector('.tour-time span');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clips = [
    {
      "title": "Harness Inspector",
      "text": "Compare two runs of the same prompt. See why one hit its token limit before answering.",
      "duration": 10.033,
      "mp4": "assets/native/harness.mp4?v=ee05ea7129",
      "webm": "assets/native/harness.webm?v=2628683b4e",
      "webp": "assets/native/harness.webp?v=ee233271ca"
    },
    {
      "title": "Swarm Capacity",
      "text": "Set the agent limit to fit your model and available memory.",
      "duration": 13.633,
      "mp4": "assets/native/agent-swarm.mp4?v=a267e49151",
      "webm": "assets/native/agent-swarm.webm?v=e40d602bbd",
      "webp": "assets/native/agent-swarm.webp?v=132b1bd686"
    },
    {
      "title": "Agent Harness",
      "text": "Give the agent read-only access to check a schedule for conflicts.",
      "duration": 9.8,
      "mp4": "assets/native/agent-harness.mp4?v=73ae44386b",
      "webm": "assets/native/agent-harness.webm?v=eb2dad6835",
      "webp": "assets/native/agent-harness.webp?v=92837c473e"
    },
    {
      "title": "Document Sources",
      "text": "Attach a schedule and a draft announcement for Chat to compare.",
      "duration": 10.5,
      "mp4": "assets/native/sources.mp4?v=382d1ad168",
      "webm": "assets/native/sources.webm?v=b278f8e5cc",
      "webp": "assets/native/sources.webp?v=2367ce1294"
    },
    {
      "title": "Model Controls",
      "text": "Choose the level of effort and how detailed the answer should be.",
      "duration": 8.333,
      "mp4": "assets/native/model-menu.mp4?v=9593357e3f",
      "webm": "assets/native/model-menu.webm?v=98e755c477",
      "webp": "assets/native/model-menu.webp?v=3586089375"
    },
    {
      "title": "DREN Live",
      "text": "Voice control for your computer is still in development. This preview shows setup.",
      "duration": 8.267,
      "mp4": "assets/native/dren-live.mp4?v=6f3cea3797",
      "webm": "assets/native/dren-live.webm?v=2f1eb97851",
      "webp": "assets/native/dren-live.webp?v=36e41a0e21"
    }
  ];
  const video = document.createElement('video');
  video.className = 'tour-clip';
  video.muted = video.playsInline = true;
  video.setAttribute('aria-hidden', 'true');
  video.preload = 'none';
  frame.prepend(video);
  const format = video.canPlayType('video/webm; codecs="vp9"') ? 'webm' : 'mp4';
  let current = -1, visible = false, paused = motion.matches;
  const total = Math.round(clips.reduce((sum, item) => sum + item.duration, 0));
  const minutes = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  let fallback = false, finished = false, offset = 0;
  function updateTime() {
    const elapsed = finished ? total : Math.min(total - 1, Math.floor(offset + video.currentTime));
    const label = minutes(elapsed) + ' / ' + minutes(total);
    if (clock.textContent !== label) clock.textContent = label;
  }
  video.addEventListener('timeupdate', updateTime);
  video.addEventListener('ended', () => {
    if (current + 1 < clips.length) {
      select(current + 1);
    } else {
      finished = paused = true;
      updateTime();
      sync();
    }
  });

  function sync() {
    const play = !paused && visible && !document.hidden && !document.querySelector('dialog[open]');
    frame.toggleAttribute('data-paused', paused);
    frame.toggleAttribute('data-ended', finished);
    const action = finished ? 'Replay' : paused ? 'Play' : 'Pause';
    toggle.setAttribute('aria-label', action + ' video tour, ' + clips[current].title);
    if (play) {
      const source = video.src;
      video.play().catch(e => {
        if (e.name === 'NotAllowedError' && source === video.src) {
          paused = true;
          sync();
        }
      });
    } else video.pause();
  }
  function select(index, play = !paused) {
    const i = (index + clips.length) % clips.length;
    frame.dispatchEvent(new Event('chapterchange'));
    if (current !== -1) clips[current].button.removeAttribute('aria-current');
    current = i;
    const clip = clips[i];
    finished = false;
    paused = !play;
    clip.button.setAttribute('aria-current', 'true');
    const words = clip.title.split(' ');
    const highlight = document.createElement('span');
    highlight.textContent = words.pop();
    heading.replaceChildren(words.join(' ') + ' ', highlight);
    description.textContent = clip.text;
    offset = clips.slice(0,i).reduce((sum, item) => sum + item.duration, 0);
    video.pause();
    fallback = format === 'mp4';
    video.poster = clip.webp;
    video.src = clip[format];
    updateTime();
    if (!motion.matches) {
      heading.animate([{opacity:.15,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
                      {duration:280,easing:'ease-out'});
    }
    sync();
  }
  video.addEventListener('error', () => {
    if (fallback || !video.error) return;
    fallback = true;
    video.src = clips[current].mp4;
    sync();
  });
  clips.forEach((clip,i) => {
    clip.button = document.createElement('button');
    clip.button.type = 'button';
    clip.button.textContent = clip.title;
    clip.button.addEventListener('click', () => select(i, true));
    rail.append(clip.button);
  });
  root.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const focused = clips.findIndex(item => item.button === event.target);
    const base = focused < 0 ? current : focused;
    const targets = {ArrowLeft: base - 1, ArrowRight: base + 1, Home: 0, End: clips.length - 1};
    if (!(event.key in targets)) return;
    event.preventDefault();
    select(targets[event.key]);
    if (focused >= 0) clips[current].button.focus({preventScroll:true});
  });
  let down, swiped;
  frame.addEventListener('lenshold', () => {down = null;});
  frame.addEventListener('pointerdown', e => {
    if (e.isPrimary) {swiped = false; down = [e.clientX,e.clientY];}
  });
  frame.addEventListener('pointercancel', () => {down = null;});
  frame.addEventListener('pointerup', e => {
    if (!down || !e.isPrimary) return;
    const dx = e.clientX-down[0], dy = e.clientY-down[1];
    down = null;
    if (Math.abs(dx) < Math.max(40,Math.abs(dy)*1.5)) return;
    swiped = true;
    select(current - Math.sign(dx));
  });
  toggle.addEventListener('click',e => {
    if (swiped && e.detail) return;
    if (finished) { select(0, true); return; }
    paused = !paused;
    sync();
  });
  motion.addEventListener('change', () => {paused = finished || motion.matches; sync();});
  document.addEventListener('visibilitychange',sync);
  for (const modal of document.querySelectorAll('dialog')) {
    new MutationObserver(sync).observe(modal,{attributes:true,attributeFilter:['open']});
  }
  root.hidden = false;
  select(0);
  // Start when the frame is in view, not while it just peeks below the demos.
  new IntersectionObserver(entries => {
    visible = entries.at(-1).intersectionRatio >= .65;
    sync();
  }, {threshold:[0, .65]}).observe(frame);
})();
