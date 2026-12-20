"""Collects every English UI string on the built site (plus strings used by src/*.js) so they can be translated.
Usage: python3 tools/extract-strings.py website out.json"""
import sys,os,re,json,subprocess,time
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1];OUT=sys.argv[2]
srv=subprocess.Popen(['python3','-m','http.server','8771','-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
paths=[ '/'+os.path.relpath(os.path.dirname(os.path.join(dp,f)),ROOT).replace('\\','/')+'/' if os.path.dirname(os.path.join(dp,f))!=ROOT else '/' for dp,_,fs in os.walk(ROOT) for f in fs if f=='index.html']
paths=[p.replace('//','/') for p in paths]+['/404.html']
JS='''()=>{
 const norm=s=>s.replace(/\\s+/g,' ').trim();const out=new Set();
 let pd={};try{pd=JSON.parse(document.getElementById('qc-dict').textContent)}catch(e){}
 const skip=el=>{for(let n=el;n&&n!==document.body;n=n.parentElement){if(['SCRIPT','STYLE','NOSCRIPT','TEXTAREA'].includes(n.tagName)||n.classList.contains('ls')||n.classList.contains('art')||n.classList.contains('pcard')||n.hasAttribute('data-no-i18n'))return true;const l=n.getAttribute('lang');if(l==='ar'||l==='ur')return true}return false};
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){if(n.parentElement&&!skip(n.parentElement)){const k=norm(n.data);if(k&&!(k in pd))out.add(k)}}
 document.querySelectorAll('[alt],[aria-label],[placeholder],[title]').forEach(e=>{if(skip(e))return;for(const a of ['alt','aria-label','placeholder','title']){const v=e.getAttribute(a);if(v){const k=norm(v);if(!(k in pd))out.add(k)}}});
 return [...out]}'''
S=set()
try:
  with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':1280,'height':900});c.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://localhost') else r.abort())
    pg=c.new_page()
    for u in paths:
        pg.goto(f'http://localhost:8771{u}',wait_until='load');pg.wait_for_timeout(60)
        S.update(pg.evaluate(JS))
finally:srv.terminate()
# strings in scripts: any quoted string with letters+space (t('...'), labels, prompts)
for f in ['learn.js','leveltest.js','tz.js']:
    s=open(f'src/{f}',encoding='utf8').read()
    for m in re.finditer(r"'((?:[^'\\\n]|\\.)*)'",s):
        v=m.group(1).replace("\\'","'")
        if re.search(r'[A-Za-z]{3,}',v) and ' ' in v and not v.startswith(('/','http','<','qc-','.','#','data','aria','Which letter does')) and '</' not in v and '=' not in v: S.add(v)
for z in re.findall(r"\['[A-Za-z/_]+','([^']+)','[^']*'\]",open('src/tz.js',encoding='utf8').read()):S.add(z)
for extra in ['Which letter does this word start with?','Which Arabic word means "{e}"?']:S.add(extra)
keep=sorted(x for x in S if re.search(r'[A-Za-z]',x) and not re.fullmatch(r'[\W\d_]*',x))
json.dump(keep,open(OUT,'w',encoding='utf8'),ensure_ascii=False,indent=0)
print(len(keep),'strings')
