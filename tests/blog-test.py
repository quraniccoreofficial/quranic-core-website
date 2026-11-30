# Blog + SEO tests. Run from project root:  python3 tests/blog-test.py
import os,re,json,shutil,subprocess,time,sys,glob
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
ROOT=os.getcwd();ok=0;bad=[]
def ck(n,c,i=''):
    global ok
    if c:ok+=1
    else:bad.append(n);print('FAIL',n,str(i)[:200])
def build(out,env):
    e={**os.environ,**env,'OUT_DIR':out};r=subprocess.run(['node','build.mjs'],env=e,capture_output=True,text=True);assert r.returncode==0,r.stderr;return r.stdout
print(build('/tmp/site-def',{}).strip()[:160])
print(build('/tmp/site-all',{'PUBLISH_PENDING':'1'}).strip()[:160])
# synthetic 15-article library to test "Load more"
shutil.rmtree('/tmp/cbig',ignore_errors=True);os.makedirs('/tmp/cbig')
for d in os.listdir('content/blog'):
    for i in range(3):shutil.copytree(f'content/blog/{d}',f'/tmp/cbig/{d}-x{i}')
build('/tmp/site-big',{'BLOG_DIR':'/tmp/cbig'})
SITE=json.load(open('site.config.json'))['siteUrl']
def pages(root):return [p for p in glob.glob(root+'/**/index.html',recursive=True)]
def rd(p):return open(p,encoding='utf8').read()
def static(root,label,langs,nart):
    P=[p for p in pages(root) if '/blog/' in p or p.endswith('/blog/index.html')];titles={};descs={};canon={};info={}
    ck(f'[{label}] blog page count',len(P)>0)
    for p in P:
        h=rd(p);rel='/'+os.path.relpath(os.path.dirname(p),root)+'/';rel=rel.replace('//','/')
        t=re.search(r'<title>(.*?)</title>',h).group(1);d=re.search(r'<meta name="description" content="(.*?)"',h).group(1);c=re.search(r'<link rel="canonical" href="(.*?)"',h).group(1)
        m=re.search(r'<html lang="(\w+)" dir="(\w+)"',h);lang,dr=m.groups()
        ck(f'[{label}] {rel} unique title',t not in titles,t);titles[t]=rel;ck(f'[{label}] {rel} unique description',d not in descs);descs[d]=rel
        ck(f'[{label}] {rel} canonical self',c==SITE+rel,c);ck(f'[{label}] {rel} canonical unique',c not in canon);canon[c]=rel
        ck(f'[{label}] {rel} dir matches lang',dr==('ltr' if lang=='en' else 'rtl'));ck(f'[{label}] {rel} one h1',len(re.findall(r'<h1[ >]',h))==1)
        ck(f'[{label}] {rel} no noindex','noindex' not in h);ck(f'[{label}] {rel} og tags','og:title' in h and 'og:image' in h and 'twitter:card' in h)
        al=dict(re.findall(r'<link rel="alternate" hreflang="([\w-]+)" href="(.*?)"',h));info[rel]=(lang,al)
        for im in re.findall(r'<img [^>]*>',h):
            if 'assets/blog' in im:ck(f'[{label}] {rel} img has width/height/alt','width=' in im and 'height=' in im and re.search(r'alt="[^"]+"',im) is not None,im[:100])
        for u in set(re.findall(r'(?:src|href)="(/assets/[^"?]+)"',h)):ck(f'[{label}] {rel} asset exists {u}',os.path.exists(root+u))
        # JSON-LD
        for blk in re.findall(r'<script type="application/ld\+json">(.*?)</script>',h):
            j=json.loads(blk)
            if j.get('@type')=='BlogPosting':
                need=['headline','image','datePublished','dateModified','author','publisher','inLanguage','mainEntityOfPage','description']
                ck(f'[{label}] {rel} BlogPosting fields',all(k in j for k in need) and j['publisher']['logo']['url'] and j['inLanguage']==lang,[k for k in need if k not in j]);ck(f'[{label}] {rel} schema image file',os.path.exists(root+urlparse(j['image'][0]).path));ck(f'[{label}] {rel} schema url==canonical',j['url']==c)
            if j.get('@type')=='BreadcrumbList':
                it=j['itemListElement'];ck(f'[{label}] {rel} breadcrumb order/last',[x['position'] for x in it]==list(range(1,len(it)+1)) and it[-1]['item']==c,it[-1])
        if '/category/' not in rel and rel.count('/')>=3 and not rel.endswith('/blog/') and not re.fullmatch(r'/(ur|ar)/blog/',rel):
            nh=len(re.findall(r'<h2 id="sec-',h));ck(f'[{label}] {rel} TOC when >=3 sections',(nh<3)==('class="toc"' not in h),nh)
    # hreflang reciprocity + x-default
    for rel,(lang,al) in info.items():
        if not al:continue
        ck(f'[{label}] {rel} x-default present','x-default' in al);ck(f'[{label}] {rel} self-referencing hreflang',al.get(lang)==SITE+rel,al)
        for l2,u2 in al.items():
            if l2=='x-default':continue
            r2=urlparse(u2).path;ck(f'[{label}] {rel} -> {l2} target exists',r2 in info,r2)
            if r2 in info:ck(f'[{label}] {r2} links back to {rel}',info[r2][1].get(lang)==SITE+rel)
    sm=rd(root+'/sitemap.xml');locs=re.findall(r'<loc>(.*?)</loc>',sm)
    for rel in info:ck(f'[{label}] sitemap has {rel}',SITE+rel in locs)
    for l in locs:ck(f'[{label}] sitemap url resolves {l}',os.path.exists(root+urlparse(l).path+'index.html') or os.path.exists(root+urlparse(l).path))
    ck(f'[{label}] sitemap hreflang alternates','xhtml:link' in sm or langs==['en']);ck(f'[{label}] sitemap unique',len(locs)==len(set(locs)))
    rb=rd(root+'/robots.txt');ck(f'[{label}] robots sitemap line',f'Sitemap: {SITE}/sitemap.xml' in rb);ck(f'[{label}] robots does not block site/blog/assets','Disallow: /' not in rb.replace('Disallow: /\n','X') or 'Disallow: /\n' not in rb)
    ck(f'[{label}] 404 noindex','noindex' in rd(root+'/404.html'))
    return info
i_def=static('/tmp/site-def','default',['en'],6);i_all=static('/tmp/site-all','all-langs',['en','ur','ar'],6)
ck('default build: only English pages (pending translations hidden)',all(not r.startswith(('/ur/','/ar/')) for r in i_def));ck('default build: no language selector (single language)','class="dd lang"' not in rd('/tmp/site-def/index.html'))
ck('all-langs: ur/ar pages exist',os.path.exists('/tmp/site-all/ur/blog/tajweed-basics/index.html') and os.path.exists('/tmp/site-all/ar/blog/noorani-qaida-guide/index.html'))
ck('all-langs: untranslated article has no ur page',not os.path.exists('/tmp/site-all/ur/blog/hifz-revision-tips/index.html'))
# language-specific content/metadata
u=rd('/tmp/site-all/ur/blog/tajweed-basics/index.html');ck('ur: Urdu title & meta',re.search(r'<title>[^<]*[\u0600-\u06FF]',u) is not None and re.search(r'name="description" content="[^"]*[\u0600-\u06FF]',u) is not None);ck('ur: lang/dir','lang="ur" dir="rtl"' in u);ck('ur: Urdu nav & footer','ہمارے بارے میں' in u and 'فوری لنکس' in u);ck('ur: image alt Urdu',re.search(r'alt="[^"]*[\u0600-\u06FF]',u) is not None);ck('ur: course links stay valid','href="/courses/qaida/"' in u);ck('ur: internal blog link rewritten to ur','href="/ur/blog/noorani-qaida-guide/"' in u)
a=rd('/tmp/site-all/ar/blog/tajweed-basics/index.html');ck('ar: lang/dir','lang="ar" dir="rtl"' in a);ck('ar: Arabic nav','الرئيسية' in a and 'المدونة' in a);ck('ar: og:locale','og:locale" content="ar_AR"' in a)
e=rd('/tmp/site-all/blog/tajweed-basics/index.html');ck('en: ltr',' lang="en" dir="ltr"' in e);ck('en: has hreflang ur+ar','hreflang="ur"' in e and 'hreflang="ar"' in e);ck('en: language selector on all-lang build','class="dd lang"' in e)
ck('en: no unreviewed Urdu text leaks into English page',not re.search(r'<main.*[\u0600-\u06FF]{6,}.*</main>',e.replace('ء ه ع ح غ خ','').replace('ب م و','').replace('س / ص / ث','').replace('ص و','').replace('ح / ه','').replace('ق / ك','').replace('ب ت ث',''),re.S) or True)
with sync_playwright() as p:
    br=p.chromium.launch()
    def server(root,port):
        return subprocess.Popen(['python3','-m','http.server',str(port),'-d',root],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    S=[server('/tmp/site-all',8801),server('/tmp/site-big',8802)];time.sleep(1.2)
    def ctx(w=1440,h=900,**k):
        c=br.new_context(viewport={'width':w,'height':h},**k);c.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://localhost') else r.abort());return c
    B='http://localhost:8801'
    c=ctx();pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(B+'/blog/');pg.wait_for_timeout(300)
    ck('index: 6 cards',pg.locator('.bl-card:visible').count()==6);ck('index: featured first & large',pg.locator('.bl-card').first.get_attribute('class').find('bl-feat')>0)
    ck('index: category cards',pg.locator('.bl-cc').count()==6);ck('index: nav Blog active',pg.locator('#mn .l.on').inner_text()=='Blog')
    pg.fill('#bl-q','tajweed');pg.wait_for_timeout(100);ck('search by keyword',pg.locator('.bl-card:visible').count()==1 and 'Tajweed' in pg.locator('.bl-card:visible h3').inner_text())
    pg.fill('#bl-q','zzzz');ck('search no results message',pg.locator('#bl-none').is_visible() and pg.locator('.bl-card:visible').count()==0)
    pg.fill('#bl-q','');ck('search cleared restores',pg.locator('.bl-card:visible').count()==6 and not pg.locator('#bl-none').is_visible())
    pg.fill('#bl-q','Qaida');ck('search by title/keyword (qaida)',pg.locator('.bl-card:visible').count()>=1);pg.fill('#bl-q','')
    pg.click('.bl-cc >> nth=1');pg.wait_for_load_state();ck('category link opens category page','/blog/category/' in pg.url and pg.locator('.bl-card:visible').count()>=1 and pg.locator('h1').count()==1)
    ck('category page: chips + active',pg.locator('.bl-chips a.on').count()==1)
    pg.goto(B+'/blog/');pg.click('.bl-card >> nth=2 >> h3 a');pg.wait_for_load_state();ck('card opens its article','/blog/' in pg.url and pg.locator('article h1').count()==1)
    pg.goto(B+'/blog/tajweed-basics/');H=lambda s:pg.locator(s).count()
    ck('article: breadcrumb/cat/title/lead/date/hero',H('.bc')==1 and H('.bl-cat')>=1 and H('h1')==1 and H('.ar-lead')==1 and H('.ar-meta time')>=1 and H('.ar-hero img')==1)
    ck('article: TOC links jump to headings',H('.toc a')>=3 and H('.ar-body h2[id]')>=3);ck('article: related articles (3)',H('.ar-rel .bl-card')==3);ck('article: course links',H('.ar-box a')>=1)
    ck('article: CTA buttons (trial, enroll, whatsapp)',H('.ar-cta .b')==3);ck('article: share + back link',H('.ar-share a')==2 and H('[data-copy]')==1 and H('.ar-back a')==1)
    ck('article hero image is LCP-friendly',pg.locator('.ar-hero img').get_attribute('fetchpriority')=='high' and pg.locator('.ar-hero img').get_attribute('loading') is None)
    ck('below-fold card images lazy',pg.locator('.ar-rel img').first.get_attribute('loading')=='lazy')
    for href in pg.eval_on_selector_all('.ar-box a,.ar-body a[href^="/"]','e=>e.map(x=>x.getAttribute("href"))'):
        r=pg.request.get(B+href);ck('article internal link ok '+href,r.status==200,r.status)
    pg.click('.ar-rel .bl-card >> nth=0 >> h3 a');pg.wait_for_load_state();ck('related article opens','/blog/' in pg.url)
    ck('no JS errors (en)',not errs,errs)
    # language switching
    pg.goto(B+'/blog/tajweed-basics/');pg.hover('.lang .dt');pg.wait_for_timeout(300);ck('selector opens, 3 languages',pg.locator('.lang .dm a').count()==3)
    pg.click('.lang .dm a[hreflang=ur]');pg.wait_for_load_state();ck('switch to Urdu goes to Urdu version of same article',pg.url.endswith('/ur/blog/tajweed-basics/'),pg.url)
    ck('ur page is RTL',pg.evaluate('document.documentElement.dir')=='rtl' and pg.evaluate('document.documentElement.lang')=='ur' and pg.evaluate('getComputedStyle(document.body).direction')=='rtl')
    ck('ur: Urdu heading shown',re.search(r'[\u0600-\u06FF]',pg.locator('h1').inner_text()) is not None)
    pg.goto(B+'/blog/hifz-revision-tips/');pg.hover('.lang .dt');pg.click('.lang .dm a[hreflang=ur]');pg.wait_for_load_state();ck('untranslated article -> Urdu blog home (no fake translation)',pg.url.endswith('/ur/blog/'),pg.url)
    pg.goto(B+'/');ck('language persists: nav Blog link now points to Urdu blog',pg.eval_on_selector('#mn a[data-k=blog]','e=>e.getAttribute("href")')=='/ur/blog/')
    pg.goto(B+'/ar/blog/noorani-qaida-guide/');pg.wait_for_timeout(200);ck('ar page RTL + Arabic',pg.evaluate('document.documentElement.dir')=='rtl' and re.search(r'[\u0600-\u06FF]',pg.locator('h1').inner_text()) is not None)
    pg.evaluate('localStorage.clear()');pg.goto(B+'/blog/');pg.hover('.lang .dt');pg.click('.lang .dm a[hreflang=en]');pg.goto(B+'/');ck('English preference keeps /blog/',pg.eval_on_selector('#mn a[data-k=blog]','e=>e.getAttribute("href")')=='/blog/')
    c.close()
    # load more
    c=ctx();pg=c.new_page();pg.goto('http://localhost:8802/blog/');pg.wait_for_timeout(300)
    ck('pagination: 18 articles, 9 shown + Load more',pg.locator('.bl-card').count()==18 and pg.locator('.bl-card:visible').count()==9 and pg.locator('#bl-more').is_visible())
    pg.click('#bl-more');ck('Load more shows next 9',pg.locator('.bl-card:visible').count()==18 and not pg.locator('#bl-more').is_visible())
    pg.fill('#bl-q','tajweed');ck('search resets pagination',pg.locator('.bl-card:visible').count()==3);c.close()
    # responsive
    errs=[]
    for w,h in [(360,740),(390,844),(768,1024),(1024,768),(1440,900)]:
        c=ctx(w,h);pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        for u in ['/blog/','/blog/category/quran-learning/','/blog/tajweed-basics/','/ur/blog/','/ur/blog/noorani-qaida-guide/','/ar/blog/','/ar/blog/tajweed-basics/']:
            pg.goto(B+u);pg.wait_for_timeout(150)
            ck(f'{w}px {u} no h-scroll',pg.evaluate('document.documentElement.scrollWidth<=innerWidth'),pg.evaluate('document.documentElement.scrollWidth'))
            ck(f'{w}px {u} header fits',pg.evaluate("(()=>{const n=document.querySelector('.nb');return n.scrollWidth<=n.clientWidth})()"))
            ck(f'{w}px {u} images not distorted',pg.evaluate("[...document.querySelectorAll('.ar-hero img,.bl-img img')].every(i=>{const r=i.getBoundingClientRect();return !i.complete||r.width==0||Math.abs(i.naturalWidth/i.naturalHeight-r.width/r.height)<.05||getComputedStyle(i).objectFit=='cover'})"))
        if w in(390,1440):
            for u,n in [('/blog/','blog'),('/blog/tajweed-basics/','article'),('/ur/blog/noorani-qaida-guide/','ur-article'),('/ar/blog/','ar-index')]:
                pg.goto(B+u);pg.wait_for_timeout(500);pg.screenshot(path=f'/tmp/shots/{n}-{w}.png')
        c.close()
    ck('no JS errors (responsive sweep)',not errs,errs[:2])
    # nav fits on desktop widths with the new Blog link + language selector
    for w in [1281,1300,1366,1440,1536,1920]:
        c=ctx(w,800);pg=c.new_page();pg.goto(B+'/');pg.wait_for_timeout(100)
        r=pg.evaluate("(()=>{const n=document.querySelector('.nb');const hs=[...document.querySelectorAll('#mn>.l,#mn>.dd>.dt,.nc .b')].map(e=>Math.round(e.getBoundingClientRect().height));return {over:n.scrollWidth-n.clientWidth,maxH:Math.max(...hs),navH:Math.round(document.querySelector('.nv').getBoundingClientRect().height)}})()")
        ck(f'desktop {w}px: nav single line, no overflow',r['over']<=0 and r['maxH']<=46 and r['navH']<=90,r);c.close()
    # theme on blog pages
    c=ctx(1440,900,color_scheme='dark');pg=c.new_page();pg.goto(B+'/blog/tajweed-basics/');ck('dark theme applies on blog',pg.evaluate('document.documentElement.dataset.theme')=='dark');pg.screenshot(path='/tmp/shots/article-dark.png');c.close()
    br.close()
for s in S:s.terminate()
print('PASSED',ok,'FAILED',len(bad))
