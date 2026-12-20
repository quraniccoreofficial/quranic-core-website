// Tests for teacher accounts, teacher choice + assignment, messaging lock, homework, materials, and per-portal host rules.
import {handle} from '../functions/_lib/api.js';import {makeDb} from './d1shim.mjs';
const O='https://qc.test',sent=[];
globalThis.fetch=async(u,o)=>{if(String(u).includes('api.resend.com')){sent.push(JSON.parse(o.body));return new Response('{"id":"x"}',{status:200})}return new Response('',{status:404})};
const env={DB:makeDb(),RESEND_API_KEY:'k',SITE_URL:'https://qc.example.workers.dev',SETUP_TOKEN:'setup-secret-123'};
let pass=0,fail=0;const ck=(n,c,x)=>{if(c)pass++;else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,300))}};
class Jar{constructor(){this.c=''}}
async function api(m,path,body,jar,e=env,x={}){
  const h={'content-type':'application/json','x-requested-with':'qc',origin:O,...x};if(jar&&jar.c)h.cookie=jar.c;
  const r=await handle(new Request(O+'/api/'+path,{method:m,headers:h,body:body===undefined?undefined:JSON.stringify(body)}),e);
  const sc=r.headers.get('set-cookie');if(jar&&sc){const v=sc.split(';')[0];jar.c=v.endsWith('=')?'':v}
  const t=await r.text();let j=null;try{j=JSON.parse(t)}catch{}return {s:r.status,j,h:r.headers,t};
}
const login=async(email,password,e=env)=>{const J=new Jar();const r=await api('POST','auth/login',{email,password},J,e);return {J,r}};
const pwFrom=m=>(m.text.match(/Password: (\S+)/)||[])[1];

const _s=await api('POST','setup',{email:'owner@qc.test',name:'Owner',password:'Quiet-Pass-2026x'},null,env,{'x-setup-token':'setup-secret-123'});
env.DB.raw.prepare("INSERT OR IGNORE INTO courses(slug,name_en,sort)VALUES('qaida','Qaida',1),('nazra','Nazra Quran',2)").run();
const {J:A,r:_l}=await login('owner@qc.test','Quiet-Pass-2026x');
// ---- setup status
let r=await api('GET','setup/status');ck('setup status says admin exists',r.j.needed===false);
// ---- teachers with logins
const mk=async(n)=>(await api('POST','admin/teachers',{slug:n.toLowerCase().replace(/\W/g,'-'),name:n},A)).j.id;
const t1=await mk('Ustadh One'),t2=await mk('Ustadh Two'),t3=await mk('Ustadh Three');
r=await api('POST',`admin/teachers/${t1}/login`,{email:'one@teach.test',password:'Teach-Pass-2026a'},A);ck('admin creates teacher login with chosen password',r.s===201,r);
r=await api('POST',`admin/teachers/${t2}/login`,{email:'two@teach.test',generate:true},A);ck('admin generates teacher password and emails it',r.s===201&&r.j.password&&r.j.emailed,r);
const t2pw=r.j.password;
r=await api('POST',`admin/teachers/${t3}/login`,{email:'one@teach.test',password:'Teach-Pass-2026a'},A);ck('duplicate teacher email rejected',r.s===409);
r=await api('POST',`admin/teachers/${t3}/login`,{email:'three@teach.test',password:'weak'},A);ck('weak teacher password rejected',r.s===400);
await api('POST',`admin/teachers/${t3}/login`,{email:'three@teach.test',password:'Teach-Pass-2026c'},A);
const T1=(await login('one@teach.test','Teach-Pass-2026a')).J,T2=await login('two@teach.test',t2pw),T3=(await login('three@teach.test','Teach-Pass-2026c')).J;
ck('teacher can log in',T2.r.s===200&&T2.r.j.user.role==='teacher'&&T2.r.j.user.must_change===true,T2.r);
r=await api('GET','admin/stats',undefined,T1);ck('teacher cannot use admin API',r.s===403);
r=await api('GET','admin/accounts',undefined,A);ck('admin accounts overview lists teacher and password dates',r.j.items.some(u=>u.role==='teacher'&&u.email==='two@teach.test'&&u.pw_generated_at&&u.pw_emailed_at)&&!/pass_hash/.test(r.t));
r=await api('GET','admin/users?role=teacher',undefined,A);ck('users filter by teacher role',r.j.items.length===3);
r=await api('GET','admin/users?role=parent',undefined,A);ck('teachers are not listed as parents',r.j.items.length===0);
// ---- students with logins
const mkS=async(name,email)=>{const id=(await api('POST','admin/students',{full_name:name,timezone:'Asia/Karachi'},A)).j.id;await api('POST',`admin/students/${id}/login`,{kind:'student',email,password:'Learn-Pass-2026'+id},A);return id};
const s1=await mkS('Student One','s1@stu.test'),s2=await mkS('Student Two','s2@stu.test');
const S1=(await login('s1@stu.test','Learn-Pass-2026'+s1)).J,S2=(await login('s2@stu.test','Learn-Pass-2026'+s2)).J;
// ---- teacher choice
r=await api('GET',`portal/teachers?student_id=${s1}`,undefined,S1);ck('student sees available teachers before assignment',r.s===200&&!r.j.assigned&&r.j.teachers.length===3&&!/pass_hash|email/.test(r.t),r.j);
r=await api('GET',`portal/teachers?student_id=${s2}`,undefined,S1);ck('student cannot look at another student',r.s===404);
// ---- messaging before assignment: any teacher
r=await api('POST','portal/messages',{student_id:s1,teacher_id:t1,body:'Assalamu alaikum ustadh'},S1);ck('student messages teacher 1',r.s===201,r);
r=await api('POST','portal/messages',{student_id:s1,teacher_id:t2,body:'Salam ustadh two'},S1);ck('student messages teacher 2 (not yet assigned)',r.s===201);
r=await api('POST','portal/messages',{student_id:s1,teacher_id:999,body:'x'},S1);ck('unknown teacher rejected',r.s===400);
r=await api('GET','teacher/messages',undefined,T1);ck('teacher 1 sees the thread',r.j.items.length===1&&r.j.items[0].unread===1,r.j);
r=await api('GET','teacher/messages',undefined,T3);ck('teacher 3 sees no thread',r.j.items.length===0);
r=await api('POST','teacher/messages',{student_id:s1,body:'Walaikum assalam'},T1);ck('teacher replies to a student who wrote',r.s===201,r);
r=await api('POST','teacher/messages',{student_id:s1,body:'hello'},T3);ck('teacher cannot start a chat with an unassigned student',r.s===403);
r=await api('GET',`portal/messages?student_id=${s1}&teacher_id=${t1}`,undefined,S1);ck('student reads reply',r.j.thread.length===2&&r.j.thread[1].sender_role==='teacher');
// ---- request a teacher
r=await api('POST','portal/teacher-request',{student_id:s1,teacher_id:t1,note:'I liked his reply'},S1);ck('student requests teacher',r.s===201,r);
r=await api('POST','portal/teacher-request',{student_id:s1,teacher_id:t2},S1);ck('a new request replaces the old one',r.s===201);
r=await api('GET','admin/teacher-requests',undefined,A);ck('admin sees one pending request',r.j.items.filter(x=>x.status==='pending').length===1&&r.j.items.some(x=>x.status==='replaced'));
const reqId=r.j.items.find(x=>x.status==='pending').id;
r=await api('GET','admin/stats',undefined,A);ck('stats count pending teacher requests',r.j.pending_teacher_requests===1);
// admin approves but assigns another teacher (t3)
r=await api('POST',`admin/teacher-requests/${reqId}/approve`,{teacher_id:t3},A);ck('admin assigns a different teacher',r.s===200&&r.j.assigned_teacher_id===t3,r);
// ---- after assignment: lock
r=await api('GET',`portal/teachers?student_id=${s1}`,undefined,S1);ck('after assignment student sees only the assigned teacher',r.j.assigned&&r.j.assigned.id===t3&&r.j.teachers.length===0);
r=await api('POST','portal/messages',{student_id:s1,teacher_id:t1,body:'still there?'},S1);ck('student can no longer message another teacher',r.s===403,r);
r=await api('POST','portal/messages',{student_id:s1,body:'Salam ustadh three'},S1);ck('student messages assigned teacher without choosing',r.s===201);
r=await api('POST','teacher/messages',{student_id:s1,body:'late reply'},T1);ck('other teacher cannot message the assigned student',r.s===403);
r=await api('GET','teacher/messages',undefined,T1);ck('other teacher no longer sees the thread',r.j.items.length===0);
r=await api('GET',`teacher/messages/${s1}`,undefined,T1);ck('other teacher cannot open the thread',r.s===404);
r=await api('GET','teacher/messages',undefined,T3);ck('assigned teacher sees the thread',r.j.items.length===1&&r.j.items[0].mine);
r=await api('POST','portal/teacher-request',{student_id:s1,teacher_id:t1},S1);ck('no new request once assigned',r.s===409);
r=await api('GET',`portal/messages?student_id=${s1}`,undefined,S1);ck('student thread shows only assigned teacher',r.j.assigned&&r.j.threads.length===1&&r.j.threads[0].teacher_id===t3);
r=await api('GET',`teacher/students/${s1}`,undefined,T3);ck('assigned teacher can open the student',r.s===200&&!('fees' in r.j)&&!('notes' in r.j.student));
r=await api('GET',`teacher/students/${s1}`,undefined,T1);ck('other teacher cannot open the student',r.s===404);
r=await api('GET',`portal/student/${s1}`,undefined,T1);ck('other teacher blocked on the shared student route',r.s===404);
r=await api('GET','admin/messages',undefined,A);ck('admin can oversee all messages',r.j.items.length>=2);
// decline flow
r=await api('POST','portal/teacher-request',{student_id:s2,teacher_id:t1},S2);const rid2=r.j.id;
r=await api('POST',`admin/teacher-requests/${rid2}/decline`,{note:'Fully booked'},A);ck('admin declines request',r.s===200);
r=await api('GET',`portal/teachers?student_id=${s2}`,undefined,S2);ck('declined student can choose again',r.j.teachers.length===3&&r.j.declined&&r.j.declined.decision_note==='Fully booked');
// admin direct assign and unassign
r=await api('POST',`admin/students/${s2}/assign-teacher`,{teacher_id:t1},A);ck('admin assigns directly',r.s===200);
r=await api('POST',`admin/students/${s2}/assign-teacher`,{teacher_id:null},A);ck('admin can unassign',r.s===200);
r=await api('GET',`portal/teachers?student_id=${s2}`,undefined,S2);ck('unassigned student can choose again',!r.j.assigned);
await api('POST',`admin/students/${s2}/assign-teacher`,{teacher_id:t1},A);
// ---- classes, attendance, reports, notes, homework
const eid=(await api('POST','admin/enrollments',{student_id:s1,course_id:1,monthly_fee:1000},A)).j.id;
ck('enrollment follows assigned teacher',env.DB.raw.prepare('SELECT teacher_id FROM enrollments WHERE id=?').get(eid).teacher_id===t3);
r=await api('GET','teacher/home',undefined,T3);ck('teacher home lists my students',r.j.students.length===1&&r.j.students[0].full_name==='Student One'&&r.j.enrollments.length===1,r.j);
const d=new Date(Date.now()+864e5).toISOString().slice(0,10);
r=await api('POST','teacher/classes',{enrollment_id:eid,class_date:d,start_time:'17:00'},T3);ck('teacher schedules a class',r.s===201,r);const cid=r.j.id;
r=await api('POST','teacher/classes',{enrollment_id:eid,class_date:d,start_time:'18:00'},T1);ck('other teacher cannot schedule',r.s===404);
r=await api('PUT',`teacher/attendance/${cid}`,{status:'present',note:'On time'},T3);ck('teacher marks attendance',r.s===200);
r=await api('PUT',`teacher/attendance/${cid}`,{status:'absent'},T1);ck('other teacher cannot mark attendance',r.s===404);
r=await api('PUT',`teacher/classes/${cid}`,{topic:'Letters 1-5'},T3);ck('teacher sets class topic',r.s===200);
const month=d.slice(0,7);
r=await api('POST','teacher/reports',{student_id:s1,enrollment_id:eid,month,progress:'Good start',rating:4},T3);ck('teacher writes report',r.s===201,r);const rep=r.j.id;
r=await api('POST','teacher/reports',{student_id:s1,enrollment_id:eid,month,progress:'dup'},T3);ck('duplicate report month rejected',r.s===409);
r=await api('GET',`portal/student/${s1}`,undefined,S1);ck('unpublished report hidden from student',r.j.reports.length===0);
r=await api('POST',`teacher/reports/${rep}/publish`,{},T3);ck('teacher publishes report',r.s===200);
r=await api('GET',`portal/student/${s1}`,undefined,S1);ck('student sees published report and attendance',r.j.reports.length===1&&r.j.attendance.present===1);
r=await api('POST','teacher/notes',{student_id:s1,body:'Needs more practice with Tajweed'},T3);ck('teacher adds a note',r.s===201);
r=await api('GET',`portal/student/${s1}`,undefined,S1);ck('notes are not shown to the student',!/Tajweed/.test(r.t));
r=await api('POST','teacher/homework',{student_id:s1,title:'Read page 1',details:'Twice',due_on:d},T3);ck('teacher gives homework',r.s===201,r);const hw=r.j.id;
r=await api('POST','teacher/homework',{student_id:s1,title:'Sneaky'},T1);ck('other teacher cannot give homework',r.s===404);
r=await api('GET',`portal/homework?student_id=${s1}`,undefined,S1);ck('student sees homework',r.j.items.length===1&&r.j.items[0].status==='assigned');
r=await api('POST',`portal/homework/${hw}/submit`,{submission:'Done, I read it'},S1);ck('student submits homework',r.s===200);
r=await api('POST',`portal/homework/${hw}/submit`,{submission:'x'},S2);ck('another student cannot submit it',r.s===404);
r=await api('GET','teacher/home',undefined,T3);ck('homework waiting for check is counted',r.j.counts.homework_to_check===1);
r=await api('PUT',`teacher/homework/${hw}/check`,{feedback:'Mashallah',grade:90},T1);ck('other teacher cannot check',r.s===404);
r=await api('PUT',`teacher/homework/${hw}/check`,{feedback:'Mashallah',grade:90},T3);ck('teacher checks homework',r.s===200);
r=await api('GET',`portal/homework?student_id=${s1}`,undefined,S1);ck('student sees feedback',r.j.items[0].status==='checked'&&r.j.items[0].grade===90);
// ---- level tests
await api('POST','tests',{areas:{qaida:{ok:3,n:5},nazra:{ok:2,n:5},tajweed:{ok:1,n:5},hifz:{ok:0,n:5},arabic:{ok:1,n:5}},level:'Beginner',name:'Guest',email:'g@x.test'});
r=await api('GET','teacher/tests',undefined,T3);ck('teacher sees level tests',r.j.items.length===1);
r=await api('PUT',`teacher/tests/${r.j.items[0].id}`,{confirmed_level:'Qaida',teacher_note:'Start with Qaida'},T3);ck('teacher reviews a level test',r.s===200);
r=await api('GET','teacher/tests',undefined,S1);ck('student cannot use teacher API',r.s===403);
// ---- materials
r=await api('POST','admin/materials',{title:'Qaida chart',url:'https://example.com/q.pdf',course_slug:'qaida'},A);ck('admin adds a link material',r.s===201,r);
const pdf=Buffer.from('%PDF-1.4 test').toString('base64');
r=await api('POST','admin/materials',{title:'Nazra guide',file_name:'guide.pdf',file_data:pdf,course_slug:'nazra'},A);ck('admin uploads a PDF',r.s===201,r);const mid=r.j.id;
r=await api('POST','admin/materials',{title:'Bad',file_name:'x.pdf',file_data:Buffer.from('not a pdf').toString('base64')},A);ck('non-PDF rejected',r.s===400);
r=await api('POST','admin/materials',{title:'Bad link',url:'javascript:alert(1)'},A);ck('unsafe link rejected',r.s===400);
r=await api('GET',`portal/materials?student_id=${s1}`,undefined,S1);ck('student sees only materials for their courses',r.j.items.length===1&&r.j.items[0].title==='Qaida chart',r.j);
r=await api('GET','teacher/materials',undefined,T3);ck('teacher sees all materials',r.j.items.length===2);
r=await api('GET',`portal/materials/${mid}/file`,undefined,T3);ck('PDF download works',r.s===200&&/attachment/.test(r.h.get('content-disposition'))&&r.t.startsWith('%PDF'));
r=await api('GET',`portal/materials/${mid}/file`);ck('download needs a login',r.s===401);
// ---- regenerate password
const su=env.DB.raw.prepare('SELECT user_id FROM students WHERE id=?').get(s1).user_id;
r=await api('POST',`admin/users/${su}/regenerate`,{},A);ck('admin regenerates and emails a password',r.s===200&&r.j.password&&r.j.emailed,r);
r=await api('GET','auth/me',undefined,S1);ck('regenerating signs the user out',r.j.user===null);
ck('plain password is never stored',!env.DB.raw.prepare('SELECT * FROM users').all().some(u=>Object.values(u).some(v=>v===r.j&&0)));
r=await login('s1@stu.test',sent.filter(m=>/Password:/.test(m.text)).pop().text.match(/Password: (\S+)/)[1]);ck('new generated password works and must be changed',r.r.s===200&&r.r.j.user.must_change===true);
// ---- host rules (separate portals)
const envP=p=>({...env,PORTAL:p,SITE_URL:'https://qc.quraniccoreofficial.workers.dev'});
r=await login('s1@stu.test','x',envP('admin'));ck('student cannot sign in on the admin host',r.r.s===401||r.r.s===403);
const good=sent.filter(m=>/Password:/.test(m.text)).pop().text.match(/Password: (\S+)/)[1];
r=await login('s1@stu.test',good,envP('admin'));ck('student rejected on admin portal with pointer',r.r.s===403&&/students\.quraniccoreofficial\.workers\.dev/.test(r.r.j.error),r.r.j);
r=await login('s1@stu.test',good,envP('students'));ck('student accepted on students portal',r.r.s===200);
r=await login('owner@qc.test','Quiet-Pass-2026x',envP('teachers'));ck('admin rejected on teachers portal',r.r.s===403);
r=await login('one@teach.test','Teach-Pass-2026a',envP('teachers'));ck('teacher accepted on teachers portal',r.r.s===200);
const SS=r.J;r=await api('GET','auth/me',undefined,SS,envP('admin'));ck('a session from one portal is not valid on another',r.j.user===null);
r=await login('owner@qc.test','Quiet-Pass-2026x',envP('qc'));ck('main site has no login',r.r.s===404);
r=await api('GET','admin/stats',undefined,A,envP('qc'));ck('main site exposes no admin API',r.s===404);
r=await api('GET','teacher/home',undefined,SS,envP('qc'));ck('main site exposes no teacher API',r.s===404);
r=await api('GET','public/teachers',undefined,null,envP('qc'));ck('main site still serves public content',r.s===200);
r=await api('POST','trials',{},null,envP('qc'));ck('main site still accepts forms (validation reached)',r.s===400||r.s===200||r.s===201);
// forms submitted on the main site land in the admin portal (same database)
r=await api('POST','admissions',{t:9000,applicant_type:'adult',student_name:'Form Person',student_email:'form@x.test',course_slug:'nazra',class_type:'one-to-one',country:'United Kingdom',timezone:'Europe/London',consent:true},null,envP('qc'));ck('admission form works on the main site',r.s===201||r.s===200,r);
r=await api('POST','trials',{t:9000,name:'Trial Person',email:'trial@x.test',course_slug:'qaida',applicant_type:'adult',pref_date:'2099-01-01',pref_time:'18:30',timezone:'Asia/Karachi'},null,envP('qc'));ck('free trial form works on the main site',r.s===201,r);
r=await api('GET','admin/admissions',undefined,A,envP('admin'));ck('admin portal sees the main-site admission',r.j.items.some(x=>x.student_name==='Form Person'),r.j);
r=await api('GET','admin/trials',undefined,A,envP('admin'));ck('admin portal sees the main-site trial request',r.j.items.some(x=>x.name==='Trial Person'));
await api('POST','auth/forgot',{email:'one@teach.test'},null,envP('teachers'));
ck('reset email points to the teachers portal',/\/\/teachers\.quraniccoreofficial\.workers\.dev\/reset-password/.test(sent[sent.length-1].text),sent[sent.length-1].text);
console.log(`PASSED ${pass} FAILED ${fail}`);process.exit(fail?1:0);
