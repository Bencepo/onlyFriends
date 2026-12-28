import os;W=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(W+'/../..')+'/';os.makedirs('/tmp/fs',exist_ok=True)
import subprocess,time
from playwright.sync_api import sync_playwright
s=subprocess.Popen(['node',W+'/fake.mjs']);time.sleep(4)
try:
 with sync_playwright() as p:
  b=p.chromium.launch();errs=[]
  def quiz(g,name):
   for n in range(12):
    g.wait_for_selector('.rule')
    if g.locator('text=Bestanden').count(): break
    k='1' if n==0 else '0'
    if n==1 and name=='Ann': g.screenshot(path='s-q0.png')
    g.click(f'[data-do=answerQ][data-n="{k}"]');g.wait_for_selector('[data-do=nextQ]')
    if name=='Ann' and n<2: g.screenshot(path=f's-q{n+1}.png')
    g.click('[data-do=nextQ]')
   print('quiz rounds',n);assert n==6
   if name=='Ann': g.screenshot(path='s-q3.png')
  def user(mail,name,code,url='http://localhost:8200/'):
   g=b.new_context(viewport={'width':390,'height':844},locale='de-DE').new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.goto(url);g.wait_for_selector('#em')
   g.wait_for_timeout(400);g.screenshot(path=f's-auth-{name}.png',full_page=True)
   g.fill('#em',mail);g.fill('#pw','geheim123');g.click('form .btn');g.wait_for_selector('.rule')
   for i in range(6):
    g.wait_for_selector(f'text=Regel {i+1} von 6')
    if name=='Ann': g.screenshot(path=f's-r{i}.png')
    g.click('.rule .btn')
   quiz(g,name);g.click('.rule .btn');g.wait_for_selector('#o-code');(g.fill('#o-code',code) if code else print('prefilled',g.input_value('#o-code')));g.fill('#o-name',name);g.check('#o-a')
   if name=='Ann': g.screenshot(path='s-onboard.png',full_page=True)
   g.click('form .btn');g.wait_for_selector('#tabs a');return g
  a=user('a@x.de','Ann','start');a.click('text=Profil');a.click('main >> text=Verwaltung');a.click('text=Neue Einladung');a.wait_for_selector('.codes button');code=a.inner_text('.codes button')
  a.goto('http://localhost:8200/#new');a.wait_for_selector('#n-p');a.fill('#n-p','<img src=x onerror=alert(1)>');a.click('form >> text=Treffen veröff');a.wait_for_selector('text=Wer kommt');h=a.evaluate('location.hash')
  c=user('b@x.de','Bob','','http://localhost:8200/#i-'+code);c.goto('http://localhost:8200/'+h);c.wait_for_selector('text=Verbindlich zusagen');c.click('text=Verbindlich zusagen');c.click('#ok');c.wait_for_selector('text=Zum Chat');c.click('text=Zum Chat');c.fill('#say','Hallo Ann');c.click('text=Senden')
  a.click('text=Zum Chat');a.wait_for_selector('text=Hallo Ann');a.fill('#say','halb getippt');c.fill('#say','Noch eine');c.click('text=Senden');a.wait_for_selector('text=Noch eine',timeout=9000);assert a.input_value('#say')=='halb getippt'
  c.reload();c.wait_for_selector('.msg');c.goto('http://localhost:8200/#profile');c.click('text=Abmelden');c.wait_for_selector('#em');c.click('text=Schon dabei');c.fill('#em','b@x.de');c.fill('#pw','falsch123');c.click('form .btn');c.wait_for_timeout(500);print(c.inner_text('#toast'))
  c.fill('#pw','geheim123');c.click('form .btn');c.wait_for_selector('#tabs a');print('server mode ok',errs)
finally:s.kill()
