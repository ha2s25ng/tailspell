// ------------ DRAWING: watercolor grounds, layered illustration sprites ------------
function ellipse(x,y,rx,ry,fill,alpha=1){ctx.save();ctx.globalAlpha*=alpha;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=fill;ctx.fill();ctx.restore();}
function polygon(points,fill,stroke='#755483',lw=.055){ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.stroke();}}
function line(x1,y1,x2,y2,color,width=.04){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke();}
function star(x,y,r,rot=0,fill='#fff4a0',stroke='#8655aa'){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.beginPath();for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,ra=i%2?r:r*.48;if(i===0)ctx.moveTo(Math.cos(a)*ra,Math.sin(a)*ra);else ctx.lineTo(Math.cos(a)*ra,Math.sin(a)*ra);}ctx.closePath();ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=.09;ctx.lineJoin='round';ctx.fill();ctx.stroke();ctx.restore();}
function flower(x,y,r,color,rot=0){for(let k=0;k<5;k++){let a=k*TAU/5+rot;ellipse(x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.5,r*.43,r*.43,color);}
 ellipse(x,y,r*.3,r*.3,'#ffe17a');}
function drawStorybookSprite(key,x,y,w,h,face=1,alpha=1){
 const frame=NEMO_STORYBOOK_WORLD.frames[key];
 if(!frame)return false;
 const img=sprites[frame.sheet];
 if(!img?.complete||!img.naturalWidth)return true;
 const cw=img.naturalWidth/4,ch=img.naturalHeight/2;
 ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.globalAlpha*=alpha;
 const source=frame.rect??[(frame.frame%4)*cw,Math.floor(frame.frame/4)*ch,cw,ch];
 ctx.drawImage(img,...source,-w/2,-h/2,w,h);
 ctx.restore();return true;
}
function drawStorybookGround(c,map){
 if(map.layeredWorld){NEMO_FOREST_SCENE.ground(ctx,sprites[map.sceneGroundKey],c,SCREEN_W,SCREEN_H);return;}
 const img=sprites[map.arenaTerrain?'arenaGround':'storybookGround'];
 if(!img?.complete||!img.naturalWidth)return;
 const size=12,cw=img.naturalWidth/(map.arenaTerrain?1:3),ch=img.naturalHeight/(map.arenaTerrain?1:3);
 const sx=(map.arenaTerrain?0:map.groundCell%3)*cw+6,sy=(map.arenaTerrain?0:Math.floor(map.groundCell/3))*ch+6;
 // Mirrored repeats join the same source edge and avoid visible tile seams.
 const minX=Math.max(0,Math.floor((c.x-SCREEN_W/2-1)/size));
 const maxX=Math.min(Math.ceil(DATA.world/size),Math.ceil((c.x+SCREEN_W/2+1)/size));
 const minY=Math.max(0,Math.floor((c.y-SCREEN_H/2-1)/size));
 const maxY=Math.min(Math.ceil(DATA.world/size),Math.ceil((c.y+SCREEN_H/2+1)/size));
 for(let x=minX;x<maxX;x++)for(let y=minY;y<maxY;y++){
  ctx.save();ctx.translate(x*size+(x%2?size:0),y*size+(y%2?size:0));ctx.scale(x%2?-1:1,y%2?-1:1);
  ctx.drawImage(img,sx,sy,cw-12,ch-12,0,0,size+.006,size+.006);ctx.restore();
 }
}
function drawRegionTerrain(c,map){
 if(map.authoredTerrain){NEMO_REGION_ART.terrain(ctx,map,WORLD_CENTER,c,SCREEN_W,SCREEN_H,sprites.arenaPaving);return;}
 for(const [index,p] of map.terrainAreas.entries()){
  const x=WORLD_CENTER+p.x,y=WORLD_CENTER+p.y;
  if(!visibleTerrain(x,y,c,Math.max(p.rx,p.ry)+1))continue;
  if(p.kind==='water'){
   ellipse(x,y,p.rx+.55,p.ry+.55,map.trail);ellipse(x,y,p.rx+.22,p.ry+.22,map.fleck);ellipse(x,y,p.rx,p.ry,p.color);
   ctx.save();ctx.strokeStyle='#eefaf0';ctx.globalAlpha=.48;ctx.lineWidth=.045;
   for(let k=0;k<4;k++){const py=y+(k-1.5)*p.ry*.34;ctx.beginPath();ctx.moveTo(x-p.rx*.4+(k%2)*.7,py);ctx.quadraticCurveTo(x,py+.18,x+p.rx*.38,py);ctx.stroke();}ctx.restore();
   continue;
  }
  ctx.save();ctx.fillStyle=p.color;ctx.globalAlpha=p.kind==='grove'?.24:p.kind==='bed'?.44:.35;
  const points=Array.from({length:12},(_,i)=>{const a=i*Math.PI/6,r=1+.09*Math.sin(i*2.3+index);return [x+Math.cos(a)*p.rx*r,y+Math.sin(a)*p.ry*r];});
  ctx.beginPath();ctx.moveTo((points[11][0]+points[0][0])/2,(points[11][1]+points[0][1])/2);
  for(let i=0;i<12;i++){const next=points[(i+1)%12];ctx.quadraticCurveTo(points[i][0],points[i][1],(points[i][0]+next[0])/2,(points[i][1]+next[1])/2);}ctx.closePath();ctx.fill();ctx.restore();
 }
}
function drawStorybookMotes(c,map){
 if(!opts.particles||!['twilight','crystal','astral'].includes(map.region))return;
 const t=reducedMotion.matches?0:(g?.worldClock??0);
 const cell=4;
 for(let x=Math.floor((c.x-SCREEN_W/2)/cell);x<=Math.ceil((c.x+SCREEN_W/2)/cell);x++)
 for(let y=Math.floor((c.y-SCREEN_H/2)/cell);y<=Math.ceil((c.y+SCREEN_H/2)/cell);y++){
  const phase=x*2.37+y*5.17,px=x*cell+Math.sin(phase)*1.4,py=y*cell+Math.cos(phase)*1.3+Math.sin(t*.45+phase)*.18;
  ellipse(px,py,.045,.045,map.region==='astral'?'#ffe5a0':'#c8fff0',.20+.20*(1+Math.sin(t*.7+phase)));
 }
}
function drawWorldProp(prop,player=null){
 const {key,x,y,h,flip=1}=prop;
 if(NEMO_STORYBOOK_WORLD.frames[key]){
  const w=prop.w??h;
  const frame=NEMO_STORYBOOK_WORLD.frames[key],img=sprites[frame.sheet];
  if(!frame.bakedShadow&&img?.complete&&img.naturalWidth){const cw=img.naturalWidth/4,ch=img.naturalHeight/2;NEMO_REGION_ART.propShadow(ctx,key,img,frame.rect??[(frame.frame%4)*cw,Math.floor(frame.frame/4)*ch,cw,ch],x,y,w,h,flip);}
  const covers=player&&player.y<y&&player.y>y-h*(frame.bakedShadow?1:.88)&&Math.abs(player.x-x)<w*(frame.bakedShadow?.5:.35);
  drawStorybookSprite(key,x,y-h*(frame.anchor??.41),w,h,flip,covers?.38:1);return;
 }
 const img=sprites[key];
 if(!img?.complete||!img.naturalWidth)return;
 const w=h*img.naturalWidth/img.naturalHeight;
 NEMO_REGION_ART.propShadow(ctx,key,img,[0,0,img.naturalWidth,img.naturalHeight],x,y,w,h,flip);
 const covers=player&&player.y<y&&player.y>y-h+.25&&Math.abs(player.x-x)<w*.45;
 imageSprite(key,x,y-h*.5,w,h,flip,covers?.38:1);
}
function makeForestPath(width,points){
 const outline=new Path2D(),segments=[];
 const loop=points[0][0]===points.at(-1)[0]&&points[0][1]===points.at(-1)[1];
 const at=i=>loop?points[(i+points.length-1)%(points.length-1)]:points[Math.max(0,Math.min(i,points.length-1))];
 outline.moveTo(...points[0]);
 let minX=points[0][0],maxX=minX,minY=points[0][1],maxY=minY;
 for(let i=0;i<points.length-1;i++){
  const [ax,ay]=at(i),[bx,by]=at(i+1),[px,py]=at(i-1),[nx,ny]=at(i+2);
  const c1x=ax+(bx-px)*.15,c1y=ay+(by-py)*.15,c2x=bx-(nx-ax)*.15,c2y=by-(ny-ay)*.15;
  outline.bezierCurveTo(c1x,c1y,c2x,c2y,bx,by);
  const count=Math.ceil(Math.hypot(bx-ax,by-ay)/1.4);
  let x=ax,y=ay;
  for(let j=1;j<=count;j++){
   const t=j/count,u=1-t;
   const nextX=u**3*ax+3*u*u*t*c1x+3*u*t*t*c2x+t**3*bx;
   const nextY=u**3*ay+3*u*u*t*c1y+3*u*t*t*c2y+t**3*by;
   const dx=nextX-x,dy=nextY-y,length=Math.hypot(dx,dy);
   segments.push({x,y,dx,dy,length,width});
   minX=Math.min(minX,nextX);maxX=Math.max(maxX,nextX);
   minY=Math.min(minY,nextY);maxY=Math.max(maxY,nextY);
   x=nextX;y=nextY;
  }
 }
 if(loop)outline.closePath();
 return {width,outline,segments,minX,maxX,minY,maxY};
}
function isNearForestPath(x,y,pad,sections=PATH_SEGMENTS){
 return sections.some(segment=>{
  const {x:ax,y:ay,dx,dy,length,width}=segment,r=width*.5+pad;
  if(Math.abs(x-ax)>length+r||Math.abs(y-ay)>length+r)return false;
  const t=clamp(((x-ax)*dx+(y-ay)*dy)/(length*length),0,1);
  return (x-ax-t*dx)**2+(y-ay-t*dy)**2<r*r;
 });
}
function drawForestTrails(c,flecks,map){
 if(map?.arenaTerrain)return;
 const left=c.x-SCREEN_W/2-2,right=c.x+SCREEN_W/2+2;
 const top=c.y-SCREEN_H/2-2,bottom=c.y+SCREEN_H/2+2;
 const routes=(map?.paths??FOREST_PATHS).filter(p=>p.minX<right&&p.maxX>left&&p.minY<bottom&&p.maxY>top);
 ctx.save();
 ctx.lineCap='round';ctx.lineJoin='round';
 // Paint each layer across the whole network so junctions have no interior seams.
 for(const [color,scale,margin] of (map?[[map.fleck+'55',1,.38],[map.trail+'bd',1,.19],[map.trail,.89,0]]:[['#c3bb91',1,.38],['#dfc9a4',1,.19],['#ead6b2',.89,0]])){
  ctx.strokeStyle=color;
  for(const {width,outline} of routes){
   ctx.lineWidth=width*(map?.authoredTerrain?.82:map?.storybook?.55:1)*scale+margin;
   ctx.stroke(outline);
  }
 }
 for(const {x,y,s,stone} of flecks){
  if(visibleTerrain(x,y,c,.4))ellipse(x,y,s,s*.54,map?(stone?'#fff2d2':map.fleck):(stone?'#a89470':'#a7815a'),stone?.48:.22);
 }
 ctx.restore();
}
let cachedForestDecor;
const campaignDecorCache=new Map();
function campaignDecor(map,id){
 if(campaignDecorCache.has(id))return campaignDecorCache.get(id);
 if(map.storybook){
  const decor=NEMO_STORYBOOK_WORLD.makeDecor(map,DATA.world,WORLD_CENTER);
  campaignDecorCache.set(id,decor);return decor;
 }
 if(map.cleanGround){
  const rand=hashed(19374+id*893),trees=[...map.dressing],dressing=[],trailFlecks=[],grain=[];
  // Sparse landmarks are readable; cosmetic ground motifs never block movement.
  for(let i=0;i<850;i++){
   const x=rand()*DATA.world,y=rand()*DATA.world;
   if(!isNearForestPath(x,y,.7,map.sections))grain.push({x,y,r:.035+rand()*.055,a:.26});
  }
  for(let x=14;x<DATA.world-10;x+=21)for(let y=14;y<DATA.world-10;y+=23){
   const tx=x+(rand()-.5)*7,ty=y+(rand()-.5)*7;
   if(distance(tx,ty,WORLD_CENTER,WORLD_CENTER)<25||isNearForestPath(tx,ty,2.5,map.sections))continue;
   trees.push({key:rand()<.25?'renewalBlossom':'renewalOak',x:tx,y:ty,h:2.6+rand()*.55,flip:rand()<.5?-1:1});
  }
  for(const {x,y,dx,dy,length,width} of map.sections){
   const t=rand(),offset=(rand()-.5)*width*.6;
   trailFlecks.push({x:x+t*dx-offset*dy/length,y:y+t*dy+offset*dx/length,s:.035,stone:false});
  }
  const decor={map,trees,dressing,trailFlecks,grain};campaignDecorCache.set(id,decor);return decor;
 }
 const rand=hashed(19374+id*893),trees=[],dressing=[],trailFlecks=[],grain=[];
 const smallProps=map.dressing??['flowers','mushroom','bush'];
 for(let i=0;i<6000;i++){
  const x=rand()*DATA.world,y=rand()*DATA.world;
  grain.push({x,y,r:.027+rand()*.09,a:.12+rand()*.24});
  if(i>=760||blockedByTerrain(x,y,.55)||isNearForestPath(x,y,.45,map.sections))continue;
  const key=smallProps[Math.floor(rand()*smallProps.length)];
  if(i%13===0&&distance(x,y,WORLD_CENTER,WORLD_CENTER)>11&&!trees.some(t=>distance(x,y,t.x,t.y)<4)){
   trees.push({key:map.dressing?key:id===1||id===5?'tree_green':map.key,x,y,h:1.65+rand(),s:.85,flip:rand()<.5?-1:1});
  }else dressing.push({key,x,y,h:.26+rand()*.44,flip:rand()<.5?-1:1});
 }
 if(map.dressing){
  // Place region-specific details around the starting clearing as well as off the paths.
  for(let i=0;i<48;i++){
   const angle=rand()*TAU,r=2.1+Math.sqrt(rand())*13;
   const [x,y]=forestPoint(Math.cos(angle)*r,Math.sin(angle)*r);
   const key=smallProps[Math.floor(rand()*smallProps.length)];
   if(!blockedByTerrain(x,y,.64)&&!isNearForestPath(x,y,.48,map.sections)){
    dressing.push({key,x,y,h:.31+rand()*.56,flip:rand()<.5?-1:1});
   }
  }
 }
 for(const {x,y,dx,dy,length,width} of map.sections){
  for(let i=0;i<3;i++){
   const t=rand(),offset=(rand()-.5)*width*.8;
   trailFlecks.push({x:x+t*dx-offset*dy/length,y:y+t*dy+offset*dx/length,s:.026+rand()*.036,stone:i===0});
  }
 }
 const decor={map,trees,dressing,trailFlecks,grain};
 campaignDecorCache.set(id,decor);
 return decor;
}
function visibleTerrain(x,y,c,pad=0){
 return Math.abs(x-c.x)<SCREEN_W/2+pad&&Math.abs(y-c.y)<SCREEN_H/2+pad;
}
function drawWorldGround(c,deco){
 const left=c.x-SCREEN_W/2-1,top=c.y-SCREEN_H/2-1;
 const width=SCREEN_W+2,height=SCREEN_H+2;
 const map=deco.map;
 ctx.fillStyle=map?.ground??'#d9e5bd';ctx.fillRect(left,top,width,height);
 if(map?.storybook){ctx.save();drawStorybookGround(c,map);if(!map.layeredWorld){ctx.globalAlpha=.52;ctx.fillStyle=map.ground;ctx.fillRect(left,top,width,height);}ctx.restore();drawRegionTerrain(c,map);}
 const ground=sprites[map?.texture??'groundFull'];
 if(!map?.cleanGround&&ground?.complete&&ground.naturalWidth){
  ctx.save();if(map)ctx.globalAlpha=map.groundTextureAlpha??.25;
  ctx.drawImage(ground,0,0,DATA.world,DATA.world);ctx.restore();
 }
 if(map){
  for(const p of map.cleanGround?[]:map.landmarks){
   const r=(p.h??3)*1.9;
   if(!visibleTerrain(p.x,p.y,c,r))continue;
   const wash=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
   wash.addColorStop(0,map.fleck+'54');wash.addColorStop(1,map.fleck+'00');
   ctx.fillStyle=wash;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);
  }
  const step=touchDisplay.matches?3:1;
  for(let i=0;i<deco.grain.length;i+=step){
   const p=deco.grain[i];
   if(visibleTerrain(p.x,p.y,c,.2))ellipse(p.x,p.y,p.r,p.r*.42,map.fleck,p.a);
  }
 }
 for(const [relativeX,relativeY,r,color] of map?[]:FOREST_WASHES){
  const [x,y]=forestPoint(relativeX,relativeY);
  if(!visibleTerrain(x,y,c,r))continue;
  const wash=ctx.createRadialGradient(x,y,0,x,y,r);
  wash.addColorStop(0,color);wash.addColorStop(1,'#dce7bd00');
  ctx.fillStyle=wash;ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 drawForestTrails(c,deco.trailFlecks,map);
 if(map?.authoredTerrain)NEMO_REGION_ART.trailTexture(ctx,map,sprites.storybookTrail,map.paths);
 if(map?.authoredTerrain)NEMO_REGION_ART.verges(ctx,map,WORLD_CENTER,c,SCREEN_W,SCREEN_H);
 for(const pond of map?.pools??PONDS){
  if(!visibleTerrain(pond.x,pond.y,c,6))continue;
  const key=pond.key??'pond';
  if(drawStorybookSprite(key,pond.x,pond.y-.21,pond.w,pond.h)){}
  else if(sprites[key]?.naturalWidth)imageSprite(key,pond.x,pond.y-.21,pond.w,pond.h);
  else ellipse(pond.x,pond.y,pond.rx,pond.ry,map?.water??'#8bc0a9');
 }
 for(const prop of deco.dressing){
  if(visibleTerrain(prop.x,prop.y,c,1.5))drawWorldProp(prop);
 }
 if(map?.layeredWorld)for(const prop of deco.trees){
  if(!visibleTerrain(prop.x,prop.y,c,prop.cullRadius??prop.h))continue;
  for(const part of NEMO_FOREST_SCENE.partitions(prop)||[])NEMO_FOREST_SCENE.drawPart(ctx,sprites[part.frame.sheet],part,true);
 }
 if(map?.storybook)drawStorybookMotes(c,map);
 ctx.lineWidth=.10;ctx.strokeStyle=map?.fleck??'#a2b184';ctx.strokeRect(.05,.05,DATA.world-.1,DATA.world-.1);
}
function imageSprite(key,x,y,w,h,face=1,alpha=1){let im=sprites[key];if(!im?.complete||!im.naturalWidth)return;ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.globalAlpha=alpha;ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();}
// Fit the padded source without stretching and keep its baseline at the actor's feet.
function drawEnemyArt(kind,x,baseline,maxWidth,maxHeight,pose){
 if(kind==='endless-thorn-guardian')kind='thorn-guardian';
 const renewed=NEMO_WORLD_RENEWAL_ART.enemies[kind];
 if(renewed){
  const atlas=sprites['renewalEnemy_'+kind],tile=renewed.frame;
  if(atlas?.complete&&atlas.naturalWidth===tile*4&&atlas.naturalHeight===tile){
   const size=Math.max(maxWidth,maxHeight)*1.12;
   ctx.save();ctx.translate(x,baseline);ctx.rotate(pose.lean);ctx.scale(pose.face*pose.widthScale,pose.stretch);ctx.globalAlpha=pose.opacity;
   ctx.drawImage(atlas,pose.cell*tile,0,tile,tile,-size/2,-size*renewed.anchor/tile,size,size);ctx.restore();return;
  }
 }
 if(CAMPAIGN_CREATURE_ART[kind]){
  const atlas=loadCampaignCreature(kind),tile=atlas.naturalWidth/4;
  const direction=Math.max(0,DIRECTIONS.indexOf(pose.direction));
  const size=Math.max(maxWidth,maxHeight)*(pose.boss&&pose.flying?1.34:1.12);
  if(atlas.complete&&tile>0&&Math.abs(atlas.naturalHeight-tile*8)<=8){
   if(kind==='moonwing-queen'&&pose.bodyPivot){
    ctx.save();ctx.translate(x,baseline-maxHeight*.30);ctx.rotate(pose.lean);ctx.globalAlpha=pose.opacity;
    if(pose.flipX)ctx.scale(-1,1);
    ctx.drawImage(atlas,pose.cell*tile,pose.sourceRow*tile,tile,tile,-size*pose.bodyPivot[0],-size*pose.bodyPivot[1],size,size);
    ctx.restore();return;
   }
   ctx.save();
   ctx.translate(x,baseline);ctx.rotate(pose.lean);
   ctx.scale(pose.widthScale,pose.stretch);
   ctx.globalAlpha=pose.opacity;
   ctx.drawImage(atlas,pose.cell*tile,direction*tile,tile,tile,
    -size/2,-size*(pose.flying?98/144:122/144),size,size);
   ctx.restore();
   return;
  }
  if(!sprites['enemy_'+kind]?.naturalWidth){
   ellipse(x,baseline-maxHeight*.46,maxWidth*.23,maxHeight*.34,'#763c78',.72*pose.opacity);
   return;
  }
 }
 const directionAtlas=sprites['enemy_'+kind+'_directions'],tile=ENEMY_DIRECTION_FRAME;
 if(directionAtlas?.complete&&directionAtlas.naturalWidth===tile*5&&directionAtlas.naturalHeight===tile*4){
  const size=Math.max(maxWidth,maxHeight)*1.12;
  ctx.save();
  ctx.translate(x,baseline);ctx.rotate(pose.lean);
  ctx.scale(pose.face*pose.widthScale,pose.stretch);
  ctx.globalAlpha=pose.opacity;
  ctx.drawImage(directionAtlas,DIRECTION_ART_INDEX[pose.direction]*tile,pose.cell*tile,tile,tile,
   -size/2,-size*(pose.flying?98/tile:132/tile),size,size);
  ctx.restore();
  return;
 }
 const baseKey='enemy_'+kind,frameKey=baseKey+'_'+pose.frame;
 const thorn=kind==='endless-thorn-guardian';
 const atlas=sprites[baseKey+'_gait'],F=thorn||kind==='root-boar'?144:FOREST_GAIT_TILES;
 const animated=atlas?.complete&&atlas.naturalWidth===F*4&&atlas.naturalHeight===F;
 const key=sprites[frameKey]?.naturalWidth?frameKey:thorn?'enemy_thorn-guardian':baseKey;
 const im=animated?atlas:sprites[key];
 if(!im?.complete||!im.naturalWidth)return;
 const directional=animated||key!==baseKey||NEW_FOREST_ENEMIES.has(kind)||kind==='thorn-guardian';
 ctx.save();
 ctx.translate(x,baseline);ctx.rotate(pose.lean);ctx.scale((directional?pose.face:1)*pose.widthScale,pose.stretch);
 ctx.globalAlpha=pose.opacity;
 if(animated){
  const size=Math.max(maxWidth,maxHeight)*1.10;
  const anchor=kind==='moth'?.65:thorn||kind==='root-boar'?137/F:91/F;
  ctx.drawImage(im,pose.cell*F,0,F,F,-size/2,-size*anchor,size,size);
 }else{
  const scale=Math.min(maxWidth/im.naturalWidth,maxHeight/im.naturalHeight);
  const width=im.naturalWidth*scale,height=im.naturalHeight*scale;
  ctx.drawImage(im,-width/2,-height,width,height);
 }
 ctx.restore();
}
function drawEnemy(e){
 if(e.dead||!visible(e.x,e.y,e.isBoss?4:3))return;
 const isboss=e.kind==='boss',iselite=Object.hasOwn(DATA.elites,e.kind);
 const art=e.bossDef?.art||e.swarmArt||e.kind,[wd,ht]=ENEMY_ART[art];
 const flying=FLYING_ENEMIES.has(art),clock=g.worldClock;
 const gait=e.gait||0,stride=e.stride??e.phase/TAU;
 const step=Math.sin(stride*TAU*2),breath=Math.sin(clock*3.8+e.phase);
 const attack=e.isBoss?e.action?.type:e.attackState?.type;
 const winding=attack?.endsWith('-warn')||(g.stage&&attack==='spore'),charging=isEnemyCharge(attack);
 const pulse=flying?Math.sin(clock*(art==='moth'?13:8)+e.phase):step;
 const jelly=JELLY_GAITS.has(art),planted=art==='bramble';
 const lift=Math.max(0,Math.sin(stride*TAU));
 const jump=attack==='campaign-leap'?Math.sin(Math.PI*(1-e.attackState.left/(e.attackState.travel||1)))*.72:0;
 const fallbackDirection=e.isBoss&&Number.isFinite(e.action?.aim)?faceFromAngle(e.action.aim):e.moveDirection??faceFromAngle(atan(e.x,e.y,g.player.x,g.player.y));
 const moth=e.isBoss&&art==='moonwing-queen'?NEMO_MOTH_FLIGHT.pose(e,clock,fallbackDirection,reducedMotion.matches):null;
 const bob=moth?moth.bob:(flying?-.16+breath*.045:planted?0:jelly?-lift*.12*gait:Math.min(0,step)*.048*gait)-jump;
 const direction=moth?.direction??fallbackDirection;
 const face=direction.includes('left')?-1:1;
 const lateral=direction==='up'||direction==='down'?0:face;
 const opacity=e.retreat?clamp((e.retreat-clock)/.72,0,1):1;
 const stretch=moth?1:winding?.92:charging?1.035:flying?1+pulse*.036:planted?1+step*.016*gait:jelly?1+(lift-.36)*.14*gait:1+step*.019*gait;
 const widthScale=moth?1:jelly?1-(stretch-1)*.65:flying?1+pulse*.026:1;
 const lean=moth?moth.lean:winding?-.05*lateral:charging?.085*lateral:flying?pulse*.025*lateral:planted?0:step*gait*.028*lateral;
 const beating=flying?Math.floor(clock*(art==='moth'?15:12)+e.phase):Math.floor(stride*4);
 let frame='move-1';
 if(e.flash>0)frame='hit';
 else if((attack&&!charging)||e.attackArtUntil>clock)frame='attack';
 else if(flying?beating%2:gait>.12&&beating%4>=2)frame='move-2';
 const cell=moth?moth.cell:flying||gait>.12?beating%4:0;
 ellipse(e.x,e.y+e.r*.64,e.r*1.03,e.r*.27,'#657c70',.20*opacity);
 drawEnemyArt(e.bossDef?.renderArt||art,e.x,e.y+ht*.30+bob,wd,ht,{frame,direction,face,flying,boss:isboss,stretch,widthScale,lean,opacity,cell,bodyPivot:moth?[moth.pivotX,moth.pivotY]:null,sourceRow:moth?.row,flipX:moth?.flipX});
 if(e.conductor){
  const y=e.y-ht*.72;line(e.x,y+.16,e.x,y-.08,'#536e4b',.055);
  ctx.save();ctx.translate(e.x,y-.03);ctx.rotate(-.42);ellipse(-.10,-.03,.14,.07,'#7baf68');ctx.rotate(.84);ellipse(.10,-.03,.14,.07,'#bdd28b');ctx.restore();
  star(e.x,y-.20,.10,Math.PI/4,'#fff2ba','#a47b48');
 }
 if(e.flash>0)ellipse(e.x,moth?e.y+moth.bob:e.y-ht*.23,e.r*.84,e.r*.68,'#ffffff',e.flash*2.4);
 if(winding||['spore','flower'].includes(attack)){
  const glint=.19+Math.sin(g.worldClock*15)*.045;
  const tone=attack==='thorn-warn'?ENEMY_BOLT_COLORS[THORN_BARRAGES[e.action.phase].color]:null;
  star(e.x,e.y-ht*.86,glint,0,e.action?.color??tone?.[1]??'#fff0b6',tone?.[0]??CAMPAIGN_MONSTERS[e.kind]?.tint??ENDLESS_ENEMIES[e.kind]?.color??'#76526b');

 }
 if(!e.retreat&&!isboss&&!iselite&&e.hp<e.maxHp){
  const ww=.85,yy=e.y-ht*.91;ctx.fillStyle='#654775';ctx.fillRect(e.x-ww/2,yy,ww,.12);ctx.fillStyle='#f7b6c4';ctx.fillRect(e.x-ww/2+.03,yy+.025,(ww-.06)*clamp(e.hp/e.maxHp,0,1),.06);}
}
const NEMO_RAGE_EYES=[[[39,37],[59,37]],[[52,37],[71,36]],[[64,35]],[[73,38]],[]];
function drawRageEyes(view,frame){
 const eyes=view.directional?NEMO_RAGE_EYES[view.row]:NEMO_RAGE_EYES[view.row===0?0:view.row===1?1:4];
 for(const [px,py] of eyes){
  const x=(px/frame-.5)*NEMO_SIZE,y=(py/frame-.5)*NEMO_SIZE;
  ellipse(x,y,.062,.057,'#a92d40',.88);
  ellipse(x+.012,y-.012,.030,.029,'#ff6668');
  ellipse(x+.014,y-.019,.010,.010,'#ffe2c3');
 }
}
function drawLastEmber(p){
 if(p.hp<=0||!getPassive('emberheart')||p.hp>p.maxHp*.5)return;
 const animated=opts.particles&&!reducedMotion.matches;
 const count=animated?6:3;
 ctx.save();
 for(let i=0;i<count;i++){
  const phase=animated?(g.worldClock*.58+i/count)%1:(i+1)/(count+1);
  const side=i%2?1:-1;
  const x=p.x+side*(.22+phase*.24)+Math.sin(phase*5+i)*.10;
  const y=p.y+.08-phase*1.65;
  const radius=.14+phase*.22;
  const smoke=ctx.createRadialGradient(x,y,0,x,y,radius);
  smoke.addColorStop(0,'#e76b65');
  smoke.addColorStop(.46,'#b63748');
  smoke.addColorStop(1,'#96304000');
  ctx.globalAlpha=Math.sin(phase*Math.PI)*.62;
  ctx.fillStyle=smoke;
  ctx.beginPath();
  ctx.ellipse(x,y,radius*.85,radius,side*.25,0,TAU);
  ctx.fill();
 }
 ctx.restore();
}
function drawPlayer(p,revealAlpha=1,accents=true){
 if(!p)return;
 if(accents){drawLastEmber(p);ellipse(p.x,p.y+.29,.46,.14,'#67617a',.16);ellipse(p.x,p.y+.30,.30,.08,'#50425e',.11);}
 const q=motionPose(p),raging=rageActive();
 if(raging&&accents){
  const t=g.worldClock;
  for(let i=0;i<5;i++){
   const a=t*4+i*TAU/5,x=p.x+Math.cos(a)*.77,y=p.y+Math.sin(a)*.28-.28-(i%3)*.18;
   star(x,y,.068+.029*Math.sin(t*8+i),a,'#ffd0a6','#b34658');
  }
 }
 const flash=(p.invuln>0&&Math.floor(p.invuln*13)%2===0?.53:1)*revealAlpha;
 const im=nemoAtlas();
 if(im?.complete && im.naturalWidth){
   const legacy=im===sprites.nemoAnim,body=nemoBodyTransform(p,q,legacy),view=nemoWalkView(q,im);
   ctx.save();
   ctx.translate(p.x,body.footY);
   ctx.rotate(body.lean);
   ctx.scale(body.scaleX*(legacy?1:view.flip),body.scaleY);
   ctx.translate(0,-body.pivot);
   ctx.globalAlpha=flash;
   ctx.imageSmoothingEnabled=true;
   ctx.imageSmoothingQuality='high';
   if(legacy){
     const col=NEMO_PAINTED_COLUMNS[q.dir]??NEMO_PAINTED_COLUMNS.down;
     const F=NEMO_PAINTED_FRAME;
     ctx.drawImage(im,col*F,q.row*F,F,F,-NEMO_SIZE/2,-NEMO_SIZE/2,NEMO_SIZE,NEMO_SIZE);
   }else{
     const F=NEMO_WALK_FRAME;
     const grip=nemoWandPose(q,view);
     if(g.runCharacter!=='dori')drawNemoWand(grip);
     ctx.drawImage(im,view.frame*F,view.row*F,F,F,-NEMO_SIZE/2,-NEMO_SIZE/2,NEMO_SIZE,NEMO_SIZE);
     if(g.runCharacter==='dori')drawDoriToy(grip,im,view);
     if(raging)drawRageEyes(view,F);
   }
   ctx.restore();
 }else imageSprite('nemo',p.x,p.y-.24,2.5*NEMO_ART_SCALE,2.35*NEMO_ART_SCALE,p.face,flash);
 if(p.invuln>0&&accents){
   ctx.strokeStyle='#ffe1a7';ctx.lineWidth=.045;
   ctx.beginPath();ctx.arc(p.x,p.y+NEMO_HURT_Y,NEMO_HURT_RADIUS,0,TAU);ctx.stroke();
 }
}
function drawBone(x,y,golden=false){ctx.save();ctx.translate(x,y);ctx.rotate(-.25);ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#704a85';ctx.lineWidth=.077;ctx.fillStyle=golden?'#fff0b8':'#fff9df';ctx.beginPath();ctx.moveTo(-.19,-.13);ctx.bezierCurveTo(-.31,-.29,-.43,-.17,-.32,-.06);ctx.bezierCurveTo(-.43,.07,-.32,.22,-.19,.14);ctx.lineTo(.19,.14);ctx.bezierCurveTo(.32,.22,.43,.07,.32,-.06);ctx.bezierCurveTo(.43,-.17,.31,-.29,.19,-.13);ctx.closePath();ctx.fill();ctx.stroke();ellipse(0,-.01,.13,.045,'#ffc2d1',.64);star(.01,-.035,.095,0,'#fff7bb','#db92ad');ctx.restore();}
function drawPickup(key,x,y,size){
 const im=sprites[key],scale=size/Math.max(im.naturalWidth,im.naturalHeight);
 imageSprite(key,x,y,im.naturalWidth*scale,im.naturalHeight*scale);
}
const gemArt=new Map(),CRYSTAL_HEIGHTS=[.27,.34,.42];
const crystalGrade=xp=>xp>=8?2:xp>=3?1:0;
function drawCrystal(x,y,xp,scale=1){
 const source=sprites.pickupCrystal;
 if(!source?.naturalWidth)return false;
 const grade=crystalGrade(xp);
 let art=gemArt.get(grade)||source;
 if(grade&&art===source){
  art=document.createElement('canvas');
  art.width=source.naturalWidth;art.height=source.naturalHeight;
  const paint=art.getContext('2d');
  paint.filter=grade===2?'hue-rotate(132deg) saturate(1.45) brightness(1.22)':'hue-rotate(222deg) saturate(1.20) brightness(1.10)';
  paint.drawImage(source,0,0);
  gemArt.set(grade,art);
 }
 const height=CRYSTAL_HEIGHTS[grade]*(touchDisplay.matches?1.26:1)*scale,width=height*source.naturalWidth/source.naturalHeight;
 ctx.drawImage(art,x-width/2,y-height/2,width,height);
 return true;
}
function drawGem(l){
 if(!visible(l.x,l.y,1))return;
 const y=l.kind==='xp'?l.y:l.y+Math.sin(l.phase)*.05;
 const shadow=l.kind==='xp'?CRYSTAL_HEIGHTS[crystalGrade(l.xp)]:.68;
 if(l.pullSpeed>0){
  if(!reducedMotion.matches){
   const tail=Math.min(.9,l.pullSpeed*.022),tx=l.x-l.pullDX*tail,ty=y-l.pullDY*tail;
   line(tx,ty,l.x,y,'#b9a1e9',.095);
   line((tx+l.x)/2,(ty+y)/2,l.x,y,'#f7e6ff',.045);
  }
 }else ellipse(l.x,l.y+shadow*.31,shadow*.32,shadow*.085,'#799f7f',.23);
 if(l.kind==='xp'){
  if(drawCrystal(l.x,y,l.xp))return;
  const grade=crystalGrade(l.xp),h=CRYSTAL_HEIGHTS[grade]*.5;
  const palette=[['#a380da','#78539c'],['#80c8a1','#4f876f'],['#efca72','#9d743e']][grade];
  polygon([[l.x,y-h],[l.x+h*.67,y],[l.x,y+h],[l.x-h*.67,y]],palette[0],palette[1],.04);
 }else if(l.kind==='slotMachine'){
  drawPickup('pickupSlotMachine',l.x,y,1.04);
 }else if(l.kind==='rage'){
  if(sprites.pickupRage?.naturalWidth){drawPickup('pickupRage',l.x,y,.64);return;}
  polygon([[l.x-.12,y-.25],[l.x+.20,y-.18],[l.x+.14,y+.12],[l.x-.17,y+.30],[l.x-.02,y]],'#d75668','#68263e',.045);
 }else if(l.kind==='bone'){
  if(sprites.pickupBone?.naturalWidth)drawPickup('pickupBone',l.x,y,.72);
  else drawBone(l.x,y);
 }else if(l.kind==='snack'){
  if(sprites.ui_heal?.naturalWidth)drawPickup('ui_heal',l.x,y,.72);
  else drawBone(l.x,y,true);
 }else if(RARE_PICKUPS[l.kind]){
  const reward=RARE_PICKUPS[l.kind];
  ellipse(l.x,y,.31,.31,reward.color,.45);
  if(sprites[reward.icon]?.naturalWidth)drawPickup(reward.icon,l.x,y,l.kind==='sweepStar'?.94:.70);
  else if(l.kind==='sweepStar'){
   line(l.x+.04,y-.30,l.x-.08,y+.09,'#725582',.11);
   polygon([[l.x-.13,y-.05],[l.x+.07,y+.015],[l.x+.16,y+.29],[l.x-.32,y+.18]],'#8be1ca','#325966',.05);
  }else star(l.x,y,.22,0,reward.color,'#79526d');
 }else if(l.kind==='coin')drawPickup('pickupGold',l.x,y,.40);
 else imageSprite('fx_coin',l.x,y,.56,.56);
}
const SPELL_EFFECT_PAINT={
 rareStar:['#297773','#86d7c3','#e4fff5'],rareBell:['#7754a4','#c7a9ed','#ffefb4'],
 star:['#ac7858','#f5c78d','#fff0ce','spark'],
 orbit:['#a47a51','#f5d583','#fff3cc','spark'],
 comet:['#b77d67','#f0b980','#fff1ba','spark'],
 moon:['#849f99','#b5ddce','#fff5d9','spark'],
 bubble:['#56749d','#81c3dd','#e8faff','drop'],
 bloom:['#a55e79','#e4a1af','#ffded5','petal'],
 cloud:['#92769d','#d3b9e6','#fff1b9','spark'],
 ribbon:['#a05264','#e38c9b','#ffe0cc','petal'],
 book:['#8c639a','#c5a0d5','#fff0d7','shard'],
 frost:['#507d9e','#8dcce8','#eafaff','shard'],
 feather:['#57775e','#9dbd92','#eff7c9','petal'],
 vortex:['#936394','#d5a5d0','#fff0df','petal'],
 seed:['#647a52','#9db375','#f0e7ae','petal'],
 bell:['#916046','#d3a16b','#fff3bd','spark']
};
const PROJECTILE_SPELLS={star:'star',starShard:'rareStar',bubble:'bubble',fairy:'book',frost:'frost',feather:'feather'};
function drawOrbitPuff(x,y,f,guard=false){
 const progress=1-f,still=reducedMotion.matches;
 ctx.save();ctx.globalAlpha=f;
 const color=guard?'#d5f1d5':'#f5cfdd';
 for(let i=0;i<3;i++){
  const a=i*TAU/3-.6,reach=still?.22:.10+progress*.42;
  ellipse(x+Math.cos(a)*reach,y+Math.sin(a)*reach,.11*f,.095*f,color,.75);
 }
 for(let i=0;i<(opts.particles?4:2);i++){
  const a=i*TAU/4+.35,reach=still?.29:.16+progress*.50;
  const xx=x+Math.cos(a)*reach,yy=y+Math.sin(a)*reach;
  star(xx,yy,.035+.045*f,a,'#fff0b0','#b58368');
 }
 ctx.restore();
}
function spellStamp(id,x,y,size,tilt=0,alpha=1,squash=1){
 const key=id==='orbit'?'orbitToy':id==='cannon'?'cannonProjectile':'spell_'+id;
 const image=sprites[key];if(!image?.complete||!image.naturalWidth)return false;
 ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(1,squash);
 ctx.globalAlpha*=alpha;
 ctx.drawImage(image,-size/2,-size/2,size,size);ctx.restore();return true;
}
function spellTwinkles(id,x,y,spread,f,count=4){
 const [edge,body,light]=SPELL_EFFECT_PAINT[id]||SPELL_EFFECT_PAINT.star;
 const still=reducedMotion.matches,travel=still?.48:1-f;
 ctx.save();ctx.globalAlpha*=Math.min(1,f*1.8);
 for(let i=0;i<(opts.particles?count:2);i++){
  const a=i*TAU/count+.38,reach=spread*(.24+travel*.67);
  const xx=x+Math.cos(a)*reach,yy=y+Math.sin(a)*reach;
  if(i%2)star(xx,yy,.035+.05*f,a,light,edge);
  else ellipse(xx,yy,.045+.025*f,.04+.02*f,body,.85);
 }
 ctx.restore();
}
function drawPaperPlane(x,y,diameter,angle,alpha=1,grade=weaponStage(g?.weapons.book)){
 const stage=grade===true?2:Number(grade)||0,r=diameter*.5;
 const [body,fold,edge,light]=stage===2?['#fff0c8','#e5c78c','#ad8656','#fff9df']:stage===1?['#f3fff0','#b6ddcc','#719b8d','#fbfff3']:['#fff6df','#d8c9e8','#99838c','#fffef2'];
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha*=alpha;ctx.lineJoin='round';
 polygon([[r*.98,0],[-r*.72,-r*.64],[-r*.38,0],[-r*.72,r*.64]],body,edge,.025);
 polygon([[r*.98,0],[-r*.38,0],[-r*.72,r*.64]],fold,edge,.018);line(-r*.38,0,r*.77,0,light,.018);ctx.restore();
}
function drawSpellContact(e,f){
 if(e.spell==='book'){
  spellTwinkles('book',e.x,e.y,.54,f,3);
  drawPaperPlane(e.x,e.y,.20,(1-f)*.35,f);return;
 }
 if(e.spell==='moon'){
  spellTwinkles('moon',e.x,e.y,.45,f,3);return;
 }
 if(e.spell==='orbit'){drawOrbitPuff(e.x,e.y,f);return;}
 const size=e.crit?1.15:1;
 spellTwinkles(e.spell,e.x,e.y,.64*size,f);
 // A small matching motif pops at contact, rather than a generic shard burst.
 const progress=1-f,diameter=(.16+Math.sin(progress*Math.PI)*.13)*size;
 spellStamp(e.spell,e.x,e.y,diameter,progress*.18,Math.min(1,f*2));
}
function drawAwakenedStarDust(s,angle){
 if(!opts.particles||reducedMotion.matches)return;
 const trail=s.trail||[];
 if(s.piercesAll&&trail.length>1){
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  for(const [color,width,alpha]of [['#a886c0',.105,.55],['#fff1ba',.045,.92]]){
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.beginPath();ctx.moveTo(trail[0].x,trail[0].y);
   for(let i=1;i<trail.length;i++)ctx.lineTo(trail[i].x,trail[i].y);
   ctx.stroke();
  }
  ctx.restore();
 }
 for(let i=0;i<trail.length;i++){
  if(s.awakeningStage===1&&i%2)continue;
  const point=trail[i],progress=(i+1)/trail.length,phase=g.worldClock*11+i*1.7;
  const drift=Math.sin(phase)*.11,xx=point.x-Math.sin(angle)*drift,yy=point.y+Math.cos(angle)*drift;
  ctx.save();ctx.globalAlpha=.16+progress*.48;
  star(xx,yy,.025+progress*.040,phase*.25,s.awakeningStage===1?'#d5f7e8':i%2?'#eedcff':'#fff0ad',s.awakeningStage===1?'#77a994':i%2?'#b89bc9':'#d5ac64');
  ctx.restore();
 }
}
const AWAKENING_ART=NEMO_AWAKENING_ART.create({ctx,star,ellipse,line,getStage:id=>weaponStage(g?.weapons[id])});
function drawProjectile(s){
 if(!visible(s.x,s.y,Math.max(1,s.longR||0)))return;
 if(s.kind==='frisbee'){
  const angle=Math.atan2(s.vy,s.vx),art=sprites.spell_moon;
  const still=reducedMotion.matches,spin=still?0:g.worldClock*9;
  ctx.save();ctx.translate(s.x,s.y);ctx.rotate(angle);
  if(opts.particles&&!still){
   // Short curved air streaks, never a range ring or a line across the map.
   ctx.lineCap='round';ctx.lineWidth=.04;
   for(const side of [-1,1]){
    ctx.globalAlpha=.32;ctx.strokeStyle='#bfe2d7';ctx.beginPath();
    ctx.moveTo(-s.longR*.62,side*s.r*.64);
    ctx.quadraticCurveTo(-s.longR*1.15,side*s.r*.98,-s.longR*1.65,side*s.r*.42);
    ctx.stroke();
   }
   ctx.globalAlpha=1;
  }
  ellipse(0,.045,s.longR*.99,s.r*.99,'#a58c99',1);
  // Rotate the face BEFORE flattening it: the rim stays shallow while the motif spins.
  ctx.save();ctx.scale(1,s.r/s.longR);ctx.rotate(spin);
  if(art?.complete&&art.naturalWidth)ctx.drawImage(art,-s.longR,-s.longR,s.longR*2,s.longR*2);
  else ellipse(0,0,s.longR,s.longR,'#c2e0d1',1);
  ctx.restore();
  if(opts.particles&&!still){
   ctx.lineCap='round';
   for(let i=0;i<2;i++){
    const phase=spin+i*Math.PI;
    for(const [tail,alpha] of [[.65,.16],[.32,.28],[0,.78]]){
     ctx.beginPath();ctx.ellipse(0,0,s.longR*1.03,s.r*1.03,0,phase-tail,phase+.82-tail);
     ctx.lineWidth=i?.035:.045;ctx.strokeStyle=i?'#d5caeb':'#fff9df';ctx.globalAlpha=alpha;ctx.stroke();
    }
   }
  }
  ctx.restore();
  if(s.awakened){AWAKENING_ART.trail('moon',s,g.worldClock,still,opts.particles);AWAKENING_ART.trim('moon',s,angle,still?0:g.worldClock);}
  return;
 }
 const id=s.kind==='fairy'?'book':s.kind==='starShard'?'star':s.kind==='bloomPetal'?'bloom':s.kind;
 const awake=(s.awakeningStage??weaponStage(g.weapons[s.weapon]))>0;
 if(awake&&id!=='star')AWAKENING_ART.trail(id,s,g.worldClock,reducedMotion.matches,opts.particles);
 const angle=Math.atan2(s.vy,s.vx),diameter=s.r*2;
 if(s.kind==='star'&&s.awakened)drawAwakenedStarDust(s,angle);
 else if(opts.particles&&!reducedMotion.matches&&s.trail?.length>2){
  const [edge,body,light]=SPELL_EFFECT_PAINT[id]||SPELL_EFFECT_PAINT.star;
  const trail=s.trail;
  for(const i of [0,Math.floor(trail.length/2)]){
   const point=trail[i];ctx.save();ctx.globalAlpha=.22+i/trail.length*.26;
   if(id==='bubble')ellipse(point.x,point.y,.040,.040,body,.6);
   else star(point.x,point.y,.030+i/trail.length*.022,angle,light,edge);
   ctx.restore();
  }
 }
 let tilt=0;
 if(id==='cannon')tilt=reducedMotion.matches?0:(1.3-s.life)*7*Math.sign(s.vx||1);
 else if(id==='feather')tilt=angle+Math.PI/4;
 else if(id==='book')tilt=angle;
 else if(id==='star')tilt=reducedMotion.matches?0:Math.sin(g.worldClock*7)*.10;
 if(id==='book')drawPaperPlane(s.x,s.y,diameter,angle,1,weaponStage(g.weapons.book));
 else if(!spellStamp(id,s.x,s.y,diameter,tilt)){
  // Loading fallback stays centered on the same collision radius.
  star(s.x,s.y,s.r*.88,angle,'#fff0c5','#a47a69');
 }
 if(s.kind==='star'&&s.awakened){
  star(s.x,s.y,s.r*.32,angle,'#fff4cc','#d5ad69');
 }
 if(awake)AWAKENING_ART.trim(id,s,angle,reducedMotion.matches?0:g.worldClock);
 const evolved=g.weapons[s.weapon]?.evo!==null&&g.weapons[s.weapon]?.evo!==undefined;
 if(evolved&&opts.particles){
  const [edge,body,light]=SPELL_EFFECT_PAINT[id]||SPELL_EFFECT_PAINT.star;
  ctx.save();ctx.globalAlpha=.8;
  star(s.x-Math.cos(angle)*s.r*.62,s.y-Math.sin(angle)*s.r*.62,.055,0,s.kind==='starShard'?'#c6ecdc':light,edge);
  ctx.restore();
 }
}
function drawBookFamiliar(){
 const f=g.bookFamiliar;if(!f||!visible(f.x,f.y,1))return;
 drawPaperPlane(f.x,f.y,.64,f.artAngle??-.35,1,true);
 if(opts.particles&&!reducedMotion.matches)spellTwinkles('book',f.x,f.y,.38,.55,3);
}
function drawPickupSweep(e){
 const elapsed=e.max-e.life, still=reducedMotion.matches;
 const progress=clamp(elapsed/e.travel,0,1);
 ctx.save();
 if(!still&&progress<1){
  const r=Math.max(.10,e.radius*progress);
  ctx.globalAlpha=.75*(1-progress**2);
  ctx.lineCap='round';
  for(let i=0;i<5;i++){
   const heading=i*TAU/5+progress*.50;
   ctx.beginPath();
   ctx.arc(e.x,e.y,r,heading,heading+.89);
   ctx.lineWidth=.20;
   ctx.strokeStyle='#327d81';
   ctx.stroke();
   ctx.lineWidth=.08;
   ctx.strokeStyle='#d5fff1';
   ctx.stroke();
  }
 }
 const lift=still?0:progress*.63;
 imageSprite('pickupBroom',e.x,e.y-.98-lift,1.08,1.08,1,1-progress);
 for(const spot of e.targets){
  const dissipate=(elapsed-(still?0:spot.at))/e.fade;
  if(dissipate<0||dissipate>=1)continue;
  ctx.globalAlpha=(1-dissipate)*.85;
  const extent=spot.r*(still?1:.6+dissipate*.9);
  ellipse(spot.x,spot.y,extent,extent*.60,'#b7efdf',.48);
  if(!still&&opts.particles){
   for(let i=0;i<3;i++){
    const angle=spot.phase+i*TAU/3;
    const x=spot.x+Math.cos(angle)*extent;
    const y=spot.y+Math.sin(angle)*extent-dissipate*.26;
    ellipse(x,y,.08,.055,i===0?'#fff0b5':'#ecfff5');
   }
  }
 }
 ctx.restore();
}
function drawEffects(){for(const e of g.effects){if(e.kind==='event')continue;const f=clamp(e.life/e.max,0,1);
 ctx.save();ctx.globalAlpha=f;
 if(e.kind==='gearPowerSurge'){
  const p=g.player;for(let i=0;i<4;i++){const phase=g.worldClock*2.4+i*TAU/4;spellStamp('star',p.x+Math.cos(phase)*.5,p.y-.4-Math.sin(phase)*.35,.11,phase,.5+.3*Math.sin(phase));}
 }else if(e.kind==='gearProc'){
  imageSprite('equipment_'+e.art,e.x,e.y-.6-(1-f)*.45,.9,.9,1,f);
 }else if(e.kind==='flowerBurst'&&e.garden){
  drawSeedGardenBloom(e,f);
 }else if(e.kind==='stageBloom'||e.kind==='flowerBurst'){
  AWAKENING_ART.bloom(e.spell,e.x,e.y,e.r,f,reducedMotion.matches,opts.particles);
  if(e.kind==='stageBloom')spellStamp(e.spell,e.x,e.y-.35,.38+.18*f,0,f);
 }else if(e.kind==='cannonBlast'){
  const progress=1-f;
  if(progress<.30){
   ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle||0);
   const squash=progress/.30;
   imageSprite('cannonProjectile',0,0,.52*(1-.48*squash),.52*(1+.32*squash),1,1-squash);
   ctx.restore();
  }
  const spread=reducedMotion.matches?.72:.34+Math.sin(Math.min(1,progress*1.7)*Math.PI/2)*.66;
  ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.r*spread,e.r*spread);
  ctx.globalAlpha=Math.min(1,progress*9)*f;
  // A transient paw-shaped puff, never a persistent range circle.
  ellipse(0,.18,.40,.31,'#a25169',.68);
  ellipse(0,.14,.34,.25,'#ffe7ce',.95);
  for(const [x,y,tilt] of [[-.48,-.15,-.4],[-.19,-.48,-.18],[.19,-.48,.18],[.48,-.15,.4]]){
   ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
   ellipse(0,0,.16,.21,'#a25169',.68);ellipse(0,-.02,.12,.16,'#fff2d8',.95);ctx.restore();
  }
  ctx.restore();
  if(!reducedMotion.matches)for(let i=0;i<6;i++){
   const a=i*TAU/6,reach=e.r*(.25+progress*.72);
   ellipse(e.x+Math.cos(a)*reach,e.y+Math.sin(a)*reach,.07*f,.07*f,i%2?'#f7b7c6':'#fff1ce');
  }
 }else if(e.kind==='orbitBlock'){
  drawOrbitPuff(e.x,e.y,f,true);
 }else if(e.kind==='pickupSweep'){
  ctx.globalAlpha=1;
  drawPickupSweep(e);
 }else if(e.kind==='healingPickup'){
  const p=g.player,rise=reducedMotion.matches?0:(1-f)*.78;
  for(const [dx,dy,size] of [[.78,-.67,.18],[-.65,-.38,.13],[.37,-1.10,.10]]){
   const x=p.x+dx,y=p.y+dy-rise;
   ctx.lineCap='round';
   for(const [color,width] of [['#47694a',.088],['#ebffc1',.054]]){
    line(x-size,y,x+size,y,color,width);
    line(x,y-size,x,y+size,color,width);
   }
  }
 }else if(e.kind==='awakeningPuff'){AWAKENING_ART.bloom(e.spell,e.x,e.y,e.r,f,reducedMotion.matches,opts.particles);}
 else if(e.kind==='spellContact'){
  drawSpellContact(e,f);
 }else if(e.kind==='bossRecover'){
  const y=e.y-(1-f)*.57;
  line(e.x-.18,y,e.x+.18,y,'#bdf3a4',.075);line(e.x,y-.18,e.x,y+.18,'#bdf3a4',.075);
 }else if(e.kind==='shellSpark'){
  star(e.x-.23,e.y-.08,.16,0,'#fff4ad','#8b6d43');
  star(e.x+.16,e.y+.10,.10,0,'#e5edbc','#728354');
 }else if(e.kind==='xpSwoosh'){
  const t=1-f,curve=t*t*(3-2*t),x=e.x+(e.ex-e.x)*curve,y=e.y+(e.ey-e.y)*curve;
  line(e.x+(e.ex-e.x)*Math.max(0,curve-.16),e.y+(e.ey-e.y)*Math.max(0,curve-.16),x,y,'#e9d7ff',.10);
  if(!drawCrystal(x,y,e.xp,.8))polygon([[x,y-.20],[x+.14,y],[x,y+.20],[x-.14,y]],'#b58cf8','#654581',.048);
 }else if(e.kind==='cometWarn'){
  const drop=3.6*f**1.35;
  star(e.x,e.y,.14,0,'#ffe7ae','#ad794d');
  line(e.x-.30,e.y-drop-.80,e.x,e.y-drop,'#eab46f',.18);
  imageSprite('ui_comet',e.x,e.y-drop,.70+.17*(1-f),.70+.17*(1-f),1,Math.min(1,f+.37));
 }
 else if(e.kind==='wandGlow'){ellipse(e.x,e.y,.32,.32,'#f6c9ee',.56*f);star(e.x,e.y,.18,0,'#fff5ac','#a469b5');}
else if(e.kind==='wandLink'){const dx=e.ex-e.x,dy=e.ey-e.y;ctx.strokeStyle=e.color;ctx.lineWidth=.10*f+.025;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.quadraticCurveTo(e.x+dx*.47-dy*.065,e.y+dy*.47+dx*.065,e.ex,e.ey);ctx.stroke();star(e.x,e.y,.17,g.worldClock*5,'#fff5bc','#a06cc3');}
 else if(e.kind==='thunder'){
  const x=e.x,y=e.y,lean=e.lean;
  spellStamp('cloud',x+lean,y-3.1,.72,0,Math.min(1,f*2));
  ctx.globalAlpha=Math.min(1,f*1.65);
  ctx.beginPath();ctx.moveTo(x+lean,y-3.10);ctx.lineTo(x-.31,y-1.95);
  ctx.lineTo(x+.31,y-1.65);ctx.lineTo(x-.12,y-.86);ctx.lineTo(x+.13,y-.72);ctx.lineTo(x,y);
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const [color,width] of e.awakened&&weaponStage(g.weapons.cloud)===1?[['#5b958e',.28],['#b8ebd2',.17],['#f2ffdf',.07]]:e.awakened?[['#76529c',.30],['#ffe397',.19],['#fffdf0',.085]]:[['#ac82bd',.23],['#f4c973',.14],['#fff9d1',.065]]){
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  line(x-.31,y-1.95,x-.74,y-1.37,'#ca91d0',.086);
  line(x+.31,y-1.65,x+.68,y-1.21,'#f4d4dd',.058);
  spellTwinkles('cloud',x,y,.64,f,5);
 }
 else if(e.kind==='fairyLightning'){
  const dx=e.ex-e.x,dy=e.ey-e.y,length=Math.hypot(dx,dy)||1;
  const px=-dy/length,py=dx/length;
  const points=[[e.x,e.y],[e.x+dx*.33+px*.19,e.y+dy*.33+py*.19],[e.x+dx*.65-px*.18,e.y+dy*.65-py*.18],[e.ex,e.ey]];
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[ex,ey]=points[i];
   line(x,y,ex,ey,'#744bbb',.17*f+.055);
   line(x,y,ex,ey,'#f0dbff',.064);
  }
  spellStamp('cloud',e.ex,e.ey,.30,0,Math.min(1,f*2));
 }
 else if(e.kind==='emberFlight'){
  const t=1-f,x=e.x+(e.ex-e.x)*t,y=e.y+(e.ey-e.y)*t-.58*Math.sin(Math.PI*t);
  spellStamp('comet',x,y,.34,-.4,1);
 }
 else if(e.kind==='rareBloom'){
  const orbit=e.palette==='orbit',[edge,fill]=orbit?['#62509c','#efd8ff']:['#b25956','#ffe38e'];
  const r=e.r*(reducedMotion.matches?1:1-.58*f);
  for(let i=0;i<(orbit?7:4);i++){
   const a=i*TAU/(orbit?7:4);
   if(orbit)drawOrbitToy(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,.17+.20*f,a*.10);
   else spellStamp('comet',e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,.17+.20*f,a*.12,f);
  }
  if(orbit)drawOrbitToy(e.x,e.y,.36+.36*f,0);
  else spellStamp('comet',e.x,e.y,.36+.36*f,0,f);
 }
 else if(e.kind==='starSplit'){
  const [edge,body,light]=SPELL_EFFECT_PAINT.rareStar;
  for(const offset of [-.48,.48]){
   const a=e.angle+offset,length=reducedMotion.matches?.38:.35+(1-f)*.42;
   const x=e.x+Math.cos(a)*length,y=e.y+Math.sin(a)*length;
   line(e.x,e.y,x,y,body,.085);
   spellStamp('star',x,y,.24,0,f);
   star(x-.06,y+.06,.045,0,'#c8eddd','#649888');
  }
 }
 else if(e.kind==='bellWave'){
  const progress=clamp((e.max-e.life)/.48,0,1),r=e.r*(reducedMotion.matches?1:1-.64*(1-progress)**2.8);
  const visibility=clamp(e.life/.20,0,1);
  const [edge,body,light]=SPELL_EFFECT_PAINT[e.echo?'rareBell':'bell'];
  ctx.globalAlpha=visibility;
  ctx.shadowColor='#806278';ctx.shadowBlur=2;
  for(let i=0;i<8;i++){
   const a=i*TAU/8+(e.echo?TAU/16:0),x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;
   if(i%2===0)spellStamp('bell',x,y,.45+.10*f,.12*Math.sin(a+progress*3));
   else{
    ellipse(x,y,.092,.065,edge,.95);
    ellipse(x,y,.069,.043,light);
    for(const [color,width] of [[edge,.082],[light,.047]]){
     line(x+.05,y,x+.05,y-.24,color,width);
     line(x+.05,y-.24,x+.18,y-.17,color,width);
    }
   }
  }
  spellStamp('bell',e.x,e.y-.88,.88,reducedMotion.matches?0:Math.sin(progress*13)*.18);
 }
 else if(e.kind==='seedPlace'||e.kind==='seedBurst'){
  const r=e.r*(e.kind==='seedBurst'?(1-.45*f):.40);
  for(let i=0;i<6;i++){
   const a=i*TAU/6+g.worldClock,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;
   ctx.save();ctx.translate(x,y);ctx.rotate(a);
   ellipse(0,0,.15,.057,i%2?'#afc983':'#e8adbd',.92);
   ctx.restore();
   if(e.kind==='seedBurst'&&i%2===0)spellStamp('bloom',x,y,.22,0,f);
  }
 }
 else if(e.kind==='bubbleBoom'||e.kind==='bubblePop'){
  const r=e.r*(.36+.54*(1-f));
  for(let i=0;i<6;i++){
   const a=i*TAU/6,reach=r*(i%2?.78:1),x=e.x+Math.cos(a)*reach,y=e.y+Math.sin(a)*reach;
   const size=.07+.085*f;
   spellStamp('bubble',x,y,size*2,0,f);
  }
 }
 else if(e.kind==='cometImpact'||e.kind==='frostBurst'){
  const frost=e.kind==='frostBurst';
  const radius=e.r*(.29+.62*(1-f));
  for(let i=0;i<7;i++){
   const a=i*TAU/7,reach=radius*(i%2?.76:1);
   const x=e.x+Math.cos(a)*reach,y=e.y+Math.sin(a)*reach;
   spellStamp(frost?'frost':'comet',x,y,.18+.16*f,a*.12,f);
  }
 }
 else if(e.kind==='ribbon'){
  const arc=Math.min(TAU-.30,e.arc),parts=e.arc===TAU?3:2;
  const center=e.angle-arc*.50,r=e.r*(reducedMotion.matches?1:.71+.29*(1-f**2.4));
  for(let i=0;i<parts;i++){
   const start=center+arc*i/parts+.07,end=center+arc*(i+1)/parts-.07;
   ctx.beginPath();ctx.arc(e.x,e.y,r,start,end);
   ctx.lineCap='round';ctx.strokeStyle=e.awakened?(weaponStage(g.weapons.ribbon)===1?'#618f86':'#87609b'):'#a9576b';ctx.lineWidth=.17*f+.045;ctx.stroke();
   ctx.strokeStyle=e.awakened?(weaponStage(g.weapons.ribbon)===1?'#cfeddf':e.echo?'#f7dfaa':'#f8cae3'):'#ffc1bc';ctx.lineWidth=.11*f+.023;ctx.stroke();
   if(e.awakened){ctx.strokeStyle='#fff5d8';ctx.lineWidth=.035;ctx.stroke();}
   const x=e.x+Math.cos(end)*r,y=e.y+Math.sin(end)*r;
   spellStamp('ribbon',x,y,.36, end+Math.PI/2,f);
  }
 }
 if(e.awakened&&e.kind!=='flowerBurst')AWAKENING_ART.bloom(e.kind==='bellWave'?'bell':e.kind==='cannonBlast'?'cannon':e.kind==='frostBurst'?'frost':e.kind==='cometImpact'?'comet':e.kind==='thunder'?'cloud':e.kind==='bubblePop'?'bubble':e.kind==='rareBloom'?'orbit':'ribbon',e.x,e.y,e.r??.65,f,reducedMotion.matches,opts.particles);
 ctx.restore();}}
function drawCometEmbers(z,t){
 const fade=clamp(z.remain/.42,0,1);
 ctx.save();
 ctx.globalAlpha=fade;
 for(let i=0;i<8;i++){
  const angle=i*2.39996+z.id*.47,reach=z.r*Math.sqrt((i+.35)/8)*.85;
  const x=z.x+Math.cos(angle)*reach,y=z.y+Math.sin(angle)*reach;
  const phase=(t*(1.03+i%3*.16)+i*.293)%1;
  const flame=.15+(.095+.035*(i%3))*Math.sin(Math.PI*phase);
  const lean=Math.sin(t*6+i)*flame*.28;
  ellipse(x,y+.025,flame*.63,flame*.20,'#b3774f',.33);
  ctx.beginPath();ctx.moveTo(x-flame*.54,y);
  ctx.quadraticCurveTo(x-flame*.68,y-flame*.34,x+lean,y-flame*1.35);
  ctx.quadraticCurveTo(x+flame*.16,y-flame*.68,x+flame*.34,y-flame*.84);
  ctx.quadraticCurveTo(x+flame*.82,y-flame*.16,x+flame*.48,y);
  ctx.closePath();ctx.fillStyle=i%2?'#eb9361':'#d77a55';ctx.fill();
  ellipse(x+.018,y-flame*.18,flame*.22,flame*.38,'#ffe3a0',.92);
  const rise=phase*.49;
  ellipse(x+lean*phase*1.5,y-rise-flame*.7,.024,.029,'#f7bf74',.75*(1-phase));
 }
 ctx.restore();
}
function drawSeedGardenBloom(e,f){
 const progress=1-f,still=reducedMotion.matches;
 const size=e.r*(still?.90:.60+.30*Math.sin(Math.min(1,progress*3)*Math.PI/2));
 const turn=still?0:progress*.22;
 ctx.save();ctx.translate(e.x,e.y);ctx.globalAlpha*=Math.min(1,f*3);
 // One full blossom opens inside the real hit radius, with a few drifting petals.
 for(let i=0;i<6;i++){
  const a=i*TAU/6+turn-Math.PI/2;
  ctx.save();ctx.rotate(a);ctx.beginPath();ctx.moveTo(size*.10,0);
  ctx.bezierCurveTo(size*.30,-size*.42,size*.80,-size*.36,size*.94,0);
  ctx.bezierCurveTo(size*.80,size*.36,size*.30,size*.42,size*.10,0);ctx.closePath();
  ctx.fillStyle=i%2?'#ffe7ee':'#f6c2df';ctx.fill();ctx.strokeStyle='#ad7297';ctx.lineWidth=.045;ctx.stroke();
  ctx.beginPath();ctx.moveTo(size*.31,-size*.03);ctx.bezierCurveTo(size*.47,-size*.14,size*.66,-size*.16,size*.77,-size*.025);
  ctx.strokeStyle='#fff8e7';ctx.lineWidth=.035;ctx.stroke();ctx.restore();
 }
 ellipse(0,0,size*.25,size*.25,'#ad805d');ellipse(0,-size*.02,size*.21,size*.21,'#ffe9a3');
 for(let i=0;i<5;i++){const a=i*TAU/5;ellipse(Math.cos(a)*size*.10,Math.sin(a)*size*.10-size*.02,size*.025,size*.025,'#cf9957');}
 if(opts.particles&&!still)for(let i=0;i<6;i++){
  const a=i*TAU/6+.3,reach=e.r*(.35+progress*.50);
  ctx.save();ctx.translate(Math.cos(a)*reach,Math.sin(a)*reach);ctx.rotate(a+progress);
  ellipse(0,0,e.r*.10*f,e.r*.045*f,'#fff0dc',.85);ctx.restore();
 }
 ctx.restore();
}
function drawZone(z){
 if(!visible(z.x,z.y,z.r+1))return;
 if(z.kind==='seedBud'){
  const growth=clamp(1-z.remain/z.growTime,0,1),t=reducedMotion.matches?0:g.worldClock;
  // A planted bud grows into a visible flower, rather than a damage-radius disc.
  ellipse(z.x,z.y+.08,.36+growth*.20,.13+growth*.06,'#5b6f43',.28);
  for(let i=0;i<3;i++){
   const a=i*TAU/3+t*.35,reach=.23+growth*.14;
   AWAKENING_ART.flower(z.x+Math.cos(a)*reach,z.y+Math.sin(a)*reach,.13+growth*.13,t,.85);
  }
  const stem=.28+growth*.40;line(z.x,z.y,z.x,z.y-stem,'#6e9b55',.09);
  ctx.save();ctx.translate(z.x,z.y-stem);ctx.rotate(Math.sin(t*3+z.id)*.07);
  ellipse(-.12,0,.18+growth*.12,.27+growth*.19,'#b9799f');
  ellipse(.12,0,.18+growth*.12,.27+growth*.19,'#b9799f');
  ellipse(-.10,-.03,.16+growth*.10,.25+growth*.16,'#e9a9d2');
  ellipse(.10,-.03,.16+growth*.10,.25+growth*.16,'#f9d7df');
  ellipse(0,-.09,.14+growth*.10,.28+growth*.16,'#fff0bc');ctx.restore();return;
 }
 const comet=z.kind==='comet',t=g.worldClock,count=z.kind==='flowerTrail'?6:12;
 if(comet&&z.weapon==='comet'){drawCometEmbers(z,t);return;}
 if(z.kind==='bloom'&&z.petal)AWAKENING_ART.flower(z.x,z.y,.32,reducedMotion.matches?0:t,clamp(z.remain/.45,0,1));
 for(let k=0;k<count;k++){
  const a=k*2.39996+z.id*.47,r=z.r*Math.sqrt((k+.5)/count)*.83;
  const x=z.x+Math.cos(a)*r,y=z.y+Math.sin(a)*r;
  if(comet)star(x,y,.11+.045*Math.sin(t*4+k),t*.8+a,'#fff0b1','#e7b778');
  else{
   ellipse(x,y+.04,.21,.09,'#dba2bc',.25);
   spellStamp('bloom',x,y,.34+(k%3)*.055,reducedMotion.matches?0:Math.sin(t*2+k)*.12,clamp(z.remain/.45,0,1));
  }
 }
}
function drawWeaponFields(){
 const p=g.player,t=g.worldClock;
 if(g.weapons.vortex){
  const w=g.weapons.vortex,r=vortexReach(w),awake=awakened('vortex');
  for(let k=0;k<9;k++){
   const a=t*2.05+k*2.39996,reach=r*(.31+(k%5)*.13);
   const x=p.x+Math.cos(a)*reach,y=p.y+Math.sin(a)*reach;
   ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2);
   ellipse(-.12,0,.22,.055,k%2?'#e9c9ed':'#f9d8e5',.68);
   ctx.restore();spellStamp('vortex',x,y,awake?.38:.31,reducedMotion.matches?0:Math.sin(t*2+k)*.15,.78);
   if(awake&&k%3===0)AWAKENING_ART.flower(x,y,.13,reducedMotion.matches?0:t,.88);
  }
  for(const satellite of vortexSatellites(w)){
   for(let i=0;i<4;i++){const a=t*2.4+i*TAU/4,x=satellite.x+Math.cos(a)*satellite.r*.55,y=satellite.y+Math.sin(a)*satellite.r*.55;spellStamp('vortex',x,y,.54,reducedMotion.matches?0:a,.9);}
   AWAKENING_ART.flower(satellite.x,satellite.y,.20,reducedMotion.matches?0:t,.9);
  }
 }
 if(g.weapons.cloud){
  const flashing=(g.weapons.cloud.cloudFlashUntil||0)>t;
  for(let i=0;i<(fullyAwakened('cloud')?3:1);i++){const cloud=cloudPosition(p,i);if(sprites.cloudFamiliar?.naturalWidth)drawPickup('cloudFamiliar',cloud.x,cloud.y,fullyAwakened('cloud')?(flashing?1.12:1.02):flashing?1.23:1.12);}
 }
 for(const z of g.traps){if(!visible(z.x,z.y,2))continue;
  ellipse(z.x,z.y+.10,.24,.085,'#557857',.29);
  spellStamp('seed',z.x,z.y-.025,z.mini?.39:.62,reducedMotion.matches?0:Math.sin(t*2+z.x)*.08,z.armed>0?.70:1);
 }
}
function drawOrbitToy(x,y,diameter,tilt=0,squash=1){
 ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(1,squash);
 if(sprites.orbitToy?.naturalWidth)imageSprite('orbitToy',0,0,diameter,diameter,1,ctx.globalAlpha);
 else{
  star(0,0,diameter*.48,0,'#ffe4a0','#aa7957');
  ellipse(-diameter*.10,0,diameter*.022,diameter*.030,'#6c4c40');
  ellipse(diameter*.10,0,diameter*.022,diameter*.030,'#6c4c40');
 }
 ctx.restore();
}
function drawOrbit(){
 const w=g.weapons.orbit;if(!w)return;
 const n=projectileCount('orbit',w),r=weaponReach('orbit',w),still=reducedMotion.matches;
 for(let i=0;i<n;i++){
  const {x,y}=orbitPosition(g.player,w,i,n,r);
  const angle=(w.angle||0)+TAU*i/n;
  const reach=r*(w.evo===0?(i%2?1.47:.80):1);
  if(opts.particles&&!still&&!w.orbitWand){
   // Separate twinkles follow the actual path; no orbit ring or long streak.
   for(let k=1;k<=2;k++){
    const a=angle-k*.13,xx=g.player.x+Math.cos(a)*reach,yy=g.player.y+Math.sin(a)*reach;
    ctx.save();ctx.globalAlpha=k===1?.55:.28;
    star(xx,yy,k===1?.055:.035,a,k===1?'#f9d5e2':'#fff0b6','#b58a82');ctx.restore();
   }
  }
  const pop=Math.max(0,((w.popUntil?.[i]||0)-g.worldClock)/.14);
  const tilt=still?0:Math.sin(g.worldClock*3+i*1.7)*.16;
  // The center and diameter agree with the unchanged .28 contact radius.
  drawOrbitToy(x,y,.56,tilt,still?1:1-Math.sin(pop*Math.PI)*.13);
  if(awakened('orbit'))AWAKENING_ART.trim('orbit',{x,y,r:.28},0,still?0:g.worldClock);
  if(w.evo!==null){
   const tint=w.evo===1?'#d8f0df':'#f6d5e5';
   ctx.save();ctx.globalAlpha=.85;
   star(x+.16,y-.23,.065,0,tint,'#b28a8f');ctx.restore();
  }
 }
}
const ENEMY_BOLT_COLORS={
 normal:['#421b31','#f54348','#fff1b6'],
 fan:['#421a29','#ff6038','#fff2c5'],
 ring:['#41152c','#ec3d64','#ffe4bd'],
 spiral:['#321532','#ed4f85','#fff0c7'],
 moth:['#39242c','#f57928','#fff1ae'],
 shard:['#193746','#35b7aa','#fff1bd'],
 petal:['#36204f','#ab72e4','#fff1e9'],
 'thorn-wall':['#49273d','#b95673','#fff0bd'],
 'thorn-pincer':['#4c301f','#cf8047','#fff0c8'],
 'thorn-crown':['#362349','#9d69d2','#fff1eb']
};
Object.assign(ENEMY_BOLT_COLORS,CAMPAIGN_MONSTER_BOLT_COLORS);
function drawEnemyBullet(b){
 if(!visible(b.x,b.y,1))return;
 const [rim,core,highlight]=ENEMY_BOLT_COLORS[b.pattern]||ENEMY_BOLT_COLORS.normal;
 ctx.save();
 ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));ctx.scale(b.r,b.r);
 // The darkest edge follows the exact projectile collider and all highlights stay inside it.
 ellipse(0,0,1,1,rim);
 ellipse(0,0,.73,.73,core);
 ctx.beginPath();ctx.moveTo(.57,0);
 ctx.quadraticCurveTo(-.07,-.56,-.41,-.31);
 ctx.quadraticCurveTo(-.52,0,-.25,.25);
 ctx.quadraticCurveTo(.03,.28,.57,0);
 ctx.closePath();ctx.fillStyle=highlight;ctx.fill();
 ctx.restore();
}
function drawForestFrenzy(){
 if(!forestFrenzied())return;
 const t=g.worldClock,p=g.player,c=g.camera;
 const fade=clamp(Math.min((t-g.frenzyStarts)/.58,(g.frenzyUntil-t)/.82),0,1);
 const veil=ctx.createRadialGradient(p.x,p.y,1.6,p.x,p.y,SCREEN_W*.62);
 veil.addColorStop(0,'#29203942');
 veil.addColorStop(.46,'#29203972');
 veil.addColorStop(1,'#201732b0');
 ctx.save();ctx.globalAlpha=fade;
 ctx.fillStyle=veil;
 ctx.fillRect(c.x-SCREEN_W/2-1,c.y-SCREEN_H/2-1,SCREEN_W+2,SCREEN_H+2);
 ctx.restore();
}
function drawOffscreenBoss(){
 const boss=g.boss,camera=g.camera;
 if(!boss||boss.dead||visible(boss.x,boss.y,0))return;
 const dx=boss.x-camera.x,dy=boss.y-camera.y;
 const scale=Math.min((SCREEN_W*.5-1)/Math.abs(dx),(SCREEN_H*.5-1.7)/Math.abs(dy));
 const x=camera.x+dx*scale,y=camera.y+dy*scale;
 ctx.save();
 ctx.translate(x,y);
 ctx.rotate(Math.atan2(dy,dx));
 ellipse(0,0,.42,.42,'#3b2747',.94);
 polygon([[.25,0],[-.15,-.19],[-.15,.19]],'#ffdd89',null);
 ctx.restore();
}
const PLAYER_REVEAL_EFFECTS=new Set(['flowerBurst','stageBloom','cometImpact','cannonBlast','rareBloom']);
function drawBattle(){
 if(!g)return;
 const hit=Math.max(0,g.player.hurtTimer||0);
 const shake=screen==='playing'&&opts.shake&&!reducedMotion.matches?Math.min(5,hit*22):0;
 ctx.save();
 ctx.translate(VW/2-g.camera.x*PPU+Math.sin(hit*89)*shake,VH/2-g.camera.y*PPU+Math.cos(hit*74)*shake*.65);
 ctx.scale(PPU,VH/SCREEN_H);
 drawWorldGround(g.camera,g.deco);

 for(const z of g.zones)if(z.kind!=='seedBud')drawZone(z);
 drawWeaponFields();
 for(const l of g.loot)drawGem(l);
 const props=[...(g.map?.structures??STRUCTURES),...g.deco.trees].filter(prop=>visibleTerrain(prop.x,prop.y,g.camera,prop.cullRadius??prop.h));
 // Ground stones must never cover a monster, projectile or pickup.
 // This pass belongs below loot/zone passes; see drawWorldGround.
 const actors=g.enemies.filter(e=>!e.dead&&visible(e.x,e.y,e.isBoss?4:3)).map(e=>({y:e.y+(g.map.layeredWorld?(ENEMY_ART[e.bossDef?.art||e.swarmArt||e.kind]?.[1]??0)*.30:0),enemy:e}));
 actors.push({y:g.player.y+(g.map.layeredWorld?NEMO_Y+NEMO_FOOT_Y:0),player:g.player});
 for(const prop of props){
  const parts=g.map.layeredWorld?NEMO_FOREST_SCENE.partitions(prop):null;
  if(parts)for(const part of parts)actors.push({y:part.y,scenePart:part});
  else actors.push({y:prop.y,prop});
 }
 // Use feet and trunk bases as the drawing order.
 actors.sort((a,b)=>a.y-b.y);
 for(const actor of actors){
  if(actor.scenePart)NEMO_FOREST_SCENE.drawPart(ctx,sprites[actor.scenePart.frame.sheet],actor.scenePart);
  else if(actor.prop)drawWorldProp(actor.prop,g.player);
  else if(actor.enemy)drawEnemy(actor.enemy);
  else drawPlayer(actor.player);
 }
 if(g.map.layeredWorld&&props.some(prop=>{
  const parts=NEMO_FOREST_SCENE.partitions(prop);if(!parts)return false;
  const local=(g.player.x-prop.x)/(prop.flip||1)+prop.w/2;
  const part=parts.find(part=>local>=part.left/part.frame.rect[2]*prop.w&&local<=part.right/part.frame.rect[2]*prop.w);
  const foot=g.player.y+NEMO_Y+NEMO_FOOT_Y;
  return part&&foot<part.y&&foot>prop.y-prop.h;
 })){
  // Reveal Nemo alone through an upright object, never the whole structure.
  ctx.save();drawPlayer(g.player,.55);ctx.restore();
 }
 drawForestFrenzy();
 if(timeIsSealed()){
  ctx.fillStyle='#b7dcf133';
  ctx.fillRect(g.camera.x-SCREEN_W/2-1,g.camera.y-SCREEN_H/2-1,SCREEN_W+2,SCREEN_H+2);
 }

 if(g.stage||SCREEN_W<DATA.widthWorld)drawOffscreenBoss();
 // Buds remain readable even when planted under a monster's body.
 for(const z of g.zones)if(z.kind==='seedBud')drawZone(z);
 drawOrbit();
 for(const s of g.shots)drawProjectile(s);
 drawBookFamiliar();
 drawEffects();
 for(const z of g.particles){if(!visible(z.x,z.y,1))continue;ellipse(z.x,z.y,z.r,z.r,z.color,Math.min(1,z.life/z.max));}
 const placed=[];
 for(let i=g.numbers.length-1;i>=0&&placed.length<24&&i>=g.numbers.length-36;i--){
  const z=g.numbers[i],half=String(z.text).length*.19+.1;
  let x=z.x,y=z.y,k=0;
  while(placed.some(p=>Math.abs(p.x-x)<p.half+half&&Math.abs(p.y-y)<.68)&&k<8){
   k++;x=z.x+(k%3-1)*1.15;y=z.y-Math.floor(k/3)*.72;
  }
  if(k===8&&placed.some(p=>Math.abs(p.x-x)<p.half+half&&Math.abs(p.y-y)<.68))continue;
  placed.push({x,y,half});
  ctx.save();ctx.globalAlpha=clamp(z.ttl/.69,0,1);ctx.font=z.emphasis?'400 .64px Jua, Malgun Gothic, sans-serif':'400 .53px Jua, Malgun Gothic, sans-serif';ctx.textAlign='center';ctx.lineWidth=.16;ctx.lineJoin='round';ctx.strokeStyle='#39263e';ctx.strokeText(z.text,x,y);ctx.fillStyle=z.color;ctx.fillText(z.text,x,y);ctx.restore();}
 if(g.effects.some(e=>e.life>0&&PLAYER_REVEAL_EFFECTS.has(e.kind)&&distance(e.x,e.y,g.player.x,g.player.y+NEMO_HURT_Y)<(e.r||0)+.45))drawPlayer(g.player,.78,false);
 // Hostile projectiles stay above friendly spell blooms, particles and numbers.
 for(const b of g.enemyShots)drawEnemyBullet(b);
 if(g.enemyShots.length){
  const p=g.player,y=p.y+NEMO_HURT_Y;
  ellipse(p.x,y,.078,.078,'#55443d',.92);ellipse(p.x,y,.043,.043,'#fff6ca');
 }
 ctx.restore();
 if(screen==='intro'){ctx.save();ctx.fillStyle='#56387774';ctx.fillRect(0,0,VW,VH);ctx.font='400 63px Jua, Malgun Gothic, sans-serif';ctx.textAlign='center';ctx.lineWidth=8;ctx.strokeStyle='#7d4c8f';ctx.strokeText('👑 왕관 슬라임이 나타났다!',VW/2,VH/2);ctx.fillStyle='#fff0c3';ctx.fillText('👑 왕관 슬라임이 나타났다!',VW/2,VH/2);ctx.restore();}}
function drawMenuWorld(){
 const c={x:WORLD_CENTER,y:WORLD_CENTER},deco=campaignDecor(SURVIVAL_MAP,0);
 ctx.save();ctx.translate(VW/2-c.x*PPU,VH/2-c.y*PPU);ctx.scale(PPU,VH/SCREEN_H);
 drawWorldGround(c,deco);
 const props=[...SURVIVAL_MAP.structures,...deco.trees].filter(p=>visibleTerrain(p.x,p.y,c,p.h)).sort((a,b)=>a.y-b.y);
 for(const prop of props)drawWorldProp(prop);
 ctx.restore();
}
function draw(){ctx.fillStyle='#d9e5bd';ctx.fillRect(0,0,VW,VH);if(g)drawBattle();else drawMenuWorld();}
