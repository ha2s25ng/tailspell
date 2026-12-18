
/* Same game URL every patch. Never interrupt a live run. */
(() => {
  'use strict';
  const CURRENT='5.18.46';
  let lastVersion=''; let busy=false;
  const banner=document.createElement('aside');
  banner.id='nemo-live-patch';
  banner.dataset.ui=document.getElementById('app')?.dataset.ui||'paper';
  banner.hidden=true;
  banner.innerHTML='<span role="status">새 패치 준비됨</span><button type="button">업데이트 적용</button>';
  document.body.append(banner);
  const app=document.getElementById('app');
  const updateButton=banner.querySelector('button'),updateStatus=banner.querySelector('span');
  function updateTo(v,retry=false){
    const u=new URL(location.href);
    if(u.searchParams.get('patch')===v){
      if(!retry)return false;
      u.searchParams.set('patch-retry',Date.now());
    }else{
      u.searchParams.set('patch',v);
      u.searchParams.delete('patch-retry');
    }
    location.replace(u.toString());
    return true;
  }
  function showAvailableUpdate(){
    const available=Boolean(window.__NEMO_CAN_APPLY_UPDATE__?.());
    banner.dataset.activeRun=String(!available);
    updateButton.hidden=!available;
    updateButton.disabled=!available;
    updateStatus.textContent=available?'새 패치 준비됨':'모험을 마치면 업데이트할 수 있어요.';
    banner.hidden=!available&&!['playing','intro'].includes(app.dataset.screen);
  }
  updateButton.addEventListener('click',()=>{
    if(lastVersion&&window.__NEMO_CAN_APPLY_UPDATE__?.())updateTo(lastVersion,true);
  });
  async function check(){
    if(busy) return;busy=true;
    try{
      const result=await fetch('./version.json?check='+Date.now(),{cache:'no-store'});
      if(!result.ok)throw new Error('version HTTP '+result.status);
      const info=await result.json();
      if(typeof info.version==='string'&&info.version!==CURRENT){
        lastVersion=info.version;
        // Try the versioned URL once. A stale cache must not cause a reload loop.
        if(window.__NEMO_SAFE_UPDATE__?.()&&updateTo(lastVersion))return;
        showAvailableUpdate();
      }else if(info.version===CURRENT){
        lastVersion='';
        banner.hidden=true;
      }
    }catch(_){/* Game remains playable during intermittent connectivity. */}
    finally{busy=false;}
  }
  new MutationObserver(()=>{
    if(!lastVersion)return;
    if(window.__NEMO_SAFE_UPDATE__?.()&&updateTo(lastVersion))return;
    showAvailableUpdate();
  }).observe(app,{attributes:true,attributeFilter:['data-screen']});
  // Only live web versions will fetch; file:// offline runs do not.
  if(location.protocol==='https:'||location.protocol==='http:'){
    setTimeout(check,3000);
    setInterval(check,60000);
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check();});
  }
})();
