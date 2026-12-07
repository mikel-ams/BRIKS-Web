from playwright.sync_api import sync_playwright
from pathlib import Path
import threading, http.server, functools, json, sys, mimetypes, re
root=Path(sys.argv[1]).resolve(); out=Path(sys.argv[2]); errors=[]; checks=[]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root))); threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']); c=b.new_context(viewport={'width':393,'height':852},service_workers='block',reduced_motion='reduce'); page=c.new_page(); page.on('pageerror',lambda e:errors.append(str(e))); 
 def route(r):
  from urllib.parse import urlparse, unquote
  u=urlparse(r.request.url)
  if u.hostname!='briks.test': return r.abort()
  f=root/unquote(u.path.lstrip('/'))
  if not f.is_file(): return r.fulfill(status=404,body='missing',headers={'access-control-allow-origin':'*'})
  if u.path == '/js/engine/physics.js':
   return r.fulfill(body=f.read_text()+ '\n;globalThis.__qaGameClass = Game; const qaLoad = Game.prototype.load; Game.prototype.load = function(...args){ if(!this.level || !this.level.demo) globalThis.__qaGame=this; return qaLoad.apply(this,args); };', content_type='text/javascript',headers={'access-control-allow-origin':'*'})
  return r.fulfill(path=str(f),content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream',headers={'access-control-allow-origin':'*'})
 page.route('https://**/*',route); page.evaluate("""() => {const data = new Map(); Object.defineProperty(window,'localStorage',{value:{get length(){return data.size},key:i=>Array.from(data.keys())[i]??null,getItem:k=>data.get(String(k))??null,setItem:(k,v)=>data.set(String(k),String(v)),removeItem:k=>data.delete(String(k)),clear:()=>data.clear()}}); window.__qaStorage=data;}"""); page.set_default_timeout(4500)
 def state(label):
  checks.append({'step':label,'mode':page.locator('body').get_attribute('data-mode'),'title':page.locator('#panelTitle').text_content() if page.locator('#panelTitle').count() else '', 'hud':page.locator('#modeLabel').text_content(),'level':page.locator('#levelLabel').text_content()})
 def button(txt): page.get_by_role('button',name=txt,exact=True).click()
 try:
  page.set_content((root/'index.html').read_text().replace('<head>', '<head><base href="https://briks.test/">'),wait_until='domcontentloaded'); page.locator('#loading').wait_for(state='hidden',timeout=9000); state('home')
  page.locator('#homePlay').click(); state('play'); button('JUGAR CAMPAÑA'); page.wait_for_function("document.body.dataset.mode === 'game'"); state('campaign'); page.locator('#pauseBtn').click(); state('pause'); button('CONTINUAR'); state('resume'); page.locator('#pauseBtn').click(); button('REINICIAR NIVEL'); button('REINICIAR'); state('restart')
  page.evaluate("() => { const g=window.__qaGame; g.score=12345; g.state='clear'; g.emit('clear'); }"); page.get_by_role('button',name='SIGUIENTE NIVEL',exact=True).wait_for(); state('campaign clear'); assert page.evaluate("JSON.parse(localStorage.getItem('briks.progress'))") == 2; button('SIGUIENTE NIVEL'); page.wait_for_function("document.getElementById('levelLabel').textContent==='02 / 100'"); state('campaign next'); page.evaluate("() => { const g=window.__qaGame; g.score=12445; g.state='over'; g.emit('over'); }"); page.get_by_role('button',name='VOLVER A INTENTAR',exact=True).wait_for(); state('campaign over'); button('MENÚ PRINCIPAL'); state('home after campaign')
  page.locator('#homePlay').click(); button('MODO MARATHON'); state('marathon menu'); button('JUGAR'); page.wait_for_function("document.getElementById('modeLabel').textContent==='MODO MARATHON'"); state('marathon'); page.locator('#pauseBtn').click(); state('marathon pause'); button('MENÚ PRINCIPAL'); page.locator('#homePlay').click(); button('MODO INFINITO'); state('endless menu'); page.locator('input[aria-label="Semilla"]').fill('1837'); button('JUGAR'); page.wait_for_function("document.getElementById('modeLabel').textContent==='INFINITO'",timeout=9000); state('endless'); page.locator('#pauseBtn').click(); state('endless pause'); button('MENÚ PRINCIPAL'); page.locator('#homeInfo').click(); state('info'); button('GUÍA DE POWER-UPS Y BLOQUES'); state('guide'); print('guide buttons',page.locator('#dialog button').all_text_contents()); page.screenshot(path=str(out.with_suffix('.png')))

 except Exception as e: errors.append(str(e))
 b.close()
out.write_text(json.dumps({'checks':checks,'errors':errors},ensure_ascii=False,indent=2)); print(out.read_text())
