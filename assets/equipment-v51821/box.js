(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./model.js'):root.TAILSPELL_EQUIPMENT);if(typeof module==='object'&&module.exports)module.exports=api;else root.TAILSPELL_EQUIPMENT_BOX=api;})(globalThis,E=>{
 'use strict';
 const cost=1000,bulkCost=9000;
 const tickets=save=>Number.isFinite(save.equipmentBoxTickets)?Math.max(0,Math.min(99999999,Math.floor(save.equipmentBoxTickets))):0;
 const quote=(save,count=1)=>{const valid=count===1||count===10,ticketsUsed=valid?Math.min(count,tickets(save)):0,goldCost=valid?(count-ticketsUsed)*(count===10?bulkCost/10:cost):0;return {count:valid?count:0,goldCost,ticketsUsed,discount:0,canAfford:valid&&save.gold>=goldCost};};
 function purchaseMany(save,photos,costumes,count=1,random=Math.random){const q=quote(save,count);if(!q.canAfford)return null;let state={...save,gold:save.gold-q.goldCost,equipmentBoxTickets:tickets(save)-q.ticketsUsed};const rewards=[];for(let i=0;i<count;i++){const r=E.grant(state,random);state=r.save;rewards.push(r.reward);}state.drawCount=(save.drawCount||0)+count;return {save:state,rewards,cost:q.goldCost,count};}
 return Object.freeze({cost,bulkCost,quote,purchaseMany,remainingCount:()=>99999999});
});
