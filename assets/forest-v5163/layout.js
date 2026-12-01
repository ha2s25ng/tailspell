// Approved scene rebuilt from a clean ground plate and independent depth layers.
const NEMO_FOREST_SCENE=(()=>{
 const kinds=['wall','trees','gate','rampart','well','camp','hollow','cottage'];
 // Local footprints refer to the trimmed art rectangle. The opening of the gate
 // is intentionally absent; the visual bounding box is never a solid collider.
 const feet={
  wall:[[.10,.66,.11,.045],[.32,.73,.13,.045],[.54,.81,.13,.045],[.75,.88,.13,.045],[.86,.87,.07,.08]],
  trees:[[.20,.80,.18,.10],[.50,.84,.20,.11],[.80,.91,.18,.07]],
  gate:[[.12,.88,.09,.07],[.25,.94,.12,.055],[.38,.94,.07,.045],[.62,.83,.075,.065],[.77,.78,.10,.055],[.93,.75,.075,.05]],
  rampart:[[.12,.88,.11,.055],[.30,.77,.11,.055],[.48,.65,.11,.055],[.66,.55,.11,.055],[.84,.45,.11,.055],[.96,.42,.07,.06]],
  well:[[.30,.86,.12,.07],[.53,.90,.16,.075],[.75,.87,.12,.065]],
  camp:[[.15,.88,.12,.07],[.43,.87,.19,.09],[.73,.88,.16,.09],[.90,.83,.09,.06]],
  hollow:[[.13,.78,.13,.11],[.34,.84,.13,.10],[.58,.87,.15,.085],[.80,.88,.13,.08]],
  cottage:[[.19,.79,.14,.08],[.40,.84,.16,.09],[.64,.89,.15,.08],[.83,.82,.12,.085]]
 };
 const regions={
  garden:{name:'오래된 숲의 관문',ground:'#adbd65',trail:'#c5b180',fleck:'#849a4e',mx:1,sx:1,sy:1},
  twilight:{name:'황혼의 등불 성터',ground:'#486875',trail:'#8a788e',fleck:'#577c82',mx:-1,sx:1.04,sy:1.06},
  crystal:{name:'수정이 자라는 관문',ground:'#9ab9a6',trail:'#b6c5ba',fleck:'#79a99c',mx:1,sx:1.10,sy:.98},
  frost:{name:'눈에 잠긴 전초기지',ground:'#d3e1e5',trail:'#b4c6cf',fleck:'#a9c2cc',mx:-1,sx:1.08,sy:1.04},
  ember:{name:'단풍 아래 잿불 요새',ground:'#a18a60',trail:'#b58d68',fleck:'#987b51',mx:1,sx:1.02,sy:1.12},
  tide:{name:'바닷바람이 머무는 성벽',ground:'#d4caa3',trail:'#d7c7a6',fleck:'#a7b58c',mx:-1,sx:1.14,sy:.96},
  clock:{name:'멈춘 시계의 공방 뜰',ground:'#aab084',trail:'#bfab7e',fleck:'#91996a',mx:1,sx:.98,sy:1.08},
  astral:{name:'달빛을 품은 별의 유적',ground:'#617992',trail:'#8c88a4',fleck:'#738b9d',mx:-1,sx:1.06,sy:1.14}
 };
 function frameFor(prop){return NEMO_SCENERY_EXPANSION_ART.frames[prop.artKey]??NEMO_STAGE_SCENE_ART.frames[prop.artKey]??NEMO_FOREST_SCENE_ART.frames[prop.artKey??'forest-'+prop.sceneKind];}
 function compose(base,survival=false,region='garden'){
  const style=regions[region],kit=NEMO_STAGE_SCENE_ART.regions[region];
  const keyFor=kind=>NEMO_SCENERY_EXPANSION_ART.kinds.includes(kind)?'scenery-'+region+'-'+kind:kit?'stage-'+region+'-'+kind:'forest-'+kind;
  const dressing=[],colliders=[];
  function cluster(kind,x,y,w,flip=1,primary=false){
   x*=style.mx*style.sx;y*=style.sy;flip*=style.mx;
   const key=keyFor(kind),frame=frameFor({artKey:key}),h=w/frame.aspect;
   dressing.push({key,artKey:key,sceneKind:kind,x,y,w,h,flip,solid:false,primary,cullRadius:Math.max(w/2,h)});
   for(const [u,v,ru,rv] of feet[kind])colliders.push({x:x+(u-.5)*w*flip,y:y+(v-1)*h,rx:ru*w,ry:rv*h,sceneKind:kind});
  }
  // These four groups reproduce the approved camera composition around spawn.
  cluster('wall',-9.4,-2.7,11.8);
  cluster('trees',9.0,-1.7,13.6);
  cluster('gate',-9.8,9.1,11.2,1,true);
  cluster('well',10.0,7.4,7.0);
  // Outlying encounters continue the same language without enclosing the field.
  for(const [kind,x,y,w,flip] of [
   ['camp',-31,-22,10.2,-1],['trees',-39,-29,12.0,1],
   ['cottage',31,-20,10.2,-1],['rampart',40,-16,11.4,1],
   ['hollow',-31,35,11.8,-1],['wall',-40,39,10.5,1],
   ['rampart',32,37,12.0,-1],['camp',45,42,10.2,1],
   ['wall',-57,7,11.0,1],['gate',56,8,10.5,-1],
   ['hollow',-13,-49,11.8,1],['trees',18,60,12.0,1]
  ])cluster(kind,x,y,w,flip);
  if(survival)cluster('wall',36,57,11.6,-1);
  const places=[{name:'옛 관문의 뜰',x:0,y:0},{name:'보급 수레 쉼터',x:-31,y:-22},{name:'작은 오두막',x:31,y:-20},{name:'속 빈 고목',x:-31,y:35}];
  if(survival)places.push({name:'무너진 동쪽 성벽',x:32,y:34});
  for(const place of places){place.x*=style.mx*style.sx;place.y*=style.sy;}
  const sceneGroundKey=kit?.ground??'forestSceneGround',sceneSheetKey=kit?.sheet??'storybook-forest-scene';
  return {...base,name:survival?'초록 유적의 숲':style.name,ground:style.ground,trail:style.trail,fleck:style.fleck,
   layeredWorld:true,artDirection:kit?'storybook-regions-v5186':'approved-v5162',primaryLandmarkKey:keyFor('gate'),groundMaterial:sceneGroundKey,sceneGroundKey,sceneSheetKey,sceneExtraSheetKey:NEMO_SCENERY_EXPANSION_ART.regions[region].sheet,
   terrainAreas:[],terrainColliders:colliders,dressing,authoredDetails:[],groundMarks:[],places,sceneAnchors:places};
 }
 function ground(ctx,img,c,w,h,center=80){
  if(!img?.complete||!img.naturalWidth)return;
  const tw=28,th=tw*img.naturalHeight/img.naturalWidth,ox=center-tw/2,oy=center-th/2;
  const x0=Math.floor((c.x-w/2-ox)/tw),x1=Math.ceil((c.x+w/2-ox)/tw),y0=Math.floor((c.y-h/2-oy)/th),y1=Math.ceil((c.y+h/2-oy)/th);
  for(let ix=x0;ix<x1;ix++)for(let iy=y0;iy<y1;iy++){
   const fx=((ix%2)+2)%2,fy=((iy%2)+2)%2;
   ctx.save();ctx.translate(ox+ix*tw+(fx?tw:0),oy+iy*th+(fy?th:0));ctx.scale(fx?-1:1,fy?-1:1);
   ctx.drawImage(img,0,0,img.naturalWidth,img.naturalHeight,0,0,tw+.006,th+.006);ctx.restore();
  }
 }
 // Per-column ground contact lines: flat paving/shadows are drawn beneath all
 // actors, while upright masonry is sorted by its own local foot position.
 const profiles={
  wall:[[0,.68],[.20,.77],[.45,.85],[.70,.94],[1,.94]],
  trees:[[0,.83],[.25,.85],[.50,.91],[.75,.98],[1,.96]],
  gate:[[0,.94],[.18,.99],[.40,.96],[.46,.88],[.55,.87],[.67,.86],[.80,.81],[1,.78]],
  rampart:[[0,.94],[.20,.93],[.40,.78],[.60,.66],[.80,.55],[1,.48]],
  well:[[0,.85],[.20,.90],[.50,.97],[.80,.94],[1,.87]],
  camp:[[0,.89],[.25,.94],[.50,.96],[.75,.94],[1,.85]],
  hollow:[[0,.88],[.25,.96],[.50,.96],[.75,.92],[1,.86]],
  cottage:[[0,.81],[.25,.91],[.55,.98],[.75,.94],[1,.86]]
 };
 const partitionCache=new WeakMap();
 function partitions(prop){
  if(!profiles[prop.sceneKind])return null;
  if(partitionCache.has(prop))return partitionCache.get(prop);
  const frame=frameFor(prop),profile=profiles[prop.sceneKind],parts=[];
  for(let i=0;i<16;i++){
   const left=Math.round(i*frame.rect[2]/16),right=Math.round((i+1)*frame.rect[2]/16),u=(left+right)/2/frame.rect[2];
   const j=profile.findIndex(point=>point[0]>=u),a=profile[Math.max(0,j-1)],b=profile[j];
   const base=a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]||1),cut=Math.round(base*frame.rect[3]);
   parts.push({prop,frame,left,right,cut,y:prop.y-prop.h+prop.h*cut/frame.rect[3]});
  }
  partitionCache.set(prop,parts);return parts;
 }
 function drawPart(ctx,img,part,floor=false){
  if(!img?.complete||!img.naturalWidth)return;
  const {prop:p,frame:f,left,right,cut}=part,[sx,sy,sw,sh]=f.rect;
  const top=floor?cut:0,height=floor?sh-cut:cut;if(height<=0)return;
  ctx.save();ctx.translate(p.x,p.y-p.h);ctx.scale(p.flip||1,1);
  ctx.drawImage(img,sx+left,sy+top,right-left,height,-p.w/2+left/sw*p.w,top/sh*p.h,(right-left)/sw*p.w,height/sh*p.h);ctx.restore();
 }
 return Object.freeze({compose,ground,kinds,partitions,drawPart,regions});
})();
