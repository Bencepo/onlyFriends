import re,json,math
K='#17131a'
art=re.search(r'`(.*)`',open('/home/claude/onlyfriends/js/art.js').read(),re.S)[1]
sy={m[1]:(m[2],m[3]) for m in re.finditer(r'<symbol id="(\w+)" viewBox="([^"]+)">(.*?)</symbol>',art,re.S)}
def cl(s): return re.sub(r'<(path|circle|rect|ellipse)\b([^>]*?)\s*/>',r'<\1\2></\1>',s)
def shade(x):
    def el(m):
        z=m[0]
        if 'fill="none"' in z: return '' if re.search(r'stroke-width="5"',z) or re.search(r'd="M-(?:20 0Q0 24|16 4Q2|12 6Q0|18 2Q-4|16 0Q0)',z) else z
        if '<g' in z or re.search('fill="#(17131a|1d1b19)"',z) and '<circle' in z: return z
        f=re.search(r'fill="(#\w+)"',z)
        if not f: return z
        if f[1] in(K,'#ff2e88') and re.search(r'<ellipse|M-7',z): return ''
        z=z.replace(f[0],'fill="#ffffff"')
        if 'stroke="none"' in z: return ''
        if re.search(r'M-1[48][ -]?0?-?2?Q|M-14 0Q|M-18 0Q|M-18-2Q',z): return ''
        return z[:-2]+' stroke-dasharray="10 11"/>'
    return re.sub(r'<(?:path|circle|ellipse|rect)[^>]*/>',el,x)
def fig(id,w,h,sh=False,al=''):
    vb,x=sy[id]; x=shade(x) if sh else x
    return f'<svg viewBox="{vb}" width="{w}" height="{h}" '+(f'role="img" aria-label="{al}"' if al else 'aria-hidden="true"')+f'>{cl(x)}</svg>'
def g(x,y,s,i): return f'<g transform="translate({x} {y}) scale({s})">{i}</g>'
F=lambda id,sh=False: shade(sy[id][1]) if sh else sy[id][1]
# ---------- Logo A, in jedem Look eingekleidet
def duo(l,r,lens,sw=7,line=K,back='',front='',face=K):
    o=f'stroke="{line}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"' if sw else ''
    return f'''<g {o}>{back}</g><circle cx="88" cy="80" r="62" fill="{l}"/><circle cx="152" cy="80" r="62" fill="{r}"/><path d="M120 26.9A62 62 0 0 1 120 133.1A62 62 0 0 1 120 26.9Z" fill="{lens}"/><g fill="none" {o}>'''+('<circle cx="88" cy="80" r="62"/><circle cx="152" cy="80" r="62"/>' if sw else '')+f'''</g><g {o}>{front}</g><path d="M80 90Q120 128 160 90" fill="none" stroke="{face}" stroke-width="{sw or 8}" stroke-linecap="round"/><circle cx="78" cy="62" r="{max(7.5,sw)}" fill="{face}"/><circle cx="162" cy="62" r="{max(7.5,sw)}" fill="{face}"/>'''
ear=lambda c,i:f'<circle cx="40" cy="28" r="27" fill="{c[0]}"/><circle cx="200" cy="28" r="27" fill="{c[1]}"/><circle cx="40" cy="28" r="12" fill="{i[0]}" stroke="none"/><circle cx="200" cy="28" r="12" fill="{i[1]}" stroke="none"/>'
SK={
'maus':dict(bg='#ffd21f',ink=K,font="'Bowlby One'",fs=38,name='Mäusebande',up=0,logo=lambda sw=7:duo('#ffb3d1','#ffffff','#ff6a4d',sw,back=ear(('#ffb3d1','#ffffff'),('#ff7fb0','#ffb3d1')))),
'feuer':dict(bg='#1f6f78',ink='#fff',font="'Lilita One'",fs=46,name='Lagerfeuer',up=0,logo=lambda sw=7:duo('#b5703c','#ff7a3d','#ffe08a',sw,back='<circle cx="42" cy="32" r="21" fill="#b5703c"/><path d="M146 24L196-12L210 50Z" fill="#ff7a3d"/>')),
'kritzel':dict(bg='#5a2fc8',ink='#fff',font="Caveat",fs=56,name='Kritzel',up=0,logo=lambda sw=7:duo('#ff9a7f','#ffd23c','#ffffff',sw,back='<path d="M66 20Q60-4 44-10M84 17Q84-6 92-18M104 20Q110 2 122-4" fill="none"/><path d="M154 18Q132-2 150-12Q172-20 176 0" fill="none"/>')),
'plakat':dict(bg='#1a1030',ink='#fff',font="Anton",fs=46,name='Nachtplakat',up=1,logo=lambda sw=0:duo('#ff77b7','#ffe14a','#ffffff',0,face='#1a1030')),
'mosh':dict(bg='#7b5cff',ink='#fff',font="'Metal Mania'",fs=50,name='Moshpit',up=0,logo=lambda sw=7:duo('#c8ff2e','#ff6fae','#ffffff',sw,back='<path d="M52 34L40-8L68 10L84-22L100 10L128-8L120 34Z" fill="#ff2e88"/><path d="M196 34Q234 46 226 128L206 118Z" fill="#17131a"/>'))}
VB='6 -28 228 176'
def lsvg(k,w,sw=7,al=''): return f'<svg viewBox="{VB}" width="{w}" height="{round(w*176/228)}" '+(f'role="img" aria-label="{al}"' if al else 'aria-hidden="true"')+f' style="flex: none">{cl(SK[k]["logo"](sw))}</svg>'
FONTS='family=Bowlby+One&family=Lilita+One&family=Caveat:wght@700&family=Anton&family=Metal+Mania&family=Nunito:wght@700;800'
boards={};order=[]
def board(f,t,x,y,w,h,style,inner,r=None):
    a='#ffffff'
    html=f'''<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>{t}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?{FONTS}&display=swap">
<style>
body{{margin:0}}
a{{color:inherit}}a:hover{{color:inherit}}
</style>
</helmet>
<div style="width: {w}px; height: {h}px; box-sizing: border-box; overflow: hidden; font-family: Nunito, Arial, sans-serif; font-weight: 700; {style}">
{inner}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
    open(f'c/project/{f}.dc.html','w').write(html)
    b={"x":x,"y":y,"w":w,"h":h,"title":t}
    if r: b['radius']=r
    boards[f+'.dc.html']=b;order.append(f+'.dc.html')
col='padding: 56px; display: flex; flex-direction: column; align-items: center; justify-content: space-between'
A=lambda sw,l='#9fb4ff',r='#ffd21f',m='#ff6a4d':duo(l,r,m,sw)
line=lambda c,sw:f'<g fill="none" stroke="{c}" stroke-width="{sw}" stroke-linecap="round"><circle cx="88" cy="80" r="62"/><circle cx="152" cy="80" r="62"/><path d="M80 90Q120 128 160 90"/></g><circle cx="78" cy="62" r="{sw}" fill="{c}"/><circle cx="162" cy="62" r="{sw}" fill="{c}"/>'
def tile(bg,inner,s=112): return f'<svg viewBox="0 0 120 120" width="{s}" height="{s}" aria-hidden="true"><rect width="120" height="120" rx="27" fill="{bg}"/>{cl(inner)}</svg>'
def word(font,size,c='inherit',lh='0.98'): return f'<h1 style="margin: 0; font-family: {font}, Impact, sans-serif; font-weight: 400; font-size: {size}px; line-height: {lh}; text-align: center; color: {c}">Former<br>Strangers</h1>'
row=lambda *a:'<div style="display: flex; align-items: center; justify-content: center; gap: 28px">'+''.join(a)+'</div>'
board('Main','Logo A: Ein Lächeln',0,0,640,820,'background: #2b3bff; color: #ffffff; '+col,
 f'<svg viewBox="18 10 204 140" width="500" height="343" role="img" aria-label="Zwei Kreise überlappen sich, jeder hat ein Auge, sie teilen sich ein Lächeln">{cl(A(7))}</svg>'+word("'Bowlby One'",76)+
 row(tile('#ffffff',g(-1.2,19.6,.51,A(9))),f'<svg viewBox="18 10 204 140" width="88" height="60" aria-hidden="true">{cl(A(10))}</svg>',f'<svg viewBox="18 10 204 140" width="88" height="60" aria-hidden="true">{cl(line("#ffffff",10))}</svg>'))
two=g(40,-8,1.02,F('maus2',True))+g(-34,8,1.12,F('maus2'))
board('LogoB','Logo B: Ausgemalt',720,0,640,820,f'background: #ffd21f; color: {K}; '+col,
 f'<svg viewBox="-118 -82 230 192" width="440" height="367" role="img" aria-label="Eine lachende bunte Maus steht vor einer noch nicht ausgemalten Maus">{cl(two)}</svg>'+word("'Bowlby One'",76)+
 row(tile('#2b3bff',g(61,57,.5,two)),f'<svg viewBox="-118 -82 230 192" width="80" height="67" aria-hidden="true">{cl(two)}</svg>'))
car=lambda c,w:f'<path d="M-15 16L0-10L15 16" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
board('LogoC','Logo C: Korrigiert',1440,0,640,820,f'background: #ffffff; color: {K}; '+col,
 f'''<div style="flex: 1; display: flex; align-items: center"><div role="img" aria-label="Former ist mit einem Einfügezeichen von Hand vor Strangers ergänzt" style="position: relative; width: 528px; height: 300px"><div style="position: absolute; left: 0; top: 0; width: 330px; font-family: Caveat, cursive; font-weight: 700; font-size: 150px; line-height: 1; color: #2b3bff; transform: rotate(-7deg); transform-origin: left bottom">former</div><svg viewBox="-30 -20 60 50" width="72" height="60" aria-hidden="true" style="position: absolute; left: -14px; top: 218px">{cl(car('#2b3bff',6))}</svg><div style="position: absolute; left: 40px; top: 152px; font-family: 'Bowlby One', Impact, sans-serif; font-weight: 400; font-size: 77px; line-height: 1">strangers</div></div></div>'''+
 row(f'<div role="img" aria-label="Kurzzeichen" style="width: 112px; height: 112px; border-radius: 25px; background: #2b3bff; position: relative; overflow: hidden; color: #ffffff"><div style="position: absolute; left: 14px; top: 0; font-family: Caveat, cursive; font-weight: 700; font-size: 70px; line-height: 1; color: #ffd21f; transform: rotate(-7deg)">f</div><div style="position: absolute; left: 46px; top: 22px; font-family: \'Bowlby One\', Impact, sans-serif; font-weight: 400; font-size: 72px; line-height: 1">s</div><svg viewBox="-30 -20 60 50" width="42" height="35" aria-hidden="true" style="position: absolute; left: 9px; top: 71px">{cl(car("#ffd21f",9))}</svg></div>'))
# ---------- Logo in allen Looks
cells=''
for k,s in SK.items():
    ib={'maus':'#ffd21f','feuer':'#1f6f78','kritzel':'#5a2fc8','plakat':'#1a1030','mosh':'#7b5cff'}[k]
    cells+=f'<div style="flex: 1 1 0; background: {ib}; color: {s["ink"]}; padding: 56px 24px 44px; display: flex; flex-direction: column; align-items: center; justify-content: space-between">{lsvg(k,300,7,"Logo im Look "+s["name"])}<div style="font-family: {s["font"]}, Impact, sans-serif; font-weight: {700 if k=="kritzel" else 400}; font-size: {round(s["fs"]*1.28)}px; line-height: 1; text-align: center; {"text-transform: uppercase; " if s["up"] else ""}">Former<br>Strangers</div><div style="font-size: 18px">{s["name"]}</div></div>'
board('LogoLooks','Logo A in allen fünf Looks',0,1200,2110,560,'display: flex',cells)
# ---------- Szenen: Fremde sind Schatten
eyes=lambda x,y,s=1,c='#fff':f'<g fill="{c}"><circle cx="{x-9*s}" cy="{y}" r="{4.6*s}"/><circle cx="{x+9*s}" cy="{y}" r="{4.6*s}"/></g>'
def scene(k):
    bgs=re.sub(r'<g transform.*','',sy[k+'Scene'][1],flags=re.S)
    if k=='maus':
        s=f'<rect width="390" height="298" fill="#ffd21f"/><circle cx="34" cy="60" r="18" fill="#e8a800"/><circle cx="352" cy="44" r="25" fill="#e8a800"/><circle cx="300" cy="22" r="9" fill="#e8a800"/><path d="M78 240V130C78 60 126 20 195 20S312 60 312 130V240Z" fill="{K}"/><rect y="236" width="390" height="62" fill="#2b3bff"/><path d="M0 236H390" stroke="{K}" stroke-width="6"/>'
        s+=eyes(150,84,1.1)+eyes(222,66)+eyes(268,112,1.2)+eyes(122,136)+eyes(200,120,.9)+eyes(276,176)+g(166,196,.9,F('maus2'))+g(330,214,.72,F('maus0'))
    elif k=='feuer': s=sy['feuerScene'][1]+eyes(24,150,.8,'#ffe08a')+eyes(118,92,.7,'#ffe08a')+eyes(280,110,.8,'#ffe08a')+eyes(366,140,.9,'#ffe08a')
    elif k=='kritzel':
        s=sy['kritzelScene'][1]
        i=s.index('<ellipse'); 
        s=f'<rect width="390" height="298" fill="#5a2fc8"/>{g(80,146,.86,F("kritzel0",True))}{g(195,122,1.02,F("kritzel3"))}{g(312,146,.86,F("kritzel4",True))}'+s[s.rindex('</g>',0,i)+4 if False else s.rindex('<g ',0,i):]
    elif k=='plakat':
        p=lambda x,y,z,c:f'<g transform="translate({x} {y}) scale({z})" fill="{c}"><path d="M-62 160C-62 30-34 14 0 14C34 14 62 30 62 160Z"/><circle cx="0" cy="-26" r="38"/></g>'
        q=lambda x,y,z:f'<g transform="translate({x} {y}) scale({z})" fill="#ffffff" stroke="#1a1030" stroke-width="6" stroke-dasharray="10 9"><path d="M-62 160C-62 30-34 14 0 14C34 14 62 30 62 160Z"/><circle cx="0" cy="-26" r="38"/></g>'
        s='<rect width="390" height="298" fill="#8f7bff"/><circle cx="205" cy="180" r="150" fill="#ffe14a"/>'+q(82,196,1.05)+q(322,200,1)+q(250,166,1.15)+p(166,206,1.12,'#ff77b7')
    else:
        s=re.match(r'<rect.*?(?=<g )',sy['moshScene'][1],re.S)[0]+g(60,190,.62,F('mosh1',True))+g(330,190,.62,F('mosh1',True))+g(128,170,.72,F('mosh2',True))+g(268,170,.72,F('mosh0',True))+g(195,206,.95,F('mosh2'))+g(90,262,.74,F('mosh3'))+g(308,262,.74,F('mosh4'))
    return f'<svg viewBox="0 0 390 298" width="100%" style="display: block; height: auto" role="img" aria-label="Bunte Figuren, dazwischen Fremde, die noch nicht ausgemalt sind">{cl(s)}</svg>'
C={'maus':dict(top='#2b3bff',bg='#fff',ink=K,soft='#5b5768',poster='#ffd21f',pi=K,main='#2b3bff',on='#fff',card='#eef0ff',ev='#9fb4ff',edge=K,r=18,h=33,h3=20,slo='Komm aus deinem Loch.',figs=(2,0,4,3)),
'feuer':dict(top='#1f6f78',bg='#fff',ink=K,soft='#4d6167',poster='#1f6f78',pi='#fff',main='#ff8a1f',on=K,card='#e6f1f0',ev='#ffe08a',edge=K,r=20,h=40,h3=24,slo='Noch fremd. Nicht mehr lange.',figs=(1,0,2,3)),
'kritzel':dict(top='#5a2fc8',bg='#fff',ink='#1d1b19',soft='#5f5a6b',poster='#5a2fc8',pi='#fff',main='#5a2fc8',on='#fff',card='#f3effd',ev='#5cc8f2',edge='#1d1b19',r=22,h=48,h3=30,slo='Du kennst hier keinen? Perfekt.',figs=(3,0,4,2)),
'plakat':dict(top='#1a1030',bg='#1a1030',ink='#fff',soft='#c3b8e0',poster='#8f7bff',pi='#1a1030',main='#ffe14a',on='#1a1030',card='#2f2350',ev='#ff77b7',edge='#0d0719',r=0,h=46,h3=27,slo='Unbekannt war gestern.',figs=(1,0,2,3)),
'mosh':dict(top='#7b5cff',bg=K,ink='#fff',soft='#c5bfd0',poster='#c8ff2e',pi=K,main='#c8ff2e',on=K,card='#2c2634',ev='#ff6fae',edge='#000',r=0,h=50,h3=28,slo='Erst fremd, dann Pogo.',figs=(2,0,4,3))}
FW={'maus':(38,45),'feuer':(38,48),'kritzel':(34,50),'plakat':(38,48),'mosh':(42,52)}
def head(k):
    s=SK[k];c=C[k];b=c['main'] if k in('plakat','mosh') else c['edge']
    return f'<div style="background: {c["top"]}; border-bottom: 3px solid {b}; height: 72px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; gap: 10px; color: #ffffff">{lsvg(k,62,10)}<div style="white-space: nowrap; font-family: {s["font"]}, Impact, sans-serif; font-weight: {700 if k=="kritzel" else 400}; font-size: {dict(maus=24,feuer=29,kritzel=35,plakat=29,mosh=32)[k]}px; line-height: 1; {"text-transform: uppercase" if s["up"] else ""}">Former Strangers</div></div>'
def crew(k,known,sh,free,big=1):
    w,h=[round(v*big) for v in FW[k]]; f=C[k]['figs']
    seat=round(30*big)
    return f'<div role="img" aria-label="{known} ausgemalt, {sh} noch fremd, {free} Plätze frei" style="display: flex; flex-wrap: wrap; align-items: center; justify-content: {"center" if big>1 else "flex-start"}; gap: 5px">'+''.join(fig(f'{k}{f[i%4]}',w,h) for i in range(known))+''.join(fig(f'{k}{f[(known+i)%4]}',w,h,True) for i in range(sh))+f'<div style="width: {seat}px; height: {seat}px; border-radius: 50%; border: 2.5px dashed {K}; box-sizing: border-box; margin: 4px"></div>'*free+'</div>'
def btn(k,t,alt=False):
    c=C[k]; return f'<button type="button" style="width: 100%; min-height: 50px; box-sizing: border-box; border: 3px solid {c["edge"]}; border-radius: {0 if c["r"]==0 else 14}px; background: {c["card"] if alt else c["main"]}; color: {c["ink"] if alt else c["on"]}; font-family: Nunito, Arial, sans-serif; font-weight: 800; font-size: 16px">{t}</button>'
def H(k,t,size,tag='h1',c='inherit'): s=SK[k];return f'<{tag} style="margin: 0; font-family: {s["font"]}, Impact, sans-serif; font-weight: {700 if k=="kritzel" else 400}; font-size: {size}px; line-height: 1.08; color: {c}; text-wrap: balance; {"text-transform: uppercase" if k in("plakat",) or (k=="mosh" and tag!="h1") else ""}">{t}</{tag}>'
for i,k in enumerate(C):
    c=C[k]
    inner=head(k)+f'''<div style="padding: 18px 16px; display: flex; flex-direction: column; gap: 14px"><div style="border: 3px solid {c['edge']}; border-radius: {26 if c['r'] else 0}px; overflow: hidden; background: {c['poster']}; color: {c['pi']}">{scene(k)}<div style="padding: 16px 18px 18px">{H(k,c['slo'],c['h'])}</div></div>
<p style="margin: 0; font-size: 16px; line-height: 1.45; color: {c['soft']}">Echte Treffen in kleinen Gruppen. Keine Profiltexte, kein Dating.</p>
<div style="border: 3px solid {c['edge']}; border-radius: {c['r']}px; background: {c['ev']}; color: {K}; padding: 13px 16px; display: flex; flex-direction: column; gap: 6px">{H(k,'Spieleabend',c['h3'],'h2')}<div style="font-size: 15px">Dienstag, 19:00 Uhr, Linden-Nord</div>{crew(k,1,3,2)}<div style="font-size: 14.5px">Drei Fremde warten schon.</div></div>
{btn(k,'Konto erstellen')}</div>'''
    board('Start-'+k,'Start: '+SK[k]['name'],i*430,2140,390,844,f'background: {c["bg"]}; color: {c["ink"]}',inner,32)
# ---------- Ablauf: aus Schatten werden Gesichter
k='maus';c=C[k]
def hero(cr,bg='#9fb4ff'): return f'<div style="border: 3px solid {K}; border-radius: 18px; background: {bg}; padding: 26px 12px; display: flex; flex-direction: column; align-items: center; gap: 10px">{cr}</div>'
P=lambda t:f'<p style="margin: 0; font-size: 17px; line-height: 1.45; color: {c["soft"]}">{t}</p>'
wrap=lambda x:head(k)+f'<div style="height: 772px; box-sizing: border-box; padding: 22px 16px 24px; display: flex; flex-direction: column; gap: 18px">{x}</div>'
sp='<div style="flex: 1"></div>'
board('Weg1','1 Vorher: nur Umrisse',0,3364,390,844,f'background: #fff; color: {K}',wrap(hero(crew(k,1,3,0,1.8))+H(k,'Drei Fremde und du.',31)+f'<div style="background: {c["card"]}; border-radius: 20px; padding: 18px; display: flex; flex-direction: column; gap: 6px; font-size: 17px"><div style="font-family: \'Bowlby One\', Impact, sans-serif; font-weight: 400; font-size: 20px">Spieleabend</div><div>Dienstag, 19:00 Uhr</div><div>Linden-Nord</div></div>'+P('Du kennst hier noch niemanden? Die anderen auch nicht. Farbe kommt beim Treffen rein.')+sp+btn(k,'Verbindlich zusagen')),32)
board('Weg2','2 Beim Check-in: Farbe kommt rein',430,3364,390,844,f'background: #fff; color: {K}',wrap(hero(crew(k,2,2,0,1.8),'#ffd21f')+H(k,'Zwei von vier sind da.',31)+P('Mit jedem Check-in wird jemand bunt.')+f'<div style="background: {c["card"]}; border-radius: 20px; padding: 22px 18px; text-align: center"><div style="font-size: 15px; color: {c["soft"]}">Dein Code</div><div style="font-family: \'Bowlby One\', Impact, sans-serif; font-weight: 400; font-size: 46px; line-height: 1.25; letter-spacing: 3px">418 206</div></div>'+sp+btn(k,'Code scannen')),32)
ppl=''.join(f'<div style="display: flex; align-items: center; gap: 12px; padding: 7px 0; border-bottom: 1px solid #c9cdf0">{fig(f"maus{f}",40,47)}<div style="flex: 1; font-size: 17px">{n}</div><button type="button" style="min-height: 44px; padding: 0 14px; border-radius: 12px; border: 3px solid {K}; background: {"#ffd21f" if on else c["card"]}; color: {K}; font-family: Nunito, Arial, sans-serif; font-weight: 800; font-size: 15px">Gern wieder</button></div>' for n,f,on in [('Mia',0,1),('Jonas',4,0),('Samira',3,1)])
board('Weg3','3 Danach: nicht mehr fremd',860,3364,390,844,f'background: #fff; color: {K}',wrap(hero(crew(k,4,0,0,1.8),'#ffb09f')+H(k,'Nicht mehr fremd.',31)+P('Drei neue Gesichter. Insgesamt hast du jetzt 11 ehemalige Fremde.')+f'<div>{ppl}</div>'+sp+btn(k,'Meine ehemaligen Fremden')),32)
idx={"v":3,"createdOnFiles":{"v":1,"at":"2026-12-27T17:55:00Z"},"title":"Former Strangers: Logo und Looks","launch":{"view":"canvas"},"pages":[],"boards":boards,"order":order,"notes":{
"t1":{"x":0,"y":-260,"text":"Drei Logo-Ideen","kind":"title1","maxW":2080},"t2":{"x":0,"y":940,"text":"Ein Logo, fünf Kostüme","kind":"title1","maxW":2080},"t3":{"x":0,"y":1880,"text":"Startseite in jedem Look","kind":"title1","maxW":2110},"t4":{"x":0,"y":3104,"text":"Beim Treffen kommt Farbe rein","kind":"title1","maxW":2110}},"designSystems":[]}
json.dump(idx,open('c/project/canvas.json','w'),ensure_ascii=False,indent=1)
