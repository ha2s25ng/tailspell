(() => {
'use strict';
const $ = id => document.getElementById(id), canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false});
const TAU=Math.PI*2, desktopWidth=1600, desktopHeight=900;
const touchDisplay=matchMedia('(any-pointer: coarse)');
const tallTouchField=matchMedia('(orientation: portrait)');
const compactTouchField=matchMedia('(max-width: 1024px) and (any-pointer: coarse)');
const standaloneDisplay=matchMedia('(display-mode: standalone)');
let VW=desktopWidth,VH=desktopHeight,SCREEN_W=DATA.widthWorld,SCREEN_H=desktopHeight*SCREEN_W/desktopWidth,PPU=VW/SCREEN_W;
const WORLD_CENTER=DATA.world/2;
const forestPoint=(x,y)=>[WORLD_CENTER+x,WORLD_CENTER+y];
const placeInForest=({x,y,...art})=>({...art,x:WORLD_CENTER+x,y:WORLD_CENTER+y});
const WINDMILL=placeInForest({key:'windmill',x:-8.2,y:-.95,h:5.85,rx:1.48,ry:.72});
const PONDS=[
 {x:8.1,y:3.45,w:8.2,h:4.9,rx:2.9,ry:1.42},
 {x:24,y:-17,w:10.5,h:6.5,rx:3.95,ry:2.13},
 {x:-28,y:23,w:8.5,h:5.4,rx:3.05,ry:1.7},
 {x:-59,y:-26,w:12.2,h:7.8,rx:4.62,ry:2.48},
 {x:51,y:44,w:10.1,h:6.5,rx:3.76,ry:2.14}
].map(placeInForest);
const ROCKS=[
 [-4,5.1,1.2,.85,.43],[5,-5.7,1.05,.76,.37],[13,-2.6,1.4,.92,.5],
 [28,-11,1.9,1.23,.62],[-32,19,1.65,1.07,.56],[38,22,1.7,1.13,.57],
 [-21,-26,1.6,1.05,.52],[-63,-20,1.9,1.2,.65],[-54,-28,1.5,1.01,.53],
 [-53,48,2.1,1.36,.69],[-46,51,1.4,.94,.49],[-18,-57,1.85,1.17,.6],
 [36,-49,2.05,1.33,.67],[58,42,1.82,1.16,.59],[48,53,1.65,1.07,.56]
].map(([x,y,h,rx,ry])=>placeInForest({key:'rock',x,y,h,rx,ry}));
const STRUCTURES=[WINDMILL,...ROCKS],LANDMARKS=[...STRUCTURES,...PONDS];

// Junctions are shared anchors so the main trail, outer loop and shortcuts meet exactly.
const westJunction=[-55,13], eastJunction=[56,6], northJunction=[9,-47], southJunction=[-8,51];
const millJunction=[-5,1.8], bloomJunction=[4,.7], southFork=[-18,9], lakeFork=[-22,24];
const FOREST_PATHS=[
 {width:2.35,points:[westJunction,[-37,16],southFork,millJunction,[0,0],bloomJunction,[17,-2],[35,3],eastJunction]},
 {width:1.58,points:[westJunction,[-65,-6],[-68,-18],[-69,-30],[-57,-40],[-40,-43],[-26,-39],[-9,-48],northJunction,[30,-53],[52,-45],[64,-23],[62,-7],eastJunction,[63,26],[64,43],[57,54],[47,60],[27,60],[9,58],southJunction,[-30,54],[-49,43],[-62,28],westJunction]},
 {width:1.74,points:[bloomJunction,[10,-9],[15,-17],[24,-24],[31,-29],[31,-36],[22,-43],northJunction]},
 {width:1.67,points:[southFork,[-21,16],lakeFork,[-26,34],[-20,45],southJunction]},
 {width:1.34,points:[[WINDMILL.x-WORLD_CENTER,WINDMILL.y-WORLD_CENTER+.68],[-8,1],[-6.7,2.2],millJunction]},
 {width:1.32,points:[lakeFork,[-13,32],[2,33],[20,26],[37,18],eastJunction]},
 {width:1.20,points:[westJunction,[-42,-3],[-31,-13],[-25,-25],[-16,-37],northJunction]}
].map(({width,points})=>makeForestPath(width,points.map(([x,y])=>forestPoint(x,y))));
const PATH_SEGMENTS=FOREST_PATHS.flatMap(({segments})=>segments);
const STAGES=NEMO_CAMPAIGN_RENEWAL.stages;
function buildRenewedMap(map,index){
 map=NEMO_STORYBOOK_WORLD.decorate(map,index);
 const rawPaths=map.paths;
 const key=index<0?'survivalLandmark':'stageLandmark'+(index+1);
 if(map.primaryLandmarkKey)NEMO_STORYBOOK_WORLD.frames[key]=NEMO_STORYBOOK_WORLD.frames[map.primaryLandmarkKey];
 const paths=map.paths.map((points,i)=>makeForestPath(map.pathWidths[i],points.map(([x,y])=>forestPoint(x,y))));
 const structures=map.landmarks.map(([x,y,h,rx,ry])=>placeInForest({key:map.landmarkKey??key,x,y,h,rx,ry}));
 const pools=map.pools.map(([x,y,w,h,rx,ry])=>placeInForest({key:map.landmarkPool?key:map.poolArt??'pond',x,y,w,h,rx,ry}));
 const trees=map.dressing.map(tree=>placeInForest({...tree,key:(map.layeredWorld?tree.primary:tree.key===(map.primaryLandmarkKey??'storybook-feature-'+map.region))?key:tree.key}));
 return {...map,key,rawPaths,paths,sections:paths.flatMap(route=>route.segments),structures,pools,dressing:trees,landmarks:[...structures,...pools,...trees.filter(p=>p.solid!==false),...map.terrainColliders.map(p=>placeInForest({...p}))]};
}
const CAMPAIGN_MAPS=NEMO_WORLD_RENEWAL.maps.map(buildRenewedMap);
const SURVIVAL_MAP=buildRenewedMap(NEMO_WORLD_RENEWAL.survivalMap,-1);
const GROVES=[
 [-14,-6,8,true],[4,-11,10,true],[14,9,9,false],[24,-24,10,false],[-29,14,11,false],
 [38,18,14,true],[-34,-22,12,false],[-6,36,14,false],[7,-35,11,true],
 [-64,-35,11,true],[-49,-55,15,false],[-22,-61,13,true],[23,-64,14,false],[55,-54,12,true],
 [67,-29,10,false],[70,15,10,true],[62,47,11,false],[40,56,12,true],[19,68,12,false],
 [-13,64,12,true],[-42,64,12,false],[-61,49,13,true],[-68,11,9,false]
].map(([x,y,r,pink])=>placeInForest({x,y,r,pink}));
const FOREST_WASHES=[
 [-4,-1,10,'#fff2ca65'],[9,4,8,'#a9d4b34d'],[-13,-9,10,'#f9d7c34d'],[23,-17,11,'#9bc5a44d'],
 [-58,-26,20,'#98c8aa55'],[-9,-48,15,'#f6d2c346'],[45,-45,19,'#9acbb052'],
 [49,45,20,'#8acbb057'],[-36,46,18,'#f5dfaa66'],[14,66,13,'#b5cfa451']
];
const RAGE={unlock:45,chance:.006,dropLife:24,dropGap:60,healthCost:.42,duration:12,power:1.55,tempo:1.50,spell:1.40};
const RARE_PICKUPS={
 timeSeal:{icon:'pickupTimeSeal',color:'#9fcfe5'},
 sweepStar:{icon:'pickupSweep',color:'#b7efdf'},
 magnet:{icon:'pickupMagnet',color:'#d8b4ee'},
 ward:{icon:'pickupWard',color:'#b2dbec'},
 fortune:{icon:'pickupFortune',color:'#f5d181'},
 peaceHorn:{icon:'pickupHorn',color:'#f5c7aa'}
};
const RARE_PICKUP_KINDS=Object.keys(RARE_PICKUPS);
const RARE_DROP={chance:.0045,unlock:40,life:22,cooldown:55,freeze:5};
DATA.weapons.cannon=DORI_CANNON;
DATA.weapons.cannon.cd=1.30;DATA.weapons.ribbon.coef=1.02;
for(const id of ['star','cannon'])DATA.weapons[id].steps[4]=['투사체 추가','투사체 +1'];
DATA.weapons.star.steps={2:['빛나는 별','공격력 증가'],3:['재빠른 별','공격 속도 증가'],4:['세 갈래 별','별 3발 발사'],5:['행운의 별','공격력과 치명타 확률 증가'],6:['단단한 별','공격력 증가'],7:['완성된 별','공격력, 공격 속도와 치명타 확률 증가']};
DATA.weapons.cannon.steps[7]=['완성된 공','공격력 증가'];
DATA.weapons.cloud.coef=1.75;DATA.weapons.cloud.cd=2.1;DATA.weapons.book.coef=.90;
// Lift weak roles without increasing the already fast opening cast cadence.
Object.entries({star:.76,cannon:1.24,orbit:.55,bubble:1.22,bloom:.84,cloud:2.0,ribbon:1.08,book:1.28,comet:1.78,frost:1.12,vortex:.32,feather:.86,seed:2.40,bell:1.85}).forEach(([id,coef])=>DATA.weapons[id].coef=coef);
DATA.weapons.book.cd=1.65;DATA.weapons.seed.cd=1.45;
const W=DATA.weapons,MD={...DATA.monsters,...CAMPAIGN_MONSTERS},passiveKeys=Object.keys(DATA.passives),weaponKeys=Object.keys(W);
for(const [id,rule] of Object.entries(TAILSPELL_SURVIVAL_ENCOUNTERS.swarms)){
 MD[id]=rule;DATA.progression.xpDrops[id]=DATA.progression.xpDrops[rule.xp];
}
for(const id of weaponKeys)if(id!=='star')W[id].steps=NEMO_WEAPON_DESIGNS.steps(id);
W.bell.steps[5]=['넓은 공명','울림 위력과 범위 증가'];
W.bell.steps[6]=['재빠른 공명','울림 위력과 공격 속도 증가'];
for(const id of weaponKeys)for(const [rank,step] of Object.entries(W[id].steps)){if(Number(rank)===4)continue;step[1]=id==='star'||id==='cannon'?'피해·공격 속도·치명타 확률 강화':'피해와 공격 속도 강화';}
const SURVIVAL_RUNNERS={
 spark:{at:75,weight:7,lateWeight:14},
 firefly:{at:240,weight:8,lateWeight:15}
};
const SURVIVAL_RUNNER_PEAK=480;
const SURVIVAL_VISITORS={
 'frost-hare':{at:360,weight:9,cap:2,hp:90},
 'prism-wisp':{at:600,weight:10,cap:2,hp:86}
};
const handleLateSurvivalKill=createSurvivalDropBehavior({
 getGame:()=>g,worldSize:DATA.world,legacyRareCooldown:RARE_DROP.cooldown,rareKinds:RARE_PICKUP_KINDS,
 loot,rand,choose,blockedByTree,visible
});
const MASTERY_AT=900;
const WEAPON_MASTERY={
 power:{name:'위력 연마',effect:'이 무기의 모든 피해',limit:.36},
 tempo:{name:'속도 연마',effect:'이 무기의 자동 공격 속도',limit:.32},
 boss:{name:'보스 사냥 연마',effect:'이 무기의 보스 대상 피해',limit:.50}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), sq=(x)=>x*x, len=(a,b)=>Math.hypot(a,b), distance=(a,b,c,d)=>Math.hypot(a-c,b-d), atan=(a,b,c,d)=>Math.atan2(d-b,c-a);
const {updateCampaignMonster}=createCampaignMonsterBehavior({
 getGame:()=>g,isPlaying:()=>screen==='playing',DATA,TAU,MD,ctx,atan,blockedByTerrain,chase,damagePlayer,difficulty,
 distance,enemyBullet,moveForestSpecial,pathHitsNemo,range,visible
});
const fmt=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
Object.assign(ASSET_DATA,{
 fx_star:'./assets/v550/fx_star.webp',
 fx_ice:'./assets/v550/fx_ice.webp',
 pickupSlotMachine:'./assets/slot-machine-v51814/pickup.webp',
 fx_coin:'./assets/v550/fx_coin.webp',
 fx_magnet:'./assets/v550/fx_magnet.webp',
 fx_potion:'./assets/v550/fx_potion.webp',
 fx_fire:'./assets/v550/fx_fire.webp',
 fx_vortex:'./assets/v550/fx_vortex.webp',
 fx_burst:'./assets/v550/fx_burst.webp'
});
// Original world-space draw bounds, separate from the collision radii.
const ENDLESS_ENEMIES={
 webcap:{at:300,cap:3,range:8.0,rest:5.6,windup:.85,weight:14,color:'#70578f'},
 shardling:{at:540,cap:3,range:9.3,rest:5.3,windup:.72,weight:13,color:'#166d70'},
 moonbloom:{at:840,cap:2,range:8.8,rest:6.4,windup:.92,weight:12,color:'#5d4a91'}
};
const NEW_FOREST_ENEMIES=new Set(['bramble','moth','thief']);
const LATE_BOSSES=[
 {art:'thorn-guardian',name:'가시숲 수호자',hp:47500,dmg:22,speed:1.02,r:1.63,gold:135,tier:1,signature:'hedge'},
 {art:'moonwing-queen',name:'달날개 여왕',hp:56000,dmg:24,speed:1.13,r:1.52,gold:170,tier:2,signature:'cross'},
 {art:'storm-owl',name:'폭풍 부엉이',hp:67000,dmg:27,speed:1.25,r:1.68,gold:210,tier:3,signature:'wing'}
];
const ENEMY_ART={
 webcap:[1.28,1.19],shardling:[1.18,1.08],moonbloom:[1.29,1.28],
 bramble:[1.34,.94],moth:[1.42,1.12],thief:[1.18,1.06],
 green:[1.13,0.94],
 blue:[1.13,0.94],
 fat:[1.27,1.13],
 spore:[1.18,1.08],
 firefly:[0.87,0.83],
 armor:[1.13,0.94],
 spark:[1.13,0.94],
 petal:[1.13,0.94],
 flower:[2.1,1.88],
 horn:[2.1,1.88],
 boss:[3.8,3.2],
 'root-boar':[4.45,3.44],
 'thorn-guardian':[4.30,3.62],'moonwing-queen':[5.0,3.42],'storm-owl':[4.48,3.83],
};
for(const kind of Object.keys(ENEMY_ART)){
 ASSET_DATA['enemy_'+kind]=NEW_FOREST_ENEMIES.has(kind)?'./assets/forest-enemies-v5641/'+kind+'.webp':'./assets/monsters-v553/'+kind+'.webp';
}
ASSET_DATA['enemy_root-boar']='./assets/campaign-v570/boar-idle.webp';
ASSET_DATA['enemy_root-boar_gait']='./assets/campaign-v570/boar-walk.webp';
for(const kind of Object.keys(ENDLESS_ENEMIES))ASSET_DATA['enemy_'+kind]='./assets/endless-v588/'+kind+'.webp';
for(const boss of LATE_BOSSES)ASSET_DATA['enemy_'+boss.art]='./assets/forest-bosses-v5642/'+boss.art+'.webp';
ASSET_DATA['enemy_endless-thorn-guardian_gait']='./assets/thorn-guardian-v589/walk.webp';
const ENEMY_DIRECTION_FRAME=144;
const ENEMY_DIRECTION_KINDS=[...Object.keys(ENEMY_ART),'endless-thorn-guardian'];
for(const kind of ENEMY_DIRECTION_KINDS){
 ASSET_DATA['enemy_'+kind+'_directions']='./assets/enemy-directions-v5813/'+kind+'.webp';
}
const SPELL_ART='./assets/spell-art-v5647/';
const FOREST_GAIT_TILES=96;
const ENEMY_STRIDE_LENGTH={green:.86,blue:.96,petal:.84,armor:.95,bramble:.93,thief:1.16,
 fat:.80,spore:.87,flower:1.18,horn:1.14,spark:1.28,boss:1.60,'root-boar':1.45,
 'thorn-guardian':1.60,webcap:1.03,shardling:.82,moonbloom:1.05};
const JELLY_GAITS=new Set(['green','blue','petal','armor','boss']);
const FLYING_ENEMIES=new Set(['moth','firefly','moonwing-queen','storm-owl']);
for(const kind of NEW_FOREST_ENEMIES)ASSET_DATA['enemy_'+kind+'_gait']=kind==='bramble'?SPELL_ART+'bramble-gait.webp':'./assets/forest-motion-v5643/'+kind+'.webp';
const ENEMY_MOTION_KINDS=new Set(['armor','blue','fat','firefly','flower','green','horn','petal','spark','spore']);
for(const kind of ENEMY_MOTION_KINDS){
 for(const frame of ['move-1','move-2','attack','hit']){
  ASSET_DATA['enemy_'+kind+'_'+frame]='./assets/monster-motion-v555/'+kind+'-'+frame+'.webp';
 }
}
const FOREST_ART='./assets/storybook-forest-v5633/';
Object.assign(ASSET_DATA,{
 windmill:FOREST_ART+'windmill.webp',
 tree_pink:FOREST_ART+'flower-tree.webp',
 tree_green:FOREST_ART+'oak.webp',
 pond:FOREST_ART+'pond-full.webp',
 rock:FOREST_ART+'rock.webp',
 bush:FOREST_ART+'berry-bush.webp',
 mushroom:FOREST_ART+'mushrooms.webp',
 flowers:FOREST_ART+'flowers.webp',
 groundFull:FOREST_ART+'meadow.jpg'
});
ASSET_DATA.cloudFamiliar='./assets/forest-enemies-v5641/cloud-familiar.webp';
ASSET_DATA.pickupBroom='./assets/forest-pickups-v591/magic-broom.webp';
ASSET_DATA.pickupCrystal='./assets/forest-pickups-v5637/xp-crystal.webp';
ASSET_DATA.pickupBone='./assets/forest-pickups-v5637/health-bone.webp';
ASSET_DATA.ui_gold='./assets/nemo-wardrobe-v5631/gold-pouch.webp';
ASSET_DATA.ui_heal='./assets/nemo-wardrobe-v5631/sweet-snack.webp';
for(const [i,map] of [...CAMPAIGN_MAPS,SURVIVAL_MAP].entries())ASSET_DATA[map.key]=map.art??'./assets/campaign-v573/landmark-'+(i+1)+'.webp?v=5.9.0';
Object.assign(ASSET_DATA,NEMO_WORLD_RENEWAL.assetPaths,NEMO_STORYBOOK_WORLD.assetPaths);
for(const [kind,art] of Object.entries(NEMO_WORLD_RENEWAL_ART.enemies)){
 ASSET_DATA['renewalEnemy_'+kind]=art.assetPath;
 ASSET_DATA['enemy_'+kind]='./assets/world-v51226-art/'+(kind==='boss'?'crown':kind)+'.webp';
 for(const suffix of ['directions','gait','move-1','move-2','attack','hit'])delete ASSET_DATA['enemy_'+kind+'_'+suffix];
}
const sprites={};
function loadSprite(key,url){
 if(!sprites[key]){
  const image=new Image();
  image.addEventListener('load',()=>{needsDraw=true;});
  image.src=url;
  sprites[key]=image;
 }
 return sprites[key];
}
loadCampaignMap(SURVIVAL_MAP);
for(const [key,file] of Object.entries({pickupBone:'bone',pickupRage:'rage',pickupTimeSeal:'time',pickupSweep:'sweep',pickupMagnet:'magnet',pickupGold:'gold',pickupWard:'ward',pickupFortune:'fortune',pickupHorn:'horn',ui_brave:'brave',ui_breeze:'breeze',ui_gather:'gather'}))ASSET_DATA[key]='./assets/adventure-v5100/'+file+'.webp';
ASSET_DATA.pickupRage='./assets/pickups-v5123/rage-fang.webp';
ASSET_DATA.pickupGold='./assets/cream-icons/coin.svg';
ASSET_DATA.cannonProjectile='./assets/squeaky-v5124/ball.webp';
ASSET_DATA.orbitToy='./assets/orbit-v5125/star.webp';
// Keep world sprites separate from the shared UI icon map.
for(const id of ["star","moon","bubble","bloom","cloud","ribbon","book","comet","frost","feather","vortex","bell"]){
 ASSET_DATA['spell_'+id]='./assets/skills-v5127/'+id+'.webp';
}
ASSET_DATA.spell_seed='./assets/awakening-v51224-art/seed.webp';
ASSET_DATA.spell_moon='./assets/frisbee-v51214/frisbee.webp';
ASSET_DATA.cloudFamiliar=ASSET_DATA.spell_cloud;
for(const id of [...weaponKeys,...Object.keys(DATA.passives)]){
 ASSET_DATA['ui_'+id]='./assets/cream-icons/'+id+'.svg';
}
for(const [key,url] of Object.entries(ASSET_DATA)){
 if(!key.startsWith('storybook-')&&!key.startsWith('stageLandmark')&&!['arenaGround','arenaPaving','storybookGround','storybookTrail','forestSceneGround','windmill','tree_pink','tree_green','pond','rock','bush','mushroom','flowers','groundFull'].includes(key))loadSprite(key,url);
}
const CAMPAIGN_LEGACY_BOSS_ART=Object.fromEntries(
 ['boss','thorn-guardian','moonwing-queen','storm-owl','root-boar'].map(id=>[id,{size:ENEMY_ART[id],flying:FLYING_ENEMIES.has(id)}])
);
const CAMPAIGN_CREATURE_ART={...CAMPAIGN_LEGACY_BOSS_ART,...NEMO_CAMPAIGN_BOSSES.art,...CAMPAIGN_MONSTERS};
for(const [id,art] of Object.entries(CAMPAIGN_CREATURE_ART)){
 ENEMY_ART[id]=art.size;
 if(art.flying)FLYING_ENEMIES.add(id);
}
function loadCampaignCreature(id){
 return loadSprite('campaign-creature-'+id,TAILSPELL_SURVIVAL_ENCOUNTERS.artSources[id]||'./assets/creature-storybook-v597/'+id+'.webp');
}
function loadCampaignMap(map){
 if(!map.layeredWorld)loadSprite(map.key,ASSET_DATA[map.key]);
 if(map.storybook){
  if(map.layeredWorld)loadSprite(map.sceneGroundKey,ASSET_DATA[map.sceneGroundKey]);
  else{
   loadSprite('storybookGround',ASSET_DATA.storybookGround);
   if(map.arenaTerrain){loadSprite('arenaGround',ASSET_DATA.arenaGround);loadSprite('arenaPaving',ASSET_DATA.arenaPaving);}
   loadSprite('storybookTrail',ASSET_DATA.storybookTrail);
  }
  for(const region of map.storybookKits)loadSprite('storybook-'+region,ASSET_DATA['storybook-'+region]);
  if(map.storybookFeatures&&!map.authoredTerrain)loadSprite('storybook-features',ASSET_DATA['storybook-features']);
  return;
 }
 loadSprite(map.key,ASSET_DATA[map.key]);
 for(const key of new Set([map.poolArt,...map.dressing.map(prop=>prop.key)]))if(key&&ASSET_DATA[key])loadSprite(key,ASSET_DATA[key]);
}
const COSTUME_ART='./assets/nemo-wardrobe-v5631/';
const COSTUMES=[
 ["default","기본 니모",0,"빨간 목도리와 작은 가방을 멘 니모.",0,0],
 ["forest","숲속 탐험가",650,"잎사귀 모자와 초록 조끼를 입은 숲길 탐험가.",5,2],
 ["rain","노란 우비",900,"꿀빛 우비와 물방울 단추로 빗속에서도 산뜻해요.",8,3],
 ["redhood","빨간망토 차차 니모",1250,"빨간 후드를 쓰고 작은 바구니를 든 동화 속 니모.",7,5],
 ["student","마법학교 학생",1650,"크림색 칼라와 리본 넥타이, 책가방을 갖춘 마법학교 교복.",7,7],
 ["halloween","할로윈 니모",2100,"작은 호박 모자와 박쥐 날개 망토로 꾸민 니모.",12,6],
 ["starlight","별빛 마법사",2700,"짙은 남색 망토에 금빛 별자리를 수놓은 밤하늘 마법사.",10,9],
 ["royal","왕관 니모",3500,"보석 왕관과 포근한 털 장식 망토를 입은 숲의 왕.",20,7],
 ["legend","전설의 멍법사",4600,"비취빛 예복과 잎사귀 관을 두른 전설 속 숲의 마법사.",16,12]
].map(([id,name,price,desc,hp,attack])=>({
 id,name,price,desc,hp,attack,
 atlas:id==='default'?'./assets/nemo-basic-v5111/walk.webp':COSTUME_ART+id+'/walk.webp',
 portrait:id==='default'?'./assets/wardrobe-portraits-v5122/nemo-default.webp':COSTUME_ART+id+'/portrait.webp'
}));
for(const [id,name,hp,attack,desc] of [
 ['patisserie','딸기 파티시에 니모',32,16,'딸기 베레모와 앞치마를 입은 숲속 파티시에.'],
 ['captain','별바다 선장 니모',22,20,'별바다를 여행하는 작은 선장.']])COSTUMES.push({id,name,price:0,drawOnly:true,hp,attack,desc:desc+' 캡슐 뽑기 전용.',atlas:'./assets/adventure-v5100/'+id+'-walk.webp',portrait:'./assets/adventure-v5100/'+id+'-portrait.webp'});
COSTUMES.push({id:'dreamstar',name:'꿈별 수호자 니모',price:0,drawOnly:true,hp:28,attack:18,
 desc:'달빛 관과 오로라 날개로 꿈을 지키는 니모. 캡슐 뽑기에서만 만날 수 있어요.',
 atlas:'./assets/capsule-v5916/dreamstar-walk-v5919.webp',portrait:'./assets/adventure-v5100/dreamstar-portrait.webp'});
const VICTORY_COSTUMES=[
 {id:'victory-gold',name:'승리의 니모 · 황금',hp:24,attack:15,place:1},
 {id:'victory-silver',name:'승리의 니모 · 백은',hp:22,attack:14,place:2},
 {id:'victory-bronze',name:'승리의 니모 · 청동',hp:21,attack:13,place:3}
].map(outfit=>({...outfit,portrait:'./assets/victory-v584/'+outfit.id+'.webp',
 atlas:'./assets/victory-v584/'+outfit.id+'-walk.webp',
 desc:'지난주 무한 생존 순위 보상. 이번 주에 입을 수 있어요.'}));
COSTUMES.push(...VICTORY_COSTUMES);
for(const outfit of COSTUMES){
 if(outfit.id==='default')continue;
 if(outfit.place){outfit.name='승리의 코스튬 · '+({1:'황금',2:'백은',3:'청동'}[outfit.place]);continue;}
 outfit.name=outfit.name.replace(/\s*니모/g,'')+' 코스튬';
}
// Every preview and battle sprite uses the same registered body rig.
for(const outfit of COSTUMES){outfit.portrait='./assets/wardrobe-portraits-v5122/nemo-'+outfit.id+'.webp';outfit.thumbnail='./assets/wardrobe-portraits-v5122/nemo-'+outfit.id+'-thumb.webp';outfit.atlas='./assets/wardrobe-rig-v5121/nemo-'+outfit.id+'-walk.webp';}
// Premium dye editions retain the original character rig and separate ownership.
for(const [id,name,price,hp,attack,desc] of [
 ['jade-forest','비취 숲속 탐험가',5800,15,10,'비취 깃털 모자와 황금 나침반을 챙긴 숲의 길잡이.'],
 ['amethyst-mage','자수정 별빛 마법사',8500,18,13,'별자리를 수놓은 망토와 자수정 장식이 반짝여요.'],
 ['glacier-legend','빙하의 전설',12000,24,15,'얼음 왕관과 눈꽃 망토를 두른 빙하의 수호자.']
]){
 const art=character=>{const prefix='./assets/wardrobe-v51837/'+character+'-'+id;return {portrait:prefix+'-portrait.svg',thumbnail:prefix+'-portrait.svg',atlas:prefix+'-walk.svg'};};
 COSTUMES.push({id,name:name+' 코스튬',price,hp,attack,desc:desc+' 골드 상점 전용.',shopOnly:true,...art('nemo')});
 DORI_WARDROBE[id]=art('dori');
}
const DRAW_PHOTOS=[
 {id:'nap',rank:'R',name:'낮잠 자는 니모',art:'./assets/lucky-draw-v5910/nap.jpg'},
 {id:'smile',rank:'SR',name:'방긋 웃는 니모',art:'./assets/lucky-draw-v5910/smile.jpg'},
 {id:'chair',rank:'SSR',name:'의자 위의 니모',art:'./assets/lucky-draw-v5910/chair.jpg'},
 ...NEMO_ALBUM_PHOTOS,
 ...DORI_ALBUM_PHOTOS
].map((photo,_,all)=>({...photo,weight:({R:65,SR:28,SSR:7}[photo.rank]||65)/all.filter(p=>p.rank===photo.rank).length}));
const costumeAtlases={};
function loadCostumeAtlas(outfit){
 const key=outfit.artKey||outfit.id;
 if(costumeAtlases[key])return;
 const image=new Image();
 costumeAtlases[key]=image;
 image.addEventListener('load',()=>{needsDraw=true;});
 image.src=outfit.atlas;
}

// Walk poses are indexed by direction, with left directions mirrored.
const NEMO_ART_SCALE=.68;
const NEMO_HURT_RADIUS=.27,NEMO_HURT_Y=-.10;
const NEMO_SIZE=2.68*NEMO_ART_SCALE,NEMO_Y=-.61*NEMO_ART_SCALE,NEMO_CAST=.34,NEMO_STRIDE=1.24;
const NEMO_WALK_FRAME=96,NEMO_WALK_FEET=89;
const NEMO_FOOT_Y=(153/160-.5)*NEMO_SIZE;
const NEMO_WALK_PIVOT=(NEMO_WALK_FEET/NEMO_WALK_FRAME-.5)*NEMO_SIZE;
const DIRECTIONS=['right','down-right','down','down-left','left','up-left','up','up-right'];
const OCTANT=Math.PI/4;
function faceFromAngle(a){return DIRECTIONS[Math.round(a/OCTANT+8)%8];}
function motionPose(p){
 const casting=p.castTimer>0,walking=!!p.moving;
 const dir=walking||p.facingHold>0?p.direction:(casting?p.castFacing:p.direction);
 const step=p.stepDistance/NEMO_STRIDE;
 const frame=walking?Math.floor(step*2)%4:1;
 // Keep the planted pose for most of each step and briefly show the passing pose.
 const stepPhase=step%1,leftStep=Math.floor(step)%2===0;
 const defaultFrame=walking&&stepPhase<.74?(leftStep?1:2):0;
 const walkFrame=walking?(stepPhase<.55?(leftStep?1:3):(leftStep?2:0)):0;
 return {row:walking?[1,0,2,0][frame]:casting?3:0,frame,defaultFrame,walkFrame,casting,castProgress:1-p.castTimer/(p.castDuration||NEMO_CAST),dir,walking,phase:step*Math.PI};
}
const DIRECTION_ART_INDEX={down:0,'down-right':1,'down-left':1,right:2,left:2,'up-right':3,'up-left':3,up:4};
function nemoWalkView(q,atlas){
 const directional=atlas.naturalHeight===NEMO_WALK_FRAME*5;
 const flip=q.dir.includes('left')?-1:1;
 if(directional){
  const frame=atlas.naturalWidth===NEMO_WALK_FRAME*8?(q.walking?Math.floor((q.phase/Math.PI%2)*4)%8:0):atlas.naturalWidth===NEMO_WALK_FRAME*4?q.walkFrame:q.defaultFrame;
  return {row:DIRECTION_ART_INDEX[q.dir]??0,flip,frame,directional};
 }
 const row=q.dir.startsWith('up')?2:q.dir==='down'?0:1;
 return {row,flip,frame:q.frame,directional};
}
const NEMO_PAINTED_FRAME=160;
const NEMO_PAINTED_COLUMNS={
 'up-left':0,'up':1,'up-right':2,'left':3,'right':4,
 'down-left':5,'down':6,'down-right':7
};
// Star centers in source pixels, indexed by animation row and atlas column.
const NEMO_PAINTED_WAND_TIPS=[
 [[34,76],[36,82],[124,78],[36,92],[123,91],[38,96],[37,96],[125,92]],
 [[36,78],[37,80],[123,79],[36,88],[126,88],[37,93],[39,94],[126,92]],
 [[36,78],[38,86],[125,82],[36,94],[124,90],[38,100],[42,100],[126,98]],
 [[30,55],[129,45],[130,45],[30,82],[130,73],[32,77],[114,89],[132,62]]
];
function nemoAtlas(){
 const character=g?.runCharacter??activeCharacter().id;
 const art=costumeForCharacter(costumeOf(g?.runCostume??activeCostume().id),character);
 const outfit=costumeAtlases[art.artKey||art.id];
 const base=costumeAtlases[character==='dori'?'dori:default':'default'];
 for(const atlas of [outfit,base]){
  if(!atlas?.complete)continue;
  const columns=atlas.naturalWidth/NEMO_WALK_FRAME,rows=atlas.naturalHeight/NEMO_WALK_FRAME;
  if((rows===5&&(columns===3||columns===4||columns===8))||(rows===3&&columns===4))return atlas;
 }
 return sprites.nemoAnim;
}
function paintedWandTip(q){
 const col=NEMO_PAINTED_COLUMNS[q.dir]??NEMO_PAINTED_COLUMNS.down;
 const [x,y]=NEMO_PAINTED_WAND_TIPS[q.row][col];
 return {x:(x/NEMO_PAINTED_FRAME-.5)*NEMO_SIZE,
         y:(y/NEMO_PAINTED_FRAME-.5)*NEMO_SIZE};
}
function nemoBodyTransform(p,q,legacy){
 const stride=(p.gait||0)*(legacy?.45:.28);
 const hurt=Math.min(1,(p.hurtTimer||0)/.24);
 const scaleX=1+.07*hurt-.011*stride,scaleY=1-.06*hurt+.015*stride;
 const diagonal=q.dir.includes('-');
 let lean=q.walking?Math.sin(q.phase)*(diagonal?.026:.014):0;
 if(g?.runCharacter==='dori'){const kick=Math.min(1,(p.cannonRecoil||0)/.18);lean+=(q.dir.includes('left')?1:-1)*.034*kick;}
 const footY=p.y+NEMO_Y+NEMO_FOOT_Y-(q.walking?(p.gait||0)*.035:0);
 return {scaleX,scaleY,lean,footY,pivot:legacy?NEMO_FOOT_Y:NEMO_WALK_PIVOT};
}
const NEMO_WAND_ART={width:.644*NEMO_ART_SCALE,height:.94*NEMO_ART_SCALE,gripX:24/149,gripY:169/200,starX:111/149,starY:36/200};
// Grip centers in normalized frame pixels, in front, three-quarter and rear order.
const NEMO_GRIPS={
 default:[[63,63],[70,62],[64,59]],
 forest:[[39,63],[67,63],[66,59]],
 rain:[[65,60],[69,60],[65,59]],
 student:[[65,69],[68,68],[66,66]],
 starlight:[[67,70],[70,68],[69,68]],
 royal:[[67,70],[72,68],[70,67]],
 legend:[[66,69],[70,68],[69,67]]
};
const NEMO_DIRECTIONAL_GRIPS=[[61,64],[66,64],[69,65],[68,66],[66,67]];
function nemoWandPose(q,view){
 const grips=view.directional?NEMO_DIRECTIONAL_GRIPS:(NEMO_GRIPS[g?.runCostume??activeCostume().id]||NEMO_GRIPS.default);
 const [x,y]=g?.runCharacter==='dori'&&view.row===2?[71,65]:grips[view.row],side=x<NEMO_WALK_FRAME/2?-1:1;
 const flick=q.casting?.29*Math.sin(Math.PI*Math.min(1,q.castProgress??0)):0;
 return {x:(x/NEMO_WALK_FRAME-.5)*NEMO_SIZE,y:(y/NEMO_WALK_FRAME-.5)*NEMO_SIZE,
         side,row:view.row,angle:g?.runCharacter==='dori'?0:side*(.27+flick)};
}
function nemoWandTip(v){
 if(g?.runCharacter==='dori')return {x:v.x+.10*v.side,y:v.y+.04};
 const art=NEMO_WAND_ART;
 const dx=(art.starX-art.gripX)*art.width*v.side;
 const dy=(art.starY-art.gripY)*art.height;
 const c=Math.cos(v.angle),sn=Math.sin(v.angle);
 return {x:v.x+c*dx-sn*dy,y:v.y+sn*dx+c*dy};
}
function wandOrigin(p){
 const q=motionPose(p),atlas=nemoAtlas(),legacy=atlas===sprites.nemoAnim;
 const view=nemoWalkView(q,atlas);
 const tip=legacy?paintedWandTip(q):nemoWandTip(nemoWandPose(q,view));
 const body=nemoBodyTransform(p,q,legacy);
 const x=tip.x*body.scaleX*(legacy?1:view.flip),y=(tip.y-body.pivot)*body.scaleY;
 const c=Math.cos(body.lean),sn=Math.sin(body.lean);
 return {x:p.x+x*c-y*sn,y:body.footY+x*sn+y*c};
}
function drawNemoWand(v){
 if(g?.runCharacter==='dori')return;
 const img=sprites.nemoWand;
 if(!img?.complete||!img.naturalWidth)return;
 const art=NEMO_WAND_ART;
 ctx.save();
 ctx.translate(v.x,v.y);
 ctx.rotate(v.angle);
 ctx.scale(v.side,1);
 ctx.drawImage(img,-art.gripX*art.width,-art.gripY*art.height,art.width,art.height);
 ctx.restore();
}
function drawDoriToy(grip,atlas,view){
 const tap=(g.player.cannonRecoil||0)/.18;
 if(tap<=0||view.row>=3)return;
 // A brief toy at the paw replaces the permanent two-handed gun.
 const size=.29*Math.min(1,tap*2),stretch=1+Math.sin(tap*Math.PI)*.18;
 imageSprite('cannonProjectile',grip.x+.09*grip.side,grip.y+.04,size*stretch,size/stretch);
 drawDoriHands(atlas,view);
}
function drawDoriHands(atlas,view){
 const anchors=[[[43,64],[61,64]],[[51,64],[66,64]],[[62,65],[71,65]]][view.row];if(!anchors)return;
 const F=NEMO_WALK_FRAME,unit=NEMO_SIZE/F;
 ctx.save();ctx.beginPath();for(const [x,y] of anchors)ctx.ellipse((x-F/2)*unit,(y-F/2)*unit,5.1*unit,5.0*unit,0,0,TAU);ctx.clip();
 ctx.drawImage(atlas,view.frame*F,view.row*F,F,F,-NEMO_SIZE/2,-NEMO_SIZE/2,NEMO_SIZE,NEMO_SIZE);ctx.restore();
}
function castFromWand(p,a){playSound('cast');p.castDuration=NEMO_CAST/spellTravelRate();p.castTimer=p.castDuration;p.castFacing=faceFromAngle(a);p.castAngle=a;const origin=wandOrigin(p);g.effects.push({kind:'wandGlow',x:origin.x,y:origin.y,life:.23,max:.23});return origin;}
function wandLink(from,to,color='#fff1b4'){g.effects.push({kind:'wandLink',x:from.x,y:from.y,ex:to.x,ey:to.y,color,life:.28,max:.28});}

const WEAPON_GUIDE={
 "star": {
  "role": "니모 전용 · 별 탄막",
  "desc": "가까운 적에게 별을 발사합니다. 강화하면 별이 세 갈래로 퍼지고, 각성하면 별의 개수가 늘어나며 적을 관통합니다.",
  "pair": "보조 별은 중앙 별보다 가볍게 적중합니다. 같은 적에게 별이 몰려도 피해가 과하게 중첩되지 않습니다."
 },
 "cannon": {
  "role": "도리 전용 · 장난감 범위 공격",
  "desc": "가까운 적에게 삑삑이 공을 보내 직격과 주변 폭발로 공격합니다. 각성하면 공이 다른 적에게 튀어 다시 폭발합니다.",
  "pair": "보조 공은 중앙 공의 45% 피해를 주며, 한 번 보낸 공들의 폭발은 같은 적에게 겹쳐 들어가지 않습니다."
 },
 "orbit": {
  "role": "근거리 · 회전 접촉 공격",
  "desc": "주변을 회전하는 별이 닿은 적을 공격합니다. 각성하면 반복 적중 후 별꽃 폭발이 일어납니다.",
  "pair": "별의 궤도에 적을 걸치며 움직이면 주변의 적을 함께 상대하기 좋습니다."
 },
 "moon": {
  "role": "원거리 · 직선 관통",
  "desc": "프리스비가 직선으로 날아가 닿은 적들을 관통합니다. 각성하면 날아간 길을 되돌아오며 다시 공격합니다.",
  "pair": "돌아오는 원반은 보조 공격입니다. 한 방향으로 모인 적들을 상대하기 좋습니다."
 },
 "bubble": {
  "role": "원거리 · 추적 폭발과 둔화",
  "desc": "적을 따라가는 방울이 터지며 주변 적을 느리게 합니다. 각성하면 작은 방울이 갈라져 다른 적을 찾아갑니다.",
  "pair": "작은 방울은 다시 갈라지지 않고, 원래 폭발에 맞은 적을 다시 공격하지 않습니다."
 },
 "bloom": {
  "role": "광역 · 거점 유지",
  "desc": "적이 모인 곳에 꽃밭을 피워 지속적으로 공격합니다. 각성하면 꽃밭의 빛나는 꽃잎을 밟아 체력을 회복할 수 있습니다.",
  "pair": "꽃밭이 겹쳐도 피해와 회복이 중첩되지 않습니다."
 },
 "cloud": {
  "role": "원거리 · 강한 적 집중",
  "desc": "사거리 안의 보스를 우선 노리고, 보스가 없으면 체력이 높은 적을 공격합니다. 강화 후 같은 적의 표식을 다시 맞히면 번개가 강해집니다. 각성하면 다른 적에게 번개가 이어지고 첫 대상에게 작은 번개가 한 번 더 떨어집니다.",
  "pair": "표식은 구름 친구의 다음 번개에만 영향을 줍니다. 연쇄 번개는 같은 적을 반복해서 오가지 않습니다."
 },
 "ribbon": {
  "role": "근거리 · 전방 돌파",
  "desc": "가까운 적을 향해 리본을 넓게 휘둘러 일반 적을 밀어냅니다. 각성하면 반대 방향으로 리본이 다시 휘둘러집니다.",
  "pair": "앞뒤로 접근하는 적에게 대응하기 좋습니다. 보스의 행동을 넉백으로 끊지는 않습니다."
 },
 "book": {
  "role": "원거리 · 여러 적 추적",
  "desc": "종이비행기들이 서로 다른 적을 추적합니다. 적이 하나뿐이면 보조 비행기가 함께 날아갑니다. 각성하면 여러 적을 차례로 찾아가 연속으로 공격합니다.",
  "pair": "추적과 연쇄 공격으로 흩어진 적을 상대합니다. 같은 비행기가 한 적을 계속 왕복하지는 않습니다."
 },
 "comet": {
  "role": "광역 · 지연 폭발",
  "desc": "적이 모인 곳에 유성이 떨어져 폭발합니다. 각성하면 떨어진 자리에 별빛 잔불이 남아 추가로 공격합니다.",
  "pair": "잔불이 겹쳐도 같은 적에게 피해가 중첩되지 않습니다. 느려진 적을 상대하기 좋습니다."
 },
 "frost": {
  "role": "원거리 · 관통 둔화",
  "desc": "서리 수정이 적을 관통하며 움직임을 늦춥니다. 각성하면 반복 적중 시 서리꽃이 깨지며 주변까지 공격하고 일반 적을 잠시 얼립니다.",
  "pair": "보스에게는 빙결 없이 서리꽃 추가 피해와 둔화가 적용됩니다. 일반 적도 연속으로 계속 얼어붙지는 않습니다."
 },
 "feather": {
  "role": "원거리 · 왕복 투사체",
  "desc": "깃털이 날아갔다가 돌아오며 적을 공격합니다. 각성하면 돌아오는 깃털이 다른 적을 찾아 경로를 꺾습니다.",
  "pair": "돌아오는 깃털은 보조 공격입니다. 이동하며 복귀 경로를 적에게 맞출 수 있습니다."
 },
 "vortex": {
  "role": "근거리 · 지속 피해와 둔화",
  "desc": "캐릭터를 따라가는 소용돌이가 주변 적을 느리게 하고 지속적으로 공격합니다. 각성하면 주기적으로 넓게 퍼지며 강하게 공격하고, 중심 가까운 적에게 더 큰 피해를 줍니다.",
  "pair": "적을 끌어당기지 않고 접근을 늦춥니다. 퍼질 때 피해가 강화되며 같은 틱에 중복 타격하지 않습니다."
 },
 "seed": {
  "role": "설치형 · 추격 경로 방어",
  "desc": "움직일 때는 뒤에, 멈추면 가까운 적 아래에 씨앗 덫을 심습니다. 덫은 적이 닿거나 잠시 지나면 폭발합니다. 각성하면 덫과 함께 걸어간 자리에 공격하는 꽃길을 남깁니다.",
  "pair": "꽃길은 움직일 때 생기고 잠시 뒤 사라집니다. 여러 꽃길이 겹쳐도 피해가 중첩되지 않습니다."
 },
 "bell": {
  "role": "근거리 · 주기적인 울림",
  "desc": "일정한 간격으로 종이 울려 주변 적을 공격합니다. 각성하면 일반 적을 밀어내고 가까운 적 탄환을 지웁니다.",
  "pair": "기본 종은 탄환을 지우지 않습니다. 각성 후에도 모든 탄환을 한꺼번에 지우거나 보스를 밀어내지는 않습니다."
 }
};
for(const [id,guide]of Object.entries(WEAPON_GUIDE))guide.desc=guide.desc.split('각성하면')[0]+'개화하면 '+NEMO_AWAKENING_STAGES.first[id]+' 각성하면 '+NEMO_AWAKENING_STAGES.second[id]+' 개화와 각성마다 기본 위력과 공격 속도도 함께 강화됩니다.';
const PASSIVE_GUIDE={coin:'전투 중 획득하는 골드가 늘어나요.',claw:'치명타가 터졌을 때 더 강한 피해를 줘요.',courage:'보스에게 더 강한 피해를 줘요.',jelly:'피격 후 잠시 더 안전하게 움직일 수 있어요.',magnet:'경험치 획득 반경이 커져서 더 먼 보석도 즉시 얻습니다.',
 windstep:'움직이는 동안 다음 공격이 더 빨리 준비돼요.',
 leafguard:'날아오는 탄환의 피해를 줄여요.',
 emberheart:'체력이 낮을 때 발동하며, 회복해 절반을 넘기면 해제돼요.',
 honeypouch:'바닥에서 주운 회복 아이템의 효과가 커져요.',
 insight:'모은 보석에서 얻는 경험치가 더 많아져요.'
};

const PASSIVE_ROLE={magic:'장착한 모든 무기가 더 강해져요',quick:'마법을 더욱 빠르게 사용해요',lucky:'행운의 한 방이 더 자주 터져요',big:'마법이 더 넓게 퍼져요',cloak:'더욱 튼튼해져요',shoes:'조금 더 빠르게 움직여요',magnet:'경험치 보석을 더 멀리서 모아요'};
function skillIcon(id,fallback){const src=ASSET_DATA['ui_'+id];return src?`<img class="new-magic-icon" src="${src}" alt="${W[id]?.name||DATA.passives[id]?.[0]||(id==='gold'?'반짝이는 주머니':id==='heal'?'달콤한 간식':'스킬 아이콘')}">`:fallback;}
function friendlyEffect(text){return text.replaceAll('×0.85','(별 하나의 위력 소폭 감소)').replaceAll('×0.8','(방울 하나의 위력 소폭 감소)').replaceAll('×0.75','(발사체 하나의 위력 소폭 감소)').replaceAll('×1.15','+15%').replaceAll('×1.25','+25%').replace(/×1\.2(?!\d)/g,'+20%').replaceAll('×1.3','+30%').replaceAll('×1.4','+40%').replaceAll('×1.5','+50%').replaceAll('×1.6','+60%').replaceAll('50%p','50%p');}
function fmtN(n){return Number(n).toLocaleString('ko-KR',{maximumFractionDigits:2,minimumFractionDigits:0});}
function weaponNumbers(id,w=g?.weapons[id]||{lv:1,up:[0,0,0],break:false,evo:null}){
 const d=W[id];
 const extra=w.evo===0?2:0;
 const count={
  star:starShotCount(w),cannon:starShotCount(w,'cannon'),orbit:projectileCount('orbit',w),moon:weaponStage(w)===2?2:1,bubble:projectileCount('bubble',w),
  bloom:1,cloud:weaponStage(w)===2?5:weaponStage(w)===1?3:1,ribbon:weaponStage(w)===2?4:awakened('ribbon')?2:1,book:projectileCount('book',w),
  comet:projectileCount('comet',w),frost:projectileCount('frost',w),feather:projectileCount('feather',w),vortex:weaponStage(w)===2?3:1,
  seed:weaponStage(w)===2?3:w.lv>=4?4:3,bell:weaponStage(w)===2?3:w.evo===0?2:1
 }[id];
 const labels={cannon:'공 개수',star:'탄환 수',orbit:'회전 별',moon:'관통 원반',bubble:'추적 방울',bloom:'꽃밭 수',cloud:'최대 낙뢰',ribbon:'리본 타격',book:'최대 종이비행기',comet:'유성',frost:'수정',feather:'깃털',vortex:'소용돌이',seed:'최대 설치 덫',bell:'충격파'};
 if(id==='seed'&&weaponStage(w)===2)labels.seed='최대 꽃봉오리';
 if(id==='book'&&g?.rareCard==='bookFamiliar'){
  return [{k:'정령 타격 피해',v:fmtN(bookFamiliarDamage(w))},
   {k:'최소 타격 간격',v:fmtN(bookFamiliarInterval(w)/(rageRate()*moveCastRate()))+'초'},
   {k:'동행 정령',v:'1마리'},{k:'탐색 거리',v:fmtN(d.range)}];
 }
 const perHit=id==='seed'?(weaponStage(w)===2?TAILSPELL_SEED_BLOOM.primaryPower:1.30):id==='moon'?(weaponStage(w)===2?.70:w.evo===0?.65:1):id==='cannon'&&weaponStage(w)===2?1.85:id==='ribbon'&&weaponStage(w)===2?.72:['bubble','book','comet','frost','feather'].includes(id)?multiShotScale(id,w)*(id==='book'&&weaponStage(w)===2?.80:id==='frost'&&weaponStage(w)===2?1.15:1):1;
 const raw=weaponPower(id,d.coef,w)*perHit;
 const radius=['cannon','orbit','ribbon','bloom','bubble','vortex','seed','bell','comet'].includes(id);
 return [{k:id==='seed'&&weaponStage(w)===2?'중심 만개 피해':id==='bloom'||id==='vortex'?'지속 피해 1회':'기본 타격 피해',v:fmtN(raw)},
  {k:'공격 주기',v:d.cd?fmtN(cooldown(id,w)/(rageRate()*moveCastRate()))+'초':'상시'},{k:labels[id],v:count+'개'},
  {k:radius?'공격 반경':'사거리',v:fmtN(weaponReach(id,w))}];
}
function choiceDetail(c){
 if(c.type==='rare')return {label:'획득 효과',effect:c.desc,copy:c.lore};
 if(c.type==='mastery')return {label:c.name,effect:c.desc};
 const weapon=weaponGuide(c.id);
 if(c.type==='new')return {label:'전투 역할',effect:weapon.role,copy:weapon.desc,growth:null};
 const copy=c.type==='passive'?(PASSIVE_GUIDE[c.id]||PASSIVE_ROLE[c.id]):
   c.type==='blessing'?c.lore:c.type==='break'?weapon?.role:'';
 const labels={growth:'이번 강화',passive:'획득 효과',break:'이번 돌파',evo:'진화 방식'};
 const label=labels[c.type]||'선택 효과';
 return {label,effect:friendlyEffect(c.desc||c.name),copy};
}
let codexReturn='menu',currentCodex='star',codexCategory='weapons';
function setCodexCategory(category){if(!['weapons','passives','evolutions'].includes(category))return;const previous=$('codex-categories').querySelector('[aria-pressed="true"] .tab-line')?.getBoundingClientRect?.();
 codexCategory=category;currentCodex=category==='passives'?passiveKeys[0]:category==='evolutions'?'star:0':'star';renderCodex();
 const line=$('codex-categories').querySelector('[aria-pressed="true"] .tab-line');
 if(!line?.animate||!previous?.width||reducedMotion.matches)return;
 const next=line.getBoundingClientRect();if(!next.width)return;
 line.animate([{transform:'translate('+(previous.left-next.left)+'px,'+(previous.top-next.top)+'px) scaleX('+previous.width/next.width+')'},{transform:'none'}],{duration:235,easing:'cubic-bezier(.18,.8,.22,1)'});
}
function recordEvolution(id,index){const key=id+':'+index;if(!W[id]||![0,1].includes(index))return;saved.evolutionDiscoveries??=[];if(!saved.evolutionDiscoveries.includes(key)){saved.evolutionDiscoveries.push(key);persist();}}
function openCodex(){codexReturn=(screen==='pause'||screen==='playing'||screen==='intro')?'pause':'menu';renderCodex();setScreen('codex');}
function closeCodex(){
 setScreen(codexReturn);
 if(codexReturn==='menu')renderMenu();
 $(codexReturn==='pause'?'pause-codex':'codex-btn').focus();
}
function selectCodexEntry(id){currentCodex=id;renderCodex();}
function codexValue(value,unit=''){
 const n=Number.parseFloat(String(value).replaceAll(',',''));
 if(!Number.isFinite(n))return value;
 if(unit==='초')return Math.round(n*1000)+'ms';
 return Math.round(n)+unit;
}
function renderCodex(){
 const awakenings=knownAwakeningRecipes(),recipes=AWAKENING_RECIPES;
 const categories=[['weapons','공격 마법'],['passives','패시브'],['evolutions','각성 조합 · '+recipes.filter(recipe=>awakenings.has(recipe.id)).length+'/'+recipes.length]];
 $('codex-categories').innerHTML=categories.map(([id,name])=>`<button type="button" class="btn" data-codex-category="${id}" aria-pressed="${codexCategory===id}">${name}<span class="tab-line" aria-hidden="true"></span></button>`).join('');
 const ids=codexCategory==='passives'?passiveKeys:codexCategory==='evolutions'?recipes.map(recipe=>recipe.id):weaponKeys;
 if(!ids.includes(currentCodex))currentCodex=ids[0];
 const recipeFor=id=>recipes.find(recipe=>recipe.id===id);
 const known=id=>codexCategory!=='evolutions'||awakenings.has(id);
 const title=id=>codexCategory==='passives'?DATA.passives[id][0]:codexCategory==='evolutions'?(known(id)?recipeFor(id).name:'???'):W[id].name;
 $('codex-tabs').innerHTML=ids.map(id=>{
  const iconId=codexCategory==='evolutions'?recipeFor(id).weapon:id;
  return `<button type="button" class="codex-tab ${id===currentCodex?'on':''}" data-codex="${id}" aria-pressed="${id===currentCodex}"><span aria-hidden="true">${known(id)?skillIcon(iconId,codexCategory==='passives'?DATA.passives[id][1]:W[iconId].icon):'?'}</span>${title(id)}</button>`;
 }).join('');
 let content='';
 if(codexCategory==='evolutions'){
  const recipe=recipeFor(currentCodex);
  content=recipe&&known(currentCodex)?`<div class="codex-summary"><div class="codex-emblem">${skillIcon(recipe.weapon,W[recipe.weapon].icon)}</div><div class="codex-intro"><h3>${recipe.name}</h3><p><strong>각성 효과</strong> · ${recipe.summary}</p><b>필요한 마법과 패시브</b></div></div>${awakeningCombination(recipe.id)}`:'<div class="codex-undiscovered"><strong>?</strong><h3>아직 발견하지 못한 각성</h3><p>직접 각성하거나 캡슐에서 조합법을 찾으면 기록돼요.</p></div>';
 }else if(codexCategory==='passives'){
  const id=currentCodex;
  content=`<div class="codex-summary"><div class="codex-emblem">${skillIcon(id,DATA.passives[id][1])}</div><div class="codex-intro"><h3>${title(id)}</h3><p>패시브 · 최대 Lv.5</p><p>${PASSIVE_GUIDE[id]||PASSIVE_ROLE[id]||'모험에 도움이 되는 능력이에요.'}</p></div></div><p class="codex-note">${PASSIVE_LEVELS[id].slice(1).map((value,i)=>'Lv.'+(i+1)+' · +'+codexValue(value*(['cloak','jelly'].includes(id)?1:100),id==='cloak'?'':id==='jelly'?'초':['lucky','claw'].includes(id)?'%p':'%')).join(' / ')}</p>`;
 }else{
  const id=currentCodex,d=W[id],w=g?.weapons[id];
  const growth=Array.from({length:7},(_,index)=>{
   const lv=index+1,stats=weaponNumbers(id,{lv,up:[0,0,0],evo:null});
   return `<div class="codex-up"><b>Lv.${lv}</b><span>피해 ${codexValue(stats[0].v)} · 주기 ${codexValue(stats[1].v,'초')} · ${stats[3].k} ${codexValue(stats[3].v,'칸')}</span></div>`;
  }).join('');
  const discoveries=recipes.filter(recipe=>recipe.weapon===id).map(recipe=>awakenings.has(recipe.id)?`<p>${recipe.name} · ${saved.awakeningDiscoveries.includes(recipe.id)?'각성 성공':recipe.starter?'기본 공개':'발견 완료'}</p>`:'<p>??? · 미발견</p>').join('');
  content=`<div class="codex-summary"><div class="codex-emblem">${skillIcon(id,d.icon)}</div><div class="codex-intro"><h3>${d.name}</h3><p>${weaponGuide(id).role}</p><p class="codex-behavior">${weaponGuide(id).desc}</p><p>${w?'현재 Lv.'+w.lv:'기본 Lv.1'} · 최대 Lv.7${weaponStage(w)?' · '+weaponStageName(w):''}</p></div></div><section class="bloom-codex"><h4>1차 · 마법 개화</h4><p>무기 Lv.7 달성 시 바로 개화합니다.</p><p>${NEMO_AWAKENING_STAGES.first[id]}</p></section><div class="codex-columns"><section><h4>레벨별 강화</h4>${growth}</section><section><h4>2차 · 마법 각성</h4>${discoveries}</section></div>`;
 }
 const panel=$('codex-details');
 panel.innerHTML='<div class="codex-body">'+content+'</div>';panel.scrollTop=0;
 if(panel.ownerDocument){
  const body=panel.firstElementChild,columns=body.querySelector('.codex-columns');
  if(columns){
   const nav=document.createElement('nav');
   nav.className='codex-views';nav.setAttribute('aria-label','마법 상세 보기');
   const [levels,awakenings]=columns.children;
   body.append(levels,awakenings);columns.remove();
   const parts=[[body.querySelector('.codex-summary')],[levels],[body.querySelector('.bloom-codex'),awakenings]];
   const select=index=>{
    parts.forEach((nodes,i)=>nodes.forEach(node=>node.hidden=i!==index));
    Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
   };
   ['설명','레벨별 수치','개화·각성'].forEach((text,i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=text;
    b.onclick=()=>select(i);nav.append(b);
   });
   panel.prepend(nav);select(0);
  }
 }
}

// The registry must exist before readSave validates stored recipe IDs.
const AWAKENING_RECIPES=NEMO_WEAPON_DESIGNS.entries.map(([weapon,id,passive,summary])=>({id,weapon,passive,starter:weapon==='star'||weapon==='cannon',name:W[weapon].name+' · 각성',summary:NEMO_AWAKENING_STAGES.second[weapon]||summary,apply:run=>{run.weapons[weapon].awakened=id;run.weapons[weapon].evo=null;run.weapons[weapon].break=false;}}));
let screen='menu', pausedFrom='playing', g=null, last=0, accumulator=0, saved=readSave();
let rngState=(Math.random()*0x100000000)>>>0, menuArtTime=0;
function rand(){rngState=(Math.imul(1664525,rngState)+1013904223)>>>0;return rngState/4294967296;}
function range(a,b){return a+(b-a)*rand();}function choose(a){return a[Math.floor(rand()*a.length)];}
function hashed(s){let v=s>>>0;return ()=>{v=(Math.imul(1664525,v)+1013904223)>>>0;return v/4294967296;};}
function boundedSaveNumber(value,max,integer=false){
 const number=typeof value==='number'||typeof value==='string'?Number(value):0;
 if(!Number.isFinite(number))return 0;
 return clamp(integer?Math.floor(number):number,0,max);
}
function normalizeSave(old){
 const upgrades={};
 for(const [key,upgrade] of Object.entries(DATA.economy.upgrades)){
  upgrades[key]=boundedSaveNumber(old?.upgrades?.[key],upgrade[2],true);
 }
 const costumesOwned=['default',...(Array.isArray(old?.costumesOwned)?
  old.costumesOwned.filter(id=>COSTUMES.some(item=>item.id===id&&!item.place)):[])];
 const refund=boundedSaveNumber(old?.upgrades?.reroll,2)>=2?340:0;
 return {
  version:DATA.version,
  ...NEMO_CAMPAIGN_PROGRESS.normalize(old,STAGES,NEMO_CAMPAIGN_RENEWAL.chapterRewards),
  recipeDiscoveries:[...new Set(Array.isArray(old?.recipeDiscoveries)?old.recipeDiscoveries.filter(id=>AWAKENING_RECIPES.some(recipe=>recipe.id===id)):[])],
  awakeningDiscoveries:[...new Set(Array.isArray(old?.awakeningDiscoveries)?old.awakeningDiscoveries.filter(id=>typeof id==='string'&&/^[a-z0-9-]{1,64}$/.test(id)):[])],
  evolutionDiscoveries:[...new Set(Array.isArray(old?.evolutionDiscoveries)?old.evolutionDiscoveries.filter(key=>typeof key==='string'&&/^[a-z]+:[01]$/.test(key)&&W[key.split(':')[0]]):[])],
  charactersOwned:['nemo',...(Array.isArray(old?.charactersOwned)&&old.charactersOwned.includes('dori')?['dori']:[])],
  characterEquipped:old?.characterEquipped==='dori'&&Array.isArray(old?.charactersOwned)&&old.charactersOwned.includes('dori')?'dori':'nemo',
  gold:Math.min(99999999,boundedSaveNumber(old?.gold,99999999)+refund),
  firstClear:!!old?.firstClear,
  stagesCleared:boundedSaveNumber(old?.stagesCleared,STAGES.length,true),
  unlocks:Array.isArray(old?.unlocks)?old.unlocks:[],
  unlocked:Array.isArray(old?.unlocked)?old.unlocked:[],
  costumesOwned:[...new Set(costumesOwned)],
  albumRewardClaimed:old?.albumRewardClaimed===true,
  photosOwned:DRAW_PHOTOS.filter(photo=>Array.isArray(old?.photosOwned)&&old.photosOwned.includes(photo.id)).map(photo=>photo.id),
  photosObtainedAt:Object.fromEntries(DRAW_PHOTOS.filter(photo=>Array.isArray(old?.photosOwned)&&old.photosOwned.includes(photo.id)&&Number.isFinite(old?.photosObtainedAt?.[photo.id])&&old.photosObtainedAt[photo.id]>0&&old.photosObtainedAt[photo.id]<=Date.now()).map(photo=>[photo.id,old.photosObtainedAt[photo.id]])),
  drawCount:boundedSaveNumber(old?.drawCount,Number.MAX_SAFE_INTEGER,true),
  achievements:TAILSPELL_ACHIEVEMENTS.normalize(old?.achievements),
  missions:TAILSPELL_MISSIONS.normalize(old?.missions),
  equipmentBoxTickets:boundedSaveNumber(old?.equipmentBoxTickets,99999999,true),
  equipment:TAILSPELL_EQUIPMENT.normalize(old?.equipment),
  costumeEquipped:costumesOwned.includes(old?.costumeEquipped)?old.costumeEquipped:'default',
  victoryEquipped:VICTORY_COSTUMES.some(item=>item.id===old?.victoryEquipped)?old.victoryEquipped:null,
  upgrades,
  stats:{plays:boundedSaveNumber(old?.stats?.plays,Number.MAX_SAFE_INTEGER,true),
   wins:boundedSaveNumber(old?.stats?.wins,Number.MAX_SAFE_INTEGER,true)}
 };
}
function readSave(){
 try{
  const old=JSON.parse(localStorage.getItem(DATA.saveKey)||'null');
  if(!old||!Number.isInteger(old.version))return normalizeSave(null);
  const result=normalizeSave(old);
  if(boundedSaveNumber(old.upgrades?.reroll,2)>=2){
   try{localStorage.setItem(DATA.saveKey,JSON.stringify(result));}catch(_){}
  }
  return result;
 }catch(_){return normalizeSave(null);}
}
function persist(){try{localStorage.setItem(DATA.saveKey,JSON.stringify(saved));return true;}catch(e){showToast('저장 공간을 사용할 수 없어 진행 상황이 유지되지 않을 수 있어.');return false;}}
let gearEnhancementRandom=()=>Math.random();
let gearState={tab:'loadout',slot:'all',grade:'all',selected:null,mobileDetail:false,bagScroll:0},gearReturn='menu',gearBusy=false,gearForge=null,schoolReturn='menu';
let gearDetailObserver;
// Scale read-only content only. Controls keep their normal touch targets.
const infoObservers=new WeakMap();
function fitInfoPanel(panel){
 if(!panel?.ownerDocument)return;
 infoObservers.get(panel)?.disconnect();
 const body=panel.firstElementChild;
 const fit=()=>{
  if(!panel.clientHeight||!body)return;
  body.style.zoom=1;
  for(let i=0;i<3&&body.getBoundingClientRect().height>panel.clientHeight;i++){
   body.style.zoom=String(Number(body.style.zoom)*panel.clientHeight/body.getBoundingClientRect().height);
  }
 };
 const observer=new ResizeObserver(fit);
 infoObservers.set(panel,observer);observer.observe(panel);
 fit();
}
function renderEquipment(){
 gearDetailObserver?.disconnect();
 const root=$('gear-content'),scroll=root.scrollTop,outfit=activeCostume();
 const bagTop=root.querySelector?.('.gear-inventory')?.scrollTop||0;
 $('gear-wallet').textContent=saved.gold.toLocaleString('ko-KR');$('gear-count').textContent='보유 장비 '+TAILSPELL_EQUIPMENT.instances(saved).length+'개';
 root.innerHTML=TAILSPELL_EQUIPMENT_VIEW.render(TAILSPELL_EQUIPMENT,saved,gearState,{art:outfit.portrait,name:activeCharacter().name});root.dataset.mobileDetail=String(!!gearState.mobileDetail);root.dataset.tab=gearState.tab;root.scrollTop=scroll;
 const bag=root.querySelector?.('.gear-inventory');
 if(bag?.ownerDocument){
  gearState.selected??=root.querySelector('[data-gear-select][aria-pressed=true]')?.dataset.gearSelect||null;
  bag.parentElement.prepend(root.querySelector('.gear-filters'));
  if(gearState.mobileDetail)bag.scrollTop=bagTop;
 }
 const detail=root.querySelector?.('.gear-detail-scroll');
 if(detail?.ownerDocument && gearState.tab==='enhance'){
  const chance=detail.querySelector('.gear-chance');
  if(chance){
   const material=detail.querySelector('.gear-material-line')||detail.querySelector('h4 + .gear-hint');
   if(material){
    const heading=material.previousElementSibling;
    if(heading?.tagName==='H4')heading.remove();
    const label=document.createElement('b');label.textContent='재료';material.prepend(label);
    material.classList.add('forge-cost');chance.after(detail.querySelector('.gear-compare'));detail.querySelector('.gear-compare').after(material);
    const extra=document.createElement('div');
    extra.className='forge-options';
    while(material.nextSibling)extra.append(material.nextSibling);
    const more=document.createElement('button');
    more.type='button';more.className='btn gear-more';more.textContent='추가 효과';
    more.setAttribute('aria-expanded','false');
    more.onclick=()=>{
     const open=more.getAttribute('aria-expanded')!=='true';
     more.setAttribute('aria-expanded',String(open));
     more.textContent=open?'강화 정보':'추가 효과';
     for(const child of detail.children)child.hidden=open;
     if(open)detail.append(extra);else extra.remove();
     detail.dispatchEvent(new Event('toggle'));
    };
    root.querySelector('.gear-detail-actions').prepend(more);
    const hint=root.querySelector('.gear-detail-actions .gear-hint');
    if(hint)detail.append(hint);
   }
  }
 }

 if(detail?.ownerDocument){
  // Keep the actions in place while fitting the selected item's information.
  const fit=()=>{
   if(!detail.isConnected||!detail.clientHeight)return;
   detail.style.zoom=1;
   if(detail.scrollHeight<=detail.clientHeight)return;
   let lo=.45,hi=1;
   for(let i=0;i<6;i++){
    const mid=(lo+hi)/2;
    detail.style.zoom=String(mid);
    if(detail.scrollHeight>detail.clientHeight)hi=mid;else lo=mid;
   }
   detail.style.zoom=String(lo);
  };
  gearDetailObserver=new ResizeObserver(fit);
  gearDetailObserver.observe(detail.parentElement);
  detail.addEventListener('toggle',fit,true);
  fit();
 }
 for(const button of $('gear-tabs').querySelectorAll('[data-gear-tab]'))button.setAttribute('aria-pressed',String(button.dataset.gearTab===gearState.tab));
}
function openEquipment(tab='loadout'){
 if(drawBusy||gearBusy||!['menu','lucky-draw','school','equipment','result'].includes(screen))return;
 if(screen!=='equipment'&&screen!=='school')gearReturn=screen==='lucky-draw'?'lucky-draw':'menu';
 saved=readSave();gearState={tab:['loadout','inventory','merge','enhance'].includes(tab)?tab:'loadout',slot:'all',grade:'all',selected:null,mobileDetail:false,bagScroll:0};
 renderEquipment();$('gear-content').scrollTop=0;$('gear-status').textContent='';setScreen('equipment');
}
function closeEquipment(){if(gearBusy)return;if(gearReturn==='lucky-draw'){setScreen('lucky-draw');updateDrawWallet();renderDrawRates();}else{menu();$('school-btn').focus({preventScroll:true});}}
function animateEnhancement(result){
 const stage=$('gear-forge-content').querySelector('.gear-forge-result');
 if(result.success){
  const badge=stage.querySelector('.gear-enhance-badge');
  if(badge){
   badge.textContent='+'+result.from.enhance;
   setTimeout(()=>{badge.textContent='+'+result.item.enhance;badge.animate([{scale:.7},{scale:1.35},{scale:1}],320);},690);
  }
  for(let n=0;n<10;n++){
   const spark=document.createElement('i'),angle=n*Math.PI/5;
   spark.className='forge-glint';spark.textContent='✦';stage.append(spark);
   spark.animate([{opacity:0},{opacity:1,offset:.3},{translate:Math.cos(angle)*94+'px '+Math.sin(angle)*72+'px',opacity:0}],{delay:610,duration:560,fill:'both'});
  }
 }else if(result.outcome==='destroyed'){
  const icon=stage.firstElementChild;
  for(const side of [-1,1]){
   const half=icon.cloneNode(true);
   half.style.clipPath=side===1?'polygon(55% 0,100% 0,100% 100%,45% 100%,58% 50%,42% 40%)':'polygon(0 0,55% 0,42% 40%,58% 50%,45% 100%,0 100%)';
   half.style.gridArea='1/1';stage.append(half);
   half.animate([{opacity:1},{translate:side*45+'px 38px',rotate:side*28+'deg',opacity:0}],{duration:530,delay:580,fill:'both'});
  }
  icon.remove();
 }else stage.animate([-7,7,-5,5,0].map(x=>({translate:x+'px 0'})),{delay:580,duration:300});
}
function finishGearForge(){if(!gearForge)return;gearForge=null;gearBusy=false;$('gear-forge').classList.add('hidden');renderEquipment();$('gear-tabs').querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});}
async function changeEquipment(kind,ref){
 if(gearBusy||screen!=='equipment'||!['equip','merge','enhance'].includes(kind))return;gearBusy=true;
 const change=async()=>{
  if(screen!=='equipment')return;const previous=readSave();saved=previous;const E=TAILSPELL_EQUIPMENT;
  if(kind==='merge'){
   const guarded=E.mergeQuote(previous,ref)?.materials.filter(m=>m.enhance||m.equipped||m.affixes.length)||[];
   if(guarded.length){
    const dialog=$('gear-protection');
    $('protected-items').textContent=guarded.map(m=>m.name+' +'+m.enhance+(m.equipped?' (장착 중)':'')).join(', ');
    dialog.returnValue='cancel';
    const accept=new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue==='merge'),{once:true}));
    dialog.showModal();
    if(!await accept||screen!=='equipment')return;
    const fresh=readSave();
    if(JSON.stringify(fresh)!==JSON.stringify(previous)){
     saved=fresh;renderEquipment();$('gear-status').textContent='보유 정보가 바뀌었어요. 재료를 다시 확인해 주세요.';return;
    }
   }
  }
  const result=kind==='merge'?E.merge(previous,ref):kind==='enhance'?E.enhance(previous,ref,gearEnhancementRandom):E.equip(previous,ref);
  if(!result){$('gear-status').textContent=kind==='merge'?'같은 장비·같은 등급 3개가 필요해요.':kind==='enhance'?'강화 재료와 골드를 확인해 주세요.':'보유한 장비를 선택해 주세요.';renderEquipment();return;}
  saved=kind==='equip'?result:result.save;
  if(!persist()){saved=previous;$('gear-status').textContent='저장하지 못했어요. 골드와 장비 재료는 유지돼요.';renderEquipment();return;}
  if(kind!=='equip'){
   gearState.selected=result.item?.uid||null;gearState.grade='all';
   const filtered=E.instances(saved).filter(e=>gearState.slot==='all'||e.slot===gearState.slot);gearState.page=Math.max(0,Math.floor(filtered.findIndex(e=>e.uid===result.item?.uid)/30));
   $('gear-status').textContent=kind==='merge'?result.item.grade+'등급 '+result.item.name+' 합성 완료 · 새 장비 선택됨':result.success?result.item.name+' +'+result.item.enhance+' 강화 성공!':result.outcome==='destroyed'?'강화 실패 · '+result.from.name+' 파괴':result.outcome==='downgrade'?'강화 실패 · +'+result.from.enhance+' → +'+result.item.enhance:'강화 실패 · 단계 유지';
   gearForge={kind,result};$('gear-forge-content').innerHTML=TAILSPELL_EQUIPMENT_VIEW.forge(E,result,kind);$('gear-forge').classList.remove('hidden');
   if(kind==='enhance'&&!reducedMotion.matches&&$('gear-forge').ownerDocument)animateEnhancement(result);
   $('gear-forge-content').querySelector('[data-gear-forge-close]')?.focus();playSound(kind==='enhance'&&!result.success?'hurt':'reward');
  }else{const item=E.get(saved,ref);gearState.selected=item.uid;$('gear-status').textContent=item.equipped?'장착했어요. 다음 모험부터 적용돼요.':'장착을 해제했어요.';}
  renderEquipment();
 };
 try{if(navigator.locks)await navigator.locks.request(DATA.saveKey+'-draw',change);else await change();}catch(_){$('gear-status').textContent='장비를 변경하지 못했어요. 다시 시도해 주세요.';}finally{gearBusy=!!gearForge;}
}
function gearValue(key){return g?.gear?.[key]||0;}
function hasGear(effect){return !!g?.gear?.effects?.includes(effect);}

function gearProcRank(id){return g?.gear?.procs?.[id]||0;}
function gearSurging(){return !!g&&g.worldClock<(g.gearSurgeUntil||0);}
function equipmentEcho(ratio,art='star'){
 const id=g.runCharacter==='dori'?'cannon':'star';if(!g.weapons[id])return false;const before=g.shots.length;
 if(!fireWeapon(id))return false;for(let i=before;i<g.shots.length;i++){g.shots[i].damage*=ratio;g.shots[i].gearProc=true;}gearSpark(art);return true;
}
function gearSpark(id,x=g.player.x,y=g.player.y){
 const entry=TAILSPELL_EQUIPMENT.entries.find(e=>e.id===id);if(!entry||g.effects.length>=190)return;
 loadSprite('equipment_'+id,entry.art);g.effects.push({kind:'gearProc',art:id,x,y,life:.65,max:.65});
}
function addGearShield(amount,seconds,id){
 const p=g.player,value=Math.min(p.maxHp*.25,Math.max(0,amount));if(!value)return;
 g.gearShield=Math.max(g.gearShield||0,value);g.gearShieldUntil=g.worldClock+seconds;gearSpark(id);
}
function healingMultiplier(){return 1+passiveValue('honeypouch')+gearValue('healing');}
function healPlayer(amount){
 const p=g.player,healed=Math.max(0,Math.min(p.maxHp-p.hp,amount)),excess=Math.max(0,amount-healed);p.hp+=healed;
 if(excess>0&&hasGear('overhealShield'))addGearShield(Math.min(excess,p.maxHp*.15),8,'ribbon');return healed;
}
function updateEquipment(){
 if(!g?.gear)return;const now=g.worldClock,t=g.gearTimers;
 if(g.gearShieldUntil<=now)g.gearShield=0;
 if(hasGear('powerSurge')&&now>=t.surge){t.surge=now+12;g.gearSurgeUntil=now+4;gearSpark('bone');g.effects.push({kind:'gearPowerSurge',life:4,max:4});}
 if(hasGear('periodicShield')&&now>=t.shield){t.shield=now+20;addGearShield(g.player.maxHp*.15,10,'bell');}
 if(hasGear('basicEcho')&&now>=t.echo&&equipmentEcho(.50))t.echo=now+8;
 const echo=gearProcRank('echo'),barrier=gearProcRank('barrier');
 if(echo&&now>=t.affixEcho&&equipmentEcho(.30+.10*(echo-1)))t.affixEcho=now+12;
 if(barrier&&now>=t.affixShield){t.affixShield=now+24;addGearShield(g.player.maxHp*.05*barrier,6,'bell');}
}
function equipmentHit(enemy,actual,id,crit){
 if(!g?.gear||g.done||screen!=='playing'||actual<=0)return;
 const now=g.worldClock,t=g.gearTimers;
 if(hasGear('bossStrike')&&!enemy.dead&&(enemy.isBoss||enemy.kind==='boss')&&now>=t.boss){t.boss=now+5;gearSpark('duck',enemy.x,enemy.y);deal(enemy,actual*.50,id,{finalDamage:true,gearProc:true,critAllowed:false});}
 const bursts=[];
 if(hasGear('splash')&&now>=t.splash){t.splash=now+5;bursts.push(['tennis',.30]);}
 if(crit&&hasGear('criticalBurst')&&now>=t.crit){t.crit=now+3;bursts.push(['fang',.25]);}
 for(const [art,ratio] of bursts){
  gearSpark(art,enemy.x,enemy.y);let count=0;
  for(const other of g.enemies){if(other===enemy||other.dead||distance(enemy.x,enemy.y,other.x,other.y)>1.25+other.r)continue;deal(other,actual*ratio,id,{finalDamage:true,gearProc:true,critAllowed:false});if(++count>=5||g.done||screen!=='playing')break;}
 }
 const mark=gearProcRank('mark'),leech=gearProcRank('leech'),push=gearProcRank('push'),blast=gearProcRank('burst');
 if(mark&&!enemy.dead&&(enemy.isBoss||enemy.kind==='boss')&&now>=t.affixBoss){t.affixBoss=now+8;gearSpark('duck',enemy.x,enemy.y);deal(enemy,actual*(.30+.10*(mark-1)),id,{finalDamage:true,gearProc:true,critAllowed:false});}
 if(leech&&now>=t.affixHeal){t.affixHeal=now+10;healPlayer(g.player.maxHp*.01*leech*healingMultiplier());g.effects.push({kind:'healingPickup',x:g.player.x,y:g.player.y,life:.6,max:.6});}
 if(push&&!enemy.dead&&!enemy.isBoss&&enemy.kind!=='boss'&&now>=t.affixPush){t.affixPush=now+6;knock(enemy,atan(g.player.x,g.player.y,enemy.x,enemy.y),.25+.10*(push-1));gearSpark('leaf',enemy.x,enemy.y);}
 if(blast&&now>=t.affixBurst){t.affixBurst=now+6;gearSpark('tennis',enemy.x,enemy.y);let count=0;for(const other of g.enemies){if(other===enemy||other.dead||distance(enemy.x,enemy.y,other.x,other.y)>1.15+other.r)continue;deal(other,actual*(.20+.05*(blast-1)),id,{finalDamage:true,gearProc:true,critAllowed:false});if(++count>=3||g.done||screen!=='playing')break;}}

}
let achievementFilter='all',achievementPeriod='daily',achievementClaimBusy=false,missionViewTimer=null;
function achievementRows(){return achievementPeriod==='challenge'?TAILSPELL_ACHIEVEMENTS.list(saved):TAILSPELL_MISSIONS.list(saved,achievementPeriod);}
function syncAchievementHistory(){
 const previous=saved,next=TAILSPELL_ACHIEVEMENTS.migrate(saved,{runs:rankRuns,recipes:AWAKENING_RECIPES});
 if(next===previous)return;
 saved=next;if(!persist())saved=previous;
}
function checkpointAchievements(){
 if(!g)return;g.missionResetAt=TAILSPELL_MISSIONS.nextReset();if(g.debugUsed)return;
 const run={stage:!!g.stage,time:g.t,kills:g.totalKills,bosses:g.achievementBossKills||0,
  blooms:Object.keys(g.weapons).filter(id=>weaponStage(g.weapons[id])>=1),awakenings:Object.keys(g.weapons).filter(id=>fullyAwakened(id))};
 const previous=saved,result=TAILSPELL_ACHIEVEMENTS.record(saved,run,g.achievementCheckpoint),missions=TAILSPELL_MISSIONS.record(result.save,run,g.missionCheckpoint);
 if(JSON.stringify(missions.save.achievements)===JSON.stringify(previous.achievements)&&JSON.stringify(missions.save.missions)===JSON.stringify(previous.missions)){g.achievementCheckpoint=result.checkpoint;g.missionCheckpoint=missions.checkpoint;return;}
 saved=missions.save;if(persist()){g.achievementCheckpoint=result.checkpoint;g.missionCheckpoint=missions.checkpoint;}else saved=previous;
}
function achievementMenuBadge(){
 const ready=TAILSPELL_ACHIEVEMENTS.list(saved).filter(a=>a.status==='ready').length+TAILSPELL_MISSIONS.ready(saved),badge=$('achievements-ready');
 badge.hidden=!ready;badge.textContent=String(ready);$('achievements-btn').setAttribute('aria-label','도전과제'+(ready?' · 받을 보상 '+ready+'개':''));
}
function renderAchievements(){
 const list=$('achievement-list'),filters=$('achievement-filters'),top=list.scrollTop,left=filters.scrollLeft;
 const recurring=achievementPeriod!=='challenge',rows=achievementRows(),view=TAILSPELL_ACHIEVEMENT_VIEW.render(rows,recurring?TAILSPELL_MISSIONS.groups:TAILSPELL_ACHIEVEMENTS.groups,recurring?'all':achievementFilter);
 $('mission-periods').innerHTML=[['daily','일일 미션'],['weekly','주간 미션'],['challenge','누적 도전']].map(([id,name])=>'<button type="button" data-mission-period="'+id+'" aria-pressed="'+(id===achievementPeriod)+'">'+name+'</button>').join('');
 $('achievement-filters').hidden=recurring;
 const end=recurring?TAILSPELL_MISSIONS.periods()[achievementPeriod].end:0,remaining=Math.max(0,Math.ceil((end-Date.now())/60000));
 $('mission-reset').textContent=recurring?(achievementPeriod==='daily'?'매일 00:00 초기화':'매주 일요일 22:00 초기화')+' · 한국시간 · '+Math.floor(remaining/60)+'시간 '+remaining%60+'분 남음':'도전과제 30개 · 최초 달성 시 보상을 받아요.';
 $('achievement-summary').textContent='달성 '+view.complete+' / '+rows.length;
 $('achievement-received').textContent='보상 받음 '+view.claimed+'개 · 받을 보상 '+view.ready+'개';
 $('achievement-filters').innerHTML=view.nav;$('achievement-list').innerHTML=view.cards;
 list.scrollTop=top;filters.scrollLeft=left;
 $('achievement-claim-all').disabled=!view.ready||achievementClaimBusy;achievementMenuBadge();
}
function achievementHint(){return achievementPeriod!=='challenge'?'스테이지·무한 생존 모두 진행돼요. 받은 장비 상자는 캡슐 뽑기에서 열 수 있어요.':TAILSPELL_ACHIEVEMENTS.list(saved).some(a=>a.adjustment)?'보상이 상향됐어요. 이미 받은 과제도 차액을 받을 수 있어요.':'누적 도전 보상은 최초 달성 시 한 번만 받을 수 있어요.';}
function openAchievements(period='daily'){syncAchievementHistory();achievementPeriod=['daily','weekly','challenge'].includes(period)?period:'daily';achievementFilter='all';renderAchievements();$('achievement-list').scrollTop=0;$('achievement-filters').scrollLeft=0;$('achievement-status').textContent=achievementHint();setScreen('achievements');refreshMissionClock();}
function refreshMissionClock(){clearTimeout(missionViewTimer);missionViewTimer=setTimeout(()=>{if(screen==='achievements'){renderAchievements();refreshMissionClock();}},Math.max(250,Math.min(60000,TAILSPELL_MISSIONS.nextReset()-Date.now()+50)));}
function closeAchievements(){clearTimeout(missionViewTimer);setScreen('menu');renderMenu();$('achievements-btn').focus({preventScroll:true});}
function showMissionReceipt(result){
 const dialog=$('mission-receipt');
 if(!dialog?.showModal)return;
 const types=[['gold','골드','pastel-ui-v5619/coin.webp'],['boxes','장비 상자','equipment-v51821/chest.webp'],['tickets','캡슐 교환권','capsule-v5916/capsule.webp']];
 const amount=(key,n)=>key==='gold'?n.toLocaleString('ko-KR')+' 골드':key==='boxes'?'장비 상자 '+n+'개':'캡슐 교환권 '+n+'장';
 const total=$('receipt-total'),lines=$('receipt-lines');
 total.replaceChildren();lines.replaceChildren();
 for(const [key,label,asset] of types){
  if(!result[key])continue;
  const tile=document.createElement('strong'),img=new Image();
  img.src='./assets/'+asset;img.alt='';
  tile.append(img,amount(key,result[key]));total.append(tile);
 }
 for(const reward of result.rewards){
  const line=document.createElement('li'),name=document.createElement('span'),value=document.createElement('b');
  name.textContent=reward.name;
  value.textContent=types.filter(([key])=>reward[key]).map(([key])=>amount(key,reward[key])).join(' · ');
  line.append(name,value);lines.append(line);
 }
 dialog.onkeydown=e=>e.stopPropagation();
 dialog.onkeyup=e=>e.stopPropagation();
 dialog.showModal();
}
async function claimAchievements(id){
 if(achievementClaimBusy||screen!=='achievements')return;achievementClaimBusy=true;
 const purchase=()=>{
  if(screen!=='achievements')return;
  const previous=readSave(),period=String(id).startsWith('daily-')?'daily':String(id).startsWith('weekly-')?'weekly':id==='all'?achievementPeriod:'challenge';
  const result=period==='challenge'?TAILSPELL_ACHIEVEMENTS.claim(previous,id):TAILSPELL_MISSIONS.claim(previous,period,id);saved=previous;
  if(!result){renderAchievements();return;}
  saved=result.save;if(!persist()){saved=previous;$('achievement-status').textContent='저장하지 못했어요. 보상은 다시 받을 수 있어요.';renderAchievements();return;}
  $('achievement-status').textContent=result.rewards.length+'개 보상 획득 · '+[result.gold?result.gold.toLocaleString('ko-KR')+' 골드':'',result.tickets?'캡슐 교환권 '+result.tickets+'장':'',result.boxes?'장비 상자 '+result.boxes+'개':''].filter(Boolean).join(' · ');
  playSound('reward');renderMenu();renderAchievements();successCheck($('achievement-status'));$('achievement-claim-all').focus({preventScroll:true});showMissionReceipt(result);
 };
 try{if(navigator.locks)await navigator.locks.request(DATA.saveKey+'-draw',purchase);else purchase();}
 catch(_){$('achievement-status').textContent='보상을 받지 못했어요. 다시 시도해 주세요.';}
 finally{achievementClaimBusy=false;if(screen==='achievements')$('achievement-claim-all').disabled=!achievementRows().some(a=>a.status==='ready');}
}
const opts={numbers:true,particles:true,shake:true,autoPause:false,volume:45,musicVolume:30};
try{let s=JSON.parse(localStorage.getItem(DATA.saveKey+'_settings')||'null');if(s)Object.assign(opts,s);}catch(e){}
function saveSettings(){try{localStorage.setItem(DATA.saveKey+'_settings',JSON.stringify(opts));}catch(e){}}
let audioContext=null,audioGain=null,musicGain=null,musicSession=null;
const soundTimes={};
// Each note is delay, starting pitch, ending pitch, length, gain and waveform.
const GAME_SOUNDS={
 cannon:[.18,[[0,840,1320,.055,.035,'sine'],[.045,1320,680,.085,.03,'sine']]],
 tap:[.07,[[0,620,500,.048,.065,'triangle']]],
 cast:[.14,[[0,420,730,.065,.040,'sine'],[.028,920,810,.077,.023,'triangle']]],
 flowerBloom:[.28,[[0,520,620,.10,.070,'triangle'],[.045,780,1030,.13,.050,'sine']]],
 hit:[.19,[[0,300,195,.07,.047,'triangle']]],
 pickup:[.105,[[0,880,1175,.072,.040,'sine']]],
 reward:[.22,[[0,523,523,.12,.06,'triangle'],[.066,784,784,.18,.046,'sine']]],
 sweep:[.7,[[0,580,152,.31,.092,'triangle'],[.05,110,63,.27,.09,'sine'],[.11,880,1055,.15,.040,'sine'],[.19,1240,1180,.19,.036,'sine']]],
 level:[.26,[[0,523,523,.15,.09,'triangle'],[.075,659,659,.18,.08,'triangle'],[.15,880,880,.27,.06,'sine']]],
 hurt:[.20,[[0,190,106,.17,.13,'triangle'],[0,131,75,.19,.045,'sine']]],
 boss:[.65,[[0,196,196,.28,.09,'triangle'],[.15,233,233,.34,.08,'triangle'],[.30,146,110,.45,.10,'sine']]],
 clear:[.65,[[0,523,523,.22,.09,'triangle'],[.1,659,659,.23,.072,'triangle'],[.2,784,784,.26,.06,'triangle'],[.3,1047,1047,.40,.065,'sine']]],
 end:[.65,[[0,440,440,.16,.07,'triangle'],[.11,349,349,.24,.065,'triangle'],[.22,262,262,.34,.07,'sine']]]
};
function soundVolume(key,fallback){
 return Number.isFinite(opts[key])?clamp(opts[key],0,100):fallback;
}
function effectVolume(){return soundVolume('volume',45);}
function musicVolume(){return soundVolume('musicVolume',30);}
function syncSoundVolume(){
 if(audioGain)audioGain.gain.setTargetAtTime(effectVolume()/100,audioContext.currentTime,.025);
}
async function unlockSound(){
 if(!effectVolume()&&!musicVolume())return;
 const AudioEngine=window.AudioContext||window.webkitAudioContext;
 if(!AudioEngine)return;
 try{
  if(!audioContext){
   audioContext=new AudioEngine();
   audioGain=audioContext.createGain();
   audioGain.gain.value=effectVolume()/100;
   audioGain.connect(audioContext.destination);
   musicGain=audioContext.createGain();
   musicGain.gain.value=musicVolume()/100;
   musicGain.connect(audioContext.destination);
  }
  if(audioContext.state!=='running')await audioContext.resume();
 }catch(_){}
}
function playSound(name){
 if(audioContext?.state!=='running'||!effectVolume()||document.hidden)return false;
 const [spacing,notes]=GAME_SOUNDS[name],now=audioContext.currentTime;
 if(now-(soundTimes[name]??-Infinity)<spacing)return false;
 soundTimes[name]=now;
 for(const [delay,startPitch,endPitch,duration,volume,wave] of notes){
  scheduleTone(audioGain,now+delay,duration,startPitch,endPitch,volume,wave,.012);
 }
 return true;
}
function scheduleTone(bus,start,duration,startPitch,endPitch,volume,wave,attack){
 const end=start+duration;
 const tone=audioContext.createOscillator(),envelope=audioContext.createGain();
 tone.type=wave;
 tone.frequency.setValueAtTime(startPitch,start);
 tone.frequency.exponentialRampToValueAtTime(endPitch,end);
 envelope.gain.setValueAtTime(.0001,start);
 envelope.gain.exponentialRampToValueAtTime(volume,start+attack);
 envelope.gain.exponentialRampToValueAtTime(.0001,end);
 tone.connect(envelope);
 envelope.connect(bus);
 tone.start(start);
 tone.stop(end);
 tone.onended=()=>{tone.disconnect();envelope.disconnect();};
}
// Each bar has a MIDI chord (bass first) and a melody in eighth notes. Zero is a rest.
const MUSIC_TRACKS={
 menu:{bpm:80,arp:[0,2,1,2,1,2],bars:[
  [[48,60,64,67],[72,0,76,79,0,76]],[[45,60,64,69],[74,0,72,69,0,67]],
  [[41,60,65,69],[69,0,72,77,76,72]],[[43,59,62,67],[71,74,72,67,0,0]],
  [[48,59,64,67],[76,0,79,83,79,76]],[[45,60,64,69],[72,76,81,79,76,72]],
  [[41,60,64,69],[77,76,72,69,67,69]],[[43,62,65,69],[74,0,71,67,0,0]]
 ]},
 field:{bpm:96,arp:[0,1,2,3,1,2,3,2],bars:[
  [[50,62,65,69],[69,0,72,74,0,76,74,72]],[[46,62,65,69],[70,0,69,65,67,0,69,0]],
  [[41,60,65,69],[72,0,77,76,72,69,0,72]],[[48,60,64,67],[76,74,72,0,67,0,0,67]],
  [[50,62,65,69],[69,74,77,0,76,74,72,69]],[[46,62,65,69],[70,0,74,77,0,74,72,70]],
  [[43,62,67,70],[67,0,70,72,74,72,70,67]],[[45,61,64,69],[69,72,76,74,73,69,0,0]]
 ]},
 boss:{bpm:128,arp:[0,2,0,3,0,2,1,3],bars:[
  [[38,57,62,65],[74,0,77,76,0,74,72,69]],[[34,53,58,62],[70,0,74,77,76,74,70,0]],
  [[43,55,58,62],[79,77,74,0,70,74,77,74]],[[45,57,61,64],[76,0,73,76,79,76,73,0]],
  [[38,57,62,65],[74,77,81,0,79,77,76,74]],[[36,55,60,64],[72,0,76,79,77,76,72,0]],
  [[34,53,58,62],[70,74,77,0,74,70,69,65]],[[45,55,61,64],[69,73,76,79,76,73,0,0]]
 ]}
};
function musicScene(){
 if(document.hidden||screen==='result'||!musicVolume())return null;
 if(!g)return 'menu';
 return g.boss&&!g.boss.dead?'boss':'field';
}
function playMusicNote(bus,at,length,midi,volume,wave,attack){
 const hz=440*2**((midi-69)/12);
 scheduleTone(bus,at,length,hz,hz,volume,wave,attack);
}
function queueMusicStep(session){
 const {track,index,next,bus}=session;
 const steps=track.arp.length,step=index%steps;
 const [chord,melody]=track.bars[Math.floor(index/steps)%track.bars.length];
 const beat=30/track.bpm,boss=session.scene==='boss';
 if(step===0){
  for(const note of chord.slice(1))playMusicNote(bus,next,beat*(steps+.16),note,.022,'sine',.18);
 }
 const picked=track.arp[step];
 playMusicNote(bus,next,beat*(picked===0?1.55:1.16),chord[picked],picked===0?.075:.038,boss?'triangle':'sine',.024);
 if(melody[step]){
  const hold=melody[(step+1)%steps]===0?1.52:1.06;
  playMusicNote(bus,next,beat*hold,melody[step],boss?.065:.082,'triangle',.020);
  playMusicNote(bus,next+.065,beat*hold,melody[step]+12,.014,'sine',.036);
 }
 session.index++;
 session.next+=beat;
}
function updateMusic(){
 const scene=musicScene();
 if(audioContext?.state!=='running'||!musicGain)return;
 const now=audioContext.currentTime;
 if(scene!==(musicSession?.scene??null)){
  if(musicSession){
   const oldBus=musicSession.bus;
   oldBus.gain.setTargetAtTime(0,now,.08);
   setTimeout(()=>oldBus.disconnect(),650);
   musicSession=null;
  }
  if(scene){
   const bus=audioContext.createGain();
   bus.gain.value=0;
   bus.connect(musicGain);
   musicSession={scene,bus,track:MUSIC_TRACKS[scene],index:0,next:now+.04,level:null};
  }
 }
 if(!musicSession)return;
 const level=!g||screen==='playing'||screen==='intro'?1:.44;
 if(musicSession.level!==level){
  musicSession.level=level;
  musicSession.bus.gain.setTargetAtTime(level,now,.14);
 }
 if(musicSession.next<now)musicSession.next=now+.025;
 while(musicSession.next<now+.14)queueMusicStep(musicSession);
}
let needsDraw=true;
function rewardBurst(){
 if(!opts.particles||reducedMotion.matches||!$('app').animate)return;
 $('app').querySelector('.reward-burst')?.remove();
 const layer=document.createElement('div');
 layer.className='reward-burst';layer.setAttribute('aria-hidden','true');
 const count=touchDisplay.matches?15:24;
 // A deterministic fan keeps cosmetic randomness out of combat.
 for(let i=0;i<count;i++){
  const piece=document.createElement(i%3===1?'img':'span');
  if(i%3===1)piece.src='./assets/cream-icons/paw.svg';
  else if(i%3===0)piece.textContent='★';
  else piece.className='petal';
  layer.append(piece);
 }
 $('app').append(layer);
 Array.from(layer.children).forEach((piece,i)=>{
  const angle=(i*7%count)/count*Math.PI*2;
  const x=Math.cos(angle)*(25+i%5*4),y=Math.sin(angle)*24;
  const point=(k,fall)=>'translate('+x*k+'vmin,'+(y*k+fall)+'vmin) rotate('+Math.round(k*(i%2?280:-240))+'deg)';
  piece.animate([{opacity:0,transform:point(0,0)},{opacity:1,transform:point(.55,-4),offset:.22},
   {opacity:1,transform:point(.9,2),offset:.62},{opacity:0,transform:point(1,22)}],
   {duration:790+i%5*40,easing:'ease-out',fill:'forwards'});
 });
 setTimeout(()=>layer.remove(),1000);
}
function successCheck(target){
 if(!target?.ownerDocument||!target.append)return;
 target.querySelector('.reward-tick')?.remove();
 const tick=document.createElement('span');
 tick.className='reward-tick';tick.setAttribute('aria-hidden','true');
 tick.innerHTML='<svg viewBox="0 0 24 24"><path d="M5 12l5 5L19 7" stroke="white" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg>';
 target.classList.add('tick-host');target.append(tick);
 if(!reducedMotion.matches)tick.querySelector('path').animate?.([{strokeDasharray:'1',strokeDashoffset:1},{strokeDasharray:'1',strokeDashoffset:0}],{duration:310});
 setTimeout(()=>{tick.remove();if(!target.querySelector('.reward-tick'))target.classList.remove('tick-host');},1250);
}
function purchaseError(button){
 if(!button?.animate||reducedMotion.matches||!opts.shake)return;
 button.animate([0,-4,4,-2,2,0].map(x=>({translate:x+'px 0'})),{duration:240});
}
// Disabled controls do not dispatch click. Keep the native purchase guard.
document.addEventListener('pointerdown',event=>{
 const b=event.target.closest?.('button:disabled');
 if(!b||event.button!==0)return;
 if(b.dataset.shortfall==='true'||b.hasAttribute('data-character')||
    (b.hasAttribute('data-upgrade')&&b.parentElement.querySelector('small'))||
    (b.hasAttribute('data-gear-enhance')&&b.nextElementSibling?.textContent.includes('골드 부족')))purchaseError(b);
},true);
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function swapPauseIcon(paused){
 const icon=$('pause-btn').querySelector('img');
 if(!icon)return;
 icon.src=paused?'./assets/cream-icons/resume.svg':'./assets/cream-icons/pause.svg';
 $('pause-btn').setAttribute('aria-label',paused?'일시정지 중':'일시정지');
 if(reducedMotion.matches)return;
 const target=paused?$('resume').querySelector('img'):icon;
 target?.animate?.([{opacity:0,transform:'scale(.58) rotate(-32deg)'},{opacity:1,transform:'scale(1) rotate(0)'}],{duration:195,easing:'ease-out'});
}
function revealHeading(el){
 if(!el?.animate||reducedMotion.matches)return;
 const text=el.textContent;
 el.textContent='';
 Array.from(text).forEach((letter,i)=>{
  if(letter===' '){el.append(' ');return;}
  const glyph=document.createElement('span');
  glyph.className='heading-letter';glyph.textContent=letter;glyph.style.display='inline-block';el.append(glyph);
  glyph.animate([{opacity:0,transform:'translateY(.24em)'},{opacity:1,transform:'translateY(0)'}],
   {duration:220,delay:Math.min(i,12)*26,fill:'backwards',easing:'ease-out'});
 });
}
function setScreen(s){
 if(s!=='playing'||screen!=='playing'){keys.clear();clearTouch();}
 const previous=screen;
 if(previous==='slot-reward'&&s!=='slot-reward')slotMachineView?.cancel();
 if(s!==previous)$('app').querySelector('.reward-burst')?.remove?.();
 screen=s;needsDraw=true;$('app').dataset.screen=s;
 if(s==='menu'||s==='result'){toastTimer=0;$('toast').classList.add('hidden');}for(const id of ['menu','stages','achievements','equipment','nickname-setup','costume-shop','school','lucky-draw','slot-reward','cards','evolution','pause','result','settings','codex','leaderboard'])$(id).classList.toggle('hidden',id!==s);
 $('hud').classList.toggle('hidden',!g || s==='menu'||s==='stages'||s==='achievements'||s==='equipment'||s==='costume-shop'||s==='school'||s==='lucky-draw'||s==='settings'||s==='codex'||s==='leaderboard');$('touch-pad').classList.toggle('hidden',s!=='playing');
 $('hud').inert=s!=='playing';
 const focusTarget={
  menu:'start',stages:'stages-back',achievements:'achievements-back',equipment:'gear-back','lucky-draw':'draw-title','costume-shop':'shop-title',school:'school-title',
  cards:'cards-title',evolution:'evo-title',pause:'resume',codex:'codex-back',
  result:'retry',settings:'settings-title',leaderboard:'leaderboard-title'
 }[s];
 if(focusTarget)$(focusTarget).focus({preventScroll:true});
 resizePlayfield();
 if(s==='menu'&&(previous!=='menu'||nicknameConfirmed()))revealHeading(document.querySelector('.tailspell-brand h1'));
 if(s==='stages'&&previous!==s)revealHeading($('stage-chapter-title'));
 if(s!==previous)setPauseExit(false);
 if(s!==previous&&(s==='pause'||previous==='pause'))swapPauseIcon(s==='pause');
 if(s==='settings'&&previous!==s)closeSaveTransfer(false);
 if(s==='playing'&&previous==='pause'&&!touchDisplay.matches)$('pause-btn').focus({preventScroll:true});
}
let toastTimer=0,toastMotion=null;
function animateToast(out){
 const el=$('toast');
 toastMotion?.cancel();
 toastMotion=null;
 if(reducedMotion.matches||!el.animate)return;
 // Individual translate preserves the centering transform of the glass panel.
 const frames=[{opacity:0,translate:'0 7px'},{opacity:1,translate:'0 0'}];
 toastMotion=el.animate(out?frames.reverse():frames,{duration:out?150:180,easing:'ease-out',fill:out?'forwards':'none'});
}
function showToast(t,duration=2.5){
 const el=$('toast');
 el.textContent=t;el.classList.remove('hidden');toastTimer=duration;
 animateToast(false);
}
function tickToast(delta){
 if(toastTimer<=0)return;
 const previous=toastTimer;
 toastTimer=Math.max(0,toastTimer-delta);
 if(!toastTimer){$('toast').classList.add('hidden');toastMotion?.cancel();toastMotion=null;}
 else if(previous>.17&&toastTimer<=.17)animateToast(true);
}
// [minute, normal HP, normal contact damage, movement speed, pack factor, stage]
const FOREST_DIFFICULTY=[
 [0,1,1,1,1,'새싹 숲'],[1.5,1.25,1.13,1.025,1.07,'꽃길'],
 [3,1.58,1.29,1.05,1.14,'깊어지는 숲'],[4.5,1.98,1.48,1.075,1.20,'버섯 고개'],
 [6,2.48,1.69,1.10,1.26,'그림자 숲'],[8,3.30,2.02,1.13,1.34,'별빛 폭풍'],
 [10,4.16,2.37,1.16,1.41,'가시 숲'],[12,5.10,2.72,1.19,1.48,'달빛 숲'],
 [15,6.55,3.27,1.23,1.57,'폭풍 전야'],[18,8.11,3.83,1.27,1.66,'끝없는 밤'],
 [21,9.79,4.42,1.31,1.75,'심연의 입구'],[24,11.57,5.04,1.35,1.84,'심연의 숲'],
 [30,15.42,6.33,1.42,2.02,'깊은 심연']
];
function forestDanger(t){
 const minute=Math.max(0,(Number(t)||0)/60);
 const nextIndex=FOREST_DIFFICULTY.findIndex(row=>row[0]>minute);
 const index=nextIndex<0?FOREST_DIFFICULTY.length-1:nextIndex-1;
 const [start,hp,contact,speed,spawns,label]=FOREST_DIFFICULTY[index];
 const elapsed=minute-start;
 const next=FOREST_DIFFICULTY[index+1];
 const blend=(value,column,lateRate)=>next?value+(next[column]-value)*elapsed/(next[0]-start):value+elapsed*lateRate;
 const contactDamage=blend(contact,2,.20);
 return {label,hp:blend(hp,1,.64),contactDamage,damage:1+(contactDamage-1)*.74,
  speed:Math.min(1.60,blend(speed,3,.011)),spawns:Math.min(2.60,blend(spawns,4,.028))};
}
function difficulty(){
 const stage=g?.stage,diff=forestDanger(encounterTime(g));
 if(stage){
  const rise=stage.pressure-1;
  const pressureTime=clamp((g.t-38)/262,0,1);
  diff.hp*=stage.pressure*(1+.23*pressureTime);
  const dangerRise=rise<=.60?rise:.60+(rise-.60)*.54;
  diff.contactDamage=(1+(diff.contactDamage-1)*.83)*(1+dangerRise*.41+.13*pressureTime);
  diff.damage=(1+(diff.damage-1)*.68)*(1+dangerRise*.36+.10*pressureTime);
  diff.speed*=1+dangerRise*.12+.055*pressureTime;
  diff.spawns*=1+dangerRise*.34+.04*pressureTime;
 }else{
  const openingRamp=clamp((g.t-55)/65,0,1);
  // Let the starting spell still defeat a green slime in one hit.
  diff.hp=1.30+(diff.hp*1.36-1.30)*openingRamp;
  diff.contactDamage*=1.35;
  diff.damage*=1.14;
  diff.speed*=1.08;
 }
 // Extra build slots come with sustained pressure in both game modes.
 const buildup=1-Math.exp(-Math.max(0,g.t-55)/150);
 diff.hp*=1+.24*buildup;
 diff.contactDamage*=1.12;
 diff.damage*=1.10;
 diff.speed*=1.04;
 diff.spawns*=1.12;
 const opening=TAILSPELL_BATTLE_FLOW.opening(g?.t??0);
 diff.hp*=opening.hp;diff.contactDamage*=opening.contact;diff.spawns*=opening.spawns;
 return diff;
}
const CAMPAIGN_CHAPTERS=[...new Set(STAGES.map(stage=>stage.chapter))].map(name=>({
 name,stages:STAGES.filter(stage=>stage.chapter===name)
}));
let campaignChapter=0;
function stageSceneryPreview(map,stageId,locked){
 const layer=(kind,position)=>{
  const prop=map.dressing.find(p=>p.sceneKind===kind),frame=NEMO_STORYBOOK_WORLD.frames[prop.artKey];
  const [x,y,w,h]=frame.rect,[sw,sh]=NEMO_SCENERY_EXPANSION_ART.sheetSizes[frame.sheet]??NEMO_STAGE_SCENE_ART.sheetSizes[frame.sheet]??[1254,1254];
  return `<span class="stage-scenery-layer" style="${position};aspect-ratio:${w}/${h};background-image:url('${ASSET_DATA[frame.sheet]}');background-size:${sw/w*100}% ${sh/h*100}%;background-position:${x/(sw-w)*100}% ${y/(sh-h)*100}%"></span>`;
 };
 return `<span class="stage-preview stage-scenery-preview" style="background-image:url('${ASSET_DATA[map.sceneGroundKey]}')!important">${layer('wall','left:-4%;bottom:1%;width:52%')}${layer('trees','right:-3%;bottom:2%;width:48%')}${layer('gate','left:31%;bottom:-2%;width:33%')}${layer('well','right:0%;bottom:-1%;width:22%')}<b class="stage-marker">${locked?'🔒 ':''}${stageId}</b></span>`;
}
function renderStageChapter(){
 renderStageRecipeRewards();
 const records=saved.stageRecords;
 const seals=Object.values(records).reduce((sum,record)=>sum+[1,2,4].filter(bit=>record.medals&bit).length,0);
 $('stage-progress').textContent=`클리어 ${saved.stagesCleared} / ${STAGES.length} · 훈장 ${seals} / ${STAGES.length*3} · 캡슐 교환권 ${saved.capsuleTickets}장`;
 $('stage-chapters').innerHTML=CAMPAIGN_CHAPTERS.map(({name,stages},index)=>{
  const first=stages[0].id,last=stages.at(-1).id;
  const status=last<=saved.stagesCleared?'cleared':first>saved.stagesCleared+1?'locked':'open';
  return `<option value="${index}" ${index===campaignChapter?'selected':''}>${status==='locked'?'🔒 ':''}${name} · ${first}–${last}</option>`;
 }).join('');
 const chapter=CAMPAIGN_CHAPTERS[campaignChapter],reward=NEMO_CAMPAIGN_RENEWAL.chapterRewards[campaignChapter];
 $('stage-chapter-title').textContent=chapter.name;
 const claimed=saved.chapterRewardsClaimed.includes(reward.id);
 $('stage-route-summary').innerHTML='<div class="chapter-bonus-lead"><img src="./assets/cream-icons/coin.svg" alt=""><div><strong>지역 완주 보너스</strong><span>스테이지 '+reward.lastStage+' 클리어</span></div></div><div class="chapter-bonus-prizes"><span><img src="./assets/cream-icons/coin.svg" alt="">'+reward.gold+' G</span><span><img src="./assets/capsule-v5916/capsule.webp" alt="">교환권 '+reward.tickets+'장</span></div><span class="chapter-bonus-status" data-claimed="'+claimed+'">'+(claimed?'✓ 획득 완료':'첫 완주 보상')+'</span>';
 $('stage-options').innerHTML=chapter.stages.map(stage=>{
  const cleared=stage.id<=saved.stagesCleared,locked=stage.id>saved.stagesCleared+1;
  const status=cleared?'클리어':locked?'잠김':'도전 가능',record=records[stage.id],medals=record?.medals??0;
  const map=CAMPAIGN_MAPS[stage.id-1],preview=map.preview??ASSET_DATA[map.key];
  const goal=`신속: 보스 세 마리를 각각 ${stage.bossEnrageSeconds}초 안에 격파 · 도전: ${stage.challenge.label}`;
  return `<button class="stage-card" type="button" data-stage="${stage.id}" data-theme="${stage.theme}" data-status="${cleared?'cleared':locked?'locked':'next'}" ${locked?'disabled':''} aria-label="스테이지 ${stage.id} ${stage.name}. ${status}. ${goal}">
   <small class="stage-card-status">스테이지 ${stage.id} · ${status}</small><strong>${stage.name}</strong>
   ${stageSceneryPreview(map,stage.id,locked)}
   <span class="stage-boss-name">${stage.title}</span>
   <span class="stage-medals">${[[1,'완주'],[2,'신속'],[4,'도전']].map(([bit,label])=>`<span class="stage-seal" data-earned="${!!(medals&bit)}">${medals&bit?'✦':'◇'} ${label}</span>`).join('')}</span>
   <span class="stage-challenge">${stage.challenge.label}<small>${stage.tactic}</small></span>
   <span class="stage-reward">${NEMO_CAMPAIGN_PROGRESS.recipeMilestones.includes(stage.id)?(saved.stageRecipeRewardsClaimed.includes(stage.id)?'조합법 획득 완료 · ':'각성 조합법 1개 · '):''}${cleared?`재도전 ${stage.replayGold} G`:`첫 완주 ${stage.reward} G${stage.firstClearTickets?' · 교환권 '+stage.firstClearTickets+'장':''}`}</span>
   <small class="stage-best">${record?.bestTime?`최고 기록 ${fmt(record.bestTime)} · 피격 ${record.bestHits}회`:locked?'이전 스테이지를 클리어하면 열려요.':'훈장은 추가 목표예요.'}</small>
  </button>`;
 }).join('');
}
function renderStageRecipeRewards(){
 const pending=NEMO_CAMPAIGN_PROGRESS.pendingRecipes(saved),label='스테이지 달성 보상 받기 · '+pending.length+'개';
 for(const id of ['stage-recipe-menu','stage-recipe-result']){const button=$(id);button.hidden=!pending.length;button.textContent=label;button.disabled=stageRecipeClaimBusy;}
 const milestones=NEMO_CAMPAIGN_PROGRESS.recipeMilestones.map(stage=>{
  const state=saved.stageRecipeRewardsClaimed.includes(stage)?'claimed':pending.includes(stage)?'ready':'locked';
  const status=state==='claimed'?'발견 완료':state==='ready'?'받을 수 있어요':'클리어하면 공개';
  return '<li class="recipe-milestone" data-state="'+state+'"><img src="./assets/recipes-v5131/recipe-scroll.webp" alt=""><div><strong>스테이지 '+stage+'</strong><span class="milestone-state">'+(state==='claimed'?'✓ ':'')+status+'</span></div></li>';
 }).join('');
 $('stage-info').textContent=pending.length?'보상 '+pending.length+'개':'지역 보상';
 $('stage-recipe-banner').innerHTML='<div class="recipe-vault-art"><img src="./assets/stage-v5168/recipe-vault.webp" alt="각성 조합법이 담긴 마법 보물함"></div><div class="recipe-vault-content"><header><div><span class="recipe-eyebrow">스테이지 달성 보상</span><h3>각성 조합법</h3></div>'+(pending.length?'<button class="btn stage-recipe-claim" type="button" data-claim-stage-recipes>보상 '+pending.length+'개 받기</button>':'<span class="recipe-vault-note">미발견 조합법 랜덤 1개씩</span>')+'</header><ol class="recipe-milestones">'+milestones+'</ol></div>';

}
let stageRecipeClaimBusy=false;
async function claimStageRecipeRewards(){
 if(stageRecipeClaimBusy||!['menu','stages','result'].includes(screen))return false;
 stageRecipeClaimBusy=true;renderStageRecipeRewards();
 const grant=()=>{
  const before=readSave(),result=NEMO_CAMPAIGN_PROGRESS.claimRecipes(before,drawRecipes());
  saved=before;if(!result){renderMenu();if(screen==='stages')renderStageChapter();return false;}
  saved=result.save;if(!persist()){saved=before;showToast('보상을 저장하지 못했어요. 다시 받아 주세요.');return false;}
  renderMenu();if(screen==='stages')renderStageChapter();
  $('stage-recipe-rewards').dataset.count=String(result.rewards.length);
  $('stage-recipe-rewards').innerHTML=result.rewards.map(reward=>reward.recipe?
   '<article class="stage-recipe-prize"><div class="prize-stage"><small>스테이지 '+reward.stage+' 달성</small><span>새 발견</span></div><div class="prize-heading"><img class="stage-recipe-scroll" src="'+reward.recipe.art+'" alt="각성 조합법"><div><h3>'+W[reward.recipe.weapon].name+'</h3><span>각성 조합법</span></div></div>'+awakeningCombination(reward.recipe.id)+'<p class="prize-effect">'+reward.recipe.summary+'</p></article>':
   '<article class="stage-recipe-prize prize-ticket"><div class="prize-stage"><small>스테이지 '+reward.stage+' 달성</small><span>수집 완료 보상</span></div><img class="stage-recipe-scroll" src="./assets/capsule-v5916/capsule.webp" alt=""><h3>캡슐 교환권 <b>1장</b></h3><p class="prize-effect">모든 각성 조합법을 발견했어요.</p></article>').join('');
  const dialog=$('stage-recipe-dialog');if(typeof dialog.showModal==='function')dialog.showModal();else dialog.hidden=false;
  playSound('reward');return true;
 };
 try{return navigator.locks?await navigator.locks.request(DATA.saveKey+'_stage_recipe_rewards',grant):grant();}
 finally{stageRecipeClaimBusy=false;renderStageRecipeRewards();}
}
function stageOpen(){
 g=null;
 const next=Math.min(saved.stagesCleared+1,STAGES.length);
 campaignChapter=CAMPAIGN_CHAPTERS.findIndex(({stages})=>stages.some(stage=>stage.id===next));
 renderStageChapter();
 $('stages').querySelector('.stage-board').scrollTop=0;
 setScreen('stages');
}
function stageReward(victory){
 const result=NEMO_CAMPAIGN_PROGRESS.complete(saved,g.stage,{
  victory,debugUsed:!!g.debugUsed,time:g.t,hits:g.hitCount,bossKills:g.stageBossKills,
  awakenings:Object.values(g.weapons).filter(w=>w.awakened).length,xp:g.totalXP,earnedXP:g.earnedXP
 },NEMO_CAMPAIGN_RENEWAL.chapterRewards);
 saved=result.save;g.stageResult=result.result;
 return result.result.gold;
}
function runGold(){
 return g.achievedMinutes*(g.stage?.minuteGold??20)+g.gold;
}
function renderDifficulty(){} // The old 3-choice selector was removed.
function chooseDifficulty(){return;} // Compatibility shim for older test hooks.
// @include combat.js
let visibleBoss=null;
function updateBossMeter(boss){
 const meter=$('boss-meter');
 if(!meter?.ownerDocument)return;
 meter.hidden=!boss||boss.dead;
 if(meter.hidden){visibleBoss=null;return;}
 const percent=Math.ceil(clamp(boss.hp/boss.maxHp,0,1)*100);
 meter.querySelector('progress').value=percent;
 const name=boss.bossDef?.name||MD[boss.kind]?.name||'보스';
 meter.querySelector('strong').textContent=name+' · '+percent+'%';
 if(visibleBoss!==boss){
  visibleBoss=boss;
  if(!reducedMotion.matches)meter.animate?.([{opacity:0,transform:'translateY(-10px) scale(.85)'},{opacity:1,transform:'scale(1.08)'},{transform:'none'}],{duration:600});
 }
}
function updateHUD(){
 if(!g)return;
 const p=g.player,rush=g.rushUntil>g.t||forestFrenzied(),hpRatio=p.hp/p.maxHp,need=getLevelNeed();
 hudText('time',fmt(g.t));
 updateBossMeter(g.boss);
 const clock=$('boss-deadline');clock.hidden=!g.boss;
 if(g.boss)clock.textContent=g.boss.enraged?'보스 격앙':'격앙 '+fmt(Math.max(0,75-(g.t-(g.boss.spawnedAt??g.t))));
 const status=$('pickup-status'),active=[];
 if(rageActive())active.push('광견병 '+Math.ceil(p.rageUntil-g.worldClock)+'초');
 if((p.wardUntil||0)>g.worldClock)active.push('무적 '+Math.ceil(p.wardUntil-g.worldClock)+'초');
 if((p.fortuneUntil||0)>g.worldClock)active.push('골드 2배 '+Math.ceil(p.fortuneUntil-g.worldClock)+'초');
 status.textContent=active.join(' · ');status.hidden=!active.length;
 hudData($('survival-timer'),'rush',rush);
 hudText('hp',`${Math.ceil(p.hp)} / ${Math.ceil(p.maxHp)}`);
 hudFill('hp-fill',hpRatio);
 const playerHud=$('portrait').closest('.hud-player');
 hudData(playerHud,'health',hpRatio<=.25?'low':'normal');hudData(playerHud,'shield',(g.gearShield||0)>0);hudData(playerHud,'power',gearSurging());
 hudData(playerHud,'healing',(p.healUntil||0)>g.worldClock);
 hudData($('app'),'hit',!reducedMotion.matches&&(p.hurtTimer||0)>.13);
 hudText('level',`Lv.${p.level}`);
 hudText('gold-hud',String(g.done?g.gold:runGold()));
 hudText('kills-hud',String(g.totalKills));
 const choosingLevel=g.cardReason==='level'&&(screen==='cards'||screen==='evolution');
 const xpProgress=choosingLevel?1:clamp(p.xp/need,0,1);
 hudFill('xp-fill',xpProgress);
 const xpBar=$('xp-progress'),xpPercent=String(Math.round(xpProgress*100));
 if(xpBar.getAttribute('aria-valuenow')!==xpPercent)xpBar.setAttribute('aria-valuenow',xpPercent);
 const weapons=Object.entries(g.weapons);
 const loadout=weapons.map(([id,w])=>`${id}:${w.lv}:${w.evo}:${w.awakened||''}:${Object.values(w.mastery??{}).join(',')}`).join('|');
 if(loadout!==shownLoadout){
  shownLoadout=loadout;
  $('weapon-slots').innerHTML=weapons.map(([id,w])=>`<div class="slot" role="img" data-awakened="${!!w.awakened}" data-stage="${weaponStage(w)}" aria-label="${W[id].name} · Lv.${w.lv}${weaponStage(w)?' · '+weaponStage(w)+'차 '+weaponStageName(w):''}" title="${W[id].name} · Lv.${w.lv}${weaponStage(w)?' · '+weaponStage(w)+'차 '+weaponStageName(w):''}"><span class="ico" aria-hidden="true">${skillIcon(id,W[id].icon)}</span>${weaponStage(w)?'<span class="weapon-tier-badge" aria-hidden="true"><b>'+weaponStage(w)+'</b></span>':''}<small aria-hidden="true">${weaponStage(w)?'<span class="tier-copy-full">'+(weaponStage(w)===2?'✦ 각성':'✧ 개화')+'</span><span class="tier-copy-short">'+(weaponStage(w)===2?'각성':'개화')+'</span>':'Lv.'+w.lv}</small></div>`).join('');
  $('pause-loadout').innerHTML=weapons.map(([id,w])=>{
   const ranks=Object.values(w.mastery??{}).reduce((total,rank)=>total+rank,0);
   const level=`Lv.${w.lv}${w.awakened?'✦':''}`;
   return `<li data-awakened="${!!w.awakened}" data-stage="${weaponStage(w)}">${skillIcon(id,W[id].icon)}<span>${W[id].name}</span><small>Lv.${w.lv}${weaponStage(w)?'<span class="pause-awakened-label">'+weaponStage(w)+'차 · '+(weaponStage(w)===2?'✦ 각성':'✧ 개화')+'</span>':''}${ranks?` +${ranks}`:''}</small></li>`;
  }).join('');
 }
 const passives=ownedPassives();
 const passiveLoadout=passives.map(([id,rank])=>`${id}:${rank}`).join('|');
 if(passiveLoadout!==shownPassives){
  shownPassives=passiveLoadout;
  $('passive-slots').innerHTML=passives.map(([id,rank])=>{
   const [name,icon]=DATA.passives[id],label=`${name} · Lv.${rank}`;
   return `<div class="passive-slot" role="listitem" aria-label="${label}" title="${label}"><span aria-hidden="true">${skillIcon(id,icon)}</span><small aria-hidden="true">Lv.${rank}</small></div>`;
  }).join('');
 }
 const raging=rageActive();
 hudData($('buffs'),'rage',raging);
 hudText('buffs',[...(raging?['광견병 '+Math.ceil(p.rageUntil-g.worldClock)+'초']:[]),
  ...Object.entries(g.blessings||{}).filter(([id,rank])=>rank>0).map(([id,rank])=>({brave:'⭐',breeze:'🍃',gather:'🧲'}[id]+rank))].join('   '));
}
// Cosmetic wardrobe: saved independently from online ranking.
let shopSelected='default';
function costumeOf(id){return COSTUMES.find(c=>c.id===id)||COSTUMES[0];}
function costumeOwned(id){return costumeOf(id).place?victoryOutfit()?.id===id:saved.costumesOwned.includes(id);}
function activeCharacter(){return NEMO_CHARACTERS.find(c=>c.id===saved.characterEquipped)||NEMO_CHARACTERS[0];}
function costumeForCharacter(outfit,character=activeCharacter().id){
 if(character!=='dori')return outfit;
 const art=outfit.id==='default'?NEMO_CHARACTERS[1]:DORI_WARDROBE[outfit.id];
 return {...outfit,name:outfit.id==='default'?'기본 도리':outfit.name,desc:outfit.id==='default'?'민트 목도리와 도토리 가방을 멘 도리. 삑삑이 공으로 신나게 공격해요.':outfit.desc.replaceAll('니모','도리'),
  portrait:art.portrait,thumbnail:art.thumbnail,atlas:art.atlas,artKey:'dori:'+outfit.id};
}
function selectCharacter(id){
 if(screen!=='menu')return false;const choice=NEMO_CHARACTERS.find(c=>c.id===id);if(!choice)return false;
 const previous={...saved,charactersOwned:[...saved.charactersOwned]};
 if(!saved.charactersOwned.includes(id)){
  if(saved.gold<choice.price)return false;
  saved.gold-=choice.price;saved.charactersOwned.push(id);
 }
 const unlocked=!previous.charactersOwned.includes(id);
 saved.characterEquipped=id;if(!persist()){saved=previous;renderMenu();return false;}renderMenu();if(unlocked)successCheck($('swap-pup'));
 if(unlocked)rewardBurst();
 return true;
}
function renderCharacterSelect(){
 const current=activeCharacter(),next=NEMO_CHARACTERS.find(c=>c.id!==current.id);
 const swap=$('swap-pup'),panel=$('unlock-pup');
 if(!swap.ownerDocument)return;
 panel.hidden=true;
 $('pup-name').textContent=current.name+'  ⇄';
 swap.setAttribute('aria-label',current.name+' 선택 중, '+next.name+'로 전환');
 
 if(saved.charactersOwned.includes(next.id)){
  swap.dataset.character=next.id;swap.onclick=null;panel.replaceChildren();
 }else{
  delete swap.dataset.character;
  panel.innerHTML=`<img src="${next.thumbnail||next.portrait}" alt=""><b>${next.name}</b><button data-character="${next.id}" ${saved.gold<next.price?'disabled':''}>${next.price.toLocaleString('ko-KR')} 골드 해금</button><button aria-label="닫기">×</button>`;
  swap.onclick=()=>{panel.hidden=!panel.hidden};
  panel.lastElementChild.onclick=()=>{panel.hidden=true};
 }
}
function activeCostume(){
 const reward=victoryOutfit();
 return costumeForCharacter(reward&&reward.id===saved.victoryEquipped?reward:costumeOf(saved.costumeEquipped));
}
function syncCostumeVisual(){
 const inRun=g&&['playing','pause','cards','evolution','result'].includes(screen);
 const outfit=inRun?costumeForCharacter(costumeOf(g.runCostume),g.runCharacter):activeCostume();
 loadCostumeAtlas(costumeForCharacter(COSTUMES[0],inRun?g.runCharacter:activeCharacter().id));
 if(outfit.id!=='default')loadCostumeAtlas(outfit);
 if(!sprites.nemo.src.endsWith(outfit.portrait.replace('./','/')))sprites.nemo.src=outfit.portrait;
 $('hero').src=outfit.portrait;
 $('portrait').src=outfit.portrait;
}
let drawMode='collection',drawBusy=false,drawPending=null,drawPreviewCharacter='nemo',shopPreviewCharacter='nemo',shownDrawReward=null;
function renderDrawExclusives(){
 const gallery=$('draw-exclusive-items'),rates=NEMO_DRAW.rates(saved,DRAW_PHOTOS,drawCostumes(),drawRecipes()),pool=NEMO_DRAW.costumePool(saved,drawCostumes()),total=pool.reduce((sum,item)=>sum+item.drawWeight,0);
 gallery.innerHTML=['dreamstar','patisserie','captain'].map(id=>{
  const item=costumeForCharacter(costumeOf(id),drawPreviewCharacter);
  const entry=pool.find(candidate=>candidate.id===id),chance=entry?(100*rates.costume*entry.drawWeight/total).toLocaleString('ko-KR',{maximumFractionDigits:3})+'%':'보유 중 · 추첨 제외';
  return '<figure><img loading="lazy" src="'+(item.thumbnail||item.portrait)+'" alt="'+item.name+' · '+(drawPreviewCharacter==='dori'?'도리':'니모')+'"><figcaption><strong>'+item.name+'</strong><p>체력 +'+item.hp+'<br>공격력 +'+item.attack+'</p><span>획득 확률 '+chance+'</span></figcaption></figure>';
 }).join('');
}
function drawRecipes(){return AWAKENING_RECIPES.map(recipe=>({...recipe,name:W[recipe.weapon].name+' 각성 조합법',art:'./assets/recipes-v5131/recipe-scroll.webp',description:W[recipe.weapon].name+' Lv.7 + '+DATA.passives[recipe.passive][0]+' Lv.5'}));}
function drawCostumes(){return COSTUMES.filter(item=>(item.price>0||item.drawOnly)&&!item.place&&!item.shopOnly).map(item=>({...item,drawWeight:item.drawOnly?1:.875}));}
function drawModel(){return drawMode==='equipment'?TAILSPELL_EQUIPMENT_BOX:NEMO_DRAW;}
function drawQuote(save,count,remaining){return drawMode==='equipment'?TAILSPELL_EQUIPMENT_BOX.quote(save,count):NEMO_CAMPAIGN_PROGRESS.drawQuote(save,count,remaining);}
function updateDrawWallet(){
 if(drawBusy&&(drawPending||$('capsule-stage').dataset.phase==='opening'))return;
 const remaining=drawModel().remainingCount(saved,DRAW_PHOTOS,drawCostumes(),drawRecipes()),complete=remaining===0;
 const single=drawQuote(saved,1,remaining),bulk=drawQuote(saved,10,remaining);
 $('draw-wallet').textContent=saved.gold.toLocaleString('ko-KR');$('ticket-count').textContent=(drawMode==='collection'?`캡슐 교환권 ${saved.capsuleTickets}장`:`보유 장비 상자 ${saved.equipmentBoxTickets}개`);
 $('draw-buy').dataset.shortfall=String(!drawBusy&&!complete&&!single.canAfford);
 $('draw-buy-ten').dataset.shortfall=String(!drawBusy&&!complete&&!bulk.canAfford);
 $('draw-buy').disabled=drawBusy||complete||!single.canAfford;
 $('draw-buy-ten').disabled=drawBusy||complete||!bulk.canAfford;
 const price=quote=>quote.ticketsUsed?`${drawMode==='equipment'?'장비 상자 '+quote.ticketsUsed+'개':'교환권 '+quote.ticketsUsed+'장'}${quote.goldCost?' + '+quote.goldCost.toLocaleString('ko-KR')+' 골드':''}`:quote.goldCost.toLocaleString('ko-KR')+' 골드';
 $('draw-buy').innerHTML=complete?'수집 완료':'<strong>1개 뽑기</strong><span>'+price(single)+'</span>';
 $('draw-buy-ten').innerHTML=complete?'수집 완료':'<strong>'+(bulk.count>0&&bulk.count<10?'남은 '+bulk.count+'개 뽑기':'10개 뽑기')+'</strong><span>'+price(bulk)+'</span>';
 for(const [id,quote] of [['draw-buy',single],['draw-buy-ten',bulk]]){
  if($(id).dataset.shortfall==='true')$(id).innerHTML+='<small class="shortfall-badge">'+(quote.goldCost-saved.gold).toLocaleString('ko-KR')+' 골드 부족</small>';
 }
 $('draw-back').disabled=drawBusy;$('draw-mode-collection').disabled=drawBusy;$('draw-mode-equipment').disabled=drawBusy;
 $('draw-costumes').disabled=drawBusy;
 $('draw-album-open').disabled=drawBusy;$('draw-equipment').disabled=drawBusy;
 $('draw-status').textContent=drawBusy?'':complete?'모든 캡슐 선물을 모았어요!':!single.canAfford?`${single.goldCost-saved.gold} 골드가 부족해요.`:drawMode==='equipment'?'':'';
 const equipmentPity=TAILSPELL_EQUIPMENT.normalize(saved.equipment),pityLimit=TAILSPELL_EQUIPMENT.pity;
 $('draw-pity').hidden=drawMode!=='equipment';
 $('draw-pity-count').textContent=equipmentPity.dryCount+' / '+pityLimit+' · '+(pityLimit-equipmentPity.dryCount)+'개 남음';
 $('draw-pity-track').setAttribute('aria-valuemax',String(pityLimit));$('draw-pity-track').setAttribute('aria-valuenow',String(equipmentPity.dryCount));
 $('draw-pity-fill').style.width=(equipmentPity.dryCount/pityLimit*100)+'%';
 $('draw-pity-track').setAttribute('aria-valuetext',$('draw-pity-count').textContent);
}
function renderDrawCollection(){
 $('draw-photo-count').textContent=`수집 ${DRAW_PHOTOS.filter(p=>saved.photosOwned.includes(p.id)).length}/${DRAW_PHOTOS.length}종`;
 // Photos are requested only for the current album spread.
 $('draw-photos').replaceChildren();
}
function showDrawReward(reward){
 shownDrawReward=reward;
 const panel=$('draw-reward');
 panel.dataset.reveal='false';delete panel.dataset.gearGrade;
 panel.hidden=!reward;
 if(!reward){
  panel.dataset.tier='photo';
  panel.innerHTML='<img class="draw-reward-art" src="./assets/cream-icons/bag.svg" alt=""><h3>어떤 선물이 들어 있을까요?</h3><p>포토카드·장비·코스튬·각성 조합법을 모아 보세요.</p>';
  return;
 }
 if(reward.type==='bundle'){showDrawBundle(reward.rewards);return;}
 if(reward.type==='equipment'){
  const item=reward.item;panel.dataset.tier='equipment';panel.dataset.gearGrade=item.grade;
  panel.innerHTML='<b class="reward-new">NEW</b>'+TAILSPELL_EQUIPMENT_VIEW.icon(item,'gear-reward-icon')+'<h3>'+item.grade+'등급 · '+item.name+'</h3><p>새 장비를 획득했어요.</p><div class="gear-reward-stats">'+TAILSPELL_EQUIPMENT.describe(item).map(s=>'<span>'+s.label+'</span><strong>'+s.text+'</strong>').join('')+'</div>'+(item.grade==='S'?'<p class="gear-reward-effect">S 고유 효과 · '+item.description+'</p>':'')+'<button type="button" class="btn" data-draw-equipment>장비실 열기</button>';
  panel.dataset.reveal='true';return;
 }
 if(reward.type==='recipe'){const item=reward.item;panel.dataset.tier='recipe';panel.innerHTML=`<img class="draw-reward-art" src="${item.art}" alt="각성 조합법"><h3><b class="reward-new">NEW</b> ${item.name}</h3><p>${item.description}</p>${awakeningCombination(item.id)}<p>마법 도감에 조합법이 기록됐어요.</p>`;panel.dataset.reveal='true';return;}
 const {type,duplicate,refund,preview}=reward;
 const item=type==='costume'?costumeForCharacter(reward.item,drawPreviewCharacter):reward.item;
 panel.dataset.tier=type;panel.dataset.photoRank=item.rank||'R';
 const caption=type==='gold'?`수집 완료 보상 · ${reward.amount} 골드`:preview?'포토카드':duplicate?`중복 보상 · ${refund} 골드 환급`:type==='costume'?'새 코스튬 획득!':'컬렉션에 추가했어요.';
 panel.innerHTML=`<img class="draw-reward-art" src="${type==='costume'?item.portrait:item.art}" alt="${item.name}"><h3>${!duplicate&&!preview&&type!=='gold'?'<b class="reward-new">NEW</b> ':''}${item.name}</h3>${type==='photo'?`<span class="photo-grade" data-rank="${item.rank||'R'}">${item.rank||'R'}</span>`:''}<p>${caption}</p>${type==='costume'?'<p>코스튬 상점에서 장착할 수 있어요.</p>':''}`;
 if(!preview)panel.dataset.reveal='true';
}
function showDrawBundle(rewards){
 const panel=$('draw-reward');panel.hidden=false;panel.dataset.tier='bundle';panel.dataset.reveal='true';
 panel.innerHTML='<h3>'+'선물 '+rewards.length+'개</h3><div class="draw-bundle-grid">'+rewards.map(reward=>{
  if(reward.type==='equipment'){const item=reward.item;return '<article class="draw-bundle-item" data-tier="equipment" data-grade="'+item.grade+'"><b class="reward-new">NEW</b>'+TAILSPELL_EQUIPMENT_VIEW.icon(item)+'<strong>'+item.name+'</strong><small>'+item.grade+'등급</small>'+TAILSPELL_EQUIPMENT.describe(item).map(s=>'<small>'+s.label+' '+s.text+'</small>').join('')+(item.grade==='S'?'<small>'+item.description+'</small>':'')+'</article>';}
  const item=reward.type==='costume'?costumeForCharacter(reward.item,drawPreviewCharacter):reward.item;
  const image=reward.type==='costume'?(item.thumbnail||item.portrait):(item.thumb||item.art);
  const caption=reward.type==='recipe'?item.description:reward.type==='gold'?reward.amount+' 골드':reward.duplicate?reward.refund+' 골드 환급':reward.type==='costume'?'새 코스튬':item.rank+' · 새 포토카드';
  return '<article class="draw-bundle-item" data-tier="'+reward.type+'">'+(!reward.duplicate&&reward.type!=='gold'?'<b class="reward-new">NEW</b>':'')+'<img src="'+image+'" alt=""><strong>'+item.name+'</strong><small>'+caption+'</small></article>';
 }).join('')+'</div>';
}
const drawPercent=value=>(100*value).toLocaleString('ko-KR',{maximumFractionDigits:3})+'%';
function rateGroup(label,items,probability){
 if(!items.length)return '';
 const total=items.reduce((sum,item)=>sum+probability(item),0);
 const rows=items.map(item=>'<li>'+item.name+' · '+drawPercent(probability(item))+'</li>').join('');
 return '<li><details><summary>'+label+' · '+items.length+'종 · '+drawPercent(total)+'</summary><ul>'+rows+'</ul></details></li>';
}
function renderDrawRates(){
 const eq=TAILSPELL_EQUIPMENT,data=eq.normalize(saved.equipment);
 if(drawMode==='equipment'){
  const gradeRates=eq.drawWeights(saved);
  $('draw-rate-summary').textContent=eq.grades.map((grade,i)=>grade+' '+gradeRates[i]+'%').join(' · ');
  $('draw-rates').innerHTML='<li>장비 '+eq.pity+'개 안에 A등급 이상 보장 · A·S 획득 시 초기화 · 현재 '+data.dryCount+'개 진행</li>' +eq.grades.map((grade,i)=>rateGroup(grade+'등급',eq.entries,()=>gradeRates[i]/100/eq.entries.length)).join('');
  $('gear-box-grades').innerHTML=eq.grades.map((grade,i)=>'<div data-grade="'+grade+'">'+TAILSPELL_EQUIPMENT_VIEW.icon(eq.item(['bone','leaf','bell','duck'][i]+':'+grade))+'<strong>'+grade+'등급</strong><span>'+eq.weights[i]+'%</span></div>').join('');return;
 }
 const costumes=NEMO_DRAW.costumePool(saved,drawCostumes()),photos=NEMO_DRAW.photoPool(saved,DRAW_PHOTOS),recipes=NEMO_DRAW.recipePool(saved,drawRecipes()),rates=NEMO_DRAW.rates(saved,DRAW_PHOTOS,drawCostumes(),drawRecipes());renderDrawExclusives();
 $('draw-rate-summary').textContent=[photos.length?'새 포토카드 '+drawPercent(rates.photo):'포토카드 수집 완료',costumes.length?'코스튬 '+drawPercent(rates.costume):'코스튬 수집 완료',recipes.length?'각성 조합법 '+drawPercent(rates.recipe):'조합법 수집 완료'].join(' · ');
 const photoTotal=photos.reduce((sum,item)=>sum+item.weight,0),costumeTotal=costumes.reduce((sum,item)=>sum+item.drawWeight,0);
 $('draw-rates').innerHTML=rateGroup('각성 조합법',recipes,()=>rates.recipe/recipes.length)
  +['R','SR','SSR'].map(rank=>rateGroup('포토카드 '+rank,photos.filter(p=>(p.rank||'R')===rank),p=>rates.photo*p.weight/photoTotal)).join('')
  +rateGroup('코스튬',costumes,item=>rates.costume*item.drawWeight/costumeTotal);
}
function setDrawMode(mode='collection'){
 if(drawBusy)return;drawMode=mode==='equipment'?'equipment':'collection';const gear=drawMode==='equipment';$('lucky-draw').dataset.drawMode=drawMode;
 $('draw-title').textContent=gear?'장비 상자':'캡슐 뽑기';
 $('draw-mode-collection').setAttribute('aria-pressed',String(!gear));$('draw-mode-equipment').setAttribute('aria-pressed',String(gear));
 $('gear-box-guide').hidden=!gear;$('capsule-machine-art').src=gear?'./assets/equipment-v51821/chest.webp':'./assets/capsule-v5912/machine.webp';$('capsule-machine-art').alt=gear?'발바닥 잠금장치가 달린 모험 장비 상자':'니모와 꽃으로 장식한 파스텔 캡슐 뽑기 기계';
 NEMO_CAPSULE.reset();$('capsule-hint').textContent=gear?'같은 등급의 동일 장비 3개를 합성하면 등급이 올라요.':'캡슐을 열어 포토카드, 코스튬, 각성 조합법을 획득하세요.';
 showDrawReward(null);updateDrawWallet();renderDrawRates();
}
function openLuckyDraw(mode='collection'){
 drawPreviewCharacter='nemo';$('draw-character').value='nemo';renderDrawExclusives();
 $('lucky-draw').classList.remove('album-only');
 saved=readSave();
 NEMO_CAPSULE.reset();
 showDrawReward(null);
 renderDrawCollection();
 updateDrawWallet();
 renderDrawRates();
 setScreen('lucky-draw');setDrawMode(mode);
}
function albumComplete(save,photos=DRAW_PHOTOS){
 const owned=new Set(save.photosOwned||[]);
 return photos.length>0&&photos.every(photo=>owned.has(photo.id));
}
function albumReward(save,photos=DRAW_PHOTOS){
 if(save.albumRewardClaimed||!albumComplete(save,photos))return null;
 return {...save,albumRewardClaimed:true,gold:Math.min(99999999,save.gold+5000),equipmentBoxTickets:Math.min(99999999,(save.equipmentBoxTickets||0)+10)};
}
function renderAlbumCompletion(){
 const complete=albumComplete(saved),claimed=saved.albumRewardClaimed;
 const count=DRAW_PHOTOS.filter(photo=>saved.photosOwned.includes(photo.id)).length;
 $('album-completion-text').textContent='전체 앨범 '+count+'/'+DRAW_PHOTOS.length+' · 5,000 G + 장비 상자 10개';
 const button=$('album-completion-claim');button.disabled=claimed||!complete||drawBusy;
 button.textContent=claimed?'수령 완료':complete?'보상 받기':'전체 수집 필요';
}
async function claimAlbumCompletion(){
 if(drawBusy)return;
 const claim=()=>{
  const previous=readSave(),next=albumReward(previous);saved=previous;
  if(next){saved=next;if(!persist()){saved=previous;renderAlbumCompletion();return;}playSound('reward');showToast('앨범 완성! 5,000 G + 장비 상자 10개');}
  renderAlbumCompletion();updateDrawWallet();
 };
 if(navigator.locks)await navigator.locks.request(DATA.saveKey+'-draw',claim);else claim();
}
function openMainAlbum(){
 saved=readSave();setScreen('lucky-draw');$('lucky-draw').classList.add('album-only');renderAlbumCompletion();
 NEMO_CAPSULE.openAlbum(DRAW_PHOTOS,saved.photosOwned,saved.photosObtainedAt,()=>{$('lucky-draw').classList.remove('album-only');menu();$('album-btn').focus({preventScroll:true});});
}
function closeLuckyDraw(){if(drawBusy)return;if(NEMO_CAPSULE.closeTop())return;menu();$('draw-btn').focus({preventScroll:true});}
async function buyLuckyDraw(count=1){
 if(screen!=='lucky-draw'||drawBusy)return;
 drawBusy=true;
 updateDrawWallet();
 const purchase=()=>{
  if(screen!=='lucky-draw')return;
  const previous=readSave();
  const quote=drawQuote(previous,count,drawModel().remainingCount(previous,DRAW_PHOTOS,drawCostumes(),drawRecipes()));
  if(!quote.canAfford)return;
  const result=drawModel().purchaseMany({...previous,gold:previous.gold+quote.discount},DRAW_PHOTOS,drawCostumes(),count,Math.random,Date.now(),drawRecipes());
  if(result&&drawMode==='collection')result.save.capsuleTickets=previous.capsuleTickets-quote.ticketsUsed;
  saved=previous;
  if(!result)return;
  saved=result.save;
  if(!persist()){saved=previous;showToast('저장하지 못했어요. 골드는 차감되지 않았어요.');return;}
  drawPending=result.count===1?result.rewards[0]:{type:'bundle',rewards:result.rewards};
  showDrawReward(null);$('capsule-hint').textContent='';
 };
 try{
  if(navigator.locks)await navigator.locks.request(DATA.saveKey+'-draw',purchase);
  else purchase();
  if(drawPending){const actual=drawPending.type==='bundle'?drawPending.rewards.length:1;await NEMO_CAPSULE.dispense(drawMode);$('capsule-open').setAttribute('aria-label',(drawMode==='equipment'?'장비 상자 ':'캡슐 ')+actual+'개 열기');$('capsule-hint').textContent=(drawMode==='equipment'?'상자를':'캡슐을')+' 눌러 '+actual+'개 선물을 확인하세요';updateDrawWallet();}
 }catch(_){
  if(drawPending)NEMO_CAPSULE.ready();
  else showToast('캡슐을 뽑지 못했어요. 다시 시도해 주세요.');
 }finally{
  if(!drawPending)drawBusy=false;
  updateDrawWallet();
 }
}
function preloadEquipmentRewardArt(rewards){return Promise.all([...new Set(rewards.map(r=>r.item.art))].map(src=>{const image=new Image();image.src=src;return image.decode?image.decode().catch(()=>{}):Promise.resolve();}));}
async function openDrawCapsule(){
 if(!drawPending||!NEMO_CAPSULE.canOpen())return;
 const reward=drawPending;drawPending=null;
 const gearRewards=reward.type==='equipment'?[reward]:reward.type==='bundle'?reward.rewards.filter(r=>r.type==='equipment'):[];
 const grade=gearRewards.reduce((best,r)=>TAILSPELL_EQUIPMENT.grades.indexOf(r.item.grade)>TAILSPELL_EQUIPMENT.grades.indexOf(best)?r.item.grade:best,'');
 if(grade)$('capsule-stage').dataset.gearGrade=grade;else delete $('capsule-stage').dataset.gearGrade;
 await Promise.all([NEMO_CAPSULE.reveal(reward.type==='photo'?reward.item.rank:reward.type),preloadEquipmentRewardArt(gearRewards)]);
 NEMO_CAPSULE.reset();
 delete $('capsule-stage').dataset.gearGrade;
 $('capsule-hint').textContent='';
 showDrawReward(reward);playSound('reward');
 saved=readSave();
 drawBusy=false;renderDrawRates();renderDrawCollection();updateDrawWallet();
 $('draw-reward').scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'});
 $('draw-buy').focus({preventScroll:true});
}
window.addEventListener('storage',event=>{
 if(event.key!==DATA.saveKey)return;
 if(screen==='equipment'&&!gearBusy){saved=readSave();renderEquipment();return;}
 if(screen!=='lucky-draw'||drawBusy)return;
 saved=readSave();
 renderDrawCollection();renderDrawRates();
 updateDrawWallet();renderAlbumCompletion();
});
function shopOpen(){shopPreviewCharacter=activeCharacter().id;$('shop-character').value=shopPreviewCharacter;shopSelected=activeCostume().id;setScreen('costume-shop');shopRender();void refreshVictoryPodium();}
function shopRender(){
 const selected=costumeForCharacter(costumeOf(shopSelected),shopPreviewCharacter),owned=costumeOwned(selected.id),equipped=activeCostume().id;
 $('shop-wallet').textContent=saved.gold.toLocaleString('ko-KR');
 const art=$('shop-feature-art');
 if(art.getAttribute('src')!==selected.portrait){
  art.parentElement.dataset.artState='loading';
  art.src=selected.portrait;
 }
 updateShopArt(art);
 $('shop-feature-name').textContent=selected.name;
 $('shop-feature-desc').textContent=selected.desc;
 $('shop-feature-bonus').textContent=selected.hp||selected.attack
  ?`장착 효과 · 최대 체력 +${selected.hp} · 공격력 +${selected.attack}`
  :'기본 능력치';
 $('shop-items').innerHTML=COSTUMES.map(raw=>{const item=costumeForCharacter(raw,shopPreviewCharacter);return '<button type="button" class="nemo-shop-item '+(item.id===shopSelected?'selected ':'')+(item.id===equipped?'equipped':'')+'" data-costume="'+item.id+'" aria-pressed="'+(item.id===shopSelected)+'" aria-label="'+item.name+'"><span class="shop-art" data-art-state="loading"><img src="'+(item.thumbnail||item.portrait)+'" alt=""><span class="shop-art-status" aria-hidden="true"></span></span><strong>'+item.name+'</strong><small>'+(item.id===equipped?'장착 중':item.place?(costumeOwned(item.id)?'이번 주 사용 가능':'주간 '+item.place+'위 보상'):costumeOwned(item.id)?'보유 중':item.drawOnly?'뽑기 전용':'🪙 '+item.price.toLocaleString('ko-KR')+' G'+(item.price>saved.gold?' <span class="shortfall-badge">골드 부족</span>':''))+'</small></button>';}).join('');
 for(const img of $('shop-items').querySelectorAll('img'))updateShopArt(img);
 const shortfall=owned||selected.place||selected.drawOnly?0:Math.max(0,selected.price-saved.gold);
 $('shop-action').dataset.shortfall=String(shortfall>0&&!selected.place&&!selected.drawOnly);
 $('shop-action').disabled=shortfall>0||selected.id===equipped||!!selected.place&&!owned||!!selected.drawOnly&&!owned;
 $('shop-action').textContent=selected.id===equipped?'장착 중':owned?'코스튬 장착':selected.drawOnly?'캡슐 뽑기 전용':selected.place?'주간 '+selected.place+'위 보상':'🪙 '+selected.price.toLocaleString('ko-KR')+' G 구매하기';
 $('shop-message').dataset.shortfall=String(shortfall>0);
 $('shop-message').textContent=selected.drawOnly&&!owned?'현재 획득 확률은 캡슐 뽑기 화면에서 확인할 수 있어요.':selected.place?(owned?`${rankWeekLabel.format(rankWeek().end)} 22:00까지 사용 가능`:'지난주 유저별 최고 기록 순위에 따라 지급돼요.'):shortfall?`골드 ${shortfall.toLocaleString('ko-KR')} G 부족`:owned?'보유 중인 코스튬이에요.':'구매 후 원하는 캐릭터에 장착할 수 있어요.';
}
function updateShopArt(img){
 if(!img?.matches('.shop-art img'))return;
 img.parentElement.dataset.artState=!img.complete?'loading':img.naturalWidth?'ready':'error';
}
for(const event of ['load','error'])$('costume-shop').addEventListener(event,e=>updateShopArt(e.target),true);
function shopAction(){
 const selected=costumeOf(shopSelected);
 if((selected.place||selected.drawOnly)&&!costumeOwned(selected.id))return;
 if(!costumeOwned(selected.id)){
  if(saved.gold<selected.price){$('shop-message').textContent='골드가 '+(selected.price-saved.gold).toLocaleString('ko-KR')+' G 부족해!';return;}
  const previous={...saved,costumesOwned:[...saved.costumesOwned]};
  saved.gold-=selected.price;
  saved.costumesOwned.push(selected.id);
  if(!persist()){saved=previous;shopRender();$('shop-message').textContent='저장하지 못했어요. 골드는 유지돼요.';purchaseError($('shop-action'));return;}
  shopRender();$('shop-message').textContent='구매 완료! 이제 장착할 수 있어.';successCheck($('shop-message'));
  return;
 }
 if(activeCostume().id!==selected.id){
  saved.victoryEquipped=selected.place?selected.id:null;
  if(!selected.place)saved.costumeEquipped=selected.id;
  persist();syncCostumeVisual();shopRender();renderMenu();$('shop-message').textContent='장착 완료! 다음 모험에도 유지돼.';}
}

const SCHOOL_ICONS={
 attack:'./assets/cream-icons/magic.svg',
 hp:'./assets/cream-icons/heart.svg',
 speed:ASSET_DATA.ui_shoes,
 pickup:ASSET_DATA.ui_magnet,
 crit:'./assets/cream-icons/star.svg',
 reroll:'./assets/cream-icons/retry.svg',
 tempo:ASSET_DATA.ui_quick,guard:ASSET_DATA.ui_cloak
};
function updateSchool(){$('school-gold').textContent=saved.gold.toLocaleString('ko-KR');
 $('school-upgrades').innerHTML=Object.entries(DATA.economy.upgrades).map(([key,a])=>{let lv=saved.upgrades[key],cost=DATA.economy.costs[key][lv],max=a[2];
  const shortfall=lv<max?Math.max(0,cost-saved.gold):0;
  return `<div class="school-row"><div><img class="school-icon" src="${SCHOOL_ICONS[key]}" alt=""><strong>${a[0]}</strong><div class="school-desc">${a[1]}</div><div class="school-level">Lv.${lv} / ${max}</div></div><div class="school-price"><button class="btn ${!shortfall&&lv<max?'primary':''}" data-upgrade="${key}" ${lv>=max||shortfall?'disabled':''}>${lv>=max?'최대 강화':`🪙 ${cost}`}</button>${shortfall?`<small>${shortfall.toLocaleString('ko-KR')} G 부족</small>`:''}</div></div>`;}).join('');}
let schoolBusy=false;
async function buySchool(k){
 if(schoolBusy||screen!=='school'||!DATA.economy.upgrades[k])return;schoolBusy=true;
 const buy=()=>{const before=readSave(),level=before.upgrades[k],item=DATA.economy.upgrades[k],cost=DATA.economy.costs[k][level];saved=before;if(level>=item[2]||!Number.isFinite(cost)||before.gold<cost)return;
 saved={...before,gold:before.gold-cost,upgrades:{...before.upgrades,[k]:level+1}};if(!persist()){saved=before;showToast('저장하지 못했어요. 골드는 유지돼요.');}updateSchool();renderMenu();if(saved!==before)successCheck($('school-upgrades').querySelector('[data-upgrade="'+k+'"]'));};
 try{if(navigator.locks)await navigator.locks.request(DATA.saveKey+'-draw',buy);else buy();}finally{schoolBusy=false;}
}
function renderMenu(){syncAchievementHistory();achievementMenuBadge();renderStageRecipeRewards();$('menu-gold-value').textContent=`${saved.gold.toLocaleString('ko-KR')} 골드`;
 $('menu-profile-name').textContent=rankSanitizeName(rankCfg.nickname)||'닉네임 설정';
 $('nemo-name-change').setAttribute('aria-label','닉네임 변경');
 renderCharacterSelect();syncCostumeVisual();
 renderDifficulty();$('setting-numbers').checked=opts.numbers;$('setting-particles').checked=opts.particles;$('setting-shake').checked=opts.shake;$('setting-auto-pause').checked=opts.autoPause;
 $('setting-volume').value=effectVolume();
 $('setting-music-volume').value=musicVolume();}
// @include rendering.js
// --------- controls, fixed-step loop and saved upgrades ---------------
const keys=new Set(),touch={active:false,x:0,y:0,id:null},pad=$('touch-pad'),knob=$('touch-knob');
const fieldScreens=new Set(['playing','intro','pause','cards','evolution']);
const RENDER_QUALITY=[
 {scale:2.5,pixels:2250000,desktop:1},
 {scale:2,pixels:1400000,desktop:.9},
 {scale:1.6,pixels:900000,desktop:.8},
 {scale:1.35,pixels:560000,desktop:.75}
];
let renderTier=0,renderWindowStart=0,renderFrames=0,slowRenderWindows=0;
let fieldLayoutWidth=desktopWidth,fieldLayoutHeight=desktopHeight;
function sampleRenderPerformance(time,frameTime){
 if(screen==='playing'&&!document.hidden&&g)TAILSPELL_COMBAT_REPORTS.frame(g.metrics,frameTime);
 if(screen!=='playing'||document.hidden||frameTime>250){
  renderWindowStart=renderFrames=slowRenderWindows=0;
  return;
 }
 if(renderTier===RENDER_QUALITY.length-1)return;
 if(!renderWindowStart){renderWindowStart=time;return;}
 renderFrames++;
 const elapsed=time-renderWindowStart;
 if(elapsed<2000)return;
 // Ignore brief stalls. Two slow windows in a row lower raster work for this session.
 slowRenderWindows=elapsed/renderFrames>24?slowRenderWindows+1:0;
 renderWindowStart=time;
 renderFrames=0;
 if(slowRenderWindows<2)return;
 slowRenderWindows=0;
 renderTier++;
 resizePlayfield();
}
function resizePlayfield(){
 if(screen==='playing')alignRaidWarning();
 const mobile=touchDisplay.matches;
 const expanded=(compactTouchField.matches&&fieldScreens.has(screen))||canvas.parentElement.dataset.immersive==='true';
 const width=expanded?canvas.clientWidth:desktopWidth;
 const height=expanded?canvas.clientHeight:desktopHeight;
 if(!width||!height)return;
 const quality=RENDER_QUALITY[renderTier];
 // Match the displayed pixel size instead of oversampling every desktop window.
 const displayed=Math.min((canvas.clientWidth||width)/width,(canvas.clientHeight||height)/height)*Math.min(devicePixelRatio||1,1.5);
 const scale=mobile?Math.min(devicePixelRatio,quality.scale,Math.sqrt(quality.pixels/(width*height))):Math.min(1,displayed)*quality.desktop;
 const nextWidth=Math.max(1,Math.round(width*scale)),nextHeight=Math.max(1,Math.round(height*scale));
 const nextWorldWidth=expanded&&mobile?(tallTouchField.matches?20:25):DATA.widthWorld;
 const layoutChanged=width!==fieldLayoutWidth||height!==fieldLayoutHeight||SCREEN_W!==nextWorldWidth;
 if(!layoutChanged&&VW===nextWidth&&VH===nextHeight)return;
 if(layoutChanged){
  clearTouch();
  fieldLayoutWidth=width;
  fieldLayoutHeight=height;
  SCREEN_W=nextWorldWidth;
  SCREEN_H=height*SCREEN_W/width;
  if(g)g.camera=calcCamera();
 }
 VW=canvas.width=nextWidth;
 VH=canvas.height=nextHeight;
 PPU=VW/SCREEN_W;
 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality=mobile?'medium':'low';
 needsDraw=true;
}
const viewportObserver=new ResizeObserver(resizePlayfield);
viewportObserver.observe(canvas);
touchDisplay.addEventListener('change',syncVisibleViewport);
window.visualViewport?.addEventListener('resize',syncVisibleViewport);
// Safari may deliver the window/orientation event before visualViewport catches up.
// Refresh once more on the next frame so a rotated dialog cannot keep its old height.
function refreshVisibleViewport(){syncVisibleViewport();requestAnimationFrame(syncVisibleViewport);}
window.addEventListener('resize',refreshVisibleViewport);
tallTouchField.addEventListener('change',refreshVisibleViewport);
function syncVisibleViewport(){
 const viewport=window.visualViewport;
 const height=touchDisplay.matches&&viewport&&viewport.scale===1?Math.floor(viewport.height):0;
 const style=document.documentElement.style;
 if(height>0)style.setProperty('--nemo-visible-height',height+'px');
 else style.removeProperty('--nemo-visible-height');
 resizePlayfield();
}
const fullscreenApp=$('app'),fullscreenButton=$('settings-fullscreen'),fullscreenHelp=$('fullscreen-help');
function isStandalone(){return standaloneDisplay.matches||navigator.standalone===true;}
function activeFullscreen(){return document.fullscreenElement||document.webkitFullscreenElement;}
function canFullscreen(){
 return (document.fullscreenEnabled&&typeof fullscreenApp.requestFullscreen==='function')||
  (document.webkitFullscreenEnabled&&typeof fullscreenApp.webkitRequestFullscreen==='function');
}
function syncFullscreen(){
 const standalone=isStandalone(),native=activeFullscreen();
 fullscreenApp.dataset.immersive=String(standalone||native===fullscreenApp);
 fullscreenButton.hidden=standalone||!canFullscreen();
 fullscreenButton.textContent=native?'전체 화면 종료':'전체 화면';
 fullscreenHelp.textContent=standalone?'홈 화면 앱으로 실행 중이에요.':fullscreenButton.hidden&&
  /iPhone|iPad|iPod/.test(navigator.userAgent)?'주소창 없이 플레이하려면 Safari 공유 메뉴에서 홈 화면에 추가하고, 웹 앱으로 열기를 켜세요.':'';
 syncVisibleViewport();
}
fullscreenButton.addEventListener('click',async()=>{
 try{
  if(activeFullscreen()){
   if(document.exitFullscreen)await document.exitFullscreen();
   else await document.webkitExitFullscreen();
  }else if(document.fullscreenEnabled&&fullscreenApp.requestFullscreen)await fullscreenApp.requestFullscreen();
  else if(fullscreenApp.webkitRequestFullscreen)await fullscreenApp.webkitRequestFullscreen();
 }catch{
  fullscreenHelp.textContent='브라우저가 전체 화면을 열지 못했어요.';
 }
});
for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,syncFullscreen);
standaloneDisplay.addEventListener('change',syncFullscreen);
function joystick(event){
 const dx=event.clientX-touch.originX,dy=event.clientY-touch.originY;
 const distance=Math.hypot(dx,dy);
 const strength=clamp((distance-5)/(touch.radius-5),0,1);
 touch.x=distance?dx/distance*strength:0;
 touch.y=distance?dy/distance*strength:0;
 knob.style.setProperty('--knob-x',`${touch.x*touch.radius*.73}px`);
 knob.style.setProperty('--knob-y',`${touch.y*touch.radius*.73}px`);
}
canvas.addEventListener('pointerdown',event=>{
 if(screen!=='playing'||touch.active||!['touch','pen'].includes(event.pointerType))return;
 event.preventDefault();
 const app=canvas.parentElement, bounds=app.getBoundingClientRect(),field=canvas.getBoundingClientRect();
 const radius=pad.offsetWidth*.40||35, edge=radius+8;
 touch.active=true;touch.id=event.pointerId;
 touch.originX=event.clientX;touch.originY=event.clientY;touch.radius=radius;
 pad.style.setProperty('--stick-x',`${clamp(event.clientX,field.left+edge,field.right-edge)-bounds.left-app.clientLeft}px`);
 pad.style.setProperty('--stick-y',`${clamp(event.clientY,field.top+edge,field.bottom-edge)-bounds.top-app.clientTop}px`);
 pad.dataset.active='true';
 canvas.setPointerCapture(event.pointerId);
 joystick(event);
});
canvas.addEventListener('pointermove',event=>{if(touch.active&&event.pointerId===touch.id)joystick(event);});
function clearTouch(event){
 if(event&&event.pointerId!==touch.id)return;
 const id=touch.id;
 touch.active=false;touch.id=null;touch.x=touch.y=0;
 if(id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
 delete pad.dataset.active;
 knob.style.removeProperty('--knob-x');
 knob.style.removeProperty('--knob-y');
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,clearTouch);
let lastDrawTime=0;
function frame(time){if(!last)last=time;const frameTime=time-last,delta=clamp(frameTime/1000,0,.05);last=time;
 if(time<revealUntil&&screen==='playing'){requestAnimationFrame(frame);return;}
 sampleRenderPerformance(time,frameTime);
 let steps=0;
 if(screen==='playing'||screen==='intro'){accumulator+=delta;while(accumulator>=1/60&&steps<5){update(1/60);steps++;accumulator-=1/60;if(screen!=='playing'&&screen!=='intro'){accumulator=0;break;}}}else accumulator=0;
 menuArtTime+=delta;
 // Keep a 60 Hz paint schedule independent of floating-point simulation steps.
 const elapsedPaint=time-lastDrawTime,paintInterval=1000/60;
 if(needsDraw||((screen==='playing'||screen==='intro')&&elapsedPaint>=paintInterval-.5)){
  lastDrawTime=!lastDrawTime||elapsedPaint>250||elapsedPaint<=paintInterval?time:time-elapsedPaint%paintInterval;
  needsDraw=false;draw();
 }
 updateMusic();
 tickToast(delta);
 requestAnimationFrame(frame);}

// --------- Shared leaderboard: REST / Supabase publishable key only ---------
const RANK_CFG_KEY='nemo_forest_leaderboard_config_v1';
const RANK_RUNS_KEY='nemo_forest_local_runs_v1';
let rankingReturn='menu';
function rankRead(k,def){try{const data=JSON.parse(localStorage.getItem(k)||'null');return data??def;}catch(_){return def;}}
let rankCfg=rankRead(RANK_CFG_KEY,{url:'',key:'',nickname:''});
let rankRuns=rankRead(RANK_RUNS_KEY,[]);
if(!Array.isArray(rankRuns))rankRuns=[];
else rankRuns=rankRuns.filter(run=>run&&typeof run==='object'&&!Array.isArray(run));
const rankUploads=new Set();
function pendingRankRun(){
 return rankRuns.find(run=>!run.uploaded&&!run.debug_used&&!rankUploads.has(run.run_id));
}
function syncRankRetry(){
 const button=$('rank-submit');
 button.hidden=!rankConfigured()||!rankRuns.some(run=>!run.uploaded&&!run.debug_used);
 button.disabled=!pendingRankRun();
}
function rankPlayerId(){const k='nemo_forest_player_id_v1';let v='';try{v=localStorage.getItem(k)||'';}catch(_){}if(!/^[0-9a-f-]{36}$/.test(v)){
  v=(typeof crypto!=='undefined'&&crypto.randomUUID)?crypto.randomUUID():('xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx').replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16);});
  try{localStorage.setItem(k,v);}catch(_){}}
 return v;}
const rankId=rankPlayerId();
// Migrate only the verified player's obsolete local aliases. Scores and IDs stay intact.
if(rankMigrateLegacyNickname(rankCfg,rankRuns,rankId)){
 try{localStorage.setItem(RANK_CFG_KEY,JSON.stringify(rankCfg));localStorage.setItem(RANK_RUNS_KEY,JSON.stringify(rankRuns));}catch(_){}
}
function rankSanitizeName(v){return String(v||'').trim().replace(/[<>\x00-\x1f]/g,'').slice(0,16);}
function rankMigrateLegacyNickname(config,runs,playerId){
 if(playerId!=='06bbfe51-22da-41af-8397-7ce485807a74'||!['해성짱','성구짱짱맨'].includes(rankSanitizeName(config.nickname)))return false;
 config.nickname='지존성구';for(const run of runs)if(['해성짱','성구짱짱맨'].includes(run.nickname))run.nickname='지존성구';return true;
}
function rankNameBlocked(value){return String(value||'').normalize('NFKC').replace(/[\s\p{Cf}\p{P}\p{S}]/gu,'').normalize('NFKC').includes('해성');}
const RANK_NAME_BLOCKED_MESSAGE='닉네임에 사용할 수 없는 단어가 포함되어 있어요.';
function rankFormatTime(s){const x=Math.max(0,Math.round(Number(s)||0));return String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0');}
function rankStatus(msg){const el=$('rank-status');if(el)el.textContent=msg;}
function rankConfigured(){return /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(rankCfg.url||'')&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(rankCfg.key||'');}
function rankHeaders(){return {'apikey':rankCfg.key,'Content-Type':'application/json','Accept':'application/json'};}
function rankSort(rows){return [...rows].sort((a,b)=>(Number(b.survival_seconds)||0)-(Number(a.survival_seconds)||0)||(Number(b.kills)||0)-(Number(a.kills)||0));}
function rankEsc(t){return String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function normalizeRankLoadout(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const costume=COSTUMES.find(outfit=>outfit.id===value.costume)?.id;
 const weapons=[];
 if(Array.isArray(value.weapons))for(const item of value.weapons){
  if(!item||typeof item.id!=='string'||!Object.hasOwn(W,item.id)||weapons.some(w=>w.id===item.id))continue;
  const weapon={id:item.id,level:clamp((Number.isFinite(item.level)?Math.floor(item.level):1),1,7)};if([1,2].includes(Number(item.stage)))weapon.stage=Number(item.stage);weapons.push(weapon);
  if(weapons.length===DATA.player.weaponSlots)break;
 }
 return costume||weapons.length?{character:value.character==='dori'?'dori':'nemo',costume:costume??null,weapons}:null;
}
function rankLoadoutHTML(value,part='all'){
 const loadout=normalizeRankLoadout(value);
 if(!loadout)return part==='weapons'?'<span class="rank-missing">—</span>':'';
 const rawCostume=COSTUMES.find(outfit=>outfit.id===loadout.costume);
 const costume=rawCostume?costumeForCharacter(rawCostume,loadout.character):null;
 const label=costume?costume.name+' · 코스튬':'';
 const portrait=costume&&part!=='weapons'?`<img class="rank-outfit" src="${rankEsc(costume.thumbnail||costume.portrait)}" alt="${rankEsc(label)}" title="${rankEsc(label)}" loading="lazy">`:'';
 const weapons=part==='costume'?'':loadout.weapons.map(({id,level,stage=0})=>{
  const name=rankEsc(W[id].name),title=name+' · Lv.'+level+(stage?' · '+NEMO_AWAKENING_STAGES.names[stage]:'');
  const icon=`<img src="${rankEsc(ASSET_DATA['ui_'+id])}" alt="${part==='weapons'?'':title}" title="${title}" loading="lazy">`;
  return part==='weapons'?`<span class="rank-spell" data-stage="${stage}" title="${title}">${icon}<span>${name}</span></span>`:icon;
 }).join('');
 if(!portrait&&!weapons)return part==='weapons'?'<span class="rank-missing">—</span>':'';
 return `<span class="rank-loadout${part==='weapons'?' rank-spells':''}">${portrait}${weapons}</span>`;
}
async function rankMissingLoadout(response){
 if(response.ok||response.status!==400)return false;
 const error=await response.clone().json().catch(()=>null);
 return !!error&&['42703','PGRST204'].includes(error.code)&&/\bloadout\b/i.test(error.message||'');
}
function saveRunRecord(won){const t=Math.round(g.t*10)/10,b=Math.round(g.bossTime*10)/10;
  const record={run_id:(typeof crypto!=='undefined'&&crypto.randomUUID)?crypto.randomUUID():('xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx').replace(/[xy]/g,c=>{let r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16);}),player_id:rankId,
    nickname:rankSanitizeName(rankCfg.nickname)||'익명의 멍법사',survival_seconds:t,boss_seconds:b,
    winner:!!won,kills:Math.max(0,g.totalKills|0),level:Math.max(1,g.player.level|0),
    debug_used:false,created_at:new Date().toISOString(),
    rank_score:t,loadout:normalizeRankLoadout({character:g.runCharacter,costume:g.runCostume,weapons:Object.entries(g.weapons).map(([id,w])=>({id,level:w.lv,stage:weaponStage(w)}))}),uploaded:false};
 rankRuns.unshift(record);rankRuns=rankRuns.slice(0,50);syncRankRetry();
 try{localStorage.setItem(RANK_RUNS_KEY,JSON.stringify(rankRuns));}catch(_){}
 if(rankConfigured()&&rankSanitizeName(rankCfg.nickname)&&!record.debug_used)void rankUpload(record,false);
}
function rankLocalText(){let good=rankRuns.filter(r=>!r.debug_used&&!r.winner),best=rankSort(good)[0];
 return '<strong>나의 최고 기록</strong><p>'+(best?`${'🌲 무한 생존'} ${rankFormatTime(best.survival_seconds)} · Lv.${best.level} · 처치 ${best.kills}마리${rankLoadoutHTML(best.loadout)}`:'아직 기록이 없어요. 모험을 플레이해 보세요!')+ '</p>';}
function rankDrawLocal(){$('rank-local').innerHTML=rankLocalText();}
function rankOpen(){rankingReturn=['result','menu','pause'].includes(screen)?screen:'menu';
 $('rank-nickname').value=rankCfg.nickname||'';
 rankDrawLocal();syncRankRetry();setScreen('leaderboard');rankShowWeek(rankWeek());showVictoryPodium();void refreshVictoryPodium();
 if(rankConfigured())void rankFetch();else rankOffline();
}
function rankOffline(){
 rankStatus('랭킹에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.');
 $('rank-refresh').textContent='다시 시도';
 $('rank-more').hidden=true;
 rankEmpty('연결이 끊겨도 내 기록은 기기에 남아 있어요.');
}
function rankClose(){clearTimeout(rankWeekTimer);rankRequestId++;setScreen(rankingReturn);if(rankingReturn==='menu')renderMenu();}
function rankEmpty(s){$('rank-online').innerHTML=`<p class="nemo-rank-empty">${rankEsc(s)}</p>`;}
function rankPersist(){const name=rankSanitizeName($('rank-nickname').value);
 const {url,key}=rankCfg;
 if(!name){rankStatus('닉네임을 1~16자로 입력해 주세요.');return false;}
 if(rankNameBlocked(name)){rankStatus(RANK_NAME_BLOCKED_MESSAGE);return false;}
 rankCfg={url,key,nickname:name};try{localStorage.setItem(RANK_CFG_KEY,JSON.stringify(rankCfg));}catch(_){}syncRankRetry();return true;
}
const RANK_PAGE_SIZE=30;
const RANK_WEEK_MS=604800000,RANK_SUNDAY_22=Date.UTC(1970,0,4,13);
const rankWeekLabel=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'});
let rankLoaded=0,rankRequestId=0,rankWeekStart=null,rankWeekTimer=0;
function rankWeek(now=Date.now()){
 const start=RANK_SUNDAY_22+Math.floor((now-RANK_SUNDAY_22)/RANK_WEEK_MS)*RANK_WEEK_MS;
 return {start,end:start+RANK_WEEK_MS};
}
const RANK_ORDER='survival_seconds.desc,kills.desc,created_at.asc,run_id.asc';
let victoryWeek=null,victoryRows=[],victoryRequest=null,victoryTimer=0;
function victoryOutfit(){
 if(victoryWeek!==rankWeek().start)return null;
 return VICTORY_COSTUMES[victoryRows.findIndex(row=>row.player_id===rankId)]??null;
}
function showVictoryPodium(){
 const el=$('rank-podium');
 if(victoryWeek!==rankWeek().start){el.textContent='지난주 보상 순위 확인 중';return;}
 if(!victoryRows.length){el.textContent='지난주 코스튬 수상자 없음';return;}
 el.innerHTML=victoryRows.map((row,i)=>`<span><img src="${VICTORY_COSTUMES[i].portrait}" alt=""><b>${i+1}위</b> ${rankEsc(row.nickname)}</span>`).join('');
}
async function fetchVictoryPodium(config,week){
 const pageSize=100,seen=new Set(),winners=[];
 const from=encodeURIComponent(new Date(week.start-RANK_WEEK_MS).toISOString()),until=encodeURIComponent(new Date(week.start).toISOString());
 const base=config.url+'/rest/v1/nemo_forest_runs?select=player_id,nickname';
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 try{
  for(let offset=0;;offset+=pageSize){
   const response=await fetch(`${base}&created_at=gte.${from}&created_at=lt.${until}&order=${RANK_ORDER}&limit=${pageSize}&offset=${offset}`,{
    headers:{apikey:config.key,Accept:'application/json'},cache:'no-store',signal:controller.signal});
   if(!response.ok)throw Error('Weekly prize lookup failed');
   const rows=await response.json();
   for(const row of rows)if(row.player_id&&!seen.has(row.player_id)){
    seen.add(row.player_id);winners.push(row);
    if(winners.length===VICTORY_COSTUMES.length)return winners;
   }
   if(rows.length<pageSize)return winners;
  }
 }finally{clearTimeout(timer);}
}
function refreshVictoryPodium(){
 const week=rankWeek();
 clearTimeout(victoryTimer);
 victoryTimer=setTimeout(()=>{
  if(screen==='leaderboard')showVictoryPodium();
  if(screen==='costume-shop')shopRender();
  if(screen==='menu')renderMenu();
  void refreshVictoryPodium();
 },Math.max(100,week.end-Date.now()+100));
 if(!rankConfigured()||victoryWeek===week.start)return;
 if(victoryRequest?.week===week.start&&victoryRequest.url===rankCfg.url)return victoryRequest.promise;
 const config=rankCfg;
 const promise=fetchVictoryPodium(config,week).then(rows=>{
  if(rankWeek().start!==week.start||rankCfg.url!==config.url)return;
  victoryWeek=week.start;victoryRows=rows;
  if(screen==='leaderboard')showVictoryPodium();
  if(screen==='costume-shop')shopRender();
  if(screen==='menu')renderMenu();
 }).catch(()=>{
  if(screen==='leaderboard'&&victoryWeek!==week.start)$('rank-podium').textContent='지난주 보상 순위를 불러오지 못했어요.';
 }).finally(()=>{
  if(victoryRequest?.promise===promise)victoryRequest=null;
 });
 victoryRequest={week:week.start,url:config.url,promise};
 return promise;
}
function rankShowWeek(week){
 $('rank-week').textContent=`${rankWeekLabel.format(week.start)} 22:00 ~ ${rankWeekLabel.format(week.end)} 22:00 (한국시간)`;
 clearTimeout(rankWeekTimer);
 rankWeekTimer=setTimeout(()=>{
  if(screen==='leaderboard')void rankFetch();
 },Math.max(100,week.end-Date.now()+100));
}
function rankRow(r,index){
 const place=index+1,mine=r.player_id===rankId;
 const name=rankEsc(r.nickname),costume=rankLoadoutHTML(r.loadout,'costume'),spells=rankLoadoutHTML(r.loadout,'weapons');
 return `<div role="button" tabindex="0" aria-expanded="false" class="nemo-rank-row${mine?' is-mine':''}">
  <div class="rank-player"><span class="rank-place" aria-label="${place}위"${place<=3?` data-podium="${place}"`:''}>${place}</span>${costume}<div class="rank-identity"><strong class="rank-name">${name}</strong>${mine?'<small class="rank-mine-label">나의 기록</small>':''}</div></div>
  <div class="rank-record"><strong class="rank-time">${rankFormatTime(Number(r.survival_seconds))}</strong><small class="rank-stats">Lv.${Number(r.level)||1} · ${(Number(r.kills)||0).toLocaleString('ko-KR')}마리</small></div>
  <div class="rank-gear">${spells}</div>
 </div>`;
}
async function rankFetch(append=false){
 const more=$('rank-more'),list=$('rank-online'),week=rankWeek();
 if(rankWeekStart!==week.start){
  rankWeekStart=week.start;rankLoaded=0;append=false;
  list.scrollTop=0;rankEmpty('이번 주 기록을 불러오는 중이에요.');
 }
 rankShowWeek(week);
 if(append&&more.disabled)return;
 const requestId=++rankRequestId,offset=append?rankLoaded:0;
 if(!rankConfigured()){
  more.hidden=true;more.disabled=false;
  rankOffline();
  return;
 }
 if(!append)more.hidden=true;
 more.disabled=true;
 rankStatus('모험 기록을 불러오는 중...');
 if(!append&&!list.querySelector('.nemo-rank-row'))rankEmpty('온라인 기록을 불러오는 중이에요.');
 try{
  const base=rankCfg.url+'/rest/v1/nemo_forest_runs?select=nickname,player_id,survival_seconds,kills,level';
  const from=encodeURIComponent(new Date(week.start).toISOString()),until=encodeURIComponent(new Date(week.end).toISOString());
  const suffix=`&created_at=gte.${from}&created_at=lt.${until}&order=${RANK_ORDER}&offset=${offset}&limit=${RANK_PAGE_SIZE+1}`;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
  const request=loadout=>fetch(base+(loadout?',loadout':'')+suffix,{headers:rankHeaders(),signal:controller.signal,cache:'no-store'});
  let res;
  try{res=await request(true);if(await rankMissingLoadout(res))res=await request(false);}finally{clearTimeout(timer);}
  if(!res.ok)throw Error('서버 응답 '+res.status);
  const items=await res.json();if(!Array.isArray(items))throw Error('응답 데이터 형식 오류');
  if(requestId!==rankRequestId)return;
  if(rankWeek().start!==week.start){void rankFetch();return;}
  const page=items.slice(0,RANK_PAGE_SIZE),html=page.map((row,i)=>rankRow(row,offset+i)).join('');
  if(append)list.insertAdjacentHTML('beforeend',html);
  else if(page.length)list.innerHTML=html;
  else rankEmpty('이번 주 첫 기록을 남겨 보세요!');
  rankLoaded=offset+page.length;
  more.hidden=items.length<=RANK_PAGE_SIZE;
  $('rank-refresh').textContent='↻ 새로고침';rankStatus(`이번 주 기록 ${rankLoaded}개를 불러왔어요.`);
 }catch(e){
  if(requestId!==rankRequestId)return;
  if(!append)rankOffline();else rankStatus('기록을 더 불러오지 못했어요. 기록 더 보기를 다시 눌러 주세요.');
 }finally{
  if(requestId===rankRequestId)more.disabled=false;
 }
}
async function rankUpload(run,notify=true){if(!rankConfigured()){if(notify)rankStatus('랭킹에 연결한 뒤 다시 시도해 주세요.');return false;}
 if(!rankSanitizeName(rankCfg.nickname)){if(notify)rankStatus('먼저 닉네임을 저장해 주세요.');return false;}
 if(rankNameBlocked(rankCfg.nickname)){if(notify)rankStatus(RANK_NAME_BLOCKED_MESSAGE);return false;}
 if(run.debug_used){if(notify)rankStatus('테스트 모험은 온라인 랭킹에 등록할 수 없어요.');return false;}
 if(run.uploaded){if(notify)rankStatus('이미 등록한 기록이에요.');return true;}
 if(rankUploads.has(run.run_id))return false;
 rankUploads.add(run.run_id);
 syncRankRetry();
 if(notify||screen==='leaderboard')rankStatus('게임 기록을 전송하는 중...');
 try{
 const payload={run_id:run.run_id,player_id:rankId,nickname:rankSanitizeName(rankCfg.nickname),
 survival_seconds:run.survival_seconds,boss_seconds:run.boss_seconds,winner:run.winner,kills:run.kills,level:run.level};
 const loadout=normalizeRankLoadout(run.loadout);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 const send=data=>fetch(rankCfg.url+'/rest/v1/nemo_forest_runs',{method:'POST',headers:{...rankHeaders(),'Prefer':'return=minimal'},body:JSON.stringify(data),signal:controller.signal});
 let res;try{
  res=await send(loadout?{...payload,loadout}:payload);
  if(loadout&&await rankMissingLoadout(res))res=await send(payload);
 }finally{clearTimeout(timer);}
 if(!res.ok){const error=await res.text();throw Error('업로드 실패 '+res.status+' '+error.slice(0,120));}
 run.uploaded=true;try{localStorage.setItem(RANK_RUNS_KEY,JSON.stringify(rankRuns));}catch(_){}
 rankStatus('🏆 랭킹 등록 성공!');if(screen==='leaderboard')void rankFetch();return true;
 }catch(_){
  rankStatus('기록을 기기에 저장했어요. 연결이 돌아오면 다시 업로드할 수 있어요.');
  return false;
 }finally{
  rankUploads.delete(run.run_id);
  syncRankRetry();
 }
}
const NEMO_NAME_CONFIRMED_KEY='nemo_forest_nickname_confirmed_v1';
let nicknameSetupReturn='menu';
function nicknameConfirmed(){try{return localStorage.getItem(NEMO_NAME_CONFIRMED_KEY)==='1' && !!rankSanitizeName(rankCfg.nickname) && !rankNameBlocked(rankCfg.nickname);}catch(_){return !!rankSanitizeName(rankCfg.nickname) && !rankNameBlocked(rankCfg.nickname) && window.__nemoNameAccepted===true;}}
function showNicknameSetup(returnTo='menu'){
  nicknameSetupReturn=returnTo;
  $('name-save').textContent=returnTo==='survival'?'저장하고 무한 생존 시작':'이름 저장';
  const current=rankSanitizeName(rankCfg.nickname);
  $('nemo-name-input').value=/^멍법사-[0-9a-f]{6}$/i.test(current)?'':current;
  $('nemo-name-error').textContent='';
  setScreen('nickname-setup');
  $('nemo-name-input').focus();
}
function confirmNickname(event){
  if(event)event.preventDefault();
  const name=rankSanitizeName($('nemo-name-input').value);
  if(!name){$('nemo-name-error').textContent='닉네임을 1~16자로 입력해 줘!';$('nemo-name-input').focus();return;}
  if(rankNameBlocked(name)){$('nemo-name-error').textContent=RANK_NAME_BLOCKED_MESSAGE;$('nemo-name-input').focus();return;}
  rankCfg.nickname=name;
  window.__nemoNameAccepted=true;
  try{
    localStorage.setItem(RANK_CFG_KEY,JSON.stringify(rankCfg));
    localStorage.setItem(NEMO_NAME_CONFIRMED_KEY,'1');
  }catch(_){}
  $('rank-nickname').value=name;
  renderMenu();
  if(nicknameSetupReturn==='survival')begin();else setScreen(nicknameSetupReturn);
  if(rankConfigured()){
    const pending=rankRuns.find(r=>!r.uploaded&&!r.debug_used);
    if(pending)void rankUpload(pending,false);
    if(screen==='leaderboard')void rankFetch();
  }
}
function rankWire(){
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){
   if(screen==='leaderboard'&&rankWeekStart!==rankWeek().start)void rankFetch();
   void refreshVictoryPodium();
  }
 });
 $('nemo-name-form').addEventListener('submit',confirmNickname);
 const cancelName=()=>{if(nicknameSetupReturn==='survival'){setScreen('menu');$('survival-start').focus();return;}setScreen(nicknameSetupReturn);if(nicknameSetupReturn==='menu')$('nemo-name-change').focus({preventScroll:true});};
 $('name-close').onclick=cancelName;$('name-cancel').onclick=cancelName;
 window.addEventListener('keydown',event=>{if(screen==='nickname-setup'&&event.key==='Escape'&&!event.isComposing){event.preventDefault();event.stopPropagation();cancelName();}});
 $('nemo-name-change').onclick=()=>showNicknameSetup('menu');
 $('leaderboard-btn').onclick=rankOpen;$('result-rank-btn').onclick=rankOpen;$('leaderboard-close').onclick=rankClose;
    $('rank-nickname').addEventListener('change',()=>{
      const name=rankSanitizeName($('rank-nickname').value)||rankCfg.nickname;
      if(rankNameBlocked(name)){$('rank-nickname').value=rankCfg.nickname;rankStatus(RANK_NAME_BLOCKED_MESSAGE);return;}
      rankCfg.nickname=name;
      $('rank-nickname').value=name;
      try{localStorage.setItem(RANK_CFG_KEY,JSON.stringify(rankCfg));}catch(_){}
      if(screen==='leaderboard')rankStatus('닉네임 저장됨 · 다음 기록부터 적용돼요.');
    });
 $('rank-refresh').onclick=async()=>{
  if(rankConfigured()){await rankFetch();return;}
  const refresh=$('rank-refresh');refresh.disabled=true;
  rankStatus('다시 연결하는 중이에요.');
  try{await rankAutoInit();}finally{
   refresh.disabled=false;
   if(screen==='leaderboard'&&!rankConfigured())rankOffline();
  }
 };
 $('rank-more').onclick=()=>{void rankFetch(true);};
 $('rank-submit').onclick=()=>{if(!rankPersist())return;const r=pendingRankRun();if(!r){rankStatus('업로드할 새 기록이 없어요.');return;}void rankUpload(r,true);};
}

// Central public leaderboard config: players never need to enter an API key.
async function rankAutoInit(){
  if(!['http:','https:'].includes(location.protocol))return;
  try{
    const response=await fetch('./ranking-config.json',{cache:'no-store'});
    if(!response.ok)return;
    const publicConfig=await response.json();
    const url=String(publicConfig.url||'').trim().replace(/\/$/,'');
    const key=String(publicConfig.publishableKey||'').trim();
    if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)||
       !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return;
    rankCfg={
      url,key,
      nickname:rankSanitizeName(rankCfg.nickname)||('멍법사-'+rankId.replace(/-/g,'').slice(0,6))
    };
    try{localStorage.setItem(RANK_CFG_KEY,JSON.stringify(rankCfg));}catch(_){}
    $('rank-nickname').value=rankCfg.nickname;
    syncRankRetry();
    if(screen==='leaderboard')void rankFetch();
    void refreshVictoryPodium();
    const pending=rankRuns.find(r=>!r.uploaded&&!r.debug_used);
    if(pending && nicknameConfirmed())void rankUpload(pending,false);
    if(screen==='menu')renderMenu();
  }catch(_){/* Keep local play available if the leaderboard is offline. */}
}

$('slot-reward').addEventListener('keydown',event=>{
 const button=event.target?.closest?.('button,summary');
 if(event.code==='Tab'){
  event.preventDefault();const controls=[...$('slot-reward').querySelectorAll('button,summary')].filter(node=>!node.hidden&&!node.disabled),at=controls.indexOf(button),next=at<0?(event.shiftKey?controls.length-1:0):(at+(event.shiftKey?-1:1)+controls.length)%controls.length;(controls[next]||$('loot-slot-title')).focus({preventScroll:true});
 }
 if(event.repeat||!['Tab','Enter','Space'].includes(event.code)||event.code!=='Tab'&&!button)event.preventDefault();
 event.stopPropagation();
});
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing)return;
 const modal=$(screen);
 if(e.key==='Tab'&&modal?.getAttribute('aria-modal')==='true'){
  const controls=[...modal.querySelectorAll('button,input,textarea,select,a[href],[tabindex]')]
   .filter(el=>el.tabIndex>=0&&!el.matches(':disabled')&&el.getClientRects().length);
  if(controls.length){
   const first=controls[0],lastControl=controls.at(-1),active=document.activeElement;
   if(!controls.includes(active)||(e.shiftKey?active===first:active===lastControl)){
    e.preventDefault();(e.shiftKey?lastControl:first).focus();
   }
  }
  return;
 }
 if(e.code==='Escape'&&screen==='settings'){
  if(!$('save-transfer').hidden)closeSaveTransfer();
  else $('settings-back').click();
  return;
 }
 if(e.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
 const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code);
 if(screen==='playing'&&movement){e.preventDefault();keys.add(e.code);return;}
 if(e.repeat)return;
 if(screen==='cards'){if(['Digit1','Digit2','Digit3'].includes(e.code))selectCard(Number(e.code.slice(-1))-1);if(e.code==='KeyR')reroll();return;}
 if(screen==='evolution'){if(e.code==='Digit1')chooseEvo(0);if(e.code==='Digit2')chooseEvo(1);return;}
 if(e.code==='KeyH'&&(screen==='menu'||screen==='pause')){openCodex();return;}
 if(screen==='codex'&&(e.code==='Escape'||e.code==='KeyH')){closeCodex();return;}
 if(e.code==='Escape'){
  if(screen==='playing'||screen==='intro')pause();
  else if(screen==='pause'){
   if(!$('pause-exit-confirm').hidden)$('pause-exit-cancel').click();
   else resume();
  }
  else if(screen==='lucky-draw'){closeLuckyDraw();}
  else if(screen==='achievements'){closeAchievements();}
  else if(screen==='equipment'){if(gearForge)finishGearForge();else closeEquipment();}
  else if(screen==='stages'){menu();$('start').focus();}
  return;
 }
 if(screen==='menu'&&e.key==='Enter'&&!e.target?.closest?.('button,a'))$('start').click();
 if(screen==='result'&&e.code==='KeyR')begin(g?.stage?.id??0);
});
function releaseInput(){
 keys.clear();
 clearTouch();
}
window.addEventListener('keyup',e=>keys.delete(e.code));
function onGameFocusLost(){
 releaseInput();
 if(opts.autoPause)pause();
}
window.addEventListener('blur',onGameFocusLost);
document.addEventListener('visibilitychange',()=>{if(document.hidden)onGameFocusLost();});
document.addEventListener('pointerdown',event=>{
 if(opts.autoPause&&!$('app').contains(event.target))onGameFocusLost();
});
$('codex-btn').onclick=openCodex;$('pause-codex').onclick=openCodex;$('codex-back').onclick=closeCodex;
$('codex-categories').addEventListener('click',e=>{const b=e.target.closest('[data-codex-category]');if(b)setCodexCategory(b.dataset.codexCategory);});
$('codex-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-codex]');if(!b)return;selectCodexEntry(b.dataset.codex);$('codex-tabs').querySelector('[aria-pressed="true"]').focus({preventScroll:true});});
$('start').onclick=stageOpen;
$('survival-start').onclick=()=>{if(!nicknameConfirmed())showNicknameSetup('survival');else begin();};$('retry').onclick=()=>begin(g?.stage?.id??0);
$('result-menu').onclick=menu;
$('result-stage-map').onclick=stageOpen;
$('next-stage').onclick=()=>{if(g?.stage&&g.done&&!$('next-stage').classList.contains('hidden'))begin(g.stage.id+1);};
$('stages-back').onclick=menu;
$('stage-chapters').addEventListener('change',event=>{
 campaignChapter=Number(event.target.value);renderStageChapter();
});
$('stage-info').onclick=()=>$('stage-prizes').showModal();
for(const id of ['stage-prizes','stage-check'])$(id).addEventListener('keydown',event=>event.stopPropagation());
$('stage-options').addEventListener('click',event=>{
 const button=event.target.closest('[data-stage]');
 if(!button||button.disabled)return;
 const id=Number(button.dataset.stage),dialog=$('stage-check');
 $('stage-check-name').textContent=id+' · '+STAGES[id-1].name;
 const info=$('stage-check-info');
 info.replaceChildren(...Array.from(button.querySelectorAll('.stage-boss-name,.stage-medals,.stage-challenge,.stage-reward,.stage-best'),node=>node.cloneNode(true)));
 dialog.returnValue='cancel';
 dialog.addEventListener('close',()=>{
  if(dialog.returnValue==='start'&&screen==='stages'&&id<=saved.stagesCleared+1)begin(id);
 },{once:true});
 dialog.showModal();
});
const NEMO_CAPSULE=createNemoCapsule(document);
$('draw-btn').onclick=openLuckyDraw;
$('album-btn').onclick=openMainAlbum;
$('draw-back').onclick=closeLuckyDraw;
$('draw-character').onchange=()=>{drawPreviewCharacter=$('draw-character').value;renderDrawExclusives();if(['costume','bundle'].includes(shownDrawReward?.type))showDrawReward(shownDrawReward);};
$('shop-character').onchange=()=>{shopPreviewCharacter=$('shop-character').value;shopRender();};
$('draw-buy').onclick=()=>buyLuckyDraw(1);
$('draw-buy-ten').onclick=()=>buyLuckyDraw(10);
$('capsule-open').onclick=openDrawCapsule;
$('draw-album-open').onclick=()=>{renderAlbumCompletion();NEMO_CAPSULE.openAlbum(DRAW_PHOTOS,saved.photosOwned,saved.photosObtainedAt);};
$('album-completion-claim').onclick=claimAlbumCompletion;
$('album-close').onclick=()=>NEMO_CAPSULE.closeAlbum();
$('album-character').onclick=event=>{const button=event.target.closest('[data-album-character]');if(button)NEMO_CAPSULE.filter(button.dataset.albumCharacter);};
$('album-sort').onchange=()=>NEMO_CAPSULE.sort($('album-sort').value);
$('album-prev').onclick=()=>NEMO_CAPSULE.turn(-1);
$('album-next').onclick=()=>NEMO_CAPSULE.turn(1);
$('photo-close').onclick=()=>NEMO_CAPSULE.closePhoto();
$('photo-zoom').onclick=()=>NEMO_CAPSULE.zoom();
$('photo-flip').onclick=()=>NEMO_CAPSULE.flip();
$('album-pages').onclick=event=>{const b=event.target.closest('[data-album-photo]');if(b)NEMO_CAPSULE.photo(b.dataset.albumPhoto);};
$('draw-costumes').onclick=()=>{if(!drawBusy)shopOpen();};
$('draw-photos').addEventListener('click',event=>{
 const button=event.target.closest('[data-photo]');
 const photo=DRAW_PHOTOS.find(item=>item.id===button?.dataset.photo);
 if(!drawBusy&&photo&&saved.photosOwned.includes(photo.id))showDrawReward({type:'photo',item:photo,preview:true});
});
$('character-select').onclick=event=>{const button=event.target.closest('[data-character]');if(button)selectCharacter(button.dataset.character);};
$('shop-btn').onclick=shopOpen;
$('achievements-btn').onclick=openAchievements;$('achievements-back').onclick=closeAchievements;
$('achievement-claim-all').onclick=()=>claimAchievements('all');
$('mission-periods').onclick=event=>{const button=event.target.closest('[data-mission-period]');if(!button||achievementClaimBusy)return;achievementPeriod=button.dataset.missionPeriod;achievementFilter='all';renderAchievements();$('achievement-status').textContent=achievementHint();$('achievement-list').scrollTop=0;$('mission-periods').querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});};
$('achievement-filters').onclick=event=>{const button=event.target.closest('[data-achievement-filter]');if(!button)return;achievementFilter=button.dataset.achievementFilter;renderAchievements();$('achievement-list').scrollTop=0;$('achievement-filters').querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});};
$('achievement-list').onclick=event=>{const button=event.target.closest('[data-achievement-claim]');if(button&&!button.disabled)void claimAchievements(button.dataset.achievementClaim);};
$('shop-back').onclick=()=>{setScreen('menu');renderMenu();};
$('shop-items').addEventListener('click',e=>{
 const button=e.target.closest('[data-costume]');
 if(!button)return;
 shopSelected=button.dataset.costume;
 shopRender();
 $('shop-items').querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
 if(matchMedia('(any-pointer:coarse) and (max-width:650px) and (orientation:portrait)').matches){$('shop-feature-art').closest('.nemo-shop-feature')?.scrollIntoView({block:'start',behavior:reducedMotion.matches?'auto':'smooth'});}
});
$('shop-action').onclick=shopAction;
$('school-btn').onclick=()=>openEquipment();$('school-back').onclick=()=>{if(schoolReturn==='equipment'){setScreen('equipment');renderEquipment();}else{setScreen('menu');renderMenu();}};
$('draw-mode-collection').onclick=()=>setDrawMode('collection');$('draw-mode-equipment').onclick=()=>setDrawMode('equipment');
$('draw-equipment').onclick=()=>openEquipment('inventory');
$('draw-reward').addEventListener('click',event=>{if(event.target.closest('[data-draw-equipment]'))openEquipment('inventory');});
$('gear-back').onclick=closeEquipment;$('gear-school').onclick=()=>{if(gearBusy)return;schoolReturn='equipment';setScreen('school');updateSchool();};
function gearClick(event){
 const b=event.target.closest('button');if(!b||b.disabled||gearBusy)return;const d=b.dataset;
 if(b.hasAttribute('data-gear-list')){gearState.mobileDetail=false;renderEquipment();const bag=$('gear-content').querySelector('.gear-inventory');if(bag)bag.scrollTop=gearState.bagScroll||0;$('gear-content').querySelector('[data-gear-select="'+gearState.selected+'"]')?.focus({preventScroll:true});return;}
 if(d.gearTab){gearState.tab=d.gearTab;gearState.mobileDetail=!!b.closest('.gear-detail')&&d.gearTab!=='loadout';renderEquipment();$('gear-content').scrollTop=0;return;}
 if(d.gearSlot){gearState.selected=null;gearState.slot=d.gearSlot;gearState.tab='inventory';gearState.grade='all';renderEquipment();$('gear-content').scrollTop=0;return;}
 if(d.gearSlotFilter){gearState.selected=null;gearState.slot=d.gearSlotFilter;renderEquipment();$('gear-content').scrollTop=0;return;}
 if(d.gearGrade){gearState.selected=null;gearState.grade=d.gearGrade;renderEquipment();$('gear-content').scrollTop=0;return;}
 if(d.gearEnhance){void changeEquipment('enhance',d.gearEnhance);return;}
 if(d.gearSelect){gearState.selected=d.gearSelect;gearState.bagScroll=$('gear-content').querySelector('.gear-inventory')?.scrollTop||0;gearState.mobileDetail=true;renderEquipment();if(matchMedia('(any-pointer:coarse) and (max-width:650px) and (orientation:portrait)').matches){$('gear-content').scrollTop=0;$('gear-detail')?.querySelector('[data-gear-list]')?.focus({preventScroll:true});}else $('gear-detail')?.scrollIntoView({block:'nearest',behavior:reducedMotion.matches?'auto':'smooth'});return;}
 if(d.gearEquip){void changeEquipment('equip',d.gearEquip);return;}
 if(d.gearMerge){void changeEquipment('merge',d.gearMerge);return;}
 if(b.hasAttribute('data-gear-draw'))openLuckyDraw('equipment');
}
$('gear-forge-content').onclick=event=>{if(event.target.closest('[data-gear-forge-close]'))finishGearForge();};
$('gear-tabs').onclick=gearClick;$('gear-content').onclick=gearClick;
$('settings-btn').onclick=()=>setScreen('settings');$('settings-back').onclick=()=>{setScreen('menu');renderMenu();};
$('pause-btn').onclick=pause;$('resume').onclick=resume;
function setPauseExit(open){
 $('pause-exit-confirm').hidden=!open;
 $('pause-menu').setAttribute('aria-expanded',String(open));
 if(open){
  const confirm=$('pause-exit-apply');
  confirm.disabled=true;
  setTimeout(()=>{confirm.disabled=false;},450);
  const cancel=$('pause-exit-cancel');
  cancel.scrollIntoView({block:'nearest'});
  cancel.focus({preventScroll:true});
 }
}
$('pause-menu').onclick=()=>setPauseExit(true);
$('pause-exit-cancel').onclick=()=>{setPauseExit(false);$('pause-menu').focus({preventScroll:true});};
$('pause-exit-apply').onclick=()=>{if(!$('pause-exit-confirm').hidden)menu();};
$('reroll').onclick=reroll;
// A touch on the illustration is a preview. Only an intentional CTA tap commits it.
{
 const list=$('card-options');
 let gesture=null,tilted=null;
 function resetTilt(){
  tilted?.style.removeProperty('--choice-tilt');
  tilted=null;
 }
 function tilt(card,e){
  if(reducedMotion.matches)return;
  if(tilted!==card){resetTilt();tilted=card;}
  const r=card.getBoundingClientRect();
  const x=clamp((e.clientX-r.left)/r.width-.5,-.5,.5);
  const y=clamp((e.clientY-r.top)/r.height-.5,-.5,.5);
  card.style.setProperty('--choice-tilt','perspective(740px) rotateX('+(-8*y)+'deg) rotateY('+(8*x)+'deg)');
 }
 function overAction(card,e){
  const r=card.querySelector('.choice-cta').getBoundingClientRect();
  return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
 }
 list.addEventListener('pointerdown',e=>{
  const card=e.target.closest('[data-pick]');
  if(!card||!e.isPrimary){gesture=null;resetTilt();return;}
  const touch=e.pointerType!=='mouse';
  gesture={card,id:e.pointerId,touch,valid:!touch||overAction(card,e),x:e.clientX,y:e.clientY};
  if(touch&&!gesture.valid)tilt(card,e);
 });
 list.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return;
  if(e.pointerType==='mouse'){
   const card=e.target.closest('[data-pick]');
   if(card)tilt(card,e);else resetTilt();
  }else if(gesture?.id===e.pointerId){
   if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>10)gesture.valid=false;
   if(!gesture.valid)tilt(gesture.card,e);
  }
 });
 list.addEventListener('pointerleave',resetTilt);
 list.addEventListener('pointercancel',()=>{gesture=null;resetTilt();});
 list.addEventListener('pointerup',e=>{
  if(gesture?.id===e.pointerId&&gesture.touch){
   gesture.valid=gesture.valid&&overAction(gesture.card,e);
   resetTilt();
  }
 });
 list.addEventListener('click',e=>{
  const card=e.target.closest('[data-pick]'),press=gesture;
  gesture=null;resetTilt();
  if(!card)return;
  if(e.detail!==0&&(press?.touch||e.pointerType==='touch'||(!press&&touchDisplay.matches))&&
     (!press?.valid||press.card!==card))return;
  selectCard(Number(card.dataset.pick));
 });
}
$('evo-options').addEventListener('click',e=>{let b=e.target.closest('[data-evo]');if(b)chooseEvo(Number(b.dataset.evo));});
$('school-upgrades').addEventListener('click',e=>{let b=e.target.closest('[data-upgrade]');if(b)buySchool(b.dataset.upgrade);});
for(const [id,key] of [['setting-particles','particles'],['setting-numbers','numbers'],['setting-shake','shake'],['setting-auto-pause','autoPause']])$(id).addEventListener('change',e=>{opts[key]=e.target.checked;needsDraw=true;saveSettings();});
$('setting-volume').addEventListener('input',e=>{
 opts.volume=Number(e.target.value);
 syncSoundVolume();
 saveSettings();
});
$('setting-volume').addEventListener('change',async()=>{
 await unlockSound();
 playSound('tap');
});
$('setting-music-volume').addEventListener('input',e=>{
 opts.musicVolume=Number(e.target.value);
 if(musicGain)musicGain.gain.setTargetAtTime(musicVolume()/100,audioContext.currentTime,.025);
 saveSettings();
});
$('setting-music-volume').addEventListener('change',unlockSound);
document.addEventListener('visibilitychange',updateMusic);
document.addEventListener('keydown',e=>{if(!e.repeat&&audioContext?.state!=='running')void unlockSound();},true);
document.addEventListener('click',async e=>{
 if(!e.isTrusted)return;
 const button=e.target.closest('button:not(:disabled)');
 if(!button)return;
 await unlockSound();
 if(!button.matches('[data-pick],[data-evo]'))playSound('tap');
},true);
const saveData=$('save-data'),savePreview=$('save-preview'),saveApply=$('save-apply');
let pendingSave=null,saveTransferMode='export';
function openSaveTransfer(mode){
 saveTransferMode=mode;
 const reports=mode==='combat',exporting=mode==='export'||reports;
 pendingSave=null;
 saveApply.hidden=true;
 $('save-transfer').hidden=false;
 $('save-preview-button').hidden=exporting;
 $('save-data-label').textContent=reports?'최근 전투 기록':exporting?'복사할 저장 데이터':'가져올 저장 데이터';
 saveData.readOnly=exporting;
 saveData.value=reports?JSON.stringify({version:1,runs:TAILSPELL_COMBAT_REPORTS.read(localStorage,DATA.saveKey+'_combat_reports_v1')}):exporting?JSON.stringify(saved):'';
 savePreview.textContent=reports?'이 기기에 저장된 최근 30판의 성장·피격·프레임 기록이에요.':'다른 기기에서 내보낸 저장 데이터를 붙여넣으세요.';
 if(exporting&&!reports)savePreview.textContent='아래 내용을 다른 기기의 가져오기에 붙여넣으세요.';
 saveData.focus();
 if(exporting)saveData.select();
}
function closeSaveTransfer(focus=true){
 const exportMode=saveData.readOnly;
 pendingSave=null;
 saveApply.hidden=true;
 saveData.value='';
 $('save-transfer').hidden=true;
 if(focus)$(saveTransferMode==='combat'?'export-combat':exportMode?'export-save':'import-save').focus();
}
function parseImportedSave(raw){
 const old=JSON.parse(raw);
 if(!old||typeof old!=='object'||Array.isArray(old)||!Number.isInteger(old.version)||
  !old.upgrades||typeof old.upgrades!=='object'||Array.isArray(old.upgrades)||
  !Number.isFinite(old.gold)||old.gold<0||old.gold>99999999)throw Error('지원하지 않는 저장 데이터');
 return normalizeSave(old);
}
$('export-save').onclick=async()=>{
 openSaveTransfer('export');
 try{
  if(!navigator.clipboard)throw Error('Clipboard unavailable');
  await navigator.clipboard.writeText(saveData.value);
  if(screen==='settings'&&saveTransferMode==='export'&&saveData.readOnly&&!$('save-transfer').hidden)savePreview.textContent='저장 데이터를 복사했어요.';
 }catch(_){
  if(screen==='settings'&&saveTransferMode==='export'&&saveData.readOnly&&!$('save-transfer').hidden)savePreview.textContent='아래 내용을 길게 눌러 전체 선택 후 복사하세요.';
 }
};
$('import-save').onclick=()=>openSaveTransfer('import');
$('export-combat').onclick=async()=>{
 openSaveTransfer('combat');
 try{
  if(!navigator.clipboard)throw Error('Clipboard unavailable');
  await navigator.clipboard.writeText(saveData.value);
  if(screen==='settings'&&saveTransferMode==='combat'&&!$('save-transfer').hidden)savePreview.textContent='전투 기록을 복사했어요. 최근 30판만 포함돼요.';
 }catch(_){
  if(screen==='settings'&&saveTransferMode==='combat'&&!$('save-transfer').hidden)savePreview.textContent='아래 내용을 길게 눌러 전체 선택 후 복사하세요. 최근 30판의 전투 기록이에요.';
 }
};
$('save-transfer-close').onclick=()=>closeSaveTransfer();
saveData.addEventListener('input',()=>{
 pendingSave=null;
 saveApply.hidden=true;
 savePreview.textContent='';
});
$('save-preview-button').onclick=()=>{
 pendingSave=null;
 saveApply.hidden=true;
 try{
  pendingSave=parseImportedSave(saveData.value);
  const summary=data=>`스테이지 ${data.stagesCleared}/${STAGES.length} 클리어 · ${data.gold.toLocaleString('ko-KR')} G`;
  savePreview.textContent=`현재 진행 · ${summary(saved)}
가져올 진행 · ${summary(pendingSave)}
이 데이터를 사용하면 현재 진행을 덮어써요.`;
  saveApply.hidden=false;
 }catch(_){
  savePreview.textContent='저장 데이터 전체를 다시 복사해 붙여넣어 주세요.';
 }
};
saveApply.onclick=()=>{
 if(!pendingSave)return;
 try{
  localStorage.setItem(DATA.saveKey,JSON.stringify(pendingSave));
  saved=pendingSave;
  closeSaveTransfer(false);
  renderMenu();
  showToast('저장 데이터를 가져왔어요.');
  $('import-save').focus({preventScroll:true});
 }catch(_){savePreview.textContent='현재 브라우저에서 저장 공간을 사용할 수 없어요.';}
};
$('portrait').src=ASSET_DATA.nemo;
 for(const key of ['nemo',...Object.keys(ENEMY_ART).map(kind=>'enemy_'+kind)])sprites[key]?.addEventListener('error',()=>{showToast('⚠ 캐릭터 '+key+' 이미지 로딩 실패');}); $('hero').src=ASSET_DATA.nemo; // Stable-URL build helpers; existing save key and game logic are unchanged.
window.__NEMO_SAFE_UPDATE__=()=>screen==='menu';
window.__NEMO_CAN_APPLY_UPDATE__=()=>!g||g.done;
for(const im of Object.values(sprites))im.addEventListener('load',()=>{needsDraw=true;});
$('stage-recipe-menu').onclick=claimStageRecipeRewards;
$('stage-recipe-result').onclick=claimStageRecipeRewards;
$('stage-recipe-banner').onclick=event=>{if(event.target.closest('[data-claim-stage-recipes]'))void claimStageRecipeRewards();};
$('stage-recipe-close').onclick=()=>$('stage-recipe-dialog').close();
$('stage-recipe-dialog').addEventListener('keydown',event=>event.stopPropagation());
rankWire();renderMenu();syncFullscreen();setScreen('menu');void rankAutoInit();requestAnimationFrame(frame);
})();
