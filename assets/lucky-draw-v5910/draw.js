const NEMO_DRAW = Object.freeze({
 cost:100,
 costumeChance:.05,
 recipeChance:.10,
 equipment(){return typeof TAILSPELL_EQUIPMENT==='object'?TAILSPELL_EQUIPMENT:null;},
 costumePool(save,costumes=[]){const owned=new Set(save.costumesOwned||[]);return costumes.filter(item=>!owned.has(item.id));},
 recipePool(save,recipes=[]){const known=new Set([...(save.recipeDiscoveries||[]),...(save.awakeningDiscoveries||[])]);return recipes.filter(item=>!item.starter&&!known.has(item.id));},
 photoRefund:25,
 costumeRefund:50,
 bulkCost:900,
 remainingCount(save,photos,costumes,recipes=[]){return this.equipment()?99999999:this.photoPool(save,photos).length+this.costumePool(save,costumes).length+this.recipePool(save,recipes).length;},
 rates(save,photos,costumes,recipes=[]){
  if(this.equipment()){
   const photo=this.photoPool(save,photos).length?.45:0,costume=this.costumePool(save,costumes).length?this.costumeChance:0,recipe=this.recipePool(save,recipes).length?this.recipeChance:0;
   return {photo,costume,recipe,equipment:1-photo-costume-recipe};
  }
  const photo=this.photoPool(save,photos).length?.85:0,costume=this.costumePool(save,costumes).length?this.costumeChance:0,recipe=this.recipePool(save,recipes).length?this.recipeChance:0,total=photo+costume+recipe;
  return {photo:total?photo/total:0,costume:total?costume/total:0,recipe:total?recipe/total:0};
 },
 photoPool(save,photos){
  const owned=new Set(save.photosOwned||[]),remaining=photos.filter(photo=>!owned.has(photo.id));
  const counts={};for(const photo of remaining){const rank=photo.rank||'R';counts[rank]=(counts[rank]||0)+1;}
  return remaining.map(photo=>({...photo,weight:({R:65,SR:28,SSR:7}[photo.rank||'R']||65)/counts[photo.rank||'R']}));
 },
 purchaseMany(save,photos,costumes,count=1,random=Math.random,now=Date.now(),recipes=[]){
  if(count!==1&&count!==10)return null;
  const actualCount=Math.min(count,this.remainingCount(save,photos,costumes,recipes));if(!actualCount)return null;
  const cost=actualCount*(count===10?this.bulkCost/10:this.cost);if(save.gold<cost)return null;
  let state={...save,gold:save.gold+actualCount*this.cost-cost};const rewards=[];
  for(let i=0;i<actualCount;i++){
   const result=this.purchase(state,photos,costumes,random,now,recipes);
   if(!result)return null;state=result.save;rewards.push(result.reward);
  }
  return {save:state,rewards,cost,count:actualCount};
 },
 purchase(save,photos,costumes,random=Math.random,now=Date.now(),recipes=[]){
  if(save.gold<this.cost||!this.remainingCount(save,photos,costumes,recipes))return null;
  const remainingRecipes=this.recipePool(save,recipes),roll=random();
  const remainingCostumes=this.costumePool(save,costumes);
  const rates=this.rates(save,photos,costumes,recipes);
  const type=roll<rates.costume?'costume':roll<rates.costume+rates.recipe?'recipe':roll<rates.costume+rates.recipe+rates.photo?'photo':this.equipment()?'equipment':'photo';
  if(type==='equipment'){
   return this.equipment().grant({...save,gold:save.gold-this.cost,drawCount:(save.drawCount??0)+1},random);
  }
  if(type==='recipe'){
   const item=remainingRecipes[Math.floor(Math.max(0,Math.min(.999999999,random()))*remainingRecipes.length)];
   return {save:{...save,gold:save.gold-this.cost,drawCount:(save.drawCount??0)+1,recipeDiscoveries:[...(save.recipeDiscoveries||[]),item.id]},reward:{type,item,duplicate:false,refund:0}};
  }
  const pool=type==='costume'?remainingCostumes:this.photoPool(save,photos);
  const total=pool.reduce((sum,item)=>sum+(type==='photo'?(item.weight||1):(item.drawWeight||1)),0);
  let cursor=Math.max(0,Math.min(.999999999,random()))*total;
  const item=pool.find(item=>{cursor-=type==='photo'?(item.weight||1):(item.drawWeight||1);return cursor<0;})||pool.at(-1);
  const field=type==='costume'?'costumesOwned':'photosOwned';
  const owned=save[field]??[];
  const duplicate=owned.includes(item.id);
  const refund=duplicate?(type==='costume'?this.costumeRefund:this.photoRefund):0;
  return {
   save:{...save,gold:save.gold-this.cost+refund,drawCount:(save.drawCount??0)+1,
    [field]:duplicate?[...owned]:[...owned,item.id],
    photosObtainedAt:type==='photo'&&!duplicate?{...save.photosObtainedAt,[item.id]:now}:{...save.photosObtainedAt}},
   reward:{type,item,duplicate,refund}
  };
 }
});
