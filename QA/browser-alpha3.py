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
  page.locator('#homePlay').click(); state('play'); assert page.get_by_role('button',name='NIVELES / PROGRESO',exact=True).count()==0; assert page.get_by_role('button',name='SKINS Y ESTELAS',exact=True).count()==0
  button('CONTRARRELOJ'); button('JUGAR'); page.wait_for_function("document.getElementById('lives').textContent==='2:00'"); state('timeattack'); assert page.locator('#rightHudLabel').text_content()=='TIEMPO RESTANTE'; page.wait_for_timeout(400); assert page.locator('#lives').text_content()=='2:00'; intro=page.locator('#chapterIntro strong').text_content(); assert intro and intro!='';
  page.screenshot(path=str(out.with_name('contrarreloj.png')))
  page.evaluate("() => window.__qaGame.launch()"); page.wait_for_timeout(1200); assert page.locator('#lives').text_content()!='2:00'; page.locator('#pauseBtn').click(); before=page.locator('#lives').text_content(); page.wait_for_timeout(1100); assert page.locator('#lives').text_content()==before; button('CONTINUAR'); state('timer pause/resume');
  page.evaluate("() => {const g=window.__qaGame;g.sessionRun.timeLeft=.001;}"); page.get_by_role('button',name='JUGAR DE NUEVO',exact=True).wait_for(); state('timer result'); assert 'Semilla' in page.locator('#dialog p').text_content(); assert 'Combo' in page.locator('#dialog p').text_content(); button('MENÚ PRINCIPAL');
  page.locator('#homeInfo').click(); state('information'); button('NIVELES / PROGRESO'); state('levels'); button('VOLVER'); button('SKINS'); assert page.locator('#dialog').get_by_text('ESTELA',exact=True).count()==0; state('skins'); button('VOLVER'); assert page.get_by_role('button',name='NIVELES / PROGRESO',exact=True).count()==1; button('VOLVER');
  page.locator('#homePlay').click(); button('RETO DIARIO'); state('daily menu'); page.screenshot(path=str(out.with_name('reto-diario.png'))); button('JUGAR RETO DIARIO'); page.wait_for_function("document.getElementById('modeLabel').textContent==='RETO DIARIO'"); state('daily game'); assert page.locator('#rightHudLabel').text_content()=='VIDAS'; assert page.evaluate("JSON.parse(localStorage.getItem('briks.daily')).status")=='started'; page.locator('#pauseBtn').click(); assert page.get_by_role('button',name='REINICIAR NIVEL',exact=True).count()==0; state('daily pause'); button('CONTINUAR');
  page.evaluate("() => {const g=window.__qaGame; g.score=1200;g.time=24;g.blocks[0].alive=false;g.state='clear';g.emit('clear');}"); page.get_by_role('button',name='COPIAR RESULTADO',exact=True).wait_for(); assert page.evaluate("JSON.parse(localStorage.getItem('briks.daily')).status")=='clear'; assert page.evaluate("JSON.parse(localStorage.getItem('briks.dailyStreak')).current")==1; state('daily result'); page.screenshot(path=str(out.with_name('reto-resultado.png'))); button('VOLVER'); assert page.get_by_role('button',name='JUGAR RETO DIARIO',exact=True).count()==0; button('VER RESULTADO'); state('daily locked result'); assert page.locator('#dialog p').first.text_content().find('1200')!=-1;
  button('VOLVER'); button('VOLVER'); button('VOLVER'); page.locator('#homePlay').click(); button('JUGAR CAMPAÑA'); page.wait_for_function("document.getElementById('modeLabel').textContent==='CAPÍTULO 01'"); assert page.locator('#rightHudLabel').text_content()=='VIDAS'; state('legacy campaign');

 except Exception as e: errors.append(str(e))
 b.close()
out.write_text(json.dumps({'checks':checks,'errors':errors},ensure_ascii=False,indent=2)); print(out.read_text())
