# Ohne Netz: Server aus, App neu laden, eigene Treffen muessen lesbar bleiben
import os;W=os.path.dirname(os.path.abspath(__file__));os.makedirs('/tmp/fs',exist_ok=True)
import subprocess,time
from playwright.sync_api import sync_playwright
an=lambda:(subprocess.Popen(['node',W+'/fake.mjs']),time.sleep(4))[0]
s=an();U='http://localhost:8200/'
try:
 with sync_playwright() as p:
  b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844},locale='de-DE',timezone_id='Europe/Berlin');g=c.new_page();e=[];g.on('pageerror',lambda x:e.append(str(x)))
  g.goto(U+'#i-START');g.fill('#em','a@x.de');g.fill('#pw','geheim123');g.click('form .btn');g.fill('#o-name','Ann');g.check('#o-a');g.click('form .btn');g.wait_for_selector('text=Wer trifft sich')
  neu=lambda ort:g.evaluate("""async o=>{const {api}=await import(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports['./js/api.js']);await api.rpc('accept_rules');const d=new Date(Date.now()+3*864e5);d.setHours(19,0,0,0);return api.rpc('create_event',{category:'games',traits:[],district:'list',place:o,starts:d.toISOString(),minutes:120,min_n:3,max_n:6,welcome:''})}""",ort)
  i=neu('Gartenhaus 7');g.reload();g.wait_for_selector('.ev');g.wait_for_function("caches.keys().then(k=>k.some(x=>x.startsWith('fs-')))");g.wait_for_function("JSON.parse(localStorage['fs-offline']).ev");g.wait_for_timeout(500)
  print('gespeichert',g.evaluate("Object.keys(JSON.parse(localStorage['fs-offline'])).join()"),'| Dateien',g.evaluate("caches.keys().then(k=>caches.open(k[0])).then(c=>c.keys()).then(k=>k.length)"))
  s.kill();time.sleep(.5)
  g.reload();g.wait_for_selector('.netz');g.screenshot(path='/tmp/fs/o1.png');g.click('.ev');g.wait_for_selector('text=Gartenhaus 7');g.screenshot(path='/tmp/fs/o2.png');assert g.locator('.netz').count()
  g.click('text=Zum Chat');g.wait_for_selector('.retry');g.click('#tabs >> text=Meine');g.wait_for_selector('.ev');g.click('#tabs >> text=Neues Treffen');g.wait_for_selector('.when');g.click('#tabs >> text=Entdecken');g.wait_for_selector('.netz')
  g.reload();g.wait_for_selector('.netz');print('Kaltstart ohne Netz ok')
  # Abmelden loescht die Kopie
  g.evaluate("location.hash='mine'");g.wait_for_selector('.ev');g.evaluate("import(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports['./js/api.js']).then(m=>m.api.logout())");print('nach Abmelden',g.evaluate("localStorage['fs-offline']??'leer'"),e)
finally:s.kill()
