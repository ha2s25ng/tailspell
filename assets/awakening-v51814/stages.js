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
  star:'별의 개수가 늘어나고 더 많은 적을 관통합니다.',cannon:'공이 여러 적에게 튕기며 넓은 발바닥 폭발을 일으킵니다.',
  orbit:'별꽃이 두 겹으로 번져 주변을 연달아 공격합니다.',moon:'돌아오는 원반이 더 넓고 강해집니다.',
  bubble:'더 많은 작은 방울이 갈라져 강하게 폭발합니다.',bloom:'꽃밭이 사라질 때 꽃잎이 퍼지고 치유 꽃잎도 강해집니다.',
  cloud:'번개가 더 많은 적에게 이어지고 첫 대상에게 한 번 더 떨어집니다.',ribbon:'교차 리본을 휘두르고 주기적으로 치명타 매듭을 터뜨립니다.',
  book:'금빛 비행기가 더 많은 적에게 연쇄하고 한 적에게도 보조 비행기를 더 보냅니다.',comet:'잔불이 강해지고 사라질 때 별불이 한 번 더 터집니다.',
  frost:'서리꽃 파열이 주변까지 퍼져 공격하고 보스에게도 강한 추가 피해를 줍니다.',vortex:'중심의 적을 더 강하게 공격하고 퍼지는 파동이 일반 적을 가볍게 밀칩니다.',
  seed:'덫이 터질 때 가까운 꽃길에서도 꽃잎 폭발이 일어납니다.',bell:'종이 두 번 울리며 더 많은 탄환을 지웁니다.',
  feather:'나가는 깃털도 다른 적에게 이어지고 돌아오는 공격이 강해집니다.'
 };
 function stage(weapon){return weapon?.awakened?2:weapon?.lv>=7?1:0;}
 // Persistent power jumps belong to the weapon stage, never the enemy curve.
 const power=Object.freeze(Object.fromEntries(Object.entries({
  star:[1.16,1.50],cannon:[1.16,1.50],orbit:[1.18,1.55],moon:[1.16,1.50],
  bubble:[1.16,1.50],bloom:[1.16,1.50],cloud:[1.16,1.50],ribbon:[1.16,1.50],
  book:[1.16,1.50],comet:[1.18,1.55],frost:[1.20,1.60],vortex:[1.18,1.55],
  seed:[1.20,1.60],bell:[1.12,1.40],feather:[1.16,1.50]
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
