'use strict';

// Load the actual repository scripts in a VM. Only browser startup is omitted;
// test hooks exist in this VM and are never written into the deployed game.
// Canvas/DOM stubs support engine execution, not layout or input verification.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const ROOT = path.resolve(__dirname, '../..');
const ENGINE_MARKER = 'const $ = id => document.getElementById(id)';
const STARTUP_MARKER = 'rankWire();renderMenu();syncFullscreen();setScreen';
const TEST_EXPORTS = `
// Animation timing is browser-tested; wallet transactions run without fake pending timers.
NEMO_CAPSULE.dispense=async()=>NEMO_CAPSULE.ready();NEMO_CAPSULE.reveal=async()=>{};
globalThis.__logicGame = {
  TAILSPELL_SEED_BLOOM,GAME_SOUNDS,
  TAILSPELL_BATTLE_FLOW,TAILSPELL_COMBAT_REPORTS,combatRecovering,startCombatRecovery,updateCombatRecovery,wavePace,updateSwarmSupport,updateSwarmMonster,saveCombatReport,combatHitLabel,sampleRenderPerformance,openSaveTransfer,
  TAILSPELL_SURVIVAL_ENCOUNTERS,updateForestEncounter,startSurvivalHorde,updateSurvivalHorde,survivalHordePoint,spawnRow,spawnPoint,visible,MD,
  vortexSatellites,drawWeaponFields,
  openDrawCapsule,setDrawMode,openLuckyDraw,drawQuote,drawModel,TAILSPELL_EQUIPMENT_BOX,
  setEnhanceRandom:fn=>{gearEnhancementRandom=fn;},updateSchool,buySchool,finishGearForge,gearSurging,gearProcRank,
  TAILSPELL_EQUIPMENT,TAILSPELL_EQUIPMENT_VIEW,openEquipment,closeEquipment,changeEquipment,renderEquipment,updateEquipment,equipmentHit,healPlayer,healingMultiplier,gearValue,hasGear,
  checkpointAchievements,openAchievements,closeAchievements,claimAchievements,renderAchievements,TAILSPELL_ACHIEVEMENTS,
  weaponStage,fullyAwakened,awakened,syncBloomWeapons,maybeCards,NEMO_AWAKENING_STAGES,spinSlotMachine,
  startSlotMachine,finishSlotMachine,continueSlotMachine,trySlotMachineDrop,TAILSPELL_SLOT,TAILSPELL_SLOT_DROPS,
  bossPhase, bossPressure, difficulty, NEMO_SURVIVAL_BOSSES, SURVIVAL_VISITORS, waveWeights, spawnGroup, campaignDashTravel, drawEnemy,
  rankMigrateLegacyNickname, rankNameBlocked, confirmNickname, rankPersist, rankUpload, nicknameConfirmed, get rankCfg(){return rankCfg;}, set rankCfg(value){rankCfg=value;}, claimStageRecipeRewards, renderStageRecipeRewards, NEMO_PURSUIT, chase, blockedByTerrain, NEMO_FOREST_SCENE_ART, AWAKENING_RECIPES, DATA, W, ASSET_DATA, RARE_CARDS, NEMO_STAGES:STAGES, NEMO_DRAW, NEMO_CAMPAIGN_PROGRESS, CAMPAIGN_MAPS, SURVIVAL_MAP, stageReward, renderStageChapter, buyLuckyDraw, updateDrawWallet, stageOpen, weaponAvailableForCharacter, blockedByTree, updateMovement, keys,
  begin, menu, pause, resume, setScreen, openCodex, closeCodex, update, finish,
  hasGrowth, makeGrowth, rollRareCard, rollCards, renderCards, selectCard, reroll, chooseEvo, weaponNumbers,
  parseImportedSave, normalizeSave, readSave, spawn,
  nextBossEncounter, bossCast, bossUpdate, updateBossEncounter, kill, collect, awardGold,
  albumReward, albumComplete, drawCostumes, COSTUMES, DRAW_PHOTOS, RARE_PICKUP_KINDS, getLevelNeed, rageActive, updateHUD,
  selectCharacter, activeCharacter, activeCostume, costumeForCharacter, fireWeapon, impactCannon, updateShots, weaponPower, cooldown, normalizeRankLoadout, NEMO_CHARACTERS,
  schedule, updateScheduledEvents, updateWorldEffects, updateZones, updateTraps, updateFlowerTrail, ringBell, explodeBubble, slow, statusReady, weaponReach, projectileCount,
  updateOrbit, orbitPosition, updateVortex, updateMonster, updateEndlessMonster, castEndlessAttack, updateCampaignMonster, drawBattle,
  setCodexCategory, selectCodexEntry, renderCodex, deal, renderEvo, drawProjectile, drawBookFamiliar, updateBookFamiliar, drawEffects, beam,
  updateLoot, clockMult, knownAwakeningRecipes, PASSIVE_LEVELS, PASSIVE_MAX_LEVEL, passiveValue, passiveOffer, radiusMult, wpCrit, damagePlayer, moveCastRate,
  get g() { return g; },
  get screen() { return screen; },
  get saved() { return saved; },
  set saved(value) { saved = value; }
};
})();
`;

function repositoryScripts() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const scripts = [];
  let index = 0;
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    index++;
    const source = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(match[1]);
    let code = match[2];
    let filename = `index.html:inline-${index}`;
    if (source) {
      const relative = (source[1] ?? source[2] ?? source[3]).split(/[?#]/)[0];
      const absolute = path.resolve(ROOT, relative);
      const within = path.relative(ROOT, absolute);
      if (/^[a-z]+:|^\//i.test(relative) || within.startsWith('..') || path.isAbsolute(within)) {
        throw new Error(`Logic tests require a repository-local script: ${relative}`);
      }
      filename = within;
      code = fs.readFileSync(absolute, 'utf8');
    }
    if (code.includes(ENGINE_MARKER)) {
      const startup = code.indexOf(STARTUP_MARKER);
      if (startup < 0 || code.indexOf(STARTUP_MARKER, startup + 1) >= 0) {
        throw new Error('Game startup marker changed; update the VM harness.');
      }
      scripts.push({ filename, code: code.slice(0, startup) + TEST_EXPORTS });
      // The later live-update script is unrelated to engine logic and must not run.
      return scripts;
    }
    scripts.push({ filename, code });
  }
  throw new Error('Game engine script was not found in index.html.');
}

function createHarness(seed = 0x4e454d4f, captureDraws = false, reduceMotion = false, initialSave = null) {
  const noop = () => {};
  const elements = new Map();
  function element(id = '') {
    if (elements.has(id)) return elements.get(id);
    const node = {
      id, hidden: false, disabled: false, dataset: {},
      style: { setProperty: noop, removeProperty: noop },
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      addEventListener: noop, setAttribute: noop, getAttribute: () => null,
      focus: noop, select: noop, scrollIntoView: noop, removeAttribute: noop,
      append: noop, appendChild: noop, replaceChildren: noop, click: noop,
      hasPointerCapture: () => false, releasePointerCapture: noop,
      contains: () => false, matches: () => false,
      querySelector: selector => element(`${id} ${selector}`), querySelectorAll: () => [],
      closest: selector => element(`closest ${selector}`),
      clientWidth: 1600, clientHeight: 900, offsetWidth: 100,
      clientLeft: 0, clientTop: 0, scrollTop: 0,
      value: '', checked: false, innerHTML: '', textContent: '',
      getBoundingClientRect: () => ({ left: 0, top: 0, right: 1600, bottom: 900, width: 1600, height: 900 }),
      getClientRects: () => [{}]
    };
    elements.set(id, node);
    return node;
  }
  const drawCalls = [], vectorCalls = [], imageLoads = [];
  const drawing = new Proxy({
    globalAlpha: 1,
    drawImage: (source, ...args) => { if (captureDraws) drawCalls.push({ src: source?.src, args }); },
    measureText: value => ({ width: String(value).length * 8 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop })
  }, {
    get: (target, key) => key in target ? target[key] : ['translate','rotate','scale','ellipse','arc','moveTo','lineTo','quadraticCurveTo','closePath','fill','stroke'].includes(key)
      ? (...args) => { if (captureDraws) vectorCalls.push({ kind:key, args, alpha:target.globalAlpha, fill:target.fillStyle, stroke:target.strokeStyle }); } : noop,
    set: (target, key, value) => { target[key] = value; return true; }
  });
  element('canvas').getContext = () => drawing;
  element('canvas').parentElement = element('app');
  const storage = new Map();
  if (initialSave) storage.set('nemo_strange_adventure_FULL_v1', JSON.stringify(initialSave));
  // The engine seeds its own RNG from Math.random. Keep reproductions stable.
  const math = Object.create(Math);
  let randomState = seed >>> 0;
  math.random = () => {
    randomState = (Math.imul(1664525, randomState) + 1013904223) >>> 0;
    return randomState / 4294967296;
  };
  const context = {
    console, Math: math, Date, JSON, Set, Map, Object, Array, Number, String, Boolean,
    RegExp, Infinity, Uint8ClampedArray, Float32Array, URL, URLSearchParams, Intl,
    AbortController, crypto: webcrypto,
    performance: { now: () => 0 }, devicePixelRatio: 1, innerWidth: 1600, innerHeight: 900,
    navigator: { userAgent: 'nemo-logic-test' }, location: { protocol: 'file:', href: 'file:///index.html' },
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    setInterval: () => 0, clearInterval: noop, setTimeout: () => 0, clearTimeout: noop,
    addEventListener: noop, matchMedia: query => ({ matches: reduceMotion && query.includes('prefers-reduced-motion'), addEventListener: noop }),
    ResizeObserver: class { observe() {} }, MutationObserver: class { observe() {} },
    Image: class {
      constructor() {
        this.complete = true;
        this.naturalWidth = this.naturalHeight = this.width = this.height = 1024;
      }
      set src(value) {
        this._src=value;
        imageLoads.push(value);
        if(value.includes('/wardrobe-v51837/')){this.naturalWidth=this.width=value.endsWith('-walk.svg')?384:768;this.naturalHeight=this.height=value.endsWith('-walk.svg')?480:768;}
        if(value.includes('/survival-v51834/creatures/')){
          const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'assets/survival-v51834/manifest.json'),'utf8'));
          const asset=manifest.files.find(item=>value.split('?')[0].endsWith('/'+item.file));
          if(asset){this.naturalWidth=this.width=asset.dimensions[0];this.naturalHeight=this.height=asset.dimensions[1];}
        }
        if(value.includes('/creature-storybook-v597/')){
          const png=fs.readFileSync(path.join(ROOT,value.split('?')[0]));
          this.naturalWidth=this.width=1+(png.readUInt32LE(21)&16383);this.naturalHeight=this.height=1+((png.readUInt32LE(21)>>>14)&16383);
        }
        if(value.includes('/forest-v5163/')||value.includes('/stage-v5186/')||value.includes('/scenery-v5188/')){
          const folder=value.includes('/scenery-v5188/')?'scenery-v5188':value.includes('/stage-v5186/')?'stage-v5186':'forest-v5163';
          const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'assets',folder,'manifest.json'),'utf8'));
          const asset=manifest.files.find(item=>value.endsWith('/'+item.file));
          if(asset){this.naturalWidth=this.width=asset.dimensions[0];this.naturalHeight=this.height=asset.dimensions[1];}
        }
        if(value.includes('/regions-v5150/arena-')){
          const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'assets/regions-v5150/arena-art-manifest.json'),'utf8'));
          const asset=manifest.files.find(item=>value.endsWith('/'+item.file));
          if(asset){this.naturalWidth=this.width=asset.dimensions[0];this.naturalHeight=this.height=asset.dimensions[1];}
        }
        if(value.includes('/storybook-v5140/')){
          const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'assets/storybook-v5140/manifest.json'),'utf8'));
          const asset=manifest.assets.find(item=>value.endsWith('/'+item.file));
          if(asset){this.naturalWidth=this.width=asset.width;this.naturalHeight=this.height=asset.height;}
        }
        if(value.includes('world-v51226-art/')&&value.includes('-walk.webp')){
          this.naturalWidth=this.width=1024;this.naturalHeight=this.height=256;
        }
      }
      get src(){return this._src;}
      addEventListener() {}
    },
    Path2D: class { constructor() { return new Proxy({}, { get: () => noop }); } },
    document: {
      getElementById: element, querySelector: selector => element(selector), querySelectorAll: () => [],
      createElement: tag => element(tag), documentElement: element('html'), body: element('body'),
      addEventListener: noop, hidden: false, visibilityState: 'visible'
    },
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key)
    },
    // No real fetch, browser storage, timers, or filesystem writes are exposed.
    fetch: async () => ({ ok: false, status: 503, json: async () => ({}), text: async () => '' })
  };
  context.window = context;
  context.document.activeElement = element('body');
  vm.createContext(context);
  for (const script of repositoryScripts()) {
    vm.runInContext(script.code, context, { filename: script.filename, timeout: 10000 });
  }
  if (!context.__logicGame) throw new Error('VM game hooks were not initialized.');
  return { setConfirmation:fn=>{context.confirm=fn;},game: context.__logicGame, storage, drawCalls, vectorCalls, imageLoads, element };
}

function runFrame(game) {
  if (game.screen === 'cards') game.selectCard(0);
  if (game.screen === 'evolution') game.chooseEvo(0);
  if (game.screen === 'playing') game.update(1 / 60);
}

module.exports = { createHarness, runFrame };
