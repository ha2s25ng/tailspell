"""Isolated browser review of the real survival art and planted flower attack."""
import functools
import json
import threading
from pathlib import Path
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import mobile_ui_qa as ui

ui.HOOK=ui.HOOK.replace('window.__MOBILE_QA={','''window.__MOBILE_QA={
 draw,spawn,fireWeapon,updateZones,updateTraps,updateWorldEffects,updateMonster,
 startSurvivalHorde,updateSurvivalHorde,updateForestEncounter,TAILSPELL_SURVIVAL_ENCOUNTERS,
 atlasReady(id){const im=loadCampaignCreature(id);return im.complete&&im.naturalWidth>0},
 review(){begin();g.debugUsed=true;g.player.invuln=1e9;g.player.crit=-1;g.enemies=[];g.zones=[];g.effects=[];g.traps=[];g.nextForestEvent=1e9;setScreen('combat-review')},
''')
ROOT=ui.ROOT
OUT=ROOT.parent/'combat-review-v51834'

def run():
 OUT.mkdir(exist_ok=True)
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(ui.Server,directory=str(ROOT)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_port}/'
 results=[]
 with sync_playwright() as pw:
  chrome=Path(r'C:\Program Files\Google\Chrome\Application\chrome.exe')
  browser=pw.chromium.launch(**({'executable_path':str(chrome)} if chrome.exists() else {}))
  for name,width,height,touch in [('desktop',1280,720,False),('phone',390,844,True)]:
   context=browser.new_context(viewport={'width':width,'height':height},is_mobile=touch,has_touch=touch,device_scale_factor=1)
   context.route('**/*',lambda r:r.continue_() if r.request.url.startswith((url,'data:','https://fonts.')) else r.abort())
   page=context.new_page();errors=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(url,wait_until='load',timeout=30000)
   page.locator('#nemo-name-input').fill('전투테스트');page.locator('.nemo-name-continue').click()
   for band in range(1,6):
    art=page.evaluate('''index=>{const q=window.__MOBILE_QA;q.review();const g=q.g,p=g.player,b=q.TAILSPELL_SURVIVAL_ENCOUNTERS.bands[index];g.t=b.at+50;g.worldClock=g.t;
     const ids=Object.keys(b.weights);for(let i=0;i<18;i++){const id=ids[i%ids.length],e=q.spawn(id,{x:p.x-5+(i%6)*1.9,y:p.y-3+Math.floor(i/6)*2.3});e.gait=.8;e.stride=(i%4)/4;e.moveDirection='down';}
     q.updateForestEncounter();q.updateHUD();q.draw();return [...new Set(g.enemies.map(e=>e.swarmArt).filter(Boolean))];}''',band)
    for ident in art:page.wait_for_function('id=>window.__MOBILE_QA.atlasReady(id)',arg=ident)
    page.evaluate('window.__MOBILE_QA.draw()')
    page.screenshot(path=str(OUT/f'{name}-roster-{band}.png'))
    results.append({'case':name,'band':band,'art':art,'errors':errors[:]})
   page.evaluate('''()=>{const q=window.__MOBILE_QA;q.review();const g=q.g,p=g.player;g.weapons={seed:{lv:7,up:[0,0,0],evo:null,clock:0,awakened:q.AWAKENING_RECIPES.find(r=>r.weapon==='seed').id}};g.passives={};
    for(const [dx,dy] of [[2,-2],[4,0],[1,3]])for(let i=0;i<3;i++){const e=q.spawn('green',{x:p.x+dx+i*.25,y:p.y+dy});e.hp=e.maxHp=1e6;}
    q.fireWeapon('seed');q.updateZones(.4);q.updateHUD();q.draw();}''')
   page.screenshot(path=str(OUT/f'{name}-seed-buds.png'))
   result=page.evaluate('''()=>{const q=window.__MOBILE_QA;q.setScreen('playing');q.updateZones(.31);q.setScreen('combat-review');q.draw();return {hits:q.g.enemies.filter(e=>e.hp<1e6).length,flowers:q.g.effects.filter(e=>e.kind==='flowerBurst').length}}''')
   assert result['hits']>0 and result['flowers']>=1,result
   page.screenshot(path=str(OUT/f'{name}-seed-bloom.png'))
   results.append({'case':name,'garden':result,'errors':errors[:]})
   result=page.evaluate('''()=>{const q=window.__MOBILE_QA;q.review();const g=q.g;g.t=700;g.bossRestUntil=0;q.startSurvivalHorde('flank');
    for(let n=0;n<420;n++){g.t+=1/60;g.worldClock+=1/60;q.updateSurvivalHorde();for(const e of g.enemies)q.updateMonster(e,1/60);}
    q.updateHUD();q.draw();return {members:g.enemies.length,alive:g.enemies.every(e=>!e.dead),bullets:g.enemyShots.length};}''')
   assert 0<result['members']<=24 and result['bullets']==0,result
   page.screenshot(path=str(OUT/f'{name}-horde.png'))
   results.append({'case':name,'horde':result,'errors':errors[:]})
   assert not errors,errors
   context.close()
  browser.close()
 server.shutdown()
 (OUT/'report.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
 print(json.dumps({'screens':16,'errors':sum(len(r['errors']) for r in results),'out':str(OUT)},ensure_ascii=False),flush=True)

if __name__=='__main__':run()
