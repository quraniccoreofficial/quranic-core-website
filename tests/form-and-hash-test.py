import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8765','-d',(__import__('sys').argv[1] if len(__import__('sys').argv)>1 else 'website')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
ok=0;bad=[]
def ck(n,c,i=''):
    global ok
    if c:ok+=1
    else:bad.append(n);print('FAIL',n,i)
with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(w=1440,h=900,s='light'):
        c=br.new_context(viewport={'width':w,'height':h},color_scheme=s);c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://localhost','file://')) else r.abort());return c
    # hash-mode single file (the published artifact)
    errs=[];c=ctx();pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text and 'net::' not in m.text else None)
    U='file://'+__import__('os').path.abspath('quranic-core.html');pg.goto(U);pg.wait_for_timeout(300)
    for k in ['home','about','courses','nazra','qaida','arabic','hifz','teachers','how','trial','follow','contact','faq','privacy']:
        pg.evaluate(f'location.hash="#{k}"');pg.wait_for_timeout(120)
        ck('hash route '+k,pg.locator('#app h1').count()==1 and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    pg.evaluate('location.hash="#home"');pg.wait_for_timeout(200)
    a=pg.eval_on_selector_all('.bt3 a','e=>e.map(x=>x.getAttribute("href"))');ck('hash hero CTAs',a==['https://calendly.com/quraniccore-official/30min','#courses','#admission'],a)
    pg.hover('.dt');pg.wait_for_timeout(300);ck('hash dropdown',pg.locator('#dm').is_visible());pg.click('#dm a:nth-child(2)');pg.wait_for_timeout(200);ck('hash dropdown nav',pg.evaluate('location.hash')=='#nazra' and pg.locator('.dt.on').count()==1)
    pg.click('#th');ck('hash theme toggle',pg.evaluate('document.documentElement.dataset.theme')=='dark')
    ck('no JS errors (hash mode)',not errs,errs[:3]);c.close()
    # mobile hash layout
    c=ctx(390,844);pg=c.new_page();pg.goto(U);pg.wait_for_timeout(300);pg.screenshot(path='/tmp/hash-home-390.png');ck('hash mobile no h-scroll',pg.evaluate('document.documentElement.scrollWidth<=innerWidth'));c.close()
    br.close()
srv.terminate();print('PASSED',ok,'FAILED',len(bad))
