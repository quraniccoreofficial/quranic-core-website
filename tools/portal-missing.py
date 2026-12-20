# Lists on-screen English strings that have no Urdu/Arabic translation, across the portal pages (dev tool).
import subprocess,sys,json,re
from playwright.sync_api import sync_playwright
PORT=8783;B=f'http://localhost:{PORT}'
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
        for t in ('overview','schedule','attendance','reports','fees','payments','teacher','messages','homework','materials','profile','account'):
            pg.click(f'[data-tab2={t}]');pg.wait_for_timeout(300);grab(pg,role+'-'+t)
        if role=='parent':
            pg.click('[data-tab2=teacher]');pg.wait_for_timeout(400);pg.locator('[data-tmsg]').first.click();pg.wait_for_timeout(400);grab(pg,'parent-chat')
        if role=='student':
            pg.click('[data-tab2=homework]');pg.wait_for_timeout(400);pg.locator('[data-hws] button[type=submit]').first.click();pg.wait_for_timeout(300);grab(pg,'student-hw-err')
        pg.evaluate("fetch('/api/auth/logout',{method:'POST',headers:{'x-requested-with':'qc'}})")
    login('fresh@qc.test','Fresh-Pass-2026xx');pg.wait_for_timeout(500);setl();grab(pg,'must-change');pg.fill('#f-current','x');pg.fill('#f-password','short');pg.click('button[type=submit]');pg.wait_for_timeout(500);grab(pg,'must-change-err')
    pg.evaluate("fetch('/api/auth/logout',{method:'POST',headers:{'x-requested-with':'qc'}})")
    login('teacher@qc.test','Teacher-Pass-2026x');pg.wait_for_selector('.kpis');setl()
    for k in [n for n in pg.evaluate("[...document.querySelectorAll('[data-nav] [data-go]')].map(b=>b.dataset.go)")]:
        pg.click(f'[data-go="{k}"]');pg.wait_for_timeout(500);grab(pg,'teacher-'+k)
        if k=='students':pg.click('[data-act=open]');pg.wait_for_timeout(400);grab(pg,'teacher-student')
        if k=='schedule':
            pg.click('[data-act=class-new]');pg.wait_for_timeout(200);grab(pg,'teacher-class-form');pg.click('[data-cancel]')
            pg.locator('[data-act=cancel]').first.click();pg.wait_for_timeout(300);grab(pg,'teacher-confirm');pg.click('dialog.cf [data-no]')
        if k=='reports':pg.click('[data-act=rep-new]');pg.wait_for_timeout(200);grab(pg,'teacher-rep-form')
        if k=='homework':pg.click('[data-act=hw-new]');pg.wait_for_timeout(200);grab(pg,'teacher-hw-form')
        if k=='messages':pg.click('[data-act=thread]');pg.wait_for_timeout(400);grab(pg,'teacher-thread')
        if k=='tests' and pg.locator('[data-act=test-review]').count():pg.click('[data-act=test-review]');pg.wait_for_timeout(300);grab(pg,'teacher-test')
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
        if k=='treq':
            if pg.locator('[data-act=tr-approve]').count():pg.click('[data-act=tr-approve]');pg.wait_for_timeout(300);grab(pg,'admin-treq-form')
        if k=='materials':pg.click('[data-act=mat-add]');pg.wait_for_timeout(200);grab(pg,'admin-mat-form')
        if k=='messages' and pg.locator('[data-act=openthread]').count():pg.locator('[data-act=openthread]').first.click();pg.wait_for_timeout(400);grab(pg,'admin-thread')
        if k=='accounts':pg.locator('[data-act=regen]').first.click();pg.wait_for_timeout(300);grab(pg,'admin-confirm2');pg.click('dialog.cf [data-yes]');pg.wait_for_timeout(700);grab(pg,'admin-cred')
        if k=='teachers':pg.locator('[data-act=edit]').first.click();pg.wait_for_timeout(300);grab(pg,'admin-teacher-edit');pg.locator('[data-act=tlogin]').first.click();pg.wait_for_timeout(300);grab(pg,'admin-tlogin')
        if k=='students':pg.locator('[data-act=assign]').first.click();pg.wait_for_timeout(300);grab(pg,'admin-assign')
        if k in('students','fees'):
            pg.locator('[data-act=del]').first.click();pg.wait_for_timeout(300);grab(pg,'admin-confirm');pg.click('dialog.cf [data-no]')
    br.close()
finally:srv.terminate()
json.dump(miss,open('/tmp/portal-missing.json','w'),ensure_ascii=False,indent=0)
print(len(miss))
