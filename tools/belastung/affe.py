# Wildes Tippen in der Demo, mit Fehler-, Ueberlauf- und Tastziel-Pruefung
import subprocess,time,random,sys,os
from playwright.sync_api import sync_playwright
s=subprocess.Popen(['python3','-m','http.server','8130','-d',os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../..')],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);time.sleep(1)
random.seed(7);E={};O={};n=0
try:
 with sync_playwright() as p:
  b=p.chromium.launch()
  for w,h,lo,look in [(390,844,'de-DE','maus'),(320,568,'en-GB','mosh'),(844,390,'de-DE','kritzel'),(1280,800,'en-GB','plakat')]:
   c=b.new_context(reduced_motion='reduce',viewport={'width':w,'height':h},locale=lo,timezone_id='Europe/Berlin');c.add_init_script(f"localStorage.setItem('of-look','{look}');window.open=()=>null");g=c.new_page()
   tr=[]
   def err(x): E.setdefault(x[:200],[]).append(tr[-4:])
   g.on('pageerror',lambda x:err('PAGE '+str(x)));g.on('console',lambda m:err('CON '+m.text) if m.type=='error' else None)
   g.goto('http://localhost:8130/?demo');g.wait_for_selector('.ev',timeout=60000);t=time.time()
   while time.time()-t<int(os.environ.get('SEK','60')):
    n+=1
    if not g.url.startswith('http://localhost:8130'): raus=globals().get('raus',0)+1; g.goto('http://localhost:8130/?demo'); g.wait_for_selector('.ev',timeout=60000)
    try:
     r=random.random()
     if r<.05: i=random.randrange(5);g.evaluate("i=>{const s=document.querySelector('#d-who');if(s){s.selectedIndex=i;s.dispatchEvent(new Event('change',{bubbles:true}))}}",i);tr.append('who')
     elif r<.08: g.evaluate("()=>{const s=document.querySelector('#d-time');if(s&&s.options.length>1){s.selectedIndex=1+Math.floor(Math.random()*(s.options.length-1));s.dispatchEvent(new Event('change',{bubbles:true}))}}");tr.append('time')
     elif r<.13: g.go_back(timeout=1000);tr.append('back')
     elif r<.2: g.evaluate("()=>document.querySelectorAll('main input:not([type=hidden]):not([type=checkbox]):not([type=radio]),main textarea,dialog textarea').forEach(x=>{x.value=x.type==='number'?'5':['Hallo zusammen','Äöü <b>x</b> & \\'','W'.repeat(40)][Math.floor(Math.random()*3)]})");tr.append('fill')
     else:
      x=g.evaluate("()=>{const root=document.querySelector('dialog[open]')||document;const l=[...root.querySelectorAll('a[href^=\"#\"],button:not([disabled]),label input,summary')].filter(e=>e.getClientRects().length&&!e.matches('[data-do=del],[data-do=logout]'));if(!l.length)return null;const e=l[Math.floor(Math.random()*l.length)];const n=(e.dataset.do||e.getAttribute('href')||e.name||e.tagName)+' '+(e.innerText||'').slice(0,20);e.click();if(Math.random()<.15)e.click();return n}");tr.append(str(x))
     g.wait_for_timeout(random.choice([10,40,150]))
     o=g.evaluate("()=>{const W=document.documentElement.clientWidth;if(document.documentElement.scrollWidth<=W+1)return null;const e=[...document.querySelectorAll('main *')].find(x=>x.getBoundingClientRect().right>W+2);return location.hash.replace(/[0-9a-f-]{36}/,'ID')+' '+(e?e.tagName+'.'+e.className:'?')}")
     if o:O.setdefault(f'{w} {look} {o}',0);O[f'{w} {look} {o}']+=1
    except Exception as x:
     if 'closed' in str(x): raise
   print(w,look,'Schritte bisher',n,'leer?',g.evaluate("document.querySelector('#main').innerText.length"));sys.stdout.flush()
finally:s.kill()
for k,v in E.items(): print(len(v),k,v[0])
print('Ueberlauf',O,'| App per Zurueck verlassen:',globals().get('raus',0))
