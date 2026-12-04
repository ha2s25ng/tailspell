(function(root){
 'use strict';
 function create({document:doc,motion,reduced,onSpin,onSettled,onContinue,sound=()=>{}}){
  const $=id=>doc.getElementById('loot-slot-'+id),panel=doc.getElementById('slot-reward');
  const tracks=[0,1,2].map(i=>$('track-'+i)),cells=tracks.map((_,i)=>[0,1,2].map(j=>$('cell-'+i+'-'+j)));
  let frameId=0,epoch=0;
  function cancel(){epoch++;root.cancelAnimationFrame(frameId);panel.classList.remove('slot-jackpot','slot-gold','slot-heal');$('spin').onclick=null;$('continue').onclick=null;}
  function paint(i,frame){frame.items.forEach((symbol,j)=>cells[i][j].setAttribute('href','#loot-slot-symbol-'+symbol));tracks[i].setAttribute('transform',`translate(${[329,563,795][i]} ${541+frame.offset})`);}
  function prepare(token){
   cancel();const serial=epoch;panel.dataset.phase='waiting';$('title').textContent='행운의 슬롯머신';$('copy').textContent='SPIN을 눌러 결과를 확인하세요.';
   $('continue').hidden=true;$('spin').hidden=false;$('spin').disabled=false;
   for(let i=0;i<3;i++)paint(i,motion.frame([['paw','bone','coin'][i]],1));
   $('spin').onclick=()=>{if(serial!==epoch||$('spin').disabled)return;$('spin').disabled=true;onSpin(token);};$('title').focus({preventScroll:true});
  }
  function spin(token,outcome){
   const serial=epoch,still=reduced(),durations=still?[160,230,300]:[1450,1900,2350];
   const sequences=[0,1,2].map(i=>motion.sequence(['paw','bone','coin'][i],outcome.symbols[i],i));
   panel.dataset.phase='spinning';$('spin').hidden=true;$('continue').hidden=true;$('copy').textContent='결과를 확인하는 중…';$('title').focus({preventScroll:true});
   let startTime;const stopped=[false,false,false];
   function frame(now){
    if(serial!==epoch)return;startTime??=now;
    for(let i=0;i<3;i++){const p=Math.min(1,(now-startTime)/durations[i]);paint(i,motion.frame(sequences[i],p));if(p===1&&!stopped[i]){stopped[i]=true;sound('pickup');}}
    if(stopped.every(Boolean)){onSettled(token);return;}frameId=root.requestAnimationFrame(frame);
   }
   frameId=root.requestAnimationFrame(frame);
  }
  function reveal(token,result){
   const serial=epoch,jackpot=['jackpot','heal','gold'].includes(result.id),gold=result.id==='gold'||result.fallback;
   panel.dataset.phase='result';panel.classList.toggle('slot-jackpot',jackpot);panel.classList.toggle('slot-gold',gold);panel.classList.toggle('slot-heal',result.id==='heal'&&!result.fallback);
   for(const n of doc.querySelectorAll?.('.slot-fireworks use')||[])n.setAttribute('href','#loot-slot-symbol-'+(gold?'coin':result.id==='heal'?'bone':'paw'));
   $('title').textContent=result.id==='jackpot'?'777 잭팟':result.id==='gold'?'금화 잭팟':result.id==='heal'&&!result.fallback?'뼈다귀 잭팟':result.choices?'강화 선택':result.healed?'체력 회복':result.fallback?'체력 가득 · 골드 보상':'골드 획득';
   $('copy').textContent=result.choices?`강화 선택 ${result.choices}회`:result.healed?(result.id==='heal'?'체력을 전부 회복합니다.':`최대 체력의 25% 회복 · +${Math.round(result.healed)}`):`이번 모험 골드 +${result.gold} G`;
   $('stars').textContent=gold?'+'+result.gold+' G':result.id==='heal'?'체력 100% 회복':'✦ 777 ✦';
   $('spin').hidden=true;$('continue').textContent='확인';$('continue').hidden=false;$('continue').disabled=false;
   $('continue').onclick=()=>{if(serial!==epoch||$('continue').disabled)return;$('continue').disabled=true;onContinue(token);};
   $('title').focus({preventScroll:true});sound(jackpot?'level':'reward');
  }
  return Object.freeze({prepare,spin,reveal,cancel});
 }
 root.TAILSPELL_SLOT_VIEW=Object.freeze({create});
})(globalThis);
