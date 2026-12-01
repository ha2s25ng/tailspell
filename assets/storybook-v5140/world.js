// Layered, scrolling environments: one shared ground atlas and eight prop kits.
const NEMO_STORYBOOK_WORLD = (() => {
 'use strict';
 const root='./assets/storybook-v5140/';
 const regions=['garden','twilight','crystal','frost','ember','tide','clock','astral'];
 const names=['tree','bush','rock','flowers','mushrooms','landmark','pool','lantern'];
 const frames=Object.fromEntries(regions.flatMap(region=>names.map((name,frame)=>[
  'storybook-'+region+'-'+name,{sheet:'storybook-'+region,frame}
 ])));
 const assetPaths=Object.fromEntries(regions.map(region=>['storybook-'+region,root+region+'.webp']));
 assetPaths.storybookGround=root+'ground.webp';
 assetPaths.storybookTrail='./assets/regions-v5150/trail-soil.webp';
 assetPaths['storybook-features']=root+'features.webp';
 for(const [frame,region] of regions.entries())frames['storybook-feature-'+region]={sheet:'storybook-features',frame};
 Object.assign(frames,NEMO_ARENA_ART.frames);
 Object.assign(assetPaths,NEMO_ARENA_ART.assetPaths);
 Object.assign(frames,NEMO_FOREST_SCENE_ART.frames);
 Object.assign(assetPaths,NEMO_FOREST_SCENE_ART.assetPaths);
 Object.assign(frames,NEMO_STAGE_SCENE_ART.frames);
 Object.assign(assetPaths,NEMO_STAGE_SCENE_ART.assetPaths);
 Object.assign(frames,NEMO_SCENERY_EXPANSION_ART.frames);
 Object.assign(assetPaths,NEMO_SCENERY_EXPANSION_ART.assetPaths);
 function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
 function decorate(map,index){
  const survival=index<0,region=map.region,arena=NEMO_ARENA_WORLD.build(region,survival),plan=NEMO_FOREST_SCENE.compose(arena,survival,region);
  return {...map,...plan,storybook:true,groundCell:survival?8:regions.indexOf(region),
   landmarkKey:'storybook-'+region+'-landmark',poolArt:'storybook-'+region+'-pool',storybookFeatures:true,
   storybookKits:[plan.sceneSheetKey,plan.sceneExtraSheetKey].map(key=>key.slice('storybook-'.length)),preview:map.art,decorSeed:7817+regions.indexOf(region)*139};
 }
 function makeDecor(map,world,center){
  const dressing=map.authoredDetails.map(p=>({...p,x:p.x+center,y:p.y+center})),trees=[...map.dressing],trailFlecks=[];
  const rand=random(map.decorSeed);
  for(const {x,y,dx,dy,length,width} of map.sections)for(let i=0;i<Math.ceil(length*2.2);i++){
   const t=rand(),off=(rand()-.5)*width*.7;
   trailFlecks.push({x:x+t*dx-off*dy/length,y:y+t*dy+off*dx/length,s:.02+rand()*.045,stone:i%3===0});
  }
  return {map,trees,dressing,trailFlecks,grain:[]};
 }
 return Object.freeze({version:'5.15.0',regions,frames,assetPaths,decorate,makeDecor});
})();
