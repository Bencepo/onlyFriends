import os;W=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(W+'/../..')+'/';os.makedirs('/tmp/fs',exist_ok=True)
import subprocess,time
from playwright.sync_api import sync_playwright
from PIL import Image
s=subprocess.Popen(['python3','-m','http.server','8124','-d',R],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);time.sleep(1);I=[];e=[]
try:
 with sync_playwright() as p:
  b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':844},locale='de-DE');g=c.new_page();g.on('pageerror',lambda x:e.append(str(x)));g.on('console',lambda m:e.append(m.text) if m.type=='error' else None)
  def snap(full=True): g.wait_for_timeout(300);g.evaluate("document.querySelector('#demo').style.display='none'");g.screenshot(path='/tmp/fs/l.png',full_page=full);I.append(Image.open('/tmp/fs/l.png').convert('RGB').crop((0,0,390,1400)));g.evaluate("document.querySelector('#demo').style.display=''")
  g.goto('http://localhost:8124/?demo');g.wait_for_selector('.ev',timeout=60000)
  g.click('#tabs >> text=Profil');g.wait_for_selector('.goal');snap(False);g.click('text=Avatar ändern');g.click('.av-tabs >> text=Kopf');snap()
  g.click('.av-grid >> text=Zylinder');g.wait_for_timeout(200);print(g.is_disabled('[data-do=avSave]'));snap(False)
  g.click('.av-tabs >> text=Tattoo');snap()
  g.select_option('#d-who',label=[x for x in g.locator('#d-who option').all_inner_texts() if 'Paul' in x][0]);g.wait_for_timeout(400);g.click('#tabs >> text=Profil');g.wait_for_selector('.goal');snap(False)
  # Feier: gespeicherten Stand leeren
  g.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('fs-verdient')).forEach(k=>localStorage.removeItem(k))");o=g.locator('#d-who option').all_inner_texts();g.select_option('#d-who',label=[x for x in o if 'Mira' in x][0]);g.wait_for_timeout(400)
  v=g.locator('#d-time option').nth(1).get_attribute('value');g.select_option('#d-time',v);g.wait_for_selector('dialog[open]');snap(False)
  g.click('text=Gleich aufsetzen');g.wait_for_selector('.av-grid');g.click('text=Speichern');g.wait_for_selector('.ava.me');snap(False)
finally:s.kill()
W=Image.new('RGB',(395*4,1405*2),'#888')
for i,x in enumerate(I): W.paste(x,((i%4)*395,(i//4)*1405))
W.save('/tmp/fs/avatar.png');print(e)
