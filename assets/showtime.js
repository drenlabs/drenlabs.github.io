// A recording can be inspected at a stable frame, without running a model here.
(() => {
  const availability = document.querySelector('#download-info');
  availability.querySelector('a[href="#demos"]').addEventListener('click', () => availability.hidePopover?.());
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
    const stops=video.dataset.recording==='chat-web'?[0,4,7,18.25]:[0,4.15,11.1,17.4];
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
    card.shot.addEventListener('keydown',event=>{
      if(event.key==='Escape' && step) { selectStep(0); video.focus({preventScroll:true}); }
    });
  }
})();
