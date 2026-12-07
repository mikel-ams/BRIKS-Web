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
  page.set_content((root/'index.html').read_text().replace('<head>', '<head><base href="https://briks.test/">'),wait_until='domcontentloaded'); page.locator('#loading').wait_for(state='hidden',timeout=9000)
  assert page.evaluate("document.activeElement.id !== 'homePlay' && !document.querySelector('#homePlay').matches(':focus-visible')"); state('home neutral focus')
  page.keyboard.press('ArrowDown'); assert page.evaluate("document.activeElement.closest('#menu') !== null && document.activeElement.tagName === 'BUTTON'"); state('keyboard navigation retained')
  page.locator('#homePlay').click(); button('BOSS RUSH'); button('JUGAR BOSS RUSH'); page.wait_for_function("document.getElementById('modeLabel').textContent==='BOSS RUSH'")
  def defeat():
   page.evaluate("() => {const g=window.__qaGame;g.launch();g.boss.open=true;g.boss.armor=[0,0,0];g.boss.hp=1;g.bossHit(g.boss,g.boss.x+g.boss.w/2,10);g.bossDeath.duration=.02;}"); page.get_by_text('SIGUIENTE JEFE',exact=True).wait_for()
  page.evaluate("window.__qaGame.applyPenalty('drain')"); defeat(); assert 'Continúa en' in page.locator('#dialog p').text_content(); button('ABANDONAR RUSH'); assert page.get_by_text('ABANDONAR BOSS RUSH',exact=True).is_visible(); page.wait_for_timeout(3500); assert page.evaluate('window.__qaGame.boss.id')==0; state('abandon confirmation freezes transition'); button('SEGUIR JUGANDO'); state('cancel exit')
  before=page.evaluate('window.__qaGame.score'); button('CONTINUAR'); page.wait_for_function('window.__qaGame.boss.id===1'); assert page.evaluate('window.__qaGame.lives')==2; assert page.evaluate('window.__qaGame.score')==before; state('manual continuation preserves progress'); page.wait_for_timeout(3400); assert page.evaluate('window.__qaGame.boss.id')==1; state('no duplicate advance')
  defeat(); page.wait_for_function('window.__qaGame.boss.id===2',timeout=10000); state('automatic continuation')
  defeat(); page.keyboard.press('Escape'); assert page.get_by_text('ABANDONAR BOSS RUSH',exact=True).is_visible(); page.keyboard.press('Escape'); assert page.get_by_text('SIGUIENTE JEFE',exact=True).is_visible(); state('escape safe'); button('ABANDONAR RUSH'); button('ABANDONAR'); page.locator('#homePlay').wait_for(); assert page.evaluate("!document.querySelector('#homePlay').matches(':focus-visible')"); state('confirmed exit returns neutral focus')
  page.locator('#homePlay').click(); button('JUGAR CAMPAÑA'); page.wait_for_function("document.getElementById('modeLabel').textContent==='CAPÍTULO 01'"); page.evaluate("() => {const g=window.__qaGame;g.launch();const b=g.blocks[0];b.type='H';b.hp=b.max=4;g.damage(b,false,true);}"); page.wait_for_function("document.getElementById('score').textContent==='000300'"); page.wait_for_function("document.getElementById('hint').textContent.includes('BONUS +200')"); state('armored bonus displayed')
  page.evaluate("() => {const g=window.__qaGame;g.drops.push({type:'invert',x:g.paddle.x,y:g.paddle.y-3});}"); page.wait_for_function("document.getElementById('score').textContent==='000450'"); page.wait_for_function("document.getElementById('hint').textContent.includes('BONUS +150')"); assert page.evaluate('window.__qaGame.effects.invert>0'); state('penalty bonus displayed and effect applied')
 except Exception as e: errors.append(str(e))
 b.close()
out.write_text(json.dumps({'checks':checks,'errors':errors},ensure_ascii=False,indent=2)); print(out.read_text())

if errors: sys.exit(1)
