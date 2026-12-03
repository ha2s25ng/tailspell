(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TAILSPELL_SLOT=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const outcomes=Object.freeze([
  Object.freeze({id:'jackpot',name:'777',weight:10,choices:3,symbols:['seven','seven','seven']}),
  Object.freeze({id:'skill',name:'발바닥 조합',weight:35,choices:1,symbols:['paw','ball','paw']}),
  Object.freeze({id:'heal',name:'간식 조합',weight:35,heal:.25,symbols:['bone','paw','bone']}),
  Object.freeze({id:'gold',name:'동전 조합',weight:20,gold:100,symbols:['coin','ball','coin']})
 ]);
 function roll(random=Math.random){let value=Math.max(0,Math.min(.999999999,random()))*100;for(const item of outcomes){if(value<item.weight)return item;value-=item.weight;}return outcomes.at(-1);}
 function create(catalog,random=Math.random){
  let serial=0,state,offers=[];
  const initial=()=>({phase:'idle',hp:58,maxHp:100,gold:0,pending:0,bonusChoices:0,spins:0,randomSpins:0,last:null,levels:{star:3,orbit:1,magic:1},picks:[]});
  state=initial();
  function candidates(){
   const used=kind=>catalog.filter(c=>c.kind===kind&&state.levels[c.id]>0).length;
   return catalog.filter(c=>(state.levels[c.id]||0)<c.max&&(state.levels[c.id]>0||used(c.kind)<5));
  }
  function start(force){
   if(state.phase==='spinning'||state.phase==='collecting'||state.pending)return null;
   const outcome=force?outcomes.find(o=>o.id===force):roll(random);if(!outcome)return null;
   offers=[];state.phase='spinning';const token=++serial;
   return {token,outcome,forced:!!force};
  }
  function finish(spin){
   if(!spin||spin.token!==serial||state.phase!=='spinning')return null;
   const o=spin.outcome;state.spins++;if(!spin.forced)state.randomSpins++;
   const result={id:o.id,name:o.name,forced:spin.forced,choices:o.choices||0,healed:0,gold:0,fallback:false};
   if(o.choices)state.pending=o.choices;
   if(o.heal){result.healed=Math.min(state.maxHp-state.hp,state.maxHp*o.heal);if(result.healed>0)state.hp+=result.healed;else{result.gold=100;result.fallback=true;}}
   if(o.gold)result.gold=o.gold;
   state.gold+=result.gold;state.last=result;state.phase=state.pending?'choosing':'ready';
   return {...result};
  }
  function getOffers(){
   if(!state.pending)return [];
   if(offers.length)return offers.map(c=>({...c}));
   const pool=candidates();
   while(offers.length<3&&pool.length){const i=Math.min(pool.length-1,Math.floor(Math.max(0,random())*pool.length));const c=pool.splice(i,1)[0];offers.push({...c,level:state.levels[c.id]||0,next:(state.levels[c.id]||0)+1});}
   if(!offers.length){state.gold+=state.pending*100;state.pending=0;state.phase='ready';}
   return offers.map(c=>({...c}));
  }
  function choose(id){
   if(state.phase!=='choosing'||!state.pending)return false;
   const c=offers.find(c=>c.id===id);if(!c)return false;
   state.levels[id]=c.next;state.pending--;state.bonusChoices++;state.picks.push({id,name:c.name,level:c.next,kind:c.kind});offers=[];
   if(!state.pending)state.phase='ready';return true;
  }
  return {
   start,finish,getOffers,choose,
   collect(force){const ticket=start(force);if(ticket)state.phase='collecting';return ticket;},
   activate(ticket){if(!ticket||ticket.token!==serial||state.phase!=='collecting')return false;state.phase='spinning';return true;},
   get state(){return {...state,levels:{...state.levels},picks:state.picks.map(p=>({...p})),last:state.last?{...state.last}:null};},
   reset(){serial++;offers=[];state=initial();},
   hurt(){if(state.phase==='spinning'||state.phase==='collecting'||state.pending)return false;state.hp=Math.max(1,state.hp-25);return true;}
  };
 }
 return {outcomes,roll,create};
});
