"""Browser review of pursuit roles, bullet layering and readable combat results."""
import functools
import json
import threading
from pathlib import Path
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import combat_updates_v51834 as previous

ui=previous.ui
ui.HOOK=ui.HOOK.replace('draw,spawn,fireWeapon,','updateSwarmSupport,statusReady,startCombatRecovery,updateCombatRecovery,enemyBullet,draw,spawn,fireWeapon,')
OUT=ui.ROOT.parent/'combat-review-v51835'

def run():
 previous.OUT=OUT
 previous.run()
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(ui.Server,directory=str(ui.ROOT)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_port}/'
 results=[]
 with sync_playwright() as pw:
  chrome=Path(r'C:\Program Files\Google\Chrome\Application\chrome.exe')
  browser=pw.chromium.launch(**({'executable_path':str(chrome)} if chrome.exists() else {}))
  for name,width,height,touch in [('desktop',1280,720,False),('phone',390,844,True)]:
   context=browser.new_context(viewport={'width':width,'height':height},is_mobile=touch,has_touch=touch,device_scale_factor=1)
   context.route('**/*',lambda r:r.continue_() if r.request.url.startswith((url,'data:','https://fonts.')) else r.abort())
   page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(url,wait_until='load',timeout=30000)
   page.locator('#nemo-name-input').fill('전투검증');page.locator('.nemo-name-continue').click()
   result=page.evaluate('''()=>{const q=window.__MOBILE_QA;q.review();const g=q.g,p=g.player;g.t=200;g.worldClock=200;g.bossEncounters=1;
    for(let i=0;i<12;i++){const e=q.spawn('swarm-kelp',{x:p.x-3+i%4*1.8,y:p.y+2+Math.floor(i/4)*1.2});e.moveDirection='up';}
    q.updateSwarmSupport();p.invuln=0;q.updateHUD();q.draw();return {leaders:g.enemies.filter(e=>e.conductor).length,supported:g.enemies.filter(e=>e.supportSource).length};}''')
   assert result['leaders']==2 and result['supported']>0,result
   page.wait_for_function("window.__MOBILE_QA.atlasReady('kelp-spirit')")
   page.evaluate('window.__MOBILE_QA.draw()')
   page.screenshot(path=str(OUT/f'{name}-support-leaders.png'))
   page.evaluate('''()=>{const q=window.__MOBILE_QA,g=q.g,p=g.player;g.effects=[];g.enemyShots=[];for(let i=0;i<12;i++)g.effects.push({kind:'flowerBurst',spell:'seed',garden:true,x:p.x+(i%4-1.5)*.7,y:p.y+(Math.floor(i/4)-1)*.6,r:1.4,life:.40,max:.65});for(let i=0;i<7;i++)q.enemyBullet(p.x-2+i*.65,p.y-1.1,1,2,5,4,'검증 탄환','normal');q.draw();}''')
   page.screenshot(path=str(OUT/f'{name}-bullet-clarity.png'))
   page.evaluate('''()=>{const q=window.__MOBILE_QA,g=q.g;g.t=300;g.player.hp=0;g.metrics.bloomAt={star:155};g.metrics.awakeningAt={star:262};g.metrics.lastHit={reason:'서리뜀 토끼 무리 접촉',damage:12};q.finish(false);}''')
   page.screenshot(path=str(OUT/f'{name}-combat-result.png'))
   result['resultText']=page.locator('#result-grid').inner_text()
   assert '첫 개화' in result['resultText'] and '첫 각성' in result['resultText'] and '서리뜀 토끼' in result['resultText']
   assert not errors,errors
   results.append({'case':name,**result,'errors':errors})
   context.close()
  browser.close()
 server.shutdown()
 (OUT/'flow-report.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
 print(json.dumps({'additionalScreens':6,'errors':0,'out':str(OUT)},ensure_ascii=False),flush=True)

if __name__=='__main__':run()
