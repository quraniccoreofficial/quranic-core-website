"""Browser tests for the new sections. Usage: python3 tests/features-test.py [website-dir]
Needs Python Playwright + Chromium. External network is blocked so only the built site is tested."""
import subprocess,sys,time,json,re,os
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else 'website'
PORT=8766
srv=subprocess.Popen(['python3','-m','http.server',str(PORT),'-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
B=f'http://localhost:{PORT}'
res={'ok':0,'fail':[]}
def ck(n,c,info=''):
    if c:res['ok']+=1
    else:res['fail'].append(f'{n} {info}');print('FAIL',n,info)
sm=re.findall(r'<loc>https?://[^/]+(/[^<]*)</loc>',open(os.path.join(ROOT,'sitemap.xml')).read())
extra=[p for p in os.popen(f"cd {ROOT} && find . -name index.html | sed 's#^\\.##;s#index.html$##'").read().split() if p not in sm]
paths=sorted(set(sm+extra))+['/404.html']
try:
  with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(w=1280,h=900,scheme='light'):
        c=br.new_context(viewport={'width':w,'height':h},color_scheme=scheme)
        c.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://localhost') else r.abort());return c
    # 1. every page: loads, 1 h1 (except 404 has 1 too), no JS errors, no horizontal scroll, WhatsApp FAB
    errs=[]
    for w in (1280,390):
        c=ctx(w);pg=c.new_page()
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text and 'net::' not in m.text else None)
        for u in paths:
            r=pg.goto(B+u,wait_until='load');pg.wait_for_timeout(80)
            ck(f'status {u}',r.status==200 or u=='/404.html',r.status)
            ck(f'one h1 {u} {w}',pg.locator('h1').count()==1,pg.locator('h1').count())
            sw=pg.evaluate('document.documentElement.scrollWidth-innerWidth');ck(f'no h-scroll {u} {w}',sw<=0,sw)
            ck(f'whatsapp fab {u}',pg.locator('a.wa-fab[href^="https://wa.me/923719079975"]').count()==1)
            ck(f'title present {u}',len(pg.title())>8)
        c.close()
    ck('no JS errors on any page',not errs,errs[:4])
    # 2. teacher images follow the theme, instantly, without reload
    for scheme in ('light','dark'):
        c=ctx(1280,900,scheme);pg=c.new_page();pg.goto(B+'/teachers/');pg.wait_for_timeout(300)
        vis=pg.evaluate('''()=>[...document.querySelectorAll("main img")].filter(i=>i.offsetParent!==null).map(i=>i.getAttribute("src"))''')
        ck(f'{scheme}: 6 visible teacher images',len(vis)==6,vis)
        ck(f'{scheme}: only {scheme} images visible',all(f'/teachers/{scheme}/' in s for s in vis),vis)
        names=sorted(s.split('/')[-1] for s in vis);ck(f'{scheme}: all 5 cards + banner',names==sorted(['ali.webp','sufyan.webp','abdullah-bin-zubair.webp','abdul-amin.webp','faheem.webp','banner.webp']),names)
        pg.evaluate('document.querySelectorAll("main img").forEach(i=>i.loading="eager")');pg.wait_for_timeout(500)
        ok=pg.evaluate('''()=>[...document.querySelectorAll("main img")].filter(i=>i.offsetParent!==null).every(i=>i.complete&&i.naturalWidth>0)''');ck(f'{scheme}: visible images decoded',ok)
        other='dark' if scheme=='light' else 'light'
        pg.evaluate("window.__marker=1");pg.click('#th');pg.wait_for_timeout(400)
        vis2=pg.evaluate('''()=>[...document.querySelectorAll("main img")].filter(i=>i.offsetParent!==null).map(i=>i.getAttribute("src"))''')
        ck(f'{scheme}->{other}: swapped without reload',pg.evaluate('window.__marker')==1 and len(vis2)==6 and all(f'/teachers/{other}/' in s for s in vis2),vis2)
        pg.reload();pg.wait_for_timeout(300)
        vis3=pg.evaluate('''()=>[...document.querySelectorAll("main img")].filter(i=>i.offsetParent!==null).map(i=>i.getAttribute("src"))''')
        ck(f'{other} theme persists after reload',all(f'/teachers/{other}/' in s for s in vis3),vis3)
        c.close()
    # card images are not distorted/cropped: rendered aspect ratio equals natural ratio
    c=ctx();pg=c.new_page();pg.goto(B+'/teachers/');pg.wait_for_timeout(200)
    pg.evaluate('document.querySelectorAll("main img").forEach(i=>i.loading="eager")');pg.wait_for_timeout(600)
    bad=pg.evaluate('''()=>[...document.querySelectorAll("main img")].filter(i=>i.offsetParent!==null).filter(i=>Math.abs(i.clientWidth/i.clientHeight-i.naturalWidth/i.naturalHeight)>0.02).map(i=>i.src)''');ck('teacher images keep aspect ratio',not bad,bad);c.close()
    # 3. alphabet
    c=ctx();pg=c.new_page();pg.goto(B+'/arabic-learning/alphabet/');pg.wait_for_timeout(200)
    ck('28 letter cards',pg.locator('.lc').count()==28)
    pg.fill('[data-search]','camel');pg.wait_for_timeout(100);ck('alphabet search',pg.locator('.lc:visible').count()==1)
    pg.fill('[data-search]','');pg.click('[data-tab=flash]');pg.wait_for_timeout(100);ck('flashcard front shows glyph',pg.locator('#flash .big-g').count()==1)
    pg.click('#flash [data-flip] >> nth=0');ck('flashcard flips to name',pg.locator('#flash .big-t').count()==1)
    pg.click('#flash [data-next]');ck('flashcard next',('2' in pg.inner_text('#flash .meta')))
    pg.click('#flash [data-know]');pg.click('[data-tab=quiz]');pg.click('#quiz [data-mode=g2n]')
    for i in range(10):
        ck(f'alpha quiz q{i+1} has 4 options',pg.locator('#quiz .opt').count()==4)
        pg.locator('#quiz .opt').first.click();pg.click('#quiz [data-act=next]')
    ck('alpha quiz score screen',pg.locator('#quiz .score').count()==1);pg.click('#quiz [data-act=modes]');ck('alpha quiz restart',pg.locator('#quiz [data-mode]').count()==3)
    c.close()
    # 4. numbers
    c=ctx();pg=c.new_page();pg.goto(B+'/arabic-learning/numbers/');pg.wait_for_timeout(200)
    pg.fill('[data-search]','thalaatha');pg.wait_for_timeout(100);ck('numbers search',pg.locator('tbody tr:visible').count()>=2)
    pg.fill('[data-search]','');pg.click('[data-tab=lookup]');pg.fill('#ln','305');pg.wait_for_timeout(100)
    t=pg.inner_text('#lookup');ck('lookup 305 arabic-indic',('٣٠٥' in t),t[:200]);ck('lookup 305 persian digits',('۳۰۵' in t));ck('lookup 305 word',('ثَلَاثُمِئَة' in t))
    pg.fill('#ln','7');ck('lookup 7 word',('سَبْعَة' in pg.inner_text('#lookup')))
    pg.click('[data-tab=quiz]');pg.click('#quiz [data-mode=type]')
    q=pg.inner_text('#quiz .qbig');pg.fill('#qa','999');pg.click('#quiz [data-act=check]');ck('typed answer gives feedback',pg.locator('#quiz .fb2').inner_text()!='')
    pg.click('#quiz [data-act=next]');pg.click('[data-tab=table]')
    ck('numbers: numeral systems explained','Urdu and Persian digits' in pg.inner_text('main'))
    c.close()
    # 5. duas
    c=ctx();pg=c.new_page();pg.goto(B+'/duas/');pg.wait_for_timeout(200)
    ck('30 dua cards',pg.locator('.lc').count()==30)
    pg.click('button[data-tab=posters]');pg.click('.chip[data-cat=travel]');pg.wait_for_timeout(100);ck('category filter',pg.locator('.lc:visible').count()==2,pg.locator('.lc:visible').count())
    pg.click('.chip[data-cat=""]');pg.fill('[data-search]','sleeping');pg.wait_for_timeout(100);ck('dua search',pg.locator('.lc:visible').count()>=1)
    pg.fill('[data-search]','');pg.click('.lc:visible >> nth=0 >> [data-learned]');pg.reload();pg.wait_for_timeout(200);pg.click('button[data-tab=posters]')
    ck('learned persists',pg.locator('[data-learned][aria-pressed=true]').count()==1)
    pg.click('.pb >> nth=0');ck('lightbox opens',pg.locator('.lb img').count()==1);ck('lightbox download link',pg.locator('.lb a[download]').get_attribute('href').endswith('.webp'))
    pg.keyboard.press('Escape');ck('lightbox closes on Escape',pg.locator('.lb').count()==0)
    pg.click('[data-tab=flash]');pg.click('#flash [data-flip] >> nth=0');ck('dua flashcard shows poster',pg.locator('#flash img').count()==1)
    c.close()
    # 6. level test
    LT=json.load(open('content/level-test.json',encoding='utf8'))
    c=ctx();pg=c.new_page();pg.goto(B+'/level-test/');pg.wait_for_timeout(200)
    ck('level test intro',pg.locator('[data-go]').count()==1);pg.fill('#nm','Test Student');pg.click('[data-go]')
    for i,q in enumerate(LT['questions']):
        ck(f'lt q{i+1} shown',f'Question {i+1} of 25' in pg.inner_text('#lt'))
        pg.locator('[data-pick]').nth(q['answer']).click();pg.click('[data-next]')
    tx=pg.inner_text('#lt');ck('lt all correct = 25/25',('25 / 25' in tx),tx[:120]);ck('lt Hifz rule: strong Hifz+Nazra answers recommend Hifz Revision',LT['hifzRule']['level']['en'] in tx,tx[:200])
    ck('lt result shows ONLY total score and recommended level (no subject-wise marks)',not any(c['title']['en'] in tx for c in LT['categories']) and pg.locator('#lt .bar2').count()==0 and 'Suggested course' not in tx,tx[:300])
    wa=pg.locator('#lt a[href^="https://wa.me/923719079975"]').get_attribute('href');ck('lt whatsapp share has total + level only',wa and 'Total score' in __import__('urllib.parse').parse.unquote(wa))
    ck('lt book trial link',pg.locator('#lt a[href="/free-trial/"]').count()==1)
    ck('lt disclaimer',pg.locator('#lt .nt').count()>=1)
    pg.click('[data-restart]');ck('lt restart',pg.locator('[data-go]').count()==1);pg.click('[data-go]')
    for i,q in enumerate(LT['questions']):
        pg.locator('[data-pick]').nth((q['answer']+1)%4).click();pg.click('[data-next]')
    tx=pg.inner_text('#lt');ck('lt all wrong = 0/25',('0 / 25' in tx));ck('lt lowest level',LT['levels'][-1]['title']['en'] in tx,tx[:150])
    c.close()
    # 7. time zone converter (DST-aware)
    c=ctx();pg=c.new_page();pg.goto(B+'/time-zone-converter/');pg.wait_for_timeout(200)
    def conv(src,date,time):
        pg.select_option('#tzs',src);pg.fill('#tzd',date);pg.fill('#tzt',time);pg.wait_for_timeout(150)
        return {r.split('\t')[0]:r for r in pg.locator('.tzr tbody tr').evaluate_all('rs=>rs.map(r=>[...r.cells].map(c=>c.innerText.trim()).join("\\t"))')}
    r=conv('Asia/Karachi','2026-07-01','12:00')
    ck('summer: London 08:00 (BST)','08:00 am' in r['United Kingdom (London)'] and 'UTC+1' in r['United Kingdom (London)'],r['United Kingdom (London)'])
    ck('summer: New York 03:00 (EDT)','03:00 am' in r['USA — Eastern (New York)'],r['USA — Eastern (New York)'])
    ck('summer: Sydney 17:00 (AEST, no DST)','05:00 pm' in r['Australia — Sydney'],r['Australia — Sydney'])
    ck('summer: Dubai 11:00','11:00 am' in r['United Arab Emirates (Dubai)'])
    r=conv('Asia/Karachi','2026-12-04','12:00')
    ck('winter: London 07:00 (GMT)','07:00 am' in r['United Kingdom (London)'] and 'UTC' in r['United Kingdom (London)'],r['United Kingdom (London)'])
    ck('winter: Sydney 18:00 (AEDT, DST)','06:00 pm' in r['Australia — Sydney'] and 'Daylight saving' in r['Australia — Sydney'],r['Australia — Sydney'])
    r=conv('Asia/Karachi','2026-12-04','02:00')
    ck('date rollover: New York previous day','Previous day' in r['USA — Eastern (New York)'] and '04:00 pm' in r['USA — Eastern (New York)'],r['USA — Eastern (New York)'])
    r=conv('Asia/Karachi','2026-12-04','23:30')
    ck('date rollover: Sydney next day','Next day' in r['Australia — Sydney'],r['Australia — Sydney'])
    conv('America/New_York','2026-03-08','02:30');ck('nonexistent DST time is flagged',pg.locator('#tz [role=alert]').count()==1)
    r=conv('America/New_York','2026-03-09','09:00');ck('after US spring-forward: NY 09:00 EDT -> London 13:00 (UTC+0 still)', '01:00 pm' in r['United Kingdom (London)'],r['United Kingdom (London)'])
    pg.select_option('#tza',index=0);pg.click('[data-add]');ck('add a time zone',pg.locator('.tzr tbody tr').count()==10)
    pg.click('[data-rm] >> nth=0');ck('remove a time zone',pg.locator('.tzr tbody tr').count()==9)
    c.close()
    # 8. blog
    c=ctx();pg=c.new_page();pg.goto(B+'/blog/');pg.wait_for_timeout(200)
    n=pg.locator('[data-list] .pcard').count();ck('blog lists articles',n>=12,n)
    pg.fill('[data-search]','qaida');pg.wait_for_timeout(100);ck('blog search',0<pg.locator('[data-list] .pcard:visible').count()<n)
    pg.fill('[data-search]','');hrefs=pg.eval_on_selector_all('[data-list] .pcard h3 a','e=>e.map(x=>x.getAttribute("href"))')
    for h in hrefs:
        pg.goto(B+h);pg.wait_for_timeout(50)
        ck(f'article {h} has h1+toc+next steps',pg.locator('h1').count()==1 and pg.locator('.toc').count()==1 and pg.locator('.next').count()==1)
        lds=[json.loads(x) for x in pg.eval_on_selector_all('script[type="application/ld+json"]','e=>e.map(x=>x.textContent)')]
        ck(f'article {h} BlogPosting JSON-LD',any(l.get('@type')=='BlogPosting' for l in lds))
        for a in pg.eval_on_selector_all('main a[href^="/"]','e=>e.map(x=>x.getAttribute("href"))'):
            r=pg.request.get(B+a.split('#')[0]);ck(f'link {a} from {h}',r.status==200,r.status)
    c.close()
    # 9. policies are drafts: noindex + banner
    c=ctx();pg=c.new_page();pg.goto(B+'/policies/refund-policy/')
    ck('draft policy is noindex',pg.locator('meta[name=robots][content*=noindex]').count()==1);ck('draft banner shown',pg.locator('.draft').count()==1);ck('no empty owner-review blocks',pg.locator('.owner').count()==0)
    c.close()
    br.close()
finally:
    srv.terminate()
print('\nPASSED',res['ok'],'FAILED',len(res['fail']))
for f in res['fail']:print(' -',f)
sys.exit(1 if res['fail'] else 0)
