(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TAILSPELL_SLOT=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const outcomes=Object.freeze([
  {id:'jackpot',name:'777 · 강화 3회',weight:10,choices:3,symbols:['seven','seven','seven']},
  {id:'skill',name:'발바닥 · 강화 1회',weight:25,choices:1,symbols:['paw','paw','paw']},
  {id:'heal',name:'뼈다귀 잭팟 · 체력 전부 회복',weight:15,heal:1,fallbackGold:100,symbols:['bone','bone','bone']},
  {id:'gold',name:'금화 잭팟 · 100 골드',weight:20,gold:100,symbols:['coin','coin','coin']},
  {id:'snack',name:'간식 · 체력 25% 회복',weight:15,heal:.25,fallbackGold:35,symbols:['bone','ball','bone']},
  {id:'pocket',name:'골드 주머니 · 35 골드',weight:15,gold:35,symbols:['coin','paw','coin']}
 ].map(o=>Object.freeze({...o,symbols:Object.freeze(o.symbols)})));
 function roll(random=Math.random){let value=Math.max(0,Math.min(.999999999,random()))*100;for(const o of outcomes){if(value<o.weight)return o;value-=o.weight;}return outcomes.at(-1);}
 return Object.freeze({outcomes,roll});
});
