# Erzeugt js/art.js, Icons, Einladungsbild und iOS-Bilder aus den Entwuerfen (Grundfiguren: art-basis.js)
import re,io
import os;W=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(W+'/../..')+'/';os.makedirs('/tmp/fs',exist_ok=True)
os.chdir(W)
from playwright.sync_api import sync_playwright
from PIL import Image
A=R
src=open('build.py').read().split('boards={};order=[]')[0].replace("/home/claude/onlyfriends/js/art.js","art-basis.js")
sc=open('build.py').read();sc=sc[sc.index("eyes=lambda x,y"):sc.index("C={'maus'")]
exec(src+sc)
exec(open('koepfe.py').read());SK['mosh']['bg']='#6446ee'
# Alle Looks gedaempft: Entwurfsfarbe -> gezeigte Farbe
RUHE={'feuer': {'#1f6f78': '#2f5f64', '#ffe08a': '#f2dba0', '#b5703c': '#b07f58', '#ff7a3d': '#e58f66', '#8fb8c9': '#9dbac4', '#d9d2c7': '#d9d2c7', '#164f5b': '#24494e', '#0d2b3e': '#1c3440', '#7a3b22': '#70493a', '#a5562b': '#94603f', '#ff8a1f': '#e89a55'},
 'kritzel': {'#5a2fc8': '#51438f', '#ffd23c': '#f2d27a', '#5cc8f2': '#94c9de', '#ff9a7f': '#eeaa96', '#c9a8ff': '#c9b8ea', '#8ee6b0': '#a9d9bb', '#ff7f5f': '#e69480'},
 'plakat': {'#1a1030': '#221a35', '#8f7bff': '#9a8fd0', '#ff77b7': '#e59bbd', '#ffe14a': '#efd980', '#5fe0c8': '#8fcfc1', '#ff9a5c': '#e9a980', '#7fb2ff': '#9fbbe6'},
 'mosh': {'#6446ee': '#623f68', '#c8ff2e': '#c6dc74', '#ff2e88': '#cf6a94', '#ff6fae': '#e396b6', '#9a80ff': '#a99bdc', '#ff9a3d': '#e8ab74', '#5fe0e8': '#92cdd2'}}
def ruhe(k,x):
    for a,b in RUHE.get(k,{}).items(): x=x.replace(a,b)
    return x
# Logo: drei Koepfe mit dem Kostuem des Looks. Reihe fuer Kopfzeile und Szenen, Dreieck fuer das App-Symbol
SK['maus']['bg']='#2f3c86'
WER=dict(maus=(0,1,2),feuer=(1,0,3),kritzel=(1,0,2),plakat=(0,1,2),mosh=(1,0,2))
RUHIG={'maus':['#a9b8ea','#f4d06f','#ee9f8b']}
def einer(k,i,dx=0,dy=0,sw=7,kost=True):
    x=kopf(k,i,sw=sw)
    if k in RUHIG: x=x.replace(KO[k][i][0],RUHIG[k][i]).replace(('#dfe4ff','#fff0b0','#ffd0c4')[i],('#dbe2f8','#fbeabc','#f9d5cc')[i])
    if not kost: x=re.sub(r'(<g [^>]*>).*?(<circle r="48")',r'\1\2',x,count=1,flags=re.S)
    def r(m): return m[0].replace('<path d="M-23 11Q0 35 23 11" fill="none"/>',f'<path d="M{-20+dx} {12+dy}q20 20 40 0" fill="none"/>')
    x=x.replace('<path d="M-23 11Q0 35 23 11" fill="none"/>',f'<path d="M{dx-20} {12+dy}q20 20 40 0" fill="none"/>')
    return re.sub(r'<circle cx="(-?17)" cy="-9" r="7"',lambda m:f'<circle cx="{int(m[1])+dx}" cy="{dy-9}" r="7"',x)
def reihe(k,sw=7):
    l,m,r=WER[k];return g(50,86,.98,einer(k,l,-15,0,sw))+g(190,86,.98,einer(k,r,15,0,sw))+g(120,80,1.12,einer(k,m,0,0,sw))
def dreieck(k,sw=8.5):   # Kostueme nur, wo sie die anderen Gesichter nicht verdecken
    l,m,r=WER[k];return g(108,66,1.04,einer(k,r,0,-7,sw,k!='maus'))+g(66,136,1.04,einer(k,l,-6,0,sw,False))+g(150,136,1.04,einer(k,m,6,0,sw,False))
for _k in SK: SK[_k]['logo']=lambda sw=7,k=_k:reihe(k,sw)
basis=lambda k:re.search(r'^(?:<(?:circle|path|rect|ellipse)[^>]*/>)+',sy[k+'Scene'][1])[0]
def paar(k,x,y,s,sw=7): return g(round(x-120*s,1),round(y-80*s,1),s,SK[k]['logo'](sw))   # das Logo selbst: drei, die sich gefunden haben
def arme(c,offen=False):
    d=' stroke-dasharray="10 11"' if offen else ''
    ho=lambda x:f'<g transform="translate({x} -58)"><path d="M-13 18V2q0-6 6-6h14q6 0 6 6v16q-13 10-26 0Z" fill="{c}"/><path d="M-10-3V-26M10-3V-26" fill="none" stroke-width="8"/></g>'
    return f'<g stroke="#17131a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M-38 30C-66 14-72-14-68-40M38 30C66 14 72-14 68-40" fill="none"/>{ho(-68)}{ho(68)}</g>'
def scene(k):
    if k=='maus':
        s=f'<rect width="390" height="298" fill="#f4d06f"/><circle cx="34" cy="60" r="18" fill="#e0b04a"/><circle cx="352" cy="44" r="25" fill="#e0b04a"/><circle cx="300" cy="22" r="9" fill="#e0b04a"/><path d="M70 240V130C70 60 126 16 195 16S320 60 320 130V240Z" fill="{K}"/><rect y="236" width="390" height="62" fill="#2f3c86"/><path d="M0 236H390" stroke="{K}" stroke-width="6"/>'
        s+=eyes(152,66,1.1)+eyes(214,48,.9)+eyes(262,82,1.2)+eyes(104,110)+eyes(196,96,.9)+eyes(290,132)+paar('maus',195,208,1.08)
    elif k=='feuer':
        fire=re.search(r'<g transform="translate\(200 236\).*',sy['feuerScene'][1],re.S)[0].replace('translate(200 236) scale(0.8 0.8)','translate(182 236) scale(.86)')
        s='<rect width="390" height="298" fill="#1f6f78"/>'+basis('feuer')+eyes(28,140,.8,'#ffe08a')+eyes(66,92,.7,'#ffe08a')+eyes(268,86,.8,'#ffe08a')+eyes(366,128,.9,'#ffe08a')+paar('feuer',150,152,1)+g(306,178,.92,kopf('feuer',2))+fire
    elif k=='kritzel':
        z=sy['kritzelScene'][1];s='<rect width="390" height="298" fill="#5a2fc8"/>'+g(56,170,.86,kopf(k,3,True))+g(336,170,.86,kopf(k,2,True))+paar(k,196,142,1.02)+z[z.rindex('<g ',0,z.index('<ellipse')):]
    elif k=='plakat':
        s='<rect width="390" height="298" fill="#8f7bff"/><circle cx="195" cy="172" r="152" fill="#ffe14a"/>'+g(52,226,1,kopf(k,0,True))+g(338,226,1,kopf(k,0,True))+g(116,120,.8,kopf(k,0,True))+g(282,112,.8,kopf(k,0,True))+'<circle cx="161" cy="206" r="62" fill="#8f7bff" transform="translate(-6.8 -12.4) scale(1.06)" opacity="0"/>'
        q=SK[k]['logo'](7).replace('fill="#ffe14a"','fill="#ff9a5c"')
        s+=g(195-120*1.1,206-80*1.1,1.1,q)
    else:
        W=lambda i:arme('#ffffff',True)+kopf(k,i,True)
        s=basis('mosh')+g(66,142,.62,W(0))+g(324,142,.62,W(2))+g(195,104,.62,W(4))+g(36,232,.74,W(3))+g(354,232,.74,W(1))
        s+=paar(k,195,206,1.02)
    return f'<svg viewBox="0 0 390 298" width="100%" style="display: block; height: auto">{s}</svg>'
def inner(svg): return re.search(r'<svg[^>]*>(.*)</svg>',svg,re.S)[1]
sm=lambda s:re.sub(r'></(path|circle|rect|ellipse)>','/>',s).replace('\n','')
out=[]
S=lambda i,vb,x:out.append(f'<symbol id="{i}" viewBox="{vb}">{sm(x)}</symbol>')
for k in SK:
    for i in range(5): S(f'{k}{i}',HB,ruhe(k,kopf(k,i)));S(f'{k}{i}o',HB,ruhe(k,kopf(k,i,True)))
    S(k+'Scene','0 0 390 298',ruhe(k,inner(scene(k))));S(k+'Logo','-18 -14 276 158',ruhe(k,SK[k]['logo'](9)))
open(A+'js/art.js','w').write("// Figuren (o = noch nicht ausgemalt), Szenen und Logos als Symbole, erzeugt aus den Design-Skizzen\nexport default `"+''.join(out)+"`;\n")
base=dreieck('maus')
T=lambda bg,x,s,tx,ty,r:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="{r}" fill="{bg}"/><g transform="translate({tx} {ty}) scale({s})">{sm(x)}</g></svg>'
def ic(k,r): return ruhe(k,T(SK[k]['bg'],dreieck(k),.47,9.2,11.5 if k=='maus' else 14,r))
FF=''.join(f'@font-face{{font-family:"{n}";src:url(file://{A}vendor/{f}.woff2);font-weight:200 1000}}' for n,f in[('Bowlby','bowlby'),('Nunito','nunito')])
with sync_playwright() as p:
    b=p.chromium.launch()
    def shot(h,w,hh,path):
        g=b.new_page(viewport={'width':w,'height':hh});open('/tmp/fs/t.html','w').write(f'<style>{FF}body{{margin:0}}svg{{display:block}}</style>'+h);g.goto('file:///tmp/fs/t.html');g.evaluate('document.fonts.ready');g.wait_for_timeout(200)
        Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(path);g.close()
    for k in SK:
        n='icon' if k=='maus' else 'icon-'+k;open(A+n+'.svg','w').write(ic(k,27));shot(ic(k,0).replace('<svg ','<svg width="512" height="512" ',1),512,512,A+n+'.png')
    shot(T('#2f3c86',base,.38,19,21,0).replace('<svg ','<svg width="512" height="512" ',1),512,512,A+'icon-maskable.png')
    X=A+'ios/App/App/Assets.xcassets/'
    shot(ic('maus',0).replace('<svg ','<svg width="1024" height="1024" ',1),1024,1024,X+'AppIcon.appiconset/AppIcon-512@2x.png')
    for z in['','-1','-2']: shot(f'<div style="width:2732px;height:2732px;background:#2f3c86;display:grid;place-content:center"><svg viewBox="8 6 200 188" width="640" height="602">{base}</svg></div>',2732,2732,X+f'Splash.imageset/splash-2732x2732{z}.png')
    shot(f'''<div style="width:1200px;height:630px;position:relative;overflow:hidden;background:#f4d06f;color:#17131a"><div style="position:absolute;right:0;top:135px;width:648px">{scene('maus')}</div><div style="position:absolute;left:0;right:0;top:522px;height:108px;background:#2f3c86;border-top:10px solid #17131a;box-sizing:border-box"></div>
<div style="position:absolute;right:0;top:135px;width:648px">{scene('maus').replace('<rect width="390" height="298" fill="#f4d06f"','<rect width="0" height="0"')}</div>
<div style="position:absolute;left:56px;top:52px;font:84px/1.08 Bowlby">Komm aus<br>deinem<br>Loch.</div><div style="position:absolute;left:58px;top:352px;font:800 33px/1.32 Nunito">Echte Treffen in kleinen<br>Gruppen in Hannover</div>
<div style="position:absolute;left:50px;top:548px;display:flex;align-items:center;gap:16px;color:#fff;font:44px/1 Bowlby"><svg viewBox="8 6 200 188" width="74" height="70">{base}</svg>Former Strangers</div></div>''',1200,630,A+'einladung-link.png')
