// The clips are screen recordings. Playback keeps the entire DREN window in view.
(() => {
  const root = document.querySelector('#tour');
  if (!root) return;
  const frame = root.querySelector('.tour-frame');
  const toggle = frame.querySelector('.tour-toggle');
  const rail = root.querySelector('.tour-chapters');
  const heading = root.querySelector('.tour-copy h3');
  const description = root.querySelector('.tour-copy p');
  const clock = root.querySelector('h2 span');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clips = [
  {
    "title": "Floating Chat",
    "text": "Drag the icon to either side for half the screen, or to the top for full view.",
    "duration": 19.167,
    "mp4": "assets/native/floating-chat.mp4?v=494190b580",
    "webm": "assets/native/floating-chat.webm?v=c5a8556edc",
    "webp": "assets/native/floating-chat.webp?v=25af29d74e"
  },
  {
    "title": "Harness Inspector",
    "text": "Compare two runs of the same prompt to see why one stopped before answering.",
    "duration": 10.033,
    "mp4": "assets/native/harness.mp4?v=ee05ea7129",
    "webm": "assets/native/harness.webm?v=2628683b4e",
    "webp": "assets/native/harness.webp?v=ee233271ca"
  },
  {
    "title": "Model Controls",
    "text": "Choose how much detail you want in the answer and how much effort the agent can spend.",
    "duration": 8.333,
    "mp4": "assets/native/model-menu.mp4?v=9593357e3f",
    "webm": "assets/native/model-menu.webm?v=98e755c477",
    "webp": "assets/native/model-menu.webp?v=3586089375"
  },
  {
    "title": "Agent Harness",
    "text": "Set the agent to read only before asking it to check for scheduling conflicts.",
    "duration": 9.8,
    "mp4": "assets/native/agent-harness.mp4?v=73ae44386b",
    "webm": "assets/native/agent-harness.webm?v=eb2dad6835",
    "webp": "assets/native/agent-harness.webp?v=92837c473e"
  },
  {
    "title": "Agent Swarm",
    "text": "Choose a memory mode and set the agent limit to fit your hardware.",
    "duration": 13.433,
    "mp4": "assets/native/agent-swarm.mp4?v=0cc19979b8",
    "webm": "assets/native/agent-swarm.webm?v=81ad268c40",
    "webp": "assets/native/agent-swarm.webp?v=132b1bd686"
  },
  {
    "title": "Document Sources",
    "text": "Give Chat the schedule and the draft announcement to compare.",
    "duration": 10.5,
    "mp4": "assets/native/sources.mp4?v=382d1ad168",
    "webm": "assets/native/sources.webm?v=b278f8e5cc",
    "webp": "assets/native/sources.webp?v=2367ce1294"
  },
  {
    "title": "Web Access",
    "text": "Inspect the links on a page and follow the schedule inside DREN.",
    "duration": 8.867,
    "mp4": "assets/native/web-access.mp4?v=3058a3cc9b",
    "webm": "assets/native/web-access.webm?v=6d341976a8",
    "webp": "assets/native/web-access.webp?v=42024099c1"
  },
  {
    "title": "DREN Live",
    "text": "Control your computer by voice or ask for guidance. This experimental feature is still in development.",
    "duration": 8.267,
    "mp4": "assets/native/dren-live.mp4?v=6f3cea3797",
    "webm": "assets/native/dren-live.webm?v=2f1eb97851",
    "webp": "assets/native/dren-live.webp?v=36e41a0e21"
  }
];
  const video = document.createElement('video');
  video.className = 'tour-clip';
  video.muted = video.loop = video.playsInline = true;
  video.setAttribute('aria-hidden', 'true');
  video.preload = 'none';
  frame.prepend(video);
  const format = video.canPlayType('video/webm; codecs="vp9"') ? 'webm' : 'mp4';
  let current = -1, visible = false, paused = motion.matches;
  let fallback = false;
  function sync() {
    const play = !paused && visible && !document.hidden && !document.querySelector('dialog[open]');
    toggle.setAttribute('aria-label', paused ? 'Resume feature clip' : 'Pause feature clip');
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
  function select(index) {
    const i = (index + clips.length) % clips.length;
    frame.dispatchEvent(new Event('chapterchange'));
    if (current !== -1) clips[current].button.removeAttribute('aria-current');
    current = i;
    const clip = clips[i];
    paused = motion.matches;
    clip.button.setAttribute('aria-current', 'true');
    const words = clip.title.split(' ');
    const highlight = document.createElement('span');
    highlight.textContent = words.pop();
    heading.replaceChildren(words.join(' ') + ' ', highlight);
    description.textContent = clip.text;
    clock.textContent = Math.round(clip.duration) + 's';
    video.pause();
    fallback = format === 'mp4';
    video.poster = clip.webp;
    video.src = clip[format];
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
    clip.button.addEventListener('click', () => select(i));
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
    paused = !paused;
    sync();
  });
  motion.addEventListener('change', () => {paused = motion.matches; sync();});
  document.addEventListener('visibilitychange',sync);
  for (const modal of document.querySelectorAll('dialog')) {
    new MutationObserver(sync).observe(modal,{attributes:true,attributeFilter:['open']});
  }
  root.hidden = false;
  select(0);
  new IntersectionObserver(entries => {visible = entries.at(-1).isIntersecting; sync();}).observe(frame);
})();
