import os;W=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(W+'/../..')+'/';os.makedirs('/tmp/fs',exist_ok=True)
import subprocess,time
from playwright.sync_api import sync_playwright
f=open(W+'/fake.mjs').read().replace("values('START',true)`)","values('START',true);insert into app.push_keys(public_key) values('BMvHvrPvTS4dLeJpFdDUHu9QDXSO6n_sZtkpqvAZ__Kf7nedYZaIID0MpmQDCqQMlOLWmSRV_m5BdmFRLztLqPA')`)").replace("if(u.pathname=='/auth/v1/signup')","if(u.pathname=='/dbg')return out(200,(await db.query('select (select count(*)::int from app.push_subs) subs,(select string_agg(kind,\\',\\') from app.outbox) o')).rows[0]);if(u.pathname=='/auth/v1/signup')")
open(W+'/fakep.mjs','w').write(f)
s=subprocess.Popen(['node',W+'/fakep.mjs']);time.sleep(4)
stub="""(()=>{let sub=null;const mk=()=>({endpoint:'https://fcm.googleapis.com/fcm/send/abc',toJSON(){return{endpoint:this.endpoint,keys:{p256dh:'k',auth:'a'}}},unsubscribe:async()=>{sub=null;localStorage.removeItem('x');return true}});if(localStorage.getItem('x'))sub=mk();
let perm=localStorage.getItem('perm')||'default';Object.defineProperty(Notification,'permission',{get:()=>perm});Notification.requestPermission=async()=>{perm='granted';localStorage.setItem('perm',perm);return perm};
PushManager.prototype.getSubscription=async()=>sub;PushManager.prototype.subscribe=async o=>{if(o.applicationServerKey.length!==65)throw 1;localStorage.setItem('x',1);return sub=mk()}})()"""
try:
 with sync_playwright() as p:
  b=p.chromium.launch();e=[]
  def ctx(**k):
   c=b.new_context(viewport={'width':390,'height':844},locale='de-DE',**k);g=c.new_page();g.on('pageerror',lambda x:e.append(str(x)));g.on('console',lambda m:e.append(m.text) if m.type=='error' else None);return c,g
  c,g=ctx();c.add_init_script(stub);dbg=lambda:g.evaluate("fetch('/dbg').then(r=>r.json())")
  g.goto('http://localhost:8200/#i-START');g.fill('#em','a@x.de');g.fill('#pw','geheim123');g.click('form .btn');g.wait_for_selector('.rule')
  for i in range(6): g.wait_for_selector(f'text=Regel {i+1} von 6');g.click('.rule .btn')
  for n in range(5): g.click('[data-do=answerQ][data-n="0"]');g.click('[data-do=nextQ]')
  g.wait_for_selector('text=Bestanden');g.click('.rule .btn');g.fill('#o-name','Ann');g.check('#o-a');g.click('form .btn');g.wait_for_selector('.av-grid');g.click('[data-do=avSave]');g.wait_for_selector('.ava.me');g.click('#tabs >> text=Entdecken');g.wait_for_selector('text=Benachrichtigungen');g.screenshot(path='/tmp/fs/p1.png')
  g.click('text=Einschalten');g.wait_for_selector('[data-do=pushOn]',state='detached');print(dbg());assert g.locator('main >> text=Benachrichtigungen').count()==0
  g.click('#tabs >> text=Profil');g.wait_for_selector('text=Auf diesem Gerät eingeschaltet');g.locator('text=Auf diesem Gerät').scroll_into_view_if_needed();g.screenshot(path='/tmp/fs/p2.png')
  g.reload();g.wait_for_selector('#tabs a');g.wait_for_timeout(500);print('reload',dbg())
  g.evaluate("navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{go:'#new'}}))");g.wait_for_selector('#n-p');print('open ok')
  g.click('#tabs >> text=Profil');g.click('text=Abmelden');g.wait_for_selector('#em');print('logout',dbg())
  st=c.storage_state()
  c2,h=ctx(user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1');c2.add_init_script("delete window.PushManager")
  h.goto('http://localhost:8200/');h.click('text=Schon dabei');h.fill('#em','a@x.de');h.fill('#pw','geheim123');h.click('form .btn');h.wait_for_selector('text=Zum Home-Bildschirm');h.screenshot(path='/tmp/fs/p3.png');h.click('text=Später');h.wait_for_selector('.box.hot',state='detached');print('err',e)
finally:s.kill()
