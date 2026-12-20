// Portal features: teacher accounts, teacher choice + admin assignment, in-site messaging, homework, materials.
// These routes are merged in front of the base routes by api.js.
import {HttpError,bad,forbid,notFound,one,all,run,audit,clean,str,email as vEmail,oneOf,intIn,isDate,isMonth,isTime,checkPasswordRules,mail,portalUrl,throttled,noteAttempt,safeEq} from './core.js';
import {ok,body,need,ip,today,field,pick,ENT,notifyStudent,setPassword,safeJson,dupe,issueCredentials,studentBundle,testsList,testUpdate} from './handlers.js';
import {allowedStudents} from './core.js';

const dt=()=>new Date().toISOString().slice(0,19).replace('T',' ');
async function myTeacher(c){const t=await one(c.env,'SELECT * FROM teachers WHERE user_id=? AND active=1',c.user.id);if(!t)throw new HttpError(403,'Your teacher profile is not active. Please contact the academy.');return t}
async function studentOf(c,id){ // a student/parent/admin may reach only their own students; a teacher only assigned ones
  id=+id;const al=await allowedStudents(c.env,c.user);if(al&&!al.includes(id))throw notFound();
  const s=await one(c.env,'SELECT * FROM students WHERE id=?',id);if(!s)throw notFound();return s;
}
const teacherCard=t=>t&&{id:t.id,name:t.name,role:t.role,bio:t.bio,languages:t.languages,experience:t.experience,photo_light:t.photo_light,photo_dark:t.photo_dark};
async function teacherUser(env,teacherId){return one(env,'SELECT u.email,u.name FROM teachers t JOIN users u ON u.id=t.user_id WHERE t.id=?',teacherId)}
const MSG_MAX=2000;

// ---------- admin: teacher logins ----------
async function teacherLogin(c,tid){
  tid=+tid;const b=await body(c),t=await one(c.env,'SELECT * FROM teachers WHERE id=?',tid);if(!t)throw notFound();
  const em=vEmail(b.email),name=str(b.name||t.name,'Name',2,100),pw=String(b.password||'');
  const gen=b.generate===true||!pw;if(!gen){const e=checkPasswordRules(pw,em);if(e)throw bad(e,{field:'Password'})}
  let uid=t.user_id;const ex=await one(c.env,'SELECT id,kind,role FROM users WHERE email=?',em);
  if(uid){
    if(ex&&ex.id!==uid)throw new HttpError(409,'That email address is already used by another account.');
    await run(c.env,'UPDATE users SET email=?,name=? WHERE id=?',em,name,uid);
  }else{
    if(ex)throw new HttpError(409,'That email address is already used by another account.');
    try{uid=(await run(c.env,"INSERT INTO users(email,name,role,kind)VALUES(?,?,'parent','teacher')",em,name)).meta.last_row_id}catch(x){throw dupe(x)}
    await run(c.env,'UPDATE teachers SET user_id=? WHERE id=?',uid,tid);
  }
  let out={user_id:uid,email:em};
  if(gen){const cr=await issueCredentials(c.env,c.request,uid,{send:b.send_email!==false});out={...out,password:cr.password,emailed:cr.emailed}}
  else{
    await setPassword(c.env,uid,pw);await run(c.env,"UPDATE users SET active=1,must_change=?,pw_generated_at=datetime('now') WHERE id=?",b.must_change===false?0:1,uid);
    await run(c.env,'DELETE FROM sessions WHERE user_id=?',uid);
    if(b.send_email===true)await mail(c.env,em,'Your Quranic Core teacher login',`Assalamu Alaikum ${name},\n\nYour teacher account is ready.\nLogin page: ${portalUrl(c.env,'teacher',c.request)}/login/\nEmail: ${em}\n\nThe academy will give you your password. You will be asked to change it at your first login.`,'account-setup');
  }
  await audit(c.env,c.user.id,'teacher login',tid);return ok(out,201);
}
async function regenerate(c,id){
  id=+id;const b=await body(c).catch(()=>({})),u=await one(c.env,'SELECT id FROM users WHERE id=?',id);if(!u)throw notFound();
  const cr=await issueCredentials(c.env,c.request,id,{send:b.send_email!==false});await audit(c.env,c.user.id,'regenerate password',id);
  return ok({password:cr.password,emailed:cr.emailed,email:cr.email});
}
async function accounts(c){
  const rows=await all(c.env,`SELECT u.id,u.email,u.name,COALESCE(u.kind,u.role) AS role,u.active,u.created_at,u.must_change,u.pw_generated_at,u.pw_emailed_at,u.pw_changed_at,u.last_login_at,(u.pass_hash IS NOT NULL) AS has_password,
   (SELECT group_concat(full_name,', ') FROM students WHERE user_id=u.id OR parent_user_id=u.id) AS students,
   (SELECT name FROM teachers WHERE user_id=u.id) AS teacher FROM users u ORDER BY u.id DESC LIMIT 1000`);
  return ok({items:rows});
}
async function setupStatus(c){const a=await one(c.env,"SELECT id FROM users WHERE role='admin' AND kind IS NULL");return ok({needed:!a,enabled:!!c.env.SETUP_TOKEN})}

// ---------- assignment ----------
async function assign(env,studentId,teacherId,by,note){
  const s=await one(env,'SELECT * FROM students WHERE id=?',studentId);
  if(!teacherId){
    await run(env,'UPDATE students SET assigned_teacher_id=NULL,assigned_at=NULL WHERE id=?',studentId);return;
  }
  await run(env,"UPDATE students SET assigned_teacher_id=?,assigned_at=datetime('now') WHERE id=?",teacherId,studentId);
  await run(env,'UPDATE enrollments SET teacher_id=? WHERE student_id=? AND status<>\'ended\'',teacherId,studentId);
  await run(env,"UPDATE teacher_requests SET status=CASE WHEN teacher_id=? THEN 'approved' ELSE 'replaced' END,assigned_teacher_id=?,decided_at=datetime('now'),decision_note=COALESCE(?,decision_note) WHERE student_id=? AND status='pending'",teacherId,teacherId,note||null,studentId);
  const t=await one(env,'SELECT name FROM teachers WHERE id=?',teacherId);
  await notifyStudent(env,studentId,'Your teacher — Quranic Core',`${t.name} has been assigned as your teacher. From now on your messages and classes are with ${t.name} only. Log in to your portal to say salam.`,'teacher-assigned');
  const tu=await teacherUser(env,teacherId);if(tu)await mail(env,tu.email,'New student assigned — Quranic Core',`Assalamu Alaikum ${tu.name},\n\n${s.full_name} has been assigned to you. You can see the student and send messages in your teacher portal.`,'teacher-assigned');
}
async function assignTeacher(c,sid){
  sid=+sid;const b=await body(c);if(!await one(c.env,'SELECT id FROM students WHERE id=?',sid))throw notFound();
  let tid=null;if(b.teacher_id!=null&&b.teacher_id!==''){tid=intIn(b.teacher_id,'Teacher',1,1e9);if(!await one(c.env,'SELECT id FROM teachers WHERE id=? AND active=1',tid))throw bad('Teacher not found or not active.')}
  await assign(c.env,sid,tid,c.user.id,clean(b.note));await audit(c.env,c.user.id,tid?'assign teacher':'unassign teacher',sid);return ok();
}
async function requestsList(c){
  return ok({items:await all(c.env,`SELECT r.*,s.full_name AS student,t.name AS teacher,a.name AS assigned_teacher,cur.name AS current_teacher FROM teacher_requests r JOIN students s ON s.id=r.student_id JOIN teachers t ON t.id=r.teacher_id LEFT JOIN teachers a ON a.id=r.assigned_teacher_id LEFT JOIN teachers cur ON cur.id=s.assigned_teacher_id ORDER BY (r.status='pending') DESC,r.id DESC LIMIT 300`)});
}
async function requestApprove(c,id){
  const b=await body(c).catch(()=>({})),r=await one(c.env,'SELECT * FROM teacher_requests WHERE id=?',+id);if(!r)throw notFound();
  if(r.status!=='pending')throw new HttpError(409,'This request has already been decided.');
  const tid=b.teacher_id?intIn(b.teacher_id,'Teacher',1,1e9):r.teacher_id;
  if(!await one(c.env,'SELECT id FROM teachers WHERE id=? AND active=1',tid))throw bad('Teacher not found or not active.');
  await assign(c.env,r.student_id,tid,c.user.id,str(b.note||'','Note',0,500)||null);await audit(c.env,c.user.id,'approve teacher request',r.id);return ok({assigned_teacher_id:tid});
}
async function requestDecline(c,id){
  const b=await body(c).catch(()=>({})),r=await one(c.env,'SELECT * FROM teacher_requests WHERE id=?',+id);if(!r)throw notFound();
  if(r.status!=='pending')throw new HttpError(409,'This request has already been decided.');
  const note=str(b.note||'','Note',0,500)||null;
  await run(c.env,"UPDATE teacher_requests SET status='declined',decision_note=?,decided_at=datetime('now') WHERE id=?",note,r.id);
  await notifyStudent(c.env,r.student_id,'Your teacher request — Quranic Core',`We could not assign the teacher you asked for.${note?' Note: '+note:''} You can choose another teacher in your portal, or the academy will assign one for you.`,'teacher-request-declined');
  await audit(c.env,c.user.id,'decline teacher request',r.id);return ok();
}

// ---------- student / parent: choose a teacher ----------
async function teacherOptions(c){
  need(c,'student','parent','admin');const s=await studentOf(c,c.url.searchParams.get('student_id'));
  const assigned=s.assigned_teacher_id?await one(c.env,'SELECT * FROM teachers WHERE id=?',s.assigned_teacher_id):null;
  const pending=await one(c.env,"SELECT r.id,r.teacher_id,r.note,r.created_at,t.name AS teacher FROM teacher_requests r JOIN teachers t ON t.id=r.teacher_id WHERE r.student_id=? AND r.status='pending'",s.id);
  const last=await one(c.env,"SELECT r.status,r.decision_note,r.decided_at FROM teacher_requests r WHERE r.student_id=? AND r.status IN('declined') ORDER BY r.id DESC LIMIT 1",s.id);
  let teachers=[];
  if(!assigned){ // other teachers are shown only until the admin assigns one
    teachers=await all(c.env,'SELECT id,name,role,bio,languages,experience,photo_light,photo_dark FROM teachers WHERE active=1 AND user_id IS NOT NULL ORDER BY sort,id');
    for(const t of teachers)t.courses=await all(c.env,'SELECT c.slug,c.name_en FROM teacher_courses tc JOIN courses c ON c.id=tc.course_id WHERE tc.teacher_id=? ORDER BY c.sort',t.id);
  }
  return ok({assigned:teacherCard(assigned),assigned_at:s.assigned_at,pending,declined:last,teachers});
}
async function teacherRequest(c){
  need(c,'student','parent');const b=await body(c),s=await studentOf(c,b.student_id);
  if(s.assigned_teacher_id)throw new HttpError(409,'A teacher has already been assigned to this student.');
  const tid=intIn(b.teacher_id,'Teacher',1,1e9);if(!await one(c.env,'SELECT id FROM teachers WHERE id=? AND active=1 AND user_id IS NOT NULL',tid))throw bad('That teacher is not available.');
  if(await throttled(c.env,'u'+c.user.id,'treq',6,60))throw new HttpError(429,'Too many requests. Please try again later.');await noteAttempt(c.env,'u'+c.user.id,'treq');
  await run(c.env,"UPDATE teacher_requests SET status='replaced',decided_at=datetime('now') WHERE student_id=? AND status='pending'",s.id);
  const r=await run(c.env,'INSERT INTO teacher_requests(student_id,teacher_id,requested_by,note)VALUES(?,?,?,?)',s.id,tid,c.user.id,str(b.note||'','Note',0,500)||null);
  const t=await one(c.env,'SELECT name FROM teachers WHERE id=?',tid);
  await mail(c.env,(await import('./core.js')).academyTo(c.env),`[Teacher request #${r.meta.last_row_id}] ${s.full_name} → ${t.name}`,`${s.full_name} asked for ${t.name} as their teacher.\nOpen the admin portal → Teacher requests to approve it or assign someone else.`,'teacher-request');
  return ok({id:r.meta.last_row_id},201);
}

// ---------- messaging ----------
// Rules: while a student has no assigned teacher they may talk to any available teacher.
// Once the admin assigns a teacher, only that teacher and that student (and parent) can exchange messages.
async function msgTeachersFor(c,s){return s.assigned_teacher_id?[s.assigned_teacher_id]:null}
async function readThread(env,sid,tid,role){
  const rows=await all(env,'SELECT id,sender_role,body,created_at,read_at FROM messages WHERE student_id=? AND teacher_id=? ORDER BY id DESC LIMIT 200',sid,tid);rows.reverse();
  await run(env,role==='teacher'?"UPDATE messages SET read_at=datetime('now') WHERE student_id=? AND teacher_id=? AND sender_role<>'teacher' AND read_at IS NULL":"UPDATE messages SET read_at=datetime('now') WHERE student_id=? AND teacher_id=? AND sender_role='teacher' AND read_at IS NULL",sid,tid);
  return rows;
}
async function studentMessages(c){
  need(c,'student','parent');const s=await studentOf(c,c.url.searchParams.get('student_id'));
  const threads=await all(c.env,`SELECT m.teacher_id,t.name AS teacher,MAX(m.id) AS last_id,SUM(m.sender_role='teacher' AND m.read_at IS NULL) AS unread FROM messages m JOIN teachers t ON t.id=m.teacher_id WHERE m.student_id=? ${s.assigned_teacher_id?'AND m.teacher_id=?':''} GROUP BY m.teacher_id ORDER BY last_id DESC`,...(s.assigned_teacher_id?[s.id,s.assigned_teacher_id]:[s.id]));
  let tid=s.assigned_teacher_id||(c.url.searchParams.get('teacher_id')?intIn(c.url.searchParams.get('teacher_id'),'Teacher',1,1e9):null);
  let thread=[],teacher=null;
  if(tid){teacher=teacherCard(await one(c.env,'SELECT * FROM teachers WHERE id=? AND active=1',tid));if(teacher)thread=await readThread(c.env,s.id,tid,c.user.role)}
  return ok({assigned:!!s.assigned_teacher_id,teacher,threads,thread});
}
async function sendMessage(c){
  need(c,'student','parent','teacher');const b=await body(c),text=str(b.body,'Message',1,MSG_MAX);
  if(await throttled(c.env,'u'+c.user.id,'msg',40,10))throw new HttpError(429,'You are sending messages too fast. Please wait a few minutes.');
  const s=await studentOf(c,b.student_id).catch(async e=>{ // a teacher may also reply to a not-yet-assigned student who wrote to them
    if(c.user.role!=='teacher')throw e;const x=await one(c.env,'SELECT * FROM students WHERE id=?',+b.student_id);if(!x)throw e;return x});
  let tid;
  if(c.user.role==='teacher'){
    const t=await myTeacher(c);tid=t.id;
    if(s.assigned_teacher_id){if(s.assigned_teacher_id!==t.id)throw new HttpError(403,'This student is assigned to another teacher.')}
    else if(!await one(c.env,'SELECT id FROM messages WHERE student_id=? AND teacher_id=? AND sender_role<>\'teacher\' LIMIT 1',s.id,t.id))throw new HttpError(403,'You can reply only to students who have written to you.');
  }else{
    if(s.assigned_teacher_id){tid=s.assigned_teacher_id;if(b.teacher_id&&+b.teacher_id!==tid)throw new HttpError(403,'Messages can only be sent to your assigned teacher.')}
    else{tid=intIn(b.teacher_id,'Teacher',1,1e9);if(!await one(c.env,'SELECT id FROM teachers WHERE id=? AND active=1 AND user_id IS NOT NULL',tid))throw bad('That teacher is not available.')}
  }
  const r=await run(c.env,'INSERT INTO messages(student_id,teacher_id,sender_user_id,sender_role,body)VALUES(?,?,?,?,?)',s.id,tid,c.user.id,c.user.role,text);await noteAttempt(c.env,'u'+c.user.id,'msg');
  // email nudge (at most one per hour per thread so inboxes are not flooded)
  const recent=await one(c.env,"SELECT COUNT(*) n FROM messages WHERE student_id=? AND teacher_id=? AND sender_role=? AND created_at>datetime('now','-1 hour')",s.id,tid,c.user.role);
  if(recent.n<=1){
    if(c.user.role==='teacher')await notifyStudent(c.env,s.id,'New message from your teacher — Quranic Core',`You have a new message from your teacher. Log in to read and reply: ${portalUrl(c.env,'student',c.request)}/login/`,'message');
    else{const tu=await teacherUser(c.env,tid);if(tu)await mail(c.env,tu.email,'New student message — Quranic Core',`Assalamu Alaikum ${tu.name},\n\n${s.full_name} sent you a message. Log in to read and reply: ${portalUrl(c.env,'teacher',c.request)}/login/`,'message')}
  }
  return ok({id:r.meta.last_row_id},201);
}
async function teacherThreads(c){
  need(c,'teacher');const t=await myTeacher(c);
  const rows=await all(c.env,`SELECT m.student_id,s.full_name AS student,(s.assigned_teacher_id=?) AS mine,MAX(m.id) AS last_id,SUM(m.sender_role<>'teacher' AND m.read_at IS NULL) AS unread FROM messages m JOIN students s ON s.id=m.student_id WHERE m.teacher_id=? AND (s.assigned_teacher_id IS NULL OR s.assigned_teacher_id=?) GROUP BY m.student_id ORDER BY last_id DESC`,t.id,t.id,t.id);
  for(const r of rows){const l=await one(c.env,'SELECT body,created_at,sender_role FROM messages WHERE id=?',r.last_id);r.last=l}
  // assigned students without messages yet, so the teacher can say salam first
  const quiet=await all(c.env,'SELECT s.id AS student_id,s.full_name AS student,1 AS mine,0 AS unread FROM students s WHERE s.assigned_teacher_id=? AND s.id NOT IN(SELECT student_id FROM messages WHERE teacher_id=?) ORDER BY s.full_name',t.id,t.id);
  return ok({items:[...rows,...quiet]});
}
async function teacherThread(c,sid){
  need(c,'teacher');const t=await myTeacher(c),s=await one(c.env,'SELECT id,full_name,assigned_teacher_id FROM students WHERE id=?',+sid);if(!s)throw notFound();
  if(s.assigned_teacher_id&&s.assigned_teacher_id!==t.id)throw notFound();
  if(!s.assigned_teacher_id&&!await one(c.env,'SELECT id FROM messages WHERE student_id=? AND teacher_id=? LIMIT 1',s.id,t.id))throw notFound();
  return ok({student:{id:s.id,name:s.full_name,mine:s.assigned_teacher_id===t.id},thread:await readThread(c.env,s.id,t.id,'teacher')});
}
async function adminMessages(c){
  const sid=c.url.searchParams.get('student_id');
  if(sid)return ok({items:await all(c.env,'SELECT m.id,m.sender_role,m.body,m.created_at,t.name AS teacher FROM messages m JOIN teachers t ON t.id=m.teacher_id WHERE m.student_id=? ORDER BY m.id DESC LIMIT 300',+sid)});
  return ok({items:await all(c.env,'SELECT m.student_id,s.full_name AS student,t.name AS teacher,COUNT(*) AS count,MAX(m.created_at) AS last_at,(s.assigned_teacher_id=m.teacher_id) AS assigned FROM messages m JOIN students s ON s.id=m.student_id JOIN teachers t ON t.id=m.teacher_id GROUP BY m.student_id,m.teacher_id ORDER BY MAX(m.id) DESC LIMIT 300')});
}

// ---------- homework ----------
const HW=['id','student_id','teacher_id','title','details','due_on','status','submission','submitted_at','feedback','grade','checked_at','created_at'];
async function hwStudent(c){
  need(c,'student','parent');const s=await studentOf(c,c.url.searchParams.get('student_id'));
  return ok({items:await all(c.env,`SELECT h.${HW.join(',h.')},t.name AS teacher FROM homework h LEFT JOIN teachers t ON t.id=h.teacher_id WHERE h.student_id=? ORDER BY (h.status='assigned') DESC,h.id DESC LIMIT 200`,s.id)});
}
async function hwSubmit(c,id){
  need(c,'student','parent');const h=await one(c.env,'SELECT * FROM homework WHERE id=?',+id);if(!h)throw notFound();await studentOf(c,h.student_id);
  if(h.status==='checked')throw new HttpError(409,'This homework has already been checked.');
  const b=await body(c),text=str(b.submission,'Your answer',1,3000);
  await run(c.env,"UPDATE homework SET submission=?,status='submitted',submitted_at=datetime('now') WHERE id=?",text,h.id);
  if(h.teacher_id){const tu=await teacherUser(c.env,h.teacher_id);if(tu)await mail(c.env,tu.email,'Homework submitted — Quranic Core',`A student submitted homework "${h.title}". Log in to check it: ${portalUrl(c.env,'teacher',c.request)}/login/`,'homework')}
  return ok();
}
async function hwTeacherList(c){
  need(c,'teacher');const t=await myTeacher(c);
  return ok({items:await all(c.env,`SELECT h.${HW.join(',h.')},s.full_name AS student FROM homework h JOIN students s ON s.id=h.student_id WHERE s.assigned_teacher_id=? ORDER BY (h.status='submitted') DESC,h.id DESC LIMIT 300`,t.id)});
}
async function hwCreate(c){
  need(c,'teacher','admin');const b=await body(c);let tid=null;
  const s=await one(c.env,'SELECT * FROM students WHERE id=?',intIn(b.student_id,'Student',1,1e9));if(!s)throw notFound();
  if(c.user.role==='teacher'){const t=await myTeacher(c);if(s.assigned_teacher_id!==t.id)throw notFound();tid=t.id}else tid=s.assigned_teacher_id;
  const due=b.due_on?(isDate(clean(b.due_on))?clean(b.due_on):(()=>{throw bad('Due date is invalid.')})()):null;
  const r=await run(c.env,'INSERT INTO homework(student_id,teacher_id,title,details,due_on)VALUES(?,?,?,?,?)',s.id,tid,str(b.title,'Title',2,150),str(b.details||'','Details',0,2000)||null,due);
  await notifyStudent(c.env,s.id,'New homework — Quranic Core',`New homework: ${clean(b.title)}${due?' (due '+due+')':''}. Log in to see the details.`,'homework');
  return ok({id:r.meta.last_row_id},201);
}
async function hwCheck(c,id){
  need(c,'teacher','admin');const h=await one(c.env,'SELECT h.*,s.assigned_teacher_id FROM homework h JOIN students s ON s.id=h.student_id WHERE h.id=?',+id);if(!h)throw notFound();
  if(c.user.role==='teacher'&&h.assigned_teacher_id!==(await myTeacher(c)).id)throw notFound();
  const b=await body(c),grade=b.grade===''||b.grade==null?null:intIn(b.grade,'Grade',0,100);
  await run(c.env,"UPDATE homework SET feedback=?,grade=?,status='checked',checked_at=datetime('now') WHERE id=?",str(b.feedback||'','Feedback',0,1500)||null,grade,h.id);
  await notifyStudent(c.env,h.student_id,'Homework checked — Quranic Core',`Your homework "${h.title}" has been checked. Log in to see the feedback.`,'homework');return ok();
}
async function hwDelete(c,id){
  need(c,'teacher','admin');const h=await one(c.env,'SELECT h.id,s.assigned_teacher_id FROM homework h JOIN students s ON s.id=h.student_id WHERE h.id=?',+id);if(!h)throw notFound();
  if(c.user.role==='teacher'&&h.assigned_teacher_id!==(await myTeacher(c)).id)throw notFound();
  await run(c.env,'DELETE FROM homework WHERE id=?',h.id);return ok();
}
async function hwAdmin(c){return ok({items:await all(c.env,'SELECT h.id,h.title,h.status,h.due_on,h.grade,h.created_at,s.full_name AS student,t.name AS teacher FROM homework h JOIN students s ON s.id=h.student_id LEFT JOIN teachers t ON t.id=h.teacher_id ORDER BY h.id DESC LIMIT 300')})}

// ---------- materials ----------
async function matList(c){
  need(c,'student','parent','teacher','admin');
  if(c.user.role==='admin')return ok({items:await all(c.env,'SELECT id,title,description,course_slug,url,file_name,mime,active,created_at,(data IS NOT NULL) AS has_file FROM materials ORDER BY id DESC')});
  let slugs=null;
  if(c.user.role!=='teacher'){const al=await allowedStudents(c.env,c.user);slugs=al.length?(await all(c.env,`SELECT DISTINCT co.slug FROM enrollments e JOIN courses co ON co.id=e.course_id WHERE e.student_id IN(${al.map(()=>'?').join(',')})`,...al)).map(r=>r.slug):[]}
  const rows=await all(c.env,'SELECT id,title,description,course_slug,url,file_name,mime,created_at,(data IS NOT NULL) AS has_file FROM materials WHERE active=1 ORDER BY id DESC');
  return ok({items:slugs?rows.filter(r=>!r.course_slug||slugs.includes(r.course_slug)):rows});
}
async function matFile(c,id){
  need(c,'student','parent','teacher','admin');const m=await one(c.env,'SELECT * FROM materials WHERE id=?',+id);if(!m||!m.data||(!m.active&&c.user.role!=='admin'))throw notFound();
  return new Response(m.data,{headers:{'content-type':m.mime||'application/pdf','content-disposition':`attachment; filename="${(m.file_name||'material.pdf').replace(/[^A-Za-z0-9._-]/g,'_')}"`,'cache-control':'private, max-age=0','x-content-type-options':'nosniff'}});
}
async function matSave(c,id){
  const b=await body(c),title=str(b.title,'Title',2,150),desc=str(b.description||'','Description',0,500)||null;
  const slug=b.course_slug?oneOf(b.course_slug,['qaida','nazra','hifz','arabic'],'Course'):null;
  let url=b.url?clean(b.url):null;if(url&&!/^https:\/\/[^\s"'<>]+$/.test(url))throw bad('Link must be a full https:// address.',{field:'url'});
  const active=b.active===false||b.active===0?0:1;let fileName=null,mime=null,bin=null;
  if(b.file_data){
    if(typeof b.file_data!=='string'||b.file_data.length>2.8e6)throw bad('The file must be a PDF smaller than 2 MB.');
    try{bin=Uint8Array.from(atob(b.file_data),x=>x.charCodeAt(0))}catch{throw bad('Invalid file.')}
    if(!(bin[0]===0x25&&bin[1]===0x50&&bin[2]===0x44&&bin[3]===0x46)||bin.length>2097152)throw bad('Only PDF files up to 2 MB are allowed.');
    fileName=str(b.file_name||'material.pdf','File name',1,100);mime='application/pdf';
  }
  if(!id){
    if(!url&&!bin)throw bad('Add a link or upload a PDF.');
    const r=await run(c.env,'INSERT INTO materials(title,description,course_slug,url,file_name,mime,data,active)VALUES(?,?,?,?,?,?,?,?)',title,desc,slug,url,fileName,mime,bin,active);
    await audit(c.env,c.user.id,'create material',r.meta.last_row_id);return ok({id:r.meta.last_row_id},201);
  }
  if(!await one(c.env,'SELECT id FROM materials WHERE id=?',+id))throw notFound();
  await run(c.env,'UPDATE materials SET title=?,description=?,course_slug=?,url=?,active=? WHERE id=?',title,desc,slug,url,active,+id);
  if(bin)await run(c.env,'UPDATE materials SET file_name=?,mime=?,data=? WHERE id=?',fileName,mime,bin,+id);
  await audit(c.env,c.user.id,'update material',id);return ok();
}
async function matDelete(c,id){await run(c.env,'DELETE FROM materials WHERE id=?',+id);await audit(c.env,c.user.id,'delete material',id);return ok()}

// ---------- teacher portal ----------
async function teacherHome(c){
  need(c,'teacher');const t=await myTeacher(c),tday=today(),to=new Date(Date.now()+60*864e5).toISOString().slice(0,10);
  const students=await all(c.env,`SELECT s.id,s.full_name,s.is_child,s.country,s.timezone,s.status,s.assigned_at,(SELECT group_concat(co.name_en,', ') FROM enrollments e JOIN courses co ON co.id=e.course_id WHERE e.student_id=s.id AND e.status='active') AS courses FROM students s WHERE s.assigned_teacher_id=? ORDER BY s.full_name`,t.id);
  const classes=await all(c.env,`SELECT cl.id,cl.class_date,cl.start_time,cl.duration_min,cl.timezone,cl.status,cl.topic,s.id AS student_id,s.full_name AS student,co.name_en AS course,a.status AS attendance FROM classes cl JOIN enrollments e ON e.id=cl.enrollment_id JOIN students s ON s.id=e.student_id JOIN courses co ON co.id=e.course_id LEFT JOIN attendance a ON a.class_id=cl.id WHERE s.assigned_teacher_id=? AND cl.class_date BETWEEN date(?,'-60 days') AND ? ORDER BY cl.class_date,cl.start_time`,t.id,tday,to);
  const enrollments=await all(c.env,`SELECT e.id,e.student_id,co.name_en AS course FROM enrollments e JOIN students s ON s.id=e.student_id JOIN courses co ON co.id=e.course_id WHERE s.assigned_teacher_id=? AND e.status='active'`,t.id);
  const n=async(sql,...a)=>(await one(c.env,sql,...a)).n;
  return ok({teacher:teacherCard(t),students,classes,enrollments,today:tday,
   counts:{students:students.length,classes_today:classes.filter(x=>x.class_date===tday&&x.status!=='cancelled').length,
    unread:await n("SELECT COUNT(*) n FROM messages m JOIN students s ON s.id=m.student_id WHERE m.teacher_id=? AND m.sender_role<>'teacher' AND m.read_at IS NULL AND (s.assigned_teacher_id IS NULL OR s.assigned_teacher_id=?)",t.id,t.id),
    homework_to_check:await n("SELECT COUNT(*) n FROM homework h JOIN students s ON s.id=h.student_id WHERE s.assigned_teacher_id=? AND h.status='submitted'",t.id),
    tests:await n("SELECT COUNT(*) n FROM test_results WHERE status='awaiting review'")}});
}
async function teacherStudent(c,id){
  need(c,'teacher');const t=await myTeacher(c);id=+id;
  if(!(await allowedStudents(c.env,c.user)).includes(id))throw notFound();
  const b=await studentBundle(c.env,id,false);
  const reports=await all(c.env,'SELECT r.*,co.name_en AS course FROM reports r JOIN enrollments e ON e.id=r.enrollment_id JOIN courses co ON co.id=e.course_id WHERE r.student_id=? ORDER BY r.month DESC,r.id DESC',id);
  const notes=await all(c.env,'SELECT n.id,n.body,n.created_at,t.name AS teacher FROM teacher_notes n LEFT JOIN teachers t ON t.id=n.teacher_id WHERE n.student_id=? ORDER BY n.id DESC LIMIT 100',id);
  const homework=await all(c.env,`SELECT ${HW.join(',')} FROM homework WHERE student_id=? ORDER BY id DESC LIMIT 100`,id);
  // fees are the academy's business: the teacher does not see money
  delete b.fees;delete b.payments;
  return ok({...b,reports,notes,homework,teacher_id:t.id});
}
async function noteAdd(c){
  need(c,'teacher');const t=await myTeacher(c),b=await body(c),sid=intIn(b.student_id,'Student',1,1e9);
  if(!(await allowedStudents(c.env,c.user)).includes(sid))throw notFound();
  const r=await run(c.env,'INSERT INTO teacher_notes(student_id,teacher_id,body)VALUES(?,?,?)',sid,t.id,str(b.body,'Note',2,2000));return ok({id:r.meta.last_row_id},201);
}
async function noteDelete(c,id){
  need(c,'teacher');const t=await myTeacher(c);await run(c.env,'DELETE FROM teacher_notes WHERE id=? AND teacher_id=?',+id,t.id);return ok();
}
async function ownClass(c,id){
  const t=await myTeacher(c),cl=await one(c.env,'SELECT cl.*,s.assigned_teacher_id,e.student_id FROM classes cl JOIN enrollments e ON e.id=cl.enrollment_id JOIN students s ON s.id=e.student_id WHERE cl.id=?',+id);
  if(!cl||cl.assigned_teacher_id!==t.id)throw notFound();return cl;
}
async function tClassUpdate(c,id){
  need(c,'teacher');const cl=await ownClass(c,id),b=await body(c),o=pick({status:'e:scheduled,completed,cancelled',topic:'s:0:200'},[],b,true),ks=Object.keys(o);
  if(ks.length)await run(c.env,`UPDATE classes SET ${ks.map(k=>k+'=?').join(',')} WHERE id=?`,...ks.map(k=>o[k]),cl.id);
  if(o.status==='cancelled')await notifyStudent(c.env,cl.student_id,'Class cancelled — Quranic Core',`Your class on ${cl.class_date} at ${cl.start_time} (${cl.timezone}) was cancelled by your teacher. We will arrange a new time.`,'schedule');
  return ok();
}
async function tClassCreate(c){
  need(c,'teacher');const t=await myTeacher(c),b=await body(c);
  const o=pick({enrollment_id:'k',class_date:'d',start_time:'t',duration_min:'i:10:180',timezone:'tz',topic:'s:0:200'},['enrollment_id','class_date','start_time'],b,false);
  const e=await one(c.env,'SELECT e.id,s.assigned_teacher_id,s.timezone FROM enrollments e JOIN students s ON s.id=e.student_id WHERE e.id=?',o.enrollment_id);
  if(!e||e.assigned_teacher_id!==t.id)throw notFound();
  o.duration_min=o.duration_min||30;o.timezone=o.timezone||e.timezone||'Asia/Karachi';const ks=Object.keys(o).filter(k=>o[k]!==null);
  let r;try{r=await run(c.env,`INSERT INTO classes(${ks.join(',')})VALUES(${ks.map(()=>'?').join(',')})`,...ks.map(k=>o[k]))}catch(x){throw dupe(x)}
  const en=await one(c.env,'SELECT student_id FROM enrollments WHERE id=?',o.enrollment_id);
  await notifyStudent(c.env,en.student_id,'New class — Quranic Core',`A class was scheduled: ${o.class_date} at ${o.start_time} (${o.timezone}).`,'schedule');
  return ok({id:r.meta.last_row_id},201);
}
async function tAttendance(c,id){
  need(c,'teacher');const cl=await ownClass(c,id),b=await body(c),st=oneOf(b.status,['present','absent'],'Attendance');
  await run(c.env,"INSERT INTO attendance(class_id,status,note,marked_by,marked_at)VALUES(?,?,?,?,datetime('now')) ON CONFLICT(class_id) DO UPDATE SET status=excluded.status,note=excluded.note,marked_by=excluded.marked_by,marked_at=excluded.marked_at",cl.id,st,str(b.note||'','Note',0,300)||null,c.user.id);
  await run(c.env,"UPDATE classes SET status='completed' WHERE id=? AND status='scheduled'",cl.id);return ok();
}
async function tReportSave(c,id){
  need(c,'teacher');const b=await body(c),F=ENT.reports.f;
  const o=pick(F,id?[]:ENT.reports.req,b,!!id);let row;
  if(id){row=await one(c.env,'SELECT * FROM reports WHERE id=?',+id);if(!row)throw notFound();}
  const sid=id?row.student_id:o.student_id;
  if(!(await allowedStudents(c.env,c.user)).includes(sid))throw notFound();
  if(!id){
    const e=await one(c.env,'SELECT student_id FROM enrollments WHERE id=?',o.enrollment_id);if(!e||e.student_id!==sid)throw bad('That enrollment does not belong to the student.');
    for(const k in o)if(o[k]===null)delete o[k];
    const cols=Object.keys(o);try{const r=await run(c.env,`INSERT INTO reports(${cols.join(',')},author)VALUES(${cols.map(()=>'?').join(',')},?)`,...cols.map(k=>o[k]),c.user.id);return ok({id:r.meta.last_row_id},201)}
    catch(x){throw dupe(x)}
  }
  delete o.student_id;delete o.enrollment_id;const ks=Object.keys(o);
  if(ks.length)await run(c.env,`UPDATE reports SET ${ks.map(k=>k+'=?').join(',')},author=?,updated_at=datetime('now') WHERE id=?`,...ks.map(k=>o[k]),c.user.id,row.id);
  return ok();
}
async function tReportPublish(c,id){
  need(c,'teacher');const b=await body(c).catch(()=>({})),r=await one(c.env,'SELECT r.*,co.name_en FROM reports r JOIN enrollments e ON e.id=r.enrollment_id JOIN courses co ON co.id=e.course_id WHERE r.id=?',+id);if(!r)throw notFound();
  if(!(await allowedStudents(c.env,c.user)).includes(r.student_id))throw notFound();
  const pub=b.published===false?0:1;await run(c.env,"UPDATE reports SET published=?,author=?,updated_at=datetime('now') WHERE id=?",pub,c.user.id,r.id);
  if(pub&&!r.published)await notifyStudent(c.env,r.student_id,`Monthly progress report ${r.month} — Quranic Core`,`The monthly progress report for ${r.name_en} (${r.month}) is ready. Log in to view it: ${portalUrl(c.env,'student',c.request)}/login/`,'progress-report');
  return ok();
}
async function tTests(c){need(c,'teacher');return testsList(c)}
async function tTestUpdate(c,id){need(c,'teacher');return testUpdate(c,id)}

export const ROUTES2=[
 ['GET',/^setup\/status$/,setupStatus],
 ['POST',/^admin\/teachers\/(\d+)\/login$/,teacherLogin,'admin'],['POST',/^admin\/users\/(\d+)\/regenerate$/,regenerate,'admin'],['GET',/^admin\/accounts$/,accounts,'admin'],
 ['POST',/^admin\/students\/(\d+)\/assign-teacher$/,assignTeacher,'admin'],
 ['GET',/^admin\/teacher-requests$/,requestsList,'admin'],['POST',/^admin\/teacher-requests\/(\d+)\/approve$/,requestApprove,'admin'],['POST',/^admin\/teacher-requests\/(\d+)\/decline$/,requestDecline,'admin'],
 ['GET',/^admin\/messages$/,adminMessages,'admin'],['GET',/^admin\/homework$/,hwAdmin,'admin'],
 ['GET',/^admin\/materials$/,matList,'admin'],['POST',/^admin\/materials$/,c=>matSave(c),'admin'],['PUT',/^admin\/materials\/(\d+)$/,matSave,'admin'],['DELETE',/^admin\/materials\/(\d+)$/,matDelete,'admin'],
 ['GET',/^portal\/teachers$/,teacherOptions],['POST',/^portal\/teacher-request$/,teacherRequest],
 ['GET',/^portal\/messages$/,studentMessages],['POST',/^portal\/messages$/,sendMessage],
 ['GET',/^portal\/homework$/,hwStudent],['POST',/^portal\/homework\/(\d+)\/submit$/,hwSubmit],
 ['GET',/^portal\/materials$/,matList],['GET',/^portal\/materials\/(\d+)\/file$/,matFile],
 ['GET',/^teacher\/home$/,teacherHome,'teacher'],['GET',/^teacher\/students\/(\d+)$/,teacherStudent,'teacher'],
 ['POST',/^teacher\/notes$/,noteAdd,'teacher'],['DELETE',/^teacher\/notes\/(\d+)$/,noteDelete,'teacher'],
 ['POST',/^teacher\/classes$/,tClassCreate,'teacher'],['PUT',/^teacher\/classes\/(\d+)$/,tClassUpdate,'teacher'],['PUT',/^teacher\/attendance\/(\d+)$/,tAttendance,'teacher'],
 ['POST',/^teacher\/reports$/,c=>tReportSave(c),'teacher'],['PUT',/^teacher\/reports\/(\d+)$/,tReportSave,'teacher'],['POST',/^teacher\/reports\/(\d+)\/publish$/,tReportPublish,'teacher'],
 ['GET',/^teacher\/messages$/,teacherThreads,'teacher'],['GET',/^teacher\/messages\/(\d+)$/,teacherThread,'teacher'],['POST',/^teacher\/messages$/,sendMessage,'teacher'],
 ['GET',/^teacher\/homework$/,hwTeacherList,'teacher'],['POST',/^teacher\/homework$/,hwCreate,'teacher'],['PUT',/^teacher\/homework\/(\d+)\/check$/,hwCheck,'teacher'],['DELETE',/^teacher\/homework\/(\d+)$/,hwDelete,'teacher'],
 ['GET',/^teacher\/tests$/,tTests,'teacher'],['PUT',/^teacher\/tests\/(\d+)$/,tTestUpdate,'teacher'],
 ['GET',/^teacher\/materials$/,matList,'teacher'],
];
