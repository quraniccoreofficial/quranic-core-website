// End-to-end API tests: auth, authorization, admissions, trials, dashboards, fees, attendance, reports, CMS, emails.
import {handle} from '../functions/_lib/api.js';import {makeDb} from './d1shim.mjs';
const ORIGIN='https://qc.test',sent=[];
globalThis.fetch=async(u,o)=>{if(String(u).includes('api.resend.com')){const b=JSON.parse(o.body);if(globalThis.__failMail)return new Response('{}',{status:500});sent.push(b);return new Response('{"id":"x"}',{status:200})}throw new Error('network blocked: '+u)};
const env={DB:makeDb(),RESEND_API_KEY:'test',SITE_URL:ORIGIN,SETUP_TOKEN:'setup-secret-123',FROM_EMAIL:'QC <noreply@qc.test>'};
let pass=0,fail=0;const ck=(n,c,x)=>{if(c)pass++;else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,300))}};
class Jar{constructor(){this.c=''}}
async function api(method,path,body,jar,hdr={}){
  const h={'content-type':'application/json','x-requested-with':'qc',origin:ORIGIN,...hdr};if(jar&&jar.c)h.cookie=jar.c;
  const r=await handle(new Request(ORIGIN+'/api/'+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)}),env);
  const sc=r.headers.get('set-cookie');if(jar&&sc){const v=sc.split(';')[0];jar.c=v.endsWith('=')?'':v}
  let j=null;const t=await r.text();try{j=JSON.parse(t)}catch{}return {s:r.status,j,h:r.headers,t};
}
const lastMail=(to)=>[...sent].reverse().find(m=>m.to.includes(to));
const tokenFrom=m=>m.text.match(/token=([A-Za-z0-9_-]+)/)[1];
const PW='Correct-Horse-9';

// ---- setup & login ----
let r=await api('POST','setup',{email:'admin@qc.test',name:'Admin',password:PW});ck('setup requires token',r.s===403,r);
r=await api('POST','setup',{email:'admin@qc.test',name:'Admin',password:'short'},null,{'x-setup-token':'setup-secret-123'});ck('setup rejects weak password',r.s===400,r);
r=await api('POST','setup',{email:'admin@qc.test',name:'Admin',password:PW},null,{'x-setup-token':'setup-secret-123'});ck('setup creates admin',r.s===201,r);
r=await api('POST','setup',{email:'b@qc.test',name:'B',password:PW},null,{'x-setup-token':'setup-secret-123'});ck('setup only once',r.s===409,r);
const A=new Jar();
r=await api('POST','auth/login',{email:'admin@qc.test',password:'wrong-password-1'},A);ck('bad password rejected',r.s===401&&!A.c,r);
r=await api('POST','auth/login',{email:'admin@qc.test',password:PW},A);ck('admin login',r.s===200&&r.j.user.role==='admin'&&/HttpOnly/.test(r.h.get('set-cookie'))&&/SameSite=Lax/.test(r.h.get('set-cookie')),r);
ck('no password hash in login response',!/pass_hash|salt/.test(r.t));
ck('password stored hashed (PBKDF2)',(()=>{const u=env.DB.raw.prepare("SELECT pass_hash,pass_salt,iters FROM users WHERE role='admin'").get();return u.pass_hash.length>=40&&u.pass_salt&&u.iters===100000&&!u.pass_hash.includes(PW)})());
r=await api('GET','auth/me',undefined,A);ck('me returns admin',r.j.user.email==='admin@qc.test');
r=await api('GET','auth/me');ck('me anonymous -> null',r.j.user===null);
// CSRF / origin
r=await api('POST','auth/logout',{},A,{origin:'https://evil.example'});ck('cross-origin POST blocked',r.s===403);
r=await api('POST','auth/logout',{},A,{'x-requested-with':''});ck('missing CSRF header blocked',r.s===403);
// brute-force lockout
const B=new Jar();for(let i=0;i<5;i++)await api('POST','auth/login',{email:'admin@qc.test',password:'nope-nope-nope1'},B);
r=await api('POST','auth/login',{email:'admin@qc.test',password:PW},B);ck('lockout after 5 failures',r.s===429,r);
env.DB.raw.exec("DELETE FROM attempts");

// ---- public forms ----
const adm={t:9000,applicant_type:'adult',student_name:'Ahmed Khan',student_email:'ahmed@x.test',course_slug:'nazra',class_type:'one-to-one',country:'United Kingdom',timezone:'Europe/London',consent:true};
r=await api('POST','admissions',{...adm,t:100});ck('admission too fast rejected',r.s===400);
r=await api('POST','admissions',{...adm,website:'bot'});ck('honeypot silently accepted but not stored',r.s===200&&env.DB.raw.prepare('SELECT COUNT(*) n FROM admissions').get().n===0,r);
r=await api('POST','admissions',{...adm,consent:false});ck('admission needs consent',r.s===400);
r=await api('POST','admissions',{...adm,student_email:''});ck('adult needs email',r.s===400);
r=await api('POST','admissions',{...adm,course_slug:'hifz'});ck('hifz requires confirmation of existing memorization',r.s===400);
r=await api('POST','admissions',{...adm,course_slug:'x'});ck('unknown course rejected',r.s===400);
r=await api('POST','admissions',{...adm,timezone:'Mars/Base'});ck('bad time zone rejected',r.s===400);
r=await api('POST','admissions',{...adm});ck('adult admission accepted',r.s===201,r);const ad1=r.j.id;
ck('admission emails sent to academy and applicant',!!lastMail('quraniccore.official@gmail.com')&&!!lastMail('ahmed@x.test'));
const kid={t:9000,applicant_type:'child',student_name:'Zainab Ali',course_slug:'qaida',country:'Pakistan',consent:true,guardian_name:'Ali Raza',guardian_email:'ali@x.test',guardian_phone:'03001234567',guardian_relation:'father',timezone:'Asia/Karachi'};
r=await api('POST','admissions',{...kid,guardian_email:''});ck('child needs guardian details',r.s===400);
r=await api('POST','admissions',{...kid,consent:false});ck('child needs guardian consent',r.s===400);
r=await api('POST','admissions',kid);ck('child admission accepted',r.s===201);const ad2=r.j.id;
r=await api('POST','admissions',{...adm,course_slug:'hifz',hifz_confirmed:true,student_email:'hafiz@x.test',student_name:'Hafiz Bilal'});ck('hifz admission with confirmation',r.s===201);const ad3=r.j.id;
r=await api('GET','admin/admissions');ck('admissions list requires login',r.s===401);
const trial={t:9000,name:'Sara',email:'sara@x.test',course_slug:'qaida',applicant_type:'adult',pref_date:'2099-01-01',pref_time:'18:30',timezone:'Asia/Karachi'};
r=await api('POST','trials',{...trial,pref_date:'2020-01-01'});ck('trial past date rejected',r.s===400);
r=await api('POST','trials',trial);ck('trial booking recorded',r.s===201);
ck('trial notifies academy and confirms to student',!!lastMail('sara@x.test')&&sent.some(m=>m.subject.includes('Trial class request')));
r=await api('POST','tests',{areas:{qaida:{ok:3,n:4},nazra:{ok:2,n:4},tajweed:{ok:1,n:4},hifz:{ok:4,n:4},arabic:{ok:0,n:4}},level:'Nazra Quran',name:'T',email:'t@x.test'});ck('level test stored',r.s===201);
r=await api('POST','tests',{areas:{qaida:{ok:9,n:4}},level:'x'});ck('level test validates',r.s===400);

// ---- admin: approve admissions ----
const teacher=env.DB.raw.prepare("SELECT id FROM teachers WHERE slug='abdul-amin'").get().id;
r=await api('POST',`admin/admissions/${ad1}/approve`,{teacher_id:teacher,monthly_fee:5000,currency:'PKR'},A);ck('approve adult admission',r.s===200&&r.j.accounts_created===1,r);
const genPw=m=>(m.text.match(/Password: (\S+)/)||[])[1];const credMail=[...sent].reverse().find(m=>m.to.includes('ahmed@x.test')&&/Password:/.test(m.text));ck('approval emails a generated password and the login page',!!credMail&&/Password: [A-Za-z0-9]{12}\n/.test(credMail.text)&&/\/login\//.test(credMail.text)&&!/reset-password/.test(credMail.text)&&r.j.credentials&&r.j.credentials[0].password===genPw(credMail));
r=await api('POST',`admin/admissions/${ad1}/approve`,{},A);ck('cannot decide twice',r.s===409);
r=await api('POST',`admin/admissions/${ad2}/approve`,{teacher_id:teacher,monthly_fee:4000},A);ck('approve child admission creates parent',r.s===200,r);
const stuKid=r.j.student_id;
r=await api('POST',`admin/admissions/${ad3}/reject`,{note:'Not eligible'},A);ck('reject admission',r.s===200&&sent.some(m=>m.subject==='Your Quranic Core admission request'));
ck('rejected admission creates no account',!env.DB.raw.prepare("SELECT 1 FROM users WHERE email='hafiz@x.test'").get());

// ---- set password via setup link, student login ----
const ahmedPw=genPw(sent.filter(m=>m.to.includes('ahmed@x.test')&&/Password:/.test(m.text)).pop());
const S=new Jar();
r=await api('POST','auth/login',{email:'ahmed@x.test',password:PW},S);ck('wrong password cannot log in',r.s===401);
r=await api('POST','auth/login',{email:'ahmed@x.test',password:ahmedPw},S);ck('generated password logs in and asks for a change',r.s===200&&r.j.user.role==='student'&&r.j.user.must_change===true,r);
r=await api('POST','auth/change-password',{current:ahmedPw,password:'Quiet-River-2026'},S);ck('student sets own password',r.s===200,r);
r=await api('GET','auth/me',undefined,S);ck('must_change cleared',r.j.user.must_change===false);
await api('POST','auth/forgot',{email:'ahmed@x.test'});const setupTok=tokenFrom(lastMail('ahmed@x.test'));
r=await api('POST','auth/reset',{token:setupTok,password:'weak'});ck('reset rejects weak password',r.s===400);
r=await api('POST','auth/reset',{token:setupTok,password:'Quiet-River-2026'});ck('set password from emailed link',r.s===200,r);
r=await api('POST','auth/reset',{token:setupTok,password:'Another-Pass-2026'});ck('reset token single use',r.s===400);
r=await api('POST','auth/login',{email:'ahmed@x.test',password:'Quiet-River-2026'},S);ck('student login',r.s===200&&r.j.user.role==='student');
// forgot password
r=await api('POST','auth/forgot',{email:'nobody@x.test'});ck('forgot: unknown email gets generic answer',r.s===200&&!sent.some(m=>m.to.includes('nobody@x.test')));
const n0=sent.length;r=await api('POST','auth/forgot',{email:'ahmed@x.test'});ck('forgot: known email gets link',r.s===200&&sent.length===n0+1&&lastMail('ahmed@x.test').subject.includes('Reset'));
const rt=tokenFrom(lastMail('ahmed@x.test'));
r=await api('POST','auth/reset',{token:rt,password:'Quiet-Stone-7788'});ck('password reset by email',r.s===200);
r=await api('GET','auth/me',undefined,S);ck('reset signs out existing sessions',r.j.user===null);
r=await api('POST','auth/login',{email:'ahmed@x.test',password:'Quiet-Stone-7788'},S);ck('login with new password',r.s===200);
r=await api('POST','auth/reset',{token:'x'.repeat(43),password:'Whatever-Pass-12'});ck('invalid token rejected',r.s===400);

// ---- parent ----
await api('POST','auth/forgot',{email:'ali@x.test'});const pTok=tokenFrom(lastMail('ali@x.test'));
await api('POST','auth/reset',{token:pTok,password:'Parent-Pass-2026'});
const P=new Jar();r=await api('POST','auth/login',{email:'ali@x.test',password:'Parent-Pass-2026'},P);ck('parent login',r.s===200&&r.j.user.role==='parent');
r=await api('GET','auth/me',undefined,P);ck('parent sees own child',r.j.students.length===1&&r.j.students[0].full_name==='Zainab Ali');
const stuAdult=env.DB.raw.prepare("SELECT id FROM students WHERE full_name='Ahmed Khan'").get().id;
r=await api('GET',`portal/student/${stuKid}`,undefined,P);ck('parent reads own child dashboard',r.s===200&&r.j.student.full_name==='Zainab Ali'&&r.j.enrollments[0].teacher_name==='Hafiz Abdul Amin');
ck('internal notes hidden from parent',!('notes' in r.j.student));
r=await api('GET',`portal/student/${stuAdult}`,undefined,P);ck('parent cannot read another family',r.s===404);
r=await api('PATCH',`portal/student/${stuAdult}`,{phone:'1'},P);ck('parent cannot edit another family',r.s===404);
r=await api('GET',`portal/student/${stuAdult}`,undefined,S);ck('student reads own dashboard',r.s===200);
r=await api('GET',`portal/student/${stuKid}`,undefined,S);ck('student cannot read other student',r.s===404);
r=await api('GET','portal/student/99999',undefined,S);ck('nonexistent id looks the same as forbidden',r.s===404);
r=await api('GET',`portal/student/${stuAdult}`);ck('anonymous blocked',r.s===401);
r=await api('PATCH',`portal/student/${stuAdult}`,{phone:'0300 111',timezone:'Europe/London',full_name:'Hacker',status:'left'},S);ck('student updates permitted fields',r.s===200);
ck('student cannot change name/status',(()=>{const s=env.DB.raw.prepare('SELECT * FROM students WHERE id=?').get(stuAdult);return s.full_name==='Ahmed Khan'&&s.status==='active'&&s.phone==='0300 111'})());
for(const p of ['admin/students','admin/stats','admin/users','admin/admissions','admin/fees','admin/email-log','admin/content?type=dua']){
  for(const [j,who] of [[S,'student'],[P,'parent']]){r=await api('GET',p,undefined,j);ck(`${who} blocked from ${p}`,r.s===403,r)}
  r=await api('GET',p);ck('anonymous blocked from '+p,r.s===401)}
r=await api('POST','admin/users',{role:'admin',email:'x@x.test',name:'X'},S);ck('student cannot create admin',r.s===403);
r=await api('PUT','admin/fees/1/status',{status:'paid'},P);ck('parent cannot mark fees paid',r.s===403);

// ---- admin: schedules, classes, attendance ----
const enr=env.DB.raw.prepare('SELECT id FROM enrollments WHERE student_id=?').get(stuAdult).id;
r=await api('POST','admin/schedules',{enrollment_id:enr,weekday:1,start_time:'18:00',duration_min:30,timezone:'Europe/London'},A);ck('create weekly schedule',r.s===201,r);
r=await api('POST','admin/schedules',{enrollment_id:enr,weekday:9,start_time:'18:00'},A);ck('schedule validates weekday',r.s===400);
r=await api('POST','admin/schedules',{enrollment_id:enr,weekday:1,start_time:'25:00'},A);ck('schedule validates time',r.s===400);
r=await api('POST','admin/classes-generate',{weeks:3,from:'2030-01-01'},A);ck('generate classes',r.s===200&&r.j.created>=3,r);
r=await api('POST','admin/classes-generate',{weeks:3,from:'2030-01-01'},A);ck('generate classes is idempotent',r.j.created===0);
const cl=env.DB.raw.prepare('SELECT id FROM classes WHERE enrollment_id=? ORDER BY class_date').all(enr);
r=await api('PUT',`admin/attendance/${cl[0].id}`,{status:'present'},A);ck('mark present',r.s===200);
r=await api('PUT',`admin/attendance/${cl[1].id}`,{status:'absent',note:'Sick'},A);ck('mark absent',r.s===200);
r=await api('PUT',`admin/attendance/${cl[0].id}`,{status:'absent'},A);ck('correct attendance',r.s===200&&env.DB.raw.prepare('SELECT status FROM attendance WHERE class_id=?').get(cl[0].id).status==='absent');
r=await api('PUT',`admin/attendance/${cl[0].id}`,{status:'late'},A);ck('attendance only present/absent',r.s===400);
r=await api('PUT',`admin/attendance/${cl[0].id}`,{status:'present'},S);ck('student cannot mark attendance',r.s===403);
await api('PUT',`admin/attendance/${cl[0].id}`,{status:'present'},A);
r=await api('GET','admin/attendance-summary',undefined,A);ck('attendance summary',r.j.items.some(i=>i.student==='Ahmed Khan'&&i.present===1&&i.absent===1),r);
r=await api('GET',`portal/student/${stuAdult}`,undefined,S);ck('student sees attendance and schedule',r.j.attendance.present===1&&r.j.attendance.absent===1&&r.j.schedules.length===1&&r.j.classes.length>=3,r.j&&r.j.attendance);
let n1=sent.length;r=await api('PUT',`admin/classes/${cl[2].id}`,{class_date:'2030-02-01',start_time:'19:00'},A);ck('schedule change emails student',r.s===200&&sent.length>n1&&lastMail('ahmed@x.test').subject.includes('Schedule'));
r=await api('PUT',`admin/classes/${cl[2].id}`,{class_date:'2030-02-31'},A);ck('invalid date rejected',r.s===400);

// ---- fees & payments ----
r=await api('POST','admin/fees-generate',{month:'2020-01'},A);ck('generate monthly fees',r.s===200&&r.j.created===2,r);
r=await api('POST','admin/fees-generate',{month:'2020-01'},A);ck('fee generation idempotent',r.j.created===0);
r=await api('POST','admin/fees-overdue',{},A);ck('mark overdue endpoint',r.s===200&&r.j.updated===2,r);
const fee=env.DB.raw.prepare('SELECT id FROM fees WHERE student_id=?').get(stuAdult).id;
n1=sent.length;r=await api('PUT',`admin/fees/${fee}/status`,{status:'paid',reference:'TXN123',paid_on:'2030-01-12'},A);ck('mark fee paid + payment record',r.s===200&&env.DB.raw.prepare('SELECT COUNT(*) n FROM payments WHERE fee_id=?').get(fee).n===1);
ck('payment confirmation email',sent.length>n1&&lastMail('ahmed@x.test').subject.includes('Payment'));
r=await api('PUT',`admin/fees/${fee}/status`,{status:'bogus'},A);ck('fee status validated',r.s===400);
r=await api('GET',`portal/student/${stuAdult}`,undefined,S);ck('student sees fee status + payment history',r.j.fees[0].status==='paid'&&r.j.payments.length===1&&r.j.payments[0].reference==='TXN123');
r=await api('GET',`portal/student/${stuKid}`,undefined,P);ck('parent sees fee info',r.j.fees.length===1&&r.j.fees[0].status==='overdue');
n1=sent.length;r=await api('POST','admin/fees-remind',{},A);ck('fee reminders emailed (overdue only)',r.j.reminded===1&&sent.length===n1+1,r);

// ---- progress reports ----
const enrKid=env.DB.raw.prepare('SELECT id FROM enrollments WHERE student_id=?').get(stuKid).id;
r=await api('POST','admin/reports',{student_id:stuAdult,enrollment_id:enrKid,month:'2030-01'},A);ck('report enrollment must match student',r.s===400);
r=await api('POST','admin/reports',{student_id:stuKid,enrollment_id:enrKid,month:'2030-01',progress:'Completed lessons 1-5',tajweed:'Improving makharij',rating:4},A);ck('create report',r.s===201,r);const rep=r.j.id;
r=await api('GET',`portal/student/${stuKid}`,undefined,P);ck('unpublished report hidden from parent',r.j.reports.length===0);
n1=sent.length;r=await api('POST',`admin/reports/${rep}/publish`,{},A);ck('publish report emails family',r.s===200&&sent.length>n1&&lastMail('ali@x.test').subject.includes('progress report'));
r=await api('GET',`portal/student/${stuKid}`,undefined,P);ck('published report visible to parent',r.j.reports.length===1&&r.j.reports[0].progress.includes('lessons'));
r=await api('PUT',`admin/reports/${rep}`,{progress:'x'},P);ck('parent cannot edit reports',r.s===403);

// ---- teachers / courses / CMS ----
r=await api('GET','public/teachers');ck('public teachers list',r.j.teachers.length===5&&r.j.teachers[4].courses.length===0&&r.j.teachers[0].courses.length===4);
ck('no invented bio for Faheem',r.j.teachers[4].bio===null);
r=await api('PUT',`admin/teachers/${teacher}/courses`,{course_ids:[1,2]},A);ck('assign teacher courses',r.s===200);
r=await api('PUT',`admin/teachers/${teacher}`,{bio:'Verified bio text',photo_light:'https://evil.test/x.png'},A);ck('teacher photo must be a site path',r.s===400);
r=await api('PUT',`admin/teachers/${teacher}`,{bio:'Verified bio text',availability:'Evenings PKT'},A);ck('edit teacher profile',r.s===200);
r=await api('POST','admin/courses',{name_en:'New'},A);ck('cannot add extra courses',r.s===404||r.s===405);
r=await api('DELETE',`admin/courses/1`,undefined,A);ck('cannot delete courses',r.s===404||r.s===405);
r=await api('POST','admin/content',{type:'dua',slug:'t1',data:{arabic:'x'}},A);ck('dua requires translations',r.s===400);
r=await api('POST','admin/content',{type:'dua',slug:'t1',data:{arabic:'اللهم',translation_en:'O Allah',translation_ur:'اے اللہ',category:'daily'}},A);ck('add dua',r.s===201);const duaId=r.j.id;
r=await api('POST','admin/content',{type:'dua',slug:'t1',data:{arabic:'ا',translation_en:'a',translation_ur:'ا',category:'daily'}},A);ck('duplicate slug rejected',r.s===409);
r=await api('GET','public/content?type=dua');ck('published dua visible publicly',r.j.items.length===1&&r.j.items[0].slug==='t1');
r=await api('PUT',`admin/content/${duaId}`,{type:'dua',slug:'t1',published:false,data:{arabic:'اللهم',translation_en:'O Allah',translation_ur:'اے اللہ',category:'daily'}},A);ck('unpublish dua',r.s===200);
r=await api('GET','public/content?type=dua');ck('unpublished dua hidden',r.j.items.length===0);
r=await api('POST','admin/content',{type:'setting',slug:'social',data:{facebook:'javascript:alert(1)'}},A);ck('social link must be https',r.s===400);
r=await api('POST','admin/content',{type:'blogpost',slug:'x<y',data:{title:'a',body:'b',category:'c'}},A);ck('slug validated',r.s===400);
r=await api('DELETE',`admin/content/${duaId}`,undefined,A);ck('delete content',r.s===200);
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64').toString('base64');
r=await api('POST','admin/media',{name:'t.png',mime:'image/png',data:png},A);ck('upload image',r.s===201,r);
const mr=await handle(new Request(ORIGIN+r.j.src),env);ck('media served with correct type',mr.status===200&&mr.headers.get('content-type')==='image/png');
r=await api('POST','admin/media',{name:'e.png',mime:'image/png',data:Buffer.from('<script>alert(1)</script>').toString('base64')},A);ck('fake image rejected',r.s===400);
r=await api('POST','admin/media',{name:'e.svg',mime:'image/svg+xml',data:png},A);ck('svg uploads refused',r.s===400);
// users & tests
r=await api('POST','admin/users',{role:'parent',email:'p2@x.test',name:'Parent Two'},A);ck('admin creates parent with invite email',r.s===201&&!!lastMail('p2@x.test'));
r=await api('GET','admin/users',undefined,A);ck('users list never exposes hashes',r.s===200&&!/pass_hash|pass_salt|iters/.test(r.t));
r=await api('PATCH',`admin/users/${env.DB.raw.prepare("SELECT id FROM users WHERE role='admin'").get().id}`,{active:false},A);ck('admin cannot deactivate self',r.s===400);
const ahmedId=env.DB.raw.prepare("SELECT id FROM users WHERE email='ahmed@x.test'").get().id;
r=await api('PATCH',`admin/users/${ahmedId}`,{active:false},A);r=await api('GET','auth/me',undefined,S);ck('deactivated user is signed out',r.j.user===null);
r=await api('GET','admin/tests',undefined,A);ck('level tests visible to admin',r.j.items.length===1&&r.j.items[0].status==='awaiting review');
n1=sent.length;r=await api('PUT',`admin/tests/${r.j.items[0].id}`,{confirmed_level:'Qaida',teacher_note:'Revise makharij'},A);ck('teacher confirms level and emails',r.s===200&&sent.length===n1+1);
// ---- admin assigns logins and passwords ----
{ const sid=env.DB.raw.prepare("INSERT INTO students(full_name,is_child) VALUES('Login Test Student',0)").run().lastInsertRowid;
  r=await api('POST',`admin/students/${sid}/login`,{kind:'student',email:'assign1@x.test',password:'short'},A);ck('assigned password must follow the rules',r.s===400);
  r=await api('POST',`admin/students/${sid}/login`,{kind:'student',email:'assign1@x.test',password:'Qalam2026pass',name:'Login Test Student'},A);ck('admin assigns student login',r.s===201);
  const lg=await api('POST','auth/login',{email:'assign1@x.test',password:'Qalam2026pass'});ck('assigned student can log in',lg.s===200&&lg.j.user&&lg.j.user.role==='student');
  ck('student record linked to the new login',!!env.DB.raw.prepare('SELECT user_id FROM students WHERE id=?').get(sid).user_id);
  r=await api('POST',`admin/students/${sid}/login`,{kind:'parent',email:'assignp@x.test',password:'Hifz2026family',name:'Parent Of Test'},A);ck('admin assigns parent login',r.s===201);
  const pl=await api('POST','auth/login',{email:'assignp@x.test',password:'Hifz2026family'});ck('assigned parent can log in',pl.s===200&&pl.j.user.role==='parent');
  r=await api('POST',`admin/students/${sid}/login`,{kind:'student',email:'assignp@x.test',password:'Another2026pw'},A);ck('login email already used is refused',r.s===409);
  const uid=env.DB.raw.prepare('SELECT user_id u FROM students WHERE id=?').get(sid).u;
  r=await api('POST',`admin/users/${uid}/password`,{password:'NewPass2026ok'},A);ck('admin resets password',r.s===200);
  r=await api('POST','auth/login',{email:'assign1@x.test',password:'Qalam2026pass'});ck('old password stops working',r.s===401);
  r=await api('POST','auth/login',{email:'assign1@x.test',password:'NewPass2026ok'});ck('new password works',r.s===200);
  r=await api('POST',`admin/users/${uid}/password`,{password:'NewPass2026ok'},S);ck('student cannot set passwords',(r.s===401||r.s===403));
  r=await api('POST',`admin/students/${sid}/login`,{kind:'student',email:'x@y.test',password:'Whatever2026ab'},S);ck('student cannot assign logins',(r.s===401||r.s===403));
  r=await api('POST','admin/users',{role:'parent',email:'direct@x.test',name:'Direct Parent',password:'Maktab2026pass'},A);ck('admin creates account with password and no email',r.s===201&&r.j.password_set===true,JSON.stringify(r.j));
  r=await api('PATCH',`admin/users/${uid}`,{email:'assign2@x.test'},A);ck('admin edits login email',r.s===200);
  r=await api('GET','admin/audit',undefined,A);ck('activity log lists changes',r.s===200&&r.j.items.length>3);
  r=await api('GET','admin/audit',undefined,S);ck('students cannot read the activity log',(r.s===401||r.s===403));
  r=await api('GET','admin/stats',undefined,A);ck('extended stats',r.s===200&&Array.isArray(r.j.paid_month)&&typeof r.j.teachers==='number');
}
r=await api('GET','admin/stats',undefined,A);ck('dashboard stats',r.s===200&&r.j.students>=2);
r=await api('GET','admin/email-log',undefined,A);ck('email log recorded',r.j.items.length>10);
// email failure doesn't break the workflow
globalThis.__failMail=true;r=await api('POST','trials',{...trial,email:'fail@x.test'});ck('trial still recorded when email service fails',r.s===201&&env.DB.raw.prepare("SELECT status FROM email_log WHERE to_addr='fail@x.test'").get().status==='failed');globalThis.__failMail=false;
// logout
r=await api('POST','auth/logout',{},P);r=await api('GET','auth/me',undefined,P);ck('logout ends session',r.j.user===null);
// input safety
r=await api('POST','trials',{...trial,name:'<img src=x onerror=alert(1)>'});ck('markup stored as text only (escaped on display)',r.s===201);
r=await api('POST','auth/login','not json',null);ck('malformed JSON handled',r.s===400||r.s===401||r.s===500&&false,r.s);
r=await api('GET','nope');ck('unknown route 404',r.s===404);
r=await api('DELETE','auth/me');ck('wrong method 405',r.s===405);
console.log(`PASSED ${pass} FAILED ${fail}`);process.exit(fail?1:0);
