(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TAILSPELL_EQUIPMENT_VIEW=api;})(globalThis,()=>{
 'use strict';
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function icon(e,extra=''){return `<span class="gear-icon ${extra}" data-grade="${e.grade}"><img src="${e.art}" alt="" loading="lazy"><b>${e.grade}</b></span>`;}
 function stat(key,value,E){return `<li><span>${E.labels[key]}</span><strong>+${key==='hp'?value:key==='immunity'?Number(value.toFixed(2))+'초':Number((value*100).toFixed(1))+(['crit','critDamage'].includes(key)?'%p':'%')}</strong></li>`;}
 function stats(values,E){return `<ul class="gear-stats">${Object.entries(values).filter(([k,v])=>E.labels[k]&&v>0).map(([k,v])=>stat(k,v,E)).join('')||'<li class="gear-muted">장비를 장착하면 능력치가 표시돼요.</li>'}</ul>`;}
 function render(E,save,state,hero){
  const data=E.normalize(save.equipment),all=E.owned(save),total=E.totals(save);
  if(state.tab==='loadout')return `<div class="gear-overview"><section class="gear-character"><div class="gear-hero"><img src="${esc(hero.art)}" alt="${esc(hero.name)}"><strong>${esc(hero.name)}</strong></div><div class="gear-slots">${E.slots.map(slot=>{const e=E.item(data.equipped[slot.id]);return `<button type="button" data-gear-slot="${slot.id}" class="gear-equipped-slot">${e?icon(e):`<span class="gear-empty-slot"><img src="./assets/equipment-v51821/art/${slot.icon}.png" alt=""><b>+</b></span>`}<span><small>${slot.name}</small><strong>${e?e.name:'장비 선택'}</strong>${e?'<em>'+e.grade+'등급</em>':''}</span></button>`;}).join('')}</div></section><section class="gear-bonus"><h3>장비 추가 능력치</h3>${stats(total,E)}<div class="gear-effect-list">${Object.values(data.equipped).map(key=>E.item(key)).filter(e=>e.grade==='S').map(e=>`<article><strong>S · ${e.name}</strong><p>${e.description}</p></article>`).join('')}</div><button type="button" class="btn primary" data-gear-tab="inventory">인벤토리 열기</button><p class="gear-hint">장착한 장비는 다음 모험부터 적용돼요.</p></section></div>`;
  const list=all.filter(e=>(state.slot==='all'||e.slot===state.slot)&&(state.grade==='all'||e.grade===state.grade));
  let selected=list.find(e=>e.key===state.selected)||list[0];
  const nav=`<div class="gear-filters"><div>${[{id:'all',name:'전체'},...E.slots].map(s=>`<button type="button" data-gear-slot-filter="${s.id}" aria-pressed="${state.slot===s.id}">${s.name}</button>`).join('')}</div><div>${['all',...E.grades].map(g=>`<button type="button" data-gear-grade="${g}" data-grade="${g}" aria-pressed="${state.grade===g}">${g==='all'?'모든 등급':g}</button>`).join('')}</div></div>`;
  const grid=`<div class="gear-inventory" aria-label="보유 장비">${list.map(e=>`<button type="button" class="gear-item" data-grade="${e.grade}" data-gear-select="${e.key}" aria-pressed="${selected?.key===e.key}" aria-label="${e.grade}등급 ${e.name} · ${e.count}개${e.equipped?' · 장착 중':''}">${icon(e)}<strong>${e.name}</strong><span>보유 ${e.count}개${state.tab==='merge'&&e.grade!=='S'?' · '+Math.min(e.count,3)+'/3':''}</span>${e.equipped?'<small class="gear-equipped-mark">장착 중</small>':e.count>=3&&e.grade!=='S'?'<small class="gear-merge-mark">합성 가능</small>':''}</button>`).join('')||(all.length?'<div class="gear-empty"><h3>이 조건에 맞는 장비가 없어요</h3><p>다른 부위나 등급을 선택해 주세요.</p></div>':'<div class="gear-empty"><img src="./assets/equipment-v51821/art/tag.png" alt=""><h3>아직 장비가 없어요</h3><p>행운의 뽑기에서 장비를 만나 보세요.</p><button type="button" class="btn primary" data-gear-draw>캡슐 뽑기로</button></div>')}</div>`;
  let detail='';if(selected){
   const next=selected.grade==='S'?null:E.item(selected.id+':'+E.grades[selected.rank+1]),merging=state.tab==='merge',can=next&&selected.count>=3;
   const special=(entry,title='S 고유 효과')=>'<div class="gear-special"><strong>'+title+'</strong><p>'+entry.description+'</p></div>';
   const heading='<div class="gear-detail-title">'+(merging?'':icon(selected,'gear-large'))+'<small>'+E.slots.find(s=>s.id===selected.slot).name+' · '+selected.grade+'등급</small><h3>'+selected.name+'</h3><p>보유 '+selected.count+'개'+(selected.equipped?' · 장착 중':'')+'</p></div>';
   let body=heading,actions='';
   if(merging&&next){
    body+='<div class="gear-merge-preview"><span>'+icon(selected)+'<b>× 3</b></span><i aria-hidden="true">→</i><span>'+icon(next)+'<b>× 1</b></span></div><h4>'+next.grade+'등급 합성 후</h4>'+stats(E.numbers(next),E)+(next.grade==='S'?special(next,'S 고유 효과 해금'):'');
    actions='<button type="button" class="btn primary gear-action" data-gear-merge="'+selected.key+'"'+(can?'':' disabled')+'>'+(can?next.grade+'등급으로 합성':'같은 장비 '+(3-selected.count)+'개 더 필요')+'</button><p class="gear-hint">같은 장비·같은 등급 3개 → 다음 등급 1개<br>장착 중인 장비는 새 등급으로 이어져요.</p>';
   }else{
    body+=stats(E.numbers(selected),E)+(selected.grade==='S'?special(selected):'');
    actions=merging?'<p class="gear-final">S는 최종 등급이에요.</p>':'<button type="button" class="btn primary gear-action" data-gear-equip="'+selected.key+'">'+(selected.equipped?'장착 해제':'이 장비 장착하기')+'</button><button type="button" class="btn gear-action" data-gear-tab="merge">합성 강화 보기</button>';
   }
   detail='<aside class="gear-detail" id="gear-detail" data-grade="'+selected.grade+'"><div class="gear-detail-scroll">'+body+'</div><footer class="gear-detail-actions">'+actions+'</footer></aside>';
  }
  return nav+`<div class="gear-bag-layout">${grid}${detail}</div>`;
 }
 return Object.freeze({icon,render,stats});
});
