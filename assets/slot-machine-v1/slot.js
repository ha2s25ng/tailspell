(()=>{
 'use strict';
 const $=id=>document.getElementById(id),catalog=window.TAILSPELL_SLOT_CATALOG,api=window.TAILSPELL_SLOT;
 const motion=window.TAILSPELL_REELS,model=api.create(catalog),stage=$('machine-stage'),tracks=[0,1,2].map(i=>$('track-'+i)),xs=[329,563,795];
 const controls=[$('collect-item'),...document.querySelectorAll('[data-force]')];
 const namespace='http://www.w3.org/2000/svg',cells=tracks.map(track=>{
  const children=[-1,0,1].map(row=>{const use=document.createElementNS(namespace,'use');use.setAttribute('transform',`translate(0 ${row*motion.pitch})`);return use;});track.replaceChildren(...children);return children;
 });
 let animation=0,epoch=0,sound=false,audio=null,lastSymbols=['paw','bone','ball'],sequences=[],choiceTotal=0,healTimer=0,pickupTimer=0,rewardTimer=0;
 const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function tinySymbol(symbol){return `<svg viewBox="-105 -105 210 210" aria-hidden="true"><use href="#symbol-${symbol}"/></svg>`;}
 function paintReel(index,frame){
  frame.items.forEach((item,j)=>{const node=cells[index][j];if(node.dataset.symbol!==item){node.setAttribute('href','#symbol-'+item);node.dataset.symbol=item;}});
  tracks[index].setAttribute('transform',`translate(${xs[index]} ${541+frame.offset})`);
 }
 function stillReels(){lastSymbols.forEach((symbol,i)=>paintReel(i,motion.frame([symbol],1)));}
 function cancelTimers(){clearTimeout(pickupTimer);clearTimeout(rewardTimer);clearTimeout(healTimer);}
 function pickupLabel(){return '<img src="./assets/slot-machine-v1/machine.webp" alt="" width="40" height="40"><span class="pickup-label">아이템 획득 테스트<small>먹는 순간 자동으로 돌아가요</small></span>';}
 function autoChoose(result){
  if(!result.choices)return;const current=epoch,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  rewardTimer=setTimeout(()=>{if(current===epoch&&model.state.pending)showChoices();},reduced?180:result.id==='jackpot'?1500:700);
 }
 function announce(text){$('announcer').textContent=text;}
 function paint(){
  const s=model.state,busy=s.phase==='collecting'||s.phase==='spinning'||s.pending>0;
  $('slot-app').dataset.phase=s.phase;controls.forEach(b=>b.disabled=busy);$('hurt').disabled=busy;
  $('hp').textContent=`${s.hp} / ${s.maxHp}`;$('hp-fill').style.width=(s.hp/s.maxHp*100)+'%';
  $('gold').textContent=s.gold.toLocaleString('ko-KR')+' G';$('picks').textContent=s.bonusChoices+'회';$('spin-count').textContent='랜덤 '+s.randomSpins+'회';
  $('claim').hidden=!s.pending;$('claim').textContent=`보상 선택 이어하기 · ${s.pending}회 남음`;
  $('collect-item').innerHTML=s.phase==='collecting'?'행운의 아이템 획득!':s.phase==='spinning'?'자동으로 돌아가는 중…':s.pending?'강화 보상을 고르는 중':pickupLabel();
  $('picked-panel').hidden=!s.picks.length;
  $('picked-list').innerHTML=s.picks.map(p=>{const c=catalog.find(c=>c.id===p.id);return `<li data-kind="${p.kind}"><img src="${escape(c.icon)}" alt=""><b>${escape(p.name)}</b><small>Lv.${p.level}</small></li>`;}).join('');
 }
 function ensureSound(){
  if(!sound)return;
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio){sound=false;return;}
  try{audio??=new Audio();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{sound=false;}
 }
 function note(frequency,offset=0,length=.11,gain=.035){
  if(!sound||!audio)return;
  try{const oscillator=audio.createOscillator(),volume=audio.createGain(),at=audio.currentTime+offset;oscillator.type='sine';oscillator.frequency.value=frequency;volume.gain.setValueAtTime(.001,at);volume.gain.exponentialRampToValueAtTime(gain,at+.015);volume.gain.exponentialRampToValueAtTime(.001,at+length);oscillator.connect(volume);volume.connect(audio.destination);oscillator.start(at);oscillator.stop(at+length+.025);}catch{}
 }
 function clearFx(){stage.classList.remove('collected','spinning','jackpot');document.querySelector('.demo-stats').classList.remove('healing');$('particles').replaceChildren();document.querySelectorAll('.heal-pop').forEach(e=>e.remove());document.querySelectorAll('.reel').forEach(e=>e.classList.remove('stopped'));clearTimeout(healTimer);}
 function burst(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const fragment=document.createDocumentFragment();
  for(let i=0;i<34;i++){
   const paw=i%3!==0,particle=document.createElement('span');particle.className='particle';
   particle.innerHTML=paw?'<svg viewBox="0 0 80 80"><g fill="#ffe59c" stroke="#be853b" stroke-width="2.5"><ellipse cx="15" cy="24" rx="8" ry="11" transform="rotate(-20 15 24)"/><ellipse cx="33" cy="13" rx="8" ry="11"/><ellipse cx="51" cy="15" rx="8" ry="11"/><ellipse cx="66" cy="29" rx="8" ry="11" transform="rotate(24 66 29)"/><path d="M16 55Q16 42 29 37Q38 24 48 37Q65 43 64 57Q63 72 48 68Q39 64 29 69Q16 72 16 55Z"/></g></svg>':'<svg viewBox="0 0 80 80"><path d="m40 4 10 25 26 11-26 10-10 26-10-26L4 40l26-11Z" fill="#fff5ba" stroke="#d8a454" stroke-width="3"/></svg>';
   const direction=i/34*Math.PI*2,reach=110+Math.random()*190;
   particle.style.setProperty('--x0',(Math.cos(direction)*20)+'px');particle.style.setProperty('--y0','0px');particle.style.setProperty('--x1',(Math.cos(direction)*reach)+'px');particle.style.setProperty('--y1',(Math.sin(direction)*reach-30)+'px');particle.style.setProperty('--rotate',(-100+Math.random()*200)+'deg');particle.style.setProperty('--size',(18+Math.random()*22)+'px');particle.style.setProperty('--duration',(1000+Math.random()*650)+'ms');particle.style.setProperty('--delay',(i%4*65)+'ms');fragment.append(particle);
  }
  $('particles').replaceChildren(fragment);
 }
 function complete(spin){
  stage.classList.remove('spinning');lastSymbols=[...spin.outcome.symbols];const result=model.finish(spin);if(!result)return;
  if(result.id==='jackpot'){
   stage.classList.add('jackpot');burst();[523.25,659.25,783.99,1046.5].forEach((f,i)=>note(f,i*.12,.26,.045));
   $('result-title').textContent='777! 행운이 활짝!';$('result-copy').textContent='강화를 세 번 고를 수 있어요. 하나를 고르면 다음 카드가 이어져요.';$('machine-caption').textContent='금빛 발자국과 함께 찾아온 특별한 선물';choiceTotal=3;
  }else if(result.id==='skill'){
   note(659,0,.18);note(880,.12,.22);$('result-title').textContent='발바닥이 모였어요!';$('result-copy').textContent='이번 모험을 더 든든하게. 강화 하나를 골라 보세요.';$('machine-caption').textContent='강화 선택 1회 획득';choiceTotal=1;
  }else if(result.id==='heal'){
   $('result-title').textContent=result.fallback?'체력이 가득해요!':'따뜻한 간식 한 입';$('result-copy').textContent=result.fallback?'회복 대신 모의 골드 100 G를 받았어요.':`최대 체력의 25%를 회복해요. 이번에는 체력을 ${result.healed} 회복했어요.`;$('machine-caption').textContent=result.fallback?'회복 보상을 골드로 교환했어요.':'체력이 회복됐어요!';
   document.querySelector('.demo-stats').classList.add('healing');if(result.healed){const pop=document.createElement('div');pop.className='heal-pop';pop.textContent='♥ +'+result.healed;stage.append(pop);healTimer=setTimeout(()=>pop.remove(),1500);}note(523,0,.22);note(784,.17,.28);
  }else{
   $('result-title').textContent='반짝이는 골드 꾸러미';$('result-copy').textContent='모의 골드 100 G를 받았어요. 실제 게임의 골드는 바뀌지 않아요.';$('machine-caption').textContent='모의 골드 +100 G';note(880,0,.16);note(1047,.10,.24);
  }
  paint();announce($('result-title').textContent+' '+$('result-copy').textContent);autoChoose(result);
 }
 function collectItem(force){
  const ticket=model.collect(force);if(!ticket)return;
  epoch++;const current=epoch;cancelAnimationFrame(animation);cancelTimers();clearFx();ensureSound();stage.classList.add('collected');
  $('result-title').textContent='행운의 아이템 획득!';$('result-copy').textContent=force?'선택한 보상의 획득 연출을 미리 봐요. 랜덤 확률에는 포함하지 않아요.':'아이템을 먹었어요. 잠시 후 자동으로 릴이 돌아가요.';$('machine-caption').textContent='아이템 획득 · 자동 회전 준비';paint();announce('아이템을 획득했어요. 슬롯머신이 자동으로 작동합니다.');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  pickupTimer=setTimeout(()=>{if(current===epoch&&model.activate(ticket))spin(ticket,current);},reduced?80:440);
 }
 function spin(ticket,current){
  stage.classList.remove('collected');stage.classList.add('spinning');
  $('result-title').textContent='선물이 자동으로 펼쳐져요';$('machine-caption').textContent='또르르… 릴이 차례로 멈춰요.';paint();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,durations=reduced?[280,340,400]:[1680,2140,2600],stopped=[false,false,false];
  sequences=tracks.map((_,index)=>motion.sequence(lastSymbols[index],ticket.outcome.symbols[index],index));
  let start;
  function frame(now){
   if(current!==epoch)return;start??=now;const elapsed=now-start;
   tracks.forEach((track,i)=>{
    const progress=Math.min(1,elapsed/durations[i]);
    paintReel(i,motion.frame(sequences[i],progress));
    if(progress===1&&!stopped[i]){stopped[i]=true;track.parentElement.classList.add('stopped');note(450+i*90,0,.07,.022);}
   });
   if(stopped.every(Boolean)){complete(ticket);return;}animation=requestAnimationFrame(frame);
  }
  animation=requestAnimationFrame(frame);
 }
 function showChoices(){
  clearTimeout(rewardTimer);
  const offers=model.getOffers(),s=model.state;if(!offers.length){paint();$('result-copy').textContent='고를 수 있는 강화가 없어 모의 골드로 바꿨어요.';if($('skill-dialog').open)$('skill-dialog').close();return;}
  $('choice-count').textContent=`${choiceTotal-s.pending+1} / ${choiceTotal}번째 선택 · ${s.pending}회 남음`;
  $('skill-options').innerHTML=offers.map((c,i)=>`<button class="skill-choice" data-kind="${c.kind}" data-skill="${escape(c.id)}"><img src="${escape(c.icon)}" alt=""><span class="badge">${c.kind==='attack'?'공격 마법':'패시브'} · ${c.level?'강화':'신규'}</span><strong>${escape(c.name)}</strong><p>${escape(c.description)}</p><small>${c.level?'Lv.'+c.level+' → ':''}Lv.${c.next}</small><span class="select">선택하기 <b>${i+1}</b></span></button>`).join('');
  if(!$('skill-dialog').open)$('skill-dialog').showModal();
  $('skill-options').querySelector('button')?.focus();
 }
 $('skill-options').addEventListener('click',event=>{
  const button=event.target.closest('[data-skill]');if(!button||!model.choose(button.dataset.skill))return;
  note(660,0,.08,.022);paint();
  if(model.state.pending)showChoices();else{$('skill-dialog').close();$('result-copy').textContent='선택한 강화는 아래에서 확인할 수 있어요. 다음 아이템을 획득해 보세요.';announce('모든 강화를 선택했어요.');$('collect-item').focus();}
 });
 $('skill-dialog').addEventListener('keydown',event=>{if(['1','2','3'].includes(event.key)){event.preventDefault();$('skill-options').querySelectorAll('button')[Number(event.key)-1]?.click();}});
 $('collect-item').onclick=()=>collectItem();
 document.querySelectorAll('[data-force]').forEach(button=>button.onclick=()=>collectItem(button.dataset.force));
 $('claim').onclick=showChoices;$('close-dialog').onclick=()=>$('skill-dialog').close();
 $('hurt').onclick=()=>{model.hurt();paint();announce('테스트 체력을 낮췄어요.');};
 $('reset').onclick=()=>{epoch++;cancelAnimationFrame(animation);cancelTimers();model.reset();clearFx();if($('skill-dialog').open)$('skill-dialog').close();lastSymbols=['paw','bone','ball'];stillReels();$('result-title').textContent='오늘의 행운은?';$('result-copy').textContent='바닥의 행운 아이템을 먹으면 릴이 자동으로 돌아가요. 꽝은 없어요.';$('machine-caption').textContent='아이템을 획득하면 자동으로 돌아가요.';paint();announce('테스트를 초기화했어요.');};
 $('sound').onclick=()=>{sound=!sound;ensureSound();$('sound').textContent=sound?'효과음 켜짐':'효과음 꺼짐';$('sound').setAttribute('aria-pressed',String(sound));if(sound)note(660,0,.1,.025);};
 const summaries={jackpot:'강화 선택 3회',skill:'강화 선택 1회',heal:'최대 체력 25% 회복',gold:'모의 골드 100 G'},icons={jackpot:'seven',skill:'paw',heal:'bone',gold:'coin'};
 $('rates').innerHTML=api.outcomes.map(o=>`<li><span class="rate-icon">${tinySymbol(icons[o.id])}</span><span><strong>${o.name}</strong><small>${summaries[o.id]}</small></span><b>${o.weight}%</b></li>`).join('');
 stillReels();paint();
 window.addEventListener('pagehide',()=>{epoch++;cancelAnimationFrame(animation);cancelTimers();if(audio)audio.close().catch(()=>{});});
})();
