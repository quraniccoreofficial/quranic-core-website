// The same worker code serves five sites; PORTAL decides what each one exposes.
import w from '../worker.js';
let pass=0,fail=0;const ck=(n,c,x)=>{if(c)pass++;else{fail++;console.log('FAIL',n,x??'')}};
const ASSETS={fetch:async r=>new Response('asset:'+new URL(r.url).pathname,{status:200,headers:{'content-type':'text/html'}})};
const get=async(portal,host,path)=>{const r=await w.fetch(new Request('https://'+host+path,{redirect:'manual'}),{PORTAL:portal,ASSETS,SITE_URL:'https://qc.quraniccoreofficial.workers.dev'});return r};
let r;
r=await get('qc','qc.quraniccoreofficial.workers.dev','/');ck('qc serves home',r.status===200);
r=await get('qc','qc.quraniccoreofficial.workers.dev','/admission/');ck('qc serves admission form',r.status===200);
for(const p of ['/login/','/admin/','/student/','/parent/','/teacher/','/forgot-password/','/reset-password/']){r=await get('qc','qc.quraniccoreofficial.workers.dev',p);ck('qc hides '+p,r.status===302&&/\/portals\/$/.test(r.headers.get('location')),r.status)}
for(const [portal,own] of [['admin','/admin/'],['students','/student/'],['parents','/parent/'],['teachers','/teacher/']]){
  const h=portal+'.quraniccoreofficial.workers.dev';
  r=await get(portal,h,'/');ck(portal+' root goes to login',r.status===302&&/\/login\/$/.test(r.headers.get('location')));
  r=await get(portal,h,'/login/');ck(portal+' serves login',r.status===200&&r.headers.get('x-robots-tag')==='noindex, nofollow');
  r=await get(portal,h,own);ck(portal+' serves its dashboard '+own,r.status===200);
  r=await get(portal,h,'/assets/portal.js');ck(portal+' serves assets',r.status===200);
  for(const other of ['/admin/','/student/','/parent/','/teacher/'].filter(x=>x!==own)){r=await get(portal,h,other);ck(portal+' does not serve '+other,r.status===302&&r.headers.get('location').startsWith('https://qc.quraniccoreofficial.workers.dev'),r.status)}
  r=await get(portal,h,'/courses/');ck(portal+' sends public pages to the main site',r.status===302&&r.headers.get('location')==='https://qc.quraniccoreofficial.workers.dev/courses/');
}
r=await get('','localhost','/login/');ck('no PORTAL = combined dev site',r.status===200);
console.log(`PASSED ${pass} FAILED ${fail}`);process.exit(fail?1:0);
