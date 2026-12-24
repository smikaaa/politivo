# Erzeugt alle App-Symbole aus Urni (braucht Python mit playwright)
import re, os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.abspath(__file__)); src=open(R+'/src/helfer.jsx').read()
svg=re.search(r'viewBox="0 0 64 64" aria-hidden="true">(.*?)</svg>',src,re.S).group(1)
svg=re.sub(r' class="[^"]*"','',svg)
def html(size,urni,bg,radius=0): return f'<body style="margin:0;background:transparent"><div style="width:{size}px;height:{size}px;background:{bg};border-radius:{radius}px;display:grid;place-items:center"><svg width="{urni}" height="{urni}" viewBox="0 0 64 64">{svg}</svg></div>'
BG='linear-gradient(#2a2966,#0c0b22)'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1024,'height':1024})
    def shot(path,size,urni,bg,radius=0,alpha=True):
        os.makedirs(os.path.dirname(path),exist_ok=True); pg.set_content(html(size,urni,bg,radius)); pg.screenshot(path=path,clip={'x':0,'y':0,'width':size,'height':size},omit_background=alpha)
    for d,k in dict(m=1,h=1.5,xh=2,xxh=3,xxxh=4).items():
        shot(f'{R}/android/res/mipmap-{d}dpi/ic_launcher.png',int(48*k),int(34*k),BG,int(11*k)); shot(f'{R}/android/res/mipmap-{d}dpi/ic_vorn.png',int(108*k),int(56*k),'transparent')
    shot(f'{R}/ios/Politivo/Assets.xcassets/AppIcon.appiconset/AppIcon.png',1024,720,BG,0,False)
    b.close()
