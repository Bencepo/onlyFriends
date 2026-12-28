import os;W=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(W+'/../..')+'/';os.makedirs('/tmp/fs',exist_ok=True)
import subprocess,time
from playwright.sync_api import sync_playwright
from PIL import Image
s=subprocess.Popen(['python3','-m','http.server','8124','-d',R],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);f=subprocess.Popen(['node',W+'/fake.mjs']);time.sleep(4);I=[];e=[]
PV='[{"category":"games","district":"lindennord","starts":"2027-01-05T18:00:00Z","min":3,"max":6,"n":3,"held":0}]'
try:
 with sync_playwright() as p:
  b=p.chromium.launch()
  for l in ['maus','feuer','kritzel','plakat','mosh']:
   c=b.new_context(viewport={'width':390,'height':844},locale='de-DE',color_scheme='dark' if l=='feuer' else 'light');c.add_init_script(f"localStorage.setItem('of-look','{l}')");g=c.new_page();g.on('pageerror',lambda x:e.append(str(x)))
   def snap(): g.wait_for_timeout(300);g.screenshot(path='/tmp/fs/l.png');I.append(Image.open('/tmp/fs/l.png').convert('RGB'))
   g.route('**/rpc/preview',lambda r:r.fulfill(status=200,content_type='application/json',body=PV))
   g.goto('http://localhost:8200/#i-ABCD-EFGH');g.wait_for_selector('#em');snap()
   g.goto('http://localhost:8124/?demo');g.wait_for_selector('.ev',timeout=60000);g.evaluate("document.querySelector('#demo').style.display='none'");snap()
   g.click('.ev:has-text("Spieleabend")');g.wait_for_selector('.hero');g.evaluate("document.querySelector('#demo').style.display='none'");snap();g.click('#tabs >> text=Profil');g.wait_for_selector('.ava.me');g.evaluate("document.querySelector('#demo').style.display='none'");snap();g.goto('http://localhost:8124/?demo#rules');g.wait_for_selector('.list6',timeout=60000);g.evaluate("document.querySelector('#demo').style.display='none'");g.wait_for_selector('.list6');snap()
finally:s.kill();f.kill()
W=Image.new('RGB',(395*5,850*5),'#888')
for i,x in enumerate(I): W.paste(x,((i//5)*395,(i%5)*850))
W.save('/tmp/fs/looks.png');print(e)
