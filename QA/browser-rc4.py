from playwright.sync_api import sync_playwright
from pathlib import Path
import threading, http.server, functools, json, sys, mimetypes
root=Path(sys.argv[1]).resolve(); out=Path(sys.argv[2]); errors=[]; checks=[]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root))); threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']); c=b.new_context(viewport={'width':393,'height':852},service_workers='block',reduced_motion='no-preference'); page=c.new_page(); page.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  from urllib.parse import urlparse, unquote
  u=urlparse(r.request.url)
  if u.hostname!='briks.test': return r.abort()
  f=root/unquote(u.path.lstrip('/'))
  if not f.is_file(): return r.fulfill(status=404,body='missing',headers={'access-control-allow-origin':'*'})
  if u.path == '/js/engine/physics.js':
   return r.fulfill(body=f.read_text()+ '\n;const qaLoad = Game.prototype.load; Game.prototype.load = function(...args){ if(!this.level || !this.level.demo) globalThis.__qaGame=this; return qaLoad.apply(this,args); };', content_type='text/javascript',headers={'access-control-allow-origin':'*'})
  return r.fulfill(path=str(f),content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream',headers={'access-control-allow-origin':'*'})
 page.route('https://**/*',route); page.evaluate("""() => {const data = new Map(); Object.defineProperty(window,'localStorage',{value:{get length(){return data.size},key:i=>Array.from(data.keys())[i]??null,getItem:k=>data.get(String(k))??null,setItem:(k,v)=>data.set(String(k),String(v)),removeItem:k=>data.delete(String(k)),clear:()=>data.clear()}}); window.__qaStorage=data;}"""); page.set_default_timeout(9000)
 try:
  page.set_content((root/'index.html').read_text().replace('<head>', '<head><base href="https://briks.test/">'),wait_until='domcontentloaded'); page.locator('#loading').wait_for(state='hidden',timeout=12000)
  page.locator('#homePlay').click(); page.get_by_role('button',name='JUGAR CAMPAÑA',exact=True).click(); page.wait_for_function("document.getElementById('modeLabel').textContent==='CAPÍTULO 01'")
  page.wait_for_function("document.querySelectorAll('#lives .pixel-heart').length===3")
  page.evaluate("window.__qaGame.applyPenalty('drain')")
  page.wait_for_function("document.querySelectorAll('#lives .pixel-heart').length===2")
  page.locator('.life-feedback__title').get_by_text('VIDA PERDIDA',exact=True).wait_for()
  assert page.locator('#lifeFeedbackLayer .life-heart-fall').count()==1
  assert page.locator('.life-feedback__detail').text_content()=='VIDAS RESTANTES · 2'
  checks.append({'step':'life lost: heart detaches, pixel fall and status message','remaining':2,'heart_fx':1})
  page.wait_for_timeout(950)
  assert page.locator('#lifeFeedbackLayer .life-heart-fall').count()==0
  page.evaluate("window.__qaGame.power('life')")
  page.wait_for_function("document.querySelectorAll('#lives .pixel-heart').length===3")
  assert page.locator('#lives .pixel-heart--enter').count()==1
  checks.append({'step':'life gained: new heart pop-in','hearts':3,'entering':1})
  page.wait_for_function("document.querySelectorAll('#lives .pixel-heart--enter').length===0")
  page.evaluate("window.__qaGame.score += 1250")
  page.wait_for_function("() => {const n=Number(document.getElementById('score').textContent);return n>0&&n<1250}")
  intermediate=page.locator('#score').text_content()
  page.wait_for_function("document.getElementById('score').textContent==='001250'")
  checks.append({'step':'HUD score counts upward to authoritative total','intermediate':intermediate,'final':page.locator('#score').text_content()})
  for remaining in (2,1,0):
   page.evaluate("window.__qaGame.applyPenalty('drain')")
   page.wait_for_function(f"document.querySelectorAll('#lives .pixel-heart').length==={remaining}")
   page.wait_for_function("document.querySelector('.life-feedback__title')?.textContent==='VIDA PERDIDA'")
  assert page.locator('.life-feedback__detail').text_content()=='VIDAS RESTANTES · 0'
  page.wait_for_function("document.querySelector('#panelTitle')?.textContent?.length>0")
  checks.append({'step':'last life: feedback survives transition to game-over','remaining':0,'result_title':page.locator('#panelTitle').text_content()})
 except Exception as e: errors.append(str(e))
 b.close(); server.shutdown()
out.write_text(json.dumps({'checks':checks,'errors':errors},ensure_ascii=False,indent=2)); print(out.read_text())
if errors: sys.exit(1)
