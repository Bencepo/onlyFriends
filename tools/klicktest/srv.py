import os;W=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(W+'/../..')+'/';os.makedirs('/tmp/fs',exist_ok=True)
import subprocess,time
from playwright.sync_api import sync_playwright
def datum(g):
 g.wait_for_selector('.when')
 if g.locator('.w-days button:enabled').count()<4: g.click('.w-go >> nth=1')
 g.locator('.w-days button:enabled').nth(3).click();g.click('.w-hours [data-h="19"]')
s=subprocess.Popen(['node',W+'/fake.mjs']);time.sleep(4)
try:
 with sync_playwright() as p:
  b=p.chromium.launch();errs=[]
  def quiz(g,name):
   for n in range(12):
    g.wait_for_selector('.rule')
    if g.locator('text=Bestanden').count(): break
    k='1' if n==0 else '0'
    if n==1 and name=='Ann': g.screenshot(path='/tmp/fs/s-q0.png')
    g.click(f'[data-do=answerQ][data-n="{k}"]');g.wait_for_selector('[data-do=nextQ]')
    if name=='Ann' and n<2: g.screenshot(path=f'/tmp/fs/s-q{n+1}.png')
    g.click('[data-do=nextQ]')
   print('quiz rounds',n);assert n==6
   if name=='Ann': g.screenshot(path='/tmp/fs/s-q3.png')
  def user(mail,name,code,url='http://localhost:8200/'):
   g=b.new_context(viewport={'width':390,'height':844},locale='de-DE').new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.goto(url);g.wait_for_selector('#em')
   g.wait_for_timeout(400);g.screenshot(path=f'/tmp/fs/s-auth-{name}.png',full_page=True)
   g.fill('#em',mail);g.fill('#pw','geheim123');g.click('form .btn');g.wait_for_selector('#o-code');(g.fill('#o-code',code) if code else print('prefilled',g.input_value('#o-code')));g.fill('#o-name',name);g.check('#o-a')
   if name=='Ann': g.screenshot(path='/tmp/fs/s-onboard.png',full_page=True)
   g.click('form .btn');g.wait_for_selector('#tabs a');g.wait_for_selector('text=Wer trifft sich');return g
  def regeln(g,name):
   g.wait_for_selector('.list6');g.screenshot(path=f'/tmp/fs/s-rules-{name}.png',full_page=True);g.click('text=Weiter zum kurzen Test');quiz(g,name);g.click('text=Ich stimme allen Regeln zu')
  a=user('a@x.de','Ann','start');a.click('text=Profil');a.click('main >> text=Verwaltung');a.click('text=Neue Einladung');a.wait_for_selector('.codes button');code=a.inner_text('.codes button')
  a.goto('http://localhost:8200/#new');regeln(a,'Ann');a.wait_for_selector('#n-p');datum(a);a.fill('#n-p','<img src=x onerror=alert(1)>');a.click('form >> text=Treffen veröff');a.wait_for_selector('text=Wer kommt');h=a.evaluate('location.hash')
  c=user('b@x.de','Bob','','http://localhost:8200/#i-'+code);c.goto('http://localhost:8200/'+h);c.wait_for_selector('text=Verbindlich zusagen');c.click('text=Verbindlich zusagen');regeln(c,'Bob');c.click('text=Verbindlich zusagen');c.click('#ok');c.wait_for_selector('text=Zum Chat');c.click('text=Zum Chat');c.fill('#say','Hallo Ann');c.click('text=Senden')
  a.click('text=Zum Chat');a.wait_for_selector('text=Hallo Ann');a.fill('#say','halb getippt');c.fill('#say','Noch eine');c.click('text=Senden');a.wait_for_selector('text=Noch eine',timeout=9000);assert a.input_value('#say')=='halb getippt'
  a.goto('http://localhost:8200/'+h);a.click('text=Treffen bearbeiten');a.click('.w-tabs button >> nth=1');a.click('.w-hours [data-h="20"]');a.click('.w-mins button:has-text("20:15")');a.fill('#n-p','Neuer Ort 7');a.screenshot(path='/tmp/fs/s-edit.png',full_page=True);a.click('form >> text=Speichern');a.click('#ok');a.wait_for_selector('b:has-text("Neuer Ort 7")')
  c.goto('http://localhost:8200/'+h);c.wait_for_selector('text=Zeit oder Ort haben sich');c.screenshot(path='/tmp/fs/s-moved.png',full_page=True);c.click('[data-do=moveOk]');c.wait_for_selector('text=Zeit oder Ort haben sich',state='detached')
  c.click('.fb button');c.fill('dialog textarea','Der Knopf klemmt');c.screenshot(path='/tmp/fs/s-fb.png');c.click('dialog >> text=Senden');c.wait_for_selector('text=ist angekommen');a.goto('http://localhost:8200/#admin');a.wait_for_selector('text=Der Knopf klemmt');a.screenshot(path='/tmp/fs/s-admin.png',full_page=True)
  c.click('[data-do=cal]');c.wait_for_selector('text=Google Kalender')
  h1=c.get_attribute('dialog a:has-text("Apple, Outlook")','href');r=c.request.get(h1);print(r.status,r.headers['content-type']);print(r.text());assert 'Neuer Ort 7' not in r.text() and 'Genauer Treffpunkt' in r.text()
  c.click('dialog >> text=Schließen')
  c.click('text=Zum Chat');c.wait_for_selector('.msg');c.reload();c.wait_for_selector('.msg');c.goto('http://localhost:8200/#profile');c.click('[data-do=logout]');c.wait_for_selector('#em');c.fill('#em','b@x.de');c.fill('#pw','falsch123');c.click('form .btn');c.wait_for_timeout(500);print(c.inner_text('#toast'));c.click('text=Passwort vergessen');c.wait_for_selector('text=Code schicken');assert c.input_value('#em')=='b@x.de';c.screenshot(path='/tmp/fs/s-forgot.png');c.click('text=Code schicken');c.wait_for_selector('text=Neues Passwort');c.screenshot(path='/tmp/fs/s-reset.png')
  c.fill('input[name=code]','999999');c.fill('input[name=password]','neuesPasswort1');c.click('form .btn');c.wait_for_selector('#toast.on >> text=abgelaufen');c.fill('input[name=code]','123 456');c.click('form .btn');c.wait_for_selector('#tabs a');c.goto('http://localhost:8200/#profile');c.click('[data-do=logout]');c.wait_for_selector('#em')
  c.fill('#em','b@x.de')
  c.fill('#pw','neuesPasswort1');c.click('form .btn');c.wait_for_selector('#tabs a');print('server mode ok',errs)
finally:s.kill()
