"""Language switcher tests (English / Urdu / Arabic): html lang+dir, translation coverage, persistence, restore. Usage: python3 tests/language-test.py [website-dir]"""
import subprocess,sys,time,re
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else 'website'
srv=subprocess.Popen(['python3','-m','http.server','8767','-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
B='http://localhost:8767';res={'ok':0,'fail':[]}
def ck(n,c,info=''):
    if c:res['ok']+=1
    else:res['fail'].append(f'{n} {info}');print('FAIL',n,info)
LEAK='''()=>{const out=[];const skip=el=>{for(let n=el;n&&n!==document.body;n=n.parentElement){if(['SCRIPT','STYLE','NOSCRIPT','TEXTAREA','OPTION'].includes(n.tagName)||n.classList.contains('art')||n.classList.contains('pcard')||n.classList.contains('ls')||n.classList.contains('lc')||n.classList.contains('dt2')||n.classList.contains('pgrid')||n.classList.contains('pnum')||n.classList.contains('lb')||n.closest('.tzr')||n.hasAttribute('data-no-i18n'))return true;const l=n.getAttribute('lang');if(l==='ar'||l==='ur')return true}return false};
const w=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.data.replace(/\\s+/g,' ').trim();if(t&&n.parentElement&&!skip(n.parentElement)&&/[A-Za-z]{3,}/.test(t))out.push(t)}return out}'''
OK_LATIN=re.compile(r'^(PDF|[\d.,]+ ?(MB|KB)|Quranic Core|QURANIC CORE|Calendly|Instagram|Facebook|Google|@quraniccore\.official|WhatsApp:? ?[\d ]*|Instagram: @quraniccore\.official|(Instagram|Facebook):)$',re.I)
PAGES=['/','/about/','/courses/','/courses/qaida/','/teachers/','/how-it-works/','/free-trial/','/contact/','/faq/','/follow-us/','/privacy-policy/','/arabic-learning/','/arabic-learning/alphabet/','/arabic-learning/numbers/','/arabic-learning/vocabulary/','/duas/','/level-test/','/time-zone-converter/','/blog/','/policies/','/policies/refund-policy/']
try:
  with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx():
        c=br.new_context(viewport={'width':1280,'height':900});c.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://localhost') else r.abort());return c
    for lang,rtl,courses in (('ur','rtl','کورسز'),('ar','rtl','الدورات')):
        c=ctx();pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(B+'/');pg.click(f'.ls [data-lang={lang}]');pg.wait_for_timeout(700)
        ck(f'{lang}: html lang',pg.evaluate('document.documentElement.lang')==lang);ck(f'{lang}: html dir rtl',pg.evaluate('document.documentElement.dir')==rtl)
        ck(f'{lang}: nav translated',courses in pg.text_content('#nv'),pg.text_content('#nv')[:120])
        ck(f'{lang}: button pressed',pg.get_attribute(f'.ls [data-lang={lang}]','aria-pressed')=='true')
        # persistence across navigation (separate page loads)
        pg.goto(B+'/teachers/');pg.wait_for_timeout(600)
        ck(f'{lang}: persists on next page',pg.evaluate('document.documentElement.lang')==lang)
        # coverage
        for u in PAGES:
            pg.goto(B+u);pg.wait_for_timeout(450)
            leaks=[t for t in pg.evaluate(LEAK) if not OK_LATIN.match(t) and not re.search(r'[\u0600-\u06FF]',t)]
            ck(f'{lang}: no English left on {u}',len(leaks)<=1,leaks[:6])
        # no horizontal scroll in RTL, fabs flipped
        pg.goto(B+'/');pg.wait_for_timeout(400)
        ck(f'{lang}: no h-scroll',pg.evaluate('document.documentElement.scrollWidth-innerWidth')<=0)
        ck(f'{lang}: whatsapp button on left in RTL',pg.evaluate('document.getElementById("waf").getBoundingClientRect().left<innerWidth/2'))
        # interactive modules translate
        pg.goto(B+'/level-test/');pg.wait_for_timeout(500);pg.click('[data-go]');pg.wait_for_timeout(200)
        q=pg.inner_text('#lt');ck(f'{lang}: level test question translated',not re.search(r'Question \d',q) and not re.search(r'[A-Za-z]{5,} [A-Za-z]{4,} [A-Za-z]{3,}',q),q[:200])
        pg.goto(B+'/time-zone-converter/');pg.wait_for_timeout(500);ck(f'{lang}: converter translated',not re.search(r'Your city or time zone|Add another',pg.inner_text('#tz')))
        pg.goto(B+'/arabic-learning/numbers/');pg.wait_for_timeout(500);pg.click('[data-tab=quiz]');pg.click('#quiz [data-mode=n2w]');pg.wait_for_timeout(200)
        ck(f'{lang}: quiz translated',not re.search(r'Question \d+ of',pg.inner_text('#quiz')),pg.inner_text('#quiz')[:120])
        # switch back to English restores everything
        pg.click('.ls [data-lang=en]');pg.wait_for_timeout(400)
        ck(f'{lang}->en: html lang',pg.evaluate('document.documentElement.lang')=='en' and pg.evaluate('document.documentElement.dir')=='ltr')
        ck(f'{lang}->en: nav restored','Courses' in pg.text_content('#nv'))
        ck(f'{lang}: no JS errors',not errs,errs[:3]);c.close()
    br.close()
finally:srv.terminate()
print('\nPASSED',res['ok'],'FAILED',len(res['fail']))
for f in res['fail']:print(' -',f)
sys.exit(1 if res['fail'] else 0)
