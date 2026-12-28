import os;W=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(W+'/../..')+'/';os.makedirs('/tmp/fs',exist_ok=True)
import subprocess,time
from playwright.sync_api import sync_playwright
from PIL import Image
s=subprocess.Popen(['python3','-m','http.server','8124','-d',R],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);time.sleep(1);I=[];e=[]
try:
 with sync_playwright() as p:
  b=p.chromium.launch()
  for l,w,sch in [('maus',390,'light'),('kritzel',390,'dark'),('plakat',390,'dark'),('mosh',320,'dark')]:
   c=b.new_context(viewport={'width':w,'height':844},locale='de-DE',color_scheme=sch);c.add_init_script(f"localStorage.setItem('of-look','{l}')");g=c.new_page();g.on('pageerror',lambda x:e.append(str(x)))
   def snap(): g.wait_for_timeout(300);g.evaluate("document.querySelector('#demo').style.display='none'");g.screenshot(path='/tmp/fs/l.png');I.append(Image.open('/tmp/fs/l.png').convert('RGB'));print(l,g.evaluate('document.documentElement.scrollWidth-innerWidth'))
   if l=='maus':
    g.route('**/schema.txt',lambda r:(time.sleep(2),r.continue_()));g.goto('http://localhost:8124/?demo',wait_until='commit');g.wait_for_selector('.boot svg');g.wait_for_timeout(1300);g.screenshot(path='/tmp/fs/l.png');I.append(Image.open('/tmp/fs/l.png').convert('RGB'))
   else: g.goto('http://localhost:8124/?demo')
   g.wait_for_selector('.ev',timeout=60000);
   if l!='maus': snap()
   g.select_option('#f-d','langenhagen');g.wait_for_selector('.apart');snap()
   g.click('#tabs >> text=Neues Treffen');g.wait_for_selector('#n-p');snap()
   g.click('#tabs >> text=Meine');g.wait_for_selector('.ev');g.click('.ev:has-text("Spieleabend")');g.wait_for_selector('.hero');g.click('text=Zum Chat');g.wait_for_selector('.msg');snap()
finally:s.kill()
W=Image.new('RGB',(395*4,850*4),'#888')
for i,x in enumerate(I): W.paste(x,((i//4)*395,(i%4)*850))
W.save('/tmp/fs/rest.png');print(e)
