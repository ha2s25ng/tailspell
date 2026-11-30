// Approved scene rebuilt from a clean ground plate and independent depth layers.
const NEMO_FOREST_SCENE=(()=>{
 const kinds=['wall','trees','gate','rampart'];
 // Local footprints refer to the trimmed art rectangle. The opening of the gate
 // is intentionally absent; the visual bounding box is never a solid collider.
 const feet={
  wall:[[.10,.66,.11,.045],[.32,.73,.13,.045],[.54,.81,.13,.045],[.75,.88,.13,.045],[.86,.87,.07,.08]],
  trees:[[.20,.80,.18,.10],[.50,.84,.20,.11],[.80,.91,.18,.07]],
  gate:[[.17,.82,.08,.06],[.67,.75,.09,.09],[.25,.89,.19,.07],[.81,.75,.12,.05],[.94,.70,.07,.06]],
  rampart:[[.12,.88,.11,.055],[.30,.77,.11,.055],[.48,.65,.11,.055],[.66,.55,.11,.055],[.84,.45,.11,.055],[.96,.42,.07,.06]]
 };
 function compose(base,survival=false){
  const dressing=[],colliders=[];
  function cluster(kind,x,y,w,flip=1,primary=false){
   const key='forest-'+kind,frame=NEMO_FOREST_SCENE_ART.frames[key],h=w/frame.aspect;
   dressing.push({key,x,y,w,h,flip,solid:false,primary,cullRadius:Math.max(w/2,h)});
   for(const [u,v,ru,rv] of feet[kind])colliders.push({x:x+(u-.5)*w*flip,y:y+(v-1)*h,rx:ru*w,ry:rv*h,sceneKind:kind});
  }
  // These four groups reproduce the approved camera composition around spawn.
  cluster('wall',-9.4,-2.7,11.8);
  cluster('trees',9.0,-1.7,13.6);
  cluster('gate',-9.8,9.1,11.2,1,true);
  cluster('rampart',10.0,9.2,11.9);
  // Outlying encounters continue the same language without enclosing the field.
  for(const [kind,x,y,w,flip] of [
   ['wall',-31,-22,12.4,-1],['trees',-39,-29,12.0,1],
   ['gate',31,-20,10.5,-1],['rampart',40,-16,11.4,1],
   ['trees',-31,35,13.0,-1],['wall',-40,39,10.5,1],
   ['rampart',32,37,12.0,-1],['trees',45,42,12.5,1],
   ['wall',-57,7,11.0,1],['gate',56,8,10.5,-1],
   ['rampart',-13,-49,11.4,1],['trees',18,60,12.0,1]
  ])cluster(kind,x,y,w,flip);
  if(survival)cluster('wall',36,57,11.6,-1);
  const places=[{name:'옛 관문의 뜰',x:0,y:0},{name:'덩굴 성벽',x:-31,y:-21},{name:'돌문 쉼터',x:31,y:-22},{name:'고목 언덕',x:-31,y:32}];
  if(survival)places.push({name:'무너진 동쪽 성벽',x:32,y:34});
  return {...base,name:survival?'초록 유적의 숲':'오래된 숲의 관문',ground:'#adbd65',trail:'#c5b180',fleck:'#849a4e',
   layeredWorld:true,artDirection:'approved-v5162',primaryLandmarkKey:'forest-gate',groundMaterial:'forestSceneGround',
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
 return Object.freeze({compose,ground,kinds});
})();
