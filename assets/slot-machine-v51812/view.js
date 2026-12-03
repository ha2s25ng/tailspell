(function(root){
 'use strict';
 function create({document:doc,motion,reduced,onSettled,onContinue,sound=()=>{}}){
  const $=id=>doc.getElementById('loot-slot-'+id),panel=doc.getElementById('slot-reward');
  const tracks=[0,1,2].map(i=>$('track-'+i)),cells=tracks.map((_,i)=>[0,1,2].map(j=>$('cell-'+i+'-'+j)));
  let frameId=0,timer=0,epoch=0;
  function cancel(){epoch++;root.cancelAnimationFrame(frameId);root.clearTimeout(timer);panel.classList.remove('slot-jackpot');}
  function paint(i,frame){
   frame.items.forEach((symbol,j)=>cells[i][j].setAttribute('href','#loot-slot-symbol-'+symbol));
   tracks[i].setAttribute('transform',`translate(${[329,563,795][i]} ${541+frame.offset})`);
  }
  function start(token,outcome){
   cancel();const serial=epoch,still=reduced();const durations=still?[160,230,300]:[1450,1900,2350];
   const sequences=[0,1,2].map((i)=>motion.sequence(['paw','bone','ball'][i],outcome.symbols[i],i));
   $('title').textContent='행운의 슬롯머신';$('copy').textContent='또르르… 선물이 자동으로 펼쳐져요.';$('continue').hidden=true;
   let startTime;const stopped=[false,false,false];
   function frame(now){
    if(serial!==epoch)return;startTime??=now;
    for(let i=0;i<3;i++){const progress=Math.min(1,(now-startTime)/durations[i]);paint(i,motion.frame(sequences[i],progress));if(progress===1&&!stopped[i]){stopped[i]=true;sound('pickup');}}
    if(stopped.every(Boolean)){onSettled(token);return;}
    frameId=root.requestAnimationFrame(frame);
   }
   for(let i=0;i<3;i++)paint(i,motion.frame(sequences[i],0));
   frameId=root.requestAnimationFrame(frame);
  }
  function reveal(token,result){
   const serial=epoch,jackpot=result.id==='jackpot';panel.classList.toggle('slot-jackpot',jackpot);
   $('title').textContent=jackpot?'777! 행운이 활짝!':result.id==='skill'?'발바닥의 선물':result.id==='heal'&&!result.fallback?'따뜻한 간식 한 입':'반짝이는 골드 선물';
   $('copy').textContent=result.choices?`강화를 ${result.choices}번 고를 수 있어요.`:result.healed?`체력 +${Math.round(result.healed)} 회복!`:`이번 모험 골드 +${result.gold} G`;
   $('continue').textContent=result.choices?'강화 고르기':'모험 계속하기';$('continue').hidden=false;
   $('continue').onclick=()=>{if(serial===epoch){root.clearTimeout(timer);onContinue(token);}};
   sound(jackpot?'level':'reward');
   timer=root.setTimeout(()=>{if(serial===epoch)onContinue(token);},reduced()?200:jackpot?1500:1000);
  }
  return Object.freeze({start,reveal,cancel});
 }
 root.TAILSPELL_SLOT_VIEW=Object.freeze({create});
})(globalThis);
