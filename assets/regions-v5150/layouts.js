// Authored geography. Coordinates are offsets from the shared world center.
// Stages in the same chapter share geography; enemy schedules remain independent.
const NEMO_REGION_LAYOUTS=(()=>{
 const definitions={
  garden:{name:'풍차 정원',ground:'#dfe6bd',trail:'#f2dfb8',waterColor:'#91c9c4',fleck:'#a0b58b',
   places:[['풍차 앞뜰',9,6],['연못 산책길',-32,21],['꽃밭 언덕',18,25],['과수원',-30,-23]],
   paths:[[[0,0],[15,-3],[29,-16],[16,-30],[-9,-28],[-27,-13],[-20,7],[-7,20],[16,25],[32,11],[15,-3]],[[0,0],[-17,-1],[-34,-7],[-50,-1],[-66,12]],[[16,25],[28,40],[47,42],[65,29]],[[16,-30],[22,-49],[10,-67]],[[-7,20],[-18,41],[-36,64]]],
   water:[[-38,21,10,7],[39,-37,9,6]],groves:[[-42,-25,12,8],[-15,-43,15,7],[41,-4,12,9],[5,43,11,9],[48,48,12,7]],beds:[[-8,-12,10,5],[13,14,9,4],[-30,34,13,6]]},
  twilight:{name:'등불 호수 숲',ground:'#c6d4ca',trail:'#e3d6bc',waterColor:'#819fb9',fleck:'#869f9b',
   places:[['등불 관문',-9,6],['긴 호숫가',25,5],['달그늘 쉼터',-28,30],['반딧불 숲',-26,-29]],
   paths:[[[0,0],[-14,-5],[-23,-23],[-6,-37],[17,-31],[34,-15],[35,12],[17,29],[-7,32],[-24,17],[-14,-5]],[[0,0],[12,3],[23,17],[17,29]],[[34,-15],[48,-29],[62,-44]],[[-24,17],[-43,30],[-62,29]],[[-6,-37],[-14,-55],[-32,-67]],[[17,29],[24,49],[9,66]]],
   water:[[13,-13,10,8],[50,31,12,9]],groves:[[-41,-26,13,10],[-41,3,9,12],[-24,49,13,8],[44,-47,11,8],[43,50,12,7]],beds:[[-20,6,5,9],[4,38,12,4],[27,-34,8,5]]},
  crystal:{name:'프리즘 골짜기',ground:'#d7e4df',trail:'#ede2d1',waterColor:'#9dc9d5',fleck:'#a1b8ba',
   places:[['수정 관문',9,6],['푸른 수정호',-25,-22],['프리즘 광장',27,21],['돌기둥 쉼터',-32,26]],
   paths:[[[0,0],[14,-8],[18,-28],[34,-39],[46,-21],[35,1],[29,23],[10,35],[-12,26],[-28,12],[-20,-5],[0,0]],[[0,0],[-14,-13],[-35,-10],[-50,5],[-65,9]],[[29,23],[48,32],[65,18]],[[18,-28],[6,-47],[18,-65]],[[-12,26],[-26,47],[-49,60]]],
   water:[[-28,-31,10,7],[51,51,8,7]],groves:[[-49,-34,11,10],[1,-31,8,10],[48,-4,9,12],[-40,29,11,8],[3,51,13,8]],beds:[[18,11,6,10],[-8,12,9,5],[35,-50,10,5]]},
  frost:{name:'백야 관측 고원',ground:'#e4ecec',trail:'#efe6d5',waterColor:'#a6c9d9',fleck:'#adbfcb',
   places:[['관측소 앞뜰',-9,6],['얼음 호수',29,-23],['눈꽃 분지',-30,-24],['바람 고개',19,29]],
   paths:[[[0,0],[-16,-4],[-30,-18],[-24,-36],[-5,-42],[10,-28],[13,-10],[27,4],[34,23],[16,37],[-6,28],[-16,9],[0,0]],[[0,0],[12,6],[27,4]],[[-24,-36],[-40,-49],[-61,-57]],[[34,23],[49,39],[62,33]],[[16,37],[9,54],[-8,67]],[[-30,-18],[-47,-8],[-66,4]],[[10,-28],[13,-49],[30,-65]]],
   water:[[33,-27,12,9],[-37,37,10,8]],groves:[[-43,-28,10,8],[-9,-60,13,6],[48,-2,9,13],[-48,13,12,8],[36,54,12,7]],beds:[[-15,-18,6,8],[6,22,12,5],[45,-51,9,6]]},
  ember:{name:'잿불 제단과 돌길',ground:'#e4ccbc',trail:'#edd8b9',waterColor:'#b77b68',fleck:'#b59b87',
   places:[['잿불 제단',9,6],['식은 용암골',-26,13],['돌문 회랑',25,-28],['붉은 잎 언덕',25,31]],
   paths:[[[0,0],[-12,-10],[-14,-30],[7,-41],[28,-31],[35,-9],[20,8],[30,27],[10,41],[-12,29],[-14,10],[0,0]],[[0,0],[13,-5],[35,-9],[51,-22],[65,-36]],[[-14,-30],[-36,-40],[-61,-29]],[[30,27],[48,43],[62,35]],[[-12,29],[-29,45],[-54,61]],[[7,-41],[8,-60]]],
   water:[[-37,9,12,8],[51,10,10,7]],groves:[[-36,-15,12,10],[40,-45,13,7],[-7,-58,9,6],[2,57,14,6],[45,54,11,7]],beds:[[2,-23,8,6],[-25,31,7,10],[24,18,5,4]]},
  tide:{name:'산호섬 물결길',ground:'#e7dfc4',trail:'#f3e6c9',waterColor:'#8ebfbd',fleck:'#a7bba7',
   places:[['해등 앞뜰',-9,6],['산호 연안',29,6],['잠긴 유적',-30,-26],['조개 정원',-24,29]],
   paths:[[[0,0],[15,-4],[27,-21],[9,-36],[-14,-28],[-30,-9],[-19,12],[-5,28],[17,33],[30,18],[15,-4]],[[0,0],[-14,-5],[-30,-9],[-48,-2],[-65,-15]],[[27,-21],[45,-36],[63,-31]],[[17,33],[31,48],[57,57]],[[-5,28],[-23,44],[-44,62]],[[9,-36],[1,-55],[-17,-66]]],
   water:[[40,0,11,10],[-37,-31,11,8],[-41,22,10,8]],groves:[[-43,-4,8,9],[33,-48,12,7],[-10,-47,9,6],[2,49,11,7],[47,35,11,8]],beds:[[-22,26,9,6],[12,15,8,4],[-19,-18,7,4]]},
  clock:{name:'태엽 정원 회랑',ground:'#dedcc1',trail:'#ead9b5',waterColor:'#92b2aa',fleck:'#a8aa8c',
   places:[['기계탑 광장',9,6],['정원 수로',-29,18],['황동 공방',26,-27],['시계꽃 뜰',-25,-29]],
   paths:[[[0,0],[15,0],[28,-15],[24,-34],[3,-40],[-21,-30],[-30,-10],[-22,13],[-1,31],[22,30],[35,11],[15,0]],[[0,0],[-13,-2],[-30,-10],[-49,-13],[-65,-1]],[[24,-34],[41,-45],[60,-40]],[[22,30],[41,43],[65,31]],[[-1,31],[-9,50],[-28,64]],[[-21,-30],[-29,-51],[-48,-64]]],
   water:[[-36,22,10,7],[49,-11,9,8]],groves:[[-43,-35,12,9],[8,-57,14,6],[-47,4,10,8],[1,50,8,6],[49,50,13,7]],beds:[[3,-22,9,6],[16,18,8,4],[-18,35,8,5]]},
  astral:{name:'은하수 별의 뜰',ground:'#d5cee8',trail:'#e9dced',waterColor:'#9cafd2',fleck:'#aaa0c2',
   places:[['별 관측소',-9,6],['은하수 웅덩이',24,-21],['유성의 언덕',-27,-28],['별문 정원',23,31]],
   paths:[[[0,0],[-13,-6],[-26,-22],[-12,-39],[10,-35],[27,-9],[36,13],[17,33],[-7,36],[-24,18],[-13,-6]],[[0,0],[12,4],[27,-9]],[[36,13],[49,27],[65,16]],[[-26,-22],[-45,-35],[-64,-27]],[[10,-35],[19,-54],[8,-67]],[[-7,36],[-21,50],[-43,64]]],
   water:[[32,-29,11,7],[-40,12,10,8]],groves:[[-43,-53,13,6],[2,-54,9,7],[46,-7,9,8],[-34,39,10,7],[26,53,14,7]],beds:[[2,21,10,6],[-16,-17,5,6],[48,44,9,6]]},
  survival:{name:'네 갈래 산책 숲',ground:'#d8e4ba',trail:'#eddfbc',waterColor:'#91c7be',fleck:'#9eb28c',
   places:[['산책 숲 입구',9,6],['버섯 마을',-31,-26],['햇살 초원',31,-23],['연못 숲',-30,29],['오래된 정원',30,31]],
   paths:[[[0,0],[-17,-5],[-31,-21],[-30,-40],[-9,-48],[18,-40],[34,-24],[31,-5],[16,2],[0,0]],[[0,0],[-14,7],[-29,24],[-24,43],[-2,50],[23,43],[34,25],[16,2]],[[0,0],[1,-21],[-9,-48]],[[0,0],[3,22],[-2,50]],[[-31,-21],[-48,-34],[-66,-26]],[[34,-24],[52,-39],[68,-30]],[[-29,24],[-48,37],[-66,29]],[[34,25],[52,40],[68,26]]],
   water:[[-45,5,11,8],[45,6,10,9],[0,-35,7,5]],groves:[[-48,-51,12,8],[-14,-26,8,7],[47,-52,11,7],[-45,52,13,7],[18,58,13,6],[51,51,11,8]],beds:[[-25,-32,9,5],[23,-28,10,6],[-28,32,8,5],[23,32,10,5]]}
 };
 function nearRoute(x,y,r,paths,widths){return paths.some((route,j)=>route.slice(1).some((b,i)=>{const a=route[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<widths[j]/2+r;}));}
 const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 function build(region,survival=false){
  const id=survival?'survival':region,d=definitions[id],order=Object.keys(definitions).indexOf(id),rand=random(7817+order*139),kit='storybook-'+region+'-';
  const widths=d.paths.map((_,i)=>i===0?3.5:2.8),safe=(x,y,r)=>Math.hypot(x,y)>7.2+r&&!nearRoute(x,y,r+1.2,d.paths,widths);
  const trees=[],details=[],areas=[],colliders=[],groundMarks=[];
  const arrival={garden:{water:[-11,5.5,3.5,2.3],bed:[8,-5,4,2.8]},twilight:{water:[11,-5.5,3.7,2.5],bed:[-8,4,4,2.8]},crystal:{water:[-10,6.5,3.6,2.4],bed:[9,-5,4,2.6]},frost:{bed:[9,-5,5,3]},ember:{bed:[-9,4,5,3]},tide:{water:[11,5.5,3.5,2.3],bed:[-9,-4,4,3]},clock:{water:[-11,6,3.5,2.3],bed:[9,-5,4,3]},astral:{bed:[-9,4,5,3]},survival:{bed:[-9,5,4,3]}}[id];
  for(const [x,y,rx,ry] of [...(arrival.water?[arrival.water]:[]),...d.water]){
   // A broad shoreline must not sever a route. Move rejected lakes into the outer scenery.
   let chosen=null;for(const [px,py] of [[x,y],[Math.sign(x||1)*56,Math.sign(y||1)*52],[Math.sign(x||1)*60,-Math.sign(y||1)*44]])if(safe(px,py,Math.max(rx,ry))){chosen=[px,py];break;}
   if(chosen){const [px,py]=chosen;areas.push({kind:'water',x:px,y:py,rx,ry,color:d.waterColor});colliders.push({x:px,y:py,rx:rx-.3,ry:ry-.3});}
  }
  const waterBlocked=(x,y,r)=>colliders.some(p=>((x-p.x)/(p.rx+r+1))**2+((y-p.y)/(p.ry+r+1))**2<1);
  // Group shoreline plants along the bank rather than scattering props in water.
  for(const [n,lake] of areas.filter(p=>p.kind==='water').entries())for(let cluster=0;cluster<7;cluster++){
   const a=cluster*Math.PI*2/7+n*.47;
   for(let j=0;j<3;j++){
    const angle=a+(j-1)*.07,x=lake.x+Math.cos(angle)*(lake.rx+1.1+j*.16),y=lake.y+Math.sin(angle)*(lake.ry+1.1+j*.16);
    if(nearRoute(x,y,.55,d.paths,widths)||Math.hypot(x,y)<6)continue;
    const key=j===0?'rock':j===1?'bush':'flowers';
    details.push({key:kit+key,x,y,h:key==='bush'?.95:key==='rock'?.75:.58,flip:cluster%2?-1:1});
   }
  }
  for(const [x,y,rx,ry] of d.groves){
   areas.push({kind:'grove',x,y,rx:rx+2,ry:ry+2,color:d.fleck});
   for(let i=0;i<16;i++){const a=rand()*Math.PI*2,t=Math.sqrt(rand()),px=x+Math.cos(a)*rx*t,py=y+Math.sin(a)*ry*t;if(!safe(px,py,.65)||waterBlocked(px,py,.7)||trees.some(p=>Math.hypot(px-p.x,py-p.y)<3.2))continue;trees.push({key:kit+'tree',x:px,y:py,h:2.8+rand()*.7,rx:.40,ry:.27,flip:rand()<.5?-1:1});}
  }
  // Each named place has one composition. Main regional monument appears once.
  const scenes=d.places.map(([name,x,y],i)=>({name,x,y,kind:i===0?'feature':'garden',h:i===0?4.8:3.5}));
  const main=scenes[0];
  for(const [x,y] of [[-12,-4.5],[-11,-6],[12,-5.5],[-10,7],[12,7]]){
   if(safe(x,y,.55)&&!waterBlocked(x,y,.7)&&Math.hypot(x-main.x,y-main.y)>3.5&&!trees.some(p=>Math.hypot(x-p.x,y-p.y)<3))trees.push({key:kit+'tree',x,y,h:2.9,rx:.38,ry:.25});
  }
  if(survival&&safe(-20,-32,1.1)){
   for(let i=trees.length-1;i>=0;i--)if(Math.hypot(trees[i].x+20,trees[i].y+32)<3.5)trees.splice(i,1);
   trees.push({key:'storybook-clock-landmark',x:-20,y:-32,h:4.1,w:4.1,rx:1,ry:.55});
  }
  for(const [x,y] of [[main.x,main.y],[-main.x,main.y],[main.x,-main.y],[-main.x,-main.y]])if(safe(x,y,1.1)){main.x=x;main.y=y;trees.push({key:'storybook-feature-'+region,x,y,h:4.8,w:4.8,rx:1.1,ry:.55});break;}
  for(const scene of scenes){
   areas.push({kind:'place',x:scene.x,y:scene.y,rx:5.5,ry:3.7,color:d.trail});
   for(let i=0;i<18;i++){const a=rand()*Math.PI*2,rad=2.8+rand()*4.5,x=scene.x+Math.cos(a)*rad,y=scene.y+Math.sin(a)*rad*.8;if(nearRoute(x,y,.5,d.paths,widths)||waterBlocked(x,y,.4)||Math.hypot(x,y)<5)continue;details.push({key:kit+(['flowers','bush','mushrooms','rock','lantern'][i%5]),x,y,h:i%5===4?1.5:.55+rand()*.6});}
  }
  for(const [x,y,rx,ry] of [arrival.bed,...d.beds]){areas.push({kind:'bed',x,y,rx,ry,color:survival?'#e8d9bd':order%2?'#d9c8dd':'#ead6bc'});for(let i=0;i<38;i++){const a=rand()*Math.PI*2,t=Math.sqrt(rand()),px=x+Math.cos(a)*rx*t,py=y+Math.sin(a)*ry*t;if(!nearRoute(px,py,.5,d.paths,widths)&&!waterBlocked(px,py,.4)&&Math.hypot(px,py)>5)details.push({key:kit+(i%4===0?'mushrooms':'flowers'),x:px,y:py,h:.5+rand()*.45});}}
  // Sparse verge details follow authored routes; never fill a rectangular world grid.
  for(let j=0;j<d.paths.length;j++)for(let k=1;k<d.paths[j].length;k++){
   const a=d.paths[j][k-1],b=d.paths[j][k],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
   for(let i=0;i<Math.floor(length/2.8);i++){const t=(i+.5)/Math.floor(length/2.8),side=i%2?1:-1,off=widths[j]/2+.7+rand(),x=a[0]+dx*t-dy/length*off*side,y=a[1]+dy*t+dx/length*off*side;if(Math.hypot(x,y)<6||waterBlocked(x,y,.4))continue;details.push({key:kit+(i%5===0?'bush':'flowers'),x,y,h:.45+rand()*.45});}
  }
  // Small verge strokes are ground paint, not obstacle sprites. Keep paths open.
  for(let j=0;j<d.paths.length;j++)for(let k=1;k<d.paths[j].length;k++){
   const a=d.paths[j][k-1],b=d.paths[j][k],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
   for(let i=0;i<Math.floor(length*1.4);i++){const t=rand(),side=rand()<.5?-1:1,off=widths[j]/2+.35+rand()*.9,x=a[0]+dx*t-dy/length*off*side,y=a[1]+dy*t+dx/length*off*side;if(waterBlocked(x,y,.2))continue;groundMarks.push({x,y,s:.07+rand()*.07,a:rand()*2,stone:['crystal','frost','tide','clock'].includes(region)&&rand()<.6,edge:true});}
  }
  for(let i=0;i<520;i++){const x=(rand()-.5)*142,y=(rand()-.5)*142;if(nearRoute(x,y,.25,d.paths,widths)||waterBlocked(x,y,.3))continue;groundMarks.push({x,y,s:.06+rand()*.06,a:rand()*2,stone:['frost','tide'].includes(region)&&rand()<.7,edge:false});}
  return {name:d.name,ground:d.ground,trail:d.trail,water:d.waterColor,fleck:d.fleck,paths:d.paths,pathWidths:widths,terrainAreas:areas,terrainColliders:colliders,dressing:trees,authoredDetails:details,groundMarks,sceneAnchors:scenes,places:scenes,landmarks:[],pools:[],authoredTerrain:true,layoutId:id};
 }
 return Object.freeze({build,definitions,nearRoute});
})();
