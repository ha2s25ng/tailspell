(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TAILSPELL_REELS=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const pitch=280,symbols=['paw','bone','ball','coin','seven'];
 function sequence(initial,target,column){const list=[initial],count=15+column*2;for(let i=1;i<count;i++)list.push(symbols[(i+column)%symbols.length]);list.push(target);return list;}
 function frame(list,progress){
  const t=Math.max(0,Math.min(1,progress)),ease=1-(1-t)**3,last=list.length-1;
  const travel=last*pitch*ease,index=t===1?last:Math.min(last,Math.floor(travel/pitch));
  const offset=index===last?0:Math.max(-pitch,Math.min(0,-(travel-index*pitch)));
  return {offset,items:[list[Math.max(0,index-1)],list[index],list[Math.min(last,index+1)]]};
 }
 return {pitch,sequence,frame};
});
