// Shared obstacle-aware pursuit. Cached occupancy grids and reverse flow fields
// let a whole horde use the same route without per-enemy A* or teleporting.
const NEMO_PURSUIT=(()=>{
 const STEP=.6, maps=new Map(),stats={grids:0,fields:0};
 // Terrain footprints are static for a run. Short movement/route checks only
 // need neighboring footprints; long sight lines keep the simple full scan.
 const CELL=6,indices=new WeakMap();
 function index(obs){
  let value=indices.get(obs);if(value&&value.records.length===obs.length)return value;
  const buckets=new Map(),records=obs.map((obstacle,order)=>({obstacle,order,seen:0}));
  for(const record of records){
   const o=record.obstacle;
   for(let x=Math.floor((o.x-o.rx)/CELL);x<=Math.floor((o.x+o.rx)/CELL);x++)
   for(let y=Math.floor((o.y-o.ry)/CELL);y<=Math.floor((o.y+o.ry)/CELL);y++){
    const key=x+','+y;let bucket=buckets.get(key);if(!bucket){bucket=[];buckets.set(key,bucket);}bucket.push(record);
   }
  }
  value={buckets,records,scratch:[],serial:0};indices.set(obs,value);return value;
 }
 function nearby(obs,left,top,right,bottom,pad){
  const value=index(obs),x0=Math.floor((left-pad)/CELL),x1=Math.floor((right+pad)/CELL),y0=Math.floor((top-pad)/CELL),y1=Math.floor((bottom+pad)/CELL);
  if(obs.length<12||(x1-x0+1)*(y1-y0+1)>12)return value.records;
  const result=value.scratch;result.length=0;
  if(++value.serial>=Number.MAX_SAFE_INTEGER){for(const record of value.records)record.seen=0;value.serial=1;}
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
   const bucket=value.buckets.get(x+','+y);if(!bucket)continue;
   for(const record of bucket)if(record.seen!==value.serial){record.seen=value.serial;result.push(record);}
  }
  return result;
 }
 function terrainAt(obs,x,y,r){
  if(!obs.length)return null;
  let first=null;const pad=r*.65;
  for(const record of nearby(obs,x,y,x,y,pad)){
   if(first&&record.order>=first.order)continue;
   const o=record.obstacle,rx=o.rx+pad,ry=o.ry+pad,dx=x-o.x,dy=y-o.y;
   if(Math.abs(dx)>rx||Math.abs(dy)>ry)continue;
   if((dx/rx)**2+(dy/ry)**2<1)first=record;
  }
  return first?.obstacle??null;
 }
 function clear(obs,x,y,tx,ty,r){
  if(!obs.length)return true;
  const left=Math.min(x,tx),right=Math.max(x,tx),top=Math.min(y,ty),bottom=Math.max(y,ty),pad=r*.65;
  for(const record of nearby(obs,left,top,right,bottom,pad)){
   const o=record.obstacle,rx=o.rx+pad,ry=o.ry+pad;
   if(right<o.x-rx||left>o.x+rx||bottom<o.y-ry||top>o.y+ry)continue;
   const ax=(x-o.x)/rx,ay=(y-o.y)/ry,dx=(tx-x)/rx,dy=(ty-y)/ry;
   const t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));
   if((ax+t*dx)**2+(ay+t*dy)**2<1)return false;
  }
  return true;
 }
 function grid(map,r,world){
  let cache=maps.get(map);if(!cache){cache=new Map();maps.set(map,cache);if(maps.size>2)maps.delete(maps.keys().next().value);}
  const radius=Math.ceil((r-1e-6)*10)/10;
  if(cache.has(radius))return cache.get(radius);
  const n=Math.ceil(world/STEP)+1,blocked=new Uint8Array(n*n),dist=new Int32Array(n*n),queue=new Int32Array(n*n);
  const obs=map.landmarks;
  for(const o of obs){
   const rx=o.rx+radius*.65+.025,ry=o.ry+radius*.65+.025;
   const x0=Math.max(0,Math.floor((o.x-rx)/STEP)),x1=Math.min(n-1,Math.ceil((o.x+rx)/STEP));
   const y0=Math.max(0,Math.floor((o.y-ry)/STEP)),y1=Math.min(n-1,Math.ceil((o.y+ry)/STEP));
   for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++)if(((ix*STEP-o.x)/rx)**2+((iy*STEP-o.y)/ry)**2<1)blocked[iy*n+ix]=1;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(x*STEP<radius||y*STEP<radius||x*STEP>world-radius||y*STEP>world-radius)blocked[y*n+x]=1;
  const value={n,blocked,dist,queue,radius,goal:-1,time:-Infinity};cache.set(radius,value);if(cache.size>6)cache.delete(cache.keys().next().value);stats.grids++;return value;
 }
 const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
 function neighbors(v,key,visit){
  const x=key%v.n,y=Math.floor(key/v.n);
  for(const [dx,dy] of dirs){
   const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=v.n||ny>=v.n)continue;
   const next=ny*v.n+nx;if(v.blocked[next])continue;
   if(dx&&dy&&(v.blocked[y*v.n+nx]||v.blocked[ny*v.n+x]))continue;
   visit(next);
  }
 }
 function field(v,p,time){
  const px=Math.max(1,Math.min(v.n-2,Math.round(p.x/STEP))),py=Math.max(1,Math.min(v.n-2,Math.round(p.y/STEP))),goal=py*v.n+px;
  if(goal===v.goal||(time>=v.time&&time-v.time<.22))return;
  v.goal=goal;v.time=time;v.dist.fill(-1);let head=0,tail=0;
  // Seed every reachable contact cell, rather than choosing a cell on the
  // wrong side of a wall. Larger enemies may stop at a narrow doorway.
  let nearest=Infinity;const seeds=[];
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
   const x=px+dx,y=py+dy;if(x<1||y<1||x>=v.n-1||y>=v.n-1)continue;
   const k=y*v.n+x;if(v.blocked[k])continue;
   const d=Math.hypot(x*STEP-p.x,y*STEP-p.y);if(d<nearest)nearest=d;seeds.push([k,d]);
  }
  for(const [key,d] of seeds)if(d<=nearest+.18){v.dist[key]=0;v.queue[tail++]=key;}
  // Inline the flood so thousands of cells do not allocate callbacks or repeat
  // coordinate division for every neighbor. Queue order and clearance match.
  while(head<tail){
   const key=v.queue[head++],distance=v.dist[key]+1,x=key%v.n,y=Math.floor(key/v.n);
   for(let i=0;i<dirs.length;i++){
    const dx=dirs[i][0],dy=dirs[i][1],nx=x+dx,ny=y+dy;
    if(nx<0||ny<0||nx>=v.n||ny>=v.n||Math.abs(nx-px)>74||Math.abs(ny-py)>74)continue;
    const next=ny*v.n+nx;if(v.dist[next]>=0||v.blocked[next])continue;
    if(dx&&dy&&(v.blocked[y*v.n+nx]||v.blocked[ny*v.n+x]))continue;
    v.dist[next]=distance;v.queue[tail++]=next;
   }
  }
  stats.fields++;
 }
 function advance(map,e,p,step,time,world){
  if(step<=0||Math.hypot(e.x-p.x,e.y-p.y)>36||clear(map.landmarks,e.x,e.y,p.x,p.y,e.r))return false;
  const v=grid(map,e.r,world);field(v,p,time);
  const cx=Math.round(e.x/STEP),cy=Math.round(e.y/STEP);let key=-1,best=Infinity;
  // Attach the exact actor position to the flow without crossing geometry.
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const x=cx+dx,y=cy+dy;if(x<1||y<1||x>=v.n-1||y>=v.n-1)continue;
   const k=y*v.n+x;if(v.dist[k]<0)continue;
   const distance=Math.hypot(x*STEP-e.x,y*STEP-e.y),cost=v.dist[k]+distance/STEP;
   if(cost<best&&clear(map.landmarks,e.x,e.y,x*STEP,y*STEP,e.r)){key=k;best=cost;}
  }
  if(key<0)return false;
  let target=key;
  // Look ahead on the route to smooth grid corners, with swept clearance.
  for(let count=0;count<5&&v.dist[key]>0;count++){
   let next=-1;neighbors(v,key,k=>{if(v.dist[k]>=0&&v.dist[k]<v.dist[key]&&(next<0||v.dist[k]<v.dist[next]))next=k;});
   if(next<0)break;
   const x=next%v.n*STEP,y=Math.floor(next/v.n)*STEP;
   if(!clear(map.landmarks,e.x,e.y,x,y,e.r))break;
   target=key=next;
  }
  const x=target%v.n*STEP,y=Math.floor(target/v.n)*STEP,dx=x-e.x,dy=y-e.y,len=Math.hypot(dx,dy);
  if(len<.015)return false;
  const amount=Math.min(step,len),nx=e.x+dx/len*amount,ny=e.y+dy/len*amount;
  if(!clear(map.landmarks,e.x,e.y,nx,ny,e.r))return false;
  e.x=nx;e.y=ny;e.detour=null;return true;
 }
 return Object.freeze({advance,clear,terrainAt,stats});
})();
