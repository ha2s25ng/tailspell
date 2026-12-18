
'use strict';
function toggleRank(row){
 const opened=row.getAttribute('aria-expanded')==='true';
 row.setAttribute('aria-expanded',String(!opened));
 if(opened){row.querySelector('.rank-info')?.remove();return;}
 const detail=document.createElement('small');
 detail.className='rank-info';
 detail.textContent=[...new Set(Array.from(row.querySelectorAll('[title]'),el=>el.title))].join(' · ')||'등록된 장비 정보가 없어요.';
 row.append(detail);
}
for(const event of ['click','keydown']){
 document.addEventListener(event,e=>{
  const row=e.target.closest('.nemo-rank-row[role="button"]');
  if(!row||event==='keydown'&&!['Enter',' '].includes(e.key))return;
  e.preventDefault();
  toggleRank(row);
 });
}
