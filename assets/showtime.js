// The same links open the setup guide when dialogs or scripts are unavailable.
(() => {
  const panel = document.getElementById('download-info');
  if (!panel?.showModal) return;
  for (const link of document.querySelectorAll('[data-download]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      panel.showModal();
    });
  }
  panel.querySelector('button').addEventListener('click', () => panel.close());
  panel.addEventListener('click', event => {
    if (event.target !== panel) return;
    const b = panel.getBoundingClientRect();
    if (event.clientX < b.left || event.clientX > b.right ||
        event.clientY < b.top || event.clientY > b.bottom) panel.close();
  });
  function openDownloads() {
    if (location.hash === '#downloads' && !panel.open) panel.showModal();
  }
  openDownloads();
  window.addEventListener('hashchange', openDownloads);
  panel.addEventListener('close', () => {
    if (location.hash === '#downloads') history.replaceState(null, '', location.pathname + location.search);
  });
})();

// A recording can be inspected at a stable frame, without running a model here.
(() => {
  const transcript = document.querySelector('#replay');
  const articles = [...transcript.querySelectorAll('article')];
  const scroller = transcript.querySelector('.recorded-copy');
  const showMessage = glassSelector(transcript.querySelector('.replay-tabs'), ["Task", "Agent 2", "Agent 3", "Agent 4", "Lead"],i=>{
    articles.forEach((item,j)=>item.hidden = i!==j);
    scroller.scrollTop=0;
  });
  document.querySelector('.read-run').addEventListener('click',()=>{
    transcript.showModal();
    transcript.scrollTop=0;
    showMessage(0);
    updateCards();
  });
  transcript.querySelector('header button').addEventListener('click',()=>transcript.close());
  transcript.addEventListener('close',updateCards);
  transcript.addEventListener('click',e=>{
    if(e.target!==transcript)return;
    const b=transcript.getBoundingClientRect();
    if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) transcript.close();
  });

  for (const card of cards.filter(c=>c.video.dataset.recording)) {
    const video=card.video;
    let step=0;
    const stops=[0,4.15,11.1,17.4];
    const rail=card.shot.querySelector('.web-steps');
    if(!rail)continue;
    let resume=null;
    function change(i){
      step=i;
      if(resume)video.removeEventListener('loadedmetadata',resume);
      if(!i){
        if(!card.exploring)return;
        card.exploring=false;
        card.returnToFilm=null;
        card.preference='play';
        card.blocked=false;
        video.currentTime=0;
        updateCard(card);
        return;
      }
      card.exploring=true;
      pauseCard(card);
      card.returnToFilm=()=>selectStep(0);
      resume=()=>{video.currentTime=stops[i]};
      if(video.readyState>=1)resume();
      else {
        video.addEventListener('loadedmetadata',resume,{once:true});
        video.preload='auto';
        if(video.networkState===video.NETWORK_IDLE)video.load();
      }
    }
    const selectStep=glassSelector(rail,['Watch','Site','Schedule','Answer'],change);
    // Clicking Watch on the already-selected tab resumes a paused video.
    rail.addEventListener('click', () => {
      if (step || !video.paused || card.failed) return;
      card.preference='play';
      card.blocked=false;
      updateCard(card);
    });
    card.shot.addEventListener('keydown',event=>{
      if(event.key==='Escape' && step) { selectStep(0); video.focus({preventScroll:true}); }
    });
  }
})();
