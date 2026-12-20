// Shared helpers for the Quranic Core API (Cloudflare Pages Functions + D1). No external dependencies.
export const ACADEMY_EMAIL='quraniccore.official@gmail.com';
const enc=new TextEncoder();
export const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export const rand=(n=32)=>b64u(crypto.getRandomValues(new Uint8Array(n)));
export const sha256=async s=>b64u(await crypto.subtle.digest('SHA-256',enc.encode(s)));
export const json=(o,s=200,h={})=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...h}});
export class HttpError extends Error{constructor(s,m,extra){super(m);this.status=s;this.extra=extra}}
export const bad=(m,extra)=>new HttpError(400,m,extra),forbid=(m='Not allowed.')=>new HttpError(403,m),notFound=(m='Not found.')=>new HttpError(404,m);

// ---------- passwords (PBKDF2-SHA256, per-user random salt) ----------
const ITERS=100000; // Cloudflare Workers caps PBKDF2 at 100000 iterations
export async function hashPassword(pw,salt=rand(16),iters=ITERS){
  const key=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:iters},key,256);
  return {hash:b64u(bits),salt,iters};
}
export function safeEq(a,b){a=String(a);b=String(b);let d=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return d===0}
export function checkPasswordRules(pw,email=''){
  if(typeof pw!=='string'||pw.length<10)return 'Password must be at least 10 characters.';
  if(pw.length>128)return 'Password is too long.';
  if(!/[A-Za-z]/.test(pw)||!/[0-9]/.test(pw))return 'Password must contain letters and numbers.';
  if(email&&pw.toLowerCase().includes(String(email).split('@')[0].toLowerCase())&&String(email).split('@')[0].length>=4)return 'Password must not contain your email name.';
  return '';
}

// ---------- D1 helpers ----------
export const one=(env,sql,...a)=>env.DB.prepare(sql).bind(...a).first();
export const all=async(env,sql,...a)=>(await env.DB.prepare(sql).bind(...a).all()).results||[];
export const run=(env,sql,...a)=>env.DB.prepare(sql).bind(...a).run();
export const audit=(env,uid,action,detail)=>run(env,'INSERT INTO audit(user_id,action,detail)VALUES(?,?,?)',uid||null,action,detail?String(detail).slice(0,500):null);

// ---------- validation ----------
export const clean=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F‎‏‪-‮]/g,'').trim();
export function str(v,name,min,max){v=clean(v);if(v.length<min)throw bad(min?`${name} is required.`:`${name} is invalid.`,{field:name});if(v.length>max)throw bad(`${name} is too long.`,{field:name});return v}
export const email=(v,name='Email')=>{v=clean(v).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)||v.length>120)throw bad(`Please enter a valid ${name.toLowerCase()}.`,{field:name});return v};
export const oneOf=(v,list,name)=>{v=clean(v);if(!list.includes(v))throw bad(`${name} is invalid.`,{field:name});return v};
export const intIn=(v,name,min,max)=>{const n=Number(v);if(!Number.isInteger(n)||n<min||n>max)throw bad(`${name} is invalid.`,{field:name});return n};
export const isDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
export const isMonth=v=>/^\d{4}-(0[1-9]|1[0-2])$/.test(v);
export const isTime=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export function isTz(v){try{new Intl.DateTimeFormat('en',{timeZone:v});return typeof v==='string'&&v.length<60}catch{return false}}
export const COURSES=['qaida','nazra','hifz','arabic'];

// ---------- email (Resend). Every attempt is logged in email_log. ----------
export const siteUrl=(env,request)=>(env.SITE_URL||new URL(request.url).origin).replace(/\/$/,'');
// Each role has its own portal site. URL_ADMIN / URL_STUDENTS / URL_PARENTS / URL_TEACHERS override the default,
// which is the main site address with its leading "qc." label replaced (qc.x.workers.dev -> admin.x.workers.dev).
export const PORTAL_OF={admin:'admin',student:'students',parent:'parents',teacher:'teachers'};
export const ROLE_OF={admin:'admin',students:'student',parents:'parent',teachers:'teacher'};
export function portalUrl(env,role,request){
  const key=PORTAL_OF[role]||'students',o=env['URL_'+key.toUpperCase()];if(o)return String(o).replace(/\/$/,'');
  const base=siteUrl(env,request);return /\/\/qc\./.test(base)?base.replace('//qc.','//'+key+'.'):base;
}
const PW_CHARS='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
export function genPassword(emailAddr=''){
  for(;;){
    const a=crypto.getRandomValues(new Uint8Array(12));let p='';for(const x of a)p+=PW_CHARS[x%PW_CHARS.length];
    if(!checkPasswordRules(p,emailAddr))return p;
  }
}
export async function mail(env,to,subject,text,kind){
  to=String(to||'').trim();
  if(!to){await run(env,'INSERT INTO email_log(to_addr,subject,kind,status,error)VALUES(?,?,?,?,?)','(none)',subject,kind,'skipped','no recipient');return false}
  let status='sent',error=null;
  if(!env.RESEND_API_KEY){status='skipped';error='Email service is not configured (RESEND_API_KEY missing).'}
  else{
    try{
      const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{authorization:`Bearer ${env.RESEND_API_KEY}`,'content-type':'application/json'},body:JSON.stringify({from:env.FROM_EMAIL||'Quranic Core <onboarding@resend.dev>',to:[to],subject,text:text+'\n\n— Quranic Core\nLearn. Recite. Grow.\nWhatsApp: 0371 9079975'})});
      if(!r.ok){status='failed';error='HTTP '+r.status}
    }catch(e){status='failed';error='network error'}
  }
  await run(env,'INSERT INTO email_log(to_addr,subject,kind,status,error)VALUES(?,?,?,?,?)',to,subject.slice(0,200),kind,status,error);
  return status==='sent';
}
export const academyTo=env=>env.TO_EMAIL||ACADEMY_EMAIL;

// ---------- sessions ----------
export const COOKIE='qc_session',SESSION_DAYS=14;
export const cookies=r=>Object.fromEntries((r.headers.get('cookie')||'').split(/;\s*/).filter(Boolean).map(c=>{const i=c.indexOf('=');return [c.slice(0,i),c.slice(i+1)]}));
export const sessionCookie=(token,secure,maxAge=SESSION_DAYS*86400)=>`${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure?'; Secure':''}`;
export async function createSession(env,userId){
  const token=rand(32),exp=new Date(Date.now()+SESSION_DAYS*864e5).toISOString();
  await run(env,'INSERT INTO sessions(token_hash,user_id,expires_at)VALUES(?,?,?)',await sha256(token),userId,exp);
  await run(env,'DELETE FROM sessions WHERE expires_at<?',new Date().toISOString());
  return token;
}
export async function userFromRequest(env,request){
  const t=cookies(request)[COOKIE];if(!t||t.length<20||t.length>100)return null;
  return one(env,"SELECT u.id,u.email,u.name,COALESCE(u.kind,u.role) AS role,u.lang,u.phone,u.must_change FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1",await sha256(t),new Date().toISOString());
}
export async function throttled(env,k,kind,max,minutes){
  const since=new Date(Date.now()-minutes*60000).toISOString().replace('T',' ').slice(0,19);
  const r=await one(env,'SELECT COUNT(*) n FROM attempts WHERE k=? AND kind=? AND at>=?',k,kind,since);return r.n>=max;
}
export const noteAttempt=(env,k,kind)=>run(env,'INSERT INTO attempts(k,kind)VALUES(?,?)',k,kind);

// ---------- which students may this user see? ----------
export async function allowedStudents(env,user){
  if(user.role==='admin')return null; // null = all
  if(user.role==='teacher')return (await all(env,'SELECT s.id FROM students s JOIN teachers t ON t.id=s.assigned_teacher_id WHERE t.user_id=?',user.id)).map(r=>r.id);
  if(user.role==='student')return (await all(env,'SELECT id FROM students WHERE user_id=?',user.id)).map(r=>r.id);
  if(user.role==='parent')return (await all(env,'SELECT id FROM students WHERE parent_user_id=?',user.id)).map(r=>r.id);
  return [];
}
