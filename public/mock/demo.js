(() => {
  const tabs=[document.getElementById('supportTab'),document.getElementById('visionTab')];
  const panels=[document.getElementById('supportDemo'),document.getElementById('visionDemo')];
  function show(index){
    const previous=panels.findIndex(panel=>!panel.hidden);
    tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;panels[i].hidden=i!==index;});
    document.getElementById('supportLink').classList.toggle('active',index===0);
    document.getElementById('visionLink').classList.toggle('active',index===1);
    if(index===1&&previous===0&&window.CatLive?.active())void window.CatLive.stop('Voice ended while you explore photo inspection. Tap Start to talk again.');
  }
  function select(index){const url=new URL(location.href);url.hash=index===1?'vision':'support';history.pushState(null,'',url);show(index);}
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>select(index));
    tab.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?1:1-index;select(next);tabs[next].focus();});
  });
  function fromHash(){show(location.hash==='#vision'?1:0);}
  window.addEventListener('hashchange',fromHash);window.addEventListener('popstate',fromHash);
  document.getElementById('openSupport').addEventListener('click',()=>select(0));
  fromHash();
})();
