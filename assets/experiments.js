// DREN QLoRA benchmark, 17 November 2026. Source: benchmarks/results/training-gpu-2026-11-17.json.
// All four logs have identical losses. Share those observations, not the timings.
function mountExperiments(stage, tour) {
  const benchmark = {
    "model": "Qwen3-4B-Instruct-2507-bnb-4bit",
    "recipe": {
      "rank": 4,
      "alpha": 8,
      "dropout": 0.0,
      "targets": [
        "q_proj",
        "v_proj"
      ],
      "layer_range": false,
      "first_layer": 0,
      "last_layer": 35,
      "learning_rate": 0.0002,
      "epochs": 1.0,
      "max_steps": 6,
      "batch_size": 1,
      "gradient_accumulation": 1,
      "sequence_length": 128,
      "seed": 42,
      "chat_template": "",
      "assistant_only": false,
      "warmup_ratio": 0.0,
      "weight_decay": 0.01,
      "lr_scheduler_type": "linear",
      "eval_fraction": 0.25,
      "deduplicate": true,
      "compare_baseline": true,
      "optimizer": "adamw_8bit",
      "max_grad_norm": 1.0,
      "gradient_checkpointing": true,
      "packing": false,
      "logging_steps": 1,
      "eval_steps": 12,
      "save_steps": 6,
      "save_total_limit": 1,
      "early_stopping": false,
      "early_stopping_patience": 3,
      "gradient_telemetry": false,
      "resume_checkpoint": "",
      "pause_after_steps": 0,
      "warm_start_adapter": "",
      "adam_beta1": 0.9,
      "adam_beta2": 0.999,
      "adam_epsilon": 1e-08,
      "gpu_strategy": "single"
    },
    "shared": {
      "steps": 6,
      "input_tokens_seen": 356,
      "mean_training_loss": 3.7929066816965737,
      "step_losses": [
        [
          1,
          3.832395315170288
        ],
        [
          2,
          3.8577358722686768
        ],
        [
          3,
          3.7851474285125732
        ],
        [
          4,
          3.8386144638061523
        ],
        [
          5,
          3.760453224182129
        ],
        [
          6,
          3.683093786239624
        ]
      ],
      "baseline_eval_loss": 3.997769355773926,
      "final_eval_loss": 3.8506906032562256,
      "trainable_parameters": 1474560,
      "prepared_dataset": {
        "train": {
          "sequences": 9,
          "input_tokens": 531,
          "loss_tokens": 522
        },
        "validation": {
          "sequences": 3,
          "input_tokens": 174,
          "loss_tokens": 171
        }
      }
    },
    "runs": [
      {
        "engine": "DREN",
        "end_to_end_seconds": 25.584,
        "train_runtime_seconds": 10.4463,
        "peak_allocated_bytes": 2830231552
      },
      {
        "engine": "Unsloth+TRL",
        "end_to_end_seconds": 19.92,
        "train_runtime_seconds": 6.1919,
        "peak_allocated_bytes": 2829314048
      },
      {
        "engine": "Unsloth+TRL",
        "end_to_end_seconds": 20.759,
        "train_runtime_seconds": 7.1557,
        "peak_allocated_bytes": 2829314048
      },
      {
        "engine": "DREN",
        "end_to_end_seconds": 21.613,
        "train_runtime_seconds": 7.1701,
        "peak_allocated_bytes": 2830231552
      }
    ]
  };
  const {recipe, runs, shared} = benchmark;
  const losses = shared.step_losses.map(pair => pair[1]);
  const validation = [shared.baseline_eval_loss, shared.final_eval_loss];
  const seconds = n => n.toFixed(3) + ' s';
  const memory = run => (run.peak_allocated_bytes / 2 ** 30).toFixed(3) + ' GiB';
  const signed = n => (n < 0 ? '−' : '+') + Math.abs(n).toFixed(6);
  const valuePair = ([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`;
  const tabs = ['Training','Validation','Compare','Recipe','Raw'];
  const short = ['Train','Eval','Runs','Setup','Raw'];
  let trial = 0, view = 0;
  const selected = [5,1];

  stage.innerHTML = `<div class="instrument experiments-view">
    <div class="exp-head">
      <div><strong>Qwen3-4B</strong><span>QLoRA fine-tuning</span></div>
      <select class="trial-picker" aria-label="Recorded training run">
        ${runs.map((run, i) => `<option value="${i}">Run ${i+1} / ${run.engine}</option>`).join('')}
      </select>
    </div>
    <div class="glass-rail" role="group" aria-label="Experiment details"></div>
    <div class="exp-content"></div>
    <dl class="run-stats"></dl>
  </div>`;

  const root = stage.querySelector('.experiments-view');
  const within = selector => root.querySelector(selector);
  const rail = within('.glass-rail');
  const picker = within('.trial-picker');
  const body = within('.exp-content');
  const stats = within('.run-stats');

  function renderStats() {
    const run = runs[trial];
    stats.innerHTML = [
      ['Trainer time', seconds(run.train_runtime_seconds)], ['End to end',seconds(run.end_to_end_seconds)],
      ['Peak GPU', memory(run)], ['Train tokens',shared.input_tokens_seen]
    ].map(valuePair).join('');
  }

  function renderLoss() {
    const evalMode = view === 1;
    const data = evalMode ? validation : losses;
    const ticks = evalMode ? [4,3.95,3.90,3.85,3.80] : [3.86,3.82,3.78,3.74,3.70,3.66];
    const name = i => evalMode ? ['Before','After'][i] : 'Step ' + (i+1);
    const x = i => evalMode ? 15 + i*70 : 3 + i*18.8;
    const y = v => 6 + 88 * (ticks[0]-v) / (ticks[0]-ticks[ticks.length-1]);
    const coords = data.map((v,i) => [x(i)*5,y(v)*2]);
    const curve = 'M' + coords.join('L');
    const fill = curve + 'V200H' + coords[0][0] + 'Z';
    const readout = evalMode
      ? `<dl class="eval-data">${[
          ['Before', validation[0].toFixed(6)],['After', validation[1].toFixed(6)],
          ['Change', signed(validation[1]-validation[0])],
          ['Held-out notes',3], ['Eval tokens',174], ['Loss tokens',171]
        ].map(valuePair).join('')}</dl>`
      : `<div class="exp-log">
          <div><span>Step</span><span>Loss</span><span>Change</span></div>
          ${data.map((v,i)=>`<button type="button" data-step="${i}">
            <span>${i+1}</span><span>${v.toFixed(6)}</span><span class="${i && v < data[i-1] ? 'fell' : ''}">${i ? signed(v-data[i-1]) : '—'}</span>
          </button>`).join('')}
        </div>`;
    body.innerHTML = `<div class="loss-view">
      <div class="exp-series">
        <div class="exp-reading"><strong class="loss-reading"></strong><span class="step-reading"></span></div>
        <div class="loss-plot">
          ${ticks.map(v=>`<div class="grid-line" style="top:${y(v)}%"><span>${v.toFixed(2)}</span></div>`).join('')}
          <svg viewBox="0 0 500 200" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="run-stroke">
                <stop stop-color="#ff56cb"/><stop offset=".49" stop-color="#ffcef6"/><stop offset="1" stop-color="#ad8dff"/>
              </linearGradient>
              <linearGradient id="run-fill" x1="0" x2=".1" y1="0" y2="1">
                <stop stop-color="#ff60ce" stop-opacity=".43"/><stop offset=".63" stop-color="#a64cff" stop-opacity=".22"/><stop offset="1" stop-color="#ad6eff" stop-opacity=".02"/>
              </linearGradient>
            </defs>
            <path d="${fill}" fill="url(#run-fill)" stroke="none"/>
            <path class="run-line" d="${curve}" fill="none" stroke="url(#run-stroke)" stroke-width="2.5" vector-effect="non-scaling-stroke" ${evalMode ? 'stroke-dasharray="5 6"' : ''}/>
          </svg>
          <div class="step-probe"></div>
          ${data.map((v,i)=>`<button type="button" data-step="${i}" style="left:${x(i)}%" aria-label="${name(i)}, loss ${v.toFixed(6)}">
            <i style="top:${y(v)}%"></i><span>${evalMode ? name(i) : i+1}</span>
          </button>`).join('')}
        </div>
        <div class="loss-summary">${evalMode
          ? 'Validation loss on three held-out notes'
          : 'Mean training loss <b>' + shared.mean_training_loss.toFixed(6) + '</b>'}</div>
      </div>
      ${readout}
    </div>`;
    const plot = within('.loss-plot');
    const buttons = body.querySelectorAll('[data-step]');
    const reading = within('.loss-reading');
    const caption = within('.step-reading');
    const probe = within('.step-probe');
    function inspect(i) {
      selected[view] = i;
      reading.textContent = 'Loss ' + data[i].toFixed(4);
      caption.textContent = name(i);
      probe.style.left = x(i)+'%';
      for (const btn of buttons) btn.setAttribute('aria-pressed',String(Number(btn.dataset.step) === i));
    }
    for (const btn of buttons) {
      const i = Number(btn.dataset.step);
      btn.addEventListener('click', () => inspect(i));
      btn.addEventListener('focus', () => inspect(i));
      btn.addEventListener('pointerenter', () => inspect(i));
      btn.addEventListener('keydown', event => {
        const d = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[event.key];
        if (!d) return;
        event.preventDefault();
        btn.parentElement.querySelector('[data-step="'+(i+d+data.length)%data.length+'"]').focus();
      });
    }
    plot.addEventListener('pointermove', e => {
      const box = plot.getBoundingClientRect();
      const fraction = (e.clientX - box.left) / box.width;
      const i = evalMode ? Number(fraction > .5) : Math.max(0,Math.min(5,Math.round((fraction-.03)/.188)));
      if (selected[view] !== i) inspect(i);
    });
    inspect(selected[view]);
  }

  function renderCompare() {
    const max = Math.max(...runs.map(run => run.end_to_end_seconds));
    body.innerHTML = `<div class="run-comparison">
      <div class="exp-reading"><strong>Run time</strong><span>Seconds</span></div>
      <div class="trial-bars">
      ${runs.map((r,i) => `<button type="button" data-trial="${i}">
        <span>${i+1} &nbsp; ${r.engine}</span>
        <span class="time-track">
          <i style="width:${100*r.end_to_end_seconds/max}%"><span style="width:${100*r.train_runtime_seconds/r.end_to_end_seconds}%"></span></i>
        </span>
        <span>${r.end_to_end_seconds.toFixed(3)}</span>
      </button>`).join('')}
      </div>
      <div class="bar-key"><span>Trainer</span><span>Other run time</span></div>
      <div class="compare-summary">All four trials recorded identical step losses. Timings include setup, evaluation and export.</div>
    </div>`;
    body.querySelectorAll('[data-trial]').forEach((b,i) => b.addEventListener('click', () => setTrial(i)));
  }

  function renderRecipe() {
    const groups = [
      ['Adapter', [['Rank',recipe.rank],['Alpha',recipe.alpha],['Dropout',recipe.dropout],['Targets',recipe.targets.join(', ')],['Layers','0–35'],['Trainable parameters',shared.trainable_parameters.toLocaleString('en-US')]]],
      ['Optimizer', [['Type','8-bit AdamW'],['Learning rate',recipe.learning_rate],['Schedule','Linear'],['Weight decay',recipe.weight_decay],['Max gradient norm',recipe.max_grad_norm],['Seed',recipe.seed]]],
      ['Dataset', [['Synthetic notes',12],['Training split','9 notes'],['Validation split','3 notes'],['Sequence length',recipe.sequence_length],['Training targets',522],['Validation targets',171]]],
      ['Training', [['Base precision','4-bit NF4'],['Compute','BF16'],['Batch size',recipe.batch_size],['Accumulation',recipe.gradient_accumulation],['Max steps',recipe.max_steps],['Checkpoint','Step 6']]]
    ];
    body.innerHTML = `<div class="recipe-grid">${groups.map(([key,rows])=>
      `<section><strong>${key}</strong><dl>${rows.map(valuePair).join('')}</dl></section>`).join('')}</div>`;
  }

  function setTrial(i) {
    trial = i;
    picker.value = i;
    renderStats();
    if (view === 2) body.querySelectorAll('[data-trial]').forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
    if (view === 4) {
      const log = within('.run-json');
      log.textContent = JSON.stringify({model:benchmark.model, ...runs[i], ...shared, recipe}, null, 2);
      log.scrollTop = 0;
    }
  }
  picker.addEventListener('change', () => setTrial(Number(picker.value)));
  glassSelector(rail, tabs, i => {
    view = i;
    if (i < 2) renderLoss();
    else if (i === 2) renderCompare();
    else if (i === 3) renderRecipe();
    else body.innerHTML = '<pre class="run-json" tabindex="0" aria-label="Selected run measurements and recipe"></pre>';
    setTrial(trial);
    body.scrollTop = 0;
  });
  const buttons = [...rail.querySelectorAll('button')];
  buttons.forEach((button,i)=>{
    button.setAttribute('aria-label',tabs[i]);
    button.innerHTML = `<span>${tabs[i]}</span><span>${short[i]}</span>`;
  });
  const to = (i,wait) => [[wait,point=>point(buttons[i])],[890,()=>buttons[i].click()]];
  const highlight = (i,wait) => [
    [wait,point=>point(within('.loss-plot [data-step="'+i+'"] i'))],
    [845,()=>within('.loss-plot [data-step="'+i+'"]')?.click()]
  ];
  tour(stage, [
    ...highlight(0,1350), ...highlight(2,500), ...highlight(3,440), ...highlight(5,620),
    ...to(1,1650), ...highlight(0,1150), ...highlight(1,940),
    ...to(2,1900), [1450, point=>point(within('[data-trial="3"]'))],
    [875,()=>setTrial(3)], ...to(0,2600),
    [350,(_,cursor)=>cursor.classList.remove('travel')], [1200,()=>setTrial(0)]
  ]);
}
