import os;W=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(W+'/../..')+'/';os.makedirs('/tmp/fs',exist_ok=True)
import sys,re
from playwright.sync_api import sync_playwright
def datum(g):
 g.wait_for_selector('.when')
 if g.locator('.w-days button:enabled').count()<4: g.click('.w-go >> nth=1')
 g.locator('.w-days button:enabled').nth(3).click();g.click('.w-hours [data-h="19"]')
import subprocess,time
srv=subprocess.Popen(['python3','-m','http.server','8123','-d',R],stderr=subprocess.DEVNULL)
time.sleep(1); O='/tmp/fs/'
try:
 with sync_playwright() as p:
  b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},locale='de-DE',timezone_id='Europe/Berlin'); g=c.new_page();g.add_locator_handler(g.locator('dialog:has(.won)'),(lambda q:lambda:q.click('dialog [data-do=shut]'))(g)); errs=[]
  g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None); g.on('pageerror',lambda e:errs.append(str(e)))
  t=time.time(); g.goto('http://localhost:8123/?demo'); g.wait_for_selector('.ev',timeout=20000); print('boot',round(time.time()-t,1))
  def wide(n):
   w=g.evaluate('document.documentElement.scrollWidth'); print(n,'scrollW',w); g.screenshot(path=O+n+'.png')
  def who(n): g.select_option('#d-who',label='Du bist '+n); g.wait_for_timeout(700)
  def jump(l): g.select_option('#d-time',label=l); g.wait_for_timeout(900)
  wide('1-feed')
  g.click('.ev:has-text("Spieleabend")'); g.wait_for_selector('h2:has-text("Wer kommt")'); wide('2-event')
  who('Sofie'); assert g.locator('text=Den genauen Treffpunkt sehen').count(); g.click('text=Verbindlich zusagen'); g.click('#ok'); g.wait_for_selector('dialog >> text=Bring gern'); g.click('dialog >> text=Schließen')
  g.click('text=Zum Chat'); g.wait_for_selector('.msg'); g.fill('#say','Freu mich!'); g.click('text=Senden'); g.wait_for_selector('.msg.me'); wide('3-chat')
  g.click('main >> text=Zurück'); g.wait_for_selector('h2:has-text("Wer kommt")')
  jump('Bis zum Beginn'); wide('4-checkin'); who('Kim'); g.click('text=Check-in-Code zeigen'); g.wait_for_function("document.querySelector('#dg')?.textContent.length>5"); wide('5-door'); code=g.inner_text('#dg'); g.click('dialog >> text=Schließen')
  who('Sofie'); g.fill('#k','000000'); g.click('form >> text=Einchecken'); g.wait_for_timeout(600); print('toast',g.inner_text('#toast')); g.fill('#k',code); g.click('form >> text=Einchecken'); g.wait_for_selector('text=Eingecheckt. Viel Spaß!'); 
  jump('Bis nach dem Ende'); who('Paul'); g.click('text=Ich war da'); g.wait_for_selector('text=Einspruch läuft'); wide('6-object'); who('Kim'); g.locator('.person:has-text("Paul") >> [data-do=confirm]').click(); g.wait_for_timeout(600)
  g.locator('.person:has-text("Sofie") >> [data-do=again]').click(); g.wait_for_timeout(500); who('Sofie'); g.locator('.person:has-text("Kim") >> [data-do=again]').click(); g.wait_for_selector('text=Beide gern wieder'); g.screenshot(path=O+'n2.png',full_page=True); who('Kim'); jump('Bis zur Wertung'); print([x.replace('\n',' ') for x in g.locator('.person').all_inner_texts()])
  jump('Bis der Chat verschwindet'); g.click('text=Zum Chat'); g.wait_for_timeout(500); print('gone',g.locator('text=Der Chat ist gelöscht').count())
  g.click('#tabs >> text=Neues Treffen'); g.wait_for_selector('#n-p'); g.screenshot(path=O+'n4.png',full_page=True); datum(g); g.fill('#n-p','Teststraße 1'); g.click('text=Treffen veröffentlichen'); g.wait_for_selector('h2:has-text("Wer kommt")'); wide('8-created')
  eid=g.evaluate('location.hash'); who('Mira'); g.click('text=Verbindlich zusagen'); g.click('#ok'); g.wait_for_selector('text=Zum Chat'); g.locator('.person:has-text("Kim") [data-do=person]').click(); g.click('dialog >> text=Melden'); g.click('dialog >> text=Belästigung'); g.wait_for_timeout(500)
  who('Kim'); g.click('#tabs >> text=Entdecken'); g.wait_for_selector('.wish'); g.locator('.wish').first.scroll_into_view_if_needed(); g.wait_for_timeout(200); wide('n1'); g.click('text=Treffen machen') if g.locator('text=Treffen machen').count() else print('KEIN WUNSCH'); g.wait_for_timeout(500); print('cat',g.locator('input[name=category]:checked').get_attribute('value')if g.locator('input[name=category]').count() else None)
  g.click('#tabs >> text=Profil'); g.wait_for_selector('main >> text=Verwaltung'); wide('9-profile'); g.screenshot(path=O+'n3.png',full_page=True); g.click('main >> text=Verwaltung'); g.wait_for_selector('text=Offene Meldungen'); g.click('text=Neue Einladung'); g.wait_for_timeout(500); wide('10-admin')
  g.click('#tabs >> text=Meine'); g.wait_for_timeout(500); g.click('#tabs >> text=Profil'); g.locator('input[value=en]').click(); g.wait_for_timeout(500); g.click('#tabs >> text=Discover'); g.wait_for_timeout(600)
  g.evaluate("document.documentElement.dataset.theme='dark'"); g.set_viewport_size({'width':1000,'height':760}); g.wait_for_timeout(300); wide('11-wide-dark'); g.set_viewport_size({'width':350,'height':700}); wide('12-tiny')
  print('ERR',errs)
finally: srv.kill()
