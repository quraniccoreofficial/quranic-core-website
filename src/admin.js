/* Quranic Core — Admin dashboard. Generic tables/forms driven by the config below; every request is authorised again on the server. */
(function(){
'use strict';
var doc=document;
function boot(){
  var root=doc.getElementById('portal');if(!root||root.dataset.page!=='admin')return;
  var P=window.QCP,h=P.h,T=P.T,LK={},cur='overview',busy=false;
  var ST=[['active','Active'],['paused','Paused'],['left','Left']],CUR=['PKR','USD','GBP','EUR','CAD','AUD','SAR','AED'];
  var CATS=[['morning-evening','Morning and Evening Duas'],['daily-life','Daily Life Duas'],['eating-drinking','Eating and Drinking Duas'],['sleeping-waking','Sleeping and Waking Up Duas'],['travel','Travel Duas'],['protection','Protection Duas'],['quranic','Quranic Duas']];
  var BLOGCATS=[['qaida-learning','Qaida Learning'],['quran-reading','Quran Reading'],['tajweed','Tajweed'],['hifz-revision','Hifz Revision'],['arabic-language','Arabic Language'],['quran-learning-methods','Quran Learning Methods']];
  var lab=function(k){return function(r){return h(T(r[k]==null?'':P.cap(String(r[k]).replace(/-/g,'-'))))}};var CN={qaida:'Qaida',nazra:'Nazra Quran',hifz:'Hifz Revision',arabic:'Basic Arabic Language'};var cslug=function(k){return function(r){return h(T(CN[r[k]]||r[k]||''))}};
  var pillC=function(k){return function(r){return P.pill(r[k])}};
  // ---- table-backed entities ----
  var E={
   students:{t:'Students',api:'students',assign:true,cols:[['full_name','Name'],['teacher_name','Assigned teacher'],['user_email','Login email'],['parent_email','Parent email'],['country','Country'],['status','Status',pillC('status')]],
    f:[['full_name','Full name','text',1],['is_child','Child student','check'],['birth_year','Birth year','number'],['gender','Gender','select',[['','—'],['male','Male'],['female','Female']]],['country','Country','text'],['timezone','Time zone','tz'],['phone','Phone','text'],['user_id','Student login account','fk','student'],['parent_user_id','Parent account','fk','parent'],['status','Status','select',ST],['notes','Internal notes (never shown to students or parents)','textarea']],logins:true},
   teachers:{t:'Teachers',api:'teachers',tlogin:true,cols:[['name','Name'],['login_email','Login email'],['role','Role'],['course_slugs','Courses'],['languages','Languages'],['active','Active',function(r){return r.active?'✓':'—'}]],
    f:[['slug','Slug (web address)','text',1],['name','Name','text',1],['role','Role','text'],['experience','Experience','text'],['languages','Teaching languages (verified only)','text'],['availability','Availability','text'],['bio','Biography (verified information only)','textarea'],['photo_light','Photo for light theme','img'],['photo_dark','Photo for dark theme','img'],['active','Shown on website','check'],['sort','Display order','number']],extra:'teacher'},
   courses:{t:'Courses',api:'courses',noAdd:true,noDel:true,cols:[['name_en','Course'],['name_ur','Urdu'],['name_ar','Arabic'],['active','Active',function(r){return r.active?'✓':'—'}]],
    f:[['name_en','Name (English)','text',1],['name_ur','Name (Urdu)','text'],['name_ar','Name (Arabic)','text'],['desc_en','Description (English)','textarea'],['desc_ur','Description (Urdu)','textarea'],['desc_ar','Description (Arabic)','textarea'],['active','Active','check'],['sort','Order','number']]},
   enrollments:{t:'Enrollments and teacher assignment',api:'enrollments',cols:[['student','Student'],['course','Course'],['teacher','Teacher'],['class_type','Type',lab('class_type')],['monthly_fee','Fee',function(r){return r.monthly_fee==null?'—':h(r.monthly_fee+' '+r.currency)}],['status','Status',pillC('status')]],
    f:[['student_id','Student','fk','students',1],['course_id','Course','fk','courses',1],['teacher_id','Teacher','fk','teachers'],['class_type','Class type','select',[['one-to-one','One-to-one'],['group','Group']]],['monthly_fee','Monthly fee','number'],['currency','Currency','select',CUR],['status','Status','select',[['active','Active'],['paused','Paused'],['ended','Ended']]],['started_on','Start date','date']]},
   schedules:{t:'Weekly class schedule',api:'schedules',cols:[['student','Student'],['course','Course'],['weekday','Day',function(r){return h(T(P.DAYS[r.weekday]))}],['start_time','Time'],['timezone','Time zone'],['duration_min','Minutes'],['active','Active',function(r){return r.active?'✓':'—'}]],
    f:[['enrollment_id','Student and course','fk','enrollments',1],['weekday','Day','select',P.DAYS.map(function(d,i){return [i,d]})],['start_time','Start time','time',1],['duration_min','Length (minutes)','number'],['timezone','Time zone','tz'],['active','Active','check']],extra:'schedule'},
   classes:{t:'Classes',api:'classes',cols:[['class_date','Date'],['start_time','Time'],['student','Student'],['course','Course'],['status','Status',pillC('status')],['attendance','Attendance',function(r){return r.attendance?P.pill(r.attendance):'—'}]],
    f:[['enrollment_id','Student and course','fk','enrollments',1],['class_date','Date','date',1],['start_time','Start time','time',1],['duration_min','Length (minutes)','number'],['timezone','Time zone','tz'],['status','Status','select',[['scheduled','Scheduled'],['completed','Completed'],['cancelled','Cancelled']]],['topic','Lesson topic','text']],attend:true},
   attendance:{t:'Attendance',api:'classes',noAdd:true,noDel:true,noEdit:true,cols:[['class_date','Date'],['start_time','Time'],['student','Student'],['course','Course'],['attendance','Attendance',function(r){return r.attendance?P.pill(r.attendance)+(r.attendance_note?' '+h(r.attendance_note):''):'—'}]],f:[],attend:true,extra:'attsum'},
   fees:{t:'Monthly fees',api:'fees',cols:[['student','Student'],['month','Month'],['amount','Amount',function(r){return h(r.amount+' '+r.currency)}],['due_on','Due'],['status','Status',pillC('status')],['paid_on','Paid on']],
    f:[['student_id','Student','fk','students',1],['enrollment_id','Enrollment','fk','enrollments'],['month','Month (YYYY-MM)','month',1],['amount','Amount','number',1],['currency','Currency','select',CUR],['due_on','Due date','date'],['note','Note','text']],fee:true,extra:'feegen'},
   payments:{t:'Payment history (bank transfers)',api:'payments',noAdd:true,noDel:true,noEdit:true,cols:[['paid_on','Paid on'],['student','Student'],['month','For month'],['amount','Amount',function(r){return h(r.amount+' '+r.currency)}],['method','Method'],['reference','Reference']],f:[]},
   reports:{t:'Monthly progress reports',api:'reports',cols:[['student','Student'],['course','Course'],['month','Month'],['rating','Rating'],['published','Published',function(r){return r.published?P.pill('active'):P.pill('pending')}]],
    f:[['student_id','Student','fk','students',1],['enrollment_id','Course enrollment','fk','enrollments',1],['month','Month (YYYY-MM)','month',1],['progress','Lesson progress (Qaida lessons, Nazra reading, Hifz revision, Arabic)','textarea'],['tajweed','Tajweed improvement','textarea'],['strengths','Strengths','textarea'],['improve','Areas to improve','textarea'],['next_goals','Goals for next month','textarea'],['rating','Overall rating (1 to 5)','number']],report:true},
   trials:{t:'Free trial bookings',api:'trials',noAdd:true,noDel:true,cols:[['created_at','Received'],['name','Name'],['email','Email'],['course_slug','Course',cslug('course_slug')],['pref_date','Preferred'],['status','Status',pillC('status')]],
    f:[['status','Status','select',[['new','New'],['contacted','Contacted'],['scheduled','Scheduled'],['completed','Completed'],['cancelled','Cancelled']]],['admin_note','Note','textarea']],detail:true}
  };
  // ---- content (CMS) entities: data lives in content.data ----
  var CT={
   blogpost:{t:'Blog articles',cols:[['title','Title'],['category','Category']],f:[['title','Title (English)','text',1],['category','Category','select',BLOGCATS],['excerpt','Short summary / meta description','textarea'],['body','Article text (English). Blank line = new paragraph. Start a line with ## for a heading.','textarea',1],['title_ur','Title (Urdu)','text'],['body_ur','Article text (Urdu)','textarea'],['title_ar','Title (Arabic)','text'],['body_ar','Article text (Arabic)','textarea'],['hide_builtin','Hide the built-in article that has this same slug','check']]},
   blogcat:{t:'Blog categories',cols:[['title','Title']],f:[['title','Title (English)','text',1],['title_ur','Title (Urdu)','text'],['title_ar','Title (Arabic)','text']]},
   name:{t:'Arabic names',cols:[['arabic','Arabic'],['translit','Spelling'],['meaning_ur','Urdu meaning'],['meaning_en','English meaning']],f:[['arabic','Arabic name','text',1],['translit','English spelling','text'],['gender','Gender','select',[['','—'],['boy','Boy'],['girl','Girl'],['unisex','Unisex']]],['meaning_ur','Urdu meaning','text',1],['meaning_en','English meaning','text',1],['source','Reference checked (dictionary / book)','text']]},
   dua:{t:'Arabic duas',cols:[['title','Title'],['category','Category']],f:[['category','Category','select',CATS,1],['title','Title','text'],['arabic','Original Arabic text','textarea',1],['translation_ur','Urdu translation','textarea',1],['translation_en','English translation','textarea',1],['source','Source reference (only if verified)','text'],['hide_builtin','Hide the built-in dua that has this same slug','check']],rtl:['arabic']},
   banner:{t:'Website banners',cols:[['text','Text'],['link','Link']],f:[['text','Text (English)','text',1],['text_ur','Text (Urdu)','text'],['text_ar','Text (Arabic)','text'],['link','Link (https:// optional)','text']]},
   photo:{t:'Website photographs',cols:[['src','Image'],['alt','Description']],f:[['src','Image','img',1],['alt','Description for screen readers (English)','text',1],['alt_ur','Description (Urdu)','text'],['alt_ar','Description (Arabic)','text'],['placement','Where it appears','select',[['gallery','Gallery'],['home','Home page'],['about','About page']]]]},
   policy:{t:'Policy text (overrides the built-in text of the policy with the same slug)',cols:[['title','Title']],f:[['title','Title (English)','text',1],['body','Policy text (English). ## = heading.','textarea',1],['title_ur','Title (Urdu)','text'],['body_ur','Text (Urdu)','textarea'],['title_ar','Title (Arabic)','text'],['body_ar','Text (Arabic)','textarea']]},
   setting:{t:'Website settings (slug "social" = social links, slug "theme" = default theme)',cols:[['facebook','Facebook'],['instagram','Instagram'],['default_theme','Theme']],f:[['facebook','Facebook link (https://…)','text'],['instagram','Instagram link (https://…)','text'],['whatsapp_channel','WhatsApp Channel link (https://…)','text'],['default_theme','Default theme for new visitors','select',[['','Follow visitor device'],['light','Light'],['dark','Dark']]]]},
   lang:{t:'Language content (replace the Urdu or Arabic wording of any English text)',cols:[['en','English text'],['ur','Urdu'],['ar','Arabic']],f:[['en','English text (exactly as shown on the site)','text',1],['ur','Urdu','text'],['ar','Arabic','text']]}
  };
  var IC={home:'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',inbox:'M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 13h5l1 3h6l1-3h5',cal:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',users:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-7 7-7s7 3 7 7M17 4a4 4 0 0 1 0 7M22 21c0-3-2-5-5-6',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3-7 8-7s8 3 8 7',book:'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6M20 4v14h-6',check:'M5 12l5 5 9-10',doc:'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6',money:'M3 7h18v10H3zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 10v.01M18 14v.01',cog:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L6 8.5 4 8l-1 3 2 1v2l-2 1 1 3 2-.5L7.5 19l-.5 2 3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3-2-1z',mail:'M3 5h18v14H3zM3 7l9 7 9-7',shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',image:'M3 5h18v14H3zM8 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM3 17l5-5 4 4 3-3 6 6',globe:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',pen:'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',key:'M14 10a4 4 0 1 0-3 3.9L11 15h2v2h2v2h3v-3l-4.5-4.5',chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',test:'M9 3h6v5l4 9a2 2 0 0 1-2 3H7a2 2 0 0 1-2-3l4-9zM9 3h6',bell:'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',plus:'M12 5v14M5 12h14',menu:'M4 6h16M4 12h16M4 18h16',out:'M9 4H5v16h4M16 8l4 4-4 4M20 12H9',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'};
  var ic=function(n){return '<svg class="ai" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(IC[n]||IC.doc)+'"/></svg>'};
  var NAVG=[['Dashboard',[['overview','Overview','home']]],
   ['Admissions',[['admissions','Admissions','inbox'],['trials','Trial bookings','cal'],['tests','Level tests','test']]],
   ['People',[['students','Students','users'],['parents','Parents and accounts','key'],['accounts','Account passwords','shield'],['teachers','Teachers','user']]],
   ['Communication',[['treq','Teacher requests','user'],['messages','Messages','mail'],['homework','Homework','pen'],['materials','Learning materials','book']]],
   ['Teaching',[['courses','Courses','book'],['enrollments','Enrollments','check'],['schedules','Class schedules','cal'],['classes','Classes','cal'],['attendance','Attendance','check'],['reports','Progress reports','doc']]],
   ['Finance',[['fees','Monthly fees','money'],['payments','Payments','chart']]],
   ['Website content',[['c:blogpost','Blog articles','pen'],['c:blogcat','Blog categories','pen'],['c:name','Arabic names','globe'],['c:dua','Arabic duas','book'],['c:banner','Banners','bell'],['c:photo','Photographs','image'],['c:policy','Policies','shield'],['c:setting','Settings and social links','cog'],['c:lang','Language content','globe']]],
   ['System',[['emails','Email log','mail'],['audit','Activity log','shield'],['account','My account','user']]]];
  var NAV=[];NAVG.forEach(function(g){g[1].forEach(function(n){NAV.push(n)})});
  var el=function(){return root.querySelector('[data-panel]')};
  var toast=function(kind,text){var m=root.querySelector('[data-toast]');if(m){P.msg(m,kind,text);m.scrollIntoView({block:'nearest'})}};
  var errT=function(r){return r.error||'Something went wrong.'};

  // ---- lookups ----
  function loadLK(){
    return Promise.all([P.api('GET','admin/students'),P.api('GET','admin/teachers'),P.api('GET','admin/courses'),P.api('GET','admin/enrollments'),P.api('GET','admin/users')]).then(function(r){
      LK.students=(r[0].items||[]).map(function(x){return [x.id,x.full_name]});LK.teachers=(r[1].items||[]).map(function(x){return [x.id,x.name]});LK.courses=(r[2].items||[]).map(function(x){return [x.id,x.name_en]});
      LK.enrollments=(r[3].items||[]).map(function(x){return [x.id,x.student+' — '+x.course]});LK.users=r[4].items||[];
      LK.coursesRaw=r[2].items||[];
    });
  }
  function fkOpts(kind,key){
    if(kind==='users'||kind==='parent'||kind==='student'){var role=kind;return [['','—']].concat(LK.users.filter(function(u){return u.role===role}).map(function(u){return [u.id,u.name+' ('+u.email+')']}))}
    return [['','—']].concat(LK[key]||[]);
  }
  // ---- generic form ----
  function formHtml(fields,vals,attrs){
    return '<form class="fg2" data-form '+(attrs||'')+' novalidate><div class="msg full" hidden role="status"></div>'+fields.map(function(f){
      var k=f[0],lab=f[1],type=f[2],v=vals[k],req=f[3]===1||f[4]===1,opts=f[3],cls=(type==='textarea'||type==='img')?'full':'';
      if(type==='check')return '<div class="full"><label class="ck2"><input type="checkbox" name="'+k+'"'+(v?' checked':'')+'><span>'+h(T(lab))+'</span></label></div>';
      if(type==='fk')return P.field(lab,k,'select',{opts:fkOpts(f[3],f[3]),value:v==null?'':v,req:f[4]===1,cls:cls});
      if(type==='select')return P.field(lab,k,'select',{opts:opts.map(function(o){return Array.isArray(o)?o:[o,o]}),value:v==null?'':v,req:req,cls:cls});
      if(type==='tz')return P.field(lab,k,'select',{opts:[['','—']].concat(P.tzList().map(function(z){return [z,z]})),value:v||'',cls:cls});
      if(type==='img')return '<div class="full"><label for="f-'+k+'">'+h(T(lab))+'</label><input id="f-'+k+'" name="'+k+'" value="'+h(v||'')+'" placeholder="/assets/… or upload below"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-up="'+k+'" aria-label="'+h(T('Upload image'))+'"><span class="fe2" id="e-'+k+'" role="alert"></span></div>';
      return P.field(lab,k,type==='number'?'number':type,{value:v==null?'':v,req:req,cls:cls,attrs:type==='number'?'step="any"':''});
    }).join('')+'<div class="full bt"><button class="b" type="submit">'+h(T('SAVE'))+'</button><button class="b o" type="button" data-cancel>'+h(T('CANCEL'))+'</button></div></form>';
  }
  function readForm(f,fields){
    var o={};fields.forEach(function(fl){var k=fl[0],i=f.elements[k];if(!i)return;
      if(fl[2]==='check')o[k]=i.checked;else if(fl[2]==='number'||fl[2]==='fk'||fl[2]==='select'&&fl[0]!=='weekday'&&false)o[k]=i.value===''?null:Number(i.value);else if(fl[0]==='weekday')o[k]=Number(i.value);else o[k]=i.value.trim()===''?null:i.value.trim()});return o;
  }
  // ---- table renderer ----
  function table(cols,rows,actions,empty){
    if(!rows.length)return '<p class="nt">'+h(T(empty||'Nothing here yet.'))+'</p>';
    return '<div class="tbw"><table class="dt3"><thead><tr>'+cols.map(function(c){return '<th scope="col">'+h(T(c[1]))+'</th>'}).join('')+(actions?'<th scope="col"><span class="sr">'+h(T('Actions'))+'</span></th>':'')+'</tr></thead><tbody>'+rows.map(function(r,i){
      return '<tr data-i="'+i+'">'+cols.map(function(c){var v=c[2]?c[2](r):h(r[c[0]]==null?'':r[c[0]]);return '<td>'+(v===''?'—':v)+'</td>'}).join('')+(actions?'<td><div class="acts">'+actions(r,i)+'</div></td>':'')+'</tr>'}).join('')+'</tbody></table></div>';
  }
  var btn=function(a,label,cls){return '<button type="button" class="mini '+(cls||'')+'" data-act="'+a+'">'+h(T(label))+'</button>'};

  // ---- crud for DB tables ----
  var S={rows:[],q:''};
  function crud(name){
    var c=E[name];S={name:name,rows:[],q:'',form:null,c:c};
    return P.api('GET','admin/'+c.api).then(function(r){S.rows=r.items||[];drawCrud()});
  }
  function drawCrud(){
    var c=S.c,q=S.q.toLowerCase(),rows=S.rows.filter(function(r){return !q||JSON.stringify(r).toLowerCase().indexOf(q)>-1});
    var acts=function(r){var a='';if(!c.noEdit)a+=btn('edit','Edit');
      if(c.attend)a+=btn('present','Present')+btn('absent','Absent')+(r.attendance?btn('clear','Clear'):'');
      if(c.fee)a+=btn('paid','Mark paid')+btn('pending','Pending')+btn('overdue','Overdue');
      if(c.report)a+=btn(r.published?'unpub':'pub',r.published?'Unpublish':'Publish');
      if(c.detail)a+=btn('detail','Details');
      if(c.logins)a+=btn('login-s','Student login')+btn('login-p','Parent login');
      if(c.assign)a+=btn('assign','Assign teacher');
      if(c.tlogin)a+=btn('tlogin','Teacher login');
      if(!c.noDel)a+=btn('del','Delete','danger');return a};
    el().innerHTML='<h2>'+h(T(c.t))+'</h2><div data-toast class="msg" hidden role="status"></div>'+(c.extra?extraTop(c.extra):'')+'<div class="bar3"><input type="search" data-q placeholder="'+h(T('Search'))+'" aria-label="'+h(T('Search'))+'" value="'+h(S.q)+'">'+(c.noAdd?'':'<button type="button" class="b" data-act="add">'+h(T('ADD'))+'</button>')+'</div><div data-form-slot>'+(S.form?formHtml(c.f,S.form.vals):'')+'</div>'+table(c.cols,rows,acts)+'<p class="nt"><span data-no-i18n>'+rows.length+'</span> <span>'+h(T('records'))+'</span></p>';
    var q2=el().querySelector('[data-q]');if(S.keepFocus){q2.focus();q2.setSelectionRange(q2.value.length,q2.value.length);S.keepFocus=false}
    S.view=rows;
    if(S.form&&S.form.id&&c.extra==='teacher')teacherCourses();
  }
  function extraTop(x){
    if(x==='schedule')return '<div class="fg2"><div><label for="gw">'+h(T('Weeks to generate'))+'</label><input id="gw" type="number" min="1" max="12" value="4"></div><div class="full bt"><button type="button" class="b o" data-act="gen">'+h(T('GENERATE CLASSES FROM WEEKLY SCHEDULES'))+'</button><button type="button" class="b o" data-act="remind">'+h(T('SEND CLASS REMINDERS (next 24 hours)'))+'</button></div></div>';
    if(x==='feegen')return '<div class="fg2"><div><label for="fm">'+h(T('Month'))+'</label><input id="fm" type="month" value="'+new Date().toISOString().slice(0,7)+'"></div><div class="full bt"><button type="button" class="b o" data-act="feegen">'+h(T('CREATE FEES FOR ACTIVE ENROLLMENTS'))+'</button><button type="button" class="b o" data-act="overdue">'+h(T('MARK PAST-DUE FEES OVERDUE'))+'</button><button type="button" class="b o" data-act="feeremind">'+h(T('SEND FEE REMINDERS'))+'</button></div></div>';
    if(x==='attsum')return '<div data-attsum></div>';
    return '';
  }
  function teacherCourses(){
    var t=S.form.vals,have=(t.course_slugs||'').split(',');
    var box=doc.createElement('div');box.className='full';box.innerHTML='<fieldset class="fg2" data-tc style="margin:0"><legend>'+h(T('Courses this teacher teaches'))+'</legend>'+LK.coursesRaw.map(function(c){return '<label class="ck2"><input type="checkbox" value="'+c.id+'"'+(have.indexOf(c.slug)>-1?' checked':'')+'><span>'+h(c.name_en)+'</span></label>'}).join('')+'</fieldset>';
    var f=el().querySelector('[data-form] .bt');if(f)f.parentNode.insertBefore(box,f);
  }
  function loadAttSum(){P.api('GET','admin/attendance-summary').then(function(r){var d=el().querySelector('[data-attsum]');if(d)d.innerHTML='<h3>'+h(T('Attendance summary'))+'</h3>'+table([['student','Student'],['present','Present'],['absent','Absent'],['total','Total']],r.items||[],null,'No attendance has been recorded yet.')})}

  // ---- content CMS ----
  function cms(type){
    var c=CT[type];S={cms:type,c:c,rows:[],q:'',form:null};
    return P.api('GET','admin/content?type='+type).then(function(r){S.rows=r.items||[];drawCms()});
  }
  function drawCms(){
    var c=S.c,q=S.q.toLowerCase(),rows=S.rows.filter(function(r){return !q||JSON.stringify(r).toLowerCase().indexOf(q)>-1});S.view=rows;
    var cols=[['slug','Slug']].concat(c.cols.map(function(x){return [x[0],x[1],function(r){return h(String(r.data[x[0]]==null?'':r.data[x[0]]).slice(0,80))}]})).concat([['published','Status',function(r){return r.published?P.pill('active'):P.pill('pending')+' '+h(T('Unpublished'))}]]);
    var fields=[['slug','Slug (lowercase letters, digits, - or _)','text',1]].concat(c.f).concat([['published','Published','check'],['sort','Order','number']]);
    el().innerHTML='<h2>'+h(T(c.t))+'</h2><div data-toast class="msg" hidden role="status"></div><div class="bar3"><input type="search" data-q placeholder="'+h(T('Search'))+'" aria-label="'+h(T('Search'))+'" value="'+h(S.q)+'"><button type="button" class="b" data-act="add">'+h(T('ADD'))+'</button></div><div data-form-slot>'+(S.form?formHtml(fields,S.form.vals):'')+'</div>'+table(cols,rows,function(r){return btn('edit','Edit')+btn(r.published?'unpub':'pub',r.published?'Unpublish':'Publish')+btn('del','Delete','danger')})+'<p class="nt"><span data-no-i18n>'+rows.length+'</span> <span>'+h(T('records'))+'</span></p>';
    S.fields=fields;if(c.rtl)c.rtl.forEach(function(k){var i=el().querySelector('[name='+k+']');if(i){i.setAttribute('dir','rtl');i.setAttribute('lang','ar')}});
    var q2=el().querySelector('[data-q]');if(S.keepFocus){q2.focus();q2.setSelectionRange(q2.value.length,q2.value.length);S.keepFocus=false}
  }
  function cmsVals(r){var v=Object.assign({},r.data);v.slug=r.slug;v.published=!!r.published;v.sort=r.sort;return v}

  // ---- special tabs ----
  function money(list){return (list&&list.length)?list.map(function(x){return Math.round(x.total).toLocaleString('en-US')+' '+x.currency}).join(' · '):'0'}
  function overview(){
    return Promise.all([P.api('GET','admin/stats'),P.api('GET','admin/audit')]).then(function(rr){
      var r=rr[0],au=(rr[1].items||[]).slice(0,7);
      var k=[['students','Active students','users','students'],['parents','Parent accounts','key','parents'],['teachers','Teachers','user','teachers'],['enrollments','Active enrollments','check','enrollments'],['pending_admissions','Admission requests waiting','inbox','admissions',1],['pending_teacher_requests','Teacher requests waiting','user','treq',1],['new_trials','New trial bookings','cal','trials',1],['tests_waiting','Level tests to review','test','tests',1],['pending_fees','Fees pending','money','fees'],['overdue_fees','Fees overdue','money','fees',1],['classes_today','Classes today','cal','classes'],['classes_week','Classes in the next 7 days','cal','classes'],['emails_failed','Emails not sent (7 days)','mail','emails',1]];
      var cards=k.map(function(x){var n=r[x[0]]||0;return '<button type="button" class="kpi'+(x[4]&&n?' hot':'')+'" data-go="'+x[3]+'"><span class="kpi-i">'+ic(x[2])+'</span><b>'+n+'</b><span>'+h(T(x[1]))+'</span></button>'}).join('');
      var qa=[['students','Add student','add-students'],['admissions','Review admissions'],['parents','Create a login','adduser'],['enrollments','Enroll a student','add-enrollments'],['fees','Fees and payments'],['reports','Progress reports'],['c:blogpost','Write an article']].map(function(x){return '<button type="button" class="b o sm" data-quick="'+x[0]+'" data-qa="'+(x[2]||'')+'">'+h(T(x[1]))+'</button>'}).join('');
      var up=(r.upcoming||[]).map(function(c){return '<li><b data-no-i18n>'+h(c.class_date+' '+c.start_time)+'</b><span>'+h(c.student)+' — '+h(T(c.course))+'</span></li>'}).join('')||'<li class="nt">'+h(T('No classes are scheduled yet.'))+'</li>';
      var ra=(r.recent_admissions||[]).map(function(c){return '<li><b>'+h(c.student_name)+'</b><span>'+h(T(CN[c.course_slug]||c.course_slug))+'</span>'+P.pill(c.status)+'</li>'}).join('')||'<li class="nt">'+h(T('No admission requests yet.'))+'</li>';
      var ac=au.map(function(a2){return '<li><b>'+h(a2.action)+'</b><span data-no-i18n>'+h((a2.who||'')+' · '+a2.at)+'</span></li>'}).join('')||'<li class="nt">'+h(T('No activity yet.'))+'</li>';
      el().innerHTML='<div class="adm-hello"><h2>'+h(T('Overview'))+'</h2><p>'+h(T('Everything that needs your attention is highlighted. Select a card to open that section.'))+'</p></div><div class="kpis">'+cards+'</div>'
       +'<div class="adm-qa"><h3>'+h(T('Quick actions'))+'</h3><div class="acts">'+qa+'</div></div>'
       +'<div class="adm-cols"><section class="adm-card"><h3>'+h(T('Upcoming classes'))+'</h3><ul class="adm-list">'+up+'</ul></section><section class="adm-card"><h3>'+h(T('Latest admission requests'))+'</h3><ul class="adm-list">'+ra+'</ul></section>'
       +'<section class="adm-card"><h3>'+h(T('Fees'))+'</h3><p class="adm-big" data-no-i18n>'+h(money(r.paid_month))+'</p><p class="nt">'+h(T('Received this month'))+'</p><p class="adm-big sm" data-no-i18n>'+h(money(r.due_month))+'</p><p class="nt">'+h(T('Still to be paid (pending and overdue)'))+'</p></section>'
       +'<section class="adm-card"><h3>'+h(T('Recent activity'))+'</h3><ul class="adm-list">'+ac+'</ul></section></div>'
       +(r.emails_failed?'<div class="msg inf">'+h(T('Some emails were not sent. Check that RESEND_API_KEY is configured. See the Email log tab.'))+'</div>':'');
    });
  }
  function auditLog(){return P.api('GET','admin/audit').then(function(r){el().innerHTML='<h2>'+h(T('Activity log'))+'</h2><p class="nt">'+h(T('The last 300 changes made in the admin area.'))+'</p>'+table([['at','When'],['who','Who'],['action','Action'],['detail','Detail']],r.items||[],null,'No activity yet.')})}
  var AD=[];
  function admissions(){
    return Promise.all([P.api('GET','admin/admissions')]).then(function(r){AD=r[0].items||[];drawAd()});
  }
  function drawAd(open){
    var cols=[['id','#'],['created_at','Received'],['student_name','Student'],['applicant_type','Type',lab('applicant_type')],['course_slug','Course',cslug('course_slug')],['country','Country'],['status','Status',pillC('status')]];
    el().innerHTML='<h2>'+h(T('Admission requests'))+'</h2><div data-toast class="msg" hidden role="status"></div><p class="nt">'+h(T('Admissions are never approved automatically. Approving creates the student account (and the parent account for a child) and emails access instructions.'))+'</p>'+table(cols,AD,function(r){return btn('view','Review')})+'<div data-form-slot></div>';
  }
  function adDetail(r){
    var rows=[['Student',r.student_name],['Type',T(P.cap(r.applicant_type))],['Course',T(CN[r.course_slug]||r.course_slug)],['Class type',T(P.cap(r.class_type||''))],['Level',r.level],['Country',r.country],['Time zone',r.timezone],['Student email',r.student_email],['Student phone',r.student_phone],['Birth year',r.birth_year],['Preferred times',r.preferred_times],['Message',r.message],['Parent or guardian',r.guardian_name],['Relationship',r.guardian_relation],['Guardian email',r.guardian_email],['Guardian phone',r.guardian_phone],['Consent given',r.consent?'Yes':'No'],['Decision note',r.decision_note]].filter(function(x){return x[1]!=null&&x[1]!==''});
    return '<div class="fg2" data-ad="'+r.id+'"><div class="full"><h3>'+h(T('Admission request'))+' <span data-no-i18n>#'+r.id+'</span> '+P.pill(r.status)+'</h3>'+rows.map(function(x){return '<p><strong>'+h(T(x[0]))+'</strong>: <span>'+h(x[1])+'</span></p>'}).join('')+'</div>'
      +(r.status==='pending'?P.field('Assign teacher','teacher_id','select',{opts:fkOpts('teachers','teachers')})+P.field('Monthly fee','monthly_fee','number',{attrs:'step="any" min="0"'})+P.field('Currency','currency','select',{opts:CUR})+P.field('Note (included in the email)','note','text',{cls:'full'})+'<div class="full bt"><button type="button" class="b" data-act="approve">'+h(T('APPROVE AND CREATE ACCOUNT'))+'</button><button type="button" class="b o" data-act="reject">'+h(T('REJECT'))+'</button><button type="button" class="b o" data-act="close">'+h(T('CLOSE'))+'</button></div>':'<div class="full bt"><button type="button" class="b o" data-act="close">'+h(T('CLOSE'))+'</button></div>')+'</div>';
  }
  var US=[];
  function users(){
    return P.api('GET','admin/users').then(function(r){US=r.items||[];drawUsers()});
  }
  function drawUsers(){
    el().innerHTML='<h2>'+h(T('Parents and accounts'))+'</h2><div data-toast class="msg" hidden role="status"></div><p class="nt">'+h(T('Create logins for students and parents, set or reset passwords, and switch accounts on or off. Accounts created from an admission request appear here too.'))+'</p><div class="bar3"><input type="search" data-q placeholder="'+h(T('Search'))+'" aria-label="'+h(T('Search'))+'" value="'+h(S.uq||'')+'"><button type="button" class="b" data-act="adduser">'+ic('plus')+' '+h(T('ADD ACCOUNT'))+'</button></div><div data-form-slot></div>'+table([['name','Name'],['email','Login email'],['role','Role',lab('role')],['has_password','Password set',function(r){return r.has_password?'✓':'—'}],['active','Status',function(r){return r.active?P.pill('active'):P.pill('rejected')}]],UV(),function(r){return btn('edituser','Edit')+btn('setpw','Set password')+btn('invite','Send setup / reset link')+btn(r.active?'deactivate':'activate',r.active?'Deactivate':'Activate',r.active?'danger':'')});
  }
  function UV(){var q=(S.uq||'').toLowerCase();return US.filter(function(r){return !q||JSON.stringify(r).toLowerCase().indexOf(q)>-1})}
  function genPw(){var L='abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ',D='23456789',a=new Uint32Array(12);crypto.getRandomValues(a);var o='';for(var i=0;i<12;i++){var set=(i%4===3)?D:L;o+=set.charAt(a[i]%set.length)}return o+'7'}
  function pwField(id){return '<div class="full"><label for="'+id+'">'+h(T('Password'))+'</label><div class="pwrow"><input id="'+id+'" name="password" type="text" autocomplete="off" minlength="10" spellcheck="false"><button type="button" class="mini" data-genpw>'+h(T('Generate'))+'</button><button type="button" class="mini" data-copypw>'+h(T('Copy'))+'</button></div><span class="nt">'+h(T('At least 10 characters with letters and numbers. Give the password to the user privately; they can change it under My account.'))+'</span></div>'}
  function loginForm(st,kind){
    var cur=kind==='student'?st.user_email:st.parent_email,nm=kind==='student'?st.full_name:'';
    return '<form class="fg2" data-login data-sid="'+st.id+'" data-kind="'+kind+'" novalidate><div class="msg full" hidden role="status"></div><div class="full"><h3>'+h(T(kind==='student'?'Student login':'Parent login'))+' — <span data-no-i18n>'+h(st.full_name)+'</span></h3>'+(cur?'<p class="nt">'+h(T('This record already has a login. Saving changes the email and password of that login.'))+' <span data-no-i18n>'+h(cur)+'</span></p>':'<p class="nt">'+h(T('Choose the email and password this person will use on the Login page.'))+'</p>')+'</div>'
     +P.field('Full name','name','text',{value:nm,req:true})+P.field('Login email','email','email',{value:cur||'',req:true})+pwField('lp-'+st.id)
     +'<div class="full"><label class="ck2"><input type="checkbox" name="send_email"><span>'+h(T('Also email the login page and email address (the password is never emailed)'))+'</span></label></div><div class="full bt"><button class="b" type="submit">'+h(T('SAVE LOGIN'))+'</button><button class="b o" type="button" data-cancel>'+h(T('CANCEL'))+'</button></div></form>';
  }
  var TS=[];
  function tests(){return P.api('GET','admin/tests').then(function(r){TS=r.items||[];drawTests()})}
  function drawTests(){
    el().innerHTML='<h2>'+h(T('Free level tests'))+'</h2><div data-toast class="msg" hidden role="status"></div><p class="nt">'+h(T('Students only see their total score and recommended level. A teacher reviews each test and confirms the level here.'))+'</p>'+table([['created_at','Received'],['name','Name'],['email','Email'],['total','Score',function(r){return h(r.total+' / '+r.out_of)}],['level','Initial level'],['confirmed_level','Confirmed level'],['status','Status',function(r){return P.pill(r.status==='reviewed'?'approved':'pending')}]],TS,function(){return btn('review','Review')})+'<div data-form-slot></div>';
  }
  function emails(){return P.api('GET','admin/email-log').then(function(r){el().innerHTML='<h2>'+h(T('Email log'))+'</h2>'+table([['at','When'],['to_addr','To'],['subject','Subject'],['kind','Type'],['status','Status',function(x){return P.pill(x.status==='sent'?'paid':x.status==='failed'?'overdue':'pending')+' '+h(x.error||'')}]],r.items||[],null)})}
  function account(){
    el().innerHTML='<h2>'+h(T('My account'))+'</h2><form class="fg2" data-pw novalidate><div class="msg full" hidden role="status"></div>'+P.field('Current password','current','password',{req:true,ac:'current-password'})+P.field('New password','password','password',{req:true,ac:'new-password',attrs:'minlength="10"'})+'<div class="full bt"><button class="b" type="submit">'+h(T('CHANGE PASSWORD'))+'</button></div></form>';
  }

  // ---- teacher requests, messages, homework, materials, account passwords ----
  function fmtT(s){return s?h(String(s).slice(0,16)):''}
  function treq(){
    return P.api('GET','admin/teacher-requests').then(function(r){S={view:r.items||[],name:'treq'};var rows=S.view;
      el().innerHTML='<h2>'+h(T('Teacher requests'))+'</h2><div data-toast class="msg" hidden role="status"></div><p class="nt">'+h(T('When an approved student chooses a teacher, the request arrives here. Approve it to assign that teacher, or assign a different teacher. Once a teacher is assigned, the student can only talk to that teacher.'))+'</p>'
       +table([['created_at','Requested',function(x){return fmtT(x.created_at)}],['student','Student'],['teacher','Requested teacher'],['note','Student note'],['current_teacher','Assigned now'],['status','Status',function(x){return P.pill(x.status==='approved'?'active':x.status==='pending'?'pending':'overdue')+' '+h(T(P.cap(x.status)))}]],rows,function(x){return x.status==='pending'?btn('tr-approve','Approve or assign')+btn('tr-decline','Decline','danger'):''},'No teacher requests yet.')+'<div data-form-slot></div>';
    });
  }
  function teacherSel(sel){return P.field('Teacher','teacher_id','select',{opts:[['','— None —']].concat(LK.teachers||[]),value:sel||''})}
  function msgs(){
    return P.api('GET','admin/messages').then(function(r){S={view:r.items||[],name:'messages'};
      el().innerHTML='<h2>'+h(T('Messages'))+'</h2><div data-toast class="msg" hidden role="status"></div><p class="nt">'+h(T('Oversight of the in-site conversations between students and teachers. Open a conversation to read it.'))+'</p>'
       +table([['student','Student'],['teacher','Teacher'],['count','Messages'],['last_at','Last message',function(x){return fmtT(x.last_at)}],['assigned','Assigned teacher',function(x){return x.assigned?'✓':'—'}]],S.view,function(){return btn('openthread','Open')},'No messages yet.')+'<div data-form-slot></div>';
    });
  }
  function hwa(){
    return P.api('GET','admin/homework').then(function(r){S={view:r.items||[],name:'homework'};
      el().innerHTML='<h2>'+h(T('Homework'))+'</h2><p class="nt">'+h(T('Homework given by teachers and its status.'))+'</p>'+table([['created_at','Given',function(x){return fmtT(x.created_at)}],['student','Student'],['teacher','Teacher'],['title','Title'],['due_on','Due'],['status','Status',function(x){return P.pill(x.status==='checked'?'active':x.status==='submitted'?'pending':'paused')+' '+h(T(P.cap(x.status)))}],['grade','Grade']],S.view,null,'No homework yet.');
    });
  }
  function mats(){
    return P.api('GET','admin/materials').then(function(r){S={view:r.items||[],name:'materials'};
      el().innerHTML='<h2>'+h(T('Learning materials'))+'</h2><div data-toast class="msg" hidden role="status"></div><p class="nt">'+h(T('Links and PDF files (up to 2 MB) that students, parents and teachers can open or download in their portals.'))+'</p><div class="bar3"><button type="button" class="b" data-act="mat-add">'+h(T('ADD'))+'</button></div><div data-form-slot></div>'
       +table([['title','Title'],['course_slug','Course',function(x){return x.course_slug?h(T(CN[x.course_slug])):h(T('All courses'))}],['url','Link / file',function(x){return x.has_file?h(x.file_name||'PDF'):h(x.url||'')}],['active','Visible',function(x){return x.active?'✓':'—'}]],S.view,function(){return btn('mat-edit','Edit')+btn('mat-del','Delete','danger')},'No materials yet.');
    });
  }
  function matForm(m){m=m||{};
    return '<form class="fg2" data-mat data-id="'+(m.id||'')+'" novalidate><div class="msg full" hidden role="status"></div>'+P.field('Title','title','text',{value:m.title||'',req:true,cls:'full'})+P.field('Description','description','text',{value:m.description||'',cls:'full'})
     +P.field('Course','course_slug','select',{opts:[['','All courses'],['qaida','Qaida'],['nazra','Nazra Quran'],['hifz','Hifz Revision'],['arabic','Basic Arabic Language']],value:m.course_slug||''})+P.field('Link (https://…)','url','url',{value:m.url||''})
     +'<div class="full"><label for="mf">'+h(T('Or upload a PDF (max 2 MB)'))+'</label><input id="mf" type="file" accept="application/pdf" name="file"></div><div class="full"><label class="ck2"><input type="checkbox" name="active"'+(m.active===0?'':' checked')+'><span>'+h(T('Visible to students'))+'</span></label></div>'
     +'<div class="full bt"><button class="b" type="submit">'+h(T('SAVE'))+'</button><button class="b o" type="button" data-act="mat-cancel">'+h(T('CANCEL'))+'</button></div></form>';
  }
  function accts(){
    return P.api('GET','admin/accounts').then(function(r){S={view:r.items||[],name:'accounts'};drawAccts()});
  }
  function drawAccts(){
    var q=(S.aq||'').toLowerCase(),rows=S.all?S.all:(S.all=S.view);S.view=rows.filter(function(x){return !q||JSON.stringify(x).toLowerCase().indexOf(q)>-1});
    el().innerHTML='<h2>'+h(T('Account passwords'))+'</h2><div data-toast class="msg" hidden role="status"></div><p class="nt">'+h(T('Passwords are stored encrypted, so nobody can read them, not even you. This page shows when each account was created, when its generated password was made and emailed, and whether the user has chosen their own. Use "New password" to create a fresh password and email it; it is also shown here once.'))+'</p>'
     +'<div class="bar3"><input type="search" data-aq placeholder="'+h(T('Search'))+'" value="'+h(S.aq||'')+'"></div><div data-form-slot></div>'
     +table([['name','Name'],['email','Login email'],['role','Role',function(x){return h(T(P.cap(x.role)))}],['students','Linked students'],['created_at','Account created',function(x){return fmtT(x.created_at)}],['pw_generated_at','Password created',function(x){return x.pw_generated_at?fmtT(x.pw_generated_at):'—'}],['pw_emailed_at','Emailed',function(x){return x.pw_emailed_at?fmtT(x.pw_emailed_at):'—'}],
      ['pw_changed_at','User changed it',function(x){return x.pw_changed_at?fmtT(x.pw_changed_at):x.must_change?h(T('Not yet')):'—'}],['last_login_at','Last login',function(x){return x.last_login_at?fmtT(x.last_login_at):'—'}],['active','Status',function(x){return x.active?P.pill('active'):P.pill('paused')}]],S.view,function(x){return btn('regen','New password')},'No accounts yet.');
  }
  function credCard(list){
    return '<div class="card" data-no-i18n-wrap><h3>'+h(T('Login details (shown only now)'))+'</h3><p class="nt">'+h(T('If the email did not arrive, give these details to the person yourself. They will be asked to choose their own password at first login.'))+'</p>'
     +list.map(function(c){return '<p><strong data-no-i18n>'+h(c.email)+'</strong> · '+h(T(P.cap(c.role)))+' · <code data-no-i18n>'+h(c.password)+'</code> · '+(c.emailed?'✓ '+h(T('emailed')):'✗ '+h(T('not emailed')))+'</p>'}).join('')+'</div>';
  }
  function tloginForm(t){
    return '<form class="fg2" data-tlogin data-tid="'+t.id+'" novalidate><div class="msg full" hidden role="status"></div><div class="full"><h3>'+h(T('Teacher login'))+' — <span data-no-i18n>'+h(t.name)+'</h3>'+(t.login_email?'<p class="nt">'+h(T('This teacher already has a login. Saving changes the email and, if you type or generate one, the password.'))+'</p>':'<p class="nt">'+h(T('Set the email and password this teacher will use to log in at the Teachers portal.'))+'</p>')+'</div>'
     +P.field('Login email','email','email',{value:t.login_email||'',req:true})+pwField('tp-'+t.id)
     +'<div class="full"><label class="ck2"><input type="checkbox" name="gen"><span>'+h(T('Generate a random password and email it to the teacher'))+'</span></label></div><div class="full bt"><button class="b" type="submit">'+h(T('SAVE LOGIN'))+'</button><button class="b o" type="button" data-cancel>'+h(T('CANCEL'))+'</button></div></form>';
  }

  // ---- navigation ----
  function shell(){
    root.innerHTML='<div class="adm" data-adm><aside class="adm-side" aria-label="'+h(T('Admin sections'))+'"><div class="adm-brand"><img src="/assets/logo.jpg" alt="" width="40" height="40"><div><b>QURANIC CORE</b><small>'+h(T('Admin Portal'))+'</small></div></div><nav data-nav role="tablist" aria-orientation="vertical"></nav><div class="adm-foot"><a class="adm-link" href="'+P.mainUrl+'" target="_blank" rel="noopener">'+ic('eye')+'<span>'+h(T('View website'))+'</span></a></div></aside><div class="adm-scrim" data-menu-close></div><div class="adm-main"><header class="adm-top"><button type="button" class="adm-burger" data-menu aria-label="'+h(T('Open menu'))+'">'+ic('menu')+'</button><div class="adm-crumb"><span class="adm-g" data-crumb-g></span><b data-crumb></b></div><div class="adm-user"><span class="adm-av" aria-hidden="true">'+h((me.user.name||'A').trim().charAt(0).toUpperCase())+'</span><span class="adm-un"><b>'+h(me.user.name)+'</b><small>'+h(T('Administrator'))+'</small></span><button type="button" class="mini" data-logout>'+ic('out')+' <span>'+h(T('Log out'))+'</span></button></div></header><div class="adm-body" data-panel></div></div></div>';
    doc.body.classList.add('admin-app');drawNav();
  }
  function drawNav(){
    root.querySelector('[data-nav]').innerHTML=NAVG.map(function(g){return '<div class="adm-grp"><div class="adm-gt">'+h(T(g[0]))+'</div>'+g[1].map(function(n){return '<button type="button" role="tab" class="adm-it" data-go="'+n[0]+'" aria-selected="'+(cur===n[0])+'">'+ic(n[2])+'<span>'+h(T(n[1]))+'</span></button>'}).join('')+'</div>'}).join('');
    var item=NAV.filter(function(n){return n[0]===cur})[0],grp=NAVG.filter(function(g){return g[1].some(function(n){return n[0]===cur})})[0];
    var c=root.querySelector('[data-crumb]'),cg=root.querySelector('[data-crumb-g]');if(c&&item){c.textContent=T(item[1]);cg.textContent=T(grp[0])+' / '}
  }
  function go(k){
    cur=k;drawNav();root.querySelector('[data-adm]').classList.remove('open');el().innerHTML='<p class="nt">'+h(T('Loading…'))+'</p>';window.scrollTo(0,0);
    var p=k.indexOf('c:')===0?cms(k.slice(2)):k==='overview'?overview():k==='admissions'?admissions():k==='parents'?users():k==='accounts'?accts():k==='treq'?treq():k==='messages'?msgs():k==='homework'?hwa():k==='materials'?mats():k==='tests'?tests():k==='emails'?emails():k==='audit'?auditLog():k==='account'?Promise.resolve(account()):crud(k);
    return p.then(function(){if(k==='attendance')loadAttSum()});
  }
  var me;
  root.addEventListener('click',function(e){
    var g=e.target.closest('[data-go]');if(g){go(g.dataset.go);return}
    if(e.target.closest('[data-menu]')){root.querySelector('[data-adm]').classList.add('open');return}
    if(e.target.closest('[data-menu-close]')){root.querySelector('[data-adm]').classList.remove('open');return}
    if(e.target.closest('[data-logout]')){P.api('POST','auth/logout',{}).then(function(){location.replace('/login/')});return}
    var qk=e.target.closest('[data-quick]');if(qk){var qa=qk.dataset.qa;go(qk.dataset.quick).then(function(){if(qa==='adduser')act('adduser',qk);else if(qa&&qa.indexOf('add-')===0)act('add',qk)});return}
    if(e.target.closest('[data-genpw]')){var pi=e.target.closest('form').querySelector('[name=password]');pi.value=genPw();return}
    if(e.target.closest('[data-copypw]')){var pv=e.target.closest('form').querySelector('[name=password]').value,msg=e.target.closest('form').querySelector('.msg');if(pv&&navigator.clipboard){navigator.clipboard.writeText(pv).then(function(){P.msg(msg,'ok','Copied.')},function(){})}return}
    var a=e.target.closest('[data-act]');if(!a||busy)return;act(a.dataset.act,a)
  });
  root.addEventListener('input',function(e){if(e.target.matches('[data-aq]')){S.aq=e.target.value;drawAccts();var q4=el().querySelector('[data-aq]');q4.focus();q4.setSelectionRange(q4.value.length,q4.value.length);return}
    if(e.target.matches('[data-q]')&&cur==='parents'){S.uq=e.target.value;var sl=el().querySelector('[data-form-slot]').innerHTML;drawUsers();el().querySelector('[data-form-slot]').innerHTML=sl;var q3=el().querySelector('[data-q]');q3.focus();q3.setSelectionRange(q3.value.length,q3.value.length);return}
    if(e.target.matches('[data-q]')){S.q=e.target.value;S.keepFocus=true;if(S.cms)drawCms();else drawCrud()}});
  function slot(html){var s=el().querySelector('[data-form-slot]');s.innerHTML=html;s.scrollIntoView({block:'nearest'});var i=s.querySelector('input,select,textarea');if(i&&i.type!=='file')i.focus()}
  function rowOf(a){var tr=a.closest('tr');return tr?S.view?S.view[+tr.dataset.i]:null:null}
  function done(p,okText){busy=true;return p.then(function(r){busy=false;if(r.ok){toast('ok',okText||'Saved.')}else toast('bad',errT(r));return r},function(){busy=false;toast('bad','Network error.')})}
  function act(x,a){
    var tr=a.closest('tr'),r;
    if(cur==='treq'){
      r=S.view[+(tr&&tr.dataset.i)];
      if(x==='tr-approve'){slot('<form class="fg2" data-trapp data-id="'+r.id+'" novalidate><div class="msg full" hidden role="status"></div><div class="full"><h3>'+h(T('Assign teacher'))+' — <span data-no-i18n>'+h(r.student)+'</span></h3><p class="nt">'+h(T('The student asked for'))+' <b data-no-i18n>'+h(r.teacher)+'</b>. '+h(T('Keep the choice or pick a different teacher.'))+'</p></div>'+P.field('Teacher','teacher_id','select',{opts:LK.teachers,value:r.teacher_id,req:true})+P.field('Note (optional)','note','text')+'<div class="full bt"><button class="b" type="submit">'+h(T('ASSIGN'))+'</button><button class="b o" type="button" data-cancel>'+h(T('CANCEL'))+'</button></div></form>');return}
      if(x==='tr-decline'){var nt=window.prompt(T('Reason for declining (optional)'),'');if(nt===null)return;done(P.api('POST','admin/teacher-requests/'+r.id+'/decline',{note:nt}),'Declined. The student was told.').then(treq);return}
    }
    if(cur==='messages'&&x==='openthread'){r=S.view[+tr.dataset.i];P.api('GET','admin/messages?student_id='+r.student_id).then(function(m){var items=(m.items||[]).filter(function(z){return z.teacher===r.teacher}).reverse();slot('<div class="card"><h3 data-no-i18n>'+h(r.student+' ↔ '+r.teacher)+'</h3>'+(items.map(function(z){return '<p><b>'+h(T(P.cap(z.sender_role)))+'</b> <small data-no-i18n>'+fmtT(z.created_at)+'</small><br><span data-no-i18n>'+h(z.body)+'</span></p>'}).join('')||'<p class="nt">'+h(T('Nothing here yet.'))+'</p>')+'<div class="bt"><button type="button" class="b o" data-cancel>'+h(T('CLOSE'))+'</button></div></div>')});return}
    if(cur==='accounts'&&x==='regen'){r=S.view[+tr.dataset.i];P.confirmBox('Create a new random password for this account, sign the user out and email the new password?','Create').then(function(y){if(!y)return;done(P.api('POST','admin/users/'+r.id+'/regenerate',{send_email:true}),'A new password was created.').then(function(z){if(z.ok){accts().then(function(){slot(credCard([{email:z.email,role:r.role,password:z.password,emailed:z.emailed}]))})}})});return}
    if(cur==='materials'){
      if(x==='mat-add'){slot(matForm());return}
      if(x==='mat-cancel'){slot('');return}
      r=S.view[+(tr&&tr.dataset.i)];
      if(x==='mat-edit'){slot(matForm(r));return}
      if(x==='mat-del'){P.confirmBox('Delete this material permanently?','Delete').then(function(y){if(y)done(P.api('DELETE','admin/materials/'+r.id),'Deleted.').then(mats)});return}
    }
    if(cur==='students'&&x==='assign'){r=rowOf(a);if(r)slot('<form class="fg2" data-assign data-sid="'+r.id+'" novalidate><div class="msg full" hidden role="status"></div><div class="full"><h3>'+h(T('Assign teacher'))+' — <span data-no-i18n>'+h(r.full_name)+'</span></h3><p class="nt">'+h(T('Once a teacher is assigned, the student can message only that teacher. Choose "None" to remove the assignment.'))+'</p></div>'+teacherSel(r.assigned_teacher_id)+'<div class="full bt"><button class="b" type="submit">'+h(T('SAVE'))+'</button><button class="b o" type="button" data-cancel>'+h(T('CANCEL'))+'</button></div></form>');return}
    if(cur==='teachers'&&x==='tlogin'){r=rowOf(a);if(r)slot(tloginForm(r));return}
    if(cur==='admissions'||x==='view'&&cur==='admissions'){
      if(x==='view'){r=AD[+tr.dataset.i];slot(adDetail(r));return}
      var box=a.closest('[data-ad]'),id=box&&box.dataset.ad;
      if(x==='close'){box.parentNode.innerHTML='';return}
      if(x==='approve'){done(P.api('POST','admin/admissions/'+id+'/approve',{teacher_id:+box.querySelector('[name=teacher_id]').value||null,monthly_fee:box.querySelector('[name=monthly_fee]').value||null,currency:box.querySelector('[name=currency]').value,note:box.querySelector('[name=note]').value}),'Approved. A unique password was generated for each new account and emailed.').then(function(r){if(r.ok){loadLK().then(admissions).then(function(){if(r.credentials&&r.credentials.length)slot(credCard(r.credentials))})}});return}
      if(x==='reject'){P.confirmBox('Reject this admission request? The applicant will be notified by email.','Reject').then(function(y){if(!y)return;done(P.api('POST','admin/admissions/'+id+'/reject',{note:box.querySelector('[name=note]').value}),'Rejected.').then(function(r){if(r.ok)admissions()})});return}
    }
    if(cur==='parents'){
      if(x==='adduser'){slot('<form class="fg2" data-newuser novalidate><div class="msg full" hidden role="status"></div><div class="full"><h3>'+h(T('New account'))+'</h3></div>'+P.field('Role','role','select',{opts:[['parent','Parent'],['student','Student'],['admin','Admin']],value:'parent'})+P.field('Full name','name','text',{req:true})+P.field('Login email','email','email',{req:true})+P.field('Phone','phone','text',{})+pwField('np-pass')+'<div class="full"><span class="nt">'+h(T('Leave the password empty to email the person a link to choose their own password.'))+'</span></div><div class="full bt"><button class="b" type="submit">'+h(T('CREATE ACCOUNT'))+'</button><button class="b o" type="button" data-cancel>'+h(T('CANCEL'))+'</button></div></form>');return}
      if(x==='cancel'||x==='close'){slot('');return}
      r=UV()[+tr.dataset.i];
      if(x==='edituser'){slot('<form class="fg2" data-edituser data-uid="'+r.id+'" novalidate><div class="msg full" hidden role="status"></div><div class="full"><h3>'+h(T('Edit account'))+' — <span data-no-i18n>'+h(r.email)+'</span></h3></div>'+P.field('Full name','name','text',{value:r.name,req:true})+P.field('Login email','email','email',{value:r.email,req:true})+P.field('Phone','phone','text',{value:r.phone||''})+'<div class="full bt"><button class="b" type="submit">'+h(T('SAVE'))+'</button><button class="b o" type="button" data-cancel>'+h(T('CANCEL'))+'</button></div></form>');return}
      if(x==='setpw'){slot('<form class="fg2" data-setpw data-uid="'+r.id+'" novalidate><div class="msg full" hidden role="status"></div><div class="full"><h3>'+h(T('Set password'))+' — <span data-no-i18n>'+h(r.email)+'</span></h3><p class="nt">'+h(T('The user is signed out of every device and must use the new password.'))+'</p></div>'+pwField('sp-pass')+'<div class="full bt"><button class="b" type="submit">'+h(T('SET PASSWORD'))+'</button><button class="b o" type="button" data-cancel>'+h(T('CANCEL'))+'</button></div></form>');return}
      if(x==='invite'){done(P.api('POST','admin/users/'+r.id+'/invite',{}),'The link was emailed.');return}
      if(x==='deactivate'){P.confirmBox('Deactivate this account? The user will be signed out and cannot log in.','Deactivate').then(function(y){if(y)done(P.api('PATCH','admin/users/'+r.id,{active:false}),'Account deactivated.').then(users)});return}
      if(x==='activate'){done(P.api('PATCH','admin/users/'+r.id,{active:true}),'Account activated.').then(users);return}
    }
    if(cur==='students'&&(x==='login-s'||x==='login-p')){r=rowOf(a);if(r)slot(loginForm(r,x==='login-s'?'student':'parent'));return}
    if(cur==='tests'){
      if(x==='review'){r=TS[+tr.dataset.i];var ar=Object.keys(r.areas).map(function(k){return k+': '+r.areas[k].ok+'/'+r.areas[k].n}).join(' · ');slot('<div class="fg2" data-tid="'+r.id+'"><div class="full"><p><strong>'+h(T('Subject-wise marks (staff only)'))+'</strong>: <span data-no-i18n>'+h(ar)+'</span></p></div>'+P.field('Confirmed level','confirmed_level','text',{value:r.confirmed_level||r.level,attrs:'maxlength="80"'})+P.field('Teacher note (included in the email)','teacher_note','text',{value:r.teacher_note||''})+'<div class="full bt"><button type="button" class="b" data-act="savetest">'+h(T('CONFIRM LEVEL'))+'</button><button type="button" class="b o" data-act="close">'+h(T('CLOSE'))+'</button></div></div>');return}
      if(x==='close'){slot('');return}
      if(x==='savetest'){var b=a.closest('[data-tid]');done(P.api('PUT','admin/tests/'+b.dataset.tid,{confirmed_level:b.querySelector('[name=confirmed_level]').value,teacher_note:b.querySelector('[name=teacher_note]').value}),'Level confirmed. The student was emailed.').then(tests);return}
    }
    // generic crud + cms
    var isC=!!S.cms;
    if(x==='add'){var fl=isC?S.fields:S.c.f,v={};if(!isC&&S.name==='enrollments'){v.currency='PKR'}if(isC)v.published=true;S.form={vals:v};if(isC)drawCms();else drawCrud();return}
    if(x==='cancel'){S.form=null;isC?drawCms():drawCrud();return}
    if(x==='edit'||x==='detail'){r=rowOf(a);if(!r)return;S.form={id:r.id,vals:isC?cmsVals(r):Object.assign({},r)};isC?drawCms():drawCrud();return}
    if(x==='del'){r=rowOf(a);P.confirmBox('Delete this record permanently? This cannot be undone.','Delete').then(function(y){if(!y)return;done(P.api('DELETE',isC?'admin/content/'+r.id:'admin/'+S.c.api+'/'+r.id),'Deleted.').then(function(x2){if(x2.ok)reload()})});return}
    if(x==='pub'||x==='unpub'){r=rowOf(a);if(isC){done(P.api('PUT','admin/content/'+r.id,{type:S.cms,slug:r.slug,data:r.data,published:x==='pub',sort:r.sort}),x==='pub'?'Published.':'Unpublished.').then(reload)}else done(P.api('POST','admin/reports/'+r.id+'/publish',{published:x==='pub'}),x==='pub'?'Published. The family was emailed.':'Unpublished.').then(reload);return}
    if(x==='present'||x==='absent'){r=rowOf(a);done(P.api('PUT','admin/attendance/'+r.id,{status:x}),'Attendance saved.').then(reload);return}
    if(x==='clear'){r=rowOf(a);done(P.api('DELETE','admin/attendance/'+r.id),'Attendance cleared.').then(reload);return}
    if(x==='paid'){r=rowOf(a);var ref=window.prompt(T('Bank transfer reference (optional)'),'');if(ref===null)return;done(P.api('PUT','admin/fees/'+r.id+'/status',{status:'paid',reference:ref}),'Marked paid. A payment record was created and the family was emailed.').then(reload);return}
    if(x==='pending'||x==='overdue'){r=rowOf(a);done(P.api('PUT','admin/fees/'+r.id+'/status',{status:x}),'Fee updated.').then(reload);return}
    if(x==='gen'){done(P.api('POST','admin/classes-generate',{weeks:+el().querySelector('#gw').value||4}),'Classes generated.').then(function(r){if(r.ok)toast('ok','Classes generated: '+r.created)});return}
    if(x==='remind'){done(P.api('POST','admin/classes-remind',{}),'Reminders sent.').then(function(r){if(r.ok)toast('ok','Reminders sent: '+r.reminded)});return}
    if(x==='feegen'){done(P.api('POST','admin/fees-generate',{month:el().querySelector('#fm').value}),'Fees created.').then(function(r){if(r.ok){toast('ok','Fees created: '+r.created);reload()}});return}
    if(x==='overdue'){done(P.api('POST','admin/fees-overdue',{}),'Done.').then(function(r){if(r.ok){toast('ok','Fees marked overdue: '+r.updated);reload()}});return}
    if(x==='feeremind'){P.confirmBox('Send a reminder email for every pending and overdue fee?','Send').then(function(y){if(y)done(P.api('POST','admin/fees-remind',{}),'Reminders sent.').then(function(r){if(r.ok)toast('ok','Reminders sent: '+r.reminded)})});return}
  }
  function reload(){if(S.cms)return cms(S.cms);if(cur==='parents')return users();return crud(cur).then(function(){if(cur==='attendance')loadAttSum()})}
  root.addEventListener('click',function(e){var c=e.target.closest('[data-cancel]');if(c){if(c.closest('[data-newuser]')||/^(parents|tests|admissions|treq|messages|accounts|materials)$/.test(cur)||c.closest('[data-tlogin],[data-assign]')){var s=el().querySelector('[data-form-slot]');if(s)s.innerHTML='';return}S.form=null;S.cms?drawCms():drawCrud()}});
  // uploads
  root.addEventListener('change',function(e){
    var u=e.target.closest('[data-up]');if(!u||!u.files[0])return;var file=u.files[0];
    if(file.size>1000000){toast('bad','Image must be smaller than 1 MB.');return}
    var rd=new FileReader();rd.onload=function(){var b64=String(rd.result).split(',')[1];P.api('POST','admin/media',{name:file.name.slice(0,90),mime:file.type,data:b64}).then(function(r){if(r.ok){u.form.elements[u.dataset.up].value=r.src;toast('ok','Image uploaded. Press SAVE to use it.')}else toast('bad',errT(r))})};rd.readAsDataURL(file);
  });
  // submits
  root.addEventListener('submit',function(e){
    e.preventDefault();var f=e.target,st=f.querySelector('.msg');if(st)st.hidden=true;
    if(f.matches('[data-pw]')){P.api('POST','auth/change-password',{current:f.current.value,password:f.password.value}).then(function(r){if(r.ok){f.reset();P.msg(st,'ok','Your password was changed.')}else P.msg(st,'bad',errT(r))});return}
    if(f.matches('[data-trapp]')){P.api('POST','admin/teacher-requests/'+f.dataset.id+'/approve',{teacher_id:+f.teacher_id.value,note:f.note.value}).then(function(r){if(r.ok){treq().then(function(){toast('ok','Teacher assigned. The student and teacher were emailed.')})}else P.showErr(f,r,st)});return}
    if(f.matches('[data-assign]')){P.api('POST','admin/students/'+f.dataset.sid+'/assign-teacher',{teacher_id:f.teacher_id.value||null}).then(function(r){if(r.ok){loadLK().then(reload).then(function(){toast('ok','Saved.')})}else P.showErr(f,r,st)});return}
    if(f.matches('[data-tlogin]')){var gen=f.gen.checked,d4={email:f.email.value.trim(),password:f.password.value,generate:gen,send_email:gen||undefined};P.api('POST','admin/teachers/'+f.dataset.tid+'/login',d4).then(function(r){if(r.ok){reload().then(function(){toast('ok','Teacher login saved.');if(r.password)slot(credCard([{email:r.email,role:'teacher',password:r.password,emailed:r.emailed}]))})}else P.showErr(f,r,st)});return}
    if(f.matches('[data-mat]')){var fe=f.file.files[0],body={title:f.title.value.trim(),description:f.description.value.trim(),course_slug:f.course_slug.value,url:f.url.value.trim(),active:f.active.checked};var send=function(){P.api(f.dataset.id?'PUT':'POST','admin/materials'+(f.dataset.id?'/'+f.dataset.id:''),body).then(function(r){if(r.ok)mats().then(function(){toast('ok','Saved.')});else P.showErr(f,r,st)})};
      if(fe){if(fe.size>2000000){P.msg(st,'bad','The file must be a PDF smaller than 2 MB.');return}var rd=new FileReader();rd.onload=function(){body.file_data=String(rd.result).split(',')[1];body.file_name=fe.name.slice(0,90);send()};rd.readAsDataURL(fe)}else send();return}
    if(f.matches('[data-newuser]')){var d=readForm(f,[['role','','select'],['name','','text'],['email','','text'],['phone','','text'],['password','','text']]);if(!d.password)delete d.password;P.api('POST','admin/users',d).then(function(r){if(r.ok){loadLK().then(users).then(function(){toast('ok',r.password_set?'Account created. They can log in with this email and password.':'Account created. A setup link was emailed.')})}else P.showErr(f,r,st)});return}
    if(f.matches('[data-edituser]')){var d2=readForm(f,[['name','','text'],['email','','text'],['phone','','text']]);P.api('PATCH','admin/users/'+f.dataset.uid,d2).then(function(r){if(r.ok){loadLK().then(users).then(function(){toast('ok','Saved.')})}else P.showErr(f,r,st)});return}
    if(f.matches('[data-setpw]')){P.api('POST','admin/users/'+f.dataset.uid+'/password',{password:f.password.value}).then(function(r){if(r.ok){users().then(function(){toast('ok','Password set. The user must log in again.')})}else P.showErr(f,r,st)});return}
    if(f.matches('[data-login]')){var d3={kind:f.dataset.kind,name:f.name.value.trim(),email:f.email.value.trim(),password:f.password.value,send_email:f.send_email.checked};P.api('POST','admin/students/'+f.dataset.sid+'/login',d3).then(function(r){if(r.ok){loadLK().then(reload).then(function(){toast('ok','Login saved. The person can now log in with this email and password.')})}else P.showErr(f,r,st)});return}
    if(!f.matches('[data-form]')||busy)return;
    var isC=!!S.cms,fl=isC?S.fields:S.c.f,vals=readForm(f,fl),id=S.form&&S.form.id,p;
    if(isC){var slug=vals.slug,pub=vals.published,sort=vals.sort;delete vals.slug;delete vals.published;delete vals.sort;Object.keys(vals).forEach(function(k){if(vals[k]===null||vals[k]==='')delete vals[k]});
      p=P.api(id?'PUT':'POST',id?'admin/content/'+id:'admin/content',{type:S.cms,slug:slug,data:vals,published:pub,sort:sort||0})}
    else{p=P.api(id?'PUT':'POST','admin/'+S.c.api+(id?'/'+id:''),vals)}
    busy=true;p.then(function(r){busy=false;if(!r.ok){P.showErr(f,r,st);return}
      var tc=f.querySelector('[data-tc]'),tid=id||r.id,next=Promise.resolve();
      if(tc&&tid)next=P.api('PUT','admin/teachers/'+tid+'/courses',{course_ids:[].slice.call(tc.querySelectorAll('input:checked')).map(function(i){return +i.value})});
      next.then(function(){S.form=null;var lk=(S.name==='students'||S.name==='teachers'||S.name==='enrollments'||S.name==='courses')?loadLK():Promise.resolve();lk.then(function(){return reload()}).then(function(){toast('ok','Saved.')})});
    });
  });
  doc.addEventListener('qc:lang',function(){if(me){drawNav()}});
  // ---- start ----
  P.me(true).then(function(m){
    if(!m.user){location.replace('/login/');return}
    if(m.user.role!=='admin'){location.replace(P.dest(m.user.role));return}
    me=m;shell();loadLK().then(function(){go('overview')});
  });
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot);else boot();
})();
