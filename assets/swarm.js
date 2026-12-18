// Illustrative handoffs use the dependencies from DREN's SwarmCoordinator.
// The numbers are measured, from DREN's 2026-11-17 single-GPU training benchmark.
function mountSwarm(stage, tour) {
  const goal = 'Did fine-tuning Qwen3-4B reduce loss on the held-out notes?';
  const mark = '<svg class="sw-mark" viewBox="100 87 1068 1068" aria-hidden="true"><path d="M344 454 779 334 1165 222 866 556 661 688 813 448ZM102 655 432 558 703 485 549 707 326 867 465 649ZM438 816 665 731 914 664 748 875 548 1017 682 811Z"/></svg>';
  const icons = {
    goal: 'M5 5h14v11H9l-4 4ZM9 9h6m-6 3h4',
    analysis: 'M3 18h18M5 14l5-6 4 3 6-7m-5 0h5v5',
    critique: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6M7 10l2 2 4-4',
    edit: 'M4 20h16M5 16l1-4L16 2l4 4-10 10-5 1ZM14 4l4 4',
    plan: 'M10 5h10M10 12h10M10 19h10M3 4l2 2 2-3M3 11l2 2 2-3M3 18l2 2 2-3'
  };
  const symbol = i => i === 'lead' ? mark :
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[i] + '"/></svg>';
  const loss = 'Validation loss fell from 3.997769 to 3.850691 after six steps. That’s a drop of 0.147078, or 3.68%.';
  const limits = 'Only three notes were held out. All four runs reused that split, so repeating the result doesn’t test new examples.';
  const result = 'Yes, on these three notes. Validation loss fell by 3.68% after six QLoRA steps. To test generalization, repeat the comparison on a fresh set of notes.';
  const datasets = [
    [
      ['Lead','lead','Delegate','Review the benchmark and divide the checks.','Goal and benchmark','I’ll ask Agent 2 to verify the loss calculation and Agent 3 to check the validation split.'],
      ['Agent 2','analysis','Check loss','Calculate the change in held-out loss.','Lead’s assignment and loss records',loss],
      ['Agent 3','critique','Check split','Check how the runners used the held-out examples.','Lead’s assignment and split records',limits],
      ['Lead','edit','Final reply','Combine the two checks into one answer.','Agent 2 and Agent 3',result]
    ],
    [
      ['Planner','plan','Draft','Draft an answer using the validation measurements.','Original goal and benchmark',loss],
      ['Critic','critique','Review','Check the planner’s interpretation against the dataset split.','Goal, benchmark and planner’s draft','The arithmetic checks out. '+limits],
      ['Editor','edit','Final reply','Revise the draft to reflect the limits of the test.','Planner’s draft and critic’s review',result]
    ],
    [
      ['Analyst','analysis','Measure','Compare the baseline and final validation losses.','Original goal and benchmark',loss],
      ['Critic','critique','Review','Independently check what this dataset can establish.','Original goal and benchmark',limits],
      ['Editor','edit','Final reply','Reconcile the independent reports.','Analyst and critic reports',result]
    ]
  ];
  stage.innerHTML = `<div class="instrument swarm-view">
    <div class="sw-top"><div>${mark}<strong>Example review</strong></div>
      <div class="glass-rail sw-modes" role="group" aria-label="Agent workflow"></div>
    </div>
    <div class="sw-task">${symbol('goal')}<span>${goal}</span></div>
    <div class="sw-map" role="group" aria-label="Assignment flow">
      <svg viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="sw-light" gradientUnits="userSpaceOnUse" x1="0" x2="1000">
            <stop stop-color="#ff7cdf"/><stop offset=".5" stop-color="#e391ff"/><stop offset="1" stop-color="#9977ff"/>
          </linearGradient>
        </defs>
        <g class="sw-links"></g>
      </svg>
    </div>
    <div class="sw-tabs glass-rail" role="group" aria-label="Review details"></div>
    <div class="sw-content" tabindex="0" role="region" aria-label="Review details"></div>
  </div>`;

  const root = stage.querySelector('.swarm-view');
  const find = selector => root.querySelector(selector);
  const map = find('.sw-map');
  const panel = find('.sw-content');
  const modes = find('.sw-modes'), tabs = find('.sw-tabs');
  // Each handoff starts and ends at a role's centre. In goal loop the
  // lead issues the assignments, then receives the two reports.
  const diagrams = [
    {x:[13,48,48,87],y:[50,23,77,50],edges:[
      [0,1,'M130 120C315 120 291 55 480 55'], [0,2,'M130 120C315 120 291 185 480 185'],
      [1,3,'M480 55C723 55 615 120 870 120'], [2,3,'M480 185C723 185 615 120 870 120']
    ]},
    {x:[14,50,86],y:[55,55,55],edges:[
      [0,1,'M140 132H500'],[1,2,'M500 132H860'],[0,2,'M140 132C140 -22 860 -22 860 132']
    ]},
    {x:[32,32,83],y:[23,77,50],edges:[
      [-1,0,'M0 120C144 120 105 55 320 55'], [-1,1,'M0 120C144 120 105 185 320 185'],
      [0,2,'M320 55C594 55 519 120 830 120'],[1,2,'M320 185C594 185 519 120 830 120']
    ]}
  ];
  let mode = 2, selected = 0, page = 0;
  const nodes = Array.from({length:4}, (_, i) => {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'sw-node';
    node.addEventListener('click', () => inspect(i));
    map.append(node);
    return node;
  });
  function select(i) {
    selected = i;
    nodes.forEach((node,j) => node.setAttribute('aria-pressed',String(i===j)));
    find('.sw-links').querySelectorAll('g').forEach((link,k) => {
      const [from,to] = diagrams[mode].edges[k];
      link.classList.toggle('sw-receive',to===i);
      link.classList.toggle('sw-send',from===i);
    });
    display();
  }
  function inspect(i) {
    if (page) tabs.querySelector('button').click();
    select(i);
  }
  function display() {
    const roles = datasets[mode];
    panel.scrollTop = 0;
    const [role, , , assignment, input, output] = roles[selected];
    if (page === 0) {
      const final = selected === roles.length-1;
      panel.innerHTML = `<dl class="sw-readout">
        <div><dt>Assignment</dt><dd>${assignment}</dd></div>
        <div><dt>Input</dt><dd>${input}</dd></div>
        <div><dt>${final ? 'Final answer' : role+' output'}</dt><dd>${output}</dd></div>
      </dl>`;
    } else if (page === 1) {
      panel.innerHTML = '<div class="sw-log">' + roles.map(([name, type, title, , , text], i) =>
        `<div><button type="button" data-index="${i}" aria-label="Inspect ${name}, ${title}">${symbol(type)}${name}</button><span>${text}</span></div>`
      ).join('') + '</div>';
    } else {
      panel.innerHTML = `<table class="sw-evidence">
        <caption>Qwen3-4B validation loss on three synthetic greenhouse notes</caption>
        <thead><tr><th scope="col">Runner</th><th scope="col">Baseline</th><th scope="col">Step 6</th></tr></thead>
        <tbody>${['DREN','Unsloth + TRL','Unsloth + TRL','DREN'].map((name,i) =>
          `<tr><th scope="row">${i+1}. ${name}</th><td>3.997769</td><td>3.850691</td></tr>`).join('')}</tbody>
      </table>`;
    }
  }
  panel.addEventListener('click', event => {
    const item = event.target.closest('button[data-index]');
    if (!item) return;
    const i = Number(item.dataset.index);
    inspect(i);
    nodes[i].focus({preventScroll:true});
  });
  function setMode(i) {
    mode = i;
    selected = 0;
    const layout = diagrams[i];
    root.dataset.workflow = ['goal','sequential','concurrent'][i];
    find('.sw-links').innerHTML = layout.edges.map(([, ,path]) =>
      `<g><path d="${path}"/><path pathLength="100" d="${path}" class="sw-pulse"/></g>`).join('');
    nodes.forEach((node, k) => {
      const agent = datasets[i][k];
      node.hidden = !agent;
      if (!agent) return;
      node.style.left = layout.x[k]+'%';
      node.style.top = layout.y[k]+'%';
      node.innerHTML = `<span>${symbol(agent[1])}</span><span><b>${agent[0]}</b><small>${agent[2]}</small></span>`;
      node.setAttribute('aria-label',agent[0]+', '+agent[2]);
    });
    if (page) tabs.querySelector('button').click();
    select(0);
  }
  glassSelector(tabs,['Agents','Conversation','Evidence'], i => { page = i; display(); });
  glassSelector(modes,['Goal loop','Sequential','Concurrent'],setMode,2);
  const buttons = modes.querySelectorAll('button');
  const visit = (target, delay) => [
    [delay, point => point(target)],
    [870, () => target.click()],
    [430, (_, cursor) => cursor.classList.remove('travel')]
  ];
  tour(stage, [
    ...visit(nodes[1],3200), ...visit(nodes[2],3200),
    ...visit(tabs.querySelectorAll('button')[2],3700),
    ...visit(buttons[1],3500),...visit(nodes[1],2700),...visit(nodes[2],3200),
    ...visit(buttons[0],3500),...visit(nodes[1],2600),...visit(nodes[2],2300),...visit(nodes[3],2600),
    ...visit(buttons[2],3700)
  ]);
}
