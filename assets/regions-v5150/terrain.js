// Shared by the game and scenery review. World-space painting; no gameplay state.
const NEMO_REGION_ART=(()=>{
 const shadows=new Map();
 const trailSurfaces=new Map();
 const stoneFloors=new Map();
 function stoneFloor(ctx,p,x,y,img){
  if(!img?.complete||!img.naturalWidth)return;
  const key=p.color;let floor=stoneFloors.get(key);
  if(!floor){
   floor=document.createElement('canvas');floor.width=floor.height=512;const paint=floor.getContext('2d');if(!paint)return;
   const feather=paint.createRadialGradient(256,256,90,256,256,252);feather.addColorStop(0,'#ffffff');feather.addColorStop(.55,'#ffffffcc');feather.addColorStop(1,'#ffffff00');
   paint.fillStyle=feather;paint.fillRect(0,0,512,512);paint.globalCompositeOperation='source-in';paint.drawImage(img,0,0,512,512);
   paint.globalCompositeOperation='source-atop';paint.globalAlpha=.25;paint.fillStyle=p.color;paint.fillRect(0,0,512,512);
   if(stoneFloors.size>=8)stoneFloors.delete(stoneFloors.keys().next().value);stoneFloors.set(key,floor);
  }
  ctx.save();ctx.globalAlpha*=.65;ctx.drawImage(floor,x-p.rx,y-p.ry,p.rx*2,p.ry*2);ctx.restore();
 }
 function trailTexture(ctx,map,img,routes,originX=0,originY=0){
  if(map.arenaTerrain)return;
  if(!img?.complete||!img.naturalWidth)return;
  let surface=trailSurfaces.get(map);
  if(!surface){
   surface=document.createElement('canvas');surface.width=surface.height=2048;
   const paint=surface.getContext('2d');if(!paint)return;
   paint.setTransform(12.8,0,0,12.8,0,0);paint.lineCap=paint.lineJoin='round';paint.strokeStyle='#ffffff';
   for(const route of routes){paint.lineWidth=route.width*.82*.89;paint.stroke(route.outline);}
   paint.setTransform(1,0,0,1,0,0);paint.globalCompositeOperation='source-in';
   const pattern=paint.createPattern(img,'repeat');if(!pattern)return;
   paint.fillStyle=pattern;paint.fillRect(0,0,2048,2048);paint.globalCompositeOperation='source-over';
   if(trailSurfaces.size>=2)trailSurfaces.delete(trailSurfaces.keys().next().value);
   trailSurfaces.set(map,surface);
  }
  ctx.save();ctx.globalAlpha*=.55;ctx.drawImage(surface,originX,originY,160,160);ctx.restore();
 }
 function propShadow(ctx,key,img,frame,x,y,w,h,face=1){
  if(!img?.complete||!img.naturalWidth)return;
  ctx.save();
  // Dense contact under the feet, then a translucent silhouette cast away from
  // the upper-left light. Paint shadows, never blur or recolor the source art.
  ctx.translate(x,y+h*.035);ctx.save();ctx.scale(w*.48,h*.115);
  const contact=ctx.createRadialGradient(0,0,0,0,0,1);
  contact.addColorStop(0,'#273c3680');contact.addColorStop(.5,'#34483b38');contact.addColorStop(1,'#34483b00');
  ctx.fillStyle=contact;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
  if(h>=.85){
   let mask=shadows.get(key);
   if(!mask){
    mask=document.createElement('canvas');mask.width=mask.height=192;
    const paint=mask.getContext('2d');
    if(!paint){ctx.restore();return;}
    paint.drawImage(img,...frame,0,0,192,192);paint.globalCompositeOperation='source-in';paint.fillStyle='#354336';paint.fillRect(0,0,192,192);paint.globalCompositeOperation='source-over';shadows.set(key,mask);
   }
   ctx.globalAlpha*=key.includes('tree')?.19:.14;
   ctx.filter='blur(1.2px)';
   ctx.transform(1,.035,-.70,-.25,0,0);ctx.scale(face,1);ctx.drawImage(mask,-w*.5,-h*.92,w,h);
  }
  ctx.restore();
 }
 const palettes={
  garden:['#b7ca91','#fbefcd','#86a279'],twilight:['#a6bbb1','#e9ded1','#728e94'],
  crystal:['#bccfc9','#fbf1dc','#8eaeb6'],frost:['#d0e0e3','#ffffff','#a1bccb'],
  ember:['#c7a58d','#f6dfbd','#9b7b70'],tide:['#cfcca8','#fff4d8','#92b5ad'],
  clock:['#bfc39b','#f7e7bb','#9c9d7b'],astral:['#bcb0d1','#f7e5fc','#9d91ba']
 };
 function contour(ctx,x,y,rx,ry,seed){
  const points=Array.from({length:16},(_,i)=>{const a=i*Math.PI/8,r=1+.035*Math.sin(i*2.1+seed)+.018*Math.cos(i*3.7-seed);return[x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r];});
  ctx.beginPath();ctx.moveTo((points[15][0]+points[0][0])/2,(points[15][1]+points[0][1])/2);
  for(let i=0;i<16;i++){const n=points[(i+1)%16];ctx.quadraticCurveTo(...points[i],(points[i][0]+n[0])/2,(points[i][1]+n[1])/2);}ctx.closePath();
 }
 function terrain(ctx,map,center,c,w,h,material=null){
  if(map.layeredWorld)return;
  const colors=palettes[map.region]||palettes.garden;
  for(const [i,p] of map.terrainAreas.entries()){
   const x=center+p.x,y=center+p.y;
   if(Math.abs(x-c.x)>w/2+p.rx+2||Math.abs(y-c.y)>h/2+p.ry+2)continue;
   ctx.save();
   if(p.kind==='paving'){
    stoneFloor(ctx,p,x,y,material);
    ctx.restore();continue;
   }
   if(p.kind==='water'){
    contour(ctx,x,y,p.rx+.75,p.ry+.75,i);ctx.fillStyle=colors[0];ctx.fill();
    contour(ctx,x,y,p.rx+.46,p.ry+.46,i);ctx.fillStyle=map.trail;ctx.fill();
    contour(ctx,x,y,p.rx+.12,p.ry+.12,i);ctx.fillStyle=colors[2];ctx.fill();
    contour(ctx,x,y,p.rx,p.ry,i);ctx.fillStyle=p.color;ctx.fill();
    // Shade stays clipped to the same shoreline that defines the visible water.
    ctx.save();ctx.clip();const depth=ctx.createLinearGradient(x,y-p.ry,x,y+p.ry);
    depth.addColorStop(0,colors[2]+'88');depth.addColorStop(.65,p.color+'00');depth.addColorStop(1,colors[1]+'55');ctx.fillStyle=depth;ctx.fillRect(x-p.rx-1,y-p.ry-1,p.rx*2+2,p.ry*2+2);ctx.restore();
    ctx.strokeStyle=colors[1];ctx.lineWidth=.035;
    for(let k=0;k<13;k++){
     const phase=i*2.31+k*2.4,py=y+Math.sin(phase)*p.ry*.73,px=x+Math.cos(phase*1.7)*p.rx*.52,span=.28+(k%4)*.14;
     ctx.globalAlpha=.20+(k%3)*.09;ctx.beginPath();ctx.moveTo(px-span,py);ctx.quadraticCurveTo(px,py+.06,px+span,py);ctx.stroke();
    }
   }else{
    // A soft perimeter replaces hard, flat patches under flower beds and groves.
    const wash=ctx.createRadialGradient(x,y,0,x,y,Math.max(p.rx,p.ry)*1.13);
    wash.addColorStop(0,p.color+(p.kind==='grove'?'66':p.kind==='bed'?'88':'99'));
    wash.addColorStop(.65,p.color+'38');wash.addColorStop(1,p.color+'00');
    ctx.fillStyle=wash;ctx.save();ctx.translate(x,y);ctx.scale(1,p.ry/p.rx);ctx.fillRect(-p.rx*1.15,-p.rx*1.15,p.rx*2.3,p.rx*2.3);ctx.restore();
   }
   ctx.restore();
  }
 }
 function verges(ctx,map,center,c,w,h){
  if(map.layeredWorld)return;
  const colors=palettes[map.region]||palettes.garden;
  ctx.save();ctx.lineCap='round';
  for(const p of map.groundMarks||[]){
   const x=p.x+center,y=p.y+center;if(Math.abs(x-c.x)>w/2+.4||Math.abs(y-c.y)>h/2+.4)continue;
   ctx.globalAlpha=p.edge?.38:.22;ctx.strokeStyle=colors[2];ctx.fillStyle=colors[1];ctx.lineWidth=.035;
   if(p.stone){ctx.beginPath();ctx.ellipse(x,y,p.s*1.4,p.s*.65,p.a,0,Math.PI*2);ctx.fill();ctx.globalAlpha*=.6;ctx.stroke();}
   else{ctx.beginPath();ctx.moveTo(x-.09,y);ctx.quadraticCurveTo(x-.13,y-.13,x-.15,y-.18);ctx.moveTo(x,y+.02);ctx.quadraticCurveTo(x+.04,y-.12,x+.02,y-.24);ctx.moveTo(x+.07,y);ctx.lineTo(x+.16,y-.13);ctx.stroke();}
  }
  ctx.restore();
 }
 return Object.freeze({terrain,verges,propShadow,trailTexture});
})();
