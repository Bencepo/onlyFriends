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
SK['maus']['logo']=lambda sw=7:duo('#9fb4ff','#ffd21f','#ff6a4d',sw,back=ear(('#9fb4ff','#ffd21f'),('#dfe4ff','#fff0b0')))
exec(open('koepfe.py').read());SK['mosh']['bg']='#6446ee'
basis=lambda k:re.search(r'^(?:<(?:circle|path|rect|ellipse)[^>]*/>)+',sy[k+'Scene'][1])[0]
def paar(k,x,y,s,sw=7): return g(round(x-120*s,1),round(y-80*s,1),s,SK[k]['logo'](sw))   # das Logo selbst: zwei, die sich gefunden haben
def arme(c,offen=False):
    d=' stroke-dasharray="10 11"' if offen else ''
    ho=lambda x:f'<g transform="translate({x} -58)"><path d="M-13 18V2q0-6 6-6h14q6 0 6 6v16q-13 10-26 0Z" fill="{c}"/><path d="M-10-3V-26M10-3V-26" fill="none" stroke-width="8"/></g>'
    return f'<g stroke="#17131a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M-38 30C-66 14-72-14-68-40M38 30C66 14 72-14 68-40" fill="none"/>{ho(-68)}{ho(68)}</g>'
def scene(k):
    if k=='maus':
        s=f'<rect width="390" height="298" fill="#ffd21f"/><circle cx="34" cy="60" r="18" fill="#e8a800"/><circle cx="352" cy="44" r="25" fill="#e8a800"/><circle cx="300" cy="22" r="9" fill="#e8a800"/><path d="M70 240V130C70 60 126 16 195 16S320 60 320 130V240Z" fill="{K}"/><rect y="236" width="390" height="62" fill="#2b3bff"/><path d="M0 236H390" stroke="{K}" stroke-width="6"/>'
        s+=eyes(152,66,1.1)+eyes(214,48,.9)+eyes(262,82,1.2)+eyes(104,110)+eyes(196,96,.9)+eyes(290,132)+paar('maus',195,208,1.08)
    elif k=='feuer':
        fire=re.search(r'<g transform="translate\(200 236\).*',sy['feuerScene'][1],re.S)[0].replace('translate(200 236) scale(0.8 0.8)','translate(182 236) scale(.86)')
        s='<rect width="390" height="298" fill="#1f6f78"/>'+basis('feuer')+eyes(28,140,.8,'#ffe08a')+eyes(66,92,.7,'#ffe08a')+eyes(268,86,.8,'#ffe08a')+eyes(366,128,.9,'#ffe08a')+paar('feuer',150,152,1)+g(306,178,.92,kopf('feuer',2))+fire
    elif k=='kritzel':
        z=sy['kritzelScene'][1];s='<rect width="390" height="298" fill="#5a2fc8"/>'+g(56,170,.86,kopf(k,3,True))+g(336,170,.86,kopf(k,2,True))+paar(k,196,142,1.02)+z[z.rindex('<g ',0,z.index('<ellipse')):]
    elif k=='plakat':
        s='<rect width="390" height="298" fill="#8f7bff"/><circle cx="195" cy="172" r="152" fill="#ffe14a"/>'+g(52,226,1,kopf(k,0,True))+g(338,226,1,kopf(k,0,True))+g(116,120,.8,kopf(k,0,True))+g(282,112,.8,kopf(k,0,True))+'<circle cx="161" cy="206" r="62" fill="#8f7bff" transform="translate(-6.8 -12.4) scale(1.06)" opacity="0"/>'
        q=SK[k]['logo'](0).replace('fill="#ffe14a"','fill="#5fe0c8"')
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
    for i in range(5): S(f'{k}{i}',HB,kopf(k,i));S(f'{k}{i}o',HB,kopf(k,i,True))
    S(k+'Scene','0 0 390 298',inner(scene(k)));S(k+'Logo',VB,SK[k]['logo'](9))
open(A+'js/art.js','w').write("// Figuren (o = noch nicht ausgemalt), Szenen und Logos als Symbole, erzeugt aus den Design-Skizzen\nexport default `"+''.join(out)+"`;\n")
base=duo('#9fb4ff','#ffd21f','#ff6a4d',9)
T=lambda bg,x,s,tx,ty,r:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="{r}" fill="{bg}"/><g transform="translate({tx} {ty}) scale({s})">{sm(x)}</g></svg>'
def ic(k,r):
    if k=='maus': return T('#2b3bff',base,.51,-1.2,19.2,r)
    return T(SK[k]['bg'],SK[k]['logo'](9 if k!='plakat' else 0),.46,4.8,27.5,r)
FF=''.join(f'@font-face{{font-family:"{n}";src:url(file://{A}vendor/{f}.woff2);font-weight:200 1000}}' for n,f in[('Bowlby','bowlby'),('Nunito','nunito')])
with sync_playwright() as p:
    b=p.chromium.launch()
    def shot(h,w,hh,path):
        g=b.new_page(viewport={'width':w,'height':hh});open('/tmp/fs/t.html','w').write(f'<style>{FF}body{{margin:0}}svg{{display:block}}</style>'+h);g.goto('file:///tmp/fs/t.html');g.evaluate('document.fonts.ready');g.wait_for_timeout(200)
        Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(path);g.close()
    for k in SK:
        n='icon' if k=='maus' else 'icon-'+k;open(A+n+'.svg','w').write(ic(k,27));shot(ic(k,0).replace('<svg ','<svg width="512" height="512" ',1),512,512,A+n+'.png')
    shot(T('#2b3bff',base,.4,12,28,0).replace('<svg ','<svg width="512" height="512" ',1),512,512,A+'icon-maskable.png')
    X=A+'ios/App/App/Assets.xcassets/'
    shot(ic('maus',0).replace('<svg ','<svg width="1024" height="1024" ',1),1024,1024,X+'AppIcon.appiconset/AppIcon-512@2x.png')
    for z in['','-1','-2']: shot(f'<div style="width:2732px;height:2732px;background:#2b3bff;display:grid;place-content:center"><svg viewBox="18 10 204 140" width="700" height="480">{base}</svg></div>',2732,2732,X+f'Splash.imageset/splash-2732x2732{z}.png')
    shot(f'''<div style="width:1200px;height:630px;position:relative;overflow:hidden;background:#ffd21f;color:#17131a"><div style="position:absolute;right:0;top:135px;width:648px">{scene('maus')}</div><div style="position:absolute;left:0;right:0;top:522px;height:108px;background:#2b3bff;border-top:10px solid #17131a;box-sizing:border-box"></div>
<div style="position:absolute;right:0;top:135px;width:648px">{scene('maus').replace('<rect width="390" height="298" fill="#ffd21f"','<rect width="0" height="0"')}</div>
<div style="position:absolute;left:56px;top:52px;font:84px/1.08 Bowlby">Komm aus<br>deinem<br>Loch.</div><div style="position:absolute;left:58px;top:352px;font:800 33px/1.32 Nunito">Echte Treffen in kleinen<br>Gruppen in Hannover</div>
<div style="position:absolute;left:50px;top:548px;display:flex;align-items:center;gap:16px;color:#fff;font:44px/1 Bowlby"><svg viewBox="18 10 204 140" width="96" height="66">{base}</svg>Former Strangers</div></div>''',1200,630,A+'einladung-link.png')
