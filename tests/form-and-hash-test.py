# Single-file (#hash) version + mobile-device layout tests. Run from project root: python3 tests/form-and-hash-test.py
import subprocess,time,os
from playwright.sync_api import sync_playwright
ok=0;bad=[]
def ck(n,c,i=''):
    global ok
    if c:ok+=1
    else:bad.append(n);print('FAIL',n,i)
SRC='file://'+os.path.abspath('quranic-core.html')
with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(**k):
        c=br.new_context(**k);c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://localhost','file://')) else r.abort());return c
    errs=[];c=ctx(viewport={'width':1440,'height':900});pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(SRC);pg.wait_for_timeout(300)
    for k in ['home','about','courses','nazra','qaida','arabic','hifz','teachers','how','trial','follow','ask','contact','faq','privacy']:
        pg.evaluate(f'location.hash="#{k}"');pg.wait_for_timeout(120);ck('hash route '+k,pg.locator('#app h1').count()==1 and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    pg.evaluate('location.hash="#ask"');pg.wait_for_timeout(200);pg.click('#af button');ck('hash ask form validates',pg.locator('.fe:not(:empty)').count()==3);ck('no JS errors',not errs,errs[:3]);c.close()
    # real phone profiles (Samsung, iPhone, Pixel, small phones)
    names=['Galaxy S9+','Galaxy S8','iPhone SE','iPhone 13','iPhone 14 Pro Max','Pixel 7','Galaxy Tab S4','iPad Mini']
    for n in names:
        c=ctx(**p.devices[n]);pg=c.new_page();pg.goto(SRC);pg.wait_for_timeout(250)
        for k in ['home','about','ask','contact','follow']:
            pg.evaluate(f'location.hash="#{k}"');pg.wait_for_timeout(120)
            ck(f'{n} #{k} no h-scroll',pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        pg.evaluate('location.hash="#about"');pg.wait_for_timeout(150)
        d=pg.evaluate("""()=>{const l=document.querySelector('.br img').getBoundingClientRect(),i=document.querySelector('main img.bn'),r=i.getBoundingClientRect(),f=document.querySelector('.ft .br img').getBoundingClientRect(),nb=document.querySelector('.nb');return {w:innerWidth,logo:Math.round(l.width),flogo:Math.round(f.width),brand:getComputedStyle(document.querySelector('.br span')).display,ratio:r.width/r.height,nat:i.naturalWidth/i.naturalHeight,fit:getComputedStyle(i).objectFit,navover:nb.scrollWidth-nb.clientWidth}}""")
        ck(f'{n}: header logo big enough ({d["logo"]}px)',d['logo']>=56);ck(f'{n}: footer logo ({d["flogo"]}px)',d['flogo']>=80);ck(f'{n}: header fits',d['navover']<=0)
        ck(f'{n}: banner not distorted',d['fit']=='cover' and abs(d['ratio']-4/3)<.05 or abs(d['ratio']-d['nat'])<.05,d)
        if d['w']>=350 and d['w']<=1280:ck(f'{n}: brand name visible',d['brand']!='none',d)
        c.close()
    br.close()
print('PASSED',ok,'FAILED',len(bad))
