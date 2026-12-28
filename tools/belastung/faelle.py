import subprocess,time,json
from playwright.sync_api import sync_playwright
import os;R=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../..');os.makedirs('/tmp/st',exist_ok=True)
f=open(R+'/tools/klicktest/fake.mjs').read()
f=f.replace("if(u.pathname=='/auth/v1/signup')","if(u.pathname=='/sql'){await db.exec(b);return out(200,{})}if(u.pathname=='/q')return out(200,(await db.query(b)).rows);if(u.pathname=='/auth/v1/signup')",1)
open(R+'/tools/klicktest/_st.mjs','w').write(f)
s=subprocess.Popen(['node',R+'/tools/klicktest/_st.mjs']);s2=subprocess.Popen(['python3','-m','http.server','8131','-d',R],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);time.sleep(4)
U='http://localhost:8200/';D='/tmp/st/'
def step(n,fn):
 try: print('*',n,'->',fn())
 except Exception as x: print('! ',n,'FEHLER',str(x).split('\n')[0][:220])
try:
 with sync_playwright() as p:
  b=p.chromium.launch();errs=[]
  def ctx(**k):
   k={'viewport':{'width':390,'height':844},'locale':'de-DE','timezone_id':'Europe/Berlin',**k};c=b.new_context(**k);g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda x:errs.append(str(x)));return c,g
  def user(mail,name,code):
   c,g=ctx();g.goto(U+'#i-'+code);g.fill('#em',mail);g.fill('#pw','geheim123');g.click('form .btn');g.fill('#o-name',name);g.check('#o-a');g.click('form .btn');g.wait_for_selector('text=Wer trifft sich');return c,g
  c,a=user('a@x.de','Ann','START');rpc=lambda g,fn,x={}:g.evaluate("async([f,x])=>{const {api}=await import(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports['./js/api.js']);try{return await api.rpc(f,x)}catch(e){return 'E:'+e.code}}",[fn,x])
  sql=lambda q:a.evaluate("q=>fetch('/sql',{method:'POST',body:q}).then(r=>r.status)",q);q1=lambda q:a.evaluate("q=>fetch('/q',{method:'POST',body:q}).then(r=>r.json())",q)
  sql("update app.profiles set rules_at=now();insert into auth.users(email) select 'f'||g||'@x.de' from generate_series(1,29) g;insert into app.profiles(id,name,district,interests,rules_at) select id,case when email='f1@x.de' then 'Maximiliane-Wilhelmina' when email='f2@x.de' then repeat('W',24) else 'Gast '||email end,'calenberg','{}',now() from auth.users where email like 'f%'")
  st=lambda d:time.strftime('%Y-%m-%dT18:00:00Z',time.gmtime(time.time()+86400*d))
  ev=rpc(a,'create_event',{'category':'music','traits':['english','beginners','free','sober','access','outside','dogs'],'district':'calenberg','place':'X'*120,'starts':st(3),'minutes':720,'min_n':3,'max_n':30,'welcome':'W'*300,'fresh':True,'repeats':7})
  sql(f"insert into app.members(event,person,joined_at) select '{ev}',id,now() from app.profiles where not admin;insert into app.messages(event,author,body,at) select '{ev}',(select id from app.profiles where not admin limit 1),case when g%7=0 then repeat('langeswortohneleerzeichen',18) else 'Nachricht '||g end,now()-(500-g)*interval '1 minute' from generate_series(1,500) g")
  def big():
   t=time.time();a.goto(U+'#e-'+ev);a.wait_for_selector('.hero');ms=round((time.time()-t)*1000);a.wait_for_timeout(300);a.screenshot(path=D+'gross.png',full_page=True);return ms,'ms Breite',a.evaluate('document.documentElement.scrollWidth')
  step('30 Leute, 120 Zeichen Ort',big)
  def chat():
   a.goto(U+'#c-'+ev);a.wait_for_selector('.msg');n=a.locator('.msg').count();a.wait_for_timeout(300);a.screenshot(path=D+'chat.png');return n,'Nachrichten, ganz unten:',a.evaluate('innerHeight+scrollY>=document.documentElement.scrollHeight-2'),a.evaluate('document.documentElement.scrollWidth')
  step('Chat mit 500 Nachrichten',chat)
  def lesen():
   a.evaluate('scrollTo(0,300)');a.wait_for_timeout(200);sql(f"insert into app.messages(event,author,body,at) select '{ev}',(select id from app.profiles where not admin limit 1),'Neu',now()");a.wait_for_selector('.msg:has-text("Neu")');a.wait_for_timeout(200);return 'war bei 300, jetzt',a.evaluate('Math.round(scrollY)')
  step('Oben im Chat lesen, neue Nachricht kommt',lesen)
  # Letzter Platz gleichzeitig
  codes=[rpc(a,'admin_invite') for _ in range(3)]
  c2,x=user('b@x.de','Bob',codes[0]);c3,y=user('c@x.de','Cem',codes[1]);sql("update app.profiles set rules_at=now()")
  e2=rpc(a,'create_event',{'category':'food','traits':[],'district':'list','place':'Ort','starts':st(4),'minutes':60,'min_n':3,'max_n':3,'welcome':''});sql(f"insert into app.members(event,person,joined_at) select '{e2}',id,now() from app.profiles where name like 'Gast%' limit 1")
  for g in (x,y): g.goto(U+'#e-'+e2);g.reload();g.wait_for_selector('text=Verbindlich zusagen');g.click('text=Verbindlich zusagen');g.wait_for_selector('#ok')
  def race():
   x.click('#ok',no_wait_after=True);y.click('#ok',no_wait_after=True);y.wait_for_timeout(1200);return q1(f"select count(*)::int n from app.members where event='{e2}' and left_at is null")[0]['n'],'von 3;',y.inner_text('#toast'),'| Warteliste angeboten:',y.locator('text=Auf die Warteliste').count()
  step('Zwei wollen den letzten Platz',race)
  # Doppelklick anlegen
  def dbl():
   n0=q1("select count(*)::int n from app.events")[0]['n'];x.goto(U+'#new');x.wait_for_selector('.when');x.click('.w-go >> nth=1');x.click('.w-days button:enabled >> nth=3');x.click('[data-h="19"]');x.fill('#n-p','Ort hier');x.evaluate("()=>{const f=document.querySelector('form');f.requestSubmit();f.requestSubmit();f.requestSubmit()}");x.wait_for_selector('.hero');return q1("select count(*)::int n from app.events")[0]['n']-n0,'Treffen'
  step('Dreifach auf Veröffentlichen',dbl)
  # Funkloch
  def off():
   r=[];c2.set_offline(True)
   x.goto(U+'#e-'+e2) if 0 else x.evaluate("location.hash='mine'");x.wait_for_timeout(700);r.append(x.inner_text('#main').strip()[:80]);r.append('Toast: '+x.inner_text('#toast'));x.screenshot(path=D+'offline.png');c2.set_offline(False);x.wait_for_timeout(1500);r.append('nach Rückkehr: '+x.inner_text('#main').strip()[:50]);return r
  step('Funkloch beim Wechseln',off)
  def off2():
   x.evaluate("location.hash='new'");x.wait_for_selector('.when');x.click('.w-go >> nth=1');x.click('.w-days button:enabled >> nth=3');x.click('[data-h="20"]');x.fill('#n-p','Mein langer Ort');c2.set_offline(True);x.click('form >> .btn');x.wait_for_timeout(600);r=[x.inner_text('#toast'),'Ort noch da:',x.input_value('#n-p'),x.input_value('#n-s')];c2.set_offline(False);return r
  step('Funkloch beim Anlegen',off2)
  def lang():
   x.evaluate("Object.defineProperty(document,'hidden',{value:false,configurable:true});document.activeElement.blur();document.dispatchEvent(new Event('visibilitychange'))");x.wait_for_timeout(800);return 'Ort:',x.input_value('#n-p'),'Zeit:',x.input_value('#n-s')
  step('App wechseln und zurück, Formular',lang)
  def nav():
   x.click('#tabs >> text=Entdecken');x.wait_for_selector('.bar');x.go_back();x.wait_for_selector('#n-p');return 'Ort nach Zurück:',repr(x.input_value('#n-p'))
  step('Reiter gewechselt, zurück zum Formular',nav)
  # Langsames Netz
  def slow():
   x.evaluate("window._f=fetch;window.fetch=async(...a)=>{await new Promise(r=>setTimeout(r,2000));return _f(...a)}");t=time.time();x.click('#tabs >> text=Meine');x.wait_for_timeout(500);still=x.inner_text('main h1');act=x.locator('#tabs [aria-current]').inner_text();lb=x.evaluate("document.body.classList.contains('laedt')");x.screenshot(path=D+'laedt.png');x.wait_for_selector('h1:has-text("Meine")');r=('nach 0,5 s noch',still,'| Reiter',act,'| fertig nach',round(time.time()-t,1),'s | Ladeanzeige:',lb);x.evaluate('window.fetch=_f');return r
  step('2 s langsames Netz',slow)
  def bleibt():
   x.wait_for_timeout(600);return 'Balken weg:',not x.evaluate("document.body.classList.contains('laedt')")
  step('danach',bleibt)
  def raeumen():
   x.goto(U+'#new');x.wait_for_selector('#n-p');z=x.input_value('#n-s');x.click('form >> .btn');x.wait_for_selector('.hero');x.click('#tabs >> text=Neues Treffen');x.wait_for_selector('#n-p');return 'Entwurf-Zeit',z,'-> veröffentlicht, Formular leer:',repr(x.input_value('#n-p')),repr(x.input_value('#n-s'))
  step('Entwurf veröffentlichen',raeumen)
  def selbst():
   a.goto(U+'#c-'+ev);a.wait_for_selector('.msg');a.evaluate('scrollTo(0,300)');a.wait_for_timeout(100);a.evaluate("document.querySelector('#say').value='Von mir'");a.evaluate("document.querySelector('form').requestSubmit()");a.wait_for_selector('.msg.me');a.wait_for_timeout(300);return 'eigene Nachricht, unten:',a.evaluate('innerHeight+scrollY>=document.documentElement.scrollHeight-3')
  step('Selbst schreiben',selbst)
  def tot():
   c4,z=ctx();z.goto(U);z.fill('#em','a@x.de');z.fill('#pw','geheim123');c4.set_offline(True);z.click('form .btn');z.wait_for_timeout(500);return z.inner_text('#toast'),'Mail noch da:',z.input_value('#em')
  step('Anmelden ohne Netz',tot)
  def sess():
   y.evaluate("const s=JSON.parse(localStorage['of-session']);s.until=0;s.refresh='kaputt';localStorage['of-session']=JSON.stringify(s)");c3.route('**/token**',lambda r:r.fulfill(status=400,body='{}'));y.goto(U+'#e-'+e2);y.reload();y.wait_for_timeout(1200);r=(y.locator('#em').count(),'Anmeldefeld; Hinweis:',y.inner_text('#toast') or '-','| Modus:',y.locator('form .btn').inner_text());return r
  step('Sitzung abgelaufen',sess)
  print('Seitenfehler',errs)
finally:s.kill();s2.kill();os.remove(R+'/tools/klicktest/_st.mjs')
