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
  page.locator('#homePlay').click(); button('FANTASMA'); state('ghost empty'); assert 'Todavía no tienes' in page.locator('#dialog p').text_content(); button('VOLVER'); button('JUGAR CAMPAÑA'); page.wait_for_function("document.getElementById('modeLabel').textContent==='CAPÍTULO 01'"); state('campaign');
  page.evaluate("window.__qaGame.launch()"); page.wait_for_timeout(1100); page.evaluate("() => {const g=window.__qaGame;g.score=2000;g.time=30;g.state='clear';g.emit('clear');}"); page.get_by_text('NIVEL COMPLETADO',exact=True).wait_for(); assert page.evaluate("JSON.parse(localStorage.getItem('briks.ghostRecords'))[1].score") == 2000; state('campaign recording'); button('MENÚ PRINCIPAL');
  page.locator('#homePlay').click(); button('FANTASMA'); state('ghost level list'); page.locator('#dialog .continuous-list button').first.click(); page.wait_for_function("document.getElementById('modeLabel').textContent==='FANTASMA'"); page.evaluate("() => {const g=window.__qaGame;g.move(110);g.launch();}"); page.wait_for_function('window.__qaGame.ghostPose!==null'); state('ghost playback'); page.screenshot(path=str(out.with_name('fantasma.png'))); page.locator('#pauseBtn').click(); state('ghost pause'); button('CONTINUAR'); page.evaluate("() => {const g=window.__qaGame;g.score=2200;g.state='clear';g.emit('clear');}"); page.get_by_text('FANTASMA SUPERADO',exact=True).wait_for(); assert page.evaluate("JSON.parse(localStorage.getItem('briks.ghostStats')).wins") == 1; assert page.evaluate("JSON.parse(localStorage.getItem('briks.ghostRecords'))[1].score") == 2000; state('ghost win'); button('VOLVER');
  page.locator('#homePlay').click(); button('RETO DIARIO'); button('LOGROS · TROFEOS MENSUALES'); assert page.locator('.daily-trophy-card').count()==12; state('monthly trophies'); page.screenshot(path=str(out.with_name('trofeos.png'))); page.get_by_role('button',name='Año anterior').click(); state('alternate collection'); button('VOLVER');
  button('JUGAR RETO DIARIO'); page.wait_for_function("document.getElementById('modeLabel').textContent==='RETO DIARIO'"); state('official daily'); page.evaluate("() => {const g=window.__qaGame;g.score=1234;g.time=24;g.state='clear';g.emit('clear');}"); page.get_by_role('button',name='COPIAR RESULTADO',exact=True).wait_for(); assert page.locator('.daily-auto').count()==1; state('daily result with automatic continuation'); page.screenshot(path=str(out.with_name('continuacion.png'))); page.wait_for_function("document.getElementById('modeLabel').textContent==='RETO HISTÓRICO' && document.body.dataset.mode==='game'",timeout=18000); state('automatic historical challenge'); assert page.evaluate("JSON.parse(localStorage.getItem('briks.daily')).status")=='clear'; assert page.evaluate("JSON.parse(localStorage.getItem('briks.dailyStreak')).completed")==1;
  page.evaluate("() => {const g=window.__qaGame;g.score=900;g.time=30;g.state='clear';g.emit('clear');}"); button('DETENER CONTINUACIÓN'); assert page.locator('.daily-auto').count()==0; assert page.get_by_role('button',name='SIGUIENTE RETO ·',exact=False).count()==1; state('cancel automatic advance'); assert page.evaluate("JSON.parse(localStorage.getItem('briks.dailyStreak')).completed")==1;
 except Exception as e: errors.append(str(e))
 b.close()
out.write_text(json.dumps({'checks':checks,'errors':errors},ensure_ascii=False,indent=2)); print(out.read_text())
