import {portalUrl,genPassword,ROLE_OF,PORTAL_OF,json,HttpError,bad,forbid,notFound,hashPassword,safeEq,checkPasswordRules,one,all,run,audit,clean,str,email as vEmail,oneOf,intIn,isDate,isMonth,isTime,isTz,COURSES,mail,academyTo,siteUrl,rand,sha256,createSession,sessionCookie,COOKIE,cookies,throttled,noteAttempt,allowedStudents} from './core.js';

export const ip=r=>r.headers.get('cf-connecting-ip')||r.headers.get('x-forwarded-for')||'local';
export const secure=r=>new URL(r.url).protocol==='https:';
export const today=()=>new Date().toISOString().slice(0,10);
export const body=async c=>{const t=c.request.headers.get('content-type')||'';if(!t.includes('application/json'))throw bad('Invalid request.');try{const b=await c.request.json();if(!b||typeof b!=='object'||Array.isArray(b))throw 0;return b}catch{throw bad('Invalid request.')}};
export const need=(c,...roles)=>{if(!c.user)throw new HttpError(401,'Please log in.');if(!roles.includes(c.user.role))throw forbid()};
export const ok=(o={},s=200,h)=>json({ok:true,...o},s,h);
export const guard=async(c)=>{const b=await body(c);if(clean(b.website))throw new HttpError(200,'',{silent:true});return b};

// ================= generic field validation =================
export function field(spec,v,name){
  const [t,a,b]=spec.split(':');
  if(v===undefined||v===null||v==='')return null;
  switch(t){
    case 's':return str(v,name,0,+b)||null;
    case 'p':{v=clean(v);if(!/^\/[A-Za-z0-9/_.\-]{1,200}$/.test(v)||v.includes('..'))throw bad(`${name} must be a site path such as /api/media/1.`);return v}
    case 'i':return intIn(v,name,+a,+b);
    case 'n':{const n=Number(v);if(!isFinite(n)||n<0||n>1e9)throw bad(`${name} is invalid.`);return n}
    case 'b':return v===true||v===1||v==='1'||v==='true'?1:0;
    case 'd':if(!isDate(clean(v)))throw bad(`${name} must be a date (YYYY-MM-DD).`);return clean(v);
    case 'm':if(!isMonth(clean(v)))throw bad(`${name} must be a month (YYYY-MM).`);return clean(v);
    case 't':if(!isTime(clean(v)))throw bad(`${name} must be a time (HH:MM).`);return clean(v);
    case 'e':{const l=a.split(',');v=clean(v);if(!l.includes(v))throw bad(`${name} is invalid.`);return v}
    case 'k':return intIn(v,name,1,2147483647);
    case 'tz':if(!isTz(clean(v)))throw bad(`${name} is not a valid time zone.`);return clean(v);
  }
  throw new Error('bad spec '+spec);
}
export function pick(F,req,b,partial){
  const o={};
  for(const k of Object.keys(F)){
    if(partial&&!(k in b))continue;
    const v=field(F[k],b[k],k);
    if(v===null&&req.includes(k))throw bad(`${k.replace(/_/g,' ')} is required.`,{field:k});
    o[k]=v;
  }
  return o;
}

// ================= admin entities =================
const CUR='e:PKR,USD,GBP,EUR,CAD,AUD,SAR,AED';
export const ENT={
 students:{t:'students',f:{user_id:'k',parent_user_id:'k',full_name:'s:2:120',is_child:'b',birth_year:'i:1900:2100',gender:'e:male,female',country:'s:0:60',timezone:'tz',phone:'s:0:30',notes:'s:0:2000',status:'e:active,paused,left'},req:['full_name'],
  list:`SELECT s.*,u.email AS user_email,p.email AS parent_email,(SELECT name FROM teachers WHERE id=s.assigned_teacher_id) AS teacher_name FROM students s LEFT JOIN users u ON u.id=s.user_id LEFT JOIN users p ON p.id=s.parent_user_id ORDER BY s.id DESC`},
 teachers:{t:'teachers',f:{slug:'s:2:60',name:'s:2:100',role:'s:0:60',bio:'s:0:3000',languages:'s:0:200',availability:'s:0:500',experience:'s:0:100',photo_light:'p',photo_dark:'p',active:'b',sort:'i:0:999'},req:['slug','name'],
  list:`SELECT t.*,(SELECT email FROM users WHERE id=t.user_id) AS login_email,(SELECT group_concat(c.slug) FROM teacher_courses tc JOIN courses c ON c.id=tc.course_id WHERE tc.teacher_id=t.id) AS course_slugs FROM teachers t ORDER BY t.sort,t.id`},
 courses:{t:'courses',f:{name_en:'s:2:100',name_ur:'s:0:100',name_ar:'s:0:100',desc_en:'s:0:1000',desc_ur:'s:0:1000',desc_ar:'s:0:1000',active:'b',sort:'i:0:99'},req:['name_en'],noCreate:true,noDelete:true,list:'SELECT * FROM courses ORDER BY sort'},
 enrollments:{t:'enrollments',f:{student_id:'k',course_id:'k',teacher_id:'k',class_type:'e:one-to-one,group',monthly_fee:'n',currency:CUR,status:'e:active,paused,ended',started_on:'d'},req:['student_id','course_id'],
  list:`SELECT e.*,s.full_name AS student,c.name_en AS course,t.name AS teacher FROM enrollments e JOIN students s ON s.id=e.student_id JOIN courses c ON c.id=e.course_id LEFT JOIN teachers t ON t.id=e.teacher_id ORDER BY e.id DESC`},
 schedules:{t:'schedules',f:{enrollment_id:'k',weekday:'i:0:6',start_time:'t',duration_min:'i:10:180',timezone:'tz',active:'b'},req:['enrollment_id','weekday','start_time'],
  list:`SELECT sc.*,s.full_name AS student,c.name_en AS course FROM schedules sc JOIN enrollments e ON e.id=sc.enrollment_id JOIN students s ON s.id=e.student_id JOIN courses c ON c.id=e.course_id ORDER BY sc.weekday,sc.start_time`,notify:'schedule'},
 classes:{t:'classes',f:{enrollment_id:'k',class_date:'d',start_time:'t',duration_min:'i:10:180',timezone:'tz',status:'e:scheduled,completed,cancelled',topic:'s:0:200'},req:['enrollment_id','class_date','start_time'],
  list:`SELECT cl.*,s.full_name AS student,c.name_en AS course,a.status AS attendance,a.note AS attendance_note FROM classes cl JOIN enrollments e ON e.id=cl.enrollment_id JOIN students s ON s.id=e.student_id JOIN courses c ON c.id=e.course_id LEFT JOIN attendance a ON a.class_id=cl.id ORDER BY cl.class_date DESC,cl.start_time DESC LIMIT 500`,notify:'schedule'},
 fees:{t:'fees',f:{student_id:'k',enrollment_id:'k',month:'m',amount:'n',currency:CUR,due_on:'d',note:'s:0:300'},req:['student_id','month','amount'],
  list:`SELECT f.*,s.full_name AS student FROM fees f JOIN students s ON s.id=f.student_id ORDER BY f.month DESC,f.id DESC LIMIT 500`},
 reports:{t:'reports',f:{student_id:'k',enrollment_id:'k',month:'m',progress:'s:0:3000',tajweed:'s:0:2000',strengths:'s:0:2000',improve:'s:0:2000',next_goals:'s:0:2000',rating:'i:1:5'},req:['student_id','enrollment_id','month'],
  list:`SELECT r.*,s.full_name AS student,c.name_en AS course FROM reports r JOIN students s ON s.id=r.student_id JOIN enrollments e ON e.id=r.enrollment_id JOIN courses c ON c.id=e.course_id ORDER BY r.month DESC,r.id DESC LIMIT 500`},
 payments:{t:'payments',f:{},req:[],noCreate:true,noDelete:true,list:`SELECT p.*,f.month,f.currency,s.full_name AS student FROM payments p JOIN fees f ON f.id=p.fee_id JOIN students s ON s.id=f.student_id ORDER BY p.paid_on DESC,p.id DESC LIMIT 500`},
 trials:{t:'trials',f:{status:'e:new,contacted,scheduled,completed,cancelled',admin_note:'s:0:1000'},req:[],noCreate:true,list:'SELECT * FROM trials ORDER BY id DESC LIMIT 500'},
};

const CTYPES={blogpost:'Blog article',blogcat:'Blog category',name:'Arabic name',dua:'Arabic dua',banner:'Website banner',photo:'Website photograph',policy:'Policy text',setting:'Website setting',lang:'Language content'};

async function contacts(env,studentId){
  const r=await all(env,`SELECT u.email,u.name FROM students s JOIN users u ON u.id IN(s.user_id,s.parent_user_id) WHERE s.id=?`,studentId);
  return r;
}
export async function notifyStudent(env,studentId,subject,text,kind){
  for(const u of await contacts(env,studentId))await mail(env,u.email,subject,`Assalamu Alaikum ${u.name},\n\n${text}`,kind);
}

// ================= public =================
async function submitAdmission(c){
  const b=await guard(c),k=ip(c.request);
  if(!(Number(b.t)>=4000))throw bad('Please take a moment to complete the form, then submit again.');
  if(await throttled(c.env,k,'admission',6,60))throw new HttpError(429,'Too many requests. Please try again later.');
  const type=oneOf(b.applicant_type,['adult','child'],'Applicant type');
  const o={applicant_type:type,student_name:str(b.student_name,'Student name',2,120),course_slug:oneOf(b.course_slug,COURSES,'Course'),
   class_type:oneOf(b.class_type||'either',['one-to-one','group','either'],'Class type'),country:str(b.country,'Country',2,60),
   timezone:b.timezone?(isTz(clean(b.timezone))?clean(b.timezone):(()=>{throw bad('Time zone is invalid.')})()):null,
   gender:b.gender?oneOf(b.gender,['male','female'],'Gender'):null,birth_year:b.birth_year?intIn(b.birth_year,'Birth year',1900,new Date().getFullYear()):null,
   student_phone:str(b.student_phone||'','Phone',0,30)||null,preferred_times:str(b.preferred_times||'','Preferred times',0,300)||null,message:str(b.message||'','Message',0,1500)||null,
   student_email:b.student_email?vEmail(b.student_email,'Student email'):null,level:null,
   guardian_name:null,guardian_email:null,guardian_phone:null,guardian_relation:null,consent:0};
  if(b.consent!==true)throw bad(type==='child'?'Parent or guardian consent is required.':'Please accept the Terms and Privacy Policy.',{field:'consent'});
  o.consent=1;
  if(type==='adult'){if(!o.student_email)throw bad('Email is required for adult students.',{field:'student_email'})}
  else{
    o.guardian_name=str(b.guardian_name,'Parent or guardian name',2,120);o.guardian_email=vEmail(b.guardian_email,'Parent or guardian email');
    o.guardian_phone=str(b.guardian_phone,'Parent or guardian phone',5,30);o.guardian_relation=oneOf(b.guardian_relation,['mother','father','guardian'],'Relationship');
  }
  if(o.course_slug==='hifz'){if(b.hifz_confirmed!==true)throw bad('Hifz Revision is only for students who have already memorized the complete Quran. Please confirm this.',{field:'hifz_confirmed'});o.level='Applicant confirms the complete Quran is already memorized'}
  else o.level=str(b.level||'','Current level',0,200)||null;
  const cols=Object.keys(o);
  const r=await run(c.env,`INSERT INTO admissions(${cols.join(',')})VALUES(${cols.map(()=>'?').join(',')})`,...cols.map(x=>o[x]));
  await noteAttempt(c.env,k,'admission');
  const id=r.meta.last_row_id,cn=COURSE_NAMES[o.course_slug];
  await mail(c.env,academyTo(c.env),`[Admission request #${id}] ${o.student_name} — ${cn}`,`New admission request.\n\nApplicant: ${o.student_name} (${type})\nCourse: ${cn}\nClass type: ${o.class_type}\nCountry: ${o.country}\nStudent email: ${o.student_email||'-'}\nGuardian: ${o.guardian_name||'-'} ${o.guardian_email||''} ${o.guardian_phone||''}\n\nReview it in the admin dashboard: ${siteUrl(c.env,c.request)}/admin/`,'admission-admin');
  await mail(c.env,o.student_email||o.guardian_email,'Your Quranic Core admission request was received',`Assalamu Alaikum,\n\nWe received the admission request for ${o.student_name} (${cn}). Our team will review it and email you the decision. Admission is not automatic.`,'admission-received');
  return ok({id},201);
}
const COURSE_NAMES={qaida:'Qaida',nazra:'Nazra Quran',hifz:'Hifz Revision',arabic:'Basic Arabic Language'};

async function submitTrial(c){
  const b=await guard(c),k=ip(c.request);
  if(!(Number(b.t)>=3000))throw bad('Please take a moment to complete the form, then submit again.');
  if(await throttled(c.env,k,'trial',6,60))throw new HttpError(429,'Too many requests. Please try again later.');
  const o={name:str(b.name,'Name',2,120),email:vEmail(b.email),phone:str(b.phone||'','Phone',0,30)||null,applicant_type:oneOf(b.applicant_type||'adult',['adult','child'],'Student type'),course_slug:oneOf(b.course_slug,COURSES,'Course'),
   pref_date:null,pref_time:null,timezone:null,message:str(b.message||'','Message',0,1000)||null};
  if(b.pref_date){if(!isDate(clean(b.pref_date)))throw bad('Preferred date is invalid.');if(clean(b.pref_date)<today())throw bad('Preferred date must not be in the past.');o.pref_date=clean(b.pref_date)}
  if(b.pref_time){if(!isTime(clean(b.pref_time)))throw bad('Preferred time is invalid.');o.pref_time=clean(b.pref_time)}
  if(b.timezone){if(!isTz(clean(b.timezone)))throw bad('Time zone is invalid.');o.timezone=clean(b.timezone)}
  const cols=Object.keys(o),r=await run(c.env,`INSERT INTO trials(${cols.join(',')})VALUES(${cols.map(()=>'?').join(',')})`,...cols.map(x=>o[x]));
  await noteAttempt(c.env,k,'trial');
  const id=r.meta.last_row_id,cn=COURSE_NAMES[o.course_slug];
  await mail(c.env,academyTo(c.env),`[Trial class request #${id}] ${o.name} — ${cn}`,`New free trial class request.\n\nName: ${o.name}\nEmail: ${o.email}\nPhone: ${o.phone||'-'}\nCourse: ${cn}\nPreferred: ${o.pref_date||'-'} ${o.pref_time||''} (${o.timezone||'time zone not given'})\nMessage: ${o.message||'-'}`,'trial-admin');
  await mail(c.env,o.email,'Your free trial class request — Quranic Core',`Assalamu Alaikum ${o.name},\n\nThank you. We received your request for a free trial class in ${cn}${o.pref_date?` on ${o.pref_date}${o.pref_time?' at '+o.pref_time:''}`:''}.\nOur team will contact you to confirm the date and time. This request is not yet a confirmed class.`,'trial-confirmation');
  return ok({id},201);
}

async function submitTest(c){
  const b=await guard(c),k=ip(c.request);
  if(await throttled(c.env,k,'test',20,60))throw new HttpError(429,'Too many requests. Please try again later.');
  const A=['qaida','nazra','tajweed','hifz','arabic'],areas={};let total=0,out=0;
  if(!b.areas||typeof b.areas!=='object')throw bad('Invalid result.');
  for(const a of A){const x=b.areas[a];if(!x)throw bad('Invalid result.');const n=intIn(x.n,'n',1,40),okc=intIn(x.ok,'ok',0,n);areas[a]={ok:okc,n};total+=okc;out+=n}
  const name=str(b.name||'','Name',0,100)||null,mailTo=b.email?vEmail(b.email):null,level=str(b.level,'Level',2,80);
  const r=await run(c.env,'INSERT INTO test_results(name,email,phone,total,out_of,level,areas)VALUES(?,?,?,?,?,?,?)',name,mailTo,str(b.phone||'','Phone',0,30)||null,total,out,level,JSON.stringify(areas));
  await noteAttempt(c.env,k,'test');
  await mail(c.env,academyTo(c.env),`[Level test #${r.meta.last_row_id}] ${name||'Anonymous'} — ${total}/${out}`,`A level test was submitted and awaits teacher review.\n\nName: ${name||'-'}\nEmail: ${mailTo||'-'}\nScore: ${total}/${out}\nInitial recommendation: ${level}`,'test-admin');
  if(mailTo)await mail(c.env,mailTo,'Your Quranic Core level test',`Assalamu Alaikum ${name||''},\n\nYour score: ${total} / ${out}\nInitial recommended level: ${level}\n\nThis result is an initial recommendation. A qualified teacher will review your assessment and confirm the appropriate learning level.`,'test-student');
  return ok({id:r.meta.last_row_id},201);
}

async function publicContent(c){
  const type=c.url.searchParams.get('type');if(!CTYPES[type]||type==='lang'&&false)throw bad('Unknown type.');
  const rows=await all(c.env,'SELECT slug,data,sort,updated_at FROM content WHERE type=? AND published=1 ORDER BY sort,id',type);
  return ok({items:rows.map(r=>({slug:r.slug,sort:r.sort,updated_at:r.updated_at,...safeJson(r.data)}))},200,{'cache-control':'public, max-age=60'});
}
export const safeJson=s=>{try{const o=JSON.parse(s);return o&&typeof o==='object'?o:{}}catch{return{}}};
async function publicHidden(c){
  // slugs of built-in items the admin has unpublished (blog articles / names / duas shipped with the site)
  const rows=await all(c.env,"SELECT type,slug FROM content WHERE published=0 AND json_extract(data,'$.hide_builtin')=1");
  return ok({hidden:rows},200,{'cache-control':'public, max-age=60'});
}
async function publicTeachers(c){
  const ts=await all(c.env,'SELECT id,slug,name,role,bio,languages,availability,experience,photo_light,photo_dark FROM teachers WHERE active=1 ORDER BY sort,id');
  for(const t of ts)t.courses=(await all(c.env,'SELECT c.slug,c.name_en FROM teacher_courses tc JOIN courses c ON c.id=tc.course_id WHERE tc.teacher_id=? AND c.active=1 ORDER BY c.sort',t.id));
  return ok({teachers:ts},200,{'cache-control':'public, max-age=60'});
}
async function mediaGet(c,id){
  const m=await one(c.env,'SELECT mime,data FROM media WHERE id=?',+id);if(!m)throw notFound();
  return new Response(m.data,{headers:{'content-type':m.mime,'cache-control':'public, max-age=86400','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'"}});
}

// ================= auth =================
const userOut=u=>({id:u.id,email:u.email,name:u.name,role:u.kind||u.role,lang:u.lang,phone:u.phone,must_change:!!u.must_change});
async function login(c){
  const b=await body(c),em=clean(b.email).toLowerCase(),pw=String(b.password??''),k=ip(c.request);
  if(!em||!pw||pw.length>200)throw bad('Please enter your email and password.');
  if(await throttled(c.env,em,'login',5,15)||await throttled(c.env,k,'login-ip',30,15))throw new HttpError(429,'Too many failed attempts. Please wait 15 minutes and try again.');
  const u=await one(c.env,'SELECT * FROM users WHERE email=?',em);
  let good=false;
  if(c.env.PORTAL==='qc')throw new HttpError(404,'Not found.'); // the public site has no login
  if(u&&u.pass_hash&&u.active){const h=await hashPassword(pw,u.pass_salt,u.iters);good=safeEq(h.hash,u.pass_hash)}
  else await hashPassword(pw,'x'.repeat(22)); // keep timing similar for unknown users
  if(!good){await noteAttempt(c.env,em,'login');await noteAttempt(c.env,k,'login-ip');throw new HttpError(401,'Incorrect email or password.')}
  const role=u.kind||u.role;
  if(c.env.PORTAL&&ROLE_OF[c.env.PORTAL]&&ROLE_OF[c.env.PORTAL]!==role){
    const where=portalUrl(c.env,role,c.request);
    throw new HttpError(403,`This is the ${c.env.PORTAL} portal. Your account belongs to the ${PORTAL_OF[role]} portal: ${where}`,{portal_url:where});
  }
  await run(c.env,"DELETE FROM attempts WHERE k=? AND kind='login'",em);
  await run(c.env,"UPDATE users SET last_login_at=datetime('now') WHERE id=?",u.id);
  const t=await createSession(c.env,u.id);
  return ok({user:userOut(u)},200,{'set-cookie':sessionCookie(t,secure(c.request))});
}
async function logout(c){
  const t=cookies(c.request)[COOKIE];if(t)await run(c.env,'DELETE FROM sessions WHERE token_hash=?',await sha256(t));
  return ok({},200,{'set-cookie':sessionCookie('',secure(c.request),0)});
}
async function me(c){
  if(!c.user)return json({ok:true,user:null});
  const students=c.user.role==='admin'||c.user.role==='teacher'?[]:await all(c.env,c.user.role==='student'?'SELECT id,full_name FROM students WHERE user_id=?':'SELECT id,full_name FROM students WHERE parent_user_id=? ORDER BY full_name',c.user.id);
  return ok({user:userOut(c.user),students,portal:c.env.PORTAL||null});
}
async function updateMe(c){
  need(c,'admin','student','parent','teacher');const b=await body(c),sets=[],a=[];
  if('lang' in b){sets.push('lang=?');a.push(oneOf(b.lang,['en','ur','ar'],'Language'))}
  if('phone' in b){sets.push('phone=?');a.push(str(b.phone||'','Phone',0,30)||null)}
  if('name' in b){sets.push('name=?');a.push(str(b.name,'Name',2,100))}
  if(sets.length)await run(c.env,`UPDATE users SET ${sets.join(',')} WHERE id=?`,...a,c.user.id);
  return ok();
}
async function changePassword(c){
  need(c,'admin','student','parent','teacher');const b=await body(c);
  const u=await one(c.env,'SELECT * FROM users WHERE id=?',c.user.id),h=await hashPassword(String(b.current||''),u.pass_salt,u.iters);
  if(!u.pass_hash||!safeEq(h.hash,u.pass_hash))throw new HttpError(403,'Current password is incorrect.');
  const e=checkPasswordRules(b.password,u.email);if(e)throw bad(e);
  await setPassword(c.env,u.id,b.password);await run(c.env,"UPDATE users SET must_change=0,pw_changed_at=datetime('now') WHERE id=?",u.id);
  const t=cookies(c.request)[COOKIE];await run(c.env,'DELETE FROM sessions WHERE user_id=? AND token_hash<>?',u.id,await sha256(t||''));
  await audit(c.env,u.id,'password-changed');return ok();
}
export async function setPassword(env,userId,pw){const h=await hashPassword(pw);await run(env,'UPDATE users SET pass_hash=?,pass_salt=?,iters=? WHERE id=?',h.hash,h.salt,h.iters,userId)}
export async function makeToken(env,userId,purpose,hours){const t=rand(32);await run(env,'INSERT INTO tokens(token_hash,user_id,purpose,expires_at)VALUES(?,?,?,?)',await sha256(t),userId,purpose,new Date(Date.now()+hours*36e5).toISOString());return t}
async function forgot(c){
  const b=await body(c),em=clean(b.email).toLowerCase(),k=ip(c.request);
  const generic=ok({message:'If an account exists for this email, a password reset link has been sent.'});
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)||em.length>120)return generic;
  if(await throttled(c.env,k,'forgot',8,60)||await throttled(c.env,em,'forgot',3,60))return generic;
  await noteAttempt(c.env,k,'forgot');await noteAttempt(c.env,em,'forgot');
  const u=await one(c.env,'SELECT * FROM users WHERE email=? AND active=1',em);
  if(u){const t=await makeToken(c.env,u.id,'reset',1);await mail(c.env,u.email,'Reset your Quranic Core password',`Assalamu Alaikum ${u.name},\n\nUse this link to choose a new password (valid for 1 hour, single use):\n${portalUrl(c.env,u.kind||u.role,c.request)}/reset-password/?token=${t}\n\nIf you did not request this, you can ignore this email.`,'password-reset')}
  return generic;
}
async function reset(c){
  const b=await body(c),t=String(b.token||'');if(t.length<20||t.length>100)throw bad('This link is invalid or has expired.');
  const row=await one(c.env,'SELECT * FROM tokens WHERE token_hash=? AND used=0 AND expires_at>?',await sha256(t),new Date().toISOString());
  if(!row)throw bad('This link is invalid or has expired.');
  const u=await one(c.env,'SELECT * FROM users WHERE id=? AND active=1',row.user_id);if(!u)throw bad('This link is invalid or has expired.');
  const e=checkPasswordRules(b.password,u.email);if(e)throw bad(e);
  await setPassword(c.env,u.id,b.password);await run(c.env,"UPDATE users SET must_change=0,pw_changed_at=datetime('now') WHERE id=?",u.id);
  await run(c.env,'UPDATE tokens SET used=1 WHERE user_id=?',u.id);await run(c.env,'DELETE FROM sessions WHERE user_id=?',u.id);
  await audit(c.env,u.id,'password-reset');
  return ok({message:'Your password has been set. You can now log in.'});
}
async function setup(c){
  if(!c.env.SETUP_TOKEN)throw new HttpError(503,'Setup is disabled.');
  const b=await body(c);if(!safeEq(c.request.headers.get('x-setup-token')||'',c.env.SETUP_TOKEN))throw forbid();
  if(await one(c.env,"SELECT id FROM users WHERE role='admin'"))throw new HttpError(409,'An admin already exists.');
  const em=vEmail(b.email),e=checkPasswordRules(b.password,em);if(e)throw bad(e);
  const r=await run(c.env,"INSERT INTO users(email,name,role)VALUES(?,?,'admin')",em,str(b.name,'Name',2,100));
  await setPassword(c.env,r.meta.last_row_id,b.password);return ok({},201);
}

// ================= student / parent portal =================
export async function studentBundle(env,id,admin){
  const s=await one(env,`SELECT id,full_name,is_child,birth_year,country,timezone,phone,status,created_at${admin?',notes':''} FROM students WHERE id=?`,id);if(!s)return null;
  const enr=await all(env,`SELECT e.id,e.class_type,e.monthly_fee,e.currency,e.status,e.started_on,c.slug AS course_slug,c.name_en,c.name_ur,c.name_ar,t.name AS teacher_name,t.role AS teacher_role,t.languages AS teacher_languages,t.bio AS teacher_bio,t.photo_light,t.photo_dark FROM enrollments e JOIN courses c ON c.id=e.course_id LEFT JOIN teachers t ON t.id=e.teacher_id WHERE e.student_id=? ORDER BY e.id`,id);
  const ids=enr.map(e=>e.id);const ph=ids.map(()=>'?').join(',')||'NULL';
  const schedules=ids.length?await all(env,`SELECT enrollment_id,weekday,start_time,duration_min,timezone FROM schedules WHERE active=1 AND enrollment_id IN(${ph}) ORDER BY weekday,start_time`,...ids):[];
  const classes=ids.length?await all(env,`SELECT cl.id,cl.enrollment_id,cl.class_date,cl.start_time,cl.duration_min,cl.timezone,cl.status,cl.topic,a.status AS attendance FROM classes cl LEFT JOIN attendance a ON a.class_id=cl.id WHERE cl.enrollment_id IN(${ph}) ORDER BY cl.class_date DESC,cl.start_time DESC LIMIT 200`,...ids):[];
  const att={present:0,absent:0};for(const c of classes){if(c.attendance)att[c.attendance]++}
  const reports=await all(env,`SELECT r.id,r.enrollment_id,r.month,r.progress,r.tajweed,r.strengths,r.improve,r.next_goals,r.rating,r.updated_at,c.name_en,c.name_ur,c.name_ar FROM reports r JOIN enrollments e ON e.id=r.enrollment_id JOIN courses c ON c.id=e.course_id WHERE r.student_id=? AND r.published=1 ORDER BY r.month DESC`,id);
  const fees=await all(env,'SELECT id,month,amount,currency,status,due_on,paid_on,note FROM fees WHERE student_id=? ORDER BY month DESC,id DESC',id);
  const payments=await all(env,'SELECT p.id,p.fee_id,f.month,p.amount,f.currency,p.paid_on,p.method,p.reference FROM payments p JOIN fees f ON f.id=p.fee_id WHERE f.student_id=? ORDER BY p.paid_on DESC,p.id DESC',id);
  return {student:s,enrollments:enr,schedules,classes,attendance:{...att,total:att.present+att.absent},reports,fees,payments};
}
async function portalStudent(c,id){
  need(c,'admin','student','parent','teacher');id=+id;
  const al=await allowedStudents(c.env,c.user);
  if(al&&!al.includes(id))throw notFound(); // same answer whether it exists or not: no information leak
  const b=await studentBundle(c.env,id,c.user.role==='admin');if(!b)throw notFound();return ok(b);
}
async function updateStudentProfile(c,id){
  need(c,'student','parent');id=+id;const al=await allowedStudents(c.env,c.user);if(!al.includes(id))throw notFound();
  const b=await body(c),F={phone:'s:0:30',timezone:'tz',country:'s:0:60'},o=pick(F,[],b,true),ks=Object.keys(o);
  if(ks.length)await run(c.env,`UPDATE students SET ${ks.map(k=>k+'=?').join(',')} WHERE id=?`,...ks.map(k=>o[k]),id);
  return ok();
}

// ================= admin =================
async function adminList(c,name){const e=ENT[name];if(!e)throw notFound();return ok({items:await all(c.env,e.list)})}
async function validRefs(env,name,o){
  if(name==='reports'||name==='fees'&&o.enrollment_id){const e=await one(env,'SELECT student_id FROM enrollments WHERE id=?',o.enrollment_id);if(!e)throw bad('Enrollment not found.');if(o.student_id&&e.student_id!==o.student_id)throw bad('That enrollment does not belong to the selected student.')}
  for(const [k,t] of [['student_id','students'],['teacher_id','teachers'],['course_id','courses'],['enrollment_id','enrollments'],['user_id','users'],['parent_user_id','users']])
    if(o[k]&&!await one(env,`SELECT id FROM ${t} WHERE id=?`,o[k]))throw bad(`${k.replace(/_/g,' ')} does not exist.`);
}
async function adminCreate(c,name){
  const e=ENT[name];if(!e||e.noCreate)throw notFound();const o=pick(e.f,e.req,await body(c),false);for(const k in o)if(o[k]===null)delete o[k];await validRefs(c.env,name,o);
  const cols=Object.keys(o);let r;
  try{r=await run(c.env,`INSERT INTO ${e.t}(${cols.join(',')})VALUES(${cols.map(()=>'?').join(',')})`,...cols.map(k=>o[k]))}catch(x){throw dupe(x)}
  await audit(c.env,c.user.id,'create '+name,r.meta.last_row_id);await afterWrite(c,name,r.meta.last_row_id,'created');
  return ok({id:r.meta.last_row_id},201);
}
export const dupe=x=>/UNIQUE|constraint/i.test(String(x&&x.message))?new HttpError(409,'That record already exists or conflicts with an existing one.'):x;
async function adminUpdate(c,name,id){
  const e=ENT[name];if(!e)throw notFound();id=+id;if(!await one(c.env,`SELECT id FROM ${e.t} WHERE id=?`,id))throw notFound();
  const o=pick(e.f,e.req,await body(c),true);await validRefs(c.env,name,o);const ks=Object.keys(o);
  if(!ks.length)return ok();
  try{await run(c.env,`UPDATE ${e.t} SET ${ks.map(k=>k+'=?').join(',')}${name==='reports'?",updated_at=datetime('now')":''} WHERE id=?`,...ks.map(k=>o[k]),id)}catch(x){throw dupe(x)}
  await audit(c.env,c.user.id,'update '+name,id);await afterWrite(c,name,id,'updated');return ok();
}
async function adminDelete(c,name,id){
  const e=ENT[name];if(!e||e.noDelete)throw notFound();id=+id;
  if(name==='students'){const s=await one(c.env,'SELECT user_id FROM students WHERE id=?',id);if(!s)throw notFound()}
  await run(c.env,`DELETE FROM ${e.t} WHERE id=?`,id);await audit(c.env,c.user.id,'delete '+name,id);return ok();
}
async function afterWrite(c,name,id,what){
  if(name==='enrollments'){ // keep the student's assigned teacher and the enrollment teacher in step
    const e=await one(c.env,'SELECT e.student_id,e.teacher_id,s.assigned_teacher_id FROM enrollments e JOIN students s ON s.id=e.student_id WHERE e.id=?',id);
    if(e&&e.teacher_id&&e.teacher_id!==e.assigned_teacher_id)await run(c.env,"UPDATE students SET assigned_teacher_id=?,assigned_at=datetime('now') WHERE id=?",e.teacher_id,e.student_id);
    else if(e&&!e.teacher_id&&e.assigned_teacher_id)await run(c.env,'UPDATE enrollments SET teacher_id=? WHERE id=?',e.assigned_teacher_id,id);
  }
  if(name==='classes'||name==='schedules'){
    const row=name==='classes'?await one(c.env,'SELECT cl.class_date,cl.start_time,cl.timezone,cl.status,e.student_id FROM classes cl JOIN enrollments e ON e.id=cl.enrollment_id WHERE cl.id=?',id):await one(c.env,'SELECT sc.weekday,sc.start_time,sc.timezone,e.student_id FROM schedules sc JOIN enrollments e ON e.id=sc.enrollment_id WHERE sc.id=?',id);
    if(row&&what!=='created'||row&&name==='classes')await notifyStudent(c.env,row.student_id,'Schedule change — Quranic Core',name==='classes'?`A class was ${what}: ${row.class_date} at ${row.start_time} (${row.timezone}). Status: ${row.status}.\nLog in to see your schedule.`:`Your weekly class time was ${what}: ${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][row.weekday]} at ${row.start_time} (${row.timezone}).`,'schedule-change');
  }
}
async function teacherCourses(c,id){
  const b=await body(c);if(!Array.isArray(b.course_ids)||b.course_ids.length>10)throw bad('Invalid courses.');
  const t=await one(c.env,'SELECT id FROM teachers WHERE id=?',+id);if(!t)throw notFound();
  const ids=[...new Set(b.course_ids.map(x=>intIn(x,'course',1,1e9)))];
  for(const x of ids)if(!await one(c.env,'SELECT id FROM courses WHERE id=?',x))throw bad('Unknown course.');
  await run(c.env,'DELETE FROM teacher_courses WHERE teacher_id=?',t.id);for(const x of ids)await run(c.env,'INSERT INTO teacher_courses VALUES(?,?)',t.id,x);
  await audit(c.env,c.user.id,'teacher-courses',t.id);return ok();
}
async function listUsers(c){
  const role=c.url.searchParams.get('role');
  const r=role?oneOf(role,['admin','student','parent','teacher'],'Role'):null;
  const rows=await all(c.env,`SELECT id,email,name,COALESCE(kind,role) AS role,phone,active,created_at,(pass_hash IS NOT NULL) AS has_password,must_change,pw_generated_at,pw_emailed_at,pw_changed_at,last_login_at FROM users ${r?(r==='teacher'?"WHERE kind='teacher'":r==='parent'?'WHERE role=\'parent\' AND kind IS NULL':'WHERE role=\''+r+'\' AND kind IS NULL'):''} ORDER BY id DESC`);
  return ok({items:rows});
}
async function createUser(c){
  const b=await body(c),role=oneOf(b.role,['parent','student','admin'],'Role'),em=vEmail(b.email),name=str(b.name,'Name',2,100);
  const pw=b.password==null||b.password===''?null:String(b.password);if(pw){const e=checkPasswordRules(pw,em);if(e)throw bad(e,{field:'Password'})}
  try{var r=await run(c.env,'INSERT INTO users(email,name,role,phone)VALUES(?,?,?,?)',em,name,role,str(b.phone||'','Phone',0,30)||null)}catch(x){throw dupe(x)}
  const uid=r.meta.last_row_id;
  if(pw)await setPassword(c.env,uid,pw);
  await audit(c.env,c.user.id,'create user',uid);
  if(!pw&&b.send_invite!==false)await invite(c.env,c.request,uid);
  return ok({id:uid,password_set:!!pw},201);
}
// Admin assigns (or replaces) a password for any account. Existing sessions are ended so the new password takes effect everywhere.
async function userPassword(c,id){
  id=+id;const b=await body(c),u=await one(c.env,'SELECT id,email FROM users WHERE id=?',id);if(!u)throw notFound();
  const e=checkPasswordRules(String(b.password||''),u.email);if(e)throw bad(e,{field:'Password'});
  await setPassword(c.env,id,String(b.password));
  if(id!==c.user.id)await run(c.env,'DELETE FROM sessions WHERE user_id=?',id);
  await audit(c.env,c.user.id,'admin set password',id);return ok();
}
// Create a login for a student (or the parent of a student) from the student record, with an email and a password chosen by the admin.
async function studentLogin(c,sid){
  sid=+sid;const b=await body(c),s=await one(c.env,'SELECT * FROM students WHERE id=?',sid);if(!s)throw notFound();
  const kind=oneOf(b.kind||'student',['student','parent'],'Account type'),em=vEmail(b.email),name=str(b.name||s.full_name,'Name',2,100);
  const pw=String(b.password||'');const e=checkPasswordRules(pw,em);if(e)throw bad(e,{field:'Password'});
  const cur=kind==='student'?s.user_id:s.parent_user_id;
  let uid;const ex=await one(c.env,'SELECT id,role FROM users WHERE email=?',em);
  if(cur){ // replace the sign-in email of the account that is already linked
    const u=await one(c.env,'SELECT id FROM users WHERE id=?',cur);
    if(ex&&ex.id!==cur)throw new HttpError(409,'That email address is already used by another account.');
    await run(c.env,'UPDATE users SET email=?,name=? WHERE id=?',em,name,cur);uid=cur;
  }else if(ex){
    if(ex.role!==kind)throw new HttpError(409,'That email address is already used by an account with a different role.');
    uid=ex.id;
  }else{
    try{uid=(await run(c.env,'INSERT INTO users(email,name,role,phone)VALUES(?,?,?,?)',em,name,kind,s.phone||null)).meta.last_row_id}catch(x){throw dupe(x)}
  }
  await setPassword(c.env,uid,pw);await run(c.env,'UPDATE users SET active=1 WHERE id=?',uid);
  try{await run(c.env,kind==='student'?'UPDATE students SET user_id=? WHERE id=?':'UPDATE students SET parent_user_id=? WHERE id=?',uid,sid)}catch(x){throw new HttpError(409,'That account is already linked to another student.')}
  await run(c.env,'DELETE FROM sessions WHERE user_id=?',uid);
  if(b.send_email===true)await mail(c.env,em,'Your Quranic Core login',`Assalamu Alaikum ${name},\n\nYour Quranic Core login is ready.\nLogin page: ${portalUrl(c.env,kind,c.request)}/login/\nEmail: ${em}\n\nYour password has been given to you by the academy. Please change it after your first login (My account).`,'account-setup');
  await audit(c.env,c.user.id,'assign login '+kind,sid);return ok({user_id:uid},201);
}
async function auditList(c){return ok({items:await all(c.env,'SELECT a.id,a.at,a.action,a.detail,u.name AS who FROM audit a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 300')})}
export async function invite(env,request,userId){
  const u=await one(env,'SELECT * FROM users WHERE id=?',userId);if(!u)throw notFound();
  const t=await makeToken(env,u.id,'setup',72);
  return mail(env,u.email,'Your Quranic Core account',`Assalamu Alaikum ${u.name},\n\nAn account has been created for you at Quranic Core. Choose your password using this link (valid for 72 hours):\n${portalUrl(env,u.kind||u.role,request)}/reset-password/?token=${t}&setup=1\n\nThen log in at ${portalUrl(env,u.kind||u.role,request)}/login/ with this email address.`,'account-setup');
}
async function userInvite(c,id){const sent=await invite(c.env,c.request,+id);return ok({emailed:sent})}
async function userUpdate(c,id){
  id=+id;const b=await body(c),sets=[],a=[];
  if('active' in b){if(id===c.user.id&&!b.active)throw bad('You cannot deactivate your own account.');sets.push('active=?');a.push(b.active?1:0)}
  if('name' in b){sets.push('name=?');a.push(str(b.name,'Name',2,100))}
  if('phone' in b){sets.push('phone=?');a.push(str(b.phone||'','Phone',0,30)||null)}
  if('email' in b){sets.push('email=?');a.push(vEmail(b.email))}
  if(!sets.length)return ok();
  let r;try{r=await run(c.env,`UPDATE users SET ${sets.join(',')} WHERE id=?`,...a,id)}catch(x){throw dupe(x)}if(!r.meta.changes)throw notFound();
  if('active' in b&&!b.active)await run(c.env,'DELETE FROM sessions WHERE user_id=?',id);
  await audit(c.env,c.user.id,'update user',id);return ok();
}

// Creates a unique random password for an account, marks it "must change on first login" and emails it with the right portal link.
// The password itself is never stored in readable form; the caller receives it once so the admin can pass it on if email fails.
export async function issueCredentials(env,request,uid,{send=true}={}){
  const u=await one(env,'SELECT * FROM users WHERE id=?',uid);if(!u)throw notFound();
  const role=u.kind||u.role,pw=genPassword(u.email);
  await setPassword(env,uid,pw);
  await run(env,"UPDATE users SET active=1,must_change=1,pw_generated_at=datetime('now'),pw_emailed_at=NULL WHERE id=?",uid);
  await run(env,'DELETE FROM sessions WHERE user_id=?',uid);
  let emailed=false;
  if(send){
    const url=portalUrl(env,role,request);
    emailed=await mail(env,u.email,'Your Quranic Core login details',`Assalamu Alaikum ${u.name},\n\nYour Quranic Core ${role} account is ready.\n\nLogin page: ${url}/login/\nEmail: ${u.email}\nPassword: ${pw}\n\nFor your safety you will be asked to choose your own password the first time you log in. Please do not share this password with anyone.`,'account-credentials');
    if(emailed)await run(env,"UPDATE users SET pw_emailed_at=datetime('now') WHERE id=?",uid);
  }
  return {user_id:uid,email:u.email,name:u.name,role,password:pw,emailed};
}
async function approveAdmission(c,id){
  const b=await body(c).catch(()=>({})),a=await one(c.env,'SELECT * FROM admissions WHERE id=?',+id);if(!a)throw notFound();
  if(a.status!=='pending')throw new HttpError(409,'This admission request has already been decided.');
  const course=await one(c.env,'SELECT id,name_en FROM courses WHERE slug=?',a.course_slug);
  const child=a.applicant_type==='child';
  const studentEmail=a.student_email,guardianEmail=a.guardian_email;
  const emails=[child?guardianEmail:studentEmail,child?studentEmail:null].filter(Boolean);
  const existing={};
  for(const e of emails)existing[e]=await one(c.env,'SELECT * FROM users WHERE email=?',e);
  if(!child&&existing[studentEmail])throw new HttpError(409,'An account with the student email already exists. Create the student record manually and link it.');
  if(child&&studentEmail&&existing[studentEmail])throw new HttpError(409,'An account with the student email already exists.');
  if(child&&existing[guardianEmail]&&existing[guardianEmail].role!=='parent')throw new HttpError(409,'The guardian email belongs to a non-parent account.');
  let parentId=null,userId=null;const invites=[];
  if(child){
    if(existing[guardianEmail])parentId=existing[guardianEmail].id;
    else{parentId=(await run(c.env,"INSERT INTO users(email,name,role,phone)VALUES(?,?,'parent',?)",guardianEmail,a.guardian_name,a.guardian_phone)).meta.last_row_id;invites.push(parentId)}
    if(studentEmail){userId=(await run(c.env,"INSERT INTO users(email,name,role)VALUES(?,?,'student')",studentEmail,a.student_name)).meta.last_row_id;invites.push(userId)}
  }else{userId=(await run(c.env,"INSERT INTO users(email,name,role,phone)VALUES(?,?,'student',?)",studentEmail,a.student_name,a.student_phone)).meta.last_row_id;invites.push(userId)}
  const sid=(await run(c.env,'INSERT INTO students(user_id,parent_user_id,full_name,is_child,birth_year,gender,country,timezone,phone)VALUES(?,?,?,?,?,?,?,?,?)',userId,parentId,a.student_name,child?1:0,a.birth_year,a.gender,a.country,a.timezone,a.student_phone||a.guardian_phone)).meta.last_row_id;
  let teacher=null;if(b.teacher_id)teacher=await one(c.env,'SELECT id FROM teachers WHERE id=?',intIn(b.teacher_id,'Teacher',1,1e9));
  if(teacher)await run(c.env,"UPDATE students SET assigned_teacher_id=?,assigned_at=datetime('now') WHERE id=?",teacher.id,sid);
  await run(c.env,'INSERT INTO enrollments(student_id,course_id,teacher_id,class_type,monthly_fee,currency,started_on)VALUES(?,?,?,?,?,?,?)',sid,course.id,teacher?teacher.id:null,a.class_type==='group'?'group':'one-to-one',b.monthly_fee!=null&&b.monthly_fee!==''?field('n',b.monthly_fee,'Monthly fee'):null,b.currency?field(CUR,b.currency,'Currency'):'PKR',today());
  await run(c.env,"UPDATE admissions SET status='approved',student_id=?,decided_at=datetime('now'),decision_note=? WHERE id=?",sid,str(b.note||'','Note',0,500)||null,a.id);
  await audit(c.env,c.user.id,'approve admission',a.id);
  const credentials=[];for(const uid of invites)credentials.push(await issueCredentials(c.env,c.request,uid));
  await mail(c.env,guardianEmail||studentEmail,'Your Quranic Core admission was approved',`Assalamu Alaikum,\n\nThe admission request for ${a.student_name} (${course.name_en}) has been approved. Account access instructions are sent in a separate email. Our team will contact you to arrange the class schedule and the monthly fee arrangements. Bank details are shared privately after enrollment arrangements.`,'admission-approved');
  return ok({student_id:sid,accounts_created:invites.length,credentials});
}
async function rejectAdmission(c,id){
  const b=await body(c).catch(()=>({})),a=await one(c.env,'SELECT * FROM admissions WHERE id=?',+id);if(!a)throw notFound();
  if(a.status!=='pending')throw new HttpError(409,'This admission request has already been decided.');
  await run(c.env,"UPDATE admissions SET status='rejected',decided_at=datetime('now'),decision_note=? WHERE id=?",str(b.note||'','Note',0,500)||null,a.id);
  await audit(c.env,c.user.id,'reject admission',a.id);
  await mail(c.env,a.guardian_email||a.student_email,'Your Quranic Core admission request',`Assalamu Alaikum,\n\nThank you for your interest in Quranic Core. After review, we are unable to approve the admission request for ${a.student_name} at this time.${b.note?'\n\nNote from the academy: '+clean(b.note):''}\n\nYou are welcome to contact us on WhatsApp for more information.`,'admission-rejected');
  return ok();
}
async function listAdmissions(c){return ok({items:await all(c.env,'SELECT * FROM admissions ORDER BY id DESC LIMIT 500')})}

async function markAttendance(c,classId){
  const b=await body(c),st=oneOf(b.status,['present','absent'],'Attendance');
  if(!await one(c.env,'SELECT id FROM classes WHERE id=?',+classId))throw notFound();
  await run(c.env,"INSERT INTO attendance(class_id,status,note,marked_by,marked_at)VALUES(?,?,?,?,datetime('now')) ON CONFLICT(class_id) DO UPDATE SET status=excluded.status,note=excluded.note,marked_by=excluded.marked_by,marked_at=excluded.marked_at",+classId,st,str(b.note||'','Note',0,300)||null,c.user.id);
  await run(c.env,"UPDATE classes SET status='completed' WHERE id=? AND status='scheduled'",+classId);
  await audit(c.env,c.user.id,'attendance '+st,classId);return ok();
}
async function clearAttendance(c,classId){await run(c.env,'DELETE FROM attendance WHERE class_id=?',+classId);await audit(c.env,c.user.id,'attendance cleared',classId);return ok()}
async function attendanceSummary(c){
  const m=c.url.searchParams.get('month');if(m&&!isMonth(m))throw bad('Invalid month.');
  const rows=await all(c.env,`SELECT s.id AS student_id,s.full_name AS student,SUM(a.status='present') AS present,SUM(a.status='absent') AS absent,COUNT(a.class_id) AS total FROM attendance a JOIN classes cl ON cl.id=a.class_id JOIN enrollments e ON e.id=cl.enrollment_id JOIN students s ON s.id=e.student_id ${m?"WHERE substr(cl.class_date,1,7)=?":''} GROUP BY s.id ORDER BY s.full_name`,...(m?[m]:[]));
  return ok({items:rows});
}
async function generateClasses(c){
  const b=await body(c),weeks=intIn(b.weeks??4,'Weeks',1,12),from=b.from?(isDate(clean(b.from))?clean(b.from):(()=>{throw bad('Start date is invalid.')})()):today();
  const scs=await all(c.env,"SELECT sc.* FROM schedules sc JOIN enrollments e ON e.id=sc.enrollment_id WHERE sc.active=1 AND e.status='active'");let n=0;
  for(const sc of scs)for(let d=0;d<weeks*7;d++){
    const dt=new Date(from+'T00:00:00Z');dt.setUTCDate(dt.getUTCDate()+d);if(dt.getUTCDay()!==sc.weekday)continue;
    const r=await run(c.env,'INSERT OR IGNORE INTO classes(enrollment_id,class_date,start_time,duration_min,timezone)VALUES(?,?,?,?,?)',sc.enrollment_id,dt.toISOString().slice(0,10),sc.start_time,sc.duration_min,sc.timezone);n+=r.meta.changes;
  }
  await audit(c.env,c.user.id,'generate classes',n);return ok({created:n});
}
async function remindClasses(c){
  const t=today(),t2=new Date(Date.now()+864e5).toISOString().slice(0,10);
  const rows=await all(c.env,"SELECT cl.id,cl.class_date,cl.start_time,cl.timezone,e.student_id,co.name_en FROM classes cl JOIN enrollments e ON e.id=cl.enrollment_id JOIN courses co ON co.id=e.course_id WHERE cl.status='scheduled' AND cl.reminded=0 AND cl.class_date BETWEEN ? AND ?",t,t2);
  for(const r of rows){await notifyStudent(c.env,r.student_id,'Class reminder — Quranic Core',`Reminder: your ${r.name_en} class is on ${r.class_date} at ${r.start_time} (${r.timezone}).`,'class-reminder');await run(c.env,'UPDATE classes SET reminded=1 WHERE id=?',r.id)}
  return ok({reminded:rows.length});
}

async function feeStatus(c,id){
  const b=await body(c),st=oneOf(b.status,['paid','pending','overdue'],'Status'),f=await one(c.env,'SELECT * FROM fees WHERE id=?',+id);if(!f)throw notFound();
  if(st==='paid'){
    const paidOn=b.paid_on?field('d',b.paid_on,'Paid on'):today(),amt=b.amount!=null&&b.amount!==''?field('n',b.amount,'Amount'):f.amount;
    await run(c.env,'UPDATE fees SET status=?,paid_on=? WHERE id=?','paid',paidOn,f.id);
    await run(c.env,'INSERT INTO payments(fee_id,amount,paid_on,method,reference,recorded_by)VALUES(?,?,?,?,?,?)',f.id,amt,paidOn,'Bank transfer',str(b.reference||'','Reference',0,100)||null,c.user.id);
    await notifyStudent(c.env,f.student_id,'Payment received — Quranic Core',`We have recorded your bank-transfer payment of ${amt} ${f.currency} for ${f.month}. Thank you.`,'payment-confirmation');
  }else await run(c.env,'UPDATE fees SET status=?,paid_on=NULL WHERE id=?',st,f.id);
  await audit(c.env,c.user.id,'fee '+st,f.id);return ok();
}
async function generateFees(c){
  const b=await body(c),m=clean(b.month);if(!isMonth(m))throw bad('Month is invalid.');
  const rows=await all(c.env,"SELECT e.id,e.student_id,e.monthly_fee,e.currency FROM enrollments e WHERE e.status='active' AND e.monthly_fee IS NOT NULL AND e.monthly_fee>0");let n=0;
  for(const e of rows){const r=await run(c.env,'INSERT OR IGNORE INTO fees(student_id,enrollment_id,month,amount,currency,due_on)VALUES(?,?,?,?,?,?)',e.student_id,e.id,m,e.monthly_fee,e.currency,m+'-10');n+=r.meta.changes}
  return ok({created:n});
}
async function markOverdue(c){const r=await run(c.env,"UPDATE fees SET status='overdue' WHERE status='pending' AND due_on IS NOT NULL AND due_on<?",today());return ok({updated:r.meta.changes})}
async function remindFees(c){
  const rows=await all(c.env,"SELECT * FROM fees WHERE status IN('pending','overdue')");
  for(const f of rows)await notifyStudent(c.env,f.student_id,'Fee reminder — Quranic Core',`This is a reminder that the monthly fee of ${f.amount} ${f.currency} for ${f.month} is ${f.status}. Payment is by bank transfer. If you need the bank details or have already paid, please contact us on WhatsApp 0371 9079975.`,'fee-reminder');
  return ok({reminded:rows.length});
}
async function publishReport(c,id){
  const b=await body(c),r=await one(c.env,'SELECT r.*,c.name_en FROM reports r JOIN enrollments e ON e.id=r.enrollment_id JOIN courses c ON c.id=e.course_id WHERE r.id=?',+id);if(!r)throw notFound();
  const pub=b.published===false?0:1;await run(c.env,"UPDATE reports SET published=?,author=?,updated_at=datetime('now') WHERE id=?",pub,c.user.id,r.id);
  if(pub&&!r.published)await notifyStudent(c.env,r.student_id,`Monthly progress report ${r.month} — Quranic Core`,`The monthly progress report for ${r.name_en} (${r.month}) is ready. Log in to view it: ${portalUrl(c.env,'student',c.request)}/login/`,'progress-report');
  await audit(c.env,c.user.id,pub?'publish report':'unpublish report',r.id);return ok();
}

// content (CMS)
async function contentList(c){const t=c.url.searchParams.get('type');if(!CTYPES[t])throw bad('Unknown type.');return ok({items:(await all(c.env,'SELECT * FROM content WHERE type=? ORDER BY sort,id',t)).map(r=>({...r,data:safeJson(r.data)}))})}
async function contentSave(c,id){
  const b=await body(c),type=oneOf(b.type,Object.keys(CTYPES),'Type'),slug=clean(b.slug).toLowerCase();
  if(!/^[a-z0-9][a-z0-9_-]{0,80}$/.test(slug))throw bad('Slug may contain lowercase letters, digits, - and _ only.');
  if(!b.data||typeof b.data!=='object'||Array.isArray(b.data))throw bad('Invalid data.');
  const data=JSON.stringify(b.data);if(data.length>60000)throw bad('Content is too large.');
  checkContent(type,b.data);
  const pub=b.published===false||b.published===0?0:1,sort=b.sort!=null?intIn(b.sort,'Sort',0,99999):0;
  try{
    if(id){const r=await run(c.env,"UPDATE content SET type=?,slug=?,data=?,published=?,sort=?,updated_at=datetime('now') WHERE id=?",type,slug,data,pub,sort,+id);if(!r.meta.changes)throw notFound();await audit(c.env,c.user.id,'update content',id);return ok()}
    const r=await run(c.env,'INSERT INTO content(type,slug,data,published,sort)VALUES(?,?,?,?,?)',type,slug,data,pub,sort);await audit(c.env,c.user.id,'create content',r.meta.last_row_id);return ok({id:r.meta.last_row_id},201);
  }catch(x){if(x instanceof HttpError)throw x;throw dupe(x)}
}
function checkContent(type,d){
  const need=(...ks)=>{for(const k of ks)if(typeof d[k]!=='string'||!d[k].trim())throw bad(`${k} is required.`)};
  const caps=(o,n)=>{for(const k in o)if(typeof o[k]==='string'&&o[k].length>n)throw bad(`${k} is too long.`)};
  if(type==='blogpost'){need('title','body','category');caps(d,40000)}
  else if(type==='blogcat')need('title');
  else if(type==='name')need('arabic','meaning_en','meaning_ur');
  else if(type==='dua'){need('arabic','translation_en','translation_ur');if(!d.category)throw bad('category is required.')}
  else if(type==='policy')need('title','body');
  else if(type==='banner')need('text');
  else if(type==='photo')need('src','alt');
  if(typeof d.src==='string'&&!/^\/[A-Za-z0-9/_.\-]+$/.test(d.src))throw bad('Image must be a site path such as /api/media/1.');
  if(type==='setting'&&JSON.stringify(d).match(/javascript:/i))throw bad('Invalid link.');
  for(const k of ['facebook','instagram','whatsapp_channel','url'])if(d[k]&&!/^https:\/\/[^\s"'<>]+$/.test(d[k]))throw bad(`${k} must be a full https:// link.`);
}
async function contentDelete(c,id){await run(c.env,'DELETE FROM content WHERE id=?',+id);await audit(c.env,c.user.id,'delete content',id);return ok()}

async function mediaUpload(c){
  const b=await body(c),mime=oneOf(b.mime,['image/png','image/jpeg','image/webp','image/gif'],'Image type');
  if(typeof b.data!=='string'||b.data.length>1.6e6)throw bad('Image must be smaller than 1 MB.');
  let bin;try{bin=Uint8Array.from(atob(b.data),x=>x.charCodeAt(0))}catch{throw bad('Invalid image.')}
  const sig=(...a)=>a.every((v,i)=>bin[i]===v);
  const magicOk=mime==='image/png'?sig(0x89,0x50,0x4e,0x47):mime==='image/jpeg'?sig(0xff,0xd8,0xff):mime==='image/gif'?sig(0x47,0x49,0x46):sig(0x52,0x49,0x46,0x46);
  if(!magicOk||bin.length>1048576)throw bad('Invalid image.');
  const r=await run(c.env,'INSERT INTO media(name,mime,data)VALUES(?,?,?)',str(b.name||'image','Name',1,100),mime,bin);
  await audit(c.env,c.user.id,'upload media',r.meta.last_row_id);return ok({id:r.meta.last_row_id,src:'/api/media/'+r.meta.last_row_id},201);
}
export async function testsList(c){return ok({items:(await all(c.env,'SELECT * FROM test_results ORDER BY id DESC LIMIT 300')).map(r=>({...r,areas:safeJson(r.areas)}))})}
export async function testUpdate(c,id){
  const b=await body(c),r=await one(c.env,'SELECT * FROM test_results WHERE id=?',+id);if(!r)throw notFound();
  const lvl=b.confirmed_level?str(b.confirmed_level,'Level',2,80):null,note=str(b.teacher_note||'','Note',0,1000)||null;
  await run(c.env,"UPDATE test_results SET confirmed_level=?,teacher_note=?,status=? WHERE id=?",lvl,note,lvl?'reviewed':'awaiting review',r.id);
  if(lvl&&r.email)await mail(c.env,r.email,'Your Quranic Core level is confirmed',`Assalamu Alaikum ${r.name||''},\n\nA teacher has reviewed your assessment. Your confirmed learning level: ${lvl}.${note?'\n\nTeacher note: '+note:''}\n\nBook your free trial class: ${siteUrl(c.env,c.request)}/free-trial/`,'test-confirmed');
  return ok();
}
async function stats(c){
  const n=async(sql,...a)=>(await one(c.env,sql,...a)).n;
  const today=new Date().toISOString().slice(0,10),week=new Date(Date.now()+7*864e5).toISOString().slice(0,10),month=today.slice(0,7);
  return ok({students:await n("SELECT COUNT(*) n FROM students WHERE status='active'"),pending_admissions:await n("SELECT COUNT(*) n FROM admissions WHERE status='pending'"),new_trials:await n("SELECT COUNT(*) n FROM trials WHERE status='new'"),overdue_fees:await n("SELECT COUNT(*) n FROM fees WHERE status='overdue'"),pending_fees:await n("SELECT COUNT(*) n FROM fees WHERE status='pending'"),tests_waiting:await n("SELECT COUNT(*) n FROM test_results WHERE status='awaiting review'"),emails_failed:await n("SELECT COUNT(*) n FROM email_log WHERE status<>'sent' AND at>datetime('now','-7 days')"),
   teachers:await n("SELECT COUNT(*) n FROM teachers WHERE active=1"),pending_teacher_requests:await n("SELECT COUNT(*) n FROM teacher_requests WHERE status='pending'"),homework_submitted:await n("SELECT COUNT(*) n FROM homework WHERE status='submitted'"),unassigned_students:await n("SELECT COUNT(*) n FROM students WHERE status='active' AND assigned_teacher_id IS NULL"),enrollments:await n("SELECT COUNT(*) n FROM enrollments WHERE status='active'"),parents:await n("SELECT COUNT(*) n FROM users WHERE role='parent' AND kind IS NULL AND active=1"),
   classes_today:await n("SELECT COUNT(*) n FROM classes WHERE class_date=? AND status<>'cancelled'",today),classes_week:await n("SELECT COUNT(*) n FROM classes WHERE class_date>=? AND class_date<=? AND status='scheduled'",today,week),
   paid_month:await all(c.env,"SELECT currency,SUM(amount) total FROM fees WHERE status='paid' AND paid_on LIKE ? GROUP BY currency",month+'%'),
   due_month:await all(c.env,"SELECT currency,SUM(amount) total FROM fees WHERE status IN('pending','overdue') GROUP BY currency"),
   recent_admissions:await all(c.env,"SELECT id,student_name,course_slug,status,created_at FROM admissions ORDER BY id DESC LIMIT 5"),
   upcoming:await all(c.env,"SELECT cl.class_date,cl.start_time,s.full_name student,co.name_en course FROM classes cl JOIN enrollments e ON e.id=cl.enrollment_id JOIN students s ON s.id=e.student_id JOIN courses co ON co.id=e.course_id WHERE cl.class_date>=? AND cl.status='scheduled' ORDER BY cl.class_date,cl.start_time LIMIT 6",today)})
}
async function emailLog(c){return ok({items:await all(c.env,'SELECT * FROM email_log ORDER BY id DESC LIMIT 200')})}

// ================= route table =================
// [method, regex, handler, auth: null=public | 'admin' | 'any']
export const ROUTES=[
 ['POST',/^admissions$/,submitAdmission],['POST',/^trials$/,submitTrial],['POST',/^tests$/,submitTest],
 ['GET',/^public\/content$/,publicContent],['GET',/^public\/hidden$/,publicHidden],['GET',/^public\/teachers$/,publicTeachers],['GET',/^media\/(\d+)$/,mediaGet],
 ['POST',/^auth\/login$/,login],['POST',/^auth\/logout$/,logout],['GET',/^auth\/me$/,me],['PATCH',/^auth\/me$/,updateMe],['POST',/^auth\/change-password$/,changePassword],['POST',/^auth\/forgot$/,forgot],['POST',/^auth\/reset$/,reset],['POST',/^setup$/,setup],
 ['GET',/^portal\/student\/(\d+)$/,portalStudent],['PATCH',/^portal\/student\/(\d+)$/,updateStudentProfile],
 ['GET',/^admin\/stats$/,stats,'admin'],['GET',/^admin\/audit$/,auditList,'admin'],['POST',/^admin\/users\/(\d+)\/password$/,userPassword,'admin'],['POST',/^admin\/students\/(\d+)\/login$/,studentLogin,'admin'],['GET',/^admin\/email-log$/,emailLog,'admin'],
 ['GET',/^admin\/users$/,listUsers,'admin'],['POST',/^admin\/users$/,createUser,'admin'],['PATCH',/^admin\/users\/(\d+)$/,userUpdate,'admin'],['POST',/^admin\/users\/(\d+)\/invite$/,userInvite,'admin'],
 ['GET',/^admin\/admissions$/,listAdmissions,'admin'],['POST',/^admin\/admissions\/(\d+)\/approve$/,approveAdmission,'admin'],['POST',/^admin\/admissions\/(\d+)\/reject$/,rejectAdmission,'admin'],
 ['PUT',/^admin\/attendance\/(\d+)$/,markAttendance,'admin'],['DELETE',/^admin\/attendance\/(\d+)$/,clearAttendance,'admin'],['GET',/^admin\/attendance-summary$/,attendanceSummary,'admin'],
 ['POST',/^admin\/classes-generate$/,generateClasses,'admin'],['POST',/^admin\/classes-remind$/,remindClasses,'admin'],
 ['POST',/^admin\/fees-generate$/,generateFees,'admin'],['POST',/^admin\/fees-overdue$/,markOverdue,'admin'],['POST',/^admin\/fees-remind$/,remindFees,'admin'],['PUT',/^admin\/fees\/(\d+)\/status$/,feeStatus,'admin'],
 ['POST',/^admin\/reports\/(\d+)\/publish$/,publishReport,'admin'],['PUT',/^admin\/teachers\/(\d+)\/courses$/,teacherCourses,'admin'],
 ['GET',/^admin\/content$/,contentList,'admin'],['POST',/^admin\/content$/,c=>contentSave(c),'admin'],['PUT',/^admin\/content\/(\d+)$/,contentSave,'admin'],['DELETE',/^admin\/content\/(\d+)$/,contentDelete,'admin'],
 ['POST',/^admin\/media$/,mediaUpload,'admin'],['GET',/^admin\/tests$/,testsList,'admin'],['PUT',/^admin\/tests\/(\d+)$/,testUpdate,'admin'],
 ['GET',/^admin\/(students|teachers|courses|enrollments|schedules|classes|fees|reports|trials|payments)$/,adminList,'admin'],
 ['POST',/^admin\/(students|teachers|enrollments|schedules|classes|fees|reports)$/,adminCreate,'admin'],
 ['PUT',/^admin\/(students|teachers|courses|enrollments|schedules|classes|fees|reports|trials)\/(\d+)$/,adminUpdate,'admin'],
 ['DELETE',/^admin\/(students|teachers|enrollments|schedules|classes|fees|reports)\/(\d+)$/,adminDelete,'admin'],
];

// Scheduled maintenance (Cloudflare Cron Trigger): class reminders, overdue marking, fee reminders on the 5th and 15th.
export async function daily(env){
  await remindClasses({env});await markOverdue({env});
  const d=new Date().getUTCDate();if(d===5||d===15)await remindFees({env});
}
