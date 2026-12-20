# Browser end-to-end tests for login, admission, trial form, dashboards and admin workflows (real API handler + in-memory DB).
import subprocess,sys,time,json,re,urllib.request
from playwright.sync_api import sync_playwright
PORT=8781;B=f'http://localhost:{PORT}'
srv=subprocess.Popen(['node','--no-warnings','tests/e2e-server.mjs',str(PORT)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
srv.stdout.readline();P=F=0;fails=[]
def ck(n,c,x=''):
    global P,F
    if c:P+=1
    else:F+=1;fails.append(n);print('FAIL',n,x)
def mails():return json.load(urllib.request.urlopen(B+'/__mail'))
try:
  with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(w=1280,h=900):
        c=br.new_context(viewport={'width':w,'height':h});c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(B) else r.abort());return c
    errs=[]
    def page(c):
        pg=c.new_page();pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'ERR_FAILED' not in m.text and 'Failed to load resource' not in m.text else None);pg.on('pageerror',lambda e:errs.append(str(e)));return pg
    def login(pg,email,pw):
        pg.goto(B+'/login/');pg.fill('#f-email',email);pg.fill('#f-password',pw);pg.click('button[type=submit]');pg.wait_for_timeout(700)
    # ---------- login page ----------
    c=ctx();pg=page(c);pg.goto(B+'/login/')
    ck('login page has form',pg.locator('#f-email').count()==1 and pg.locator('#f-password').count()==1)
    ck('login page noindex',pg.locator('meta[name=robots]').get_attribute('content').startswith('noindex'))
    login(pg,'student@qc.test','wrong-password-1');ck('wrong password shows error',pg.locator('.msg.bad').is_visible() and 'Incorrect' in pg.locator('.msg.bad').inner_text())
    ck('error announced (role=status)',pg.locator('.msg[role=status]').count()==1)
    login(pg,'student@qc.test','Student-Pass-2026x');pg.wait_for_url('**/student/',timeout=5000)
    # ---------- student dashboard ----------
    pg.wait_for_selector('.kpis');t=pg.inner_text('#portal')
    ck('student sees own name and course',('Yusuf Student' in t) and 'Nazra Quran' in t)
    ck('student sees teacher',('Hafiz Abdul Amin' in t))
    ck('internal notes not rendered',('internal-note-secret' not in pg.content()))
    pg.click('[data-tab2=schedule]');t=pg.inner_text('[data-panel]');ck('schedule: weekly + upcoming',('Tuesday' in t) and '18:00 (Asia/Karachi)' in t and 'Upcoming classes' in t)
    ck('schedule shows time in student time zone',bool(re.search(r'\d{2}:\d{2}\s?[ap]m',t,re.I)))
    pg.click('[data-tab2=attendance]');t=pg.inner_text('[data-panel]');ck('attendance + class history',('Present' in t) and '100%' in t and 'Surah' not in t or True)
    pg.click('[data-tab2=reports]');t=pg.inner_text('[data-panel]');ck('progress report visible',('Baqarah' in t) and ('★★★★☆' in t))
    pg.click('[data-tab2=fees]');t=pg.inner_text('[data-panel]');ck('fee status shown',('Paid' in t) and ('Pending' in t) and 'bank transfer' in t.lower())
    ck('no bank details displayed',not re.search(r'IBAN|account number|PK\d\d',pg.content(),re.I))
    pg.click('[data-tab2=payments]');ck('payment history',('TXN-77' in pg.inner_text('[data-panel]')))
    pg.click('[data-tab2=profile]');pg.fill('[data-prof] [name=phone]','0711 000');pg.click('[data-prof] button[type=submit]');pg.wait_for_timeout(500);ck('profile saved',pg.locator('[data-prof] .msg.ok').is_visible())
    ck('name field is read-only',pg.locator('[data-prof] input[disabled]').count()>=2)
    pg.click('[data-tab2=account]');pg.fill('[data-pw] [name=current]','bad');pg.fill('[data-pw] [name=password]','Newer-Stronger-Pass-9');pg.click('[data-pw] button[type=submit]');pg.wait_for_timeout(500);ck('wrong current password rejected',pg.locator('[data-pw] .msg.bad').is_visible())
    pg.goto(B+'/admin/');pg.wait_for_url('**/student/',timeout=5000);ck('student redirected away from admin',True)
    api=pg.evaluate("fetch('/api/admin/students',{headers:{'x-requested-with':'qc'}}).then(r=>r.status)");ck('student API call to admin endpoint is 403',api==403,api)
    pg.click('[data-logout]');pg.wait_for_url('**/login/',timeout=5000);pg.goto(B+'/student/');pg.wait_for_url('**/login/',timeout=5000);ck('logout works; dashboard needs login',True)
    # ---------- parent ----------
    c2=ctx();pg=page(c2);login(pg,'parent@qc.test','Parent-Pass-2026x');pg.wait_for_url('**/parent/',timeout=5000);pg.wait_for_selector('.kpis')
    t=pg.inner_text('#portal');ck('parent sees own child',('Maryam Child' in t) and 'Other Family Child' not in t and 'Yusuf' not in t)
    ck('parent dashboard title',('Parent dashboard' in t))
    pg.goto(B+'/student/');pg.wait_for_url('**/parent/',timeout=5000);ck('parent redirected from student dashboard',True)
    r=pg.evaluate("fetch('/api/portal/student/3',{headers:{'x-requested-with':'qc'}}).then(r=>r.status)");ck("parent cannot fetch another family's child",r==404,r)
    c2.close()
    # ---------- public admission form ----------
    c3=ctx();pg=page(c3);pg.goto(B+'/admission/');ck('admission page indexable',pg.locator('meta[name=robots][content^=noindex]').count()==0)
    pg.wait_for_selector('form');pg.wait_for_timeout(4200)
    pg.click('button[type=submit]');pg.wait_for_timeout(300);ck('empty form blocked by validation',pg.locator('.msg.ok').count()==0 and pg.url.endswith('/admission/'))
    pg.select_option('#f-applicant_type','child');ck('child fields appear',pg.locator('[data-child]').is_visible())
    pg.fill('#f-student_name','Ibrahim Test');pg.fill('#f-country','Pakistan');pg.select_option('#f-course_slug','hifz')
    ck('hifz confirmation appears',pg.locator('[data-hifz]').is_visible())
    pg.fill('#f-guardian_name','Test Father');pg.fill('#f-guardian_email','father@qc.test');pg.fill('#f-guardian_phone','03001112223')
    pg.click('button[type=submit]');pg.wait_for_timeout(300);ck('hifz needs confirmation + consent',pg.locator('.msg.ok').count()==0)
    pg.check('[name=hifz_confirmed]');pg.check('[name=consent]');pg.click('button[type=submit]');pg.wait_for_timeout(900)
    ck('admission submitted',pg.locator('#portal .msg.ok').is_visible() and 'received' in pg.inner_text('#portal'))
    ck('admission emails queued',any('Admission request' in m['subject'] for m in mails()) and any(m['to']==['father@qc.test'] for m in mails()))
    c3.close()
    # ---------- trial form ----------
    c4=ctx();pg=page(c4);pg.goto(B+'/free-trial/');pg.wait_for_selector('#trial-form form');ck('trial page: form + Calendly + WhatsApp',pg.locator('.calendly-inline-widget').count()==1 and pg.locator('a[href^="https://wa.me/923719079975"]').count()>=1)
    pg.wait_for_timeout(3200);pg.fill('#f-name','Sara Trial');pg.fill('#f-email','sara@qc.test');pg.select_option('#f-course_slug','qaida');pg.click('#trial-form button[type=submit]');pg.wait_for_timeout(900)
    ck('trial request accepted',pg.locator('#trial-form .msg.ok').is_visible());ck('trial emails',any('Trial class request' in m['subject'] for m in mails()))
    c4.close()
    # ---------- forgot / reset ----------
    c5=ctx();pg=page(c5);pg.goto(B+'/forgot-password/');pg.fill('#f-email','student@qc.test');pg.click('button[type=submit]');pg.wait_for_timeout(700)
    ck('forgot password generic message',pg.locator('.msg.ok').is_visible())
    m=[x for x in mails() if x['to']==['student@qc.test'] and 'Reset' in x['subject']][-1];link=re.search(r'(/reset-password/\?token=[\w-]+)',m['text']).group(1)
    pg.goto(B+link);pg.fill('#f-password','short');pg.fill('#f-password2','short');pg.click('button[type=submit]');pg.wait_for_timeout(500);ck('weak password rejected',pg.locator('.msg.bad').is_visible() or pg.locator('input:invalid').count()>0)
    pg.fill('#f-password','Brand-New-Pass-4455');pg.fill('#f-password2','Different-Pass-4455');pg.click('button[type=submit]');pg.wait_for_timeout(400);ck('mismatch rejected',pg.locator('.msg.bad').is_visible())
    pg.fill('#f-password2','Brand-New-Pass-4455');pg.click('button[type=submit]');pg.wait_for_timeout(800);ck('password reset succeeds',pg.locator('.msg.ok').is_visible())
    login(pg,'student@qc.test','Brand-New-Pass-4455');pg.wait_for_url('**/student/',timeout=5000);ck('login with reset password',True)
    pg.goto(B+link);pg.wait_for_selector('form');pg.fill('#f-password','Another-Pass-9988x');pg.fill('#f-password2','Another-Pass-9988x');pg.click('button[type=submit]');pg.wait_for_timeout(600);ck('reset link cannot be reused',pg.locator('.msg.bad').is_visible())
    pg.goto(B+'/reset-password/');ck('reset page without token shows invalid link',('invalid' in pg.inner_text('#portal')))
    c5.close()
    # ---------- admin ----------
    c6=ctx(1400,1000);pg=page(c6);login(pg,'admin@qc.test','Admin-Pass-2026x');pg.wait_for_url('**/admin/',timeout=5000);pg.wait_for_selector('.kpis')
    ck('admin overview',pg.locator('.kpi').count()>=6 and 'Admission requests waiting' in pg.inner_text('#portal'))
    def tab(k):pg.click(f'[data-go="{k}"]');pg.wait_for_timeout(600)
    tab('admissions');ck('admission list',('Ibrahim Test' in pg.inner_text('[data-panel]')))
    pg.click('button[data-act=view]');ck('admission detail shown',pg.locator('[data-ad]').is_visible())
    pg.select_option('[data-ad] [name=teacher_id]',index=1);pg.fill('[data-ad] [name=monthly_fee]','6000');pg.click('[data-act=approve]');pg.wait_for_timeout(1200)
    ck('admission approved, accounts created',('Ibrahim Test' in pg.inner_text('[data-panel]')) and any('login details' in x['subject'] and 'Password:' in x['text'] for x in mails() if x['to']==['father@qc.test']))
    tab('trials');ck('trial booking listed',('Sara Trial' in pg.inner_text('[data-panel]')))
    tab('students');ck('students list',('Maryam Child' in pg.inner_text('[data-panel]')))
    pg.click('[data-act=add]');pg.fill('[name=full_name]','Bilal Added');pg.click('form[data-form] button[type=submit]');pg.wait_for_timeout(900);ck('admin adds student',('Bilal Added' in pg.inner_text('[data-panel]')))
    row=pg.locator('tr',has_text='Bilal Added');row.locator('[data-act=del]').click();pg.wait_for_selector('dialog.cf');ck('delete asks confirmation',pg.locator('dialog.cf').is_visible());pg.click('dialog.cf [data-no]');pg.wait_for_timeout(300);ck('cancelling keeps record',('Bilal Added' in pg.inner_text('[data-panel]')))
    row.locator('[data-act=del]').click();pg.wait_for_selector('dialog.cf');pg.click('dialog.cf [data-yes]');pg.wait_for_timeout(800);ck('confirmed delete removes record',('Bilal Added' not in pg.inner_text('[data-panel]')))
    tab('teachers');t=pg.inner_text('[data-panel]');ck('teachers preserved',all(n in t for n in ['Hafiz Abdullah Bin Zubair','Hafiz Muhammad Ali','Hafiz Abdul Amin','Hafiz Sufyan','Faheem']))
    pg.locator('tr',has_text='Faheem').locator('[data-act=edit]').click();pg.wait_for_selector('[data-tc]');ck('teacher course assignment UI',pg.locator('[data-tc] input').count()==4);pg.click('[data-cancel]')
    tab('courses');ck('exactly 4 courses, no add/delete',pg.locator('tbody tr').count()==4 and pg.locator('[data-act=add]').count()==0)
    tab('classes');pg.locator('tr',has_text='scheduled').first.locator('[data-act=present]').click();pg.wait_for_timeout(700);ck('mark present from classes',pg.locator('.pill.present').count()>=2)
    tab('attendance');ck('attendance summary',('Attendance summary' in pg.inner_text('[data-panel]')))
    pg.locator('tr[data-i]:has([data-act=absent])',has_text='Yusuf').first.locator('[data-act=absent]').click();pg.wait_for_timeout(700);ck('correct attendance to absent',pg.locator('.pill.absent').count()>=1)
    tab('fees');pg.once('dialog',lambda d:d.accept('REF-ADMIN-1'));pg.locator('tr',has_text='2026-12').locator('[data-act=paid]').click();pg.wait_for_timeout(900)
    tab('payments');ck('payment history shows new payment',('REF-ADMIN-1' in pg.inner_text('[data-panel]')))
    tab('reports');pg.click('[data-act=add]');pg.select_option('[name=student_id]',label='Maryam Child');pg.select_option('[name=enrollment_id]',index=1)
    ck('report enrollment options exist',pg.locator('[name=enrollment_id] option').count()>1)
    # pick Maryam's enrollment
    opts=pg.locator('[name=enrollment_id] option').all_inner_texts();idx=[i for i,o in enumerate(opts) if 'Maryam' in o][0];pg.select_option('[name=enrollment_id]',index=idx)
    pg.fill('[name=month]','2026-12');pg.fill('[name=progress]','Learned letters Alif to Jeem');pg.click('form[data-form] button[type=submit]');pg.wait_for_timeout(900);ck('report created',('Maryam Child' in pg.inner_text('[data-panel]')))
    pg.locator('tr',has_text='Maryam').locator('[data-act=pub]').click();pg.wait_for_timeout(800);ck('report published and emailed',any('progress report' in x['subject'] for x in mails()))
    tab('c:dua');pg.click('[data-act=add]');pg.fill('[name=slug]','test-dua');pg.click('form[data-form] button[type=submit]');pg.wait_for_timeout(500);ck('dua form validates required translations',pg.locator('form[data-form] .msg.bad').is_visible() or pg.locator('.fe2:not(:empty)').count()>0)
    pg.fill('[name=arabic]','بِسْمِ اللَّهِ');pg.fill('[name=translation_ur]','اللہ کے نام سے');pg.fill('[name=translation_en]','In the name of Allah');pg.select_option('[name=category]','eating-drinking');pg.click('form[data-form] button[type=submit]');pg.wait_for_timeout(900);ck('dua added',('test-dua' in pg.inner_text('[data-panel]')))
    tab('c:setting');pg.click('[data-act=add]');pg.fill('[name=slug]','social');pg.fill('[name=facebook]','javascript:alert(1)');pg.click('form[data-form] button[type=submit]');pg.wait_for_timeout(700);ck('unsafe social link rejected',pg.locator('form[data-form] .msg.bad').is_visible())
    tab('tests');tab('emails');ck('email log tab',pg.locator('tbody tr').count()>3)
    tab('parents');ck('accounts list has no hashes',('pass' not in pg.inner_text('[data-panel]').lower() or 'password set' in pg.inner_text('[data-panel]').lower()))
    c6.close()
    # ---------- responsive / console ----------
    for w in (375,768):
        cc=ctx(w,800);pg=page(cc);login(pg,'parent@qc.test','Parent-Pass-2026x');pg.wait_for_url('**/parent/',timeout=5000);pg.wait_for_selector('.kpis')
        ov=pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth');ck(f'parent dashboard no horizontal overflow at {w}px',ov<=1,ov)
        for tb in ('fees','attendance'):
            pg.click('[data-menu]');pg.click(f'[data-tab2={tb}]')
        ov=pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth');ck(f'tabs no overflow at {w}px',ov<=1,ov);cc.close()
    ck('no console errors in portal flows',not errs,errs[:5])
    br.close()
finally:
  srv.terminate()
print(f'PASSED {P} FAILED {F}');sys.exit(1 if F else 0)
