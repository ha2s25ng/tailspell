"""Run a named UI check against the real game on loopback with an isolated save."""
import functools, sys, threading
from playwright.sync_api import sync_playwright
import mobile_ui_qa as qa

qa.HOOK += """
Object.assign(window.__MOBILE_QA,{showDrawBundle,startSurvivalHorde,updateSurvivalHorde,
 edges(){return [SCREEN_W/2,SCREEN_H/2]},tickToast,
 setGold(n){saved.gold=n;persist()}});
"""
server=qa.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(qa.Server,directory=str(qa.ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.webkit.launch() if 'webkit' in sys.argv else pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
    phone='phone' in sys.argv
    page=browser.new_page(viewport=dict(width=390,height=844) if phone else dict(width=1280,height=720),has_touch=phone,is_mobile=phone)
    page.set_default_timeout(5000)
    url='http://127.0.0.1:%s/'%server.server_port
    def route(r):
        if not r.request.url.startswith((url,'data:')):
            return r.abort()
        if r.request.resource_type in ('image','media') and not r.request.url.endswith(('paw.webp','pause.webp','resume-icon.webp')):
            return r.fulfill(status=204)
        r.continue_()
    page.route('**/*',route)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='domcontentloaded',timeout=30000)
    page.locator('#nemo-name-input').fill('motion')
    page.locator('.nemo-name-continue').click()
    def js(body):
        return page.evaluate('()=>{const q=window.__MOBILE_QA, el=s=>document.querySelector(s);'+body+'}')
    case=sys.argv[1]
    if case=='raid':
        assert js("""q.begin();const g=q.g;g.map={landmarks:[]};g.treeDecor=[];
        const [w,h]=q.edges(),seen=new Set();
        for(let i=0;i<100;i++){
          g.enemies=[];g.survivalHorde=null;g.t=700;
          g.camera={x:i<50?80:w,y:i<50?80:h};Object.assign(g.player,g.camera);
          q.startSurvivalHorde(i%3?'flank':'stampede');
          const e=g.survivalHorde,tip=el('#toast').textContent;
          const labels=['위','아래','왼쪽','오른쪽'];
          const pair=e.sides.length===2;
          for(const s of e.sides){
            seen.add(pair?(s<2?'vertical':'horizontal'):s);
            if(!tip.includes(pair?(s<2?'위아래':'좌우'):labels[s]))throw Error(tip);
            if(!el('#raid-warning [data-side="'+s+'"]'))throw Error('missing marker');
            g.t=e.nextAt;const n=g.enemies.length;q.updateSurvivalHorde();
            const spawned=g.enemies.slice(n);
            if(!spawned.length||!spawned.every(m=>[m.y<g.camera.y-h,m.y>g.camera.y+h,m.x<g.camera.x-w,m.x>g.camera.x+w][s]))throw Error('wrong edge '+s);
          }
          g.boss={};q.updateSurvivalHorde();g.boss=null;
          if(el('#raid-warning').children.length)throw Error('stale');
        }return seen.size===6""")
    if case=='pop':
        assert js("""q.begin();q.g.gold+=5;q.g.totalKills++;q.updateHUD();q.g.totalKills++;q.updateHUD();
        return ['#gold-hud','#kills-hud'].every(id=>el(id).getAnimations().length===1)&&el('#kills-hud').textContent==='2'""")
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_timeout(280)
        page.wait_for_function("!document.querySelector('#gold-hud').getAnimations().length")
        assert js("q.g.gold++;q.updateHUD();return !el('#gold-hud').getAnimations().length")
    if case=='toast':
        assert js("""q.begin();const t=el('#toast');q.showToast('A',1);
        if(!t.getAnimations().length)return false;
        q.tickToast(.85);if(!t.getAnimations().some(a=>a.effect.getTiming().fill==='forwards'))return false;
        q.showToast('B',2);q.tickToast(.2);if(t.textContent!=='B'||t.classList.contains('hidden'))return false;
        q.tickToast(2);return t.classList.contains('hidden')""")
    if case=='shake':
        js("q.setGold(0);q.setScreen('school');q.updateSchool()")
        b=page.locator('[data-upgrade]').first
        assert b.is_disabled()
        box=b.bounding_box()
        page.mouse.move(box['x']+15,box['y']+15)
        page.mouse.down()
        assert b.evaluate('b=>b.getAnimations().some(a=>a.effect.getTiming().duration===240)')
        page.mouse.up()
        assert js("return q.saved.gold===0")
    if case=='swap':
        assert js("""q.begin();q.pause();const img=el('#pause-btn img');
        if(!img.src.includes('resume-icon')||!el('#resume img').getAnimations().length)throw Error(img.src+q.screen);
        el('#resume').click();if(q.screen!=='playing'||!img.src.includes('pause.webp')||!img.getAnimations().length)throw Error(img.src+q.screen);return true""")
    if case=='tabs':
        assert js("""q.openCodex();el('[data-codex-category=passives]').click();
        const line=el('[data-codex-category=passives] .tab-line');
        return line.getBoundingClientRect().width>0&&line.getAnimations().some(a=>a.effect.getTiming().duration===235)""")
    if case=='check':
        assert js("""q.setGold(3000);el('[data-character=dori]').disabled=false;el('[data-character=dori]').click();
        return q.saved.gold===1000&&!!el('.reward-tick path')?.getAnimations().length""")
        page.wait_for_function("!document.querySelector('.reward-tick')")
        assert js("q.begin(1);q.finish(true);return !!el('#result-title .reward-tick')")
    if case=='tilt':
        js("q.cards()")
        card=page.locator('.choice-card').first
        if phone:
            card.locator('.choice-name').tap()
            assert js("return q.screen==='cards'")
            if 'webkit' not in sys.argv:
                box=card.locator('.choice-name').bounding_box()
                cdp=page.context.new_cdp_session(page)
                cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=box['x']+4,y=box['y']+6)]))
                page.wait_for_function("getComputedStyle(document.querySelector('.choice-card')).transform.startsWith('matrix3d')")
                assert card.evaluate("c=>getComputedStyle(c).transform.startsWith('matrix3d')")
                cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
                assert js("return q.screen==='cards'")
            card.locator('.choice-cta').tap()
        else:
            card.hover(position=dict(x=25,y=25))
            page.wait_for_function("getComputedStyle(document.querySelector('.choice-card')).transform.startsWith('matrix3d')")
            assert card.evaluate("c=>getComputedStyle(c).transform.startsWith('matrix3d')")
            card.click()
        assert js("return q.screen==='playing'")
    if case=='burst':
        assert js("""q.begin(1);q.finish(true);const b=el('.reward-burst');
        return b?.children.length>0&&b.querySelector('img')&&b.querySelector('.petal')&&b.textContent.includes('★')&&b.getAnimations({subtree:true}).length===b.children.length""")
        page.wait_for_function("!document.querySelector('.reward-burst')")
        assert js("q.begin(1);q.finish(true);return !el('.reward-burst')")
        page.emulate_media(reduced_motion='reduce')
        assert js("q.begin(2);q.finish(true);return !el('.reward-burst')")
    if case=='reveal':
        assert js("""q.setScreen('settings');q.setScreen('menu');const title=el('.tailspell-brand h1');
        if(title.textContent!=='테일스펠'||!title.getAnimations({subtree:true}).length)return false;
        q.stageOpen();const h=el('#stage-chapter-title');
        return h.textContent==='새벽 정원'&&h.getAnimations({subtree:true}).length>=4""")
    if case=='shimmer':
        assert js("""q.openLuckyDraw();q.showDrawBundle([{type:'recipe',item:{name:'scroll',art:'',description:'test'}},{type:'photo',item:{name:'photo',art:'',rank:'R'}}]);
        const shines=e=>e.getAnimations().some(a=>a.animationName==='reward-glint'&&a.effect.getTiming().iterations===1);
        return shines(el('.draw-bundle-item[data-tier=recipe] strong'))&&!shines(el('.draw-bundle-item[data-tier=photo] strong'))""")
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_function("getComputedStyle(document.querySelector('.draw-bundle-item strong')).animationName!=='reward-glint'")
    assert case in ('raid','pop','toast','shake','swap','tabs','check','tilt','burst','reveal','shimmer'),case
    assert not errors,errors
    print('PASS',case,sys.argv[2:])
    browser.close()
server.shutdown()
