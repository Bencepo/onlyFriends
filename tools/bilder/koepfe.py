# Avatare aus dem Logo: ein Logo-Kreis mit Gesicht, dazu das Kostuem des Looks. o = noch fremd (weiss, gestrichelt, ohne Laecheln)
HB='-64 -80 128 136'
def ohr(x,y,r,c): return f'<circle cx="{-x}" cy="{y}" r="{r}" fill="{c}"/><circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
def innen(x,y,r,c): return f'<circle cx="{-x}" cy="{y}" r="{r}" fill="{c}" stroke="none"/><circle cx="{x}" cy="{y}" r="{r}" fill="{c}" stroke="none"/>'
def zack(d,c): return f'<path d="{d}" fill="{c}"/>'
def strich(d): return f'<path d="{d}" fill="none"/>'
FUCHS='M-46-10L-47-66L-6-46M46-10L47-66L6-46'; EULE='M-42-24L-46-64L-14-46M42-24L46-64L14-46'
IRO='M-26-36L-33-65L-12-53L0-72L12-53L33-65L26-36Z'; LANG='M-44-24C-44-70 44-70 44-24C58 0 57 32 57 46L40 40L-40 40L-57 46C-57 32-58 0-44-24Z'
KO={
'maus':[(c,lambda c,i=i:ohr(39,-37,21,c)+innen(39,-37,10,i)) for c,i in[('#9fb4ff','#dfe4ff'),('#ffd21f','#fff0b0'),('#ff6a4d','#ffd0c4'),('#ffb3d1','#ff7fb0'),('#8ee6b0','#d6f7e2')]],
'feuer':[('#ff7a3d',lambda c:zack(FUCHS,c)),('#b5703c',lambda c:ohr(35,-38,16,c)),('#8fb8c9',lambda c:zack(EULE,c)),('#ffe08a',lambda c:ohr(35,-38,16,c)),('#d9d2c7',lambda c:zack(FUCHS,c))],
'kritzel':[('#ffd23c',lambda c:strich('M2-48Q-22-58-10-69Q8-76 13-58')),('#ff9a7f',lambda c:strich('M-15-45Q-20-62-34-65M0-48Q-2-62 5-72M15-45Q19-60 33-63')),('#5cc8f2',lambda c:strich('M-18-44Q-20-66-6-64Q3-62-1-48M-1-48Q0-68 14-64Q22-59 15-45')),('#c9a8ff',lambda c:strich('M-24-41l-7-17M-9-47l-2-20M9-47l4-20M24-41l8-16')),('#8ee6b0',lambda c:strich('M-7-47q-9-22 7-24q16 2 7 24'))],
'plakat':[(c,lambda c:'') for c in['#ff77b7','#ffe14a','#5fe0c8','#ff9a5c','#7fb2ff']],
'mosh':[('#c8ff2e',lambda c:zack(IRO,'#ff2e88')),('#ff6fae',lambda c:zack(LANG,'#17131a')),('#9a80ff',lambda c:zack(IRO,'#c8ff2e')),('#ff9a3d',lambda c:zack(LANG,'#17131a')),('#5fe0e8',lambda c:strich('M-24-41l-9-19M-9-47l-4-23M9-47l4-23M24-41l9-19'))]}
def kopf(k,i,offen=False,sw=7):
    c,ko=KO[k][i];K='#1a1030' if k=='plakat' else '#17131a'
    h=ko(c)
    if offen:
        import re
        h=re.sub(r'<circle[^>]*stroke="none"/>','',h);h=re.sub(r'fill="#\w+"','fill="#ffffff" stroke-dasharray="10 12"',h);c='#ffffff'
    d=' stroke-dasharray="11 12.6"' if offen else ''
    x=f'<g stroke="{K}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{h}<circle r="48" fill="{c}"{d}/>'
    if k=='feuer' and i==2: x+=f'<circle cx="-17" cy="-9" r="14" fill="#fff" stroke-width="4.5"/><circle cx="17" cy="-9" r="14" fill="#fff" stroke-width="4.5"/>'
    if not offen: x+='<path d="M-23 11Q0 35 23 11" fill="none"/>'
    return x+f'</g><circle cx="-17" cy="-9" r="7" fill="{K}"/><circle cx="17" cy="-9" r="7" fill="{K}"/>'
