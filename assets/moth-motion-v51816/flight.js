(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NEMO_MOTH_FLIGHT=api;})(globalThis,()=>{
 'use strict';
 const TAU=Math.PI*2,OCTANT=Math.PI/4,directions=['right','down-right','down','down-left','left','up-left','up','up-right'];
 // Audited atlas headings: the two side rows face opposite to the shared atlas
 // convention; the final row also faces left. Mirror the coherent up-left row.
 const sourceRows=[4,1,2,3,0,5,6,5];
 // Body pivots, not full-wing bounds, of the existing 887 × 1774 atlas.
 // Ignore thin dangling ornaments when measuring the lower body silhouette.
 const anchors=[
  [[.4658,.7512],[.4729,.7603],[.4700,.7738],[.4544,.7783]],
  [[.4717,.7433],[.5105,.7614],[.4647,.7659],[.4714,.7659]],
  [[.5048,.7670],[.5025,.7670],[.4954,.7805],[.4990,.7670]],
  [[.5051,.7591],[.5120,.7591],[.4982,.7591],[.5251,.7681]],
  [[.5272,.7648],[.5241,.7557],[.5324,.7828],[.5350,.8053]],
  [[.4897,.7704],[.4734,.7659],[.4830,.7749],[.4956,.7839]],
  [[.5009,.7445],[.4996,.7535],[.4930,.7535],[.4969,.7715]],
  [[.4689,.7862],[.4621,.7772],[.4625,.7862],[.5056,.7952]]
 ];
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function advance(enemy,dt,dx,dy){
  const a=enemy.action,speed=Math.hypot(dx,dy)/Math.max(dt,1e-6),aim=a?.aim;
  const target=Number.isFinite(aim)?aim:speed>.18?Math.atan2(dy,dx):enemy.mothHeading;
  if(!Number.isFinite(target))return;
  if(!Number.isFinite(enemy.mothHeading)){enemy.mothHeading=target;enemy.mothDirection=directions[(Math.round(target/OCTANT)+8)%8];enemy.mothBank=0;return;}
  const delta=wrap(target-enemy.mothHeading),charging=a?.type==='dash-run',rate=a?9:5.2;
  const turn=charging?delta:clamp(delta,-rate*dt,rate*dt);enemy.mothHeading=wrap(enemy.mothHeading+turn);
  const old=directions.indexOf(enemy.mothDirection),difference=wrap(enemy.mothHeading-Math.max(0,old)*OCTANT);
  if(charging||old<0||Math.abs(difference)>OCTANT*.62)enemy.mothDirection=directions[(Math.round(enemy.mothHeading/OCTANT)+8)%8];
  const bank=charging?0:clamp(turn/Math.max(dt,1e-6)*.006,-.038,.038);
  enemy.mothBank=(enemy.mothBank||0)+(bank-(enemy.mothBank||0))*(-Math.expm1(-10*dt));
 }
 function pose(enemy,time,fallback='down',still=false){
  const direction=enemy.mothDirection||fallback,heading=Math.max(0,directions.indexOf(direction)),row=sourceRows[heading];
  const cycle=((time*2.1+(enemy.phase||0)/TAU)%1+1)%1,cell=still?0:Math.floor(cycle*4);
  const [pivotX,pivotY]=anchors[row][cell];
  return {direction,row,flipX:heading===7,cell,pivotX,pivotY,stretch:1,widthScale:1,lean:still?0:(enemy.mothBank||0),bob:still?-.16:-.16+Math.sin(time*3.2+(enemy.phase||0))*.032};
 }
 return Object.freeze({advance,pose,anchors:Object.freeze(anchors.map(row=>Object.freeze(row.map(point=>Object.freeze(point))))),directions:Object.freeze(directions)});
});
