# Teacher portal, student/parent teacher-choice + messaging + homework + materials, new admin menus, main-site menu.
import subprocess,json,urllib.request,sys,re
from playwright.sync_api import sync_playwright
PORT=8786;B=f'http://localhost:{PORT}'
srv=subprocess.Popen(['node','--no-warnings','tests/e2e-server.mjs',str(PORT)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT);srv.stdout.readline()
P=F=0
def ck(n,c,x=''):
    global P,F
    if c:P+=1
    else:F+=1;print('FAIL',n,x)
def mails():return json.loads(urllib.request.urlopen(B+'/__mail').read())
try:
  with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(w=1360,h=900):
        c=br.new_context(viewport={'width':w,'height':h});c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(B) else r.abort());return c
    errs=[]
    def page(c):
        pg=c.new_page();pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None);pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:d.accept('Please assign this teacher'));return pg
    def login(pg,e,pw,url):
        pg.goto(B+'/login/');pg.fill('#f-email',e);pg.fill('#f-password',pw);pg.click('button[type=submit]');pg.wait_for_url('**'+url,timeout=6000)
    # ---------- main site: no login, portals menu ----------
    c0=ctx();pg=page(c0);pg.goto(B+'/')
    nav=pg.inner_text('#nv')
    ck('main menu has Portals',pg.locator('#nv a[href^="https://students.quraniccoreofficial.workers.dev"]').count()==1 and pg.locator('#nv a[href^="https://parents.quraniccoreofficial.workers.dev"]').count()==1 and pg.locator('#nv a[href^="https://teachers.quraniccoreofficial.workers.dev"]').count()==1 and pg.locator('#nv a[href^="https://admin.quraniccoreofficial.workers.dev"]').count()==1)
    ck('main menu has no Login button',not re.search(r'\bLOGIN\b',nav) and pg.locator('#nv a[href="#login"],#nv a[href="/login/"]').count()==0)
    ck('footer links to the portals',pg.locator('#ft a[href^="https://teachers.quraniccoreofficial.workers.dev"]').count()==1 and pg.locator('#ft a[href="#login"],#ft a[href="/login/"]').count()==0)
    pg.goto(B+'/portals/');ck('portals page lists four portals',pg.locator('#main a.b[href*=quraniccoreofficial]').count()==4 or pg.locator('a.b[href*=quraniccoreofficial]').count()==4)
    # ---------- teacher portal ----------
    c1=ctx();tp=page(c1);login(tp,'teacher@qc.test','Teacher-Pass-2026x','/teacher/');tp.wait_for_selector('.kpis')
    ck('teacher sidebar layout',tp.locator('.adm-side').is_visible())
    keys=tp.eval_on_selector_all('[data-nav] [data-go]','e=>e.map(x=>x.dataset.go)')
    ck('teacher has 9 menu items',len(keys)==9,keys)
    for k in keys:
        tp.click(f'[data-nav] [data-go="{k}"]');tp.wait_for_timeout(350);txt=tp.inner_text('[data-panel]')
        ck('teacher menu opens: '+k,len(txt.strip())>15 and 'Loading' not in txt[:10] and 'wrong' not in txt,txt[:60])
    tp.click('[data-nav] [data-go=students]');tp.wait_for_timeout(300)
    ck('teacher sees only assigned student',tp.locator('[data-panel] tbody tr').count()==1 and 'Yusuf Student' in tp.inner_text('[data-panel]'))
    tp.click('[data-act=open]');tp.wait_for_timeout(500);ck('student card opens',tp.locator('[data-note]').count()==1)
    tp.fill('[data-note] textarea','Working on makharij');tp.click('[data-note] button[type=submit]');tp.wait_for_timeout(600);ck('note saved',('Working on makharij' in tp.inner_text('[data-slot]')))
    # attendance
    tp.click('[data-nav] [data-go=schedule]');tp.wait_for_timeout(400)
    ck('classes listed',tp.locator('[data-panel] tbody tr').count()>=2,tp.locator('[data-panel] tbody tr').count())
    row=tp.locator('[data-panel] tbody tr',has_text='Scheduled').first;row.locator('[data-act=absent]').click();tp.wait_for_timeout(700)
    ck('attendance marked by teacher',('Absent' in tp.inner_text('[data-panel]')))
    # new class
    tp.click('[data-act=class-new]');tp.wait_for_timeout(200);ck('class form opens',tp.locator('[data-class]').count()==1)
    tp.fill('[data-class] [name=class_date]','2027-01-15');tp.fill('[data-class] [name=start_time]','16:30');tp.click('[data-class] button[type=submit]');tp.wait_for_timeout(700)
    ck('class created',('2027' in tp.inner_text('[data-panel]')) or ('15 Jan' in tp.inner_text('[data-panel]')))
    # homework
    tp.click('[data-nav] [data-go=homework]');tp.wait_for_timeout(300);tp.click('[data-act=hw-new]');tp.wait_for_timeout(200)
    tp.fill('[data-hw] [name=title]','Practise Surah Ikhlas');tp.click('[data-hw] button[type=submit]');tp.wait_for_timeout(700)
    ck('homework given',('Practise Surah Ikhlas' in tp.inner_text('[data-panel]')))
    # report
    tp.click('[data-nav] [data-go=reports]');tp.wait_for_timeout(500);tp.click('[data-act=rep-new]');tp.wait_for_timeout(200)
    tp.fill('[data-rep] [name=progress]','Reads Fatiha well');tp.click('[data-rep] button[type=submit]');tp.wait_for_timeout(800)
    ck('report saved',('Reads Fatiha' in tp.inner_text('[data-panel]')) or tp.locator('[data-panel] tbody tr').count()>=2,tp.inner_text('[data-panel]')[:200])
    # messages
    tp.click('[data-nav] [data-go=messages]');tp.wait_for_timeout(500);tp.click('[data-act=thread]');tp.wait_for_timeout(500)
    ck('thread shows student message',('practise Surah Fatiha' in tp.inner_text('[data-thread]')))
    tp.fill('[data-send] textarea','Walaikum assalam, yes of course');tp.click('[data-send] button[type=submit]');tp.wait_for_timeout(600)
    ck('teacher reply sent',('Walaikum assalam' in tp.inner_text('[data-thread]')))
    tp.click('[data-nav] [data-go=materials]');tp.wait_for_timeout(400);ck('teacher sees materials',('Nazra practice sheet' in tp.inner_text('[data-panel]')))
    # ---------- student portal ----------
    c2=ctx();sp=page(c2);login(sp,'student@qc.test','Student-Pass-2026x','/student/');sp.wait_for_selector('.kpis')
    tabs=sp.eval_on_selector_all('[data-tab2]','e=>e.map(x=>x.dataset.tab2)')
    ck('student has new tabs',all(t in tabs for t in ['teacher','messages','homework','materials']),tabs)
    sp.click('[data-tab2=teacher]');sp.wait_for_timeout(500)
    ck('assigned teacher shown, no teacher list',('Your teacher' in sp.inner_text('[data-panel]')) and sp.locator('[data-treq]').count()==0)
    sp.click('[data-tab2=messages]');sp.wait_for_timeout(500);ck('student sees teacher reply',('Walaikum assalam' in sp.inner_text('[data-panel]')))
    sp.fill('[data-send] textarea','Jazakallah ustadh');sp.click('[data-send] button[type=submit]');sp.wait_for_timeout(600);ck('student message sent',('Jazakallah ustadh' in sp.inner_text('[data-panel]')))
    sp.click('[data-tab2=homework]');sp.wait_for_timeout(500);ck('student sees homework',('Read Surah Fatiha' in sp.inner_text('[data-panel]')))
    sp.locator('[data-hws] textarea').first.fill('Read it five times');sp.locator('[data-hws] button[type=submit]').first.click();sp.wait_for_timeout(600)
    ck('homework submitted',('Submitted' in sp.inner_text('[data-panel]')))
    sp.click('[data-tab2=materials]');sp.wait_for_timeout(500);ck('student sees material',('Nazra practice sheet' in sp.inner_text('[data-panel]')))
    # teacher checks homework
    tp.click('[data-nav] [data-go=homework]');tp.wait_for_timeout(500);ck('teacher sees submitted homework',('Submitted' in tp.inner_text('[data-panel]')))
    tp.locator('[data-act=hw-check]').first.click();tp.wait_for_timeout(300);tp.fill('[data-hwc] [name=feedback]','Mashallah');tp.fill('[data-hwc] [name=grade]','95');tp.click('[data-hwc] button[type=submit]');tp.wait_for_timeout(700)
    ck('homework checked',('Checked' in tp.inner_text('[data-panel]')))
    # ---------- parent chooses a teacher ----------
    c3=ctx();pp=page(c3);login(pp,'parent@qc.test','Parent-Pass-2026x','/parent/');pp.wait_for_selector('.kpis')
    pp.click('[data-tab2=teacher]');pp.wait_for_timeout(600)
    ck('unassigned child sees teachers to choose',pp.locator('[data-treq]').count()>=2,pp.inner_text('[data-panel]')[:150])
    pp.locator('[data-tmsg]').first.click();pp.wait_for_timeout(600)
    ck('message opens for chosen teacher',pp.locator('[data-send]').count()==1)
    pp.fill('[data-send] textarea','Assalamu alaikum, my daughter wants to learn Qaida');pp.click('[data-send] button[type=submit]');pp.wait_for_timeout(600)
    ck('parent message sent',('wants to learn Qaida' in pp.inner_text('[data-panel]')))
    pp.click('[data-tab2=teacher]');pp.wait_for_timeout(500);pp.locator('[data-treq]').first.click();pp.wait_for_timeout(800)
    ck('request is pending',('waiting for the academy' in pp.inner_text('[data-panel]')))
    # ---------- admin ----------
    c4=ctx();ap=page(c4);login(ap,'admin@qc.test','Admin-Pass-2026x','/admin/');ap.wait_for_selector('.kpis')
    for k in ['treq','messages','homework','materials','accounts']:
        ap.click(f'[data-nav] [data-go="{k}"]');ap.wait_for_timeout(450);t=ap.inner_text('[data-panel]')
        ck('admin menu opens: '+k,len(t.strip())>30 and 'wrong' not in t,t[:70])
    ap.click('[data-nav] [data-go=treq]');ap.wait_for_timeout(400)
    ck('admin sees the pending request',('Maryam Child' in ap.inner_text('[data-panel]')))
    ap.click('[data-act=tr-approve]');ap.wait_for_timeout(300);ap.click('[data-trapp] button[type=submit]');ap.wait_for_timeout(800)
    ck('admin approves and assigns',('Approved' in ap.inner_text('[data-panel]')) or ('Teacher assigned' in ap.inner_text('[data-panel]')))
    pp.reload();pp.wait_for_selector('.kpis');pp.click('[data-tab2=teacher]');pp.wait_for_timeout(600)
    ck('parent now sees only the assigned teacher',('Your teacher' in pp.inner_text('[data-panel]')) and pp.locator('[data-treq]').count()==0)
    ap.click('[data-nav] [data-go=messages]');ap.wait_for_timeout(400);ap.locator('[data-act=openthread]').first.click();ap.wait_for_timeout(500)
    ck('admin can read a conversation',('Assalamu alaikum' in ap.inner_text('[data-form-slot]')))
    ap.click('[data-nav] [data-go=materials]');ap.wait_for_timeout(300);ap.click('[data-act=mat-add]');ap.wait_for_timeout(200)
    ap.fill('[data-mat] [name=title]','Qaida chart');ap.fill('[data-mat] [name=url]','https://example.com/q');ap.click('[data-mat] button[type=submit]');ap.wait_for_timeout(700)
    ck('admin adds a material',('Qaida chart' in ap.inner_text('[data-panel]')))
    ap.click('[data-nav] [data-go=teachers]');ap.wait_for_timeout(400);ap.locator('[data-act=tlogin]').nth(2).click();ap.wait_for_timeout(300)
    ck('teacher login form opens',ap.locator('[data-tlogin]').count()==1)
    ap.fill('[data-tlogin] [name=email]','new.teacher@qc.test');ap.check('[data-tlogin] [name=gen]');ap.click('[data-tlogin] button[type=submit]');ap.wait_for_timeout(900)
    ck('generated teacher password shown once and emailed',ap.locator('code').count()>=1 and any(x['to']==['new.teacher@qc.test'] and 'Password:' in x['text'] for x in mails()))
    ap.click('[data-nav] [data-go=students]');ap.wait_for_timeout(400);ap.locator('[data-act=assign]').first.click();ap.wait_for_timeout(300)
    ck('assign teacher form opens',ap.locator('[data-assign]').count()==1)
    ap.click('[data-nav] [data-go=accounts]');ap.wait_for_timeout(500)
    ck('accounts page shows teachers and dates',('new.teacher@qc.test' in ap.inner_text('[data-panel]')) and ('account created' in ap.inner_text('[data-panel]').lower()),ap.inner_text('[data-panel]')[:100])
    ap.locator('[data-act=regen]').first.click();ap.wait_for_timeout(300)
    ap.locator('dialog [data-yes]').click();ap.wait_for_timeout(900)
    ck('new password created and shown',ap.locator('code').count()>=1)
    # ---------- admission -> generated password -> forced change ----------
    ck('no console errors',not errs,errs[:3])
    br.close()
finally:
  srv.kill()
print(f'PASSED {P} FAILED {F}');sys.exit(1 if F else 0)
