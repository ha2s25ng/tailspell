"""Responsive UI regression against isolated local saves and real browser engines.

No hooks are written to production HTML. Ranking requests stay on the test server.
Install tests/mobile-ui-requirements.txt and Playwright browsers, or use an
installed desktop Chrome. Run with --strict; --engine webkit covers Safari layout.
"""
import argparse
import functools
import json
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOOK = """
window.__MOBILE_QA={begin,menu,pause,resume,setScreen,updateHUD,renderCards,makeGrowth,
 passiveOffer,stageOpen,shopOpen,openEquipment,openAchievements,updateSchool,openCodex,
 setCodexCategory,openLuckyDraw,openMainAlbum,rankOpen,rankRow,finish,openSaveTransfer,
 startSlotMachine,showToast,AWAKENING_RECIPES,DATA,W,COSTUMES,DRAW_PHOTOS,
 get g(){return g},get saved(){return saved},get screen(){return screen},
 dailyReady(){saved.missions=TAILSPELL_MISSIONS.normalize(saved.missions);saved.missions.daily.progress={plays:1,kills:300,time:600,bosses:2};saved.missions.daily.claimed=[];saved.equipmentBoxTickets=0;persist();},
 seed(){saved.gold=999999;saved.stagesCleared=30;saved.charactersOwned=['nemo','dori'];
  saved.photosOwned=DRAW_PHOTOS.slice(0,18).map(p=>p.id);
  saved.awakeningDiscoveries=AWAKENING_RECIPES.map(r=>r.id);
  for(const e of TAILSPELL_EQUIPMENT.entries){
   for(let i=0;i<3;i++){const a=TAILSPELL_EQUIPMENT.add(saved,e.id+':S');if(a)saved=a.save;}}
  for(let i=0;i<3;i++)saved=TAILSPELL_EQUIPMENT.add(saved,'bone:C').save;
  persist();
 },
 cards(awakening=false){begin();g.debugUsed=true;g.player.invuln=1e9;g.weapons.star.lv=3;
  g.cards=[{type:'new',id:'vortex',name:W.vortex.name,ico:W.vortex.icon,desc:'주변 적에게 지속 피해와 둔화를 줍니다.',meta:'Lv.1'},
   {type:'passive',id:'lucky',name:DATA.passives.lucky[0],ico:DATA.passives.lucky[1],desc:passiveOffer('lucky')},makeGrowth('star')];
  if(awakening){g.weapons.star.lv=7;g.passives.lucky=5;g.cardReason='awakening';
   g.cards=[NEMO_AWAKENING.next(g,AWAKENING_RECIPES,'ready')];}
  renderCards();setScreen('cards');
 },
 tiers(){this.loadout();delete g.weapons.star.awakened;delete g.weapons.moon.awakened;g.weapons.moon.lv=2;delete g.weapons.comet.awakened;g.t=0;updateHUD();},
 loadout(){begin();g.debugUsed=true;g.player.invuln=1e9;
  for(const id of ['star','orbit','moon','comet','bell'])g.weapons[id]={lv:7,up:[0,0,0],clock:999,awakened:AWAKENING_RECIPES.find(r=>r.weapon===id).id};
  for(const id of Object.keys(DATA.passives).slice(0,5))g.passives[id]=5;
  g.totalKills=99999;g.gold=99999;g.t=180;updateHUD();
 }};
"""

class Server(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_GET(self):
        route = self.path.split('?', 1)[0]
        if route == '/game/runtime.js':
            text = (ROOT / 'game/runtime.js').read_text(encoding='utf-8')
            marker = "window.__NEMO_SAFE_UPDATE__=()=>screen==='menu';"
            assert text.count(marker) == 1
            body = text.replace(marker, HOOK + marker).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/javascript; charset=utf-8')
            self.end_headers()
            self.wfile.write(body)
        elif route == '/ranking-config.json':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(b'{}')
        else:
            super().do_GET()

MEASURE = """({selector,touch})=>{
 const visible=e=>!!e?.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
 const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
 const inside=(a,b)=>a.x>=b.x-2&&a.y>=b.y-2&&a.right<=b.right+2&&a.bottom<=b.bottom+2;
 const root=document.querySelector(selector),v={x:0,y:0,right:innerWidth,bottom:innerHeight};
 if(!visible(root))return {problems:['panel not visible: '+selector]};
 const panel=rect(root),problems=[],small=[],text=[];
 if(!inside(panel,v))problems.push('panel outside viewport');
 if(root.scrollWidth>root.clientWidth+2)problems.push('horizontal overflow '+root.scrollWidth+'/'+root.clientWidth);
 for(const el of root.querySelectorAll('button,select,input,textarea,summary')){
  if(!visible(el)||el.disabled||el.type==='hidden')continue;
  const b=rect(el),style=getComputedStyle(el),label=el.id||el.getAttribute('aria-label')||el.innerText.slice(0,32);
  const hit=el.matches('input[type=checkbox],input[type=range]')&&el.closest('label')?rect(el.closest('label')):b;
  if(touch&&(hit.w<43.5||hit.h<43.5))small.push({label,w:Math.round(hit.w),h:Math.round(hit.h),min:getComputedStyle(el).minHeight,zoom:getComputedStyle(el).zoom});
  if(b.x<panel.x-2||b.right>panel.right+2)problems.push('control extends horizontally: '+label);
  if(el.matches('input:not([type=checkbox]):not([type=range]),select,textarea')&&parseFloat(style.fontSize)<16&&touch)text.push('small form input '+label+' '+style.fontSize);
 }
 for(const el of root.querySelectorAll('.choice-name,.effect-lines,.gear-item>strong,.school-row strong,.rank-name,.settings-line>span,.achievement-card h3')){
  if(!visible(el))continue;const b=rect(el),r=document.createRange();r.selectNodeContents(el);
  for(const t of r.getClientRects())if(t.left<b.x-2||t.right>b.right+2)problems.push('text clipping: '+el.className+' '+el.textContent.slice(0,25));
 }
 for(const card of root.querySelectorAll('.choice-card')){
  const rows=[...card.children].filter(e=>visible(e)&&!e.classList.contains('rare-card-sparks')).map(e=>({name:e.className,...rect(e)}));
  for(let i=1;i<rows.length;i++)if(rows[i].y<rows[i-1].bottom-2)problems.push('card rows overlap: '+rows[i-1].name+' / '+rows[i].name);
  for(const row of rows)if(!inside(row,rect(card)))problems.push('card row outside card: '+row.name);
 }
 const hud=selector==='#hud'?['.hud-player','#survival-timer','.hud-right','#weapon-slots','#passive-slots'].map(s=>{const e=root.querySelector(s);return e&&visible(e)?{id:s,...rect(e)}:null}).filter(Boolean):[];
 for(let i=0;i<3&&hud.length>=3;i++)for(let j=i+1;j<3;j++){const a=hud[i],b=hud[j];if(Math.min(a.right,b.right)-Math.max(a.x,b.x)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>2)problems.push('HUD overlap '+a.id+' / '+b.id);}
 if(hud.some(b=>!inside(b,v)))problems.push('HUD element outside viewport');
 if(selector==='#hud'){
  const cells=[...root.querySelectorAll('#weapon-slots .slot')];
  for(const c of cells){const stage=Number(c.dataset.stage),badge=c.querySelector('.weapon-tier-badge');if(stage&&(!badge||badge.textContent!==String(stage)))problems.push('wrong weapon stage badge');if(!stage&&badge)problems.push('ordinary weapon has stage badge');}
  for(const c of cells){const icon=c.querySelector('.ico');if(icon&&icon.getBoundingClientRect().height<11)problems.push('weapon art squeezed by its stage label');}
  const first=cells.find(c=>c.dataset.stage==='1'),second=cells.find(c=>c.dataset.stage==='2');
  if(first&&second&&getComputedStyle(first).backgroundImage===getComputedStyle(second).backgroundImage)problems.push('stages have identical colours');
 }
 const bodyFonts=[...root.querySelectorAll('.choice-name,.effect-lines,.gear-detail p,.settings-line>span')].filter(visible).map(e=>({text:e.textContent.slice(0,22),font:getComputedStyle(e).fontSize}));
 const cardLayout=[...root.querySelectorAll('.choice-card')].map(c=>({rows:getComputedStyle(c).gridTemplateRows,areas:getComputedStyle(c).gridTemplateAreas,box:rect(c),parts:[...c.children].map(e=>({name:e.className,...rect(e),scroll:e.scrollHeight,area:getComputedStyle(e).gridArea,min:getComputedStyle(e).minHeight,height:getComputedStyle(e).height}))}));
 return {panel,app:rect(document.querySelector('#app')),problems:[...new Set(problems)],smallTargets:small,smallInputs:text,hud,bodyFonts,cardLayout};
}"""

SCREENS = [
 ('menu','#menu .menu-board','q.menu()'),
 ('stages','#stages .stage-board','q.stageOpen()'),
 ('costumes','#costume-shop .nemo-shop-board','q.shopOpen()'),
 ('equipment','#equipment .equipment-board',"q.openEquipment('loadout')"),
 ('inventory','#equipment .equipment-board',"q.openEquipment('inventory')"),
 ('enhance','#equipment .equipment-board',"q.openEquipment('enhance')"),
 ('merge','#equipment .equipment-board',"q.openEquipment('merge')"),
 ('school','#school .big-board',"q.updateSchool();q.setScreen('school')"),
 ('school-late','#school .big-board',"const old={...q.saved.upgrades};for(const [id,a] of Object.entries(q.DATA.economy.upgrades))q.saved.upgrades[id]=Math.max(0,a[2]-1);q.updateSchool();q.setScreen('school');q.saved.upgrades=old"),
 ('codex','#codex .codex-board','q.openCodex()'),
 ('codex-passives','#codex .codex-board',"q.openCodex();q.setCodexCategory('passives')"),
 ('draw','#lucky-draw .draw-board','q.openLuckyDraw()'),
 ('boxes','#lucky-draw .draw-board',"q.openLuckyDraw('equipment')"),
 ('album','#draw-album .album-dialog','q.openMainAlbum()'),
 ('photo','#photo-lightbox .photocard-view',"q.openMainAlbum();document.querySelector('.collection-card:not(:disabled)')?.click()"),
 ('achievements','#achievements .achievement-board','q.openAchievements()'),
 ('weekly-missions','#achievements .achievement-board',"q.openAchievements('weekly')"),
 ('lifetime-challenges','#achievements .achievement-board',"q.openAchievements('challenge')"),
 ('daily-rewards','#achievements .achievement-board',"q.dailyReady();q.openAchievements('daily')"),
 ('settings','#settings .settings-board',"document.getElementById('settings-btn').click()"),
 ('settings-import','#settings .settings-board',"document.getElementById('settings-btn').click();q.openSaveTransfer('import')"),
 ('settings-combat','#settings .settings-board',"document.getElementById('settings-btn').click();q.openSaveTransfer('combat')"),
 ('rank','#leaderboard .nemo-leaderboard-board','q.rankOpen()'),
 ('rank-populated','#leaderboard .nemo-leaderboard-board',"q.rankOpen();document.getElementById('rank-online').innerHTML=['가나다라마바사아자차카타파하니모','ABCDEFGHIJKLMNOP','숲속의니모'].map((nickname,i)=>q.rankRow({nickname,player_id:'qa-'+i,survival_seconds:5999-i,kills:99999,level:99,loadout:{costume:q.COSTUMES[0].id,weapons:['vortex','book','comet','feather','star'].map(id=>({id,level:7,stage:2}))}},i)).join('')"),
 ('cards','#cards .choice-board','q.cards()'),
 ('awakening','#cards .choice-board','q.cards(true)'),
 ('hud','#hud','q.loadout()'),
 ('hud-tiers','#hud','q.tiers()'),
 ('pause','#pause .pause-board','q.loadout();q.pause()'),
 ('pause-tiers','#pause .pause-board','q.tiers();q.pause()'),
 ('result-full','#result .big-board',"q.begin();q.g.debugUsed=true;q.g.t=512;q.g.totalDamage=200000;q.g.totalKills=1256;q.g.player.level=28;q.g.gold=750;q.g.metrics.weaponDamage={star:68000,seed:56000,vortex:40000,book:24000,bell:12000};q.g.metrics.weaponKills={star:530,seed:300,vortex:210,book:150,bell:66};q.finish(false)"),
 ('result','#result .big-board','q.begin();q.g.debugUsed=true;q.finish(false)'),
 ('slot','#slot-reward .slot-reward-panel','q.begin();q.startSlotMachine()'),
 ('patch','#patch-notes-dialog',"document.getElementById('patch-notes-btn').click()"),
]

def run():
    parser=argparse.ArgumentParser()
    parser.add_argument('--phase',default='baseline')
    parser.add_argument('--engine',choices=['chromium','webkit'],default='chromium')
    parser.add_argument('--interactions',action='store_true')
    parser.add_argument('--actions',default='')
    parser.add_argument('--strict',action='store_true')
    parser.add_argument('--cases',default='phone-small,phone,landscape,tablet,desktop')
    parser.add_argument('--screens',default='')
    args=parser.parse_args()
    out=ROOT.parent/('mobile-ui-'+args.phase)
    out.mkdir(exist_ok=True)
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Server,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
    cases={'phone-small':(320,568,True),'phone':(390,844,True),'android':(360,640,True),
        'phone-large':(430,932,True),'landscape':(844,390,True),'landscape-small':(667,375,True),
        'tablet':(768,1024,True),'tablet-landscape':(1024,768,True),'desktop':(1280,720,False)}
    results=[]
    with sync_playwright() as pw:
        chrome=Path(r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        browser=(pw.chromium.launch(**({'executable_path':str(chrome)} if chrome.exists() else {}))
            if args.engine=='chromium' else pw.webkit.launch())
        for name in args.cases.split(','):
            width,height,touch=cases[name]
            context=browser.new_context(viewport={'width':width,'height':height},is_mobile=touch,
                has_touch=touch,device_scale_factor=3 if touch else 1,reduced_motion='reduce')
            context.route('**/*',lambda r:r.continue_() if r.request.url.startswith((url,'data:','https://fonts.')) else r.abort())
            page=context.new_page()
            page.set_default_timeout(8000)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(url,wait_until='load',timeout=30000)
            page.wait_for_function('!!window.__MOBILE_QA')
            page.locator('#nemo-name-change').click()
            page.locator('#nemo-name-input').fill('모바일테스트')
            page.locator('.nemo-name-continue').click()
            page.evaluate('window.__MOBILE_QA.seed()')
            for title,selector,setup in SCREENS:
                if args.screens and title not in args.screens.split(','):continue
                try:
                    page.evaluate("()=>{document.querySelectorAll('dialog[open]').forEach(e=>e.close());for(const id of ['draw-album','photo-lightbox']){const e=document.getElementById(id);if(e)e.hidden=true;}const q=window.__MOBILE_QA;q.menu();"+setup+';}')
                    page.wait_for_timeout(180)
                    page.evaluate('()=>document.fonts.ready')
                    data=page.evaluate(MEASURE,{'selector':selector,'touch':touch})
                    data.update(case=name,screen=title)
                    results.append(data)
                    if title=='rank-populated':page.locator('.nemo-rank-right').scroll_into_view_if_needed()
                    if name in ('phone','landscape') or data['problems']:
                        page.screenshot(path=str(out/f'{name}-{title}.png'),animations='disabled')
                    if title=='hud-tiers':page.locator('#weapon-slots').screenshot(path=str(out/f'{name}-weapon-tiers.png'))
                    print(json.dumps({'case':name,'screen':title,'problems':data['problems'],
                        'smallTargets':len(data.get('smallTargets',[])),'smallInputs':data.get('smallInputs',[])},ensure_ascii=False),flush=True)
                except Exception as e:
                    results.append({'case':name,'screen':title,'problems':[str(e)]})
                    print(f'ERROR {name} {title}: {e}',flush=True)
            if args.interactions and touch:
                def action(title,fn):
                    if args.actions and title not in args.actions.split(','):return
                    try:
                        page.evaluate("()=>{document.querySelectorAll('dialog[open]').forEach(e=>e.close());for(const id of ['draw-album','photo-lightbox'])document.getElementById(id).hidden=true;window.__MOBILE_QA.menu();}")
                        fn()
                        results.append({'case':name,'screen':title,'problems':[]})
                        print('PASS '+name+' '+title,flush=True)
                    except Exception as e:
                        results.append({'case':name,'screen':title,'problems':[str(e)]})
                        page.screenshot(path=str(out/f'{name}-{title}-failure.png'))
                        print('FAIL '+name+' '+title+': '+str(e),flush=True)

                def choose_card(index):
                    page.evaluate('window.__MOBILE_QA.cards()')
                    page.locator('.choice-card .choice-name').nth(index).tap()
                    assert page.evaluate("window.__MOBILE_QA.screen==='cards'")
                    page.locator('.choice-card .choice-cta').nth(index).tap()
                    page.wait_for_function("window.__MOBILE_QA.screen==='playing'")
                    if index==1:assert page.evaluate('window.__MOBILE_QA.g.passives.lucky')==1
                    page.evaluate('window.__MOBILE_QA.pause()')
                for index in range(3):action('card-touch-'+str(index),lambda i=index:choose_card(i))

                def awakening():
                    page.evaluate('window.__MOBILE_QA.cards(true)')
                    page.locator('.choice-card .choice-cta').first.tap()
                    assert page.evaluate('window.__MOBILE_QA.g.weapons.star.awakened')=='star-piercing'
                    page.evaluate('window.__MOBILE_QA.pause()')
                action('awakening-touch',awakening)

                if width<=650:
                    def gear_detail():
                        page.evaluate("window.__MOBILE_QA.openEquipment('inventory')")
                        item=page.locator('.gear-item').nth(5)
                        uid=item.get_attribute('data-gear-select')
                        item.tap()
                        assert page.locator('#gear-content').get_attribute('data-mobile-detail')=='true'
                        page.locator('[data-gear-equip]').tap()
                        page.wait_for_function("document.getElementById('gear-detail').innerText.includes('장착 중')")
                        page.locator('[data-gear-list]').tap()
                        assert page.locator('#gear-content').get_attribute('data-mobile-detail')=='false'
                        assert page.locator('[data-gear-select="'+uid+'"]').is_visible()
                    action('equipment-detail-and-return',gear_detail)

                    def enhance():
                        page.evaluate("window.__MOBILE_QA.openEquipment('enhance')")
                        page.locator('.gear-item').first.tap()
                        page.locator('[data-gear-enhance]').tap()
                        page.locator('[data-gear-forge-close]').wait_for(state='visible')
                        data=page.evaluate(MEASURE,{'selector':'.gear-forge-board','touch':True})
                        assert not data['problems'],data['problems']
                        assert not data['smallTargets'],data['smallTargets']
                        page.screenshot(path=str(out/f'{name}-forge.png'))
                        page.locator('[data-gear-forge-close]').tap()
                        assert page.locator('#gear-forge').is_hidden()
                    action('enhancement-confirmation',enhance)

                    def costume():
                        page.evaluate('window.__MOBILE_QA.shopOpen()')
                        page.locator('.nemo-shop-item').nth(7).tap()
                        page.wait_for_timeout(100)
                        b=page.locator('#shop-action').bounding_box()
                        assert b and b['y']>=0 and b['y']+b['height']<=height,'costume action not brought into view'
                    action('costume-preview-action',costume)

                def photo():
                    page.evaluate('window.__MOBILE_QA.openMainAlbum()')
                    page.locator('.collection-card:not(:disabled)').first.tap()
                    page.locator('#photo-flip').tap()
                    assert 'is-flipped' in page.locator('#photocard-detail').get_attribute('class')
                    page.locator('#photo-zoom').tap()
                    assert 'zoomed' in page.locator('#photo-scroll').get_attribute('class')
                    page.locator('#photo-close').tap()
                    assert page.locator('#photo-lightbox').is_hidden()
                action('photocard-flip-zoom-close',photo)

                def slot():
                    page.evaluate("()=>{const q=window.__MOBILE_QA;q.begin();q.startSlotMachine();q.g.slotSpin.outcome=TAILSPELL_SLOT.outcomes.find(o=>o.id==='gold');}")
                    page.locator('#loot-slot-spin').tap()
                    page.locator('#loot-slot-continue').wait_for(state='visible')
                    data=page.evaluate(MEASURE,{'selector':'.slot-reward-panel','touch':True})
                    assert not data['problems'],data['problems']
                    assert not data['smallTargets'],data['smallTargets']
                    page.screenshot(path=str(out/f'{name}-slot-result.png'))
                    page.locator('#loot-slot-continue').tap()
                    assert page.evaluate('window.__MOBILE_QA.screen')=='playing'
                    page.evaluate('window.__MOBILE_QA.pause()')
                action('slot-spin-confirmation',slot)

                def bulk_draw():
                    page.evaluate("window.__MOBILE_QA.openLuckyDraw('equipment')")
                    page.locator('#draw-buy-ten').tap()
                    page.locator('#capsule-open').wait_for(state='visible')
                    page.locator('#capsule-open').tap()
                    page.wait_for_function("document.querySelectorAll('#draw-reward .draw-bundle-item').length===10")
                    data=page.evaluate(MEASURE,{'selector':'.draw-board','touch':True})
                    assert not data['problems'],data['problems']
                    assert not data['smallTargets'],data['smallTargets']
                    page.screenshot(path=str(out/f'{name}-draw-ten.png'))
                action('equipment-ten-draw',bulk_draw)

                def missions():
                    page.evaluate("()=>{const q=window.__MOBILE_QA;q.dailyReady();q.openAchievements('daily');}")
                    page.locator('[data-achievement-claim="daily-play"]').tap()
                    receipt=page.locator('#mission-receipt')
                    receipt.wait_for()
                    assert '150 골드' in receipt.inner_text() and '오늘의 첫 산책' in receipt.inner_text()
                    receipt.locator('button').tap()
                    page.locator('#achievement-claim-all').tap()
                    receipt.wait_for()
                    assert '850 골드' in receipt.inner_text() and '장비 상자 1개' in receipt.inner_text()
                    assert receipt.locator('li').count()==4
                    page.screenshot(path=str(out/f'{name}-receipt.png'))
                    receipt.locator('button').tap()
                    page.wait_for_function('window.__MOBILE_QA.saved.equipmentBoxTickets===1')
                    assert page.locator('#achievement-title').inner_text()=='도전과제'
                    page.locator('[data-mission-period="weekly"]').tap()
                    assert page.locator('#mission-reset').inner_text().find('일요일 22:00')>=0
                    page.locator('[data-mission-period="challenge"]').tap()
                    assert page.locator('.achievement-card').count()==30
                    page.evaluate("()=>{const q=window.__MOBILE_QA;q.menu();q.openLuckyDraw('equipment');}")
                    before=page.evaluate('window.__MOBILE_QA.saved.gold')
                    assert '장비 상자 1개' in page.locator('#draw-buy').inner_text()
                    page.locator('#draw-buy').tap()
                    page.locator('#capsule-open').wait_for(state='visible')
                    page.locator('#capsule-open').tap()
                    page.wait_for_function('window.__MOBILE_QA.saved.equipmentBoxTickets===0')
                    assert page.evaluate('window.__MOBILE_QA.saved.gold')==before
                    page.wait_for_function("!document.getElementById('draw-reward').hidden")
                action('daily-claim-free-equipment-box',missions)

                def rotate():
                    page.evaluate('window.__MOBILE_QA.cards()')
                    before=page.evaluate('window.__MOBILE_QA.g.cards.map(c=>c.id)')
                    page.set_viewport_size({'width':height,'height':width})
                    page.wait_for_timeout(100)
                    assert page.evaluate('window.__MOBILE_QA.g.cards.map(c=>c.id)')==before
                    data=page.evaluate(MEASURE,{'selector':'#cards .choice-board','touch':True})
                    if data['problems']:
                        detail=page.evaluate("()=>({inner:[innerWidth,innerHeight],client:[document.documentElement.clientWidth,document.documentElement.clientHeight],visual:[visualViewport.width,visualViewport.height,visualViewport.scale],visibleHeight:document.documentElement.style.getPropertyValue('--nemo-visible-height'),app:document.getElementById('app').getBoundingClientRect().toJSON(),board:document.querySelector('.choice-board').getBoundingClientRect().toJSON(),body:getComputedStyle(document.body).height})")
                        raise AssertionError(json.dumps(detail))
                    page.set_viewport_size({'width':width,'height':height})
                    page.locator('.choice-card .choice-cta').nth(1).tap()
                    assert page.evaluate('window.__MOBILE_QA.screen')=='playing'
                    page.evaluate('window.__MOBILE_QA.pause()')
                action('rotation-preserves-choices',rotate)

                def pause():
                    page.evaluate('window.__MOBILE_QA.loadout()')
                    page.locator('#pause-btn').tap()
                    assert page.evaluate('window.__MOBILE_QA.screen')=='pause'
                    before=page.evaluate('window.__MOBILE_QA.g.t')
                    page.wait_for_timeout(180)
                    assert page.evaluate('window.__MOBILE_QA.g.t')==before
                    page.locator('#resume').tap()
                    assert page.evaluate('window.__MOBILE_QA.screen')=='playing'
                    page.evaluate('window.__MOBILE_QA.pause()')
                action('pause-resume-touch',pause)

                if args.engine=='chromium' and name=='phone':
                    def joystick():
                        page.evaluate('()=>{const q=window.__MOBILE_QA;q.begin();q.g.debugUsed=true;q.g.player.invuln=1e9;}')
                        b=page.locator('#canvas').bounding_box()
                        x,y=b['x']+b['width']*.4,b['y']+b['height']*.6
                        before=page.evaluate('window.__MOBILE_QA.g.player.x')
                        cdp=context.new_cdp_session(page)
                        try:
                            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'id':7,'x':x,'y':y}]})
                            cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'id':7,'x':x+50,'y':y}]})
                            page.wait_for_function('v=>window.__MOBILE_QA.g.player.x>v+.1',arg=before,timeout=3000)
                        finally:
                            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                            cdp.detach()
                        page.wait_for_function("document.getElementById('touch-pad').dataset.active!=='true'")
                        page.evaluate('window.__MOBILE_QA.pause()')
                    action('touch-joystick-release',joystick)
            if errors:results.append({'case':name,'screen':'runtime','problems':list(set(errors))})
            context.close()
        browser.close()
    server.shutdown()
    (out/'report.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'cases':len(results),'geometryFailures':sum(bool(r['problems']) for r in results),
        'smallTargets':sum(len(r.get('smallTargets',[])) for r in results),'report':str(out/'report.json')},ensure_ascii=False),flush=True)
    if args.strict and any(r['problems'] or r.get('smallTargets') or r.get('smallInputs') for r in results):raise SystemExit(1)

if __name__=='__main__':run()
