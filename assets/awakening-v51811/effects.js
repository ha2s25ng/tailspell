(function(root){
 'use strict';
 // Canvas-only accents: no per-frame images, filters, particles or unbounded lists.
 const palettes={
  star:['#80549c','#fff0aa','#fffdf1'],cannon:['#9e5878','#ffe8a8','#fff8e5'],
  orbit:['#80549c','#f5df9b','#fff4d1'],moon:['#6a78a4','#f4dd96','#effff3'],
  bubble:['#7c70aa','#ffdaab','#f2faff'],bloom:['#a3648c','#ffedb1','#fff7ed'],
  cloud:['#70549c','#ffdf81','#fff7d3'],ribbon:['#9b577f','#f9d697','#fff1dd'],
  book:['#9b759c','#ffe3a0','#fffbea'],comet:['#a26784','#ffdc86','#fff6c5'],
  frost:['#6885b3','#e0d3ff','#efffff'],vortex:['#9571b0','#f8d9ec','#fff0bf'],
  seed:['#81865b','#f9d7df','#fff1b5'],bell:['#86629c','#f7dc90','#fff8d5'],
  feather:['#71978a','#f8dfa7','#f3fff0']
 };
 function create({ctx,star,ellipse,line,getStage=()=>2}){
  function stagePaint(id,grade=getStage(id)){return grade===1?['#64978b','#c4ead6','#f3ffe3']:(palettes[id]||palettes.star);}
  function gleam(x,y,r,color,edge){
   star(x,y,r,Math.PI/4,color,edge);
  }
  function trail(id,s,time,still,particles){
   if(still||!particles||!s.trail?.length)return;
   const [edge,fill,light]=stagePaint(id,s.awakeningStage??getStage(id)),points=s.trail;
   ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
   // A short two-colour tail makes the awakening readable without enlarging its body.
   if(points.length>2){
    for(const [color,width,alpha] of [[edge,.085,.45],[fill,.038,.90]]){
     ctx.globalAlpha*=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
     ctx.moveTo(points[0].x,points[0].y);
     for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
     ctx.stroke();ctx.globalAlpha/=alpha;
    }
   }
   for(let i=0;i<points.length;i+=2){
    const p=points[i],phase=time*5+i*1.9,fade=(i+1)/points.length;
    ctx.globalAlpha=.28+.45*fade;
    const x=p.x+Math.sin(phase)*.07,y=p.y+Math.cos(phase)*.07;
    if(id==='bubble')ellipse(x,y,.035+.018*fade,.035+.018*fade,light);
    else if(id==='feather'||id==='seed'){
     ctx.save();ctx.translate(x,y);ctx.rotate(phase);ellipse(0,0,.07,.025,fill);ctx.restore();
    }else gleam(x,y,.033+.027*fade,light,edge);
   }
   ctx.restore();
  }
  function trim(id,s,angle,time){
   const [edge,fill,light]=stagePaint(id,s.awakeningStage??getStage(id)),r=s.r;
   ctx.save();ctx.translate(s.x,s.y);ctx.rotate(angle);ctx.lineCap='round';
   if(id==='moon'){
    // The outline is inside the same elliptical collision body.
    ctx.strokeStyle=fill;ctx.lineWidth=.055;ctx.beginPath();
    ctx.ellipse(0,0,Math.max(.01,s.longR-.05),Math.max(.01,r-.04),0,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<3;i++){
     const a=time*7+i*Math.PI*2/3;
     gleam(Math.cos(a)*s.longR*.62,Math.sin(a)*r*.62,.045,light,edge);
    }
   }else if(id==='frost'){
    for(const a of [-.65,0,.65])line(-r*.62,Math.sin(a)*r*.58,r*.65,0,light,.030);
    gleam(0,0,r*.23,fill,edge);
   }else if(id==='cannon'){
    ellipse(0,r*.13,r*.22,r*.16,fill);
    for(const [x,y] of [[-.27,-.13],[-.09,-.31],[.12,-.30],[.29,-.10]])ellipse(x*r,y*r,r*.075,r*.10,light);
   }else if(id==='feather'){
    line(-r*.61,r*.30,r*.58,-r*.31,fill,.045);
    gleam(r*.26,-r*.15,r*.18,light,edge);
   }else if(id==='bubble'){
    ctx.strokeStyle=fill;ctx.lineWidth=.05;ctx.beginPath();ctx.arc(0,0,r*.81,-2.7,-.65);ctx.stroke();
    gleam(-r*.28,-r*.25,r*.19,light,edge);
   }else if(id==='star'||id==='orbit'){
    for(const [x,y] of [[-.44,-.05],[.34,.29],[.07,-.46]])gleam(r*x,r*y,r*.14,light,edge);
   }else if(id==='book')gleam(-r*.13,0,r*.20,light,edge);
   ctx.restore();
  }
  function bloom(id,x,y,r,f,still=false,particles=true){
   const [edge,fill,light]=stagePaint(id);
   const progress=1-f,spread=r*(still?.72:.22+.74*Math.sin(progress*Math.PI/2));
   const count=particles?6:3;
   ctx.save();ctx.globalAlpha*=Math.min(1,f*2.5);
   for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count+(id==='frost'?Math.PI/6:0),xx=x+Math.cos(a)*spread,yy=y+Math.sin(a)*spread;
    const size=Math.min(.19,r*.18)*(.5+f*.5);
    if(id==='frost'){
     line(xx-Math.cos(a)*size,yy-Math.sin(a)*size,xx+Math.cos(a)*size,yy+Math.sin(a)*size,edge,.065);
     line(xx-Math.cos(a)*size,yy-Math.sin(a)*size,xx+Math.cos(a)*size,yy+Math.sin(a)*size,light,.030);
     gleam(xx,yy,size*.62,light,edge);
    }else if(id==='bloom'||id==='seed'||id==='vortex'){
     ctx.save();ctx.translate(xx,yy);ctx.rotate(a+.4);ellipse(0,0,size*1.4,size*.56,fill);ctx.restore();
     gleam(xx,yy,size*.43,light,edge);
    }else gleam(xx,yy,size,fill,edge);
   }
   gleam(x,y,Math.min(.32,r*.28)*(.6+f*.4),light,edge);
   ctx.restore();
  }
  function flower(x,y,r,time,alpha=1){
   ctx.save();ctx.globalAlpha*=alpha;
   // A single pickable blossom, not a misleading healing-range ring.
   for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5+time*.05;
    ellipse(x+Math.cos(a)*r*.47,y+Math.sin(a)*r*.47,r*.40,r*.31,'#fff0c7');
   }
   ellipse(x,y,r*.22,r*.22,'#b891c0');
   line(x-r*.17,y,x+r*.17,y,'#fffdf1',.045);line(x,y-r*.17,x,y+r*.17,'#fffdf1',.045);
   ctx.restore();
  }
  return Object.freeze({trail,trim,bloom,flower});
 }
 root.NEMO_AWAKENING_ART=Object.freeze({create,palettes});
})(globalThis);
