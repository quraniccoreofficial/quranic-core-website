# Admin portal: every menu item opens in the central area, every Add form opens, login/password assignment works end to end.
import subprocess,json,urllib.request,sys
from playwright.sync_api import sync_playwright
PORT=8783;B=f'http://localhost:{PORT}'
srv=subprocess.Popen(['node','--no-warnings','tests/e2e-server.mjs',str(PORT)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT);srv.stdout.readline()
P=F=0
def ck(n,c,x=''):
    global P,F
    if c:P+=1
    else:F+=1;print('FAIL',n,x)
try:
  with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(w=1360,h=900):
        c=br.new_context(viewport={'width':w,'height':h});c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(B) else r.abort());return c
    errs=[]
    def page(c):
        pg=c.new_page();pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None);pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:d.accept('REF-1'));return pg
    def login(pg,e,pw):
        pg.goto(B+'/login/');pg.fill('#f-email',e);pg.fill('#f-password',pw);pg.click('button[type=submit]');pg.wait_for_timeout(800)
    c=ctx();pg=page(c);login(pg,'admin@qc.test','Admin-Pass-2026x');pg.wait_for_url('**/admin/',timeout=6000);pg.wait_for_selector('.kpis')
    ck('sidebar layout present',pg.locator('.adm-side').is_visible() and pg.locator('.adm-top').is_visible())
    keys=pg.eval_on_selector_all('[data-nav] [data-go]','e=>e.map(x=>x.dataset.go)')
    ck('26+ menu items',len(keys)>=27,len(keys))
    for k in keys:
        pg.click(f'[data-nav] [data-go="{k}"]');pg.wait_for_timeout(350)
        txt=pg.inner_text('[data-panel]')
        ck('menu opens content: '+k,len(txt.strip())>20 and 'Loading' not in txt[:12] and 'Something went wrong' not in txt,txt[:80])
        ck('menu highlights: '+k,pg.locator(f'[data-nav] [data-go="{k}"][aria-selected=true]').count()==1)
        if pg.locator('[data-panel] [data-act=add]').count():
            pg.click('[data-panel] [data-act=add]');pg.wait_for_timeout(200)
            ck('add form opens: '+k,pg.locator('[data-panel] form[data-form]').count()==1)
            pg.click('[data-panel] form [data-cancel]');pg.wait_for_timeout(150)
            ck('add form closes: '+k,pg.locator('[data-panel] form[data-form]').count()==0)
    # overview cards navigate
    pg.click('[data-nav] [data-go=overview]');pg.wait_for_timeout(300)
    pg.click('.kpi[data-go=students]');pg.wait_for_timeout(300);ck('KPI card opens students',pg.locator('[data-crumb]').inner_text()=='Students')
    pg.click('[data-nav] [data-go=overview]');pg.wait_for_timeout(300);pg.click('[data-quick=parents]');pg.wait_for_timeout(400)
    ck('quick action opens account form',pg.locator('form[data-newuser]').count()==1)
    # ---- assign a student login with password ----
    pg.click('[data-nav] [data-go=students]');pg.wait_for_timeout(400)
    pg.click('[data-panel] [data-act=add]');pg.fill('[name=full_name]','Bilal Test Student');pg.click('form[data-form] button[type=submit]');pg.wait_for_timeout(700)
    row=pg.locator('tr:has-text("Bilal Test Student")');ck('student created',row.count()==1)
    row.locator('[data-act=login-s]').click();pg.wait_for_timeout(300)
    ck('login form open',pg.locator('form[data-login]').count()==1)
    pg.fill('form[data-login] [name=email]','bilal.login@qc.test');pg.click('[data-genpw]');pw=pg.input_value('form[data-login] [name=password]');ck('generated password',len(pw)>=10)
    pg.click('form[data-login] button[type=submit]');pg.wait_for_timeout(900)
    ck('login saved message',pg.locator('[data-toast]').inner_text().startswith('Login saved') or 'Login saved' in pg.inner_text('[data-panel]'),pg.inner_text('[data-toast]'))
    ck('login email shown in students table',pg.locator('tr:has-text("Bilal Test Student")').inner_text().find('bilal.login@qc.test')>-1)
    c2=ctx();pg2=page(c2);login(pg2,'bilal.login@qc.test',pw);pg2.wait_for_url('**/student/',timeout=6000);ck('assigned student logs in to student dashboard',True)
    # ---- set password from Parents and accounts ----
    pg.click('[data-nav] [data-go=parents]');pg.wait_for_timeout(500)
    ur=pg.locator('tr:has-text("bilal.login@qc.test")');ck('account listed',ur.count()==1)
    ur.locator('[data-act=setpw]').click();pg.fill('form[data-setpw] [name=password]','Fresh2026Secret');pg.click('form[data-setpw] button[type=submit]');pg.wait_for_timeout(800)
    c3=ctx();pg3=page(c3);login(pg3,'bilal.login@qc.test','Fresh2026Secret');pg3.wait_for_url('**/student/',timeout=6000);ck('reset password works for student',True)
    c4=ctx();pg4=page(c4);login(pg4,'bilal.login@qc.test',pw);ck('old password rejected',pg4.locator('.msg.bad').count()>=1)
    # ---- create account with password directly, edit it ----
    pg.click('[data-nav] [data-go=parents]');pg.wait_for_timeout(400);pg.click('[data-act=adduser]');pg.fill('form[data-newuser] [name=name]','Direct Parent');pg.fill('form[data-newuser] [name=email]','parent.direct@qc.test');pg.fill('form[data-newuser] [name=password]','Maktab2026secure');pg.click('form[data-newuser] button[type=submit]');pg.wait_for_timeout(900)
    c5=ctx();pg5=page(c5);login(pg5,'parent.direct@qc.test','Maktab2026secure');pg5.wait_for_url('**/parent/',timeout=6000);ck('parent created with password logs in',True)
    pg.locator('tr:has-text("parent.direct@qc.test")').locator('[data-act=edituser]').click();pg.fill('form[data-edituser] [name=name]','Direct Parent Renamed');pg.click('form[data-edituser] button[type=submit]');pg.wait_for_timeout(800)
    ck('edit account saved',pg.locator('tr:has-text("Direct Parent Renamed")').count()==1)
    # ---- mobile + dark ----
    cm=ctx(390,800);pm=page(cm);login(pm,'admin@qc.test','Admin-Pass-2026x');pm.wait_for_selector('.kpis')
    ck('mobile: sidebar hidden',not pm.locator('.adm-side').is_visible() or pm.evaluate("document.querySelector('.adm-side').getBoundingClientRect().right<=0"))
    pm.click('[data-menu]');pm.wait_for_timeout(300);pm.click('[data-nav] [data-go=students]');pm.wait_for_timeout(400)
    ck('mobile: menu opens section',pm.locator('[data-crumb]').inner_text()=='Students')
    ck('mobile: no horizontal page overflow',not pm.evaluate("document.documentElement.scrollWidth>innerWidth+1"))
    pg.evaluate("document.documentElement.setAttribute('data-theme','dark')");pg.click('[data-nav] [data-go=overview]');pg.wait_for_timeout(400)
    pg.screenshot(path='/tmp/adm-dark.png');pm.screenshot(path='/tmp/adm-mobile.png')
    pg.evaluate("document.documentElement.setAttribute('data-theme','light')");pg.wait_for_timeout(200);pg.screenshot(path='/tmp/adm-light.png')
    ck('no console errors',not errs,errs[:3])
    br.close()
finally:
  srv.kill()
print(f'PASSED {P} FAILED {F}');sys.exit(1 if F else 0)
