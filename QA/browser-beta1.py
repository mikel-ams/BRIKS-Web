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
  page.locator('#homePlay').click(); button('RETO DIARIO'); state('daily menu'); assert '[object' not in page.locator('#dialog p').text_content();
  button('CALENDARIO · RETOS PASADOS'); state('calendar'); page.screenshot(path=str(out.with_name('calendario.png'))); assert page.locator('.daily-calendar-grid button:not(:disabled)').count()>0 or page.get_by_role('button',name='Mes anterior').is_enabled();
  page.get_by_role('button',name='Mes anterior').click(); state('previous month'); assert page.locator('.daily-calendar-grid button:not(:disabled)').count()>0;
  day=page.locator('.daily-calendar-grid button:not(:disabled)').first.get_attribute('aria-label').split(' · ')[0]; page.locator('.daily-calendar-grid button:not(:disabled)').first.click(); state('archive menu'); assert day in page.locator('#dialog p').text_content(); button('JUGAR RETO'); page.wait_for_function("document.getElementById('modeLabel').textContent==='RETO HISTÓRICO'"); state('archive game'); assert page.evaluate("localStorage.getItem('briks.daily')") is None;
  assert 'Stack Sans Notch' in page.locator('#hint').evaluate('(el)=>getComputedStyle(el).fontFamily');
  page.evaluate("() => {const g=window.__qaGame;g.score=1234;g.time=24;g.state='clear';g.emit('clear');}"); page.get_by_role('button',name='COPIAR RESULTADO',exact=True).wait_for(); state('archive result'); assert page.evaluate("localStorage.getItem('briks.daily')") is None; assert page.evaluate("localStorage.getItem('briks.dailyStreak')") is None; assert page.evaluate("(d)=>JSON.parse(localStorage.getItem('briks.dailyHistory'))[d].score",day)==1234;
  button('VOLVER'); button('VOLVER'); button('VOLVER'); button('JUGAR RETO DIARIO'); page.wait_for_function("document.getElementById('modeLabel').textContent==='RETO DIARIO'"); state('official still available'); page.locator('#pauseBtn').click(); assert page.get_by_role('button',name='REINICIAR NIVEL',exact=True).count()==0; button('MENÚ PRINCIPAL'); assert page.evaluate("JSON.parse(localStorage.getItem('briks.daily')).status")=='abandoned';
  page.locator('#homePlay').click(); button('BOSS RUSH'); state('rush menu'); button('JUGAR BOSS RUSH'); page.wait_for_function("document.getElementById('modeLabel').textContent==='BOSS RUSH'"); state('rush game'); page.screenshot(path=str(out.with_name('boss-rush.png'))); assert page.evaluate('window.__qaGame.lives')==3; assert page.evaluate('window.__qaGame.boss.id')==0;
  page.locator('#pauseBtn').click(); state('rush pause'); button('CONTINUAR');
  page.evaluate("() => {const g=window.__qaGame;g.launch();g.applyPenalty('drain');g.boss.open=true;g.boss.hp=1;g.bossHit(g.boss,g.boss.x+g.boss.w/2,10);g.bossDeath.duration=.02;}"); page.get_by_text('SIGUIENTE JEFE',exact=True).wait_for(); state('rush transition'); assert 'CRUSHER' in page.locator('#dialog p').text_content(); page.screenshot(path=str(out.with_name('boss-transition.png'))); page.wait_for_function('window.__qaGame.boss.id===1',timeout=9000); state('rush next'); assert page.evaluate('window.__qaGame.lives')==2; assert page.evaluate('window.__qaGame.score')==1100;
  page.locator('#pauseBtn').click(); button('REINICIAR NIVEL'); button('REINICIAR'); page.wait_for_function('window.__qaGame.boss.id===0'); assert page.evaluate('window.__qaGame.lives')==3; state('rush restart');
  page.evaluate("() => {const g=window.__qaGame;g.launch();g.applyPenalty('drain');g.applyPenalty('drain');g.applyPenalty('drain');}"); page.get_by_text('RUSH FINALIZADO',exact=True).wait_for(); state('rush defeat'); assert 'Derrotados: 0/10' in page.locator('#dialog p').text_content(); button('VOLVER'); page.locator('#homePlay').click(); button('JUGAR CAMPAÑA'); page.wait_for_function("document.getElementById('modeLabel').textContent==='CAPÍTULO 01'"); state('campaign unchanged');

 except Exception as e: errors.append(str(e))
 b.close()
out.write_text(json.dumps({'checks':checks,'errors':errors},ensure_ascii=False,indent=2)); print(out.read_text())
