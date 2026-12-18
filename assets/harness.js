// A local permission sandbox. Nothing here connects to an agent or requests browser access.
function mountHarness(stage, tour) {
  // DREN's benchmarks/compare_training.py generates these twelve field notes.
  // Validation membership is the output of grouped_split at seed 42, fraction .25.
  const crops = ['basil','thyme','sage','mint','chives','parsley','dill','sorrel','fennel','cilantro','cress','rosemary'];
  const notes = crops.map((crop,i) => 'Greenhouse field note ' + (i+1) + '. The ' + crop +
    ' tray received ' + (180+i*5) + ' milliliters of water in the morning. The observer counted ' +
    (7+i) + ' upright stems before watering. Record the next height measurement at the same time tomorrow, using the base of the stem as the reference point.');
  const validation = [3,6,8];
  const lengths = notes.map(note => note.length);
  const quality = {examples:notes.length, unique_examples:new Set(notes).size, exact_duplicates:0,
    document_groups:12, characters_per_example:{min:255,median:258,p95:261,max:261}};
  const split = {train_examples:9,eval_examples:3,shared_groups:0,seed:42,deduplicate:true,eval_fraction:.25};
  const recorded = {
    dataset_quality: quality,
    preview_dataset_split: split,
    inspect_dataset:{dataset_kind:'documents',examples:notes.length,source:'notes.jsonl'},
    dataset_fingerprint:{bytes:3599,examples:12,sha256:'3b4bffe532a1d3b35a243af6c2f7b717f526e1b979b0187d0794f795f72fdd41'},
    inspect_model:{model:'Qwen3-4B-Instruct-2507',layers:36,hidden_size:2560,heads:32,kv_heads:8,quantization:'NF4'},
    training_recipe:{rank:4,alpha:8,targets:['q_proj','v_proj'],sequence_length:128,learning_rate:.0002,batch_size:1,max_steps:6,seed:42},
    estimate_training:{effective_batch_size:1,planned_optimizer_steps:6,maximum_tokens_per_step:128,maximum_training_tokens:768},
    run_metrics:{steps:6,input_tokens_seen:356,mean_training_loss:3.792907,baseline_eval_loss:3.997769,final_eval_loss:3.850691},
    inspect_run:{model:'Qwen3-4B',steps:6,trainable_parameters:1474560,train_runtime_seconds:10.4463,peak_allocated_bytes:2830231552},
    compare_runs:{first_run_seconds:25.584,second_run_seconds:21.613,first_eval_loss:3.850691,second_eval_loss:3.850691},
    gpu_inventory:{model:'RTX 5080 Laptop GPU',memory_mib:16303,driver:'620.70.06'},
    runtime_capabilities:{python:'3.12.16',torch:'2.14.1+cu132',transformers:'5.17.0',trl:'1.15.0',unsloth:'2026.10.11'},
  };
  // Selected public catalog from DREN's local chat tool registry.
  const groups = {
    Datasets:[
      ['dataset_quality','Dataset quality','Check for duplicate examples and measure text lengths.'],
      ['preview_dataset_split','Preview dataset split','Keep related examples together when holding out validation data.'],
      ['inspect_dataset','Inspect dataset','Read the individual documents that went into this run.'],
      ['dataset_fingerprint','Dataset fingerprint','Identify the exact input file by its size and digest.']
    ],
    Training:[
      ['training_recipe','Current recipe','Review the adapter settings and training schedule.'],
      ['estimate_training','Estimate training work','Estimate the token budget from batch size and sequence length.'],
      ['validate_training_recipe','Validate recipe','Check a proposed training recipe before applying it.'],
      ['training_preflight','Training preflight','Check the model files, training split and selected GPUs.'],
      ['prepare_training','Prepare training job','Submit a proposed training job for your review.'],
      ['control_training','Control training','Request approval to pause or cancel a training run.'],
      ['queue_status','Training queue','Read the current queue and the status of each job.'],
      ['control_queue','Control queue','Request approval to start, pause or cancel a queued job.']
    ],
    Runs:[
      ['run_metrics','Training metrics','Read training and validation losses for the first recorded DREN run.'],
      ['inspect_run','Inspect training run','Review runtime measurements and model settings for the first run.'],
      ['compare_runs','Compare training runs','Compare two DREN runs with the same held-out examples.'],
      ['list_runs','List training runs','Find earlier runs in the selected output directory.'],
      ['list_checkpoints','List checkpoints','Check which steps have a saved training state.'],
      ['inspect_checkpoint','Inspect checkpoint','Inspect a saved step and its training recipe.'],
      ['list_adapters','List adapters','Locate adapter files in the selected output directory.'],
      ['inspect_adapter','Inspect adapter','Read an adapter’s configuration and storage size.']
    ],
    Model:[
      ['inspect_model','Inspect model','Read the model’s architecture and quantization settings.'],
      ['gpu_inventory','GPU inventory','Inspect hardware for the recorded benchmark.'],
      ['runtime_capabilities','Runtime packages','Check the Python and library versions used for training.'],
      ['model_files','Model files','Inspect configuration and artifact sizes without loading tensors.']
    ],
    Workspace:[
      ['search_documents','Search documents','Search selected documents and return matching passages with citations.'],
      ['calculate','Calculator','Evaluate numeric expressions.'],
      ['inspect_json','Inspect JSON','Check JSON structure and examine a selected path.'],
      ['shared_context','Search shared context','Look up relevant saved notes when memory access is enabled.'],
      ['host_run_command','Clock and hardware checks','Read local system information for an approved diagnostic.'],
      ['operator','Custom commands with review','Review proposed commands before they run.'],
      ['search_web','Search the web with Mwmbl','Search public webpages and inspect results.'],
      ['browser','Browser tabs','Work with a tab you have explicitly shared.'],
      ['skills','Read and create DREN skills','Reuse instructions stored in local Markdown files.']
    ],
    Images:[
      ['image_inspect','Inspect image','Read image dimensions and file details.'],
      ['image_transform','Edit image','Apply a transformation to a selected image.'],
      ['image_draw','Draw image','Create an image from a drawing specification.'],
      ['image_generate','Generate image','Generate an image using a compatible model.']
    ]
  };
  const controls = new Map();
  let active, raw = false, sample = 2;
  const find = query => stage.querySelector(query);
  stage.innerHTML = `<div class="instrument harness-view">
    <div class="ha-header"><strong>Tool permissions</strong><span class="tool-count"></span></div>
    <div class="ha-panes">
      <div class="ha-library">
        <div class="ha-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/></svg>
          <input type="search" placeholder="Find a tool" aria-label="Find a tool" autocomplete="off" spellcheck="false">
        </div>
        <div class="tool-list" role="group" aria-label="Tool catalog"></div>
      </div>
      <div class="ha-detail">
        <strong class="ha-name"></strong>
        <div class="ha-purpose"></div>
        <div class="glass-rail" role="group" aria-label="Tool inspection"></div>
        <div class="ha-result"></div>
      </div>
    </div>
    <div class="ha-footer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 5 12 2l8.5 3v6c0 5-4.5 9-8.5 11-4-2-8.5-6-8.5-11zM8 12l3 3 5-6"/></svg>Demo permissions apply only to this preview.</div>
  </div>`;
  const list = find('.tool-list'), output = find('.ha-result'), rail = find('.glass-rail');
  const search = find('.ha-search input');
  const enabled = new Set(['dataset_quality','inspect_dataset','training_recipe','inspect_model']);
  for (const [group, entries] of Object.entries(groups)) {
    const section = document.createElement('div');
    section.innerHTML = '<div class="ha-heading">'+group+'</div>';
    for (const [id, name, purpose] of entries) {
      const row = document.createElement('div');
      row.className = 'ha-row';
      row.innerHTML = `<button type="button" aria-pressed="false">${name}</button>
        <input type="checkbox" role="switch" aria-label="Allow ${name} in preview">`;
      const button = row.firstElementChild, control = row.lastElementChild;
      control.checked = enabled.has(id);
      button.onclick = () => inspect(id);
      control.onchange = () => inspect(id);
      section.append(row);
      controls.set(id, {id,name,purpose,row,button,control});
    }
    list.append(section);
  }
  list.insertAdjacentHTML('beforeend','<div class="no-tools" hidden>No matching tools</div>');
  // Keep Tab useful in a long catalog. Up and Down stay in the same column.
  function rove(current) {
    for (const entry of controls.values()) {
      entry.button.tabIndex = entry.control.tabIndex = entry === current ? 0 : -1;
    }
  }
  function visibleRows() {
    return [...controls.values()].filter(entry => !entry.row.hidden);
  }
  list.addEventListener('keydown', event => {
    if (!['ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
    const rows = visibleRows();
    const at = rows.findIndex(entry => entry.row.contains(event.target));
    if (at === -1) return;
    event.preventDefault();
    let next = at + (event.key === 'ArrowUp' ? -1 : 1);
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = rows.length - 1;
    const target = rows[(next + rows.length) % rows.length];
    inspect(target.id);
    (event.target === rows[at].button ? target.button : target.control).focus();
  });
  search.addEventListener('input', () => {
    const query = search.value.toLowerCase().trim();
    let matches = 0;
    for (const {row,name} of controls.values()) {
      row.hidden = !name.toLowerCase().includes(query);
      if (!row.hidden) matches++;
    }
    for (const section of list.children) section.hidden = !section.querySelector('.ha-row:not([hidden])');
    find('.no-tools').hidden = matches !== 0;
    rove(active.row.hidden ? visibleRows()[0] : active);
    list.scrollTop = 0;
  });

  function inspect(id) {
    active?.button.setAttribute('aria-pressed','false');
    active = controls.get(id);
    rove(active);
    active.button.setAttribute('aria-pressed','true');
    find('.tool-count').textContent = [...controls.values()].filter(t=>t.control.checked).length+' of '+controls.size+' selected';
    find('.ha-name').textContent = active.name;
    find('.ha-purpose').textContent = active.purpose;
    render();
  }
  function samples(id) {
    const isSplit = id === 'preview_dataset_split';
    const rows = notes.map((_,i) => {
      const held = validation.includes(i+1);
      const text = isSplit ? (held ? 'Validation' : 'Training') : lengths[i]+' characters';
      const h = isSplit ? 100 : (lengths[i]-253)*12.5;
      return `<button type="button" data-index="${i}" aria-label="${crops[i]}, ${text}" title="${crops[i]}, ${text}" style="--h:${h}%" class="${isSplit && held?'ha-held':''}"></button>`;
    });
    output.innerHTML = `<div class="ha-summary"><b>notes.jsonl</b><span>12 documents</span></div>
      <div class="ha-stats">${isSplit ?
        '<span>Training <b>9</b></span><span>Validation <b>3</b></span><span>Overlap <b>0</b></span>' :
        '<span>Unique <b>12</b></span><span>Duplicates <b>0</b></span><span>Median length <b>258</b></span>'}</div>
      <div class="ha-bars ${isSplit?'ha-split':''}" role="group" aria-label="${isSplit?'Document split':'Characters per document, baseline 253'}">${rows.join('')}</div>
      <div class="ha-summary"><b class="ha-id"></b><span class="ha-stat"></span></div>
      <div class="ha-note"></div>`;
    const bars = output.querySelectorAll('.ha-bars button');
    function choose(i) {
      sample = i;
      bars.forEach((bar,j) => bar.setAttribute('aria-pressed',String(i===j)));
      find('.ha-id').textContent = 'field-note-'+(i+1);
      find('.ha-stat').textContent = isSplit ? (validation.includes(i+1) ? 'Validation' : 'Training') : lengths[i]+' characters';
      find('.ha-note').textContent = notes[i];
    }
    bars.forEach((bar,i) => { bar.onclick = () => choose(i); bar.onfocus = () => choose(i); });
    choose(sample);
  }
  function render() {
    const id = active.id;
    const on = active.control.checked;
    const data = recorded[id];
    const preview = id==='dataset_quality' || id==='preview_dataset_split' || id==='inspect_dataset';
    const details = preview ? {...data, source_id:'field-note-'+(sample+1), text:notes[sample]} : data;
    output.scrollTop = 0;
    if (raw) {
      const code = document.createElement('pre');
      code.textContent = JSON.stringify({tool:id, selected:on, ...(on && details ? {example:details} : {})},null,2);
      output.replaceChildren(code);
    } else if (!on) {
      output.innerHTML = '<div class="ha-off">This tool is off in the preview.</div><button type="button" class="ha-enable">Enable in preview</button>';
      find('.ha-enable').onclick = () => {active.control.checked=true; inspect(id); rail.querySelector("button").focus({preventScroll:true});};
    } else if (id === 'inspect_dataset') {
      output.innerHTML = '<div class="ha-summary"><b>notes.jsonl</b><span>12 documents</span></div>' +
        '<div class="ha-docs">' + crops.map((crop,i) => '<button type="button">' + crop + '</button>').join('') + '</div>' +
        '<div class="ha-summary"><b class="ha-id"></b><span class="ha-stat"></span></div><div class="ha-note"></div>';
      const buttons = output.querySelectorAll('.ha-docs button');
      function openNote(i) {
        sample = i;
        buttons.forEach((button,j) => button.setAttribute('aria-pressed',String(i===j)));
        find('.ha-id').textContent = 'field-note-'+(i+1);
        find('.ha-stat').textContent = lengths[i]+' characters';
        find('.ha-note').textContent = notes[i];
      }
      buttons.forEach((button,i) => { button.onclick = () => openNote(i); });
      openNote(sample);
    } else if (preview) samples(id);
    else if (!data) {
      output.innerHTML = '<div class="ha-off">Selected for this demo. Running this tool requires the desktop app.</div>';
    } else {
      output.innerHTML = '<div class="ha-summary"><b>Qwen3-4B</b><span>Recorded run</span></div><dl>' +
        Object.entries(data).map(([key,value]) => '<div><dt>'+key.replaceAll('_',' ')+'</dt><dd>'+(Array.isArray(value) ? value.join(', ') : value)+'</dd></div>').join('')+'</dl>';
    }
  }
  glassSelector(rail,['Preview','JSON'], i => { raw = i===1; if (active) render(); });
  inspect('dataset_quality');
  const splitTool = controls.get('preview_dataset_split');
  const qualityTool = controls.get('dataset_quality');
  const hideCursor = (_,cursor) => cursor.classList.remove('travel');
  tour(stage,[
    [1250, point => point(splitTool.control)],
    [900, () => {splitTool.control.checked = true; inspect(splitTool.id);}],
    [1320, point => point(find('[data-index="7"]'))],
    [870, () => find('[data-index="7"]').click()],
    [1550, point => point(rail.lastElementChild)],
    [900, () => rail.lastElementChild.click()],
    [2500, point => point(rail.querySelector('button'))],
    [900, () => rail.querySelector('button').click()],
    [1450, point => point(splitTool.control)],
    [900, () => { splitTool.control.checked = false; inspect(qualityTool.id); }],
    [440, hideCursor],
    [2100, () => find('[data-index="2"]').click()]
  ]);
}
