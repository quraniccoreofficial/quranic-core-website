# Fails if portal UI text has no Urdu/Arabic translation, and checks RTL attributes and overflow.
import subprocess,sys,json,re
from playwright.sync_api import sync_playwright
PORT=8784;B=f'http://localhost:{PORT}'
srv=subprocess.Popen(['node','--no-warnings','tests/e2e-server.mjs',str(PORT)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT);srv.stdout.readline()
LANG=sys.argv[1] if len(sys.argv)>1 else 'ur'
JS="""()=>{const D=Object.assign({},window.QC_I18N||{});const norm=s=>String(s).replace(/\\s+/g,' ').trim();const out=new Set();
const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||/SCRIPT|STYLE|NOSCRIPT/.test(p.tagName)||p.closest('.ls,[data-no-i18n],header,footer,.skip'))continue;const t=norm(n.data);if(t&&/[A-Za-z]{3}/.test(t)&&!D[t]&&!(c=>c&&c!==document.documentElement)(p.closest('[lang=ar],[lang=ur]')))out.add(t)}
document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e=>{if(e.closest('header,footer'))return;for(const a of ['placeholder','aria-label','title']){const v=e.getAttribute(a);if(v&&/[A-Za-z]{3}/.test(v)&&!D[norm(v)])out.add('@'+norm(v))}});
return [...out]}"""
miss={}
def grab(pg,tag):
    for m in pg.evaluate(JS):miss.setdefault(m,tag)
try:
  with sync_playwright() as p:
    br=p.chromium.launch();c=br.new_context(viewport={'width':1400,'height':1000});c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(B) else r.abort());pg=c.new_page()
    def setl(): 
        pg.evaluate(f"QC.setLang('{LANG}')");pg.wait_for_timeout(900)
    def login(e,pw):
        pg.goto(B+'/login/');pg.fill('#f-email',e);pg.fill('#f-password',pw);pg.click('button[type=submit]');pg.wait_for_timeout(900)
    pg.goto(B+'/login/');setl();grab(pg,'login')
    pg.fill('#f-email','x@x.com');pg.fill('#f-password','badbadbad12');pg.click('button[type=submit]');pg.wait_for_timeout(800);grab(pg,'login-error')
    pg.goto(B+'/forgot-password/');setl();grab(pg,'forgot');pg.fill('#f-email','a@b.co');pg.click('button[type=submit]');pg.wait_for_timeout(800);grab(pg,'forgot-done')
    pg.goto(B+'/reset-password/?token=abc&setup=1');setl();grab(pg,'reset');pg.goto(B+'/reset-password/');setl();grab(pg,'reset-bad')
    pg.goto(B+'/admission/');setl();grab(pg,'adm');pg.select_option('#f-applicant_type','child');pg.select_option('#f-course_slug','hifz');pg.wait_for_timeout(500);grab(pg,'adm-child')
    pg.click('button[type=submit]');pg.wait_for_timeout(500);grab(pg,'adm-submit')
    pg.goto(B+'/free-trial/');setl();grab(pg,'trial')
    pg.wait_for_timeout(3300);pg.fill('#f-name','Zed');pg.fill('#f-email','zed@x.com');pg.click('#trial-form button[type=submit]');pg.wait_for_timeout(900);grab(pg,'trial-done')
    for role,e,pw in (('student','student@qc.test','Student-Pass-2026x'),('parent','parent@qc.test','Parent-Pass-2026x')):
        login(e,pw);pg.wait_for_selector('.kpis');setl()
        for t in ('overview','schedule','attendance','reports','fees','payments','profile','account'):
            pg.click(f'[data-tab2={t}]');pg.wait_for_timeout(300);grab(pg,role+'-'+t)
        pg.click('[data-pw] button[type=submit]') if False else None
        pg.evaluate("fetch('/api/auth/logout',{method:'POST',headers:{'x-requested-with':'qc'}})")
    pg.goto(B+'/login/')
    pg.evaluate("fetch('/api/admissions',{method:'POST',headers:{'x-requested-with':'qc','content-type':'application/json'},body:JSON.stringify({t:9000,applicant_type:'adult',student_name:'Seed Adult',student_email:'seed@x.test',course_slug:'qaida',country:'UK',consent:true})})")
    pg.evaluate("fetch('/api/tests',{method:'POST',headers:{'x-requested-with':'qc','content-type':'application/json'},body:JSON.stringify({name:'T',email:'t@x.test',level:'Qaida',areas:{qaida:{ok:1,n:4},nazra:{ok:1,n:4},tajweed:{ok:1,n:4},hifz:{ok:1,n:4},arabic:{ok:1,n:4}}})})");pg.wait_for_timeout(500)
    login('admin@qc.test','Admin-Pass-2026x');pg.wait_for_selector('.kpis');setl()
    for k in [n for n in pg.evaluate("[...document.querySelectorAll('[data-nav] [data-go]')].map(b=>b.dataset.go)")]:
        pg.click(f'[data-go="{k}"]');pg.wait_for_timeout(500);grab(pg,'admin-'+k)
        if pg.locator('[data-act=add]').count():
            pg.click('[data-act=add]');pg.wait_for_timeout(300);grab(pg,'admin-'+k+'-form')
            pg.click('form[data-form] button[type=submit]');pg.wait_for_timeout(500);grab(pg,'admin-'+k+'-err')
        if k=='admissions':pg.click('[data-act=view]');grab(pg,'admin-adm-detail')
        if k=='tests':pg.click('[data-act=review]');pg.wait_for_timeout(300);grab(pg,'admin-test-review')
        if k=='parents':pg.click('[data-act=adduser]');grab(pg,'admin-adduser')
        if k=='teachers':pg.locator('[data-act=edit]').first.click();pg.wait_for_timeout(300);grab(pg,'admin-teacher-edit')
        if k in('students','fees'):
            pg.locator('[data-act=del]').first.click();pg.wait_for_timeout(300);grab(pg,'admin-confirm');pg.click('dialog.cf [data-no]')
    ck=[]
    pg.evaluate("document.documentElement.dir");ck.append(('dir rtl',pg.evaluate("document.documentElement.dir")=='rtl'))
    ck.append(('admin no horizontal overflow',pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")<=1))
    m=br.new_context(viewport={'width':390,'height':800});m.route('**/*',lambda r:r.continue_() if r.request.url.startswith(B) else r.abort());mp=m.new_page()
    mp.goto(B+'/login/');mp.fill('#f-email','parent@qc.test');mp.fill('#f-password','Parent-Pass-2026x');mp.click('button[type=submit]');mp.wait_for_selector('.kpis');mp.evaluate(f"QC.setLang('{LANG}')");mp.wait_for_timeout(800)
    for t in ('overview','schedule','attendance','reports','fees','payments','profile'):
        mp.click('[data-menu]');mp.click(f'[data-tab2={t}]');mp.wait_for_timeout(200);ck.append(('mobile '+t+' no overflow',mp.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")<=1))
    for n,o in ck:
        if not o:print('FAIL',LANG,n);miss['__FAIL__'+n]='x'
    br.close()
finally:srv.terminate()

import re
TZ=re.compile(r'^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)/')
DATA={'Yusuf Student','Parent Person','Maryam Child','Academy Admin','Seed Adult','Zed','Other Family Child','Other Parent','USA','Canada','TXN-77','Either','Fresh Student','Norway','Ustadha Second','Ustadh Tester','Read Surah Fatiha','Nazra practice sheet','https://example.com/nazra.pdf','Weekly reading practice','Read Surah Fatiha Read it 5 times slowly'}
def noise(k):
    return bool(re.search(r'\d{1,2}:\d{2}',k) or TZ.match(k) or '@' in k and k.startswith('@')==False and '.' in k or re.search(r'[\u0600-\u06FF]',k) or k in DATA or k.startswith(':') or re.fullmatch(r'[A-Z]{3}',k) or re.fullmatch(r'[\d,.: ()A-Za-z/_-]*\d[\d,.: ()A-Za-z/_-]*',k) and not re.search(r'[a-z]{4}',k) or re.search(r'^(test-|admission-|trial-)',k) or 'is required.' in k or k.startswith('[') or ' — ' in k or re.fullmatch(r'[a-z,]+',k) or k.startswith('Your Quranic Core') or 'quraniccore.official' in k or '/assets/' in k)
bad={k:v for k,v in miss.items() if k.startswith('__FAIL__') or not noise(k)}
for k,v in bad.items():print('UNTRANSLATED',LANG,v,repr(k))
print(f'{LANG}: {len(miss)-len(bad)} ok/ignored, {len(bad)} untranslated')
sys.exit(1 if bad else 0)
