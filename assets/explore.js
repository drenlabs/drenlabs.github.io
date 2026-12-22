// Recorded measurements and sample inputs only. No model or network is required.
const {createDrenDemo, glassSelector} = (() => {
  const number = n => n.toLocaleString('en-US');
  const MiB = 2 ** 20, GiB = 2 ** 30;
  function size(bytes) {
    if (bytes >= GiB) return (bytes / GiB).toFixed(2) + ' GiB';
    if (bytes >= MiB) return (bytes / MiB).toFixed(2) + ' MiB';
    if (bytes >= 1024) return (bytes / 1024).toFixed(2) + ' KiB';
    return bytes + ' B';
  }
  const options = values => values.map(v => `<option>${v}</option>`).join('');
  // One continuous selector. The lens follows the hand while held and settles
  // onto a committed selection only when the gesture is released.
  function glassSelector(rail, labels, select, initial = 0) {
    rail.innerHTML = `<span class="selection-glass" aria-hidden="true"></span>` + labels.map((label, i) =>
      `<button type="button"><span>${label}</span></button>`).join('');
    const buttons = [...rail.querySelectorAll('button')];
    const lens = rail.firstElementChild;
    let selected = initial;
    let gesture, relax;
    const vertical = () => buttons[0].offsetTop !== buttons[1].offsetTop;
    const position = i => vertical() ? buttons[i].offsetTop : buttons[i].offsetLeft;
    function move(offset) {
      lens.style.transform = vertical() ? `translateY(${offset}px)` : `translateX(${offset}px)`;
    }
    function align() {
      lens.style.left = vertical() ? buttons[selected].offsetLeft + 'px' : '0';
      lens.style.top = vertical() ? '0' : buttons[selected].offsetTop + 'px';
      lens.style.width = buttons[selected].offsetWidth + 'px';
      lens.style.height = buttons[selected].offsetHeight + 'px';
      move(position(selected));
    }
    function commit(i) {
      selected = i;
      buttons.forEach((btn, index) => {
        btn.setAttribute('aria-pressed', String(index === i));
        btn.tabIndex = i === index ? 0 : -1;
      });
      align();
      select(i);
    }
    buttons.forEach((button, i) => {
      button.addEventListener('click', () => { if (selected !== i) commit(i); });
      button.addEventListener('keydown', e => {
        const delta = {ArrowUp:-1, ArrowLeft:-1, ArrowDown:1, ArrowRight:1}[e.key];
        if (!delta) return;
        e.preventDefault();
        commit((selected + delta + buttons.length) % buttons.length);
        buttons[selected].focus({preventScroll:true});
      });
    });
    function releaseStretch() {
      lens.style.removeProperty('--wide');
      lens.style.removeProperty('--tall');
    }
    function drag(e) {
      if (!gesture || gesture.id !== e.pointerId) return;
      const bounds = rail.getBoundingClientRect();
      const y = vertical();
      const coord = y ? (e.clientY - bounds.top) * rail.offsetHeight / bounds.height
                      : (e.clientX - bounds.left) * rail.offsetWidth / bounds.width;
      const span = y ? lens.offsetHeight : lens.offsetWidth;
      const end = position(buttons.length - 1);
      const offset = Math.max(position(0), Math.min(end, coord - span / 2));
      const length = end - position(0);
      if (length <= 0) return;
      const progress = (offset-position(0)) / length;
      const delta = offset - (gesture.previous ?? offset);
      const speed = Math.min(1, Math.abs(delta) / Math.max(8,e.timeStamp-gesture.time));
      move(offset);
      lens.style.setProperty('--shine', (22+progress*56)+'%');
      if (speed > .015) {
        const along = 1.045 + speed*.095, across = 1.12 - speed*.08;
        lens.style.setProperty('--wide', y ? across : along);
        lens.style.setProperty('--tall', y ? along : across);
        clearTimeout(relax);
        relax = setTimeout(releaseStretch,80);
      }
      gesture.previous = offset;
      gesture.time = e.timeStamp;
      gesture.next = Math.round((buttons.length-1)*progress);
      buttons.forEach((button,i) => button.classList.toggle('nearest', i === gesture.next));
    }
    function finish(e, cancelled) {
      if (!gesture || (e.pointerId != null && gesture.id !== e.pointerId)) return;
      const {id, next} = gesture;
      gesture = null;
      clearTimeout(relax);
      releaseStretch();
      lens.style.removeProperty('--shine');
      buttons.forEach(button => button.classList.remove('nearest'));
      rail.classList.remove('is-held');
      if (rail.hasPointerCapture(id)) rail.releasePointerCapture(id);
      if (!cancelled && next !== selected) commit(next);
      else align();
    }
    rail.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || gesture) return;
      gesture = {id:e.pointerId, next:selected, time:e.timeStamp};
      rail.setPointerCapture(e.pointerId);
      rail.classList.add('is-held');
      drag(e);
    });
    rail.addEventListener('pointermove', drag);
    rail.addEventListener('pointerup', e => finish(e, false));
    ['lostpointercapture','pointercancel'].forEach(name => rail.addEventListener(name, e => finish(e, true)));
    rail.addEventListener('demoexit', e => finish(e, true));
    window.addEventListener('blur', e => finish(e, true));
    new ResizeObserver(() => { if (rail.clientWidth) align(); }).observe(rail);
    commit(initial);
    return commit;
  }

  // Carry over values from the paused recording until the visitor makes
  // their own edits. Re-entering a demo then restores their work.
  function onTakeover(app, fps, sync) {
    function follow(event) { sync(event.detail * fps); }
    app.addEventListener('demoenter', follow);
    const keep = () => app.removeEventListener('demoenter', follow);
    app.addEventListener('input', keep, {once:true});
    app.addEventListener('pointerdown', keep, {once:true});
    app.addEventListener('keydown', keep, {once:true});
  }

  function tensors(app) {
    app.innerHTML = `
      <div class="search-row">
        <input type="search" aria-label="Filter tensors by name" placeholder="Search e.g. q_proj" autocomplete="off" autocorrect="off" spellcheck="false">
        <select aria-label="Tensor data type"><option value="">All types</option>${options(['BF16','F32','U8'])}</select>
      </div>
      <small class="matches" aria-live="polite"></small>
      <div class="tensor-header"><span>Tensor</span><span>Type</span><span>Dimensions</span><span>Payload</span></div>
      <div class="tensor-list" tabindex="0" role="listbox" aria-label="Matching tensors"><div></div></div>
      <div class="app-panel tensor-detail" aria-live="polite"></div>`;
    const list = app.querySelector('.tensor-list');
    const rows = list.firstChild;
    const search = app.querySelector('input');
    const type = app.querySelector('select');
    const detail = app.querySelector('.tensor-detail');
    let matches, selected, height;
    const dims = shape => shape.join(' × ');
    // Keep just the visible rows and a small margin in the DOM.
    function draw() {
      const from = Math.max(0, Math.floor(list.scrollTop / height) - 4);
      const end = Math.min(matches.length, Math.ceil((list.scrollTop + list.clientHeight) / height) + 5);
      let html = '';
      for (let i = from; i < end; i++) {
        const [name, dtype, shape, bytes] = matches[i];
        const shortName = name.replace(/^model\.layers\.(\d+\.)(mlp\.|self_attn\.)?/, '<span class="tensor-prefix">model.layers.</span>$1<span class="tensor-prefix">$2</span>');
        html += `<div class="tensor-row${i % 2 ? ' even' : ''}" id="tensor-${i}" role="option"
          aria-selected="${i === selected}" aria-posinset="${i+1}" aria-setsize="${matches.length}"
          style="top:${i*height}px;height:${height}px" data-index="${i}">
          <span>${shortName}</span><span>${dtype}</span><span>${dims(shape)}</span><span>${size(bytes)}</span>
        </div>`;
      }
      rows.innerHTML = html;
      if (selected >= from && selected < end) list.setAttribute('aria-activedescendant', 'tensor-' + selected);
      else list.removeAttribute('aria-activedescendant');
    }
    function choose(i) {
      selected = i;
      if (!matches.length) {
        detail.textContent = 'No matching tensors';
      } else {
        const [name, dtype, shape, bytes, logical] = matches[i];
        detail.innerHTML = `<b>${name}</b><span>${logical ? 'NF4 ' + dims(logical) : dtype + ' ' + dims(shape)} (${size(bytes)})</span>`;
        samples(detail, drenSamples[name]);
        if (i * height < list.scrollTop) list.scrollTop = i * height;
        if ((i+1)*height > list.scrollTop + list.clientHeight) list.scrollTop = (i+1)*height - list.clientHeight;
      }
      draw();
    }
    function layout() {
      height = Math.max(30, Math.round(parseFloat(getComputedStyle(list).fontSize) * 2.65));
      rows.style.height = matches.length * height + 'px';
      draw();
    }
    function filter() {
      const query = search.value.toLowerCase().trim();
      matches = drenTensors.filter(([name,dtype]) =>
        (!type.value || type.value === dtype) && name.toLowerCase().includes(query));
      app.querySelector('.matches').textContent = `${matches.length === drenTensors.length ? '' : number(matches.length) + ' of '}${number(drenTensors.length)} tensors`;
      list.scrollTop = 0;
      layout();
      choose(0);
    }
    search.value = 'q_proj';
    search.addEventListener('input', filter);
    type.addEventListener('change', filter);
    list.addEventListener('scroll', draw, {passive:true});
    list.addEventListener('click', e => {
      const row = e.target.closest('[data-index]');
      if (row) choose(+row.dataset.index);
    });
    list.addEventListener('keydown', e => {
      const page = Math.max(1, Math.floor(list.clientHeight / height));
      const i = {ArrowUp:selected-1, ArrowDown:selected+1, Home:0, End:matches.length-1,
        PageUp:selected-page, PageDown:selected+page}[e.key];
      if (i === undefined || !matches.length) return;
      e.preventDefault();
      choose(Math.max(0, Math.min(i, matches.length-1)));
    });
    filter();
    new ResizeObserver(layout).observe(list);
  }

  function inspector(app) {
    app.innerHTML = `<select aria-label="Recorded prompt">${options(drenRuns.map(r=>r.prompt))}</select>
      <div class="measured"><small>Qwen3-4B</small><div></div></div>
      <div class="glass-rail" role="group" aria-label="Inspection view"></div>
      <div class="readout"></div>`;
    const prompts = app.querySelector('select');
    const view = app.querySelector('.readout');
    let tab = 0, layer = 1;
    function render() {
      const run = drenRuns[prompts.selectedIndex];
      app.querySelector('.measured div').textContent = run.answer;
      if (!tab) {
        view.innerHTML = `<div class="pair"><span>First token</span><small>Entropy ${run.entropy.toFixed(3)} bits</small></div>
          <div class="predictions">${run.candidates.map(([token,id,p])=>
            `<div class="prediction" title="Token ${id}" style="--p:${100*p}%"><span>${token}</span><span>${p<.0001?'&lt;0.01':(p*100).toFixed(2)}%</span></div>`).join('')}</div>`;
        return;
      }
      const names = run.layers.map((_,i) => i===0 ? 'Embeddings' : i===run.layers.length-1 ? 'Final normalization' : 'Block '+(i-1));
      const peak = Math.max(...run.layers.map(row=>row[1]));
      view.innerHTML = `<div class="pair"><span>RMS</span><small>Final prompt token</small></div>
        <div class="bars">${run.layers.map((row,i)=>
          `<i title="${names[i]}, RMS ${row[1].toFixed(4)}" style="--h:${100*row[1]/peak}%"></i>`).join('')}</div>
        <select aria-label="Hidden state">${options(names)}</select><div class="stats"></div>`;
      const choice=view.querySelector('select');
      const bars=view.querySelector('.bars');
      function show(i) {
        layer = choice.selectedIndex = i;
        [...bars.children].forEach((bar,j)=>bar.classList.toggle('lit',i===j));
        view.querySelector('.stats').innerHTML = ['Mean','RMS','Std. dev.','Max |x|'].map((name,k)=>
          `<div class="pair"><small>${name}</small><span>${run.layers[i][k].toFixed(5)}</span></div>`).join('');
      }
      choice.onchange=()=>show(choice.selectedIndex);
      bars.onclick=e=>{
        const rect=bars.getBoundingClientRect();
        show(Math.max(0,Math.min(names.length-1,Math.floor((e.clientX-rect.left)*names.length/rect.width))));
      };
      show(layer);
    }
    prompts.onchange=render;
    const select=glassSelector(app.querySelector('.glass-rail'),['Tokens','Hidden states'],i=>{tab=i; render();});
    onTakeover(app,1,t=>select(t>=7.8&&t<10?1:0));
  }

  function doctor(app){
    const original = ['{"text":"Mars has two moons."}', '{"text":"Venus has no moons.",}', '{"text":"Earth has one moon."}', '{"text":"Mars has two moons."}'].join('\n');
    app.innerHTML = `<div class="pair"><strong>planets.jsonl</strong><button class="reset">Reset</button></div>
      <textarea spellcheck="false" autocorrect="off" autocomplete="off" aria-label="JSONL training examples" maxlength="4096"></textarea>
      <output aria-live="polite"></output><div class="findings"></div>`;
    const text = app.querySelector('textarea'), list=app.querySelector('.findings');
    const undo=app.querySelector('.reset');
    function validate() {
      const lines=text.value.split('\n'), seen=new Map(), issues=[];
      lines.forEach((raw,index)=>{
        const line=raw.trim(), n=index+1;
        if (!line) return;
        let data;
        try { data=JSON.parse(line); } catch {
          const fix=line.replace(/,\s*}$/, '}');
          try { JSON.parse(fix); issues.push({index,title:'Trailing comma',fix}); }
          catch { issues.push({index,title:'Invalid JSON'}); }
          return;
        }
        if (typeof data?.text !== 'string' || !data.text.trim()) issues.push({index,title:'Missing text'});
        else if (seen.has(data.text)) issues.push({index,title:'Duplicate of line '+seen.get(data.text)});
        else seen.set(data.text,n);
      });
      undo.disabled=text.value===original;
      app.querySelector('output').textContent=`${seen.size} valid ${seen.size===1?'example':'examples'}${issues.length?', '+issues.length+' to review':''}`;
      list.replaceChildren();
      issues.slice(0,2).forEach(({index,title,fix})=>{
        const row=document.createElement('div');
        row.className='finding';
        row.innerHTML=`<small>Line ${index+1}</small><div class="pair"><span>${title}</span><button>${fix?'Accept repair':'Omit line'}</button></div>`;
        if (fix) {
          const preview=document.createElement('code');
          preview.textContent=fix;
          row.append(preview);
        }
        row.querySelector('button').onclick=()=>{
          if (fix) lines[index]=fix;
          else lines.splice(index,1);
          text.value=lines.join('\n');
          validate();
          (list.querySelector('button')||undo).focus({preventScroll:true});
        };
        list.append(row);
      });
    }
    undo.onclick=()=>{text.value=original;validate();};
    text.oninput=validate;
    text.value=original;
    validate();
  }

  function samples(detail,sample){
    if(!sample)return;
    const peak=Math.max(...sample.bins);
    const panel=document.createElement('div');
    panel.className='sample';
    panel.innerHTML=`<div class="bars" aria-label="Distribution of 256 decoded weights">${sample.bins.map(n=>`<i title="${n} weights" style="--h:${n*100/peak}%"></i>`).join('')}</div>
      <label class="pair">Weight <input aria-label="Weight offset" type="number" min="0" max="255" value="0"><output></output></label>`;
    const field=panel.querySelector('input');
    function lookup(){
      const value=sample.values[field.valueAsNumber];
      panel.querySelector('output').textContent=value===undefined?'0 – 255':value.toFixed(7);
    }
    field.oninput=lookup;
    lookup();
    detail.append(panel);
  }

  function tune(app){
    const targets=['q_proj','k_proj','v_proj','o_proj','gate_proj','up_proj','down_proj'];
    const factors=[6656,3584,3584,6656,12288,12288,12288];
    app.innerHTML=`<div class="glass-rail" role="group" aria-label="LoRA panels"></div>
      <div class="settings">
        <label class="pair">Rank <select>${options([4,8,16,32,64,128])}</select></label>
        <fieldset><legend>Target modules</legend><div class="target-grid">${targets.map(name=>
          `<label><input type="checkbox" checked>${name}</label>`).join('')}</div></fieldset>
        <div class="blocks">
          <label>First block<input type="number" min="0" max="35" value="0"></label>
          <label>Last block<input type="number" min="0" max="35" value="35"></label>
        </div>
        <output class="adapter-count"></output>
      </div>
      <div class="comparison">
        <small>Illustrative example</small>
        <strong>How many moons does Mars have? Reply with a digit.</strong>
        <div class="responses"><div><small>Base model</small>Mars has two moons.</div><div><small>With adapter</small>2</div></div>
        <label>Expected answer<input type="text" value="2" maxlength="80"></label>
        <output></output>
      </div>`;
    const settings=app.querySelector('.settings'), compare=app.querySelector('.comparison');
    const rank=settings.querySelector('select'), boxes=[...settings.querySelectorAll('[type=checkbox]')];
    const [first,last]=settings.querySelectorAll('input[type=number]');
    const out=settings.querySelector('output');
    function estimate(){
      const a=first.valueAsNumber,b=last.valueAsNumber;
      if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b>35||a>b){
        out.textContent='Choose a block range from 0 to 35.';
        return;
      }
      const perRank=boxes.reduce((n,box,i)=>n+(box.checked?factors[i]:0),0);
      const count=perRank*Number(rank.value)*(b-a+1);
      out.innerHTML=count?`<b>${number(count)}</b> adapter parameters (${(100*count/4022468096).toFixed(3)}%)`:'Select a target module.';
    }
    function check(){
      const expected=compare.querySelector('input').value.trim();
      const result=expected==='2'?'Adapter matches exactly':expected==='Mars has two moons.'?'Base matches exactly':'No exact match';
      compare.querySelector('output').textContent=expected?result:'Enter an answer to compare';
    }
    compare.oninput=check;
    settings.oninput=estimate;
    rank.value='16';
    estimate();check();
    const select=glassSelector(app.querySelector('.glass-rail'),['Adapter','Comparison'],i=>{
      settings.hidden=i!==0; compare.hidden=i===0;
    });
    onTakeover(app,1,t=>{
      rank.value=t>=2.54&&t<9.9?'32':'16';
      estimate();select(t>=4.85&&t<9.85?1:0);
    });
  }

  const builders = {inspect: inspector, tensors, doctor, tune};
  function createDrenDemo(film, container, label) {
    const app = document.createElement('div');
    app.className = 'dren-app app-' + film;
    app.id = 'try-' + film;
    app.setAttribute('role', 'group');
    app.setAttribute('aria-label', label + ' interactive demo');
    app.inert = true;
    container.append(app);
    builders[film](app);
    return app;
  }
  return {createDrenDemo, glassSelector};
})();
