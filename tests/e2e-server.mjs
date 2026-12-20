// Test server: serves website/ and runs the real API handler against an in-memory SQLite database (D1 shim).
// Emails are captured (not sent) and exposed at /__mail for tests. Usage: node tests/e2e-server.mjs <port>
import http from 'http';import fs from 'fs';import path from 'path';
import {handle} from '../functions/_lib/api.js';import {makeDb} from './d1shim.mjs';
import {hashPassword} from '../functions/_lib/core.js';
const mails=[];
globalThis.fetch=async(u,o)=>{if(String(u).includes('api.resend.com')){mails.push(JSON.parse(o.body));return new Response('{}',{status:200})}throw new Error('blocked '+u)};
const env={DB:makeDb(),RESEND_API_KEY:'t',SITE_URL:'http://localhost:'+(process.argv[2]||8780),SETUP_TOKEN:'x'};
async function user(email,name,role,pw){const r=env.DB.raw.prepare('INSERT INTO users(email,name,role)VALUES(?,?,?)').run(email,name,role);const h=await hashPassword(pw);env.DB.raw.prepare('UPDATE users SET pass_hash=?,pass_salt=?,iters=? WHERE id=?').run(h.hash,h.salt,h.iters,r.lastInsertRowid);return Number(r.lastInsertRowid)}
const adm=await user('admin@qc.test','Academy Admin','admin','Admin-Pass-2026x');
const stu=await user('student@qc.test','Yusuf Student','student','Student-Pass-2026x');
const par=await user('parent@qc.test','Parent Person','parent','Parent-Pass-2026x');
const par2=await user('other@qc.test','Other Parent','parent','Other-Pass-2026xx');
const D=env.DB.raw,ins=(s,...a)=>Number(D.prepare(s).run(...a).lastInsertRowid);
const s1=ins('INSERT INTO students(user_id,full_name,country,timezone,phone,notes)VALUES(?,?,?,?,?,?)',stu,'Yusuf Student','United Kingdom','Europe/London','0700','internal-note-secret');
const s2=ins('INSERT INTO students(parent_user_id,full_name,is_child,country,timezone)VALUES(?,?,1,?,?)',par,'Maryam Child','Canada','America/Toronto');
const s3=ins('INSERT INTO students(parent_user_id,full_name,is_child,country)VALUES(?,?,1,?)',par2,'Other Family Child','USA');
const e1=ins('INSERT INTO enrollments(student_id,course_id,teacher_id,monthly_fee,currency,started_on)VALUES(?,?,?,?,?,?)',s1,2,3,5000,'PKR','2026-01-01');
const e2=ins('INSERT INTO enrollments(student_id,course_id,teacher_id,monthly_fee,currency)VALUES(?,?,?,?,?)',s2,1,1,4000,'PKR');
ins('INSERT INTO enrollments(student_id,course_id)VALUES(?,?)',s3,1);
ins('INSERT INTO schedules(enrollment_id,weekday,start_time,duration_min,timezone)VALUES(?,?,?,?,?)',e1,2,'18:00',30,'Asia/Karachi');
const today=new Date().toISOString().slice(0,10),fut=new Date(Date.now()+3*864e5).toISOString().slice(0,10);
const c1=ins('INSERT INTO classes(enrollment_id,class_date,start_time,timezone,status,topic)VALUES(?,?,?,?,?,?)',e1,'2026-11-01','18:00','Asia/Karachi','completed','Surah Fatiha');
ins('INSERT INTO classes(enrollment_id,class_date,start_time,timezone)VALUES(?,?,?,?)',e1,fut,'18:00','Asia/Karachi');
D.prepare("INSERT INTO attendance(class_id,status)VALUES(?,'present')").run(c1);
const f1=ins("INSERT INTO fees(student_id,enrollment_id,month,amount,currency,status,due_on)VALUES(?,?,?,?,?,'paid',?)",s1,e1,'2026-11',5000,'PKR','2026-11-10');
D.prepare("INSERT INTO payments(fee_id,amount,paid_on,reference)VALUES(?,?,?,?)").run(f1,5000,'2026-11-09','TXN-77');
ins("INSERT INTO fees(student_id,enrollment_id,month,amount,currency,status,due_on)VALUES(?,?,?,?,?,'pending',?)",s1,e1,'2026-12',5000,'PKR','2026-12-10');
D.prepare("INSERT INTO reports(student_id,enrollment_id,month,progress,tajweed,rating,published)VALUES(?,?,?,?,?,?,1)").run(s1,e1,'2026-11','Read Surah Baqarah verses 1-20','Better makharij',4);
// teachers with their own logins, an assigned student, a message, homework and a material
async function tuser(email,name,pw,tid){const id=await user(email,name,'parent',pw);D.prepare("UPDATE users SET kind='teacher' WHERE id=?").run(id);D.prepare('UPDATE teachers SET user_id=? WHERE id=?').run(id,tid);return id}
await tuser('teacher@qc.test','Ustadh Tester','Teacher-Pass-2026x',3);await tuser('teacher2@qc.test','Ustadha Second','Second-Pass-2026xx',1);
D.prepare("UPDATE students SET assigned_teacher_id=3,assigned_at=datetime('now') WHERE id=?").run(s1);
ins("INSERT INTO messages(student_id,teacher_id,sender_user_id,sender_role,body)VALUES(?,?,?,?,?)",s1,3,stu,'student','Assalamu alaikum ustadh, can we practise Surah Fatiha?');
ins("INSERT INTO homework(student_id,teacher_id,title,details,due_on)VALUES(?,?,?,?,?)",s1,3,'Read Surah Fatiha','Read it 5 times slowly',fut);
ins("INSERT INTO materials(title,description,course_slug,url)VALUES(?,?,?,?)",'Nazra practice sheet','Weekly reading practice','nazra','https://example.com/nazra.pdf');
const fresh=await user('fresh@qc.test','Fresh Student','student','Fresh-Pass-2026xx');D.prepare('UPDATE users SET must_change=1 WHERE id=?').run(fresh);ins('INSERT INTO students(user_id,full_name,country)VALUES(?,?,?)',fresh,'Fresh Student','Norway');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.xml':'application/xml','.txt':'text/plain','.pdf':'application/pdf'};
const root=path.resolve('website');
http.createServer(async(q,res)=>{
  try{
    const u=new URL(q.url,'http://localhost');
    if(u.pathname==='/__mail'){res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(mails));return}
    if(u.pathname.startsWith('/api/')){
      const chunks=[];for await(const c of q)chunks.push(c);
      const hdr=new Headers();for(const [k,v] of Object.entries(q.headers))if(typeof v==='string')hdr.set(k,v);
      const r=await handle(new Request('http://localhost:'+(process.argv[2]||8780)+q.url,{method:q.method,headers:hdr,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(chunks)}),env);
      const h={};r.headers.forEach((v,k)=>h[k]=v);const sc=r.headers.get('set-cookie');if(sc)h['set-cookie']=sc;
      res.writeHead(r.status,h);res.end(Buffer.from(await r.arrayBuffer()));return}
    let f=path.join(root,decodeURIComponent(u.pathname));if(!f.startsWith(root)){res.writeHead(403);res.end();return}
    if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
    if(!fs.existsSync(f)){res.writeHead(404,{'content-type':'text/html'});res.end(fs.readFileSync(path.join(root,'404.html')));return}
    res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f));
  }catch(e){res.writeHead(500);res.end(String(e))}
}).listen(+(process.argv[2]||8780),()=>console.log('ready'));
