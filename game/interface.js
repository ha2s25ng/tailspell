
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

for(const range of document.querySelectorAll('#settings input[type=range]')){
 const number=document.createElement('output');
 number.htmlFor.add(range.id);
 const update=()=>{number.value=range.value+'%';};
 range.after(number);
 range.addEventListener('input',update);
 document.getElementById('settings-btn').addEventListener('click',update);
 update();
}

// Require a sustained press and release before the existing import handler runs.
{
 const apply=document.getElementById('save-apply');
 let start=null;
 const cancel=()=>{start=null;apply.classList.remove('holding');};
 function beginHold(){
  if(start!==null)return;
  start=performance.now();
  apply.classList.add('holding');
 }
 let approved=false;
 function release(){
  const ready=start!==null&&performance.now()-start>=900;
  cancel();
  if(!ready||apply.hidden||!apply.getClientRects().length)return;
  approved=true;
  try{apply.click();}finally{approved=false;}
 }
 apply.addEventListener('click',event=>{
  if(!approved){event.preventDefault();event.stopImmediatePropagation();}
 },true);
 apply.addEventListener('pointerdown',event=>{
  if(event.isPrimary&&event.button===0)beginHold();
 });
 apply.addEventListener('pointerup',event=>{
  if(event.isPrimary&&event.button===0)release();
 });
 apply.addEventListener('keydown',event=>{
  if(['Enter',' '].includes(event.key)){event.preventDefault();if(!event.repeat)beginHold();}
 });
 apply.addEventListener('keyup',event=>{
  if(['Enter',' '].includes(event.key)){event.preventDefault();release();}
 });
 for(const type of ['blur','pointerleave','pointercancel'])apply.addEventListener(type,cancel);
 window.addEventListener('blur',cancel);
}
