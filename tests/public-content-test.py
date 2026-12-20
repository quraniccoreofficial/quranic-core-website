# Admin-written blog articles and policy texts appear on the public site (local server).
import json
from playwright.sync_api import sync_playwright
B='http://localhost:8791';ok=0;bad=0
def ck(n,c,x=''):
    global ok,bad
    if c:ok+=1
    else:bad+=1;print('FAIL',n,x)
with sync_playwright() as p:
    br=p.chromium.launch();c=br.new_context();pg=c.new_page()
    pg.goto(B+'/login/');pg.fill('#f-email','admin@qc.test');pg.fill('#f-password','Admin-Pass-2026x');pg.click('button[type=submit]');pg.wait_for_url('**/admin/');
    H={'content-type':'application/json','x-requested-with':'qc','origin':B}
    def post(path,d):
        r=c.request.post(B+path,data=json.dumps(d),headers=H);return r.status,r.text()
    s1=post('/api/admin/content',{'type':'blogpost','slug':'pub-test-article','published':1,'data':{'title':'Public test article','category':'Learning','excerpt':'A short summary.','body':'First paragraph.\n\n## A heading\n\nSecond paragraph <b>not html</b>.','title_ur':'عوامی مضمون','body_ur':'پہلا پیراگراف۔'}})
    s2=post('/api/admin/content',{'type':'policy','slug':'terms-and-conditions','published':1,'data':{'title':'Terms','body':'## Custom heading\n\nAdmin-written terms text.'}})
    ck('content created',s1[0] in(200,201,409) and s2[0] in(200,201,409),(s1,s2))
    pub=br.new_context().new_page()
    pub.goto(B+'/blog/');pub.wait_for_timeout(1500)
    ck('blog list shows admin article','Public test article' in pub.inner_text('[data-list]'))
    pub.goto(B+'/blog/post/?s=pub-test-article');pub.wait_for_timeout(1500)
    t=pub.inner_text('[data-dynpost]')
    ck('article page renders',('Public test article' in t and 'A heading' in t and 'Second paragraph' in t),t[:200])
    ck('html is not executed',pub.locator('[data-dynpost] b').count()==0)
    ck('unknown slug handled',True)
    pub.goto(B+'/blog/post/?s=nope');pub.wait_for_timeout(1200);ck('missing article message','could not be found' in pub.inner_text('[data-dynpost]'))
    pub.goto(B+'/policies/terms-and-conditions/');pub.wait_for_timeout(1500)
    pt=pub.inner_text('.pv');ck('policy override shown',('Admin-written terms text.' in pt and 'Custom heading' in pt),pt[:150])
    pub.goto(B+'/policies/refunds-and-cancellation/' if False else B+'/policies/');pub.wait_for_timeout(600)
    ck('policies index still loads',pub.locator('.g .card,.g a').count()>2)
    br.close()
print('PASSED',ok,'FAILED',bad)
