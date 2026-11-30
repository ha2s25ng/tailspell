// Combat spaces: broad clearings, broken barriers and recognisable landmarks.
// Routes below are navigation probes, not roads painted on the battlefield.
const NEMO_ARENA_WORLD=(()=>{
 const profiles={
  garden:{name:'이끼 낀 옛 성터',ground:'#aebba1',earth:'#bbb69a',stone:'#bdc1ac',water:'#91b5a9',shift:0},
  twilight:{name:'달그늘 유적',ground:'#91a5a2',earth:'#aaa79e',stone:'#aeb4b5',water:'#829aab',shift:1},
  crystal:{name:'수정 채굴장 폐허',ground:'#a6b6b0',earth:'#b8b7ad',stone:'#b9c5c3',water:'#8facb9',shift:2},
  frost:{name:'눈에 묻힌 전초기지',ground:'#c7d1d0',earth:'#c2c3b7',stone:'#c6d1d2',water:'#94b4c1',shift:3},
  ember:{name:'잿빛 요새 터',ground:'#b29d8e',earth:'#bda589',stone:'#b2a79d',water:'#a77d69',shift:4},
  tide:{name:'밀물에 잠긴 성벽',ground:'#bbbba4',earth:'#c6bfa2',stone:'#bdc4b7',water:'#83b0ad',shift:5},
  clock:{name:'멈춘 공방 마당',ground:'#acaf99',earth:'#bfb399',stone:'#bfbaa9',water:'#93a79c',shift:6},
  astral:{name:'별무리 제단 폐허',ground:'#aaa3b7',earth:'#b8aeba',stone:'#c2bdce',water:'#969cbb',shift:7}
 };
 const specs={wall:{w:5.4,h:1.75,rx:2.55,ry:.52},pillar:{w:1.25,h:2.65,rx:.48,ry:.40},arch:{w:3.6,h:4.2,rx:1.4,ry:.70},slab:{w:2.8,h:1.8,rx:1.15,ry:.6},stump:{w:2.6,h:1.75,rx:.9,ry:.5},waymark:{w:1.25,h:1.8,rx:.45,ry:.37},logs:{w:3,h:1.45,rx:1.25,ry:.45},boulder:{w:2.4,h:2,rx:.88,ry:.65}};
 const sites={garden:[[-29,-23],[30,-27],[-30,28]],twilight:[[-24,-31],[31,19],[-34,26]],crystal:[[-35,-14],[25,-34],[30,28]],frost:[[-24,-38],[36,-18],[-31,31]],ember:[[-35,-29],[31,-18],[-18,36]],tide:[[-31,-34],[37,24],[-26,36]],clock:[[-32,-18],[30,-32],[-33,32]],astral:[[-30,-30],[32,-28],[-27,34]],survival:[[-28,-24],[32,-27],[-30,29]]};
 const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 function build(region,survival=false){
  const p=profiles[region],rand=random(41709+p.shift*731+(survival?1567:0)),trees=[],details=[],areas=[],colliders=[],marks=[];
  const id=survival?'survival':region;
  areas.push({kind:'paving',x:0,y:0,rx:9.5,ry:6,color:p.stone});
  const paths=[[[0,0],[-68,0]],[[0,0],[68,0]],[[0,0],[0,-68]],[[0,0],[0,68]]],widths=[4,4,4,4];
  const probes=(x,y,r)=>Math.abs(x)<2.5+r||Math.abs(y)<2.5+r;
  function free(x,y,r){return Math.hypot(x,y)>7+r&&!probes(x,y,r)&&!trees.some(t=>Math.hypot(t.x-x,t.y-y)<r+Math.max(t.rx,t.ry)+1.1);}
  function add(kind,x,y,flip=1,primary=false){
   const s=specs[kind];if(!free(x,y,Math.max(s.rx,s.ry)))return false;
   const aspect=NEMO_ARENA_ART.frames['arena-'+kind]?.aspect;
   trees.push({key:'arena-'+kind,x,y,...s,h:aspect?s.w/aspect:s.h,flip,primary});return true;
  }
  // A landmark is visible from spawn without occupying the starting combat ring.
  add('arch',10,6,1,true);add('wall',-11,-6);add('pillar',10,-6);add('slab',-12,7);
  const labels=['무너진 성벽','기둥 회랑','고목 공터'];
  const places=[{name:p.name,x:10,y:6},...sites[id].map(([x,y],i)=>({name:labels[i],x,y}))];
  if(survival)places.push({name:'무너진 제단',x:31,y:30});
  for(const [index,site] of places.entries()){
   areas.push({kind:'worn',x:site.x,y:site.y,rx:index?12:8,ry:index?8:5,color:p.earth});
   if(index)areas.push({kind:'paving',x:site.x,y:site.y+1,rx:5.5,ry:3.8,color:p.stone});
   if(index===0)continue;
   const sx=site.x,sy=site.y;
   if(index===1){add('wall',sx-4,sy-4);add('wall',sx+5,sy+4);add('slab',sx+7,sy-5);add('waymark',sx-8,sy+4);}
   else if(index===2){for(const ox of [-5,5])for(const oy of [-5,5])add('pillar',sx+ox,sy+oy);add('slab',sx+9,sy+1);}
   else if(index===3){add('stump',sx-4,sy-3);add('logs',sx+5,sy+4);add('boulder',sx+6,sy-5);}
   else{add('wall',sx-6,sy-3);add('slab',sx+4,sy+5);add('waymark',sx+6,sy-4);}
  }
  // Smaller silhouettes continue beyond the first screen; no decorative grid.
  for(const [x,y] of [[-51,-44],[47,-47],[-52,47],[48,48],[-52,-13],[52,18],[-17,-52],[18,53]]){
   const ox=(rand()-.5)*7,oy=(rand()-.5)*7;
   add(p.shift%2?'logs':'wall',x+ox,y+oy);add('boulder',x+ox+6,y+oy+5);add('waymark',x+ox-5,y+oy-4);
  }
  const groves=[[-23,-14],[-47,-32],[45,-17],[-16,39],[34,48],[-48,52]];
  for(const [gx,gy] of groves)for(let i=0;i<9;i++){
   const a=rand()*Math.PI*2,r=3+rand()*7,x=gx+Math.cos(a)*r,y=gy+Math.sin(a)*r;
   if(!free(x,y,1.3))continue;
   trees.push({key:'storybook-'+region+'-tree',x,y,h:2.8+rand()*.6,rx:.4,ry:.27,flip:rand()<.5?-1:1});
  }
  // Water is peripheral geography rather than the central composition.
  const water=[{x:-63,y:58,rx:5,ry:8},{x:61,y:-57,rx:6,ry:4}];
  for(const lake of water){areas.push({...lake,kind:'water',color:p.water});colliders.push({...lake,rx:lake.rx-.3,ry:lake.ry-.3});}
  const clear=(x,y,r)=>!trees.some(t=>((x-t.x)/(t.rx+r+.5))**2+((y-t.y)/(t.ry+r+.5))**2<1)&&!colliders.some(t=>((x-t.x)/(t.rx+r+1.2))**2+((y-t.y)/(t.ry+r+1.2))**2<1);
  for(let i=0;i<180;i++){
   const x=(rand()-.5)*140,y=(rand()-.5)*140;
   if(Math.hypot(x,y)<8||!clear(x,y,.3)||rand()>.42)continue;
   details.push({key:'storybook-'+region+'-'+(i%3?'rock':'bush'),x,y,h:i%3?.28+rand()*.16:.52+rand()*.15});
  }
  for(let i=0;i<1050;i++){
   const x=(rand()-.5)*148,y=(rand()-.5)*148;if(!clear(x,y,.25))continue;
   marks.push({x,y,s:.025+rand()*.045,a:rand()*2,stone:rand()<.84,edge:false});
  }
  if(survival)add('waymark',-20,-32);
  return {name:survival?'잊힌 숲의 전장':p.name,ground:p.ground,trail:p.earth,water:p.water,fleck:region==='frost'?'#a6b9ba':'#849379',paths,pathWidths:widths,
   terrainAreas:areas,terrainColliders:colliders,dressing:trees,authoredDetails:details,groundMarks:marks,sceneAnchors:places,places,landmarks:[],pools:[],
   authoredTerrain:true,arenaTerrain:true,layoutId:id,primaryLandmarkKey:'arena-arch',groundMaterial:'arenaGround'};
 }
 return Object.freeze({build,profiles,specs});
})();
