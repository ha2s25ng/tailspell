(function(root){
 'use strict';
 const first={
  star:'별이 적을 관통하기 시작합니다.',cannon:'공이 다른 적에게 튀어 다시 폭발합니다.',
  orbit:'반복해서 적중하면 작은 별꽃이 피어납니다.',moon:'원반이 날아간 길을 되돌아오며 다시 공격합니다.',
  bubble:'큰 방울이 터지면 작은 방울이 갈라져 날아갑니다.',bloom:'꽃밭에 체력을 회복하는 꽃잎이 피어납니다.',
  cloud:'번개가 가까운 다른 적에게 이어집니다.',ribbon:'반대 방향으로 리본이 한 번 더 휘둘러집니다.',
  book:'종이비행기가 여러 적을 차례로 찾아갑니다.',comet:'유성이 떨어진 자리에 별빛 잔불이 남습니다.',
  frost:'반복 적중 시 서리꽃이 깨지고 일반 적이 잠시 얼어붙습니다.',vortex:'소용돌이가 주기적으로 더 넓게 퍼집니다.',
  seed:'씨앗 덫과 함께 걸어간 자리에 꽃길이 피어납니다.',bell:'종이 적을 밀어내고 가까운 탄환을 지웁니다.',
  feather:'돌아오는 깃털이 다른 적을 찾아 경로를 꺾습니다.'
 };
 const second={
  star:'네 개의 별이 피해 감소 없이 경로 위의 모든 적을 관통합니다.',cannon:'거대한 공이 세 번 튕기며 넓은 발바닥 폭발을 일으킵니다.',
  orbit:'별 여섯 개가 안팎 두 궤도에서 서로 반대로 회전합니다.',moon:'두 장의 원반이 갈라져 날아갔다가 돌아오며 적을 관통합니다.',
  bubble:'거대 방울이 터지면 작은 방울 여섯 개가 고리 모양으로 퍼집니다.',bloom:'꽃밭이 여섯 방향으로 꽃잎을 쏘아 보내 주변까지 공격합니다.',
  cloud:'구름 셋이 번갈아 벼락을 내리고 다른 적에게 번개를 잇습니다.',ribbon:'리본이 십자로 네 번 교차하며 주변 적을 공격합니다.',
  book:'다섯 대의 종이비행기가 편대를 펼친 뒤 적을 연쇄 추격합니다.',comet:'유성 다섯 개가 십자 모양으로 떨어져 별빛 잔불을 남깁니다.',
  frost:'수정이 부채꼴로 날아가 적중 즉시 서리꽃을 터뜨립니다.',vortex:'위성 소용돌이 두 개가 주변을 돌며 함께 공격합니다.',
  seed:'적 무리 아래에 꽃봉오리를 심고, 잠시 뒤 한꺼번에 만개합니다. 걸어간 꽃길도 유지됩니다.',bell:'종이 세 번 울릴수록 범위가 커지고 가까운 탄환을 지웁니다.',
  feather:'깃털이 앞뒤로 날개처럼 펼쳐졌다가 적을 찾아 돌아옵니다.'
 };
 function stage(weapon){return weapon?.awakened?2:weapon?.lv>=7?1:0;}
 // Persistent power jumps belong to the weapon stage, never the enemy curve.
 const power=Object.freeze(Object.fromEntries(Object.entries({
  star:[1.22,1.58],cannon:[1.22,1.58],orbit:[1.24,1.63],moon:[1.22,1.58],
  bubble:[1.22,1.58],bloom:[1.22,1.58],cloud:[1.22,1.58],ribbon:[1.22,1.58],
  book:[1.22,1.58],comet:[1.24,1.63],frost:[1.26,1.68],vortex:[1.24,1.63],
  seed:[1.26,1.68],bell:[1.18,1.48],feather:[1.22,1.58]
 }).map(([id,values])=>[id,Object.freeze(values)])));
 function damageScale(id,weapon){return power[id]?.[stage(weapon)-1]??1;}
 function castScale(weapon){return [1,1.04,1.10][stage(weapon)];}
 function syncFirst(run,recipes){
  const opened=[];
  for(const recipe of recipes){const w=run.weapons[recipe.weapon];if(!w||w.lv<7||w.bloomed)continue;w.bloomed=recipe.id;if(!w.awakened)opened.push(recipe.weapon);}
  return opened;
 }
 root.NEMO_AWAKENING_STAGES=Object.freeze({stage,syncFirst,damageScale,castScale,power,first:Object.freeze(first),second:Object.freeze(second),names:Object.freeze(['','개화','각성'])});
})(globalThis);
