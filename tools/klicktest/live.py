# Zwei Handys gleichzeitig: kommt alles von selbst an, bleibt dabei alles ruhig stehen?
import os,re,subprocess,time
W=os.path.dirname(os.path.abspath(__file__));os.makedirs('/tmp/fs',exist_ok=True)
from playwright.sync_api import sync_playwright
U='http://localhost:8200/';s=subprocess.Popen(['node',W+'/fake.mjs']);time.sleep(4)
def rpc(g,fn,a={}): return g.evaluate("""async([fn,a])=>{const s=JSON.parse(localStorage.getItem('of-session'));const r=await fetch('/rest/v1/rpc/'+fn,{method:'POST',body:JSON.stringify(a),headers:{Authorization:'Bearer '+s.access}});return r.json()}""",[fn,a])
def dauer(g,sel,ms=3000):
 t=time.time();g.wait_for_selector(sel,timeout=ms);return round((time.time()-t)*1000)
try:
 with sync_playwright() as p:
  b=p.chromium.launch();errs=[]
  def user(name,code):
   g=b.new_context(viewport={'width':390,'height':844},locale='de-DE').new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.goto(U);g.fill('#em',name+'@x.de');g.fill('#pw','geheim123');g.click('form .btn');g.wait_for_selector('#o-code')
   g.fill('#o-code',code);g.fill('#o-name',name);g.check('#o-a');g.click('form .btn');g.wait_for_selector('#tabs a');rpc(g,'accept_rules');g.reload();g.wait_for_selector('text=Wer trifft sich');return g
  a=user('Ann','start');c=user('Bob',rpc(a,'admin_invite'));a.wait_for_timeout(700)
  neu=lambda ort,h=72:rpc(a,'create_event',{'category':'food','traits':[],'district':'list','place':ort,'starts':a.evaluate(f'new Date(Date.now()+{h}*36e5).toISOString()'),'minutes':120,'min_n':3,'max_n':5,'welcome':''})
  e=neu('Ort 1');print('Neues Treffen in der Liste nach ms',dauer(c,f'a.ev[href="#e-{e}"]'))
  # Karte bleibt dasselbe Element, wenn eine zweite dazukommt
  c.evaluate("window.k=document.querySelector('a.ev')");f=neu('Ort 2',96);dauer(c,f'a.ev[href="#e-{f}"]');assert c.evaluate('document.contains(window.k)')
  a.goto(U+'#e-'+e);a.wait_for_selector('text=Wer kommt');c.click(f'a.ev[href="#e-{e}"]');c.wait_for_selector('text=Verbindlich zusagen');c.click('text=Verbindlich zusagen');c.click('#ok');c.wait_for_selector('text=Zum Chat')
  a.wait_for_function("document.querySelector('#main').innerText.includes('Bob')",timeout=3000);print('Zusage beim Host angekommen')
  for g in(a,c): g.click('text=Zum Chat');g.wait_for_selector('#say')
  a.fill('#say','halb getippt');a.focus('#say');c.fill('#say','Hallo Ann');t=time.time();c.click('text=Senden');assert c.locator('.msg:has-text("Hallo Ann")').count()==1;assert c.input_value('#say')=='';print('Eigene Nachricht sichtbar nach ms',round((time.time()-t)*1000))
  print('Nachricht beim anderen nach ms',dauer(a,'.msg:has-text("Hallo Ann")'));assert a.input_value('#say')=='halb getippt';assert a.evaluate("document.activeElement.id")=='say'
  c.wait_for_timeout(500);assert c.locator('.msg').count()==1 and c.locator('.msg.geht').count()==0
  # Schnell hintereinander
  for i in range(5): c.fill('#say',f'Nr {i}');c.press('#say','Enter');c.wait_for_function("!document.querySelector('.geht')")
  a.wait_for_selector('.msg:has-text("Nr 4")',timeout=3000);assert a.locator('.msg').count()==6,a.locator('.msg').count()
  # Kein Netz: Text kommt zurueck ins Feld
  c.context.set_offline(True);c.fill('#say','geht nicht raus');c.press('#say','Enter');c.wait_for_function("document.querySelector('#say').value==='geht nicht raus'");assert c.locator('.msg').count()==6
  rpc(a,'say',{'event':e,'body':'waehrend Funkloch','relevant':False});c.context.set_offline(False);print('Nach dem Funkloch nachgeholt nach ms',dauer(c,'.msg:has-text("waehrend Funkloch")',9000));assert c.input_value('#say')=='geht nicht raus'
  # Bekannte Seiten stehen sofort da, auch wenn das Netz traege ist
  c.goto(U+'#feed');c.wait_for_selector('a.ev');ms=c.evaluate("""async e=>{const f=window.fetch;window.fetch=async(...a)=>{await new Promise(r=>setTimeout(r,1500));return f(...a)};const t=performance.now();location.hash='e-'+e;while(!document.querySelector('#main').innerText.includes('Wer kommt'))await new Promise(requestAnimationFrame);const d=performance.now()-t;window.fetch=f;return Math.round(d)}""",e);print('Bekannte Seite bei traegem Netz nach ms',ms);assert ms<200;c.wait_for_timeout(1700)
  # Scrollstand der Liste
  for i in range(3): neu(f'Ort {i+3}',100+i*5)
  c.goto(U+'#feed');c.wait_for_function("document.querySelectorAll('a.ev').length>=4",timeout=4000);c.wait_for_timeout(500);c.evaluate('scrollTo(0,300)');c.wait_for_timeout(100);c.evaluate(f"location.hash='e-{e}'");c.wait_for_selector('text=Wer kommt');assert c.evaluate('scrollY')==0;c.go_back();c.wait_for_selector('a.ev');c.wait_for_timeout(300);y=c.evaluate('scrollY');print('Scrollstand',y);assert abs(y-300)<5
  # Absage durch den Host
  c.evaluate(f"location.hash='e-{e}'");c.wait_for_selector('text=Wer kommt');rpc(a,'cancel_event',{'event':e});c.wait_for_function("document.querySelector('#main').innerText.includes('bgesagt')",timeout=3000);print('Absage angekommen')
  # Abmelden: nichts vom Vorgaenger bleibt, Verbindung zu
  c.goto(U+'#profile');c.click('[data-do=logout]');c.wait_for_selector('#em');assert 'Bob' not in c.inner_text('body')
  assert not errs,errs;print('live ok')
finally:s.kill()
