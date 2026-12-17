(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TAILSPELL_ACHIEVEMENT_VIEW=api;})(globalThis,()=>{
 'use strict';
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const number=n=>n.toLocaleString('ko-KR');
 const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 const ticket='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4Z" fill="#ead6f2" stroke="#9273a2" stroke-width="1.5"/><path d="M8 7v10" stroke="#9273a2" stroke-dasharray="2 2"/><path d="m15 8 1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4Z" fill="#e1b760"/></svg>';
 function reward(gold,tickets,boxes=0){return (gold?`<span class="achievement-reward"><img src="./assets/woodland-ui-v5614/coin.webp" alt="">${number(gold)} 골드</span>`:'')+(tickets?`<span class="achievement-reward">${ticket}교환권 ${tickets}장</span>`:'')+(boxes?`<span class="achievement-reward"><img src="./assets/equipment-v51821/chest.webp" alt="">장비 상자 ${boxes}개</span>`:'');}
 function render(rows,groups,filter='all'){
  const ready=rows.filter(a=>a.status==='ready').length,complete=rows.filter(a=>a.complete||a.claimed).length,claimed=rows.filter(a=>a.claimed).length;
  const filters=[{id:'all',name:'전체',count:rows.length},{id:'ready',name:'받을 보상',count:ready},...groups.map(g=>({...g,count:rows.filter(a=>a.group===g.id).length}))];
  const nav=filters.map(g=>`<button type="button" data-achievement-filter="${g.id}" aria-pressed="${g.id===filter}">${g.name}<span>${g.count}</span></button>`).join('');
  const selected=rows.filter(a=>filter==='all'||filter==='ready'&&a.status==='ready'||a.group===filter);
  const priority={ready:0,active:1,claimed:2};selected.sort((a,b)=>priority[a.status]-priority[b.status]);
  const cards=selected.map(a=>{
   const group=groups.find(g=>g.id===a.group),progress=['survival','time'].includes(a.metric)?time(a.current)+' / '+time(a.target):number(a.current)+' / '+number(a.target);
   return `<article class="achievement-card" data-state="${a.status}"><div class="achievement-card-top"><span class="achievement-emblem"><img src="${escape(group.icon)}" alt="" loading="lazy"></span><div><small>${group.name}<span>${a.adjustment?'추가 보상':a.claimed?'보상 받음':a.complete?'달성!':''}</span></small><h3>${escape(a.name)}</h3></div></div><p>${escape(a.description)}</p><div class="achievement-progress"><progress max="${a.target}" value="${a.current}" aria-label="${escape(a.name)} 진행도"></progress><span>${progress}</span></div><footer>${reward(a.gold,a.tickets,a.boxes)}<button type="button" data-achievement-claim="${a.id}"${a.status!=='ready'?' disabled':''} aria-label="${escape(a.name)} · ${a.adjustment?'차액 받기':a.claimed?'보상 받음':a.complete?'보상 받기':'진행 중'}">${a.adjustment?'차액 받기':a.claimed?'받음 ✓':a.complete?'보상 받기':'진행 중'}</button></footer></article>`;
  }).join('');
  return {nav,cards:cards||'<div class="achievement-empty"><img src="./assets/achievements-v51818/medal.svg" alt=""><h3>모두 챙겼어요</h3><p>다음 목표에 도전해 보세요.</p></div>',ready,complete,claimed};
 }
 return Object.freeze({render,reward});
});
