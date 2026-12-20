/* Quranic Core — Teacher portal. The server returns only the teacher's own assigned students; every request is authorised again there. */
(function(){
'use strict';
var doc=document;
function boot(){
  var root=doc.getElementById('portal');if(!root||root.dataset.page!=='teacher')return;
  var P=window.QCP,h=P.h,T=P.T,cur='overview',H=null,me=null,busy=false,STU=null,THREAD=null;
  var IC={home:'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',users:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-7 7-7s7 3 7 7M17 4a4 4 0 0 1 0 7M22 21c0-3-2-5-5-6',cal:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',doc:'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6',pen:'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',mail:'M3 5h18v14H3zM3 7l9 7 9-7',test:'M9 3h6v5l4 9a2 2 0 0 1-2 3H7a2 2 0 0 1-2-3l4-9zM9 3h6',book:'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6M20 4v14h-6',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3-7 8-7s8 3 8 7',menu:'M4 6h16M4 12h16M4 18h16',out:'M9 4H5v16h4M16 8l4 4-4 4M20 12H9',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'};
  var ic=function(n){return '<svg class="ai" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(IC[n]||IC.doc)+'"/></svg>'};
  var NAVG=[['Dashboard',[['overview','Overview','home']]],['Teaching',[['students','My students','users'],['schedule','Classes and attendance','cal'],['reports','Progress reports','doc'],['homework','Homework','pen']]],['Communication',[['messages','Messages','mail'],['tests','Level tests','test'],['materials','Learning materials','book']]],['Account',[['account','My account','user']]]];
  var NAV=[];NAVG.forEach(function(g){g[1].forEach(function(n){NAV.push(n)})});
  var el=function(){return root.querySelector('[data-panel]')};
  var toast=function(kind,text){var m=root.querySelector('[data-toast]');if(m){P.msg(m,kind,text);m.scrollIntoView({block:'nearest'})}};
  var errT=function(r){return r.error||'Something went wrong.'};
  var tbl=function(head,rows,empty){return rows.length?'<div class="tbw"><table class="dt3"><thead><tr>'+head.map(function(x){return '<th scope="col">'+h(T(x))+'</th>'}).join('')+'</tr></thead><tbody>'+rows.map(function(r,i){return '<tr data-i="'+i+'">'+r.map(function(c){return '<td>'+c+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>':'<p class="nt">'+h(T(empty))+'</p>'};
  var btn=function(a,label,cls,extra){return '<button type="button" class="mini '+(cls||'')+'" data-act="'+a+'"'+(extra||'')+'>'+h(T(label))+'</button>'};
  var slotEl=function(){return el().querySelector('[data-slot]')};
  var slot=function(html){var s=slotEl();if(!s)return;s.innerHTML=html;s.scrollIntoView({block:'nearest'});var i=s.querySelector('input,select,textarea');if(i)i.focus()};
  var tfmt=function(s){return s?h(String(s).slice(0,16)):''};
  function loadHome(){return P.api('GET','teacher/home').then(function(r){if(r.ok)H=r;return r})}

  function shell(){
    root.innerHTML='<div class="adm" data-adm><aside class="adm-side" aria-label="'+h(T('Teacher sections'))+'"><div class="adm-brand"><img src="/assets/logo.jpg" alt="" width="40" height="40"><div><b>QURANIC CORE</b><small>'+h(T('Teacher Portal'))+'</small></div></div><nav data-nav role="tablist" aria-orientation="vertical"></nav><div class="adm-foot"><a class="adm-link" href="https://qc.quraniccoreofficial.workers.dev/" target="_blank" rel="noopener">'+ic('eye')+'<span>'+h(T('View website'))+'</span></a></div></aside><div class="adm-scrim" data-menu-close></div><div class="adm-main"><header class="adm-top"><button type="button" class="adm-burger" data-menu aria-label="'+h(T('Open menu'))+'">'+ic('menu')+'</button><div class="adm-crumb"><span class="adm-g" data-crumb-g></span><b data-crumb></b></div><div class="adm-user"><span class="adm-av" aria-hidden="true">'+h((me.user.name||'T').trim().charAt(0).toUpperCase())+'</span><span class="adm-un"><b>'+h(me.user.name)+'</b><small>'+h(T('Teacher'))+'</small></span><button type="button" class="mini" data-logout>'+ic('out')+' <span>'+h(T('Log out'))+'</span></button></div></header><div class="adm-body"><div data-toast class="msg" hidden role="status"></div><div data-panel></div></div></div></div>';
    doc.body.classList.add('admin-app');drawNav();
  }
  function drawNav(){
    var cnt=H?H.counts:{};
    root.querySelector('[data-nav]').innerHTML=NAVG.map(function(g){return '<div class="adm-grp"><div class="adm-gt">'+h(T(g[0]))+'</div>'+g[1].map(function(n){var badge=n[0]==='messages'&&cnt.unread?' <span class="pill pending" data-no-i18n>'+cnt.unread+'</span>':n[0]==='homework'&&cnt.homework_to_check?' <span class="pill pending" data-no-i18n>'+cnt.homework_to_check+'</span>':'';return '<button type="button" role="tab" class="adm-it" data-go="'+n[0]+'" aria-selected="'+(cur===n[0])+'">'+ic(n[2])+'<span>'+h(T(n[1]))+'</span>'+badge+'</button>'}).join('')+'</div>'}).join('');
    var item=NAV.filter(function(n){return n[0]===cur})[0],grp=NAVG.filter(function(g){return g[1].some(function(n){return n[0]===cur})})[0];
    var c=root.querySelector('[data-crumb]'),cg=root.querySelector('[data-crumb-g]');if(c&&item){c.textContent=T(item[1]);cg.textContent=T(grp[0])+' / '}
  }

  // ---------- forced password change ----------
  function mustChange(){
    root.innerHTML='<div class="dash"><div class="card pf"><h2>'+h(T('Choose your own password'))+'</h2><p>'+h(T('For your safety, please replace the password you were given before you continue.'))+'</p><form data-pw novalidate><div class="msg" hidden role="status"></div>'+P.field('Current password','current','password',{req:true,ac:'current-password'})+P.field('New password','password','password',{req:true,ac:'new-password',attrs:'minlength="10"'})+'<p class="nt">'+h(T('Use at least 10 characters with letters and numbers.'))+'</p><div class="bt"><button class="b" type="submit">'+h(T('CHANGE PASSWORD'))+'</button></div></form></div></div>';
  }

  // ---------- views ----------
  function overview(){
    return loadHome().then(function(r){
      if(!r.ok){el().innerHTML='<div class="msg bad">'+h(T(errT(r)))+'</div>';return}
      var c=r.counts,today=r.today;drawNav();
      var k=[['students','My students',c.students,'students'],['calendar','Classes today',c.classes_today,'schedule'],['unread','Unread messages',c.unread,'messages',1],['hw','Homework to check',c.homework_to_check,'homework',1],['tests','Level tests waiting',c.tests,'tests',1]];
      var up=r.classes.filter(function(x){return x.class_date>=today&&x.status==='scheduled'}).slice(0,6).map(function(x){return '<li><b data-no-i18n>'+h(x.class_date+' '+x.start_time)+'</b><span>'+h(x.student)+' — '+h(T(x.course))+'</span></li>'}).join('')||'<li class="nt">'+h(T('No upcoming classes.'))+'</li>';
      el().innerHTML='<div class="adm-hello"><h2>'+h(T('Welcome'))+', <span data-no-i18n>'+h(r.teacher.name)+'</span></h2><p>'+h(T('Everything that needs your attention is highlighted. Select a card to open that section.'))+'</p></div><div class="kpis">'+k.map(function(x){return '<button type="button" class="kpi'+(x[4]&&x[2]?' hot':'')+'" data-go="'+x[3]+'"><b>'+x[2]+'</b><span>'+h(T(x[1]))+'</span></button>'}).join('')+'</div>'
       +'<div class="adm-cols"><section class="adm-card"><h3>'+h(T('Upcoming classes'))+'</h3><ul class="adm-list">'+up+'</ul></section><section class="adm-card"><h3>'+h(T('My students'))+'</h3><ul class="adm-list">'+(r.students.map(function(s){return '<li><b data-no-i18n>'+h(s.full_name)+'</b><span>'+h(T(s.courses||''))+'</span></li>'}).join('')||'<li class="nt">'+h(T('No students are assigned to you yet.'))+'</li>')+'</ul></section></div>';
    });
  }
  function students(){
    return loadHome().then(function(r){
      el().innerHTML='<h2>'+h(T('My students'))+'</h2><p class="nt">'+h(T('Students the academy has assigned to you. Open a student to see their classes, add notes, write reports and give homework.'))+'</p><div data-slot></div>'
       +tbl(['Name','Courses','Country','Time zone','Status',''],H.students.map(function(s){return [h(s.full_name),h(T(s.courses||'')),h(s.country||''),h(s.timezone||''),P.pill(s.status),btn('open','Open',null,' data-sid="'+s.id+'"')]}),'No students are assigned to you yet.');
    });
  }
  function studentView(id){
    return P.api('GET','teacher/students/'+id).then(function(r){
      if(!r.ok){toast('bad',errT(r));return}STU=r;var s=r.student;
      var sc=r.schedules.map(function(x){return h(T(P.DAYS[x.weekday])+' '+x.start_time+' ('+x.timezone+')')}).join('<br>')||h(T('No weekly schedule has been set yet. The academy arranges class times with you.'));
      slot('<div class="card"><div class="acts" style="justify-content:space-between"><h3 data-no-i18n>'+h(s.full_name)+'</h3><button type="button" class="mini" data-cancel>'+h(T('CLOSE'))+'</button></div>'
       +'<p><strong>'+h(T('Courses'))+'</strong>: '+h(r.enrollments.map(function(e){return T(e.name_en)}).join(', ')||'—')+'</p><p><strong>'+h(T('Weekly schedule'))+'</strong>:<br>'+sc+'</p><p><strong>'+h(T('Attendance'))+'</strong>: '+r.attendance.present+' '+h(T('present'))+' · '+r.attendance.absent+' '+h(T('absent'))+'</p>'
       +'<h4>'+h(T('Private notes (only you and the academy see these)'))+'</h4>'+(r.notes.map(function(n){return '<p><small data-no-i18n>'+tfmt(n.created_at)+'</small> <span data-no-i18n>'+h(n.body)+'</span> '+(n.teacher&&n.teacher===H.teacher.name?btn('delnote','Delete','danger',' data-nid="'+n.id+'"'):'')+'</p>'}).join('')||'<p class="nt">'+h(T('No notes yet.'))+'</p>')
       +'<form class="fg2" data-note data-sid="'+s.id+'" novalidate><div class="msg full" hidden role="status"></div>'+P.field('New note','body','textarea',{req:true,cls:'full',attrs:'maxlength="2000"'})+'<div class="full bt"><button class="b" type="submit">'+h(T('ADD NOTE'))+'</button></div></form>'
       +'<div class="acts"><button type="button" class="b" data-act="hw-new" data-sid="'+s.id+'">'+h(T('GIVE HOMEWORK'))+'</button><button type="button" class="b o" data-act="rep-new" data-sid="'+s.id+'">'+h(T('WRITE PROGRESS REPORT'))+'</button><button type="button" class="b o" data-act="msg-open" data-sid="'+s.id+'">'+h(T('MESSAGE'))+'</button></div></div>');
    });
  }
  function schedule(){
    return loadHome().then(function(r){
      var rows=r.classes.slice().sort(function(a,b){return b.class_date.localeCompare(a.class_date)||b.start_time.localeCompare(a.start_time)});
      el().innerHTML='<h2>'+h(T('Classes and attendance'))+'</h2><p class="nt">'+h(T('Mark attendance after each class. Students and parents see it in their portal.'))+'</p><div class="bar3"><button type="button" class="b" data-act="class-new">'+h(T('SCHEDULE A CLASS'))+'</button></div><div data-slot></div>'
       +tbl(['Date','Time','Student','Course','Class status','Attendance','Topic',''],rows.map(function(c){return [h(P.fmtDate(c.class_date)),h(c.start_time+' ('+c.timezone+')'),h(c.student),h(T(c.course)),P.pill(c.status),c.attendance?P.pill(c.attendance):'—',h(c.topic||''),
        btn('present','Present',null,' data-cid="'+c.id+'"')+btn('absent','Absent',null,' data-cid="'+c.id+'"')+btn('topic','Topic',null,' data-cid="'+c.id+'"')+(c.status!=='cancelled'?btn('cancel','Cancel class','danger',' data-cid="'+c.id+'"'):'')]}),'No classes yet. The academy creates the weekly schedule; you can also add a class.');
      S2={rows:rows};
    });
  }
  var S2={};
  function classForm(){
    var opts=H.enrollments.map(function(e){var s=H.students.filter(function(x){return x.id===e.student_id})[0];return [e.id,(s?s.full_name:'')+' — '+e.course]});
    return '<form class="fg2" data-class novalidate><div class="msg full" hidden role="status"></div>'+P.field('Student and course','enrollment_id','select',{opts:opts,req:true})+P.field('Date','class_date','date',{req:true})+P.field('Start time','start_time','time',{req:true})+P.field('Length (minutes)','duration_min','number',{value:'30',attrs:'min="10" max="180"'})+P.field('Topic','topic','text')+'<div class="full bt"><button class="b" type="submit">'+h(T('SAVE'))+'</button><button class="b o" type="button" data-cancel>'+h(T('CANCEL'))+'</button></div></form>';
  }
  var MON=function(){return new Date().toISOString().slice(0,7)};
  function reports(){
    return loadHome().then(function(){return Promise.all(H.students.map(function(s){return P.api('GET','teacher/students/'+s.id)}))}).then(function(all){
      var rows=[];all.forEach(function(r){if(r.ok)r.reports.forEach(function(x){x.student=r.student.full_name;rows.push(x)})});rows.sort(function(a,b){return b.month.localeCompare(a.month)});S2={rows:rows};
      el().innerHTML='<h2>'+h(T('Monthly progress reports'))+'</h2><p class="nt">'+h(T('Write a report for each student every month. It appears in the student and parent portal only after you publish it.'))+'</p><div class="bar3"><button type="button" class="b" data-act="rep-new">'+h(T('WRITE A REPORT'))+'</button></div><div data-slot></div>'
       +tbl(['Student','Course','Month','Rating','Status',''],rows.map(function(x){return [h(x.student),h(T(x.course)),h(x.month),x.rating?'★'.repeat(x.rating):'—',x.published?P.pill('active'):P.pill('pending'),btn('rep-edit','Edit')+btn(x.published?'rep-unpub':'rep-pub',x.published?'Unpublish':'Publish')]}),'No reports yet.');
    });
  }
  function repForm(r,sid){
    r=r||{};var enr=H.enrollments;if(sid)enr=enr.filter(function(e){return e.student_id===+sid});
    var sopts=H.students.map(function(s){return [s.id,s.full_name]});
    return '<form class="fg2" data-rep data-id="'+(r.id||'')+'" novalidate><div class="msg full" hidden role="status"></div>'
     +(r.id?'<div class="full"><h3 data-no-i18n>'+h(r.student)+' — '+h(r.month)+'</h3></div>':P.field('Student','student_id','select',{opts:sopts,value:sid||'',req:true})+P.field('Course','enrollment_id','select',{opts:H.enrollments.map(function(e){var s=H.students.filter(function(x){return x.id===e.student_id})[0];return [e.id,(s?s.full_name:'')+' — '+e.course]}),value:enr[0]?enr[0].id:'',req:true})+P.field('Month','month','month',{value:MON(),req:true}))
     +P.field('Lesson progress','progress','textarea',{value:r.progress||'',cls:'full'})+P.field('Tajweed','tajweed','textarea',{value:r.tajweed||'',cls:'full'})+P.field('Strengths','strengths','textarea',{value:r.strengths||'',cls:'full'})+P.field('Areas to improve','improve','textarea',{value:r.improve||'',cls:'full'})+P.field('Goals for next month','next_goals','textarea',{value:r.next_goals||'',cls:'full'})
     +P.field('Rating (1-5)','rating','select',{opts:[['','—'],[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5']],value:r.rating||''})
     +'<div class="full bt"><button class="b" type="submit">'+h(T('SAVE'))+'</button><button class="b o" type="button" data-cancel>'+h(T('CANCEL'))+'</button></div></form>';
  }
  function homework(){
    return P.api('GET','teacher/homework').then(function(r){S2={rows:r.items||[]};
      el().innerHTML='<h2>'+h(T('Homework'))+'</h2><div class="bar3"><button type="button" class="b" data-act="hw-new">'+h(T('GIVE HOMEWORK'))+'</button></div><div data-slot></div>'
       +tbl(['Student','Title','Due','Status','Grade',''],S2.rows.map(function(x){return [h(x.student),h(x.title),h(x.due_on||''),P.pill(x.status==='checked'?'active':x.status==='submitted'?'pending':'paused')+' '+h(T(P.cap(x.status))),x.grade==null?'—':h(x.grade),(x.status!=='assigned'?btn('hw-check',x.status==='checked'?'View':'Check'):'')+btn('hw-del','Delete','danger')]}),'No homework yet.');
    });
  }
  function hwForm(sid){return '<form class="fg2" data-hw novalidate><div class="msg full" hidden role="status"></div>'+P.field('Student','student_id','select',{opts:H.students.map(function(s){return [s.id,s.full_name]}),value:sid||'',req:true})+P.field('Due date','due_on','date')+P.field('Title','title','text',{req:true,cls:'full',attrs:'maxlength="150"'})+P.field('Details','details','textarea',{cls:'full',attrs:'maxlength="2000"'})+'<div class="full bt"><button class="b" type="submit">'+h(T('SAVE'))+'</button><button class="b o" type="button" data-cancel>'+h(T('CANCEL'))+'</button></div></form>'}
  function hwCheck(x){return '<form class="fg2" data-hwc data-id="'+x.id+'" novalidate><div class="msg full" hidden role="status"></div><div class="full"><h3 data-no-i18n>'+h(x.student+' — '+x.title)+'</h3><p><strong>'+h(T('Student answer'))+'</strong>:</p><p data-no-i18n style="white-space:pre-wrap">'+h(x.submission||'')+'</p></div>'+P.field('Feedback','feedback','textarea',{value:x.feedback||'',cls:'full'})+P.field('Grade (0-100)','grade','number',{value:x.grade==null?'':x.grade,attrs:'min="0" max="100"'})+'<div class="full bt"><button class="b" type="submit">'+h(T('SAVE'))+'</button><button class="b o" type="button" data-cancel>'+h(T('CANCEL'))+'</button></div></form>'}
  function messages(open){
    return P.api('GET','teacher/messages').then(function(r){S2={rows:r.items||[]};loadHome().then(drawNav);
      el().innerHTML='<h2>'+h(T('Messages'))+'</h2><p class="nt">'+h(T('Talk with your students inside the portal. Before a student is assigned to a teacher, you can reply to students who wrote to you. After the academy assigns a student to another teacher, that conversation closes for you.'))+'</p><div class="adm-cols"><section class="adm-card" data-threads></section><section class="adm-card" data-thread><p class="nt">'+h(T('Select a conversation.'))+'</p></section></div>';
      el().querySelector('[data-threads]').innerHTML=S2.rows.map(function(x){return '<button type="button" class="adm-it" data-act="thread" data-sid="'+x.student_id+'"><span data-no-i18n>'+h(x.student)+'</span>'+(x.unread?' <span class="pill pending" data-no-i18n>'+x.unread+'</span>':'')+'</button>'}).join('')||'<p class="nt">'+h(T('No conversations yet.'))+'</p>';
      if(open)openThread(open);
    });
  }
  function openThread(sid){
    return P.api('GET','teacher/messages/'+sid).then(function(r){var box=el().querySelector('[data-thread]');if(!box)return;
      if(!r.ok){box.innerHTML='<div class="msg bad">'+h(T(errT(r)))+'</div>';return}
      box.innerHTML='<h3 data-no-i18n>'+h(r.student.name)+'</h3><div class="thread" data-msgs>'+(r.thread.map(function(m){return '<p class="mg '+(m.sender_role==='teacher'?'me':'')+'"><b>'+h(T(P.cap(m.sender_role)))+'</b> <small data-no-i18n>'+tfmt(m.created_at)+'</small><br><span data-no-i18n style="white-space:pre-wrap">'+h(m.body)+'</span></p>'}).join('')||'<p class="nt">'+h(T('No messages yet. Say salam.'))+'</p>')+'</div><form class="fg2" data-send data-sid="'+sid+'" novalidate><div class="msg full" hidden role="status"></div>'+P.field('Message','body','textarea',{req:true,cls:'full',attrs:'maxlength="2000"'})+'<div class="full bt"><button class="b" type="submit">'+h(T('SEND'))+'</button></div></form>';
      var m=box.querySelector('[data-msgs]');m.scrollTop=m.scrollHeight;
    });
  }
  function tests(){
    return P.api('GET','teacher/tests').then(function(r){S2={rows:r.items||[]};
      el().innerHTML='<h2>'+h(T('Level tests'))+'</h2><p class="nt">'+h(T('Review each free level test and confirm the learning level. The person is emailed your confirmed level.'))+'</p><div data-slot></div>'
       +tbl(['Received','Name','Email','Score','Suggested level','Status',''],S2.rows.map(function(x){return [tfmt(x.created_at),h(x.name||''),h(x.email||''),h(x.total+'/'+x.out_of),h(x.level),P.pill(x.status==='reviewed'?'active':'pending'),btn('test-review','Review')]}),'No level tests yet.');
    });
  }
  function materials(){
    return P.api('GET','teacher/materials').then(function(r){var items=r.items||[];
      el().innerHTML='<h2>'+h(T('Learning materials'))+'</h2>'+tbl(['Title','Course','Open'],items.map(function(m){return [h(m.title)+(m.description?'<br><small>'+h(m.description)+'</small>':''),h(m.course_slug?T(({qaida:'Qaida',nazra:'Nazra Quran',hifz:'Hifz Revision',arabic:'Basic Arabic Language'})[m.course_slug]):T('All courses')),m.has_file?'<a class="mini" href="/api/portal/materials/'+m.id+'/file">'+h(T('Download'))+'</a>':'<a class="mini" href="'+h(m.url)+'" target="_blank" rel="noopener">'+h(T('Open'))+'</a>']}),'No materials yet.');
    });
  }
  function account(){
    el().innerHTML='<h2>'+h(T('My account'))+'</h2><form class="fg2" data-pw novalidate><div class="msg full" hidden role="status"></div>'+P.field('Current password','current','password',{req:true,ac:'current-password'})+P.field('New password','password','password',{req:true,ac:'new-password',attrs:'minlength="10"'})+'<div class="full bt"><button class="b" type="submit">'+h(T('CHANGE PASSWORD'))+'</button></div></form>';
    return Promise.resolve();
  }
  function go(k,arg){
    cur=k;drawNav();root.querySelector('[data-adm]').classList.remove('open');el().innerHTML='<p class="nt">'+h(T('Loading…'))+'</p>';window.scrollTo(0,0);
    return ({overview:overview,students:students,schedule:schedule,reports:reports,homework:homework,messages:function(){return messages(arg)},tests:tests,materials:materials,account:account})[k]();
  }
  var done=function(p,okText){busy=true;return p.then(function(r){busy=false;if(r.ok)toast('ok',okText||'Saved.');else toast('bad',errT(r));return r},function(){busy=false;toast('bad','Network error.')})};

  root.addEventListener('click',function(e){
    var g=e.target.closest('[data-go]');if(g){go(g.dataset.go);return}
    if(e.target.closest('[data-menu]')){root.querySelector('[data-adm]').classList.add('open');return}
    if(e.target.closest('[data-menu-close]')){root.querySelector('[data-adm]').classList.remove('open');return}
    if(e.target.closest('[data-logout]')){P.api('POST','auth/logout',{}).then(function(){location.replace('/login/')});return}
    if(e.target.closest('[data-cancel]')){var s=slotEl();if(s)s.innerHTML='';return}
    var a=e.target.closest('[data-act]');if(!a||busy)return;var x=a.dataset.act,tr=a.closest('tr'),r=tr&&S2.rows?S2.rows[+tr.dataset.i]:null;
    if(x==='open'){studentView(+a.dataset.sid);return}
    if(x==='delnote'){P.confirmBox('Delete this note?','Delete').then(function(y){if(y)done(P.api('DELETE','teacher/notes/'+a.dataset.nid),'Deleted.').then(function(){studentView(STU.student.id)})});return}
    if(x==='class-new'){slot(classForm());return}
    if(x==='present'||x==='absent'){done(P.api('PUT','teacher/attendance/'+a.dataset.cid,{status:x}),'Attendance saved.').then(function(){schedule()});return}
    if(x==='topic'){var t=window.prompt(T('Topic of this class'),'');if(t===null)return;done(P.api('PUT','teacher/classes/'+a.dataset.cid,{topic:t}),'Saved.').then(function(){schedule()});return}
    if(x==='cancel'){P.confirmBox('Cancel this class? The student is told by email.','Cancel class').then(function(y){if(y)done(P.api('PUT','teacher/classes/'+a.dataset.cid,{status:'cancelled'}),'Class cancelled.').then(function(){schedule()})});return}
    if(x==='rep-new'){var go2=function(){slot(repForm(null,a.dataset.sid))};if(cur==='students'||!el().querySelector('[data-slot]')){go('reports').then(function(){slot(repForm(null,a.dataset.sid))})}else go2();return}
    if(x==='rep-edit'){slot(repForm(r));return}
    if(x==='rep-pub'||x==='rep-unpub'){done(P.api('POST','teacher/reports/'+r.id+'/publish',{published:x==='rep-pub'}),x==='rep-pub'?'Published. The family was emailed.':'Unpublished.').then(reports);return}
    if(x==='hw-new'){if(!el().querySelector('[data-slot]')||cur==='students'){go('homework').then(function(){slot(hwForm(a.dataset.sid))})}else slot(hwForm(a.dataset.sid));return}
    if(x==='hw-check'){slot(hwCheck(r));return}
    if(x==='hw-del'){P.confirmBox('Delete this homework?','Delete').then(function(y){if(y)done(P.api('DELETE','teacher/homework/'+r.id),'Deleted.').then(homework)});return}
    if(x==='msg-open'){go('messages',a.dataset.sid);return}
    if(x==='thread'){openThread(a.dataset.sid);return}
    if(x==='test-review'){slot('<div class="fg2" data-tid="'+r.id+'"><div class="full"><p><strong>'+h(T('Subject-wise marks'))+'</strong>: <span data-no-i18n>'+h(Object.keys(r.areas).map(function(k){return k+': '+r.areas[k].ok+'/'+r.areas[k].n}).join(' · '))+'</span></p></div>'+P.field('Confirmed level','confirmed_level','text',{value:r.confirmed_level||r.level})+P.field('Note for the student','teacher_note','text',{value:r.teacher_note||''})+'<div class="full bt"><button type="button" class="b" data-act="test-save">'+h(T('CONFIRM LEVEL'))+'</button><button type="button" class="b o" data-cancel>'+h(T('CANCEL'))+'</button></div></div>');return}
    if(x==='test-save'){var b=a.closest('[data-tid]');done(P.api('PUT','teacher/tests/'+b.dataset.tid,{confirmed_level:b.querySelector('[name=confirmed_level]').value,teacher_note:b.querySelector('[name=teacher_note]').value}),'Level confirmed. The person was emailed.').then(tests);return}
  });
  root.addEventListener('submit',function(e){
    e.preventDefault();var f=e.target,st=f.querySelector('.msg');if(st)st.hidden=true;
    if(f.matches('[data-pw]')){P.api('POST','auth/change-password',{current:f.current.value,password:f.password.value}).then(function(r){if(r.ok){f.reset();if(me.user.must_change){me.user.must_change=false;start()}else P.msg(st,'ok','Your password was changed.')}else P.msg(st,'bad',errT(r))});return}
    if(f.matches('[data-note]')){P.api('POST','teacher/notes',{student_id:+f.dataset.sid,body:f.body.value}).then(function(r){if(r.ok)studentView(+f.dataset.sid);else P.showErr(f,r,st)});return}
    if(f.matches('[data-class]')){P.api('POST','teacher/classes',{enrollment_id:+f.enrollment_id.value,class_date:f.class_date.value,start_time:f.start_time.value,duration_min:+f.duration_min.value||30,topic:f.topic.value||null}).then(function(r){if(r.ok)schedule().then(function(){toast('ok','Class added. The student was emailed.')});else P.showErr(f,r,st)});return}
    if(f.matches('[data-rep]')){var id=f.dataset.id,o={progress:f.progress.value,tajweed:f.tajweed.value,strengths:f.strengths.value,improve:f.improve.value,next_goals:f.next_goals.value,rating:f.rating.value?+f.rating.value:null};
      if(!id){o.student_id=+f.student_id.value;o.enrollment_id=+f.enrollment_id.value;o.month=f.month.value}
      P.api(id?'PUT':'POST','teacher/reports'+(id?'/'+id:''),o).then(function(r){if(r.ok)reports().then(function(){toast('ok','Saved. Press Publish when the report is ready for the family.')});else P.showErr(f,r,st)});return}
    if(f.matches('[data-hw]')){P.api('POST','teacher/homework',{student_id:+f.student_id.value,title:f.title.value,details:f.details.value,due_on:f.due_on.value||null}).then(function(r){if(r.ok)homework().then(function(){toast('ok','Homework given. The family was emailed.')});else P.showErr(f,r,st)});return}
    if(f.matches('[data-hwc]')){P.api('PUT','teacher/homework/'+f.dataset.id+'/check',{feedback:f.feedback.value,grade:f.grade.value===''?null:+f.grade.value}).then(function(r){if(r.ok)homework().then(function(){toast('ok','Saved. The family was emailed.')});else P.showErr(f,r,st)});return}
    if(f.matches('[data-send]')){P.api('POST','teacher/messages',{student_id:+f.dataset.sid,body:f.body.value}).then(function(r){if(r.ok)openThread(f.dataset.sid);else P.msg(st,'bad',errT(r))});return}
  });
  doc.addEventListener('qc:lang',function(){if(me&&H)drawNav()});
  function start(){
    if(me.user.must_change){mustChange();return}
    shell();go('overview');
  }
  P.me(true).then(function(m){
    if(!m.user){location.replace('/login/');return}
    if(m.user.role!=='teacher'){location.replace(P.dest(m.user.role));return}
    me=m;start();
  });
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot);else boot();
})();
