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
function begin(stageId=0){
 raidWarning([]);
 const stage=typeof stageId==='number'&&stageId>0?STAGES[stageId-1]:null;
 if(stageId>0&&(!stage||stageId>saved.stagesCleared+1))return;
 syncAchievementHistory();
 rngState=(Math.random()*0x100000000)>>>0;
 const outfit=activeCostume();
 loadCostumeAtlas(outfit);
 const gear=TAILSPELL_EQUIPMENT.totals(saved),hp=DATA.player.hp+saved.upgrades.hp*5+outfit.hp+gear.hp;
 g={gear,gearTimers:{echo:8,shield:20,splash:0,crit:0,boss:0,surge:12,affixEcho:12,affixShield:24,affixBurst:0,affixHeal:0,affixBoss:0,affixPush:0},gearSurgeUntil:0,gearShield:0,gearShieldUntil:0,lastStandUsed:false,stage,stageBossKills:[],endlessIntroduced:new Set(),map:stage?CAMPAIGN_MAPS[stage.id-1]:SURVIVAL_MAP,t:0,bossTime:0,runCostume:outfit.id,runCharacter:activeCharacter().id,player:{x:WORLD_CENTER,y:WORLD_CENTER,r:.40,hp,maxHp:hp,level:1,xp:0,attack:DATA.player.attack+saved.upgrades.attack*2+outfit.attack,face:1,direction:'down',moving:false,moveX:0,moveY:0,stepDistance:0,gait:0,castTimer:0,castFacing:'down',castAngle:0,invuln:0,crit:DATA.player.crit+saved.upgrades.crit*.01+gear.crit,
  speed:DATA.player.speed*(1+saved.upgrades.speed*.02+gear.speed),pickup:DATA.player.pickup*(1+saved.upgrades.pickup*.10)},
  weapons:{[activeCharacter().starter]:{lv:1,up:[0,0,0],break:false,evo:null,clock:.2}},passives:{},
  enemies:[], shots:[], enemyShots:[], zones:[],traps:[],effects:[],scheduledEvents:[],bellEchoes:[],numbers:[],loot:[], particles:[], n:0,spawnClock:0, spawnCount:0, waveIndex:0,
  boss:null,bossEncounters:0,bossRestUntil:0,nextForestEvent:66,forestEventBag:[],lastForestEvent:null,frenzyStarts:0,frenzyUntil:0,freeCards:0,slotSpin:null,slotRewards:null,nextSlotDrop:0,slotDropCount:0,slotSpins:0,cardReason:'level',cards:[],rareCard:null, cardOffers:[],rerolls:DATA.player.rerolls+saved.upgrades.reroll,
  gold:0, achievedMinutes:0,eliteGold:0,bossGold:0, firstGold:0,done:false,blessings:{},milestones:{},rushUntil:0,rushFired:{}, totalKills:0, totalDamage:0, totalXP:0,earnedXP:0,hitCount:0,hitReasons:{},
  metrics:{weaponDamage:{},weaponKills:{},cardPicks:{},aliveByMinute:[],firstEvolution:null,killsByType:{},skipped:0,invalidSpawns:0,bossSeconds:null},
  lastSample:0,magnetCount:0, healTimer:0, camera:{x:WORLD_CENTER,y:WORLD_CENTER},worldClock:0};
 g.metrics.aliveByMinute=[];g.metrics.bloomAt={};g.metrics.awakeningAt={};g.metrics.hitDamage={};
 g.missionCheckpoint=TAILSPELL_MISSIONS.checkpoint();g.missionResetAt=TAILSPELL_MISSIONS.nextReset();
 // Monster attacks use travelling projectiles and contact, never hidden floor damage.
 loadCampaignMap(g.map);
 if(stage){
  for(const id of Object.keys({...stage.enemies,...stage.openingEnemies})){
   if(CAMPAIGN_CREATURE_ART[id])loadCampaignCreature(id);
  }
  for(let wave=0;wave<3;wave++){
   const def=stageBossDefinition(stage,wave);
   if(CAMPAIGN_CREATURE_ART[def.art])loadCampaignCreature(def.art);
  }
 }
 syncCostumeVisual();
 saved.stats.plays++;persist();
 g.deco=campaignDecor(g.map,stage?.id??0);g.treeDecor=g.deco.trees;g.camera=calcCamera();setScreen('playing');
 const touchControls=touchDisplay.matches;
 if(saved.stats.plays===1){
  $('toast').classList.add('move-coach');
  showToast(touchControls?'전투 화면을 누른 채 끌어 이동하세요. 마법은 자동으로 시전돼요.':'WASD 또는 방향키로 이동하세요. 마법은 자동으로 시전돼요.',4.5);
  setTimeout(()=>$('toast').classList.remove('move-coach'),4500);
 }
 else if(stage){showToast(`스테이지 ${stage.id} · ${stage.name}`,2.6);revealHeading($('toast'));}
 else{toastTimer=0;$('toast').classList.add('hidden');}
 updateHUD();
}
function menu(){if(g&&!g.done){checkpointAchievements();saveCombatReport('exit');}g=null;setScreen('menu');renderMenu();}
function resume(){setScreen(pausedFrom||'playing');}
function pause(){
 if(screen!=='playing'&&screen!=='intro')return;
 pausedFrom=screen;
 renderPausePassives();
 setScreen('pause');
}
function renderPausePassives(){
 const p=g.player;
 $('pause-stats').textContent='Lv.'+p.level+' · 체력 '+Math.ceil(p.hp)+' / '+p.maxHp+' · 기본 공격력 '+p.attack+' · 치명타 '+Math.round((p.crit+passiveValue('lucky'))*100)+'%';
 const rare=RARE_CARDS[g.rareCard];
 $('pause-rare-gear').hidden=!rare;
 $('pause-rare').innerHTML=rare?`<li>${skillIcon(rare.weapon,W[rare.weapon].icon)}<span>${rare.name}</span></li>`:'';
 const passives=ownedPassives();
 $('pause-passive-gear').hidden=!passives.length;
 $('pause-passives').innerHTML=passives.map(([id,rank])=>{
  const [name,icon]=DATA.passives[id];
  return `<li>${skillIcon(id,icon)}<span>${name}</span><small>Lv.${rank}</small></li>`;
 }).join('');
}
function ownedPassives(){
 return Object.entries(g.passives).filter(([id,rank])=>Object.hasOwn(DATA.passives,id)&&rank>0);
}
// XP curve is game data, with linear early levels and accelerated later growth.
function xpNeedForLevel(level){
 const c=DATA.progression.xpToNext,late=Math.max(0,level-c.curveStart);
 const growthSteps=Math.max(0,level-2);
 const earlyGrowth=Math.min(36,Math.ceil(growthSteps*3+growthSteps*growthSteps*.5));
 return Math.ceil(c.base+c.linear*level+c.curve*late*late+earlyGrowth);
}
function getLevelNeed(){return xpNeedForLevel(g.player.level);}
function maxWeaponSlots(){return g?.stage?.weaponSlots??DATA.player.weaponSlots;}
function maxPassiveSlots(){return DATA.player.passiveSlots;}
function pcount(){return Object.values(g.passives).filter(v=>v>0).length;}
function getPassive(k){return g?.passives?.[k]||0;}
const PASSIVE_MAX_LEVEL=5;
// Every passive adds one fifth of its existing maximum at each rank.
const PASSIVE_LEVELS={
 coin:[0,.04,.08,.12,.16,.20],claw:[0,.10,.20,.30,.40,.50],courage:[0,.03,.06,.09,.12,.15],jelly:[0,.10,.20,.30,.40,.50],
 magic:[0,.02,.04,.06,.08,.10],quick:[0,.02,.04,.06,.08,.10],
 lucky:[0,.04,.08,.12,.16,.20],big:[0,.04,.08,.12,.16,.20],
 cloak:[0,12,24,36,48,60],shoes:[0,.06,.12,.18,.24,.30],
 insight:[0,.06,.12,.18,.24,.30],magnet:[0,.40,.80,1.20,1.60,2],
 windstep:[0,.03,.06,.09,.12,.15],leafguard:[0,.06,.12,.18,.24,.30],
 emberheart:[0,.06,.12,.18,.24,.30],honeypouch:[0,.10,.20,.30,.40,.50]
};
function passiveValue(id,rank=getPassive(id)){
 return PASSIVE_LEVELS[id]?.[clamp(Math.floor(rank)||0,0,PASSIVE_MAX_LEVEL)]??0;
}
function scaledPassive(id){return passiveValue(id);}
function passiveOffer(id){
 const rank=Math.min(PASSIVE_MAX_LEVEL,getPassive(id)),next=Math.min(PASSIVE_MAX_LEVEL,rank+1);
 const value=n=>['cloak','jelly'].includes(id)?fmtN(passiveValue(id,n)):fmtN(passiveValue(id,n)*100);
 const labels={coin:'전투 골드',claw:'치명타 피해',courage:'보스 피해',jelly:'피격 후 무적시간',magic:'공격력',quick:'공격 속도',lucky:'치명타 확률',big:'범위 공격 크기',cloak:'최대 체력',shoes:'이동 속도',insight:'경험치 획득량',magnet:'경험치 획득 반경',windstep:'이동 중 공격 속도',leafguard:'적 탄환 피해 감소',emberheart:'체력 절반 이하 공격력',honeypouch:'회복 아이템 회복량'};
 const unit=id==='cloak'?'':id==='jelly'?'초':['lucky','claw'].includes(id)?'%p':'%';
 return labels[id]+' 총 +'+value(rank)+unit+' → +'+value(next)+unit;
}
function passiveEffectMarkup(id){
 const [rawLabel,values]=passiveOffer(id).split(' 총 ');
 const [before,after]=values.split(' → ');
 const condition=id==='emberheart'?'체력 50% 이하':id==='windstep'?'이동 중':'';
 const label=id==='emberheart'?'공격력':id==='windstep'?'공격 속도':id==='honeypouch'?'아이템 회복량':id==='leafguard'?'탄환 피해 감소':rawLabel;
 return '<span class="passive-effect-label">'+label+(condition?'<span class="passive-effect-condition">('+condition+')</span>':'')+'</span>'+
  '<span class="passive-effect-values"><span>'+before+'</span><span aria-hidden="true">→</span><span>'+after+'</span></span>';
}
function radiusMult(){return 1+passiveValue('big')+gearValue('area');}
const DAMAGE_RANK={orbit:1,moon:0,bubble:1,bloom:0,cloud:0,ribbon:0,book:1,comet:1,frost:1,feather:1,vortex:1,seed:1,bell:1};
const SPEED_RANK={moon:1,cloud:1,ribbon:2,book:2,feather:2,bell:2};
const EXTRA_DAMAGE={orbit:[1.10,1.25],moon:[1,1.6],bloom:[1.3,1.20],ribbon:[1.10,1.22],book:[.85,1.4],comet:[.7,1.4],vortex:[1.3,1],feather:[.90,1]};
const SPREAD_DAMAGE={bubble:.8,book:.85,comet:.75,frost:.85,feather:.85};
function rageActive(){return !!g&&g.worldClock<(g.player.rageUntil||0);}
function rageRate(){return rageActive()?RAGE.tempo:1;}
function spellTravelRate(){return rageActive()?RAGE.spell:1;}
function moveCastRate(){return g?.player.moving?1+passiveValue('windstep'):1;}
function masteryBonus(w,branch,additionalRank=0){
 const rank=(w?.mastery?.[branch]??0)+additionalRank;
 return WEAPON_MASTERY[branch].limit*rank/(rank+4);
}
function weaponRankProgress(w){return (clamp(w?.lv||1,1,7)-1)/6;}
function clockMult(id,w=g?.weapons[id]){
 const speed=1+saved.upgrades.tempo*.03+passiveValue('quick')+gearValue('tempo')+.08*(g?.blessings?.breeze||0)+(TAILSPELL_BATTLE_FLOW.rankTempo(w?.lv)-1);
 return speed*(1+masteryBonus(w,'tempo'))*(gearSurging()?1.15:1)*NEMO_AWAKENING_STAGES.castScale(w);
}
function cooldown(id,w=g?.weapons[id]){
 return Math.max(.08,W[id].cd/clockMult(id,w)*(id==='moon'&&w?.evo===1?1.2:1));
}
function starShotCount(w,id='star'){return id==='cannon'?(weaponStage(w)===2?1:w.lv>=4?3:1):weaponStage(w)===2?4:w.lv>=4?3:1;}
function weaponPower(id,coefficient,w){
 const low=!!g&&g.player.hp<=g.player.maxHp*.5;
 const magic=1+passiveValue('magic')+gearValue('attack')+(low?passiveValue('emberheart'):0);
 const brave=1+.12*(g?.blessings?.brave||0);
 const level=clamp(w.lv||1,1,7);
 // Equal stat increments at all six upgrades; Lv.4 retains its separate gimmick.
 const power=TAILSPELL_BATTLE_FLOW.rankPower(id,level);
 return (g?.player.attack??DATA.player.attack)*1.16*coefficient*magic*brave*power*(gearSurging()?1.20:1)*(rageActive()?RAGE.power:1)*(1+masteryBonus(w,'power'))*NEMO_AWAKENING_STAGES.damageScale(id,w);
}
function wpBase(id,coefficient){return weaponPower(id,coefficient,g.weapons[id]);}
function weaponReach(id,w=g?.weapons[id]){
 const d=W[id],rm=radiusMult(),wide=w?.lv>=4?1.12:1;
 switch(id){
  case 'cannon':return (weaponStage(w)===2?1.85:1.30)*rm;
  case 'orbit':return d.range*rm;
  case 'ribbon':case 'vortex':return d.range*wide*rm;
  case 'bell':return d.range*(w.lv>=5?1.12:w.lv>=4?1.06:1)*rm*(weaponStage(w)===2?1.35:1);
  case 'bloom':return 1.85*wide*rm;
  case 'comet':return 1.58*rm;
  case 'bubble':return 1.50*rm;
  case 'seed':return (weaponStage(w)===2?TAILSPELL_SEED_BLOOM.radius:1.40)*rm;
  default:return d.range;
 }
}
function weaponStage(w){return NEMO_AWAKENING_STAGES.stage(w);}
function awakened(id){return weaponStage(g?.weapons[id])>=1;}
function fullyAwakened(id){return weaponStage(g?.weapons[id])===2;}
function weaponStageName(w){return NEMO_AWAKENING_STAGES.names[weaponStage(w)];}
function readyAwakeningAttack(id){const w=g.weapons[id];w.clock=0;if(id==='vortex')w.vortexTick=0;if(id==='book'&&g.bookFamiliar)g.bookFamiliar.wait=0;}
let revealUntil=0;
function revealMagic(id,tier){
 if(!$('app').ownerDocument)return;
 $('magic-reveal')?.remove();
 const banner=document.createElement('div');
 banner.id='magic-reveal';banner.setAttribute('role','status');
 banner.innerHTML=skillIcon(id,W[id].icon)+'<strong>'+W[id].name+' · '+tier+'</strong>';
 $('app').append(banner);
 if(!reducedMotion.matches)revealUntil=performance.now()+260;
 setTimeout(()=>banner.remove(),1100);
}
function syncBloomWeapons(){
 if(!g||g.done)return;
 for(const id of NEMO_AWAKENING_STAGES.syncFirst(g,AWAKENING_RECIPES)){
  (g.metrics.bloomAt??={})[id]=g.t;
  readyAwakeningAttack(id);
  g.effects.push({kind:'stageBloom',spell:id,x:g.player.x,y:g.player.y-.5,r:1.25,life:.85,max:.85});
  revealMagic(id,'1차 개화');playSound('reward');
 }
}
function burstAwakening(id,x,y,r=.6){g.effects.push({kind:'awakeningPuff',spell:id,x,y,r,life:.40,max:.40});}
const SECOND_PROJECTILES=Object.freeze({orbit:6,book:5,bubble:1,comet:5,frost:5,feather:4}),SECOND_SHOT_SCALE=Object.freeze({bubble:1.80,comet:1,frost:1,feather:.78});
function projectileCount(id,w){if(id==='star'||id==='cannon')return starShotCount(w,id);if(weaponStage(w)===2&&Object.hasOwn(SECOND_PROJECTILES,id))return SECOND_PROJECTILES[id];if(id==='book'||id==='orbit')return w.lv>=4?3:2;return w.lv>=4?2:1;}
function multiShotScale(id,w){if(weaponStage(w)===2&&Object.hasOwn(SECOND_SHOT_SCALE,id))return SECOND_SHOT_SCALE[id];return w.lv>=4?({bubble:.80,book:.85,comet:.65,frost:.70,feather:.65}[id]??1):1;}
function vortexSatellites(w){if(weaponStage(w)!==2)return [];const p=g.player,base=weaponReach('vortex',w),a=g.worldClock*1.8;return [0,Math.PI].map(turn=>({x:p.x+Math.cos(a+turn)*base*1.08,y:p.y+Math.sin(a+turn)*base*1.08,r:base*.52}));}
function vortexReach(w){const base=weaponReach('vortex',w),stage=weaponStage(w);return base*(stage?1+(stage===2?.35:.25)*Math.max(0,Math.sin(g.worldClock*TAU/3))**4:1);}
function wpCrit(id){let chance=g.player.crit+passiveValue('lucky');chance+=({star:.10,cannon:.05}[id]||0)*weaponRankProgress(g.weapons[id]);if(id==='cloud')chance+=.10*g.weapons.cloud.up[2];return Math.min(.75,chance);}
function deal(e,raw,id,settings={}){if(!e||e.dead||screen!=='playing')return 0;
 let value=raw,crit=false;
 if(!settings.finalDamage){
 if(e.vulnerableUntil>g.worldClock)value*=1.15;
 if(e.kind==='bramble'&&g.worldClock>=(e.guardUntil||0)){
  value*=.38;e.guardUntil=g.worldClock+3.2;
  g.effects.push({kind:'shellSpark',x:e.x,y:e.y-.29,life:.26,max:.26});
 }
 if(id==='book'&&g.weapons.book.evo===1&&e.kind==='boss')value*=1.2;
 if(id==='bubble'&&g.weapons.bubble.evo===1&&e.kind==='boss')value*=1.5;
 if(e.isBoss)value*=1+masteryBonus(g.weapons[id],'boss');
 crit=settings.critForced===true||(settings.critAllowed!==false)&&rand()<wpCrit(id);
 if(e.isBoss||e.kind==='boss')value*=1+passiveValue('courage')+gearValue('boss');
 if(hasGear('finisher')&&!e.isBoss&&e.kind!=='boss'&&e.hp<=e.maxHp*.30)value*=1.20;
 if(crit)value*=1.5+passiveValue('claw')+gearValue('critDamage');
 }
 value=Math.round(value*100)/100;const actual=Math.min(e.hp,value);
 e.hp-=value;e.flash=.13;e.hitLast=g.worldClock;
 if(visible(e.x,e.y,0))playSound('hit');
 g.metrics.weaponDamage[id]=(g.metrics.weaponDamage[id]||0)+actual;g.totalDamage+=actual;
 if(opts.numbers&&!settings.hideNumber&&g.numbers.length<160)g.numbers.push({x:e.x,y:e.y-.55,text:String(Math.round(value)),crit,emphasis:settings.emphasis==='flower',ttl:.69,color:crit?'#f9b64a':settings.emphasis==='flower'?'#ffe3f0':'#fffefa'});
 const paint=SPELL_EFFECT_PAINT[id];
 if(paint&&g.worldClock>=(e.spellFlashUntil??0)&&g.effects.length<180){
  e.spellFlashUntil=g.worldClock+.18;
  g.effects.push({kind:'spellContact',spell:id,x:e.x,y:e.y-.18,crit,life:.23,max:.23});
 }
 if(opts.particles)burst(e.x,e.y,paint?.[1]??(e.kind==='boss'?'#f9add3':'#fff2a1'),5);
 if(e.hp<=0 && !e.dead){e.dead=true;g.totalKills++;g.metrics.weaponKills[id]=(g.metrics.weaponKills[id]||0)+1;g.metrics.killsByType[e.kind]=(g.metrics.killsByType[e.kind]||0)+1;kill(e);}
 if(!settings.gearProc)equipmentHit(e,actual,id,crit);
 return actual;
}
function forestFrenzied(){
 return !!g&&g.worldClock>=g.frenzyStarts&&g.worldClock<g.frenzyUntil;
}
function enemyPace(){return forestFrenzied()?1.30:1;}
function damagePlayer(value,reason,projectile=false){const p=g.player;if(p.invuln>0||screen!=='playing')return;
 value=Math.round(value*(projectile?(1-passiveValue('leafguard'))*(1-gearValue('bulletGuard')):1)*(1-saved.upgrades.guard*.03)*(1-gearValue('guard'))*(forestFrenzied()?1.20:1)*100)/100;
 const absorbed=Math.min(value,g.gearShieldUntil>g.worldClock?g.gearShield:0);g.gearShield=Math.max(0,g.gearShield-absorbed);value=Math.max(0,Math.round((value-absorbed)*100)/100);
 p.hp=Math.max(0,p.hp-value);p.invuln=DATA.player.invuln+passiveValue('jelly')+gearValue('immunity');
 if(p.hp<=0&&hasGear('lastStand')&&!g.lastStandUsed){g.lastStandUsed=true;p.hp=1;p.invuln=Math.max(2,p.invuln);gearSpark('walk');}
 g.hitCount++;g.hitReasons[reason]=(g.hitReasons[reason]||0)+1;
 const label=combatHitLabel(reason);g.metrics.lastHit={reason:label,at:g.t,damage:value};
 const damage=g.metrics.hitDamage??={};damage[label]=(damage[label]||0)+value;
 playSound('hurt');p.hurtTimer=.24;if(opts.numbers)g.numbers.push({x:p.x,y:p.y-.75,text:'-'+Math.round(value),ttl:.8,color:'#e84779'});if(opts.particles)burst(p.x,p.y,'#ff9fbd',13);if(p.hp<=0)finish(false);}
function slow(e,amount,duration){if(e.isBoss||e.kind==='boss'){amount=Math.min(amount,.2);duration=Math.min(duration,.6);}if(amount>e.slowAmount||e.slowUntil<g.worldClock){e.slowAmount=amount;e.slowUntil=g.worldClock+duration;}else if(e.slowUntil<g.worldClock+duration)e.slowUntil=g.worldClock+duration;}
function burst(x,y,color,n=7){if(!opts.particles)return;for(let i=0;i<n&&g.particles.length<320;i++){let a=rand()*TAU,sp=range(.4,2.8),ttl=range(.20,.70);g.particles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:ttl,max:ttl,color,r:range(.035,.12)});}}
function statusReady(e){if(!e.isBoss&&e.kind!=='boss'&&(e.frozenUntil||0)>g.worldClock)return 0;const support=e.supportSource&&!e.supportSource.dead&&!e.supportSource.retreat&&(e.supportUntil||0)>g.t?TAILSPELL_BATTLE_FLOW.supportSpeed:1;return enemyPace()*(e.slowUntil>g.worldClock?1-e.slowAmount:1)*support;}
function pushEnemy(e,dx,dy){
 if(e.dead||e.isBoss||(e.attackState?.travel!==undefined&&e.attackState.type.startsWith('campaign-')))return;
 e.pushX=clamp((e.pushX||0)+dx,-1.45,1.45);
 e.pushY=clamp((e.pushY||0)+dy,-1.45,1.45);
 e.pushTime=.17;
}
function applyEnemyPush(e,dt){
 if(!(e.pushTime>0))return;
 const used=Math.min(dt,e.pushTime),portion=used/e.pushTime,dx=e.pushX*portion,dy=e.pushY*portion;
 e.pushTime-=used;e.pushX-=dx;e.pushY-=dy;
 const x=clamp(e.x+dx,e.r,DATA.world-e.r),y=clamp(e.y+dy,e.r,DATA.world-e.r);
 if(!blockedByTerrain(x,y,e.r)){e.x=x;e.y=y;}
}
function knock(e,a,r){
 const force=r*(e.kind==='fat'?.5:1);
 pushEnemy(e,Math.cos(a)*force,Math.sin(a)*force);
}
// Gameplay timers must never be truncated with cosmetic effects.
function schedule(delay,fn,hostile=false){
 if(!g||g.done||typeof fn!=='function')return;
 (g.scheduledEvents??=[]).push({life:Math.max(0,Number(delay)||0),fn,hostile:!!hostile});
}
function updateScheduledEvents(dt){
 if(!g||g.done||screen!=='playing')return;
 const run=g,pending=run.scheduledEvents||[],due=[];
 run.scheduledEvents=[];
 const frozen=timeIsSealed();
 // Snapshot processing keeps callbacks created by callbacks for the next tick.
 for(const event of pending){
  if(!(event.hostile&&frozen))event.life-=dt;
  if(event.life<=1e-9)due.push(event);else run.scheduledEvents.push(event);
 }
 for(let i=0;i<due.length;i++){
  if(g!==run||run.done)break;
  if(screen!=='playing'){
   run.scheduledEvents.push(...due.slice(i));break;
  }
  due[i].fn();
 }
}

let slotMachineView=null,slotMachineSerial=0;
function getSlotMachineView(){
 return slotMachineView??=TAILSPELL_SLOT_VIEW.create({document,motion:TAILSPELL_REELS,reduced:()=>reducedMotion.matches,onSpin:spinSlotMachine,onSettled:finishSlotMachine,onContinue:continueSlotMachine,sound:playSound});
}
function trySlotMachineDrop(e,allow=true){
 if(!TAILSPELL_SLOT_DROPS.roll(g,e,allow,rand))return false;
 let at={x:e.x,y:e.y};
 if(blockedByTerrain(at.x,at.y,.44))at={x:g.player.x,y:g.player.y};
 loot(at.x,at.y,0,'slotMachine',0,TAILSPELL_SLOT_DROPS.rules.life);return true;
}
function startSlotMachine(){
 if(!g||g.done||screen!=='playing'||g.slotSpin||g.slotRewards?.remaining)return false;
 const token=++slotMachineSerial;
 g.slotSpin={token,outcome:null,phase:'waiting',applied:false};
 setScreen('slot-reward');getSlotMachineView().prepare(token);$('loot-slot-title').focus({preventScroll:true});return true;
}
function spinSlotMachine(token){
 const spin=g?.slotSpin;if(!spin||spin.token!==token||spin.phase!=='waiting'||g.done||screen!=='slot-reward')return false;
 spin.phase='spinning';spin.outcome??=TAILSPELL_SLOT.roll(rand);getSlotMachineView().spin(token,spin.outcome);return true;
}
function finishSlotMachine(token){
 const spin=g?.slotSpin;if(!spin||spin.token!==token||spin.phase!=='spinning'||g.done||screen!=='slot-reward')return false;
 spin.phase='result';const o=spin.outcome,p=g.player;
 const healed=o.heal?Math.min(p.maxHp-p.hp,p.maxHp*o.heal*healingMultiplier()):0;
 const fallback=!!o.heal&&healed<=0;
 const result={id:o.id,choices:o.choices||0,healed,gold:(o.gold||fallback)?quoteGold(o.gold||o.fallbackGold||100).value:0,fallback};
 spin.result=result;getSlotMachineView().reveal(token,result);return result;
}
function continueSlotMachine(token){
 const spin=g?.slotSpin;if(!spin||spin.token!==token||spin.phase!=='result'||spin.applied||g.done||screen!=='slot-reward')return false;
 spin.applied=true;g.slotSpins++;const o=spin.outcome,p=g.player;
 if(o.choices)g.slotRewards={remaining:o.choices,total:o.choices,shown:0,jackpot:o.id==='jackpot'};
 if(o.heal){const before=p.hp;healPlayer(p.maxHp*o.heal*healingMultiplier());
  if(p.hp>before){p.healUntil=g.worldClock+.68;g.effects.push({kind:'healingPickup',life:.68,max:.68});}else awardGold(o.fallbackGold||100);}
 if(o.gold){const value=awardGold(o.gold);burst(p.x,p.y,'#f4d17f',18);if(opts.numbers)g.numbers.push({x:p.x,y:p.y-.65,text:'+'+value+' G',ttl:1.05,color:'#ad762d'});}
 g.slotSpin=null;setScreen('playing');maybeCards();updateHUD();return true;
}
function loot(x,y,xp,kind='xp',healAmount=0,life){if(kind==='xp')g.earnedXP+=xp;g.loot.push({x,y,xp,kind,healAmount,ttl:life??(kind==='slotMachine'?45:kind==='rage'?RAGE.dropLife:RARE_PICKUPS[kind]?RARE_DROP.life:95),r:kind==='xp'?0.2:(kind==='slotMachine'||RARE_PICKUPS[kind])?0.44:0.33,phase:range(0,TAU)});}
function quoteGold(amount){const base=Math.round(amount*((g.player.fortuneUntil||0)>g.worldClock?2:1)),extra=base*(passiveValue('coin')+gearValue('gold'))+(g.coinGoldRemainder||0),bonus=Math.floor(extra+1e-9);return {value:base+bonus,remainder:extra-bonus};}
function awardGold(amount){const quote=quoteGold(amount);g.coinGoldRemainder=quote.remainder;g.gold+=quote.value;g.combatGold=(g.combatGold||0)+quote.value;return quote.value;}
function kill(e,allowRareDrop=true){
 if(e.rewarded)return;e.rewarded=true;
 if(e.conductor){
  g.supportRefreshAt=0;g.metrics.conductorsDefeated=(g.metrics.conductorsDefeated||0)+1;
  if(allowRareDrop)loot(e.x+.2,e.y,3,'coin');
  g.effects.push({kind:'flowerBurst',spell:'seed',x:e.x,y:e.y,r:.65,life:.45,max:.45});
 }
 const finalBoss=!!(g.stage&&e===g.boss&&e.bossDef.final);
 if(!finalBoss)trySlotMachineDrop(e,allowRareDrop);
 if(e===g.boss){
  g.boss=null;
  g.bossRestUntil=g.t+(g.stage?6:18);
  startCombatRecovery(g.stage?6:8);
  g.enemyShots=g.enemyShots.filter(shot=>shot.sourceId!==e.id);
 }
 if(e.isBoss||e.kind==='boss'){
  g.achievementBossKills=(g.achievementBossKills||0)+1;
  g.metrics.bossSeconds=g.bossTime;
  if(g.stage){const seconds=g.t-(e.spawnedAt??g.t);g.stageBossKills.push({seconds,swift:!e.enraged&&seconds<=g.stage.bossEnrageSeconds});}
  const def=e.bossDef||DATA.boss,reward=awardGold(def.gold*(hasGear('bossGold')?1.5:1));
  if(!finalBoss){loot(e.x,e.y,Math.floor(getLevelNeed()*.5));loot(e.x+.7,e.y+.6,0,'snack',g.stage?.10:.2);}
  if(finalBoss){finish(true);return;}
  g.freeCards++;
  showToast(`${def.name} 격파! +${reward} 골드 · 성장 카드`,3.2);
  return;
 }
 if(e.kind==='thief'){
  const value=awardGold(40+Math.min(40,Math.floor(g.t/180)*5));
  loot(e.x,e.y,8);loot(e.x+.45,e.y+.2,0,'bone',.10);
  showToast('도토리 도둑 격파! +'+value+' 골드',2.3);
  return;
 }
 let cfg=MD[e.kind];if(e.kind==='flower'||e.kind==='horn'){
  let el=DATA.elites[e.kind];loot(e.x,e.y,Math.min(el.xp,Math.floor(getLevelNeed()*.5)));loot(e.x+.7,e.y+.6,0,'snack',.15);awardGold(el.gold);g.freeCards++;showToast(`${el.name} 격파! +${el.gold} 골드 · 성장 카드`,3.2);
 }else if(cfg){
  const [common,uncommon,rare]=CAMPAIGN_MONSTERS[e.kind]?.xp??DATA.progression.xpDrops[e.kind];
  const roll=rand(),xp=roll<rare?8:roll<rare+uncommon?3:roll<rare+uncommon+common?1:0;
  if(xp)loot(e.x,e.y,xp);
  if(allowRareDrop&&e.kind!=='petal'&&g.worldClock>=(g.nextCoinDrop||0)&&rand()<.065){
   g.nextCoinDrop=g.worldClock+2;loot(e.x-.2,e.y,3+Math.min(3,Math.floor(g.t/300)),'coin');
  }
  const lateSupport=handleLateSurvivalKill(e,allowRareDrop);
  if(!lateSupport&&e.kind!=='petal'&&rand()<.01&&g.loot.filter(z=>z.kind==='bone'&&!z.dead).length<3)loot(e.x+.2,e.y+.15,0,'bone',.10);
  if(allowRareDrop&&e.kind!=='petal'&&g.t>=RAGE.unlock&&g.worldClock>=(g.nextRageDrop||0)&&!rageActive()&&rand()<RAGE.chance){
   g.nextRageDrop=g.worldClock+RAGE.dropGap;
   loot(e.x-.24,e.y+.16,0,'rage');
  }
  if(!lateSupport&&allowRareDrop&&e.kind!=='petal')tryRarePickup(e);
 }
}
function tryRarePickup(e){
 if(g.t<RARE_DROP.unlock||g.t<(g.nextRareDrop??0)||g.loot.some(item=>!item.dead&&RARE_PICKUPS[item.kind]))return;
 if(rand()>=RARE_DROP.chance)return;
 g.nextRareDrop=g.t+RARE_DROP.cooldown;
 loot(e.x,e.y,0,choose(RARE_PICKUP_KINDS));
}
function sweepNonBosses(x,y){
 const travel=.55, fade=.29, radius=Math.hypot(Math.abs(x-g.camera.x)+SCREEN_W*.5,
  Math.abs(y-g.camera.y)+SCREEN_H*.5);
 const targets=[];
 let removed=0;
 for(const e of g.enemies){
  if(e.dead||e===g.boss||e.isBoss)continue;
  if(visible(e.x,e.y,1)){
   targets.push({x:e.x,y:e.y,r:e.r,at:Math.min(1,distance(x,y,e.x,e.y)/radius)*travel,phase:e.phase});
  }
  e.hp=0;e.dead=true;g.totalKills++;removed++;
  g.metrics.killsByType[e.kind]=(g.metrics.killsByType[e.kind]||0)+1;
  kill(e,false);
 }
 g.effects.push({kind:'pickupSweep',x,y,radius,targets,travel,fade,life:travel+fade,max:travel+fade});
 return removed;
}
function timeIsSealed(){return !!g&&g.worldClock<(g.timeSealUntil??0);}
function collect(item){if(item.dead)return;if(item.kind==='slotMachine'&&screen!=='playing')return;item.dead=true;
 playSound(item.kind==='xp'?'pickup':item.kind==='sweepStar'?'sweep':'reward');
 const p=g.player;if(item.kind==='xp'){
  if(g.totalXP===0&&saved.stats.plays===1)showToast('경험치 보석을 모으면 레벨이 오르고 새 마법을 고를 수 있어요.',3.5);
  p.xp=Math.round((p.xp+item.xp*(1+scaledPassive('insight')+gearValue('xp')))*100)/100;g.totalXP+=item.xp;
  if(combatRecovering())g.metrics.recoveryXP=(g.metrics.recoveryXP||0)+item.xp;
 }else if(item.kind==='slotMachine'){
  if(!startSlotMachine())item.dead=false;
 }else if(item.kind==='coin'){
  const value=awardGold(item.xp);burst(p.x,p.y,'#f4d17f',5);
  if(opts.numbers)g.numbers.push({x:p.x,y:p.y-.65,text:'+'+value+' G',ttl:.75,color:'#ad762d'});
 }else if(item.kind==='ward'){
  p.wardUntil=g.worldClock+4;p.invuln=Math.max(p.invuln,4);burst(p.x,p.y,'#bfecff',18);
  showToast('수호 발자국 · 4초 동안 피해를 받지 않아요',2.7);
 }else if(item.kind==='peaceHorn'){
  for(const enemy of g.enemies){
   if(enemy.dead||enemy.isBoss||enemy===g.boss||distance(enemy.x,enemy.y,p.x,p.y)>8)continue;
   const angle=atan(p.x,p.y,enemy.x,enemy.y);pushEnemy(enemy,Math.cos(angle)*1.2,Math.sin(angle)*1.2);slow(enemy,.65,3);
  }
  g.enemyShots=g.enemyShots.filter(shot=>!visible(shot.x,shot.y,0));
  burst(p.x,p.y,'#f5c7aa',22);showToast('평화의 나팔 · 주변 잡몹을 밀치고 화면의 탄환 제거',2.7);
 }else if(item.kind==='fortune'){
  p.fortuneUntil=g.worldClock+20;burst(p.x,p.y,'#f5d181',18);
  showToast('행운의 클로버 · 20초 동안 전투 골드 2배',2.7);
 }else if(item.kind==='rage'){
  p.hp=Math.max(1,p.hp*(1-RAGE.healthCost));
  p.rageUntil=g.worldClock+RAGE.duration;
  burst(p.x,p.y,'#ed777a',15);
  showToast('광견병 · 12초 동안 마법 폭주',2.3);
 }else if(item.kind==='snack'||item.kind==='bone'){
  const previous=p.hp;
  healPlayer(p.maxHp*item.healAmount*healingMultiplier());
  if(p.hp>previous){
   const duration=.68;
   p.healUntil=g.worldClock+duration;
   g.effects.push({kind:'healingPickup',life:duration,max:duration});
  }
 }else if(item.kind==='timeSeal'){
  g.timeSealUntil=g.worldClock+RARE_DROP.freeze;
  burst(p.x,p.y,RARE_PICKUPS.timeSeal.color,18);
  showToast('시간 봉인 · 5초 동안 적과 탄환 정지',3);
 }else if(item.kind==='sweepStar'){
  const removed=sweepNonBosses(p.x,p.y);
  showToast(`마법 빗자루 · 일반 몬스터 ${removed}마리 제거`,2.7);
 }else if(item.kind==='magnet'){
  g.magnetCount++;
  for(const drop of g.loot){
   if(drop.kind==='xp'&&!drop.dead&&drop.ttl>0)drop.pullSpeed??=0;
  }
  burst(p.x,p.y,RARE_PICKUPS.magnet.color,18);
  showToast('보석 소집 · 경험치 보석이 니모에게 모여요!',2.7);
 }
}
function maybeCards(){if(screen!=='playing'||!g||g.done)return false;
 syncBloomWeapons();
 const ready=NEMO_AWAKENING.next(g,AWAKENING_RECIPES,'ready');
 if(ready){g.cardReason='awakening';g.cards=[ready];renderCards();setScreen('cards');playSound('reward');return true;}
 if(g.slotRewards?.remaining>0){
  g.cardReason='slot';const cards=rollCards(null);
  if(cards.some(card=>['new','growth','passive'].includes(card.type))){g.slotRewards.remaining--;g.slotRewards.shown++;g.cards=cards;renderCards();setScreen('cards');playSound('level');return true;}
  const value=awardGold(g.slotRewards.remaining*100);g.slotRewards=null;showToast('모든 강화 완료 · 행운의 선물 +'+value+' 골드',3);
 }
 if(g.slotRewards)g.slotRewards=null;
 let p=g.player,need=getLevelNeed();
 if(p.xp>=need){p.xp-=need;p.level++;g.cardReason='level';openCards();return true;}
 if(g.freeCards>0){g.freeCards--;g.cardReason='bonus';openCards();return true;}
 return false;}
function hasGrowth(id){let w=g.weapons[id];if(!w||w.lv>=7)return false;if(W[id].steps)return true;return w.up.reduce((a,b)=>a+b,0)<6&&w.up.some(v=>v<2);}
function makeGrowth(id){let w=g.weapons[id],def=weaponRule(id);

 if(def.steps){
  if(w.lv===6)return {type:'growth',id,name:def.name+' · 개화',ico:def.icon,desc:NEMO_AWAKENING_STAGES.first[id],meta:'Lv.6 → Lv.7 · 개화',firstBloom:true,feature:true};
  const [name,desc]=def.steps[w.lv+1];
  return {type:'growth',id,name,ico:def.icon,desc,meta:`${def.name} · Lv.${w.lv} → ${w.lv+1}`,feature:true};
 }
 const choices=[0,1,2].filter(i=>w.up[i]<2);
 if(!choices.length)return null;const i=choose(choices);
 return {type:'growth',id,up:i,name:def.up[i][0],ico:def.icon,desc:def.up[i][1],meta:`${def.name} · Lv.${w.lv} → ${w.lv+1} · 중첩 ${w.up[i]}/2`,feature:true};}
const RARE_CARDS={
 bookFamiliar:{weapon:'book',name:'꿈결 정령',desc:'금빛 종이비행기 1대 · 적을 쫓아 반복 공격',lore:'금빛 비행기가 적을 맞힌 뒤 다른 적을 우선 추적해요. 적이 한 마리면 잠시 돌아 나와 다시 공격해요.'},
 starLegacy:{weapon:'star',name:'별의 유산',desc:'가운데 별이 첫 적을 관통 · 작은 별 2발로 갈라짐',lore:'작은 별은 각각 원래 탄환 피해의 40%를 주며 다시 갈라지지 않아요.'},
 orbitBloom:{weapon:'orbit',name:'별자리 개화',desc:'회전 별 3회 적중 시 별꽃 폭발 · 회전 별 피해의 75%',lore:'세 번째로 맞은 적 주변에 폭발이 일어나요. 폭발 후 2초 뒤부터 다시 충전돼요.'},
 cloudChain:{weapon:'cloud',name:'요정 번개',desc:'낙뢰가 다른 적에게 최대 2번 연결 · 50% → 30% 피해',lore:'이번 시전에서 주 낙뢰가 떨어진 적은 건너뛰어요.'},
 cometEmbers:{weapon:'comet',name:'별불 파편',desc:'첫 운석이 잔불 3개를 흩뿌림 · 운석 피해의 45%',lore:'잔불은 떨어진 자리에서 터져요. 적 한 마리당 한 번만 잔불 피해를 받아요.'},
 twinBell:{weapon:'bell',name:'달빛 쌍종',desc:'0.55초 뒤 같은 자리에 추가 울림 · 원래 피해의 50%',lore:'추가 울림은 적에게 피해를 줘요. 탄환 제거, 넉백, 둔화는 기존 울림에 적용돼요.'}
};
function rollRareCard(){return null;
 /* Legacy cards remain readable for historical records only. */
 if(g.rareCard)return null;
 const eligible=Object.entries(RARE_CARDS).filter(([,card])=>g.weapons[card.weapon]?.lv>=4);
 if(!eligible.length||rand()>=(g.cardReason==='bonus'?.15:.05))return null;
 const [id,card]=choose(eligible);
 return {type:'rare',id,...card,ico:W[card.weapon].icon,meta:'모험당 희귀 카드 1장'};
}
function makeMastery(id,w){
 const branch=choose(W[id].cd>0?['power','tempo','boss']:['power','boss']);
 const config=WEAPON_MASTERY[branch],rank=w.mastery?.[branch]??0;
 const before=fmtN(100*masteryBonus(w,branch)),after=fmtN(100*masteryBonus(w,branch,1));
 return {
  type:'mastery',id,branch,name:config.name,ico:W[id].icon,
  desc:`${config.effect} +${before}% → +${after}%`,meta:`연마 ${rank} → ${rank+1}`
 };
}
function weaponAvailableForCharacter(id,character=g?.runCharacter??activeCharacter().id){return id==='star'?character==='nemo':id==='cannon'?character==='dori':true;}
// Approved one-passive awakening per weapon; starter weapons share an exclusive material.
function knownAwakeningRecipes(){
 return new Set([...AWAKENING_RECIPES.filter(recipe=>recipe.starter).map(recipe=>recipe.id),...(saved.recipeDiscoveries||[]),...(saved.awakeningDiscoveries||[])]);
}
function rollCards(rare){
 const awakening=NEMO_AWAKENING.next(g,AWAKENING_RECIPES,g.cardReason);
 const out=awakening?[awakening,...(rare?[rare]:[])]:rare?[rare]:[],owned=Object.keys(g.weapons);
 const pool=[],attackOnly=g.cardReason==='level'&&g.player.level===2;
 if(owned.length<maxWeaponSlots())for(const id of weaponKeys){if(!weaponAvailableForCharacter(id))continue;if(!g.weapons[id])pool.push({type:'new',id,name:W[id].name,ico:W[id].icon,desc:weaponGuide(id).role,meta:'무기 슬롯 사용 · Lv.1'});}
 const passiveOwned=pcount();for(const id of passiveKeys){if(getPassive(id)>=PASSIVE_MAX_LEVEL)continue;if(!getPassive(id)&&passiveOwned>=maxPassiveSlots())continue;
  pool.push({type:'passive',id,name:DATA.passives[id][0],ico:DATA.passives[id][1],desc:passiveOffer(id),meta:`패시브 · Lv.${Math.min(PASSIVE_MAX_LEVEL,getPassive(id)+1)}`});}
 // One entry per eligible weapon or passive, sampled without replacement.
 for(const id of owned){
  const w=g.weapons[id];
  const mastered=false;
  const card=hasGrowth(id)?makeGrowth(id):mastered?makeMastery(id,w):null;
  if(card)pool.push(card);
 }
 // The Lv.2 opening choice and its rerolls use the same offensive pool.
 const choices=attackOnly?pool.filter(card=>card.type==='new'||card.type==='growth'):pool;
 while(out.length<3&&choices.length)out.push(choices.splice(Math.floor(rand()*choices.length),1)[0]);
 // No duplicate fallback rewards. If only two distinct choices exist, show two.
 const fallback=[{type:'heal',id:'heal',name:'달콤한 간식',ico:'🍰',desc:'최대 체력 20% 회복',meta:'대체 카드'},
 {type:'gold',id:'gold',name:'반짝이는 주머니',ico:'🪙',desc:'이번 판 골드 10 추가',meta:'대체 카드'}];
 for(const reward of fallback){if(out.length>=3)break;if(!out.some(c=>c.id===reward.id))out.push(reward);}

 return out;}
function openCards(){g.cards=rollCards(rollRareCard());renderCards(true);setScreen('cards');playSound('level');}
function openForestChoice(stage){g.milestoneStage=stage;g.cardReason='milestone';g.cards=[
 {type:'blessing',id:'brave',name:'용기의 별빛',ico:'⭐',desc:'공격력 +12%',lore:'적이 거세지는 숲에서 별빛의 힘으로 맞서요.',meta:'숲의 축복 · 이번 판 한정'},
 {type:'blessing',id:'breeze',name:'숲의 산들바람',ico:'🍃',desc:'이동 속도 +10% · 주문 속도 +8%',lore:'산들바람의 힘으로 조금 더 빠르게 이동하고 마법을 써요.',meta:'숲의 축복 · 이번 판 한정'},
 {type:'blessing',id:'gather',name:'보석의 노래',ico:'🧲',desc:'경험치 획득 반경 +45% · 체력 20% 회복',lore:'숲의 보석들이 니모에게 더 쉽게 모여들어요.',meta:'숲의 축복 · 이번 판 한정'}];renderCards();setScreen('cards');}

const GROWTH_COPY={"star": ["별을 더 많이 발사해요.", "별의 위력이 강해져요.", "치명타가 더욱 강해져요."], "cannon": ["공을 더 많이 보내요.", "공의 위력이 강해져요.", "치명타가 더욱 강해져요."], "orbit": ["회전하는 별이 늘어나요.", "별에 닿은 적에게 더 강한 피해를 줘요.", "별이 더 넓게 돌아요."], "moon": ["원반의 위력이 강해져요.", "원반을 더 자주 던져요.", "원반이 더 넓어져요."], "bubble": ["방울이 늘어나요.", "방울의 위력이 강해져요.", "방울이 더 넓게 터져요."], "bloom": ["꽃밭의 위력이 강해져요.", "꽃밭이 넓어져요.", "꽃밭이 더 오래 남아요."], "cloud": ["번개가 강해져요.", "번개가 더 자주 내려요.", "번개의 치명타가 더 자주 터져요."], "ribbon": ["리본의 위력이 강해져요.", "리본이 더 넓게 퍼져요.", "리본으로 더 자주 공격해요."], "book": ["종이비행기가 늘어나요.", "종이비행기가 강해져요.", "종이비행기를 더 자주 보내요."], "comet": ["떨어지는 유성이 늘어나요.", "유성의 위력이 강해져요.", "유성이 더 넓게 터져요."], "frost": ["수정이 늘어나요.", "수정의 위력이 강해져요.", "적이 더 오래 느려져요."], "vortex": ["소용돌이가 넓어져요.", "소용돌이의 위력이 강해져요.", "적의 움직임을 더 늦춰요."], "seed": ["더 많은 덫을 설치해요.", "덫의 위력이 강해져요.", "덫이 더 넓게 터져요."], "bell": ["울림이 더 넓게 퍼져요.", "울림의 위력이 강해져요.", "종이 더 자주 울려요."], "feather": ["깃털이 늘어나요.", "깃털의 위력이 강해져요.", "깃털을 더 자주 보내요."]};
const EVOLUTION_COPY={"star": ["별이 적들을 꿰뚫고 나아가요.", "치명타와 관통 능력이 강해져요."], "cannon": ["공이 적을 뚫고 나아가요.", "공의 폭발이 더욱 강해져요."], "orbit": ["더 많은 별이 겹겹이 돌아요.", "회전하는 별이 적 탄환을 막아줘요."], "moon": ["원반이 갈라져 날아가요.", "크고 강력한 원반을 던져요."], "bubble": ["터진 방울에서 작은 방울들이 나와요.", "커다란 방울이 적을 더욱 느리게 해요."], "bloom": ["꽃이 피는 순간에도 적을 공격해요.", "꽃밭이 체력을 회복시켜 줘요."], "cloud": ["같은 적에게 번개가 다시 내려요.", "여러 적에게 번개가 함께 내려요."], "ribbon": ["주변을 둘러싸며 리본으로 공격해요.", "적을 밀어내고 강한 후속 공격을 해요."], "book": ["더 많은 비행기가 적들 사이를 오가요.", "비행기가 한 적에게도 집중해 날아가요."], "comet": ["더 많은 유성이 쏟아져요.", "거대한 유성이 넓고 강하게 터져요."], "frost": ["수정이 늘어나고 적을 더 느리게 해요.", "수정이 주변에 서리 폭발을 일으켜요."], "vortex": ["소용돌이의 위력이 크게 강해져요.", "소용돌이가 넓어지고 적을 더 느리게 해요."], "seed": ["폭발한 자리에 공격하는 꽃밭이 남아요.", "덫이 더 넓게 감지하고 터져요."], "bell": ["종이 연달아 울리며 적을 밀어내요.", "울림이 적 탄환을 지워줘요."], "feather": ["많은 깃털이 적들 사이를 이어 날아가요.", "돌아오는 깃털이 더 강해져요."]};
const RARE_COPY={"bookFamiliar": "금빛 종이비행기가 곁에서 적을 쫓아 공격해요.", "starLegacy": "관통한 별이 작은 별들로 갈라져요.", "orbitBloom": "회전 별이 적을 맞히면 별꽃 폭발이 일어나요.", "cloudChain": "번개가 다른 적에게 이어져요.", "cometGarden": "유성이 떨어진 자리에 별빛이 남아 공격해요.", "twinBell": "같은 자리에서 종이 다시 울려요."};
const LEVEL_FOUR_COPY={star:'별을 세 갈래로 발사합니다.',cannon:'공을 세 갈래로 보냅니다.',orbit:'회전하는 별이 늘어납니다.',moon:'원반이 넓어집니다.',bubble:'방울이 갈라져 날아갑니다.',bloom:'꽃밭이 넓게 피어납니다.',cloud:'번개가 남긴 표식에 다시 적중하면 더 강해집니다.',ribbon:'리본이 더 넓게 펼쳐집니다.',book:'더 많은 종이비행기를 보냅니다.',comet:'더 많은 유성이 떨어집니다.',frost:'수정을 나란히 발사합니다.',vortex:'소용돌이가 더 넓게 퍼집니다.',seed:'더 많은 씨앗 덫을 설치합니다.',bell:'울림이 더 넓게 퍼집니다.',feather:'깃털을 나란히 보냅니다.'};
function levelChoiceCopy(id,level){
 if(level===7)return NEMO_AWAKENING_STAGES.first[id];
 if(level===4)return LEVEL_FOUR_COPY[id];
 if(id==='star')return '별의 위력·공격 속도·치명타 확률이 높아집니다.';
 if(id==='cannon')return '공의 위력·공격 속도·치명타 확률이 높아집니다.';
 if(id==='bell'&&level===5)return '울림의 위력·공격 속도·범위가 늘어납니다.';
 return '마법의 위력과 공격 속도가 높아집니다.';
}
function choiceSummary(c){
 if(c.firstBloom)return c.desc;
 if(c.type==='passive')return PASSIVE_GUIDE[c.id]||PASSIVE_ROLE[c.id]||'이 능력을 강화해요.';
 if(c.type==='awakening')return c.desc;
 if(c.type==='new')return weaponGuide(c.id).role;
 if(c.type==='rare')return RARE_COPY[c.id]||'이 마법에 특별한 능력이 더해져요.';
 if(c.type==='growth')return levelChoiceCopy(c.id,g.weapons[c.id].lv+1);
 if(c.type==='break')return '마법에 새로운 공격 효과가 더해져요.';
 if(c.type==='evo')return '마법의 최종 진화 모습을 선택해요.';
 if(c.type==='mastery')return '완성된 마법을 더욱 강하게 다듬어요.';
 return c.lore||c.desc||c.name;
}
function awakeningCombination(id){
 const recipe=AWAKENING_RECIPES.find(recipe=>recipe.id===id);if(!recipe)return '';
 return `<span class="awakening-combination" aria-label="${W[recipe.weapon].name} 레벨 7과 ${DATA.passives[recipe.passive][0]} 레벨 5 조합">
 <span class="recipe-ingredient">${skillIcon(recipe.weapon,W[recipe.weapon].icon)}<span><b>${W[recipe.weapon].name}</b><small>Lv.7</small></span></span>
 <span class="recipe-plus" aria-hidden="true">+</span>
 <span class="recipe-ingredient">${skillIcon(recipe.passive,DATA.passives[recipe.passive][1])}<span><b>${DATA.passives[recipe.passive][0]}</b><small>Lv.5</small></span></span></span>`;
}
function knownWeaponPair(card){
 if(!['new','growth'].includes(card.type))return '';
 const recipe=AWAKENING_RECIPES.find(r=>r.weapon===card.id);
 if(!recipe||!knownAwakeningRecipes().has(recipe.id))return '';
 return `<span class="choice-known-recipe"><span class="choice-recipe-label">각성 조합</span><span aria-hidden="true">—</span>${skillIcon(recipe.passive,DATA.passives[recipe.passive][1])}<b>${DATA.passives[recipe.passive][0]}</b></span>`;
}
function choiceDirection(card){
 if(card.type==='growth'&&!card.firstBloom){
  const current=g.weapons[card.id],level=current.lv+1;
  if(level===4)return ['star','cannon'].includes(card.id)?'발사 수 증가':LEVEL_FOUR_COPY[card.id];
  const directions=['피해 증가','공격 속도 증가'];
  if(['star','cannon'].includes(card.id))directions.push('치명타 확률 증가');
  if(card.id==='bell'&&level===5)directions.push('범위 증가');
  return directions.join(' · ');
 }
 const text=choiceSummary(card);
 if(!/\d/.test(text))return text;
 if(card.type==='passive')return PASSIVE_ROLE[card.id]||DATA.passives[card.id][0]+' 효과 강화';
 if(card.firstBloom)return '개화 · 공격 효과 강화';
 if(card.type==='awakening')return '각성 · 고유 효과 강화';
 return card.name+' 효과 강화';
}
function renderCards(revealRare=false){
 const milestone=g.cardReason==='milestone',bonus=g.cardReason==='bonus',slot=g.cardReason==='slot',special=g.cardReason==='awakening';
 $('cards-title').textContent=special?'2차 각성 · 조합 완성':slot?(g.slotRewards?.jackpot?'777 · 행운의 강화':'행운의 강화'):milestone?`숲의 축복 · ${fmt(g.t)}`:bonus?'엘리트 보상':`레벨 업 · Lv.${g.player.level}`;
 $('choice-description').textContent=special?'완성된 조합의 힘을 깨워 주세요.':slot?`${g.slotRewards.shown} / ${g.slotRewards.total}번째 선택 · 이번 모험에 적용돼요.`:milestone?'생존 축복 · 슬롯을 사용하지 않으며 이번 판에만 적용돼요.':bonus?'전투에서 얻은 보상을 고르세요.':'이번 모험에 더할 마법이나 강화를 고르세요.';
 const tags={awakening:'공격 마법 · 각성',rare:'희귀 카드',new:'공격 마법 · 신규',growth:'공격 마법 · 강화',break:'공격 마법 · 돌파',evo:'공격 마법 · 진화',mastery:'공격 마법 · 연마',heal:'회복 보상',gold:'추가 골드',blessing:'생존 축복'};
 const options=$('card-options');
 options.innerHTML=g.cards.map((c,i)=>{
  const {label}=choiceDetail(c);
  const title=c.type==='passive'?DATA.passives[c.id][0]:c.type==='new'?W[c.id].name:c.firstBloom?W[c.id].name+' · 개화':['growth','break','evo','mastery'].includes(c.type)?W[c.id].name:c.name;
  const effectLabel=c.firstBloom?'개화 · 위력과 속도 강화':c.type==='awakening'?'각성 · 위력과 속도 강화':c.type==='growth'?'강화 효과':label;
  const passive=c.type==='passive';
  const category=passive?'passive':['new','growth','awakening','rare','break','evo','mastery'].includes(c.type)?'attack':c.type==='blessing'?'blessing':'reward';
  const kindLabel=c.firstBloom?'1차 · 마법 개화':c.type==='awakening'?'2차 · 마법 각성':passive?(getPassive(c.id)>0?'패시브 · 강화':'패시브 · 신규'):tags[c.type]||'보상';
  const badgeIcon=category==='attack'?'<path d="m4 20 12-12 3 3L7 23zM5 3v5M2.5 5.5h5M19 1v4M17 3h4"/>':category==='passive'?'<path d="M12 3 3.5 6v6c0 5 8.5 9 8.5 9s8.5-4 8.5-9V6z"/><path d="m8 12 3 3 5-6"/>':'<path d="m12 2 2.8 6.7L22 12l-7.2 3.3L12 22l-2.8-6.7L2 12l7.2-3.3z"/>';
  return `<button type="button" class="choice-card" data-kind="${c.type}" data-tier="${c.firstBloom?'bloom':c.type==='awakening'?'awakening':''}" data-category="${category}" data-pick="${i}" aria-keyshortcuts="${i+1}"${c.type==='rare'&&revealRare?' data-reveal="true"':''}>
    ${c.type==='rare'?'<span class="rare-card-sparks" aria-hidden="true"></span>':''}
    <span class="choice-identity"><span class="choice-icon" aria-hidden="true">${skillIcon(c.weapon??c.id,c.ico)}</span><span><span class="choice-type"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${badgeIcon}</svg><span>${kindLabel}</span></span><strong class="choice-name">${title}</strong></span></span>
    <span class="choice-effect"><small>${effectLabel}</small><strong class="effect-lines">${choiceDirection(c)}</strong></span>
    <span class="choice-recipe-slot">${c.type==='awakening'?awakeningCombination(c.id):c.firstBloom?awakeningCombination(AWAKENING_RECIPES.find(r=>r.weapon===c.id)?.id):knownWeaponPair(c)}</span>

    <span class="choice-footer"><span class="choice-meta">${c.firstBloom?'Lv.6 → Lv.7 · 개화':c.type==='awakening'?'각성 후에도 마법과 패시브 유지':passive?'Lv.'+Math.min(PASSIVE_MAX_LEVEL,getPassive(c.id)+1):g.weapons[c.id]?'Lv.'+g.weapons[c.id].lv+' → Lv.'+(g.weapons[c.id].lv+1):c.type==='new'?'Lv.1':''}</span>
    <span class="choice-cta">선택하기 <kbd aria-hidden="true">${i+1}</kbd></span></span>
  </button>`;
 }).join('');
 options.dataset.count=String(g.cards.length);
 $('rerolls').textContent=milestone||special?'':`다시 뽑기 ${g.rerolls}회 남음`;
 $('reroll').hidden=milestone||special;
 $('reroll').disabled=g.rerolls<=0||milestone||special;
}
function selectCard(i){if(screen!=='cards')return;let c=g.cards[i];if(!c||c.type==='rare')return;const chosen=$('card-options').querySelector?.('[data-pick="'+i+'"]');
 if(chosen?.ownerDocument&&!reducedMotion.matches){
  const rect=chosen.getBoundingClientRect(),copy=chosen.cloneNode(true);
  copy.inert=true;
  copy.classList.add('picked-echo');
  Object.assign(copy.style,{position:'fixed',top:rect.top+'px',left:rect.left+'px',width:rect.width+'px',height:rect.height+'px',pointerEvents:'none',zIndex:350});
  document.body.append(copy);
  copy.animate([{scale:1},{scale:1.055,boxShadow:'0 0 32px #ffcf67',offset:.42},{scale:.99,offset:.7},{scale:1.015,opacity:0}],{duration:255,easing:'ease-out'}).finished.finally(()=>copy.remove());
 }
 g.metrics.cardPicks[c.name]=(g.metrics.cardPicks[c.name]||0)+1;
 if(c.type==='awakening'){
  const recipe=NEMO_AWAKENING.apply(g,AWAKENING_RECIPES,c.id);if(!recipe)return;
  (g.metrics.awakeningAt??={})[recipe.weapon]=g.t;
  readyAwakeningAttack(recipe.weapon);
  saved.awakeningDiscoveries??=[];if(!saved.awakeningDiscoveries.includes(recipe.id)){saved.awakeningDiscoveries.push(recipe.id);persist();}
  g.effects.push({kind:'stageBloom',spell:recipe.weapon,x:g.player.x,y:g.player.y-.5,r:1.8,life:.95,max:.95});playSound('reward');revealMagic(recipe.weapon,'2차 각성');
 }
 if(c.type==='new'){if(!weaponAvailableForCharacter(c.id))return;g.weapons[c.id]={lv:1,up:[0,0,0],break:false,evo:null,clock:.1};if(c.id==='orbit'){const p=g.player;p.castDuration=NEMO_CAST;p.castTimer=NEMO_CAST;p.castFacing=p.direction;g.weapons.orbit.orbitBirth=g.worldClock;g.weapons.orbit.orbitWand=wandOrigin(p);}}
 if(c.type==='growth'){const w=g.weapons[c.id];if(c.up!==undefined)w.up[c.up]++;w.lv++;}
 if(c.type==='break'||c.type==='mastery')return;
 if(c.type==='evo')return;
 if(c.type==='mastery'){
  const ranks=g.weapons[c.id].mastery??={};
  ranks[c.branch]=(ranks[c.branch]??0)+1;
 }
 if(c.type==='passive'){
  if(!Object.hasOwn(DATA.passives,c.id)||getPassive(c.id)>=PASSIVE_MAX_LEVEL)return;
  const before=passiveValue(c.id);g.passives[c.id]=getPassive(c.id)+1;
  // Keep the existing health-on-acquisition behavior, using only the new rank delta.
  if(c.id==='cloak'){const amount=passiveValue(c.id)-before;g.player.hp+=amount;g.player.maxHp+=amount;}
 }
 if(c.type==='rare'){
  g.rareCard=c.id;
  playSound('reward');
  if(c.id==='bookFamiliar'){
   g.shots=g.shots.filter(s=>s.weapon!=='book');
   const {x,y}=wandOrigin(g.player);
   g.bookFamiliar={x,y,target:null,lastHit:null,wait:0};
  }
  showToast(`${c.name} 획득!`);
 }
 if(c.type==='heal')healPlayer(g.player.maxHp*.20*(1+gearValue('healing')));
 if(c.type==='gold')g.gold+=10;
 if(c.type==='blessing'){
  g.blessings[c.id]=(g.blessings[c.id]||0)+1;
  if(c.id==='gather')g.player.hp=Math.min(g.player.maxHp,g.player.hp+.2*g.player.maxHp);
  showToast(`🌼 ${c.name} 획득!`);
 }
 afterCard();}
function renderEvo(id){
 const d=weaponRule(id);
 $('evo-title').textContent=`${d.name} · 최종 진화`;
 $('evo-options').innerHTML=d.evos.map(([name,desc],i)=>`
  <button type="button" class="skill-card featured" data-evo="${i}">
   <span class="card-topping">${i===0?'진화 A':'진화 B'}</span>
   <span class="card-icon">${skillIcon(id,d.icon)}</span>
   <span class="card-title">${d.name}</span>
   <span class="card-desc effect-lines">
    <b class="evo-variant-name">${name}</b>
    <span class="evo-effect-copy effect-lines">${EVOLUTION_COPY[id]?.[i]||'마법의 새로운 힘이 깨어나요.'}</span>
   </span>
   <span class="card-meta">Lv.6 → Lv.7 · 기존 강화 유지</span>
   <span class="card-select-label">✦ 이 진화 선택</span>
  </button>`).join('');
}
function chooseEvo(i){if(screen!=='evolution'||!g.currentEvo)return;let w=g.weapons[g.currentEvo];w.evo=i;w.lv=7;recordEvolution(g.currentEvo,i);g.metrics.cardPicks[weaponRule(g.currentEvo).evos[i][0]]=(g.metrics.cardPicks[weaponRule(g.currentEvo).evos[i][0]]||0)+1;
 playSound('level');
 if(!g.metrics.firstEvolution)g.metrics.firstEvolution=g.t;showToast(`🌟 ${weaponRule(g.currentEvo).evos[i][0]} 진화!`);g.currentEvo=null;afterCard();}
function afterCard(){syncBloomWeapons();checkpointAchievements();NEMO_AWAKENING.sync(g,AWAKENING_RECIPES);setScreen('playing');maybeCards();updateHUD();}
function reroll(){if(screen!=='cards'||g.rerolls<=0||['milestone','awakening'].includes(g.cardReason))return;g.rerolls--;g.cards=rollCards(g.cards.find(card=>card.type==='rare'));renderCards();}
function calcCamera(){return {x:clamp(g.player.x,SCREEN_W/2,DATA.world-SCREEN_W/2),y:clamp(g.player.y,SCREEN_H/2,DATA.world-SCREEN_H/2)};}
function visible(x,y,extra=2){if(!g)return true;return Math.abs(x-g.camera.x)<SCREEN_W/2+extra&&Math.abs(y-g.camera.y)<SCREEN_H/2+extra;}
function targetNearest(x,y,r,exclude=new Set(),filter=null){let best=null,dd=r*r;for(const e of g.enemies){if(e.dead||e.retreat||exclude.has(e.id)||filter&&!filter(e))continue;let dx=e.x-x,dy=e.y-y,d=dx*dx+dy*dy;if(d<dd){dd=d;best=e;}}return best;}
function targetHighestHP(x,y,r){let found=null,max=-Infinity;for(const e of g.enemies){if(e.dead||e.retreat||distance(e.x,e.y,x,y)>r)continue;if(e.hp>max){max=e.hp;found=e;}}return found;}
function spawnPoint(entry=null,r=.5){
 const c=g.camera,hw=SCREEN_W/2,hh=SCREEN_H/2,border=Math.max(.8,r);
 for(let trial=0;trial<24;trial++){
  const formation=trial<7?entry:null;
  const side=formation?.side??Math.floor(rand()*4);
  const across=formation?formation.offset+range(-.09,.09):range(-1,1);
  const margin=formation?formation.margin+range(0,.45):range(1.2,2.7);
  const offset=clamp(across,-1,1)*(side<2?hw-1:hh-1);
  const x=side<2?c.x+offset:c.x+(side===2?-1:1)*(hw+margin);
  const y=side<2?c.y+(side===0?-1:1)*(hh+margin):c.y+offset;
  if(x<border||x>DATA.world-border||y<border||y>DATA.world-border)continue;
  if(distance(x,y,g.player.x,g.player.y)<9||blockedByTerrain(x,y,r))continue;
  return {x,y};
 }
 g.metrics.invalidSpawns++;return null;
}
function waveFormation(index,time,pack){
 const phase=index%8;
 if(phase===2||phase===7)return [];
 const side=Math.floor(rand()*4),center=range(-.5,.5);
 return Array.from({length:pack},(_,i)=>{
  if(time>=24&&phase>=4&&phase<=5){
   return {side:i%2?(side^1):side,offset:center+(i%2?-.16:.16)*Math.floor(i/2),margin:1.4};
  }
  return {side,offset:center+(i-(pack-1)/2)*(phase===3?.045:.15),margin:phase===3?1.4+i*.72:1.4};
 });
}
function spawn(type,pos=null,variant=null){if(!g)return null;const at=pos||spawnPoint();if(!at)return null;
 let cfg=variant||MD[type]||DATA.elites[type]||DATA.boss;if(!cfg)return null;
 const diff=difficulty(),isBoss=type==='boss'||!!cfg.endlessForm,regular=Object.hasOwn(MD,type)&&type!=='petal';
 const hpFactor=isBoss?1.30:regular?diff.hp:1+(diff.hp-1)*.62;
 const learningCurve=g.stage&&CAMPAIGN_MONSTERS[type]&&g.t<110
  ?1-(1-clamp(g.t/110,0,1))*(.53-Math.min(.30,(g.stage.id-1)*.026))
  :1;
 const openingHp=regular?.90+.10*clamp((g.t-180)/180,0,1):1;
 const hp=cfg.hp*hpFactor*learningCurve*openingHp;
 let e={id:++g.n,kind:type,x:at.x,y:at.y,r:cfg.r,hp,maxHp:hp,dmg:cfg.dmg*(regular?diff.contactDamage:diff.damage),speed:cfg.speed*(type==='spark'?Math.min(diff.speed,1.22):type==='thief'?Math.min(diff.speed,1.25):diff.speed),flash:0,dead:false,slowAmount:0,slowUntil:0,vulnerableUntil:0,phase:rand()*TAU,
  patternTimer:type==='spore'?2.8:type==='firefly'?4:type==='moth'?range(2.0,3.5):5,telegraph:null,attackState:null,dashDir:0,dashLeft:0,halt:0,orbitHit:{},isBoss};
 if(isBoss){e.specialClock=cfg.endlessForm?1.5:cfg.barrage?2.4:3.5;e.patternIndex=0;e.action=null;e.summonClock=0;e.bossDef=cfg;}
 if(ENDLESS_ENEMIES[type])e.patternTimer=range(2,4);
 if(CAMPAIGN_MONSTERS[type])e.patternTimer=range(2.2,4.6)+(1-learningCurve)*4;
 if(type==='thief')e.escapeAt=g.worldClock+12;
 if(type==='spark')e.sprintReady=g.worldClock+.56+rand()*.66;
 const swarm=TAILSPELL_SURVIVAL_ENCOUNTERS.swarms[type];
 if(swarm){
  e.swarmArt=swarm.art;e.swarmRole=TAILSPELL_BATTLE_FLOW.roles[type];loadCampaignCreature(swarm.art);
  if(e.swarmRole==='support'&&g.t>=180&&e.id%4===0&&g.enemies.filter(e=>!e.dead&&e.conductor).length<TAILSPELL_BATTLE_FLOW.maxConductors){e.conductor=true;e.hp*=1.3;e.maxHp=e.hp;}
 }
 g.enemies.push(e);g.spawnCount++;return e;}
function combatHitLabel(reason){
 const text=String(reason||'알 수 없는 공격');
 if(!text.endsWith(' 접촉'))return text.slice(0,64);
 const id=text.slice(0,-3),name=MD[id]?.name||DATA.elites[id]?.name||(id==='boss'?g?.boss?.bossDef?.name:null);
 return name?name+' 접촉':text.slice(0,64);
}
function saveCombatReport(outcome){
 if(!g||g.reportSaved)return;
 const report=TAILSPELL_COMBAT_REPORTS.snapshot(g,'5.18.47',outcome);
 if(TAILSPELL_COMBAT_REPORTS.save(localStorage,DATA.saveKey+'_combat_reports_v1',report))g.reportSaved=true;
}
function combatRecovering(){return !!g&&!g.boss&&!g.survivalHorde&&g.t<(g.recoveryUntil||0);}
function startCombatRecovery(seconds=TAILSPELL_BATTLE_FLOW.recoverySeconds){
 if(!g||g.done||g.boss||g.frenzyUntil>g.worldClock)return false;
 const untilBoss=nextBossEncounter()[1]-g.t-2;
 const duration=Math.min(seconds,untilBoss);if(duration<3)return false;
 g.recoveryUntil=Math.max(g.recoveryUntil||0,g.t+duration);g.rushUntil=Math.min(g.rushUntil,g.t);
 g.spawnClock=Math.min(g.spawnClock,.25);g.metrics.recoveries=(g.metrics.recoveries||0)+1;
 return true;
}
function updateCombatRecovery(){
 if(g.boss){g.pendingHordeRecovery=null;g.recoveryUntil=0;return;}
 const pending=g.pendingHordeRecovery;if(!pending)return;
 if(g.t<(pending.nextCheck||0))return;pending.nextCheck=g.t+.25;
 const left=g.enemies.reduce((n,e)=>n+(!e.dead&&!e.retreat&&pending.ids.has(e.id)?1:0),0);
 if(left>Math.ceil(pending.total*.25)&&g.t<pending.deadline)return;
 if(startCombatRecovery())g.pendingHordeRecovery=null;
 else if(g.t>=pending.deadline+8||nextBossEncounter()[1]-g.t<5)g.pendingHordeRecovery=null;
}
function wavePace(){
 if(g.boss)return {interval:1.20,pack:.77,cap:.86};
 if(combatRecovering())return {interval:1.8,pack:.50,cap:.72};
 if(g.rushUntil>g.t)return {interval:.89,pack:1.05,cap:1};
 const phase=(g.t-18)%44;
 if(phase>=29)return {interval:1.58,pack:.55,cap:.79};
 if(phase>=17)return {interval:.86,pack:1.22,cap:1.05};
 return {interval:1,pack:1,cap:1};
}
function bossEscortLimit(){return g.stage?(g.stage.id<=10?7:9)+Math.min(6,g.bossEncounters*2):12+Math.min(8,g.bossEncounters*2);}
function isEscort(e){return !e.dead&&!e.retreat&&!e.isBoss&&!Object.hasOwn(DATA.elites,e.kind)&&e.kind!=='thief';}
function arrangeBossEscort(boss){
 const p=g.player,angle=atan(p.x,p.y,boss.x,boss.y);
 const crowd=g.enemies.filter(isEscort);
 function positionScore(e){
  const diff=atan(p.x,p.y,e.x,e.y)-angle;
  return distance(e.x,e.y,p.x,p.y)+(Math.cos(diff)>.82?11:0);
 }
 crowd.sort((a,b)=>positionScore(a)-positionScore(b));
 const limit=bossEscortLimit(),runners=new Set();
 let kept=0;
 for(const e of crowd){
  const runner=!g.stage&&Object.hasOwn(SURVIVAL_RUNNERS,e.kind);
  if(kept<limit&&(!runner||!runners.has(e.kind))){
   kept++;
   if(runner)runners.add(e.kind);
   continue;
  }
  e.retreat=g.worldClock+6;e.attackState=null;e.halt=0;e.detour=null;
 }
}
function spawnGroup(pace=wavePace()){
 if(!g.stage&&g.survivalHorde)return;
 const p=g.player,activeRadius=DATA.widthWorld*1.5;
 // Distant ordinary mobs cannot occupy the spawn cap for the current area.
 g.enemies=g.enemies.filter(e=>!e.dead&&(e===g.boss||e.isBoss||DATA.elites[e.kind]||distance(e.x,e.y,p.x,p.y)<=activeRadius));
 const m=Math.max(0,(g.stage?Math.min(g.t,g.stage.bossAt):g.t)/60);
 const row=spawnRow();
 const roster=Object.entries(waveWeights(row[5]));
 const cap=g.boss?bossEscortLimit():Math.min(190,Math.round((row[4]+Math.floor(Math.max(0,m-24)*2))*pace.cap));
 const counts={spore:0,firefly:0,spark:0,moth:0,webcap:0,shardling:0,moonbloom:0};
 const runnerLimit=g.boss?2:g.t<SURVIVAL_RUNNERS.firefly.at?2:g.t<SURVIVAL_RUNNER_PEAK?4:7;
 for(const [kind] of roster)if(CAMPAIGN_MONSTERS[kind])counts[kind]=0;
 const specialLimit=g.boss?3:g.t<600?5:7;
 let alive=0;
 for(const e of g.enemies){if(!isEscort(e))continue;alive++;if(e.kind in counts)counts[e.kind]++;}
 const pack=clamp(Math.round((row[3]+(g.stage&&forestFrenzied()?2:0)+(g.rushUntil>g.t?(g.t<480?1:2):0))*difficulty().spawns*pace.pack),1,22);
 const entries=waveFormation(g.waveIndex++,g.t,pack);
 for(let i=0;i<pack;i++){
  if(alive>=cap){g.metrics.skipped+=pack-i;break;}
  const pool=roster.filter(([kind])=>{
   if(!g.stage&&(ENDLESS_ENEMIES[kind]||SURVIVAL_VISITORS[kind])&&Object.entries(counts).reduce((n,[id,count])=>n+((ENDLESS_ENEMIES[id]||SURVIVAL_VISITORS[id])?count:0),0)>=specialLimit)return false;
   if(!g.stage&&SURVIVAL_RUNNERS[kind]){
    return counts.spark+counts.firefly<runnerLimit&&(!g.boss||counts[kind]<1);
   }
   return counts[kind]===undefined||counts[kind]<(
    SURVIVAL_VISITORS[kind]&&!g.stage?(g.boss?1:SURVIVAL_VISITORS[kind].cap):CAMPAIGN_MONSTERS[kind]?(g.boss?1:CAMPAIGN_MONSTERS[kind].cap+Math.min(2,Math.floor((g.stage.id-1)/12)))
    :ENDLESS_ENEMIES[kind]?(g.boss?1:ENDLESS_ENEMIES[kind].cap):kind==='spark'?Math.min(6,2+Math.floor(m/2)):kind==='moth'?Math.min(8,2+Math.floor(m/3)):Math.min(15,6+Math.floor(m/4)));
  });
  if(!pool.length)break;
  let total=pool.reduce((a,p)=>a+p[1],0),r=rand()*total,type=pool[pool.length-1][0];
  for(const [name,weight] of pool){r-=weight;if(r<0){type=name;break;}}
  const newcomer=!g.stage&&!g.boss&&pool.find(([kind])=>(ENDLESS_ENEMIES[kind]||SURVIVAL_VISITORS[kind]||SURVIVAL_RUNNERS[kind])&&!g.endlessIntroduced.has(kind));
  if(newcomer)type=newcomer[0];
 const at=spawnPoint(entries[i],MD[type]?.r??.5);
  if(!at)continue;
  const visitor=!g.stage&&SURVIVAL_VISITORS[type];
  const e=spawn(type,at,visitor?{...MD[type],hp:visitor.hp}:null);
  if(e){
   alive++;if(type in counts)counts[type]++;
  if(!g.stage&&(ENDLESS_ENEMIES[type]||SURVIVAL_RUNNERS[type]||SURVIVAL_VISITORS[type])&&!g.endlessIntroduced.has(type)){
    g.endlessIntroduced.add(type);
    showToast(`${SURVIVAL_RUNNERS[type]?'빠른 몬스터':'새 몬스터'} · ${MD[type].name}`,2.8);
   }
  }
 }
}
function forestEventEntry(radius=.44){
 const p=g.player,start=rand()*TAU;
 for(let i=0;i<24;i++){
  const angle=start+i*TAU/24;
  const x=p.x+Math.cos(angle)*7.5,y=p.y+Math.sin(angle)*6.0;
  if(x<1||y<1||x>DATA.world-1||y>DATA.world-1||!visible(x,y,-.6)||blockedByTree(x,y,radius))continue;
  return {x,y};
 }
 return null;
}
function updateSurvivalRoster(){
 const rules=TAILSPELL_SURVIVAL_ENCOUNTERS,index=rules.bandIndex(g.t);
 g.loadedSurvivalBands??=new Set();
 for(let n=index;n<=Math.min(index+1,rules.bands.length-1);n++){
  if(g.t<rules.bands[n].at-20||g.loadedSurvivalBands.has(n))continue;
  g.loadedSurvivalBands.add(n);
  for(const id of Object.keys(rules.bands[n].weights)){
   const art=rules.swarms[id]?.art;if(art)loadCampaignCreature(art);
  }
 }
 if(index>(g.survivalBandIndex||0)&&!g.boss){
  g.survivalBandIndex=index;showToast(rules.bands[index].name+'가 나타나기 시작해요.',2.8);
 }
}
function survivalHordePoint(side,offset,r){
 const c=g.camera,hw=SCREEN_W/2,hh=SCREEN_H/2;
 // A blocked edge skips that member. Never fall back onto the reserved escape side.
 for(let trial=0;trial<16;trial++){
  const across=clamp(offset+range(-.16,.16),-.88,.88)*(side<2?hw-1:hh-1);
  const margin=1.4+trial*.12;
  const x=side<2?c.x+across:c.x+(side===2?-1:1)*(hw+margin);
  const y=side<2?c.y+(side===0?-1:1)*(hh+margin):c.y+across;
  if(x<r||y<r||x>DATA.world-r||y>DATA.world-r||visible(x,y,.4)||distance(x,y,g.player.x,g.player.y)<9||blockedByTerrain(x,y,r))continue;
  return {x,y};
 }
 return null;
}
function alignRaidWarning(){
 const mark=$('raid-warning');
 if(!mark.children?.length)return;
 const origin=mark.getBoundingClientRect().top;
 const xp=$('xp-progress').getBoundingClientRect().bottom;
 const field=canvas.getBoundingClientRect().top;
 mark.style.setProperty('--raid-top',Math.max(xp-origin+4,field-origin+3)+'px');
 mark.style.setProperty('--raid-x',field>xp?'50%':'35%');
}
function raidWarning(sides,kind){
 const mark=$('raid-warning');
 mark.innerHTML=sides.map(side=>`<img data-side="${side}" src="./assets/lobby-icons-v5618/paw.webp" alt="">`).join('');
 if(!sides.length)return;
 alignRaidWarning();
 const direction=sides.length===2?(sides[0]<2?'위아래':'좌우'):['위','아래','왼쪽','오른쪽'][sides[0]];
 return direction+'에서 '+(kind==='stampede'?'빠른 무리':'무리')+'가 다가와요!';
}
function startSurvivalHorde(kind){
 if(g.stage||g.boss||g.survivalHorde||combatRecovering())return false;
 const c=g.camera,hw=SCREEN_W/2,hh=SCREEN_H/2;
 const available=[c.y-hh,DATA.world-c.y-hh,c.x-hw,DATA.world-c.x-hw].flatMap((space,side)=>space>3?[side]:[]);
 if(!available.length)return false;
 const side=choose(available),opposite=side^1;
 const sides=kind==='flank'&&available.includes(opposite)?[side,opposite]:[side];
 const plan=TAILSPELL_SURVIVAL_ENCOUNTERS.horde(g.t,kind);
 g.pendingHordeRecovery=null;g.recoveryUntil=0;
 g.survivalHorde={...plan,sides,wave:0,nextAt:g.t+plan.warning,ids:new Set()};
 const warning=raidWarning(sides,kind);
 g.survivalHorde.name=warning;
 showToast(warning,2.8);return true;
}
function updateSurvivalHorde(){
 const event=g.survivalHorde;if(!event)return;
 if(g.boss||g.t<g.bossRestUntil){raidWarning([]);if($('toast').textContent===event.name){toastTimer=0;$('toast').classList.add('hidden');}g.survivalHorde=null;g.nextForestEvent=Math.max(g.nextForestEvent,g.t+20);return;}
 if(g.t<event.nextAt)return;
 const alive=g.enemies.filter(isEscort).length;
 const cap=Math.min(190,spawnRow()[4]+event.perWave*2);
 let added=0;
 for(let i=0;i<event.perWave&&alive+added<cap;i++){
  const total=event.roster.reduce((n,[,weight])=>n+weight,0);let roll=rand()*total;
  const kind=(event.roster.find(([,weight])=>(roll-=weight)<0)||event.roster.at(-1))[0];
  const side=event.sides[event.wave%event.sides.length];
  const at=survivalHordePoint(side,(i-(event.perWave-1)/2)*.21,MD[kind].r);if(!at)continue;
  const enemy=spawn(kind,at);if(enemy){enemy.speed*=event.speed;enemy.survivalHorde=true;event.ids.add(enemy.id);added++;}
 }
 event.wave++;event.nextAt=g.t+event.spacing;
 if(event.wave>=event.waves){raidWarning([]);g.pendingHordeRecovery={ids:event.ids,total:event.ids.size,deadline:g.t+18};g.survivalHorde=null;g.nextForestEvent=g.t+range(58,81);}
}
function updateForestEncounter(){
 updateSurvivalRoster();updateSurvivalHorde();
 if(g.survivalHorde)return;
 if(combatRecovering()){g.nextForestEvent=Math.max(g.nextForestEvent,g.recoveryUntil+5);return;}
 if(g.t<g.nextForestEvent)return;
 if(g.boss||g.t<g.bossRestUntil||g.rushUntil>g.t||nextBossEncounter()[1]-g.t<15){g.nextForestEvent=g.t+7;return;}
 if(!g.forestEventBag.length){
  const bag=['horde','flank','thief','frenzy',...(g.t>=480?['stampede']:[])];
  for(let i=bag.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
  if(bag[0]===g.lastForestEvent)[bag[0],bag[1]]=[bag[1],bag[0]];
  g.forestEventBag=bag;
 }
 const eventIndex=g.forestEventBag.findIndex(kind=>kind!==g.lastForestEvent&&(kind!=='frenzy'||(g.t>=100&&nextBossEncounter()[1]-g.t>15)));
 if(eventIndex<0){g.nextForestEvent=g.t+7;return;}
 const [event]=g.forestEventBag.splice(eventIndex,1);
 g.lastForestEvent=event;g.nextForestEvent=g.t+range(58,81);
 if(event==='frenzy'){
  g.frenzyStarts=g.worldClock+1.2;g.frenzyUntil=g.frenzyStarts+12;
  showToast('숲의 광포화 · 12초',2.2);return;
 }
 if(event==='thief'){
  const entry=forestEventEntry();
  if(!entry){g.forestEventBag.unshift(event);g.nextForestEvent=g.t+3;return;}
  spawn('thief',entry);showToast('도토리 도둑이 나타났어요!',2.3);return;
 }
 if(!startSurvivalHorde(event))g.nextForestEvent=g.t+7;
}
function enemyBullet(x,y,angle,speed,damage,life=4,label='적 탄환',pattern='normal',sourceId=null){
 const bossDef=sourceId!==null&&sourceId===g.boss?.id?g.boss.bossDef:null;
 if(bossDef){
  const aim=g.boss.action?.aim??atan(g.boss.x,g.boss.y,g.player.x,g.player.y);
  if(Math.cos(angle-aim)<=.12)return;
 }
 const campaignBoss=g.stage&&bossDef;
 const tempo=bossDef?.projectileTempo??1;
 const velocity=speed*tempo*(bossDef?bossPressure():1);
 g.enemyShots.push({x,y,vx:Math.cos(angle)*velocity,vy:Math.sin(angle)*velocity,
  dmg:damage*(bossDef?.projectileDamage??1)*difficulty().damage,life:life/tempo,
  r:campaignBoss?.225:bossDef?.endless?.21:.18,label,pattern,sourceId,dead:false});
}
function encounterTime(run){
 if(!run)return 0;
 // Keep campaign wave pressure steady once the final duel is scheduled.
 return run.stage?Math.min(run.t,run.stage.bossAt)*1.24:run.t;
}
// Survival only. Rejoin the original spore wave at 150 s, before the first boss.
// [from, until, interval, base pack, live cap, relative roster weights]
const SURVIVAL_SPAWNS=[
 [0,30,1.60,2,20,{green:100}],
 [30,60,1.44,2,36,{green:85,blue:15}],
 [60,90,1.40,3,50,{green:62,blue:22,bramble:10,moth:6}],
 [90,120,1.35,3,60,{green:44,blue:23,bramble:11,moth:8,fat:9}],
 [120,150,1.30,4,66,{green:44,blue:23,bramble:11,moth:8,fat:9}],
 ...DATA.spawns.filter(row=>row[0]>=150)
];
function spawnRow(){
 const time=encounterTime(g);
 const rows=g.stage?DATA.spawns:SURVIVAL_SPAWNS;
 return rows.find(entry=>time>=entry[0]&&time<entry[1])||rows.at(-1);
}
function waveWeights(survivalWeights){
 const stage=g.stage;
 if(!stage){
 const weights=TAILSPELL_SURVIVAL_ENCOUNTERS.weights(g.t,survivalWeights);
  for(const [kind,runner] of Object.entries(SURVIVAL_RUNNERS)){
   if(g.t<runner.at){delete weights[kind];continue;}
   const ramp=clamp((g.t-runner.at)/(SURVIVAL_RUNNER_PEAK-runner.at),0,1);
   weights[kind]=runner.weight+(runner.lateWeight-runner.weight)*ramp;
  }
  for(const [kind,rule] of Object.entries(SURVIVAL_VISITORS)){
   if(g.t>=rule.at)weights[kind]=rule.weight*clamp((g.t-rule.at+30)/120,.25,1);
  }
  if(g.t<ENDLESS_ENEMIES.webcap.at)return weights;
  // Shift part of the late roster toward the new monsters while keeping early mobs in rotation.
  if(weights.green)weights.green*=.65;
  if(weights.blue)weights.blue*=.75;
  for(const [kind,enemy] of Object.entries(ENDLESS_ENEMIES)){
   if(g.t>=enemy.at)weights[kind]=enemy.weight;
  }
  return weights;
 }
 return g.t<80?(stage.openingEnemies??stage.enemies):stage.enemies;
}
function stageBossDefinition(stage,wave=2){
 const templates={crown:DATA.boss,thorn:LATE_BOSSES[0],moon:LATE_BOSSES[1],owl:LATE_BOSSES[2],boar:{art:'root-boar'}};
 const definition=NEMO_CAMPAIGN_BOSSES.definition(stage,wave,templates);
 return {...definition,name:wave<2?stage.scoutTitles[wave]:stage.title};
}
function stageBossTime(stage,index){
 return stage.bossTimes[Math.min(index,2)];
}
function nextBossEncounter(){
 const count=g.bossEncounters;
 if(g.stage)return ['boss',stageBossTime(g.stage,count),stageBossDefinition(g.stage,Math.min(count,2))];
 const {flower,horn}=DATA.elites;
 const def=NEMO_SURVIVAL_BOSSES.definition(count,{flower,horn,crown:DATA.boss,thorn:LATE_BOSSES[0],moon:LATE_BOSSES[1],owl:LATE_BOSSES[2]});
 if(count===0)return ['flower',flower.at,def];
 if(count===1)return ['horn',horn.at,def];
 return ['boss',count===2?480:660+(count-3)*180,def];
}
function updateBossEncounter(dt){
 if(g.boss){
  g.bossTime+=dt;
  const elapsed=g.t-(g.boss.spawnedAt??g.t);
  if(!g.boss.enraged&&elapsed>=(g.stage?.bossEnrageSeconds??75)){
   const boss=g.boss;boss.enraged=true;boss.speed*=1.18;boss.dmg*=1.20;
   boss.specialClock=Math.min(boss.specialClock,.9);burst(boss.x,boss.y,'#e08772',20);
   showToast('제한시간 초과 · 보스의 이동과 탄막이 강해져요!',3.3);
  }
  const boss=g.boss,t=g.worldClock;
  if(!g.stage&&boss.hp<boss.maxHp&&t-(boss.hitLast??t)>=7){
   boss.hp=Math.min(boss.maxHp,boss.hp+boss.maxHp*.0025*dt);
   if(t>=(boss.healFxAt||0)){
    boss.healFxAt=t+1.05;
    g.effects.push({kind:'bossRecover',x:boss.x,y:boss.y-.75,life:.53,max:.53});
   }
  }
  return;
 }
 const count=g.bossEncounters,[kind,at,def]=nextBossEncounter();
 if(g.t<at||g.t<g.bossRestUntil)return;
 const entry=(g.stage?forestEventEntry(def.r):null)||spawnPoint(null,def.r);
 if(!entry)return;
 const boss=spawn(kind,entry,def);
 if(!boss)return;
 g.boss=boss;boss.spawnedAt=g.t;
 if(g.stage){
  g.enemyShots=[];
  g.bossTime=0;
  const player=g.player,healFraction=[.12,.15,.18][count];
  player.hp=Math.min(player.maxHp,player.hp+player.maxHp*healFraction);
  player.healUntil=g.worldClock+.4;
  player.invuln=Math.max(player.invuln,1);
 }
 g.bossEncounters++;
 arrangeBossEscort(boss);
 playSound('boss');
 showToast(`보스 · ${def.name} 등장!`,3.2);
}
function bossPressure(time=g.t){
 return 1.08+.70*(1-Math.exp(-Math.max(0,time)/900));
}
function bossPhase(b){
 const health=b.hp/b.maxHp>.6?0:b.hp/b.maxHp>.25?1:2;
 const elapsed=Math.max(0,g.t-(b.spawnedAt??g.t));
 return Math.max(health,!g.stage&&b.bossDef.endless?Math.min(2,Math.floor(elapsed/60)):0);
}
// Boss moves physically for every attack: no instant position assignment or teleport.
// Phases combine several distinct, telegraphed patterns, never concurrently.
const BOSS_PATTERN_CYCLE=[
 ['dash','ring','fan'],
 ['dash','fan','spiral','ring'],
 ['dash','spiral','fan','ring']
];
const THORN_BARRAGES=[
 {name:'엇갈린 가시벽',windup:.78,volleys:3,interval:.56,color:'thorn-wall'},
 {name:'쌍갈래 협공',windup:.70,volleys:3,interval:.50,color:'thorn-pincer'},
 {name:'회전 가시 왕관',windup:.66,volleys:5,interval:.38,color:'thorn-crown'}
];
const BOSS_GAP=[2.32,1.94,1.52];
function bossDone(b){
 b.action=null;
 const phase=bossPhase(b),barrage=b.bossDef.barrage;
 const gap=Math.max(1.12,BOSS_GAP[phase]-.12*(b.bossDef.tier||0));
 b.specialClock=(b.bossDef.endless?Math.max(.72,gap*.58):barrage?Math.max(1.2,gap*(.98-.11*barrage)):gap)/bossPressure();
}
function bossVolleyGap(b,normal){
 if(b.bossDef.endless)return Math.max(.18,normal*.82/bossPressure()/(b.enraged?1.15:1));
 return Math.max(.18,normal*Math.max(.84,1-.09*(b.bossDef.barrage??0))/bossPressure()/(b.enraged?1.15:1));
}
function campaignDashTravel(b,aim,reach){
 const step=.18,dx=Math.cos(aim),dy=Math.sin(aim);
 for(let length=step;length<reach+step;length+=step){
  const distance=Math.min(length,reach),x=b.x+dx*distance,y=b.y+dy*distance;
  if(x<b.r||y<b.r||x>DATA.world-b.r||y>DATA.world-b.r||blockedByTerrain(x,y,b.r))
   return Math.max(0,length-step);
 }
 return reach;
}
function bossCast(b,kind){
 const ph=bossPhase(b),p=g.player,late=b.bossDef.barrage>=1.55,endless=b.bossDef.endless;
 const special=g.stage?NEMO_CAMPAIGN_BOSSES.start(kind,b,p,ph,NEMO_HURT_Y,bossPressure()):NEMO_SURVIVAL_BOSSES.start(kind,b,p,ph,bossPressure());
 if(special){
  if(special.type==='dash-warn')special.travel=campaignDashTravel(b,special.aim,special.reach);
  b.action=special;return;
 }
 if(kind==='thorn-barrage'){
  const rule=THORN_BARRAGES[ph];
  b.action={type:'thorn-warn',timer:rule.windup,phase:ph,index:0,aim:atan(b.x,b.y,p.x,p.y)};
 }else if(kind===b.bossDef.signature){
  b.action={type:'signature-warn',timer:endless?.52:.78,shotsLeft:(ph===2?4:3)+(late?1:0),index:0,aim:atan(b.x,b.y,p.x,p.y)};
 }else if(kind==='dash'){
  const aim=atan(b.x,b.y,p.x,p.y),reach=clamp(distance(b.x,b.y,p.x,p.y)+1.3,5.5,11.5);
  const travel=campaignDashTravel(b,aim,reach);
  // Give the player time to leave a lane shortened by a wall or obstacle.
  const timer=endless?(ph===2?.52:.64):travel<reach-.20?1.10:ph===2?.79:1.01;
  b.action={type:'dash-warn',timer,aim,travel,remaining:b.bossDef.chargeWake?(ph===2&&late?3:2):ph===2?2:1};
 }else if(kind==='ring'){
  b.action={type:'ring-warn',timer:.75,shotsLeft:(endless||ph!==0?2:1)+(late?1:0),rotation:rand()*TAU,aim:atan(b.x,b.y,p.x,p.y),gap:atan(b.x,b.y,p.x,p.y)};
 }else if(kind==='fan'){
  b.action={type:'fan-warn',timer:.75,shotsLeft:ph+1+(endless||late?1:0),aim:atan(b.x,b.y,p.x,p.y)};
 }else{
  b.action={type:'spiral-warn',timer:.78,shotsLeft:(ph===2?6:4)+(late?1:0),aim:atan(b.x,b.y,p.x,p.y),rotation:rand()*TAU};
 }
}
function bossRing(b,phase,rot,gap){
 const barrage=b.bossDef.barrage??0;
 const count=[12,16,18][phase]+Math.round(barrage*5)+(b.bossDef.endless?4:0)+2*Math.floor((bossPressure()-1)*3);
 const safe=barrage?Math.max(3,Math.ceil(count*.17)):phase===2?2:3;
 const offset=barrage?Math.round((gap-rot)*count/TAU-(safe-1)/2):Math.floor(rand()*count);
 for(let i=0;i<count;i++){
  const around=((i-offset)%count+count)%count;
  if(around<safe)continue;
  enemyBullet(b.x,b.y,rot+TAU*i/count,[2.8,3.05,3.3][phase]+barrage*.22,10,5,b.bossDef.name+' 고리탄','ring',b.id);
 }
 burst(b.x,b.y,'#ffb2da',9);
}
function bossFan(b,phase,aim){
 const barrage=b.bossDef.barrage??0;
 if(!barrage)aim=atan(b.x,b.y,g.player.x,g.player.y);
 const n=[5,7,9][phase]+2*Math.round(barrage)+(b.bossDef.endless?2:0)+2*Math.floor((bossPressure()-1)*3);
 const spread=[.92,1.10,1.24][phase]+barrage*.13;
 for(let i=0;i<n;i++)enemyBullet(b.x,b.y,aim+(i-(n-1)/2)*spread/(n-1),[3.3,3.6,3.9][phase]+barrage*.24,10,4.7,b.bossDef.name+' 부채꼴탄','fan',b.id);
 burst(b.x,b.y,'#ff9fbc',6);
}
function bossSpiral(b,phase,rotation){
 const barrage=b.bossDef.barrage??0,n=(phase===2?8:7)+Math.round(barrage*2);
 for(let i=0;i<n;i++)enemyBullet(b.x,b.y,rotation+i*TAU/n,[2.8,3.1,3.25][phase]+barrage*.18,10,5,b.bossDef.name+' 회전탄','spiral',b.id);
 burst(b.x,b.y,'#edb3ff',5);
}
function bossSignature(b,a,phase){
 const def=b.bossDef,tier=def.tier,damage=11+tier*1.5,label=def.name+' 탄막';
 if(def.signature==='hedge'){
  const wide=def.barrage>=1.55&&def.art==='thorn-guardian',width=wide?4:3;
  const gap=(a.index*2+1)%(width*2-1)-(width-1);
  for(let lane=-width;lane<=width;lane++){
   if(lane===gap||lane===gap+1)continue;
   const x=b.x-Math.sin(a.aim)*lane*.73,y=b.y+Math.cos(a.aim)*lane*.73;
   enemyBullet(x,y,a.aim,3.2+phase*.21,damage,5,label,'moth',b.id);
  }
 }else if(def.signature==='cross'){
  const angle=a.aim+a.index*.34;
  for(let arm=0;arm<4;arm++)for(const offset of [-.10,.10]){
   enemyBullet(b.x,b.y,angle+arm*TAU/4+offset,3.5+phase*.24,damage,5,label,'spiral',b.id);
  }
 }else{
  const axis=a.aim+(def.barrage?(a.index%2?.47:-.47):a.index%2?Math.PI:.20),count=phase===2?11:9;
  for(let i=0;i<count;i++){
   if(i===2||i===3)continue;
   enemyBullet(b.x,b.y,axis+(i/(count-1)-.5)*1.98,4.1+phase*.23,damage,4.5,label,'fan',b.id);
  }
 }
 burst(b.x,b.y,tier===1?'#efd58b':tier===2?'#e0ccf4':'#bcdaf0',8);
}
function thornVolley(b,a){
 const rule=THORN_BARRAGES[a.phase],normal=a.aim+Math.PI/2;
 const shot=(offset,angle,speed,damage)=>{
  const x=b.x+Math.cos(normal)*offset,y=b.y+Math.sin(normal)*offset;
  enemyBullet(x,y,angle,speed,damage,4.4,rule.name,rule.color,b.id);
 };
 if(a.phase===0){
  // The open corridor moves from one side to the other on successive walls.
  const gap=[-2,0,2][a.index];
  for(let lane=-4;lane<=4;lane++){
   if(Math.abs(lane-gap)<=1)continue;
   shot(lane*.86,a.aim,2.95+a.index*.15,8);
  }
 }else if(a.phase===1){
  // Two banks fire inward. The crossing moves farther from the boss each volley.
  const converge=[.52,.43,.35][a.index];
  for(const side of [-1,1]){
   for(const spread of [-.18,0,.18]){
    shot(side*1.53,a.aim-side*converge+spread,3.3,8);
   }
  }
 }else{
  // Opposite open corridors rotate in small steps, leaving room to follow a gap.
  const turn=a.aim+a.index*Math.PI/15;
  for(let lane=2;lane<=13;lane++){
   if(lane>=6&&lane<=9)continue;
   shot(0,turn+lane*TAU/16,2.85+a.index*.13,9);
  }
 }
 burst(b.x,b.y,'#dab2e2',7);
}
function pathHitsNemo(oldX,oldY,x,y,radius){
 const p=g.player,py=p.y+NEMO_HURT_Y,dx=x-oldX,dy=y-oldY,segment=dx*dx+dy*dy;
 const t=segment>1e-9?clamp(((p.x-oldX)*dx+(py-oldY)*dy)/segment,0,1):0;
 return distance(oldX+dx*t,oldY+dy*t,p.x,py)<radius+NEMO_HURT_RADIUS;
}
function bossDashCollision(b,oldX,oldY){
 if(!pathHitsNemo(oldX,oldY,b.x,b.y,b.r-.08))return;
 const damage=g.stage?Math.min(g.player.maxHp*.40,b.bossDef.dmg*1.08*difficulty().damage):Math.min(g.player.maxHp*.46,b.dmg*1.35);
 damagePlayer(damage,b.bossDef.name+' 돌진');
}
function bossUpdate(b,dt){
 const ph=bossPhase(b),p=g.player;
 if(b.bossDef.endless&&!visible(b.x,b.y,0)&&b.action?.type!=='dash-run'){
  // Close distance physically, through the same obstacle routes as normal pursuit.
  // Attacks are cancelled outside the viewport, so no unseen volley enters play.
  b.action=null;b.specialClock=Math.max(.35,b.specialClock);
  const playerSpeed=p.speed*(1+scaledPassive('shoes')+.10*(g.blessings?.breeze||0));
  chase(b,dt,Math.max(1,playerSpeed*1.18/b.speed));
  return;
 }
 if(b.action){
  const a=b.action;
  if(a.type==='campaign-warn'||a.type==='campaign-fire'){
   NEMO_CAMPAIGN_BOSSES.advance(a,dt,(...args)=>enemyBullet(...args,b.id),()=>bossDone(b));
   return;
  }
  if(a.type==='survival-warn'||a.type==='survival-fire'){
   NEMO_SURVIVAL_BOSSES.advance(a,dt,(...args)=>enemyBullet(...args,b.id),()=>bossDone(b));
   return;
  }
  a.timer-=dt;
  if(a.type==='dash-warn'){
   if(a.timer<=0){a.type='dash-run';a.timer=0;a.left=a.travel;a.speed=([8.6,10,11.4][ph]+.38*(b.bossDef.tier||0))*(b.bossDef.endless?1.20:1);burst(b.x,b.y,'#f9a1d5',8);}
  }else if(a.type==='dash-run'){
   const oldX=b.x,oldY=b.y,moved=Math.min(a.left,a.speed*dt);
   b.x=clamp(b.x+Math.cos(a.aim)*moved,b.r,DATA.world-b.r);
   b.y=clamp(b.y+Math.sin(a.aim)*moved,b.r,DATA.world-b.r);
   a.left-=distance(oldX,oldY,b.x,b.y);
   bossDashCollision(b,oldX,oldY);
   if(a.left<.09||distance(oldX,oldY,b.x,b.y)<moved*.8){
    if(b.bossDef.chargeWake){
     for(const side of [-1,1])for(let i=-1;i<=1;i++)
      enemyBullet(b.x,b.y,a.aim+side*Math.PI/2+i*.22,3.1+ph*.23,8,3.6,b.bossDef.name+' 돌진 여파','moth',b.id);
    }
    a.remaining--;
    if(a.remaining>0){
     a.type='dash-warn';
     a.aim=atan(b.x,b.y,p.x,p.y);
     const reach=clamp(distance(b.x,b.y,p.x,p.y)+.8,4.8,9);
     a.travel=campaignDashTravel(b,a.aim,reach);
     a.timer=b.bossDef.endless?.43:a.travel<reach-.20?1.10:.77;
    }else if(a.followup&&visible(b.x,b.y,0)){
     const next=NEMO_SURVIVAL_BOSSES.start(a.followup,b,p,ph,bossPressure());
     b.action=next;
    }else{
     if(g.stage&&b.bossDef.final&&b.bossDef.form==='crown'&&ph>0){
      bossRing(b,ph,a.aim,atan(b.x,b.y,p.x,p.y));
     }
     a.type='recover';a.timer=.44;
    }
   }
  }else if(a.type==='thorn-warn'||a.type==='thorn-fire'){
   if(a.timer<=0){
    thornVolley(b,a);
    const rule=THORN_BARRAGES[a.phase];
    a.index++;
    if(a.index>=rule.volleys)bossDone(b);
    else{a.type='thorn-fire';a.timer=rule.interval;}
   }
  }else if(a.type==='signature-warn'||a.type==='signature-fire'){
   if(a.timer<=0){bossSignature(b,a,ph);a.index++;a.shotsLeft--;
    if(a.shotsLeft>0){a.type='signature-fire';a.timer=bossVolleyGap(b,.56-(b.bossDef.tier||0)*.045);}else bossDone(b);}
  }else if(a.type==='recover'){
   if(a.timer<=0)bossDone(b);
  }else if(a.type==='ring-warn'||a.type==='ring-fire'){
   if(a.timer<=0){bossRing(b,ph,a.rotation,a.gap);a.shotsLeft--;a.rotation+=Math.PI/(ph===2?9:12);
    if(a.shotsLeft>0){a.type='ring-fire';a.timer=bossVolleyGap(b,.62);}else bossDone(b);}
  }else if(a.type==='fan-warn'||a.type==='fan-fire'){
   if(a.timer<=0){bossFan(b,ph,a.aim);a.shotsLeft--;
    if(a.shotsLeft>0){
     if(b.bossDef.barrage){
      const turn=atan(b.x,b.y,p.x,p.y)-a.aim;
      a.aim+=clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-.42,.42);
     }
     a.type='fan-fire';a.timer=bossVolleyGap(b,.55);
    }else bossDone(b);}
  }else if(a.type==='spiral-warn'||a.type==='spiral-fire'){
   if(a.timer<=0){bossSpiral(b,ph,a.rotation);a.shotsLeft--;a.rotation+=.32;
    if(a.shotsLeft>0){a.type='spiral-fire';a.timer=bossVolleyGap(b,.33);}else bossDone(b);}
  }
 }else{
  b.specialClock-=dt*(b.enraged?1.25:1);
  if(b.specialClock<=0&&((!g.stage&&!b.bossDef.endless)||visible(b.x,b.y,0))){
   const thorn=b.bossDef.endless&&b.bossDef.art==='thorn-guardian';
   const cycle=b.bossDef.cycles?.[ph]??(thorn?['thorn-barrage','dash']
    :b.bossDef.signature?[b.bossDef.signature,...BOSS_PATTERN_CYCLE[ph]]:BOSS_PATTERN_CYCLE[ph]);
   if(b.bossDef.cycles&&b.patternPhase!==ph){b.patternPhase=ph;b.patternIndex=0;}
   if(b.patternBagPhase!==ph||!b.patternBag?.length){
    b.patternBag=[...cycle];
    b.patternBagPhase=ph;
   }
   const candidates=b.patternBag.filter(kind=>kind!==b.previousPattern);
   const next=choose(candidates.length?candidates:b.patternBag);
   b.patternBag.splice(b.patternBag.indexOf(next),1);
   b.previousPattern=next;
   bossCast(b,next);
  }
 }
 // Chase between patterns; avoid moving the caster during special attacks.
 if(!b.action){
  chase(b,dt);
 }
}
function terrainBetween(landmark,x,y,tx,ty,r){
 const rx=landmark.rx+r*.65,ry=landmark.ry+r*.65;
 const ox=(x-landmark.x)/rx,oy=(y-landmark.y)/ry;
 const dx=(tx-x)/rx,dy=(ty-y)/ry;
 const t=clamp(-(ox*dx+oy*dy)/(dx*dx+dy*dy||1),0,1);
 return (ox+t*dx)**2+(oy+t*dy)**2<1;
}
function chase(e,dt,scale=1){
 const p=g.player,dx=p.x-e.x,dy=p.y-e.y,L=len(dx,dy)||1;
 const step=e.speed*statusReady(e)*dt*scale;
 if(scale>0&&g.map.arenaTerrain&&NEMO_PURSUIT.advance(g.map,e,p,step,g.worldClock,DATA.world))return;
 const x=clamp(e.x+dx/L*step,e.r,DATA.world-e.r),y=clamp(e.y+dy/L*step,e.r,DATA.world-e.r);
 if(e.detour&&(scale<0||!terrainBetween(e.detour,e.x,e.y,p.x,p.y,e.r)))e.detour=null;
 const obstacle=e.detour||terrainAt(x,y,e.r);
 if(!obstacle){e.x=x;e.y=y;return;}
 const ox=e.x-obstacle.x,oy=e.y-obstacle.y;
 const rx=obstacle.rx+e.r*.65,ry=obstacle.ry+e.r*.65;
 const ax=-oy/(ry**2),ay=ox/(rx**2),length=len(ax,ay)||1;
 if(e.detour!==obstacle){
  e.detour=obstacle;
  const score=(dx*ax+dy*ay)*Math.sign(scale);
  e.detourSide=Math.abs(score)<.01?(e.id%2?1:-1):Math.sign(score);
 }
 const travel=Math.abs(step)*e.detourSide;
 const tx=clamp(e.x+ax/length*travel,e.r,DATA.world-e.r),ty=clamp(e.y+ay/length*travel,e.r,DATA.world-e.r);
 if(!blockedByTerrain(tx,ty,e.r)){e.x=tx;e.y=ty;}
 else if(g.map.layeredWorld){
  // A connected wall can have several footprints. Step slightly outward from
  // a blocked tangent instead of freezing at the join of two wall sections.
  const heading=Math.atan2(ay*travel,ax*travel),stride=Math.abs(travel);
  for(const turn of [.35,-.35,.7,-.7,1.1,-1.1,1.5,-1.5]){
   const nx=clamp(e.x+Math.cos(heading+turn)*stride,e.r,DATA.world-e.r),ny=clamp(e.y+Math.sin(heading+turn)*stride,e.r,DATA.world-e.r);
   if(!blockedByTerrain(nx,ny,e.r)){e.x=nx;e.y=ny;break;}
  }
 }
}
function moveForestSpecial(e,angle,dt,pace=1){
 const step=e.speed*statusReady(e)*dt*pace;
 for(const offset of [0,.72,-.72,1.50,-1.50,2.35,-2.35]){
  const x=clamp(e.x+Math.cos(angle+offset)*step,e.r,DATA.world-e.r);
  const y=clamp(e.y+Math.sin(angle+offset)*step,e.r,DATA.world-e.r);
  if(distance(e.x,e.y,x,y)<step*.45||blockedByTerrain(x,y,e.r))continue;
  e.x=x;e.y=y;return;
 }
}
function updateMonsters(dt){
 updateSwarmSupport();
 for(const e of g.enemies){
  if(e.dead)continue;
  applyEnemyPush(e,dt);
  const oldX=e.x,oldY=e.y;
  updateMonster(e,dt);
  const dx=e.x-oldX,dy=e.y-oldY,travel=Math.hypot(dx,dy);
  const art=e.bossDef?.art??e.swarmArt??e.kind,stride=ENEMY_STRIDE_LENGTH[art]??.94;
  e.stride=((e.stride??e.phase/TAU)+travel/stride)%1;
  e.gait=(e.gait||0)+(clamp(travel/dt/.75,0,1)-(e.gait||0))*(-Math.expm1(-19*dt));
  updateEnemyFacing(e,dx,dy,travel/dt);
  if(e.isBoss&&art==='moonwing-queen')NEMO_MOTH_FLIGHT.advance(e,dt,dx,dy);
  if(screen!=='playing')return;
 }
}
function isEnemyCharge(type){
 return type==='dash-run'||type==='dashing'||type==='campaign-dash'||type==='campaign-leap';
}
function updateEnemyFacing(e,dx,dy,speed){
 const action=e.action??e.attackState;
 const charging=isEnemyCharge(action?.type);
 const aimed=Number.isFinite(action?.aim);
 if(aimed&&(!charging||speed<.18)){
  e.moveDirection=faceFromAngle(action.aim);
 }else if(speed>=.18){
  const heading=Math.atan2(dy,dx);
  const prev=DIRECTIONS.indexOf(e.moveDirection)*OCTANT;
  const diff=Math.atan2(Math.sin(heading-prev),Math.cos(heading-prev));
  // Keep the current sector across small deviations from crowd steering.
  if(!e.moveDirection||Math.abs(diff)>OCTANT*.60)e.moveDirection=faceFromAngle(heading);
 }
}
function updateSwarmSupport(){
 if(g.t<(g.supportRefreshAt||0))return;
 g.supportRefreshAt=g.t+.35;
 const leaders=g.enemies.filter(e=>!e.dead&&!e.retreat&&e.conductor).slice(0,TAILSPELL_BATTLE_FLOW.maxConductors);
 for(const e of g.enemies){
  if(e.dead||e.retreat||e.isBoss||!e.swarmRole||e.conductor)continue;
  e.supportSource=leaders.find(leader=>distance(e.x,e.y,leader.x,leader.y)<=TAILSPELL_BATTLE_FLOW.supportRange)||null;
  e.supportUntil=g.t+.45;
 }
}
function updateSwarmMonster(e,dt){
 const p=g.player,d=distance(e.x,e.y,p.x,p.y),toward=atan(e.x,e.y,p.x,p.y),role=e.swarmRole;
 if(e.halt>0){e.halt-=dt;return;}
 if(role==='interceptor'&&d>3.2&&d<9){
  const vx=p.velocityX||0,vy=p.velocityY||0,lead=Math.min(.55,2/Math.max(1,len(vx,vy)));
  const aim=atan(e.x,e.y,p.x+vx*lead,p.y+vy*lead);
  moveForestSpecial(e,aim,dt);
 }else if(role==='flanker'&&d>3&&d<10){
  moveForestSpecial(e,toward+(e.id%2?1:-1)*.57,dt);
 }else if(e.conductor&&d<3.1){
  moveForestSpecial(e,toward+Math.PI/2*(e.id%2?1:-1),dt,.75);
 }else if(role==='blocker'&&d>2.2&&d<6){
  moveForestSpecial(e,toward+Math.sin(e.phase)*.24,dt,.84);
 }else chase(e,dt);
 if(pathHitsNemo(e.x,e.y,e.x,e.y,e.r-.1))damagePlayer(e.dmg,`${e.kind} 접촉`);
}
function updateMonster(e,dt){
 e.flash=Math.max(0,e.flash-dt);
 if(!e.isBoss&&e.kind!=='boss'&&(e.frozenUntil||0)>g.worldClock)return;
 if(e.retreat){
  if(g.worldClock>=e.retreat||!visible(e.x,e.y,1.4)){e.dead=true;return;}
  const away=atan(g.player.x,g.player.y,e.x,e.y);
  moveForestSpecial(e,away,dt,Math.max(1,2.45/e.speed));return;
 }
 if(e.kind==='thief'){
  if(g.worldClock>=e.escapeAt){e.dead=true;return;}
  const p=g.player,away=atan(p.x,p.y,e.x,e.y),weave=Math.sin(g.worldClock*2.4+e.phase)*.64;
  moveForestSpecial(e,away+weave,dt);return;
 }
 if(e.isBoss){bossUpdate(e,dt);return;}
 if(CAMPAIGN_MONSTERS[e.kind]){updateCampaignMonster(e,dt);return;}
 if(e.swarmRole){updateSwarmMonster(e,dt);return;}
 if(e.halt>0){e.halt-=dt;}
 else if(e.attackState){let a=e.attackState;a.t-=dt;
  if(a.type==='endless-warn'&&a.t<=0){
   castEndlessAttack(e,a);
   e.attackState=null;
  }
  if(a.type==='moth-warn'&&a.t<=0){
   for(const offset of [-.36,0,.36])enemyBullet(e.x,e.y,a.aim+offset,3.15,6,4,'달가루 나방 탄환','moth');
   e.attackState=null;
  }
  if(a.type==='spore'&&a.t<=0){enemyBullet(e.x,e.y,a.aim,2.5,8,4,'포자 버섯 탄환');e.attackState=null;}
  else if(a.type==='flower'&&a.t<=0){
   const count=a.echo?5:7;
   for(let i=0;i<count;i++)enemyBullet(e.x,e.y,a.aim+i*TAU/count,2.48,a.echo?8:11,4.8,'꽃모자 버섯 탄막',a.echo?'moth':'ring',e.id);
   e.attackState=a.echo?null:{type:'flower',t:.46,aim:a.aim+.44,echo:true};
  }
  else if(a.type==='dash-warn'&&a.t<=0){
   e.attackState={type:'dashing',t:e.kind==='firefly'?.60:.68,aim:a.aim,followup:a.followup};
  }
  else if(a.type==='dashing'){
   const horn=e.kind==='horn',speed=(horn?6.25:6)*enemyPace();
   const x=clamp(e.x+Math.cos(a.aim)*speed*dt,e.r,DATA.world-e.r);
   const y=clamp(e.y+Math.sin(a.aim)*speed*dt,e.r,DATA.world-e.r);
   if(horn&&blockedByTerrain(x,y,e.r))a.t=0;
   else{e.x=x;e.y=y;}
   if(a.t<=0){
    if(horn&&!a.followup){
     e.attackState={type:'dash-warn',t:.56,aim:atan(e.x,e.y,g.player.x,g.player.y),followup:true};
    }else{e.attackState=null;if(horn)e.halt=.78;}
   }
  }
 }else if(ENDLESS_ENEMIES[e.kind]){
  updateEndlessMonster(e,dt);
 }else if(e.kind==='moth'){
  const p=g.player,d=distance(e.x,e.y,p.x,p.y),toward=atan(e.x,e.y,p.x,p.y);
  const angle=d>7?toward+.28:d<4.6?toward+Math.PI:toward+(e.id%2?1:-1)*Math.PI/2;
  moveForestSpecial(e,angle,dt);
  e.patternTimer-=dt;
  if(e.patternTimer<=0&&d<=9&&visible(e.x,e.y,-.3)){e.patternTimer=range(3.3,4.0);e.attackState={type:'moth-warn',t:.60,aim:toward};}
 }else if(e.kind==='spore'){
  let d=distance(e.x,e.y,g.player.x,g.player.y);
  if(d>6)chase(e,dt);else if(d<4)chase(e,dt,-1);e.patternTimer-=dt;
  if(e.patternTimer<=0&&d<=9&&visible(e.x,e.y,-.3)){
   e.patternTimer=2.8;e.attackState={type:'spore',t:.6,aim:atan(e.x,e.y,g.player.x,g.player.y)};
  }
 }else{
  if(e.kind==='spark'){
   const p=g.player,t=g.worldClock,d=distance(e.x,e.y,p.x,p.y);
   if(t>=e.sprintReady&&d<9.3){
    e.sprintUntil=t+.89;e.sprintReady=e.sprintUntil+range(1.7,2.3);
    burst(e.x,e.y,'#e5c9ec',4);
   }
   const sprinting=(e.sprintUntil||0)>t;
   const toward=atan(e.x,e.y,p.x,p.y);
   const sway=Math.sin(t*(sprinting?5.2:2.9)+e.phase)*(sprinting?.24:.47);
   moveForestSpecial(e,toward+sway,dt,sprinting?1.40:.64);
  }else chase(e,dt);
  e.patternTimer-=dt;
  if((e.kind==='firefly'||e.kind==='horn')&&e.patternTimer<=0&&visible(e.x,e.y,0)&&distance(e.x,e.y,g.player.x,g.player.y)<8){
   e.patternTimer=e.kind==='firefly'?4:5;
   e.attackState={type:'dash-warn',t:e.kind==='firefly'?.8:1,aim:atan(e.x,e.y,g.player.x,g.player.y)};
  }
  if(e.kind==='flower'&&e.patternTimer<=0){e.patternTimer=4.6;e.attackState={type:'flower',t:.92,aim:atan(e.x,e.y,g.player.x,g.player.y)};}
 }
 const collision=pathHitsNemo(e.x,e.y,e.x,e.y,e.r-.1);
 if(collision){let amount=e.dmg;
  if(ENEMY_MOTION_KINDS.has(e.kind)&&g.player.invuln<=0)e.attackArtUntil=g.worldClock+.18;
  if(e.attackState?.type==='dashing'){
   amount=e.kind==='firefly'&&!g.stage?Math.min(g.player.maxHp*.60,e.dmg*1.25):e.kind==='horn'?21:12;
  }
  damagePlayer(amount,`${e.kind} 접촉`);
 }
}
function updateEndlessMonster(e,dt){
 const rule=ENDLESS_ENEMIES[e.kind],p=g.player,d=distance(e.x,e.y,p.x,p.y);
 if(d>rule.range*.7)chase(e,dt);
 else if(d<rule.range*.40)chase(e,dt,-.7);
 e.patternTimer-=dt;
 if(e.patternTimer>0||d>rule.range||d<2.4||!visible(e.x,e.y,.5))return;
 e.patternTimer=rule.rest+range(0,.8);
 const aim=atan(e.x,e.y,p.x,p.y);
 e.attackState={type:'endless-warn',t:rule.windup,aim};
}
function castEndlessAttack(e,attack){
 if(e.kind==='webcap'){
  // Aim locks before the wind-up; never create damage beneath the player.
  if(distance(e.x,e.y,g.player.x,g.player.y)<2.4)return;
  for(const offset of [-.34,0,.34])enemyBullet(e.x,e.y,attack.aim+offset,2.85,8,3.6,'안개갓 버섯 포자탄','petal',e.id);
  return;
 }
 const late=g.t>=1200;
 if(e.kind==='shardling'){
  const spread=late?[-.56,-.28,0,.28,.56]:[-.51,-.17,.17,.51];
  for(const offset of spread)enemyBullet(e.x,e.y,attack.aim+offset,3.55,7,3.8,'수정등 딱정벌레 파편','shard',e.id);
  return;
 }
 const count=late?13:11;
 // Keep three adjacent lanes open toward the player when the wind-up starts.
 for(let lane=2;lane<count-1;lane++){
  enemyBullet(e.x,e.y,attack.aim+lane*TAU/count,2.95,8,4.3,'밤꽃 정령 꽃잎탄','petal',e.id);
 }
}
function nearbyTargets(p,range){
 return g.enemies.filter(e=>!e.dead&&!e.retreat&&distance(e.x,e.y,p.x,p.y)<=range);
}
function crowdedTarget(p,range,radius,beamWidth=0){
 const targets=nearbyTargets(p,range);
 targets.sort((a,b)=>distance(p.x,p.y,a.x,a.y)-distance(p.x,p.y,b.x,b.y));
 let best=targets[0]||null,bestScore=0;
 for(const candidate of targets.slice(0,16)){
  const angle=atan(p.x,p.y,candidate.x,candidate.y),nx=Math.cos(angle),ny=Math.sin(angle);
  let score=0;
  for(const e of targets){
   if(beamWidth){
    const x=e.x-p.x,y=e.y-p.y,along=x*nx+y*ny;
    if(along>=0&&along<=range+e.r&&Math.abs(x*ny-y*nx)<=beamWidth*.5+e.r)score++;
   }else if(distance(candidate.x,candidate.y,e.x,e.y)<=radius+e.r)score++;
  }
  if(score>bestScore){bestScore=score;best=candidate;}
 }
 return best;
}
function placeSeedTrap(p,w,d){
 if(fullyAwakened('seed'))return plantSeedGarden(p,w,d);
 // The first bloom adds a trail while retaining the original traps.
 const direction=DIRECTIONS.indexOf(p.direction)*Math.PI/4;
 const target=p.moving?null:targetNearest(p.x,p.y,d.range);
 if(!p.moving&&!target)return false;
 const px=clamp(target?.x??p.x-Math.cos(direction)*.92,.4,DATA.world-.4);
 const py=clamp(target?.y??p.y-Math.sin(direction)*.92,.4,DATA.world-.4);
 const live=g.traps.filter(z=>!z.dead&&!z.mini);
 if(blockedByTerrain(px,py,.16)||live.some(z=>distance(px,py,z.x,z.y)<.95))return false;
 const max=w.lv>=4?4:3,r=weaponReach('seed',w);
 const origin=castFromWand(p,atan(p.x,p.y,px,py));
 g.traps.push({x:px,y:py,r,trigger:.80*(w.evo===1?1.4:1),damage:wpBase('seed',d.coef)*1.30,life:9,armed:.27,mini:false,dead:false,phase:range(0,TAU)});
 if(live.length>=max)live[0].dead=true;
 wandLink(origin,{x:px,y:py},'#f2c5dc');g.effects.push({kind:'seedPlace',x:px,y:py,r:.6,life:.35,max:.35});
 return true;
}
function plantSeedGarden(p,w,d){
 const rule=TAILSPELL_SEED_BLOOM,capacity=rule.maxBuds-g.zones.filter(z=>z.kind==='seedBud'&&z.remain>0).length;
 if(capacity<=0)return false;
 const r=weaponReach('seed',w),centers=[],hit=new Set();
 const enemies=g.enemies.filter(e=>!e.dead&&!e.retreat&&distance(e.x,e.y,p.x,p.y)<=d.range)
  .sort((a,b)=>distance(a.x,a.y,p.x,p.y)-distance(b.x,b.y,p.x,p.y));
 for(const e of enemies){
  if(centers.some(z=>distance(z.x,z.y,e.x,e.y)<r*1.15)||blockedByTerrain(e.x,e.y,.16))continue;
  centers.push({x:e.x,y:e.y,id:e.id});if(centers.length===Math.min(3,capacity))break;
 }
 if(!centers.length)return false;
 const damage=wpBase('seed',d.coef)*rule.primaryPower,splashDamage=wpBase('seed',d.coef)*rule.splashPower;
 const primary=new Set(centers.map(e=>e.id)),cue={played:false,hit:false};
 const metrics=g.metrics.seedGarden??={casts:0,blooms:0,hitVolleys:0,targets:0,primaryHits:0};metrics.casts++;
 for(const {x,y} of centers){
  g.zones.push({kind:'seedBud',weapon:'seed',x,y,r,remain:rule.delay,growTime:rule.delay,damage,splashDamage,hit,primary,cue,id:g.n++});
  g.effects.push({kind:'seedPlace',x,y,r:.75,life:.35,max:.35});
 }
 const origin=castFromWand(p,atan(p.x,p.y,centers[0].x,centers[0].y));wandLink(origin,centers[0],'#f2c5dc');
 return true;
}
function ringBell(p,w,d){
 const r=weaponReach('bell',w),power=wpBase('bell',d.coef),stage=weaponStage(w),x=p.x,y=p.y;
 let budget=stage===2?3:stage===1?1:0;
 function pulse(scale,echo,radiusScale=1){
  const radius=r*radiusScale;
  g.effects.push({kind:'bellWave',x,y,r:radius,echo,awakened:stage>0,life:.78,max:.78});
  for(const e of g.enemies){
   if(e.dead||distance(e.x,e.y,x,y)>radius+e.r)continue;
   deal(e,power*scale,'bell',{critAllowed:!echo});
   if(stage&&!e.isBoss&&e.kind!=='boss')knock(e,atan(x,y,e.x,e.y),echo?.15:stage===2?.38:.25);
  }
  if(budget>0){
   const bullets=g.enemyShots.filter(b=>!b.dead&&distance(b.x,b.y,x,y)<=radius+b.r).sort((a,b)=>distance(a.x,a.y,x,y)-distance(b.x,b.y,x,y));
   for(const bullet of bullets.slice(0,Math.min(budget,echo?1:stage===2?2:1))){bullet.dead=true;budget--;burstAwakening('bell',bullet.x,bullet.y,.30);}
  }
 }
 pulse(1,false,stage===2?1/1.35:1);if(stage===2){schedule(.24,()=>pulse(.45,true,1.18/1.35));schedule(.48,()=>pulse(.30,true));}return true;
}
function bookFamiliarInterval(w){return cooldown('book',w)*(w.evo===0?.40:.46);}
function bookFamiliarDamage(w){
 // Convert extra-fairy upgrades into damage while keeping shared weapon and passive scaling.
 const concentration=(1.65+.34*w.up[0])/.85**w.up[0];
 return weaponPower('book',W.book.coef,w)*concentration*(w.evo===0?1.20:1);
}
function updateBookFamiliar(dt){
 const f=g.bookFamiliar;
 if(!f)return;
 const p=g.player,w=g.weapons.book,reach=W.book.range;
 f.wait=Math.max(0,f.wait-dt*rageRate()*moveCastRate());
 const inReach=e=>distance(p.x,p.y,e.x,e.y)<reach;
 let target=g.enemies.find(e=>e.id===f.target&&!e.dead&&!e.retreat&&inReach(e));
 if(!target||target.id===f.lastHit){
  target=targetNearest(f.x,f.y,reach*2,new Set([f.lastHit]),inReach)||
   targetNearest(f.x,f.y,reach*2,new Set(),inReach);
 }
 f.target=target?.id??null;
 let x=p.x-.74*p.face,y=p.y-.87+Math.sin(g.worldClock*4)*.12;
 if(target){
  x=target.x;y=target.y;
  if(f.wait>0){
   const angle=g.worldClock*5;
   const radius=target.r+.78;
   x+=Math.cos(angle)*radius;
   y+=Math.sin(angle)*radius;
  }
 }
 const gap=distance(f.x,f.y,x,y);
 if(gap>.02)f.artAngle=Math.atan2(y-f.y,x-f.x);
 const speed=target?24*spellTravelRate():Math.max(3,p.speed+gap*2);
 const t=gap>0?Math.min(1,dt*speed/gap):0;
 f.x=clamp(f.x+(x-f.x)*t,0,DATA.world);
 f.y=clamp(f.y+(y-f.y)*t,0,DATA.world);
 if(target&&f.wait===0&&distance(f.x,f.y,target.x,target.y)<=target.r+.32){
  f.lastHit=target.id;
  f.target=null;
  f.wait=bookFamiliarInterval(w);
  deal(target,bookFamiliarDamage(w),'book');
 }
}
function fireCannon(p,w,d){
 const target=targetNearest(p.x,p.y,d.range);if(!target)return false;
 p.cannonRecoil=.18;
 const angleToTarget=atan(p.x,p.y,target.x,target.y);
 p.castDuration=NEMO_CAST/spellTravelRate();p.castTimer=p.castDuration;
 p.castFacing=faceFromAngle(angleToTarget);p.castAngle=angleToTarget;
 const origin=wandOrigin(p),aim=atan(origin.x,origin.y,target.x,target.y);
 const count=starShotCount(w,'cannon'),damage=wpBase('cannon',d.coef),volleyHits=new Set(),splashHits=new Set();
 for(let i=0;i<count;i++){
  const angle=aim+[0,-.16,.16][i];
  g.shots.push({kind:'cannon',weapon:'cannon',x:origin.x,y:origin.y,vx:Math.cos(angle)*12,vy:Math.sin(angle)*12,speed:12,life:1.3,r:fullyAwakened('cannon')?.40:.26,
   awakened:awakened('cannon'),awakeningStage:weaponStage(w),damage:damage*(fullyAwakened('cannon')?1.85:i?.45:1),chains:0,bounces:fullyAwakened('cannon')?3:awakened('cannon')?1:0,volleyHits,splashHits,hit:new Set(),trail:[],dead:false});
 }
 playSound('cannon');return true;
}
function impactCannon(shot,target){
 const w=g.weapons.cannon,r=weaponReach('cannon',w);
 deal(target,shot.damage*(shot.volleyHits.has(target.id)?.65:1),'cannon',{gearProc:!!shot.gearProc});shot.volleyHits.add(target.id);shot.splashHits.add(target.id);
 g.effects.push({kind:'cannonBlast',x:target.x,y:target.y,r,life:.48,max:.48,awakened:awakened('cannon'),angle:Math.atan2(shot.vy,shot.vx)});
 if(!target.isBoss&&target.kind!=='boss')knock(target,Math.atan2(shot.vy,shot.vx),.45);
 for(const enemy of g.enemies){
  if(enemy.dead||shot.splashHits.has(enemy.id)||distance(enemy.x,enemy.y,target.x,target.y)>r+enemy.r)continue;
  shot.splashHits.add(enemy.id);deal(enemy,shot.damage*(fullyAwakened('cannon')?.60:.45),'cannon',{critAllowed:false,gearProc:!!shot.gearProc});
  if(!enemy.isBoss&&enemy.kind!=='boss')knock(enemy,atan(target.x,target.y,enemy.x,enemy.y),.35);
 }
}
function fireWeapon(id){
 if(!weaponAvailableForCharacter(id))return false;
 const p=g.player,w=g.weapons[id],d=W[id];
 if(id==='cannon')return fireCannon(p,w,d);
 if(id==='orbit'||id==='vortex'||(id==='book'&&g.bookFamiliar))return false;
 if(id==='seed')return placeSeedTrap(p,w,d);
 if(id==='bell')return ringBell(p,w,d);
 const width=id==='moon'?.87*(w.lv>=4?1.12:1)*radiusMult():0;
 let t;
 if(id==='cloud'){
  const boss=g.boss;
  t=boss&&!boss.dead&&distance(p.x,p.y,boss.x,boss.y)<=d.range?boss:targetHighestHP(p.x,p.y,d.range);
 }else if(id==='moon'||id==='comet'||id==='bloom'){
  t=crowdedTarget(p,d.range,weaponReach(id,w),width);
 }else if(id==='ribbon'){
  const r=weaponReach(id,w);
  t=targetNearest(p.x,p.y,r+1,new Set(),e=>distance(p.x,p.y,e.x,e.y)<=r+e.r);
 }else t=targetNearest(p.x,p.y,d.range);
 if(!t)return false;
 let a=atan(p.x,p.y,t.x,t.y);
 const origin=castFromWand(p,a);
 a=atan(origin.x,origin.y,t.x,t.y);
 const damage=wpBase(id,d.coef)*multiShotScale(id,w),extra=0;
 if(id==='star'||id==='bubble'||id==='frost'||id==='feather'){
  const count=projectileCount(id,w);
  const speed={star:17,bubble:5.6,frost:14,feather:11.5}[id];
  const life={star:1,bubble:3.65,frost:1.14,feather:.96}[id];
  const radius={star:weaponStage(w)===2?.36:weaponStage(w)===1?.33:.30,bubble:fullyAwakened('bubble')?.42:.25,frost:.22,feather:.24}[id];
  const volleyHits=id==='star'?new Set():null;
  if(id==='star')w.fanSide=-(w.fanSide??-1);
  for(let i=0;i<count;i++){
   const angle=a+(id==='star'?(count===4?[0,-1,1,2][i]:[0,-1,1][i])*.16*w.fanSide:id==='feather'&&fullyAwakened('feather')?[-.20,.20,Math.PI-.20,Math.PI+.20][i]:(i-(count-1)/2)*.20);
   const shotPower=id==='star'&&i>0?damage*(w.awakened?.55:.50):id==='frost'&&fullyAwakened('frost')?damage*[.22,.32,1.15,.32,.22][i]:damage;
   g.shots.push({kind:id,weapon:id,x:origin.x,y:origin.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
    speed,life,r:radius,small:false,awakened:weaponStage(w)>0,awakeningStage:weaponStage(w),damage:shotPower,volleyHits,target:id==='bubble'||(id==='star'&&i===0)?t.id:null,
    splitOnHit:false,piercesAll:id==='star'&&fullyAwakened('star'),chains:id==='star'?(weaponStage(w)===1?1:0):id==='frost'?3:id==='feather'&&fullyAwakened('feather')?1:0,sub:false,returning:false,hit:new Set(),trail:[],dead:false});
  }
 }else if(id==='moon'){
  const angles=fullyAwakened('moon')?[a-.10,a+.10]:w.evo===0?[a-.13,a+.13]:[a];
  for(const angle of angles)beam(origin.x,origin.y,angle,d.range,width,damage*(angles.length===2?(fullyAwakened('moon')?.70:.65):1),id,1);
 }else if(id==='bloom'){
  const r=weaponReach(id,w),duration=3.0;
  wandLink(origin,t,'#ffd1eb');
  g.zones.push({kind:'bloom',x:t.x,y:t.y,r,remain:duration,next:.25,damage,petal:awakened('bloom'),stage:weaponStage(w),id:g.n++});
  if(w.evo===0)for(const e of g.enemies){
   if(!e.dead&&distance(e.x,e.y,t.x,t.y)<=r+e.r)deal(e,damage*2.6,id,{critAllowed:false});
  }
 }else if(id==='cloud'){
  if(fullyAwakened('cloud')){castStormClouds(t,damage,origin);return true;}
  const others=w.evo===1?nearbyTargets(p,d.range).filter(e=>e!==t).sort((a,b)=>b.hp-a.hp).slice(0,3):[];
  thunder(t,damage,origin);
  for(const e of others)thunder(e,damage*.75,origin);
  if(awakened('cloud'))chainFairyLightning(t,others,damage);
 }else if(id==='ribbon'){
  const swing=atan(p.x,p.y,t.x,t.y);
  w.ribbonCasts=(w.ribbonCasts||0)+1;const critical=fullyAwakened('ribbon')&&w.ribbonCasts%3===0;
  if(fullyAwakened('ribbon')){const hits=new Map();for(let i=0;i<4;i++){const strike=()=>doRibbon(swing+i*Math.PI/2,.72,critical,hits);if(i)schedule(i*.10,strike);else strike();}}
  else{doRibbon(swing,1,critical);if(awakened('ribbon'))schedule(.22,()=>doRibbon(swing+Math.PI,.35,critical));}
 }else if(id==='book'){
  const count=projectileCount('book',w),used=new Set();
  const singleTarget=nearbyTargets(p,d.range).length===1;
  for(let i=0;i<count;i++){
   const extraFairy=singleTarget&&(i===1||fullyAwakened('book')&&i>=2);
   const target=targetNearest(p.x,p.y,d.range,used)||(w.evo===1||extraFairy||fullyAwakened('book')?t:null);
   if(!target)break;
   const reused=used.has(target.id);
   used.add(target.id);
   const angle=atan(origin.x,origin.y,target.x,target.y);
   g.shots.push({kind:'fairy',weapon:id,x:origin.x,y:origin.y,vx:Math.cos(angle)*7,vy:Math.sin(angle)*7,speed:9,life:2.7,r:.23,target:target.id,
    damage:fullyAwakened('book')?damage*.80*(extraFairy||reused?[1,.50,.40,.35,.25][i]:1):extraFairy?damage*.60:damage,formationDelay:fullyAwakened('book')?.30+i*.04:0,formationTotal:.30+i*.04,formationAngle:-Math.PI/2+(i-2)*.35,formationX:origin.x,formationY:origin.y,hit:new Set(),awakened:awakened('book'),awakeningStage:weaponStage(w),chains:fullyAwakened('book')?3:awakened('book')?2:0,dead:false,trail:[]});
  }
 }else if(id==='comet'){
  const count=projectileCount('comet',w),r=weaponReach(id,w),spread=count===1?0:r*.86,second=fullyAwakened('comet'),impactHits=new Map();
  wandLink(origin,t,'#ffe9a6');
  for(let i=0;i<count;i++){
   const angle=i*TAU/count,offset=second?[[0,0],[-1,0],[0,-1],[1,0],[0,1]][i]:[Math.cos(angle),Math.sin(angle)],tx=clamp(t.x+offset[0]*spread,.4,DATA.world-.4),ty=clamp(t.y+offset[1]*spread,.4,DATA.world-.4),strikePower=damage*(second&&i>0?.65:1);
   const delay=(.46+i*(second?.12:.075))/spellTravelRate();
   g.effects.push({kind:'cometWarn',x:tx,y:ty,r,life:delay,max:delay});
   schedule(delay,()=>{
    g.effects.push({kind:'cometImpact',x:tx,y:ty,r,awakened:awakened('comet'),life:.46,max:.46});
    for(const e of g.enemies){
     if(e.dead||distance(e.x,e.y,tx,ty)>r+e.r||second&&(impactHits.get(e.id)||0)>=2)continue;
     impactHits.set(e.id,(impactHits.get(e.id)||0)+1);deal(e,strikePower,id);
    }
    if(i===0&&g.rareCard==='cometEmbers'&&screen==='playing')scatterCometEmbers(tx,ty,a,r,damage);
    if(awakened('comet'))g.zones.push({kind:'comet',weapon:id,x:tx,y:ty,r:r*(second?.84:.74),remain:second?1.85:1.4,next:.45,damage:strikePower*(second?.25:.15),stage:weaponStage(w),impactPower:strikePower,id:g.n++});
    burst(tx,ty,'#ffdb93',10);
   });
  }
 }
 burst(origin.x,origin.y,'#fff4b2',4);
 return true;
}
function scatterCometEmbers(x,y,angle,r,damage){
 const hit=new Set(),radius=r*.54;
 for(let i=0;i<3;i++){
  const a=angle+i*TAU/3,tx=clamp(x+Math.cos(a)*r*1.08,.4,DATA.world-.4),ty=clamp(y+Math.sin(a)*r*1.08,.4,DATA.world-.4);
  const delay=.26+i*.07;
  g.effects.push({kind:'emberFlight',x,y,ex:tx,ey:ty,life:delay,max:delay});
  schedule(delay,()=>{
   g.effects.push({kind:'rareBloom',palette:'ember',x:tx,y:ty,r:radius,life:.42,max:.42});
   for(const e of g.enemies){
    if(e.dead||hit.has(e.id)||distance(e.x,e.y,tx,ty)>radius+e.r)continue;
    hit.add(e.id);
    deal(e,damage*.45,'comet',{critAllowed:false});
   }
  });
 }
}
// Keep the saved weapon id `moon`; frisbees now hit only as they physically travel.
function beam(x,y,a,range,width,raw,id,coef){
 const speed=12.5,r=width*.5;
 g.shots.push({kind:'frisbee',weapon:id,x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
  speed,r,longR:r*(512/262),range,left:range,damage:raw*coef,hit:new Set(),trail:[],
  awakened:awakened('moon'),awakeningStage:weaponStage(g.weapons.moon),returnAllowed:(awakened('moon')||!!g.weapons.moon?.break)&&coef===1,returning:false,life:8,dead:false});
}
function updateFrisbee(s,dt){
 const travel=Math.min(s.left,s.speed*dt*spellTravelRate()),nx=s.vx/s.speed,ny=s.vy/s.speed;
 const ox=s.x,oy=s.y;
 s.x+=nx*travel;s.y+=ny*travel;s.left=Math.max(0,s.left-travel);s.life-=dt;
 // Sweep the same shallow disc shown on screen, including large time steps.
 for(const e of g.enemies){
  if(e.dead||s.hit.has(e.id))continue;
  const dx=e.x-ox,dy=e.y-oy,along=dx*nx+dy*ny,cross=dx*ny-dy*nx;
  const offset=along-clamp(along,0,travel),longR=s.longR+e.r,crossR=s.r+e.r;
  if((offset/longR)**2+(cross/crossR)**2>1)continue;
  s.hit.add(e.id);deal(e,s.damage,s.weapon,{gearProc:!!s.gearProc});
 }
 s.trail.push({x:s.x,y:s.y});if(s.trail.length>6)s.trail.shift();
 if(s.left<=1e-8){
  if(s.returnAllowed&&!s.returning){
   s.returning=true;s.vx=-s.vx;s.vy=-s.vy;s.left=s.range;s.damage*=fullyAwakened('moon')?.70:awakened('moon')?.40:.5;if(fullyAwakened('moon')){s.r*=1.12;s.longR*=1.12;}s.hit.clear();s.trail=[];
  }else s.dead=true;
 }
 if(s.life<=0)s.dead=true;
}
function cloudPosition(p,index=1){
 const t=g.worldClock;
 if(fullyAwakened('cloud')){const a=-Math.PI/2+(index-1)*.95;return {x:p.x+Math.cos(a)*1.7,y:p.y+Math.sin(a)*1.7-.35};}
 return {x:p.x+1.48+Math.cos(t*1.6)*.19,y:p.y-1.48+Math.sin(t*2.0)*.17};
}
function castStormClouds(first,damage,origin){
 const selected=new Set([first.id]),targets=[first];
 for(let i=1;i<3;i++){const next=targetNearest(g.player.x,g.player.y,W.cloud.range,selected)||first;targets.push(next);selected.add(next.id);}
 targets.forEach((original,i)=>{const strike=()=>{const target=!original.dead?original:targetNearest(g.player.x,g.player.y,W.cloud.range);if(!target)return;const cloud=cloudPosition(g.player,i);wandLink(cloud,target,'#f8df95');thunder(target,damage*[1,.38,.30][i]);if(i===0)chainFairyLightning(target,[],damage,[.30,.20]);};if(i)schedule(i*.18,strike);else strike();});
}
function chainFairyLightning(first,others,damage,scales=null){
 const hit=new Set([first.id,...others.map(e=>e.id)]);
 let from=first;
 for(const scale of (scales||(fullyAwakened('cloud')?[.55,.30,.20]:[.55,.30]))){
  const next=targetNearest(from.x,from.y,3.2,hit);
  if(!next)break;
  g.effects.push({kind:'fairyLightning',x:from.x,y:from.y,ex:next.x,ey:next.y,life:.36,max:.36});
  deal(next,damage*scale,'cloud',{critAllowed:false});
  hit.add(next.id);
  from=next;
 }
}
function thunder(e,raw,origin=null){
 if(e.dead)return;
 const w=g.weapons.cloud;
 if(origin&&g.worldClock>=(w.cloudFlashUntil||0))wandLink(origin,cloudPosition(g.player),'#e6cbf2');
 function strike(damage,life){
  if(e.dead)return;
  w.cloudFlashUntil=g.worldClock+.20;
  g.effects.push({kind:'thunder',x:e.x,y:e.y,lean:Math.cos(e.phase)*.51,life,max:life,awakened:awakened('cloud')});
  deal(e,damage,'cloud');
 }
 strike(raw*(w.lv>=4&&e.cloudMarkUntil>g.worldClock?1.15:1),.34);
 if(w.lv>=4)e.cloudMarkUntil=g.worldClock+3.0;
 if(w.break&&!e.dead)e.vulnerableUntil=Math.max(e.vulnerableUntil,g.worldClock+2.5);
 if(w.evo===0)schedule(.22,()=>strike(raw*.85,.29));
}
function doRibbon(a,scale,critical=false,hitCounts=null){
 const p=g.player,w=g.weapons.ribbon,r=weaponReach('ribbon',w),arc=Math.PI*(fullyAwakened('ribbon')?210:w.lv>=4?150:130)/180;
 g.effects.push({kind:'ribbon',x:p.x,y:p.y,r,angle:a,arc,critical,awakened:awakened('ribbon'),echo:scale<1,life:.32,max:.32});
 for(const e of g.enemies){
  if(e.dead||distance(e.x,e.y,p.x,p.y)>r+e.r||(hitCounts?.get(e.id)||0)>=2)continue;
  const angle=atan(p.x,p.y,e.x,e.y),diff=Math.atan2(Math.sin(angle-a),Math.cos(angle-a));
  if(Math.abs(diff)>arc*.5)continue;
  if(hitCounts)hitCounts.set(e.id,(hitCounts.get(e.id)||0)+1);
  const outsideFront=Math.abs(diff)>Math.PI*65/180;
  deal(e,wpBase('ribbon',W.ribbon.coef)*scale*(outsideFront?.40:1),'ribbon',{critForced:critical});
  if(!e.isBoss&&e.kind!=='boss')knock(e,angle,outsideFront?.30:.48);
 }
}
function explodeBubble(b){
 if(b.dead)return;b.dead=true;
 const w=g.weapons.bubble,r=weaponReach('bubble',w)*(b.small?.52:1),primaryHits=new Set();
 g.effects.push({kind:'bubblePop',x:b.x,y:b.y,r,awakened:awakened('bubble'),life:.44,max:.44});
 for(const e of g.enemies){
  if(e.dead||distance(e.x,e.y,b.x,b.y)>r+e.r||b.sharedHits?.has(e.id))continue;
  primaryHits.add(e.id);b.sharedHits?.add(e.id);deal(e,b.damage,'bubble',{critAllowed:!b.small});slow(e,.14,.65);
 }
 if(awakened('bubble')&&!b.small){
  const chosen=new Set(primaryHits),sharedHits=new Set(primaryHits);
  const second=fullyAwakened('bubble');
  for(let i=0;i<(second?6:2);i++){const target=targetNearest(b.x,b.y,6,chosen);if(!target&&!second)break;if(target)chosen.add(target.id);const a=second?i*TAU/6:atan(b.x,b.y,target.x,target.y);
   (g.pendingShots??=[]).push({kind:'bubble',weapon:'bubble',x:b.x,y:b.y,vx:Math.cos(a)*5.6,vy:Math.sin(a)*5.6,speed:5.6,life:1.5,r:.16,damage:b.damage*(second?.38:.40),armed:.12,hit:new Set(primaryHits),sharedHits,small:true,target:target?.id??null,trail:[],dead:false,awakened:true,awakeningStage:second?2:1});
  }
 }
}
function wfrostSlow(){return g.weapons.frost?.evo===0?.49:.29;}
function outsideWorld(x,y,pad=0){
 return x<-pad||x>DATA.world+pad||y<-pad||y>DATA.world+pad;
}
function splitStar(s,e,splitShots){
 const angle=Math.atan2(s.vy,s.vx),speed=14;
 g.effects.push({kind:'starSplit',x:s.x,y:s.y,angle,life:.28,max:.28});
 for(const offset of [-.48,.48]){
  const a=angle+offset;
  splitShots.push({kind:'starShard',weapon:'star',x:s.x,y:s.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
   speed,life:.39,r:.16,damage:s.damage*.40,hit:new Set([e.id]),trail:[],dead:false});
 }
}
function updateShots(dt,hostiles=true){const splitShots=[],step=dt*spellTravelRate();for(const s of g.shots){if(s.dead)continue;if(s.kind==='frisbee'){updateFrisbee(s,dt);continue;}s.life-=dt;
 if(s.kind==='fairy'&&s.formationDelay>0){s.formationDelay=Math.max(0,s.formationDelay-dt);const unfold=1-s.formationDelay/s.formationTotal;s.x=s.formationX+Math.cos(s.formationAngle)*1.05*unfold;s.y=s.formationY+Math.sin(s.formationAngle)*1.05*unfold;s.life+=dt;if(s.formationDelay>0)continue;}
 if(s.kind==='feather'&&!s.sub&&!s.returning&&(s.life<=0||outsideWorld(s.x,s.y))){
  const outboundHits=new Set(s.hit);s.returning=true;s.target=null;s.hit.clear();s.life=1.48;
  s.speed=13.5;s.damage*=fullyAwakened('feather')?.70:.5;
  if(awakened('feather')){const next=targetNearest(s.x,s.y,10,outboundHits);s.returnTarget=next?.id??null;}
 }
 const homing=s.kind==='bubble'||s.kind==='fairy'||s.target!=null||s.returning;
 if(homing){
  const guided=s.returning&&s.returnTarget?g.enemies.find(e=>!e.dead&&e.id===s.returnTarget):null;
  const target=s.returning?(guided||g.player):g.enemies.find(e=>!e.dead&&e.id===s.target)||
   (s.kind==='bubble'||s.kind==='fairy'?targetNearest(s.x,s.y,10,s.hit):null);
  if(target){
   const dx=target.x-s.x,dy=target.y-s.y,length=Math.hypot(dx,dy)||1;
   if(!s.returning)s.target=target.id;
   const steering=clamp(dt*(s.kind==='star'?2.8:s.returning?12:7),0,1);
   s.vx+=(dx/length*s.speed-s.vx)*steering;s.vy+=(dy/length*s.speed-s.vy)*steering;
  }
 }
 s.x+=s.vx*step;s.y+=s.vy*step;
 if(s.returning&&distance(s.x,s.y,g.player.x,g.player.y)<.62){s.dead=true;continue;}
 if(s.trail){s.trail.push({x:s.x,y:s.y});if(s.trail.length>6)s.trail.shift();}
 const outside=outsideWorld(s.x,s.y,NEMO_SIZE/2);
 if(s.life<=0||(outside&&s.kind!=='feather')){if(s.kind==='bubble')explodeBubble(s);else s.dead=true;continue;}
 if(s.armed>0){s.armed=Math.max(0,s.armed-dt);if(s.armed>0)continue;}
 for(const e of g.enemies){if(e.dead||s.hit.has(e.id)||s.kind==='bloomPetal'&&s.sharedHits.has(e.id)||distance(s.x,s.y,e.x,e.y)>s.r+e.r)continue;
  s.hit.add(e.id);if(s.kind==='bubble'){explodeBubble(s);break;}
  if(s.kind==='cannon'){
   impactCannon(s,e);
   if(s.bounces>0){const next=targetNearest(s.x,s.y,4,s.hit);s.bounces--;if(next){const a=atan(s.x,s.y,next.x,next.y);s.vx=Math.cos(a)*s.speed;s.vy=Math.sin(a)*s.speed;s.target=next.id;s.damage*=fullyAwakened('cannon')?.60:.45;s.life=Math.min(1.0,Math.max(s.life,.5));burstAwakening('cannon',s.x,s.y,.35);break;}}
   s.dead=true;break;
  }else if(s.kind==='starShard'||s.kind==='bloomPetal'){
   s.sharedHits?.add(e.id);deal(e,s.damage,s.kind==='bloomPetal'?'bloom':'star',{critAllowed:false,gearProc:!!s.gearProc});
   s.dead=true;
  }else if(s.kind==='star'){
   deal(e,s.damage*(s.volleyHits.has(e.id)?.65:1),'star',{gearProc:!!s.gearProc});
   s.volleyHits.add(e.id);
   if(s.splitOnHit){
    s.splitOnHit=false;
    splitStar(s,e,splitShots);
    s.chains=Math.max(1,s.chains);
   }
   if(s.piercesAll){s.target=null;continue;}
   if(s.chains===0){s.dead=true;break;}
   s.chains--;
   s.damage*=awakened('star')?.72:.70;
   s.target=null;
   continue;
  }else if(s.kind==='frost'){
   deal(e,s.damage,'frost');slow(e,wfrostSlow(),1.05);
   if(awakened('frost')){
    e.frostStacks=fullyAwakened('frost')?3:(e.frostStacks||0)+1;
    if(e.frostStacks>=3&&g.worldClock>=(e.shatterReadyAt||0)){
     e.frostStacks=0;e.shatterReadyAt=g.worldClock+1.5;
     deal(e,s.damage*(fullyAwakened('frost')?.55:.30),'frost',{critAllowed:false});
     // A shatter is bounded and never creates more crystals or recursive shatters.
     const nearby=fullyAwakened('frost')?g.enemies.filter(other=>other!==e&&!other.dead&&distance(other.x,other.y,e.x,e.y)<=1.15+other.r&&g.worldClock>=(other.frostSplashReadyAt||0)).sort((a,b)=>distance(a.x,a.y,e.x,e.y)-distance(b.x,b.y,e.x,e.y)).slice(0,4):[];
     for(const other of nearby){other.frostSplashReadyAt=g.worldClock+.35;deal(other,s.damage*.45,'frost',{critAllowed:false});}
     if(!e.isBoss&&e.kind!=='boss'&&g.worldClock>=(e.freezeReadyAt||0)){e.frozenUntil=g.worldClock+.45;e.freezeReadyAt=g.worldClock+2;}
     g.effects.push({kind:'frostBurst',x:e.x,y:e.y,r:fullyAwakened('frost')?1.15:.65,awakened:true,life:.48,max:.48});
    }
   }
   if(g.weapons.frost.evo===1){deal(e,s.damage*.22,'frost',{critAllowed:false});g.effects.push({kind:'frostBurst',x:e.x,y:e.y,r:.85,life:.28,max:.28});for(const other of g.enemies){if(!other.dead&&other.id!==e.id&&distance(other.x,other.y,e.x,e.y)<.85+other.r){deal(other,s.damage*.38,'frost',{critAllowed:false});slow(other,.25,1);}}}
   if(s.chains-->0){break;}s.dead=true;
  }else if(s.kind==='feather'){
   deal(e,s.damage,'feather');s.lastHit=e.id;if(s.returning&&s.returnTarget===e.id){s.returnTarget=null;burstAwakening('feather',e.x,e.y,.35);}
   if(!s.returning&&s.chains>0){
    const next=targetNearest(e.x,e.y,6,s.hit);
    if(next){const a=Math.atan2(next.y-e.y,next.x-e.x),speed=14;s.chains--;splitShots.push({kind:'feather',weapon:'feather',x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,speed,life:.55,r:s.r,damage:s.damage*.40,target:next.id,chains:0,sub:true,returning:false,hit:new Set(s.hit),trail:[],dead:false,awakeningStage:2});}
   }
  }else if(s.kind==='fairy'){
   deal(e,s.damage,'book');if(s.chains>0){let excl=new Set(s.hit);if(g.weapons.book.evo===1)excl=new Set([e.id]);let nxt=targetNearest(e.x,e.y,10,excl);
    if(nxt){s.target=nxt.id;s.chains--;s.damage*=fullyAwakened('book')?.90:.80;burstAwakening('book',e.x,e.y,.48);s.life=Math.max(s.life,1.4);break;}}
   s.dead=true;
  }
  break;
 }
 }
 g.shots=g.shots.filter(s=>!s.dead).concat(splitShots,g.pendingShots||[]);g.pendingShots=[];
 if(!hostiles)return;
 for(const b of g.enemyShots){
  const oldX=b.x,oldY=b.y;
  const overdrive=b.sourceId===g.boss?.id&&g.boss.enraged?1.15:1;
  b.life-=dt;b.x+=b.vx*dt*overdrive;b.y+=b.vy*dt*overdrive;
  if(b.life<=0||outsideWorld(b.x,b.y))b.dead=true;
  if(!b.dead&&pathHitsNemo(oldX,oldY,b.x,b.y,b.r)){damagePlayer(b.dmg*(overdrive>1?1.2:1),b.label,true);b.dead=true;if(screen!=='playing')return;}
 }g.enemyShots=g.enemyShots.filter(b=>!b.dead);
}
function orbitPosition(p,w,i,count,r){
 const second=weaponStage(w)===2;
 const a=second?(i<3?1:-1)*(w.angle||0)+TAU*(i%3)/3+(i<3?0:Math.PI/3):(w.angle||0)+TAU*i/count,reach=r*(second?(i<3?.78:1.18):w.evo===0?(i%2?1.47:.80):1);
 const x=p.x+Math.cos(a)*reach,y=p.y+Math.sin(a)*reach;
 if(!w.orbitWand)return {x,y};
 const t=clamp((g.worldClock-w.orbitBirth)/.48,0,1);
 return {x:w.orbitWand.x+(x-w.orbitWand.x)*t,y:w.orbitWand.y+(y-w.orbitWand.y)*t};
}
function chargeOrbitBloom(w,enemy,power){
 if(g.worldClock<(w.bloomReadyAt??0))return;
 w.bloomHits=(w.bloomHits??0)+1;
 if(w.bloomHits<3)return;
 w.bloomHits=0;
 w.bloomReadyAt=g.worldClock+(fullyAwakened('orbit')?1.5:2);
 const {x,y}=enemy,r=(fullyAwakened('orbit')?1.5:1.35)*radiusMult();
 g.effects.push({kind:'rareBloom',palette:'orbit',x,y,r,awakened:true,life:.55,max:.55});
 for(const e of g.enemies){
  if(!e.dead&&distance(e.x,e.y,x,y)<=r+e.r)deal(e,power*.90,'orbit',{critAllowed:false});
 }
 if(fullyAwakened('orbit'))schedule(.16,()=>orbitSecondBloom(x,y,r,power));
}
function orbitSecondBloom(x,y,r,power){
 g.effects.push({kind:'rareBloom',palette:'orbit',x,y,r,awakened:true,life:.42,max:.42});
 for(const e of g.enemies)if(!e.dead&&distance(e.x,e.y,x,y)<=r+e.r)deal(e,power*.30,'orbit',{critAllowed:false});
}
function updateOrbit(dt){
 const w=g.weapons.orbit;if(!w)return;
 const p=g.player,n=projectileCount('orbit',w),r=weaponReach('orbit',w);
 const frequency=(w.break?1.3:1)*clockMult('orbit')*rageRate()*moveCastRate();
 w.angle=((w.angle||0)+TAU*frequency*dt)%TAU;
 if(w.orbitWand&&g.worldClock-w.orbitBirth>=.48)w.orbitWand=null;
 const hitTimes=w.hitTimes??=new Map();
 const power=wpBase('orbit',W.orbit.coef);
 for(let i=0;i<n;i++){
  const {x,y}=orbitPosition(p,w,i,n,r);
  for(const e of g.enemies){
   if(e.dead||distance(x,y,e.x,e.y)>.28+e.r||g.worldClock-(hitTimes.get(e.id)??-100)<.30)continue;
   hitTimes.set(e.id,g.worldClock);
   deal(e,power,'orbit');(w.popUntil??=[])[i]=g.worldClock+.14;if(w.break)slow(e,.20,1);
   if(awakened('orbit')&&screen==='playing')chargeOrbitBloom(w,e,power);
  }
 }
 if(hitTimes.size>240)for(const [id,time] of hitTimes)if(g.worldClock-time>2)hitTimes.delete(id);
 if(w.evo===1){
  w.blockTimer=(w.blockTimer||0)-dt;
  if(w.blockTimer<=0){
   const bullet=g.enemyShots.find(b=>!b.dead&&distance(b.x,b.y,p.x,p.y)<=r+.72);
   if(bullet){bullet.dead=true;w.blockTimer=.8;g.effects.push({kind:'orbitBlock',x:bullet.x,y:bullet.y,life:.30,max:.30});burst(bullet.x,bullet.y,'#fff5bb',7);}
  }
 }
}
const STAGE_VORTEX={
 ...W.vortex,
 up:[W.vortex.up[0],W.vortex.up[1],['느린 구름','범위 안의 적 둔화 +4%p']],
 break:'범위 안의 적 둔화 +8%p',
 evos:[['태풍 솜사탕','지속 피해 +30%'],['몽글몽글 바람','반경 +28% · 둔화 +8%p']]
};
const STAGE_VORTEX_GUIDE={
 role:'근거리 · 범위 둔화',
 desc:'니모를 따라가는 바람이 반초마다 범위 안의 적을 느리게 하고 피해를 줍니다.',
 pair:'느려진 적을 블룸 가든에 오래 머물게 할 수 있어요.'
};
const FAMILIAR_BOOK={...W.book,
 up:[['정령의 힘','정령 타격 피해 증가'],...W.book.up.slice(1)],
 evos:[['요정 도서관','정령 타격 간격 단축 · 정령 피해 +2%'],['금빛 동화책','정령 피해 +40% · 왕관 슬라임 피해 +20%']]
};
function weaponRule(id){
 if(id==='book'&&g?.rareCard==='bookFamiliar')return FAMILIAR_BOOK;
 return g?.stage&&id==='vortex'?STAGE_VORTEX:W[id];
}
function weaponGuide(id){return WEAPON_GUIDE[id];}
function updateVortex(dt){
 const w=g.weapons.vortex;if(!w)return;
 w.vortexTick=(w.vortexTick??0)-dt*rageRate()*moveCastRate();
 if(w.vortexTick>0)return;
 w.vortexTick=.52/clockMult('vortex');
 const p=g.player,r=vortexReach(w),base=weaponReach('vortex',w),satellites=vortexSatellites(w);
 const power=wpBase('vortex',W.vortex.coef)*(awakened('vortex')&&r>base*1.20?(fullyAwakened('vortex')?1.30:1.15):1);
 const slowAmount=.15+(w.lv>=4?.05:0)+(fullyAwakened('vortex')?.05:0);
 for(const e of g.enemies){
  if(e.dead)continue;
  const d=distance(e.x,e.y,p.x,p.y);
  const inMain=d<=r+e.r,inSatellite=satellites.some(s=>distance(e.x,e.y,s.x,s.y)<=s.r+e.r);
  if(!inMain&&!inSatellite)continue;
  deal(e,power*(!inMain?.70:fullyAwakened('vortex')&&d<=base*.60+e.r?1.35:1),'vortex',{critAllowed:false});
  if(!e.dead&&slowAmount>0)slow(e,slowAmount,.86);
  const cycle=Math.floor(g.worldClock/3);
  if(fullyAwakened('vortex')&&r>base*1.20&&!e.dead&&!e.isBoss&&e.kind!=='boss'&&e.vortexNudgeCycle!==cycle){e.vortexNudgeCycle=cycle;knock(e,atan(p.x,p.y,e.x,e.y),.18);}
 }
}
function updateFlowerTrail(dt){
 const p=g.player,w=g.weapons.seed;if(!w||!awakened('seed'))return;
 w.trailTimer=Math.max(0,(w.trailTimer||0)-dt);
 if(!p.moving||w.trailTimer>0)return;
 const last=w.lastFlower;
 if(last&&distance(p.x,p.y,last.x,last.y)<.75)return;
 const x=p.x,y=p.y;
 if(blockedByTerrain(x,y,.16))return;
 w.trailTimer=.40/(clockMult('seed')*rageRate()*moveCastRate());w.lastFlower={x,y};
 const rule=fullyAwakened('seed')?TAILSPELL_SEED_BLOOM.secondTrail:TAILSPELL_SEED_BLOOM.firstTrail;
 const old=g.zones.filter(z=>z.kind==='flowerTrail'&&z.remain>0);if(old.length>=rule.cap)old[0].remain=0;
 g.zones.push({kind:'flowerTrail',weapon:'seed',x,y,r:rule.radius*radiusMult(),remain:rule.life,next:0,damage:wpBase('seed',W.seed.coef)*rule.power,id:g.n++});
}
function updateTraps(dt){updateFlowerTrail(dt);
 const w=g.weapons.seed;if(!w){g.traps.length=0;return;}
 for(const z of g.traps){if(z.dead)continue;z.life-=dt;z.armed-=dt;
  if(z.life<=0){z.dead=true;continue;}if(z.armed>0)continue;
  if(!g.enemies.some(e=>!e.dead&&!e.retreat&&distance(e.x,e.y,z.x,z.y)<e.r+z.trigger))continue;
  z.dead=true;g.effects.push({kind:'seedBurst',x:z.x,y:z.y,r:z.r,life:.46,max:.46});burst(z.x,z.y,'#ffbedb',13);
  for(const e of g.enemies){if(e.dead||distance(e.x,e.y,z.x,z.y)>z.r+e.r)continue;
   deal(e,z.damage*(w.evo===1&&e.kind==='boss'?1.3:1),'seed',{critAllowed:!z.mini});}
  if(w.break&&!z.mini){for(let k=0;k<2;k++){let a=k*Math.PI+(g.worldClock%2);
   g.traps.push({x:clamp(z.x+Math.cos(a)*.8,1,DATA.world-1),y:clamp(z.y+Math.sin(a)*.8,1,DATA.world-1),r:.65,trigger:.43,damage:z.damage*.30,life:2,armed:.2,mini:true,dead:false,phase:a});}}
  if(w.evo===0&&!z.mini)g.zones.push({kind:'comet',weapon:'seed',x:z.x,y:z.y,r:z.r*.9,remain:1.5,next:.45,damage:z.damage*.16,id:g.n++});
 }
 g.traps=g.traps.filter(z=>!z.dead).slice(-32);
}
function flowerBurst(x,y,r,damage,weapon){
 g.effects.push({kind:'flowerBurst',spell:weapon,x,y,r,awakened:true,life:.48,max:.48});
 for(const e of g.enemies)if(!e.dead&&distance(e.x,e.y,x,y)<=r+e.r)deal(e,damage,weapon,{critAllowed:false});
}
function bloomPetalVolley(z){
 const sharedHits=new Set();
 g.pendingShots??=[];
 for(let i=0;i<6;i++){const a=i*TAU/6;g.pendingShots.push({kind:'bloomPetal',weapon:'bloom',x:z.x,y:z.y,vx:Math.cos(a)*5.6,vy:Math.sin(a)*5.6,speed:5.6,r:.18,life:.85,damage:z.damage*.70,hit:new Set(),sharedHits,trail:[],awakened:true,awakeningStage:2,dead:false});}
}
function updateZones(dt){
 for(const z of g.zones){
  z.remain-=dt;
  if(z.kind==='seedBud'){
   if(z.remain<=0&&!z.finished){
    const rule=TAILSPELL_SEED_BLOOM,metrics=g.metrics.seedGarden??={casts:0,blooms:0,hitVolleys:0,targets:0,primaryHits:0},cue=z.cue??={played:false,hit:false};
    z.finished=true;metrics.blooms++;
    g.effects.push({kind:'flowerBurst',spell:'seed',garden:true,x:z.x,y:z.y,r:z.r,awakened:true,life:rule.burstLife,max:rule.burstLife});
    if(!cue.played){cue.played=true;playSound('flowerBloom');}
    const eligible=enemy=>!enemy.dead&&!enemy.retreat&&!z.hit.has(enemy.id)&&distance(enemy.x,enemy.y,z.x,z.y)<=z.r+enemy.r;
    const numberTarget=g.enemies.find(enemy=>z.primary?.has(enemy.id)&&eligible(enemy))||g.enemies.find(eligible);
    for(const enemy of g.enemies){
     if(enemy.dead||enemy.retreat||z.hit.has(enemy.id)||distance(enemy.x,enemy.y,z.x,z.y)>z.r+enemy.r)continue;
     const primary=!z.primary||z.primary.has(enemy.id)||distance(enemy.x,enemy.y,z.x,z.y)<=z.r*.38;
     z.hit.add(enemy.id);const actual=deal(enemy,primary?z.damage:z.splashDamage,'seed',{critAllowed:true,emphasis:primary?'flower':null,hideNumber:enemy!==numberTarget});
     if(actual>0){metrics.targets++;if(primary)metrics.primaryHits++;if(!cue.hit){cue.hit=true;metrics.hitVolleys++;}
      const center=distance(enemy.x,enemy.y,z.x,z.y)<.06;
      knock(enemy,center?atan(g.player.x,g.player.y,enemy.x,enemy.y):atan(z.x,z.y,enemy.x,enemy.y),rule.knockback);
     }
    }
   }
   continue;
  }
  if(z.remain<=0){
   if(z.stage===2&&!z.finished){z.finished=true;if(z.kind==='bloom')flowerBurst(z.x,z.y,z.r*1.10,z.damage*.60,'bloom');else if(z.kind==='comet'&&z.weapon==='comet')flowerBurst(z.x,z.y,z.r,z.impactPower*.20,'comet');}
   continue;
  }z.next-=dt;
  if(z.kind==='bloom'&&z.stage===2&&!z.petalsFired&&z.remain<=2.4){z.petalsFired=true;bloomPetalVolley(z);}
  if(z.kind==='bloom'&&z.petal&&distance(z.x,z.y,g.player.x,g.player.y)<=z.r&&g.worldClock>=(g.bloomHealReadyAt||0)){
   z.petal=false;g.bloomHealReadyAt=g.worldClock+4;
   const p=g.player;healPlayer(p.maxHp*(z.stage===2?.03*(1+passiveValue('honeypouch')+gearValue('healing')):.02*(1+gearValue('healing'))));g.effects.push({kind:'healingPickup',x:p.x,y:p.y,life:.6,max:.6});
  }
  if(z.next>0)continue;const rate=z.kind==='flowerTrail'?clockMult('seed')*rageRate()*moveCastRate():1;z.next+=.50/rate;
  let flowerHit=false;
  for(const e of g.enemies){
   if(e.dead||distance(e.x,e.y,z.x,z.y)>z.r+e.r)continue;
   const gate=z.kind==='bloom'?'lastBloomTick':z.kind==='flowerTrail'?'lastFlowerTick':'lastCometTick';
   if(g.worldClock-(e[gate]??-100)<.48/rate)continue;e[gate]=g.worldClock;
   if(deal(e,z.damage,z.weapon||'bloom',{critAllowed:false})>0&&z.kind==='flowerTrail')flowerHit=true;
  }
  if(flowerHit&&g.worldClock>=(z.bloomFlashAt||0)&&g.effects.length<90){z.bloomFlashAt=g.worldClock+.65;g.effects.push({kind:'flowerBurst',spell:'seed',garden:true,trail:true,x:z.x,y:z.y,r:z.r*.72,life:.36,max:.36});}
 }
 g.zones=g.zones.filter(z=>z.remain>0);
}
function pullGemToNemo(gem,p,dt){
 const dx=p.x-gem.x,dy=p.y+NEMO_HURT_Y-gem.y,gap=Math.hypot(dx,dy);
 const contact=p.r+gem.r;
 const remaining=gap-contact;
 if(remaining<=0){collect(gem);return;}
 const targetSpeed=clamp(12+gap*1.6,16,92);
 gem.pullSpeed+=(targetSpeed-gem.pullSpeed)*(-Math.expm1(-7*dt));
 const step=Math.min(remaining,gem.pullSpeed*dt);
 gem.pullDX=dx/gap;
 gem.pullDY=dy/gap;
 gem.x+=gem.pullDX*step;
 gem.y+=gem.pullDY*step;
 if(step>=remaining)collect(gem);
}
function updateLoot(dt){
 const p=g.player;
 // Resolve items first so a magnet can pull even gems inside the normal pickup radius.
 for(const item of g.loot){
  if(item.dead||item.kind==='xp')continue;
  item.ttl-=dt;item.phase+=dt*4;
  if(distance(p.x,p.y,item.x,item.y)<=p.r+item.r)collect(item);
  if(screen!=='playing'){g.loot=g.loot.filter(item=>!item.dead&&item.ttl>0);return;}
 }
 const rad=p.pickup*(1+passiveValue('magnet')+gearValue('magnet')+.45*(g.blessings?.gather||0))*(combatRecovering()?TAILSPELL_BATTLE_FLOW.pickupBoost:1);
 for(const gem of g.loot){
  if(gem.dead||gem.kind!=='xp')continue;
  if(gem.pullSpeed!=null){pullGemToNemo(gem,p,dt);continue;}
  gem.ttl-=dt;
  const gap=distance(p.x,p.y,gem.x,gem.y);
  if(gap>rad)continue;
  if(g.effects.length<160){
   const travel=clamp(gap/35,.085,.20);
   g.effects.push({kind:'xpSwoosh',x:gem.x,y:gem.y,ex:p.x,ey:p.y,xp:gem.xp,life:travel,max:travel});
  }
  collect(gem);
 }
 g.loot=g.loot.filter(item=>!item.dead&&item.ttl>0);
}
function updateBellEchoes(dt){
 for(const echo of g.bellEchoes){
  echo.remaining-=dt;
  if(echo.remaining>0)continue;
  const {x,y,r,damage}=echo;
  g.effects.push({kind:'bellWave',echo:true,x,y,r,life:.72,max:.72});
  for(const e of g.enemies){
   if(!e.dead&&distance(e.x,e.y,x,y)<=r+e.r)deal(e,damage,'bell',{critAllowed:false});
  }
 }
 g.bellEchoes=g.bellEchoes.filter(echo=>echo.remaining>0);
}
function updateWorldEffects(dt){if(!g||g.done||screen!=='playing')return;const run=g;updateScheduledEvents(dt);if(g!==run||g.done||screen!=='playing')return;if(g.bellEchoes.length)updateBellEchoes(dt);for(const a of g.effects)a.life-=dt;g.effects=g.effects.filter(a=>a.life>0).slice(-100);
 for(const a of g.particles){a.x+=a.vx*dt;a.y+=a.vy*dt;a.vx*=.97;a.vy*=.97;a.life-=dt;}g.particles=g.particles.filter(a=>a.life>0);
 for(const a of g.numbers){a.ttl-=dt;a.y-=dt*.9;}g.numbers=g.numbers.filter(a=>a.ttl>0);}
function terrainAt(x,y,r){return NEMO_PURSUIT.terrainAt(g?.map?.landmarks??LANDMARKS,x,y,r);}
function blockedByTerrain(x,y,r){return !!terrainAt(x,y,r);}
function blockedByTree(x,y,r){
 if(blockedByTerrain(x,y,r))return true;
 for(const tree of g?.treeDecor||[]){
  if(tree.solid===false)continue;
  const scale=tree.s??1,tx=tree.x,ty=tree.y+(tree.ry?0:.16*scale),rx=(tree.rx??.43*scale)+r*.70,ry=(tree.ry??.29*scale)+r*.72;
  if(Math.abs(x-tx)>rx||Math.abs(y-ty)>ry)continue;
  if(((x-tx)/rx)**2+((y-ty)/ry)**2<1)return true;
 }
 return false;
}
function updateMovement(dt){
 const p=g.player,usingTouch=touch.active;
 const dx=usingTouch?touch.x:Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 const dy=usingTouch?touch.y:Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
 const norm=len(dx,dy),oldX=p.x,oldY=p.y;
 p.castTimer=Math.max(0,p.castTimer-dt);
 p.cannonRecoil=Math.max(0,(p.cannonRecoil||0)-dt);
 p.hurtTimer=Math.max(0,(p.hurtTimer||0)-dt);
 p.facingHold=Math.max(0,(p.facingHold||0)-dt);
 const input=Math.max(1,norm),targetX=dx/input,targetY=dy/input;
 const blend=-Math.expm1(-(norm>.08?36:48)*dt);
 if(!usingTouch&&norm){
  // Ease speed along the newly pressed direction without carrying sideways momentum.
  const forward=clamp(p.moveX*targetX+p.moveY*targetY,0,1);
  const speed=forward+(1-forward)*blend;
  p.moveX=targetX*speed;p.moveY=targetY*speed;
 }else{
  p.moveX+=(targetX-p.moveX)*blend;p.moveY+=(targetY-p.moveY)*blend;
  if(norm<=.08&&len(p.moveX,p.moveY)<.025)p.moveX=p.moveY=0;
 }
 const travel=p.speed*(1+scaledPassive('shoes')+.10*(g.blessings?.breeze||0))*dt;
 const nx=clamp(p.x+p.moveX*travel,p.r,DATA.world-p.r),ny=clamp(p.y+p.moveY*travel,p.r,DATA.world-p.r);
 if(!blockedByTree(nx,ny,p.r)){p.x=nx;p.y=ny;}
 else{
  const canX=nx!==p.x&&!blockedByTree(nx,p.y,p.r),canY=ny!==p.y&&!blockedByTree(p.x,ny,p.r);
  if(canX&&(!canY||Math.abs(nx-p.x)>Math.abs(ny-p.y)+1e-7))p.x=nx;
  else if(canY)p.y=ny;
 }
 const movedX=p.x-oldX,movedY=p.y-oldY,distanceMoved=len(movedX,movedY);
 p.velocityX=movedX/dt;p.velocityY=movedY/dt;
 p.moving=distanceMoved>p.speed*dt*.12;
 if(!p.moving)p.slideTime=0;
 if(p.moving){
  const moveAngle=Math.atan2(movedY,movedX);
  const inputDirection=faceFromAngle(Math.atan2(dy,dx));
  const sliding=norm>.08&&inputDirection.includes('-')&&(!movedX||!movedY);
  p.slideTime=sliding?(p.slideTime||0)+dt:0;
  if(sliding&&p.slideTime<.10)p.direction=inputDirection;
  else if(!usingTouch||!norm)p.direction=faceFromAngle(moveAngle);
  else{
   const angle=moveAngle,heading=DIRECTIONS.indexOf(p.direction)*Math.PI/4;
   const difference=Math.atan2(Math.sin(angle-heading),Math.cos(angle-heading));
   if(Math.abs(difference)>Math.PI*.147)p.direction=faceFromAngle(angle);
  }
  if(Math.abs(movedX)>1e-6)p.face=movedX>0?1:-1;
  p.facingHold=.16;
  p.stepDistance=(p.stepDistance+distanceMoved)%(2*NEMO_STRIDE);
 }
 const stride=p.moving?Math.sin(Math.PI*p.stepDistance/NEMO_STRIDE)**2:0;
 p.gait+=(stride-p.gait)*(-Math.expm1(-22*dt));
 g.camera=calcCamera();
}
function updateEncounters(dt){
 updateBossEncounter(dt);
 updateCombatRecovery();
 if(!g.stage)updateForestEncounter();
 else if(g.t>=g.stage.frenzyAt&&!g.rushFired.campaignFrenzy&&!combatRecovering()){
  g.rushFired.campaignFrenzy=true;
  if(!g.boss){
   g.frenzyStarts=g.worldClock+1.2;
   g.frenzyUntil=g.frenzyStarts+g.stage.frenzyDuration;
   showToast(`광폭화의 밤 · ${g.stage.frenzyDuration}초`,3);
  }
 }
 const row=spawnRow();
 const pace=wavePace();
 const time=g.stage?Math.min(g.t,g.stage.bossAt):g.t;
 const modeInterval=(g.stage?1:.88)/1.08;
 const baseInterval=Math.max(.48,row[2]*pace.interval*modeInterval/(1+Math.min(30,time/60)*.010));
 const spacing=[.86,.82,1.12,1.20];
 let interval=Math.max(.45,baseInterval*spacing[g.waveIndex%spacing.length]);
 g.spawnClock+=dt;
 let waves=0;
 while(g.spawnClock>=interval&&waves<3){
  g.spawnClock-=interval;spawnGroup(pace);waves++;
  interval=Math.max(.45,baseInterval*spacing[g.waveIndex%spacing.length]);
 }
 if(waves===3)g.spawnClock=Math.min(g.spawnClock,interval);
 const bossTimes=g.stage?.bossTimes;
 for(const [at,key] of (bossTimes?[[bossTimes[0]+45,'first'],[bossTimes[1]+45,'second']]:[[270,'first'],[420,'second']])){
  if(g.t>=at&&!g.milestones[key]){g.milestones[key]=true;openForestChoice(key);return false;}
 }
 const rushes=bossTimes?[[bossTimes[0]-34,'trailRush',10],[bossTimes[1]-42,'groveRush',12],[bossTimes[1]+38,'ridgeRush',14]]
  :[[305,'sporeRush',14],[440,'finalRush',17]];
 for(const [at,key,duration] of rushes){
  if(g.t<at||g.rushFired[key])continue;
  g.rushFired[key]=true;
  if((g.stage&&g.boss)||combatRecovering())continue;
  g.rushUntil=g.t+duration;
  showToast(g.stage?'⚠ 몬스터 무리가 다가오고 있어!':'⚠ 숲의 괴물들이 몰려오고 있어!');
 }
 const lateWave=Math.floor(Math.max(0,g.t-480)/90);
 if(!g.stage&&lateWave>(g.lateWave||0)){g.lateWave=lateWave;if(!combatRecovering()){g.rushUntil=g.t+20;showToast('🌑 숲이 더욱 위험해졌어! 살아남아!');}}
 if(!g.stage&&g.t>=MASTERY_AT&&!g.milestones.mastery){
  g.milestones.mastery=true;
  // Legacy mastery was removed; elapsed survival time grants no hidden upgrade.
 }
 const full=Math.floor((g.stage?Math.min(g.t,g.stage.bossAt):g.t)/60);if(full>g.achievedMinutes){g.achievedMinutes=full;checkpointAchievements();}
 return true;
}
function update(dt){
 if(!g||screen!=='playing'||g.done)return;
 if(Date.now()>=g.missionResetAt)checkpointAchievements();
 const p=g.player;
 const frozen=timeIsSealed();
 g.worldClock+=dt;if(!frozen)g.t+=dt;
 p.invuln=Math.max(0,p.invuln-dt);
 updateEquipment();updateMovement(dt);
 if(!frozen&&!updateEncounters(dt))return;
 for(const id of Object.keys(g.weapons)){
  if(id==='orbit'||id==='vortex'||(id==='book'&&g.bookFamiliar))continue;
  const w=g.weapons[id];w.clock-=dt*rageRate()*moveCastRate();
  if(w.clock<=0){if(fireWeapon(id))w.clock=cooldown(id);else w.clock=0;}
 }
 if(!frozen){
  updateMonsters(dt);
 }
 if(screen!=='playing')return;
 updateShots(dt,!frozen);if(screen!=='playing')return;
 updateBookFamiliar(dt);if(screen!=='playing')return;
 updateOrbit(dt);if(screen!=='playing')return;
 updateVortex(dt);updateTraps(dt);if(screen!=='playing')return;
 updateZones(dt);if(screen!=='playing')return;
 updateLoot(dt);if(screen!=='playing')return;
 updateWorldEffects(dt);
 g.enemies=g.enemies.filter(e=>!e.dead);
 if(g.worldClock-g.lastSample>=1){
  g.lastSample=g.worldClock;g.metrics.aliveByMinute.push([Math.floor(g.t),g.enemies.length]);
  if(g.metrics.aliveByMinute.length>800)g.metrics.aliveByMinute.shift();
 }
 maybeCards();updateHUD();
}
function renderWeaponReport(run){
 const {weaponDamage,weaponKills}=run.metrics;
 const ids=new Set([...Object.keys(run.weapons),...Object.keys(weaponDamage),...Object.keys(weaponKills)]);
 const rows=Array.from(ids,id=>({id,damage:weaponDamage[id]||0,kills:weaponKills[id]||0})).sort((a,b)=>b.damage-a.damage);
 const total=rows.reduce((sum,row)=>sum+row.damage,0);
 const extra=run.totalKills-rows.reduce((sum,row)=>sum+row.kills,0);
 // Allocate the remaining tenths to the largest remainders so displayed shares sum to 100%.
 for(const row of rows){
  row.exact=total?1000*row.damage/total:0;
  row.tenths=Math.floor(row.exact);
 }
 const missing=total?1000-rows.reduce((sum,row)=>sum+row.tenths,0):0;
 for(const row of [...rows].sort((a,b)=>(b.exact-b.tenths)-(a.exact-a.tenths)).slice(0,missing))row.tenths++;
 $('weapon-report').innerHTML='<h3 id="weapon-report-title">무기별 기여도</h3>'+
  '<div class="damage-head"><span>무기</span><span>처치</span><span>피해 비중</span></div>'+
  rows.map(({id,damage,kills,tenths})=>{
   const weapon=W[id],share=tenths/10;
   return `<div class="damage-row">
    <strong>${weapon?skillIcon(id,weapon.icon):''}${weapon?.name??'기타 피해'}</strong>
    <span>${kills.toLocaleString('ko-KR')}마리</span><b>${share}%</b>
    <div class="damage-track" aria-hidden="true"><i style="width:${total?100*damage/total:0}%"></i></div>
   </div>`;
  }).join('')+(extra>0?'<small>무기 외 처치 '+extra.toLocaleString('ko-KR')+'마리</small>':'');
}
function finish(victory){
 if(!g||g.done)return;
 g.done=true;
 const stage=g.stage;
 if(!stage&&!g.debugUsed)saveRunRecord(false);
 const cleared=!!(stage&&victory);
 playSound(cleared?'clear':'end');
 const pickupGold=g.gold,adventureGold=runGold();
 g.gold=adventureGold+(stage&&!g.debugUsed?stageReward(cleared):0);
 saved.gold+=g.gold;checkpointAchievements();persist();setScreen('result');renderStageRecipeRewards();
 saveCombatReport(cleared?'clear':g.player.hp<=0?'defeat':'exit');
 const rate=g.earnedXP?Math.round(100*g.totalXP/g.earnedXP):0;
 $('result-title').textContent=(cleared?'승리':g.player.hp<=0?'패배':'모험 종료')+(stage?' · 스테이지 '+stage.id:' · 무한 생존');
 if(cleared)successCheck($('result-title'));
 if(cleared&&g.stageResult?.first)rewardBurst();
 $('result-desc').textContent=stage?(cleared&&stage.id===STAGES.length?'모든 지역의 스테이지를 클리어했어요.':stage.name):'숲에서 모은 골드와 생존 기록을 확인하세요.';
 const next=$('next-stage');
 next.classList.toggle('hidden',!cleared||stage.id>=STAGES.length||!!g.debugUsed);
 $('result-rank-btn').classList.toggle('hidden',!!stage);
 $('result-stage-map').hidden=!stage;
 $('result').querySelector('.big-board').scrollTop=0;
 const records=$('result').querySelector('.result-records');
 if(records)records.scrollTop=0;
 $('retry').classList.toggle('primary',next.classList.contains('hidden'));
 $('result-time').textContent=fmt(g.t);
 const money=$('result-money'),amount=g.gold;
 money.textContent=`+${amount.toLocaleString('ko-KR')} G`;
 if(amount>0&&!reducedMotion.matches&&money.ownerDocument){
  const run=g,start=performance.now();
  const count=now=>{
   if(screen!=='result'||g!==run)return;
   const t=clamp((now-start)/520,0,1);
   money.textContent='+'+Math.round(amount*(1-(1-t)**3)).toLocaleString('ko-KR')+' G';
   if(t<1)requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
 }
 renderWeaponReport(g);
 const a=[[stage?'탐험 지역':'최종 위험도',stage?.chapter??difficulty().label],['레벨','Lv.'+g.player.level],
 ['처치 수',g.totalKills.toLocaleString('ko-KR')+'마리'],['총 피해',Math.round(g.totalDamage).toLocaleString('ko-KR')],
 ['보석 회수율',rate+'%'],['피격',g.hitCount+'회'],['첫 개화',Object.keys(g.metrics.bloomAt||{}).length?fmt(Math.min(...Object.values(g.metrics.bloomAt))):'없음'],
 ['첫 각성',Object.keys(g.metrics.awakeningAt||{}).length?fmt(Math.min(...Object.values(g.metrics.awakeningAt))):'없음']];
 if(g.metrics.lastHit)a.push([g.player.hp<=0?'마지막 피해':'최근 피격',g.metrics.lastHit.reason]);
 a.unshift(['수집 골드',pickupGold.toLocaleString('ko-KR')+' G'],['생존 보상',(adventureGold-pickupGold).toLocaleString('ko-KR')+' G']);
 if(g.stageResult&&cleared){
  const r=g.stageResult;
  a.push(['이번 훈장',[1,2,4].map((bit,index)=>(r.medals&bit?'✦ ':'◇ ')+['완주','신속','도전'][index]).join(' · ')],['완주 보상',r.clearGold+' G']);
  if(r.medalGold)a.push(['새 훈장 보너스',r.medalGold+' G']);
  if(r.chapterGold)a.push(['지역 완주 보너스',r.chapterGold+' G']);
  if(r.tickets)a.push(['캡슐 교환권','+'+r.tickets+'장']);
 }
 $('result-grid').innerHTML=a.map(([k,v])=>`<div class="result-stat"><small>${k}</small><b>${v}</b></div>`).join('');
 fitInfoPanel(records);
 updateHUD();
}
let shownLoadout='',shownPassives='';
const lastCounterPop=new WeakMap();
function hudText(id,value){
 const el=$(id);
 if(el.textContent===value)return;
 const increase=Number(value)>Number(el.textContent);
 el.textContent=value;
 if(!increase||!['gold-hud','kills-hud'].includes(id)||screen!=='playing'||reducedMotion.matches||!el.animate)return;
 const now=performance.now();
 if(now-(lastCounterPop.get(el)??-Infinity)<240)return;
 lastCounterPop.set(el,now);
 el.animate([{transform:'scale(1)'},{transform:'scale(1.22)',offset:.35},{transform:'scale(1)'}],{duration:196,easing:'ease-out'});
}
function hudData(el,key,value){
 const text=String(value);
 if(el.dataset[key]!==text)el.dataset[key]=text;
}
function hudFill(id,ratio){
 const fill=$(id),width=Math.round(clamp(ratio,0,1)*1000)/10+'%';
 if(fill.style.width!==width)fill.style.width=width;
}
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
 // Paint scenery first, then depth-sort characters within their own layer.
 actors.sort((a,b)=>Number(!!(a.enemy||a.player))-Number(!!(b.enemy||b.player))||a.y-b.y);
 for(const actor of actors){
  if(actor.scenePart)NEMO_FOREST_SCENE.drawPart(ctx,sprites[actor.scenePart.frame.sheet],actor.scenePart);
  else if(actor.prop)drawWorldProp(actor.prop,g.player);
  else if(actor.enemy)drawEnemy(actor.enemy);
  else drawPlayer(actor.player);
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
  const z=g.numbers[i],half=String(z.text).length*(z.emphasis?.22:.19)+.15;
  let x=z.x,y=z.y,k=0;
  while(placed.some(p=>Math.abs(p.x-x)<p.half+half&&Math.abs(p.y-y)<.79)&&k<8){
   k++;x=z.x+(k%3-1)*1.32;y=z.y-Math.floor(k/3)*.84;
  }
  if(k===8&&placed.some(p=>Math.abs(p.x-x)<p.half+half&&Math.abs(p.y-y)<.79))continue;
  placed.push({x,y,half});
  ctx.save();ctx.globalAlpha=clamp(z.ttl/.69,0,1);ctx.font=z.emphasis?'400 .64px Jua, Malgun Gothic, sans-serif':'400 .53px Jua, Malgun Gothic, sans-serif';ctx.textAlign='center';ctx.lineWidth=z.emphasis?.17:.14;ctx.lineJoin='round';ctx.strokeStyle='#2e1a2b';ctx.strokeText(z.text,x,y);ctx.fillStyle=z.color;ctx.fillText(z.text,x,y);ctx.restore();}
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
