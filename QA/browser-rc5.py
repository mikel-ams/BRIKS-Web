"""Chromium with intercepted local resources, fake storage and simulated gamepad."""
from pathlib import Path
from urllib.parse import urlparse, unquote
from playwright.sync_api import sync_playwright
import json, mimetypes, sys
root = Path(sys.argv[1]).resolve(); out = Path(sys.argv[2]); checks = []; errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
    context = browser.new_context(viewport={'width':393,'height':852}, service_workers='block', reduced_motion='reduce', has_touch=True)
    page = context.new_page(); page.on('pageerror', lambda e: errors.append(str(e)))
    def route(r):
        u = urlparse(r.request.url)
        if u.hostname != 'briks.test': return r.abort()
        f = root / unquote(u.path.lstrip('/'))
        if not f.is_file(): return r.fulfill(status=404,body='missing',headers={'access-control-allow-origin':'*'})
        return r.fulfill(path=str(f),content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream',headers={'access-control-allow-origin':'*'})
    page.route('https://**/*', route)
    page.evaluate('''() => {
      const data = new Map([['briks.progress','20']]); window.__deny = false;
      Object.defineProperty(window,'localStorage',{value:{get length(){return data.size},key:i=>Array.from(data.keys())[i]??null,getItem:k=>data.get(String(k))??null,setItem:(k,v)=>{if(window.__deny&&k==='briks.settings')throw Error('quota');data.set(String(k),String(v));},removeItem:k=>data.delete(String(k)),clear:()=>data.clear()}});
      window.__pad={connected:true,axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
      Object.defineProperty(navigator,'getGamepads',{value:()=>[window.__pad]});
    }''')
    def press(index):
        page.evaluate('(i)=>window.__pad.buttons[i].pressed=true', index)
        page.wait_for_timeout(200)
        page.evaluate('(i)=>window.__pad.buttons[i].pressed=false', index)
        page.wait_for_timeout(100)
    try:
        page.set_default_timeout(5000)
        page.set_content((root/'index.html').read_text().replace('<head>','<head><base href="https://briks.test/">'),wait_until='domcontentloaded')
        page.locator('#loading').wait_for(state='hidden',timeout=12000)
        page.locator('#homeSettings').tap()
        page.locator('[data-category="system"]').click()
        page.locator('#resetGame').click()
        assert page.evaluate('document.activeElement.id') == 'cancelReset'
        press(13); assert page.evaluate('document.activeElement.id') == 'confirmReset'
        press(12); assert page.evaluate('document.activeElement.id') == 'cancelReset'
        press(1); assert not page.locator('#resetDialog').is_visible()
        assert page.locator('#settings').is_visible()
        assert page.evaluate("localStorage.getItem('briks.progress')") == '20'
        checks.append('gamepad navigation stays in reset dialog; back cancels without deleting progress')
        page.locator('#resetAll').click(); page.keyboard.press('Escape')
        assert page.locator('#settings').is_visible() and not page.locator('#resetDialog').is_visible()
        checks.append('keyboard Escape closes only foreground dialog')
        page.evaluate('window.__deny=true')
        page.evaluate("async()=>{const {set}=await import('https://briks.test/js/core/settings.js');set('sound',false);}")
        assert page.locator('#settings [data-storage-notice]').is_visible()
        page.evaluate('window.__deny=false')
        page.evaluate("async()=>{const {set}=await import('https://briks.test/js/core/settings.js');set('sound',true);}")
        assert not page.locator('#settings [data-storage-notice]').is_visible()
        checks.append('persistent quota error is visible inside modal; successful write clears warning')
        page.evaluate("document.getElementById('settings').close()")
        page.set_viewport_size({'width':1280,'height':720})
        page.keyboard.press('ArrowDown'); assert page.evaluate("document.activeElement.tagName==='BUTTON'")
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        checks.append('desktop viewport and keyboard focus')
    except Exception as e: errors.append(str(e))
    browser.close()
out.write_text(json.dumps({'checks':checks,'errors':errors},ensure_ascii=False,indent=2)); print(out.read_text())
if errors: sys.exit(1)
