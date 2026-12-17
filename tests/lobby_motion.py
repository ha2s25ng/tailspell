"""Check real lobby entry with and without letter animations."""
import functools, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    chrome=Path(r'C:\Program Files\Google\Chrome\Application\chrome.exe')
    browser=pw.chromium.launch(**({'executable_path':str(chrome)} if chrome.exists() else {}))
    for motion in ['no-preference','reduce']:
        page=browser.new_page(viewport=dict(width=1282,height=928), reduced_motion=motion)
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((url,'data:','https://fonts.')) else r.abort())
        page.goto(url)
        page.locator('#nemo-name-input').fill('뉴')
        page.locator('.nemo-name-continue').click()
        page.wait_for_timeout(850)
        for w,h in [(1282,928),(1280,720),(390,844),(320,568),(844,390)]:
            page.set_viewport_size(dict(width=w,height=h))
            page.wait_for_timeout(300)
            metrics=page.evaluate("""()=>{
              const title=document.querySelector('#menu h1'),glyph=title.querySelector('span')||title;
              const rect=q=>document.querySelector(q).getBoundingClientRect();
              return [parseFloat(getComputedStyle(title).fontSize),parseFloat(getComputedStyle(glyph).fontSize),
                rect('.skybar').top,innerHeight-rect('.satchel').bottom,rect('.menu-board').top,rect('.menu-board').height,
                rect('#hero').top-rect('#menu h1').bottom,rect('#start').top-rect('#pup-name').bottom]
            }""")
            print(motion,w,h,metrics,flush=True)
            if w==1282 and motion=='no-preference':
                page.screenshot(path=str(ROOT.parent/'lobby-motion.png'))
            if metrics[5]>525: assert min(metrics[-2:])>=0, metrics
            assert metrics[0]==metrics[1] and min(metrics[2:4])>=6, metrics
        page.close()
    browser.close()
server.shutdown()
