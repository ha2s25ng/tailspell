(function(root){
 'use strict';
 function create({document:doc,motion,reduced,onSpin,onSettled,onContinue,sound=()=>{}}){
  const $=id=>doc.getElementById('loot-slot-'+id),panel=doc.getElementById('slot-reward');
  const tracks=[0,1,2].map(i=>$('track-'+i)),cells=tracks.map((_,i)=>[0,1,2].map(j=>$('cell-'+i+'-'+j)));
  let frameId=0,epoch=0;
  function cancel(){epoch++;root.cancelAnimationFrame(frameId);panel.classList.remove('slot-jackpot');$('spin').onclick=null;$('continue').onclick=null;}
  function paint(i,frame){frame.items.forEach((symbol,j)=>cells[i][j].setAttribute('href','#loot-slot-symbol-'+symbol));tracks[i].setAttribute('transform',`translate(${[329,563,795][i]} ${541+frame.offset})`);}
  function prepare(token){
   cancel();const serial=epoch;panel.dataset.phase='waiting';$('title').textContent='행운의 슬롯머신';$('copy').textContent='오늘의 행운을 돌려 보세요.';
   $('continue').hidden=true;$('spin').hidden=false;$('spin').disabled=false;
   for(let i=0;i<3;i++)paint(i,motion.frame([['paw','bone','ball'][i]],1));
   $('spin').onclick=()=>{if(serial!==epoch||$('spin').disabled)return;$('spin').disabled=true;onSpin(token);};
   $('title').focus({preventScroll:true});
  }
  function spin(token,outcome){
   const serial=epoch,still=reduced(),durations=still?[160,230,300]:[1450,1900,2350];
   const sequences=[0,1,2].map(i=>motion.sequence(['paw','bone','ball'][i],outcome.symbols[i],i));
   panel.dataset.phase='spinning';$('spin').hidden=true;$('continue').hidden=true;$('copy').textContent='또르르… 행운이 돌아가고 있어요.';$('title').focus({preventScroll:true});
   let startTime;const stopped=[false,false,false];
   function frame(now){
    if(serial!==epoch)return;startTime??=now;
    for(let i=0;i<3;i++){const p=Math.min(1,(now-startTime)/durations[i]);paint(i,motion.frame(sequences[i],p));if(p===1&&!stopped[i]){stopped[i]=true;sound('pickup');}}
    if(stopped.every(Boolean)){onSettled(token);return;}frameId=root.requestAnimationFrame(frame);
   }
   frameId=root.requestAnimationFrame(frame);
  }
  function reveal(token,result){
   const serial=epoch,jackpot=result.id==='jackpot';panel.dataset.phase='result';panel.classList.toggle('slot-jackpot',jackpot);
   $('title').textContent=jackpot?'777! 행운이 활짝!':result.id==='skill'?'발바닥의 선물':result.healed?'따뜻한 간식 한 입':'반짝이는 골드 선물';
   $('copy').textContent=result.choices?`강화를 ${result.choices}번 고를 수 있어요.`:result.healed?`체력 +${Math.round(result.healed)} 회복`:`이번 모험 골드 +${result.gold} G`;
   $('spin').hidden=true;$('continue').textContent='확인';$('continue').hidden=false;$('continue').disabled=false;
   $('continue').onclick=()=>{if(serial!==epoch||$('continue').disabled)return;$('continue').disabled=true;onContinue(token);};
   // Focus the heading so keys held during combat cannot activate confirmation.
   $('title').focus({preventScroll:true});sound(jackpot?'level':'reward');
  }
  return Object.freeze({prepare,spin,reveal,cancel});
 }
 root.TAILSPELL_SLOT_VIEW=Object.freeze({create});
})(globalThis);
