/* Quranic Core — Student and Parent dashboards. Shows only what the server returns for the logged-in account. */
(function(){
'use strict';
var doc=document;
function boot(){
  var root=doc.getElementById('portal');if(!root||!/^(student|parent)$/.test(root.dataset.page))return;
  var P=window.QCP,h=P.h,T=P.T,role=root.dataset.page,state={tab:'overview',sid:null,data:null,me:null};
  function offsetMs(ts,tz){var f=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'}),p={};f.formatToParts(new Date(ts)).forEach(function(x){p[x.type]=x.value});return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)-Math.floor(ts/1000)*1000}
  function toUtc(d,t,tz){var a=d.split('-').map(Number),b=t.split(':').map(Number),g=Date.UTC(a[0],a[1]-1,a[2],b[0],b[1]),ts=g-offsetMs(g,tz);return g-offsetMs(ts,tz)}
  function inZone(d,t,from,to){try{var ts=toUtc(d,t,from);return new Intl.DateTimeFormat(window.QC&&QC.lang==='en'||!window.QC?'en-GB':QC.lang==='ur'?'ur-PK-u-nu-latn':'ar-u-nu-latn',{timeZone:to,weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h12'}).format(new Date(ts))}catch(e){return ''}}
  function cn(e){var l=window.QC&&QC.lang;return (l==='ur'&&e.name_ur)||(l==='ar'&&e.name_ar)||e.name_en}
  var money=function(a,c){return Number(a).toLocaleString('en-US',{maximumFractionDigits:2})+' '+h(c)};
  var tbl=function(head,rows,empty){return rows.length?'<div class="tbw"><table class="dt3"><thead><tr>'+head.map(function(x){return '<th scope="col">'+h(T(x))+'</th>'}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>':'<p class="nt">'+h(T(empty))+'</p>'};
  var TABS=[['overview','Overview'],['schedule','Class schedule'],['attendance','Class history and attendance'],['reports','Monthly progress reports'],['fees','Monthly fees'],['payments','Payment history'],['teacher','My teacher'],['messages','Messages'],['homework','Homework'],['materials','Learning materials'],['profile','Profile'],['account','Account']];
  function load(){
    return P.me(true).then(function(me){
      if(!me.user){location.replace('/login/');return}
      if(me.user.role!==role){location.replace(P.dest(me.user.role));return}
      state.me=me;
      if(me.user.must_change){mustChange();return}
      if(!me.students.length){render('<div class="msg inf">'+h(T('No student account is linked to your login yet. Please contact the academy on WhatsApp.'))+'</div>');return}
      if(!state.sid||!me.students.some(function(s){return s.id===state.sid}))state.sid=me.students[0].id;
      return P.api('GET','portal/student/'+state.sid).then(function(r){if(!r.ok){render('<div class="msg bad">'+h(T(r.error||'Could not load your dashboard.'))+'</div>');return}state.data=r;render()});
    });
  }
  function mustChange(){
    root.innerHTML='<div class="dash"><div class="card pf"><h2>'+h(T('Choose your own password'))+'</h2><p>'+h(T('For your safety, please replace the password you were given before you continue.'))+'</p><form data-pw data-first novalidate><div class="msg" hidden role="status"></div>'+P.field('Current password','current','password',{req:true,ac:'current-password'})+P.field('New password','password','password',{req:true,ac:'new-password',attrs:'minlength="10"'})+'<p class="nt">'+h(T('Use at least 10 characters with letters and numbers.'))+'</p><div class="bt"><button class="b" type="submit">'+h(T('CHANGE PASSWORD'))+'</button></div></form></div></div>';
  }
  var IC={home:'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',cal:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',check:'M5 12l5 5 9-10M3 4h18v16H3z',doc:'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6',coin:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v10M9.5 9.5C9.5 8.5 10.6 8 12 8s2.5.6 2.5 1.6S13.4 11 12 11s-2.5.6-2.5 1.7S10.6 14.5 12 14.5s2.5-.6 2.5-1.6',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3-7 8-7s8 3 8 7',mail:'M3 5h18v14H3zM3 7l9 7 9-7',pen:'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',book:'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6M20 4v14h-6',users:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-7 7-7s7 3 7 7M17 4a4 4 0 0 1 0 7M22 21c0-3-2-5-5-6',key:'M14 10a4 4 0 1 0-3.9 4H12l2 2h2v2h2v-2l2-2v-2zM8 10h.01',menu:'M4 6h16M4 12h16M4 18h16',out:'M9 4H5v16h4M16 8l4 4-4 4M20 12H9',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'};
  var ic=function(n){return '<svg class="ai" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(IC[n]||IC.doc)+'"/></svg>'};
  var NAVG=[['Dashboard',[['overview','Overview','home']]],['Learning',[['schedule','Class schedule','cal'],['attendance','Class history and attendance','check'],['reports','Monthly progress reports','doc'],['homework','Homework','pen'],['materials','Learning materials','book']]],['Teacher',[['teacher','My teacher','users'],['messages','Messages','mail']]],['Fees',[['fees','Monthly fees','coin'],['payments','Payment history','doc']]],['Account',[['profile','Profile','user'],['account','Account','key']]]];
  function shell(body){
    var m=state.me,kids=m.students.length>1?'<label class="sr" for="kid">'+h(T('Child'))+'</label><select id="kid" class="kidsel">'+m.students.map(function(s){return '<option value="'+s.id+'"'+(s.id===state.sid?' selected':'')+'>'+h(s.full_name)+'</option>'}).join('')+'</select>':'';
    var cur=null,grp=null;NAVG.forEach(function(g){g[1].forEach(function(n){if(n[0]===state.tab){cur=n;grp=g}})});
    return '<div class="adm" data-adm><aside class="adm-side" aria-label="'+h(T('Dashboard sections'))+'"><div class="adm-brand"><img src="/assets/logo.jpg" alt="" width="40" height="40"><div><b>QURANIC CORE</b><small>'+h(T(role==='parent'?'Parent Portal':'Student Portal'))+'</small></div></div><nav role="tablist" aria-orientation="vertical">'
     +NAVG.map(function(g){return '<div class="adm-grp"><div class="adm-gt">'+h(T(g[0]))+'</div>'+g[1].map(function(n){return '<button type="button" role="tab" class="adm-it" data-tab2="'+n[0]+'" aria-selected="'+(state.tab===n[0])+'">'+ic(n[2])+'<span>'+h(T(n[1]))+'</span></button>'}).join('')+'</div>'}).join('')+'</nav>'
     +'<div class="adm-foot"><a class="adm-link" href="'+h(P.mainUrl)+'" target="_blank" rel="noopener">'+ic('eye')+'<span>'+h(T('View website'))+'</span></a></div></aside><div class="adm-scrim" data-menu-close></div>'
     +'<div class="adm-main"><header class="adm-top"><button type="button" class="adm-burger" data-menu aria-label="'+h(T('Open menu'))+'">'+ic('menu')+'</button><div class="adm-crumb"><span class="adm-g">'+h(T(grp?grp[0]:''))+' / </span><b>'+h(T(cur?cur[1]:''))+'</b></div>'+kids
     +'<div class="adm-user"><span class="adm-av" aria-hidden="true">'+h((m.user.name||'U').trim().charAt(0).toUpperCase())+'</span><span class="adm-un"><b>'+h(m.user.name)+'</b><small>'+h(T(role==='parent'?'Parent':'Student'))+'</small></span><button type="button" class="mini" data-logout>'+ic('out')+' <span>'+h(T('Log out'))+'</span></button></div></header><div class="adm-body"><h1 class="sr">'+h(T(role==='parent'?'Parent dashboard':'Student dashboard'))+'</h1><div data-panel>'+body+'</div></div></div></div>';
  }
  function render(inner){
    var body=inner,lazy=null;
    if(inner===undefined){var d=state.data;if(LAZY[state.tab]){lazy=LAZY[state.tab];body='<p class="nt">'+h(T('Loading…'))+'</p>'}else body=({overview:ovw,schedule:sched,attendance:att,reports:reps,fees:fees,payments:pays,profile:prof,account:acct})[state.tab](d)}
    if(state.me&&state.data){root.innerHTML=shell(body);doc.body.classList.add('admin-app')}
    else root.innerHTML='<div class="dash"><div data-panel>'+body+'</div></div>';
    if(lazy)lazy();
  }
  function ovw(d){
    var s=d.student,att=d.attendance,due=d.fees.filter(function(f){return f.status!=='paid'});
    return '<div class="kpis"><div class="kpi"><b>'+d.enrollments.length+'</b>'+h(T('Enrolled courses'))+'</div><div class="kpi"><b>'+att.present+'</b>'+h(T('Classes attended'))+'</div><div class="kpi"><b>'+att.absent+'</b>'+h(T('Classes missed'))+'</div><div class="kpi"><b>'+due.length+'</b>'+h(T('Fees not yet paid'))+'</div></div>'
     +'<h2>'+h(s.full_name)+'</h2><div class="tg">'+d.enrollments.map(function(e){return '<article class="card"><h3>'+h(cn(e))+'</h3><p>'+P.pill(e.status)+' · <span>'+h(T(e.class_type==='group'?'Group class':'One-to-one class'))+'</span>'+'</p>'
       +(e.teacher_name?'<p><strong>'+h(T('Teacher'))+'</strong>: '+h(e.teacher_name)+(e.teacher_role?' (<span>'+h(T(e.teacher_role))+'</span>)':'')+'</p>'+(e.teacher_languages?'<p><strong>'+h(T('Teaching languages'))+'</strong>: '+h(e.teacher_languages)+'</p>':''):'<p>'+h(T('A teacher will be assigned by the academy.'))+' <button type="button" class="mini" data-tab2="teacher">'+h(T('Choose your teacher'))+'</button></p>')
       +(e.monthly_fee!=null?'<p><strong>'+h(T('Monthly fee'))+'</strong>: '+money(e.monthly_fee,e.currency)+'</p>':'')+'</article>'}).join('')+'</div>'
     +(due.length?'<div class="msg inf">'+h(T('Fees are paid by bank transfer. The academy shares bank details privately. Please contact the academy on WhatsApp if you need them.'))+'</div>':'');
  }
  function sched(d){
    var tz=d.student.timezone,today=new Date().toISOString().slice(0,10);
    var wk=d.schedules.map(function(s){var e=d.enrollments.filter(function(x){return x.id===s.enrollment_id})[0];return [h(T(P.DAYS[s.weekday])),h(s.start_time+' ('+s.timezone+')'),h(s.duration_min)+' '+h(T('min')),h(e?cn(e):'')]});
    var up=d.classes.filter(function(c){return c.status==='scheduled'&&c.class_date>=today}).reverse().map(function(c){var e=d.enrollments.filter(function(x){return x.id===c.enrollment_id})[0];return [h(P.fmtDate(c.class_date)),h(c.start_time+' ('+c.timezone+')'),tz&&tz!==c.timezone?h(inZone(c.class_date,c.start_time,c.timezone,tz)):'—',h(e?cn(e):'')]});
    return '<h2>'+h(T('Weekly schedule'))+'</h2>'+tbl(['Day','Time','Length','Course'],wk,'No weekly schedule has been set yet. The academy arranges class times with you.')+'<h2>'+h(T('Upcoming classes'))+'</h2>'+tbl(['Date','Time','In your time zone','Course'],up,'No upcoming classes are scheduled.');
  }
  function att(d){
    var a=d.attendance;
    return '<div class="kpis"><div class="kpi"><b>'+a.present+'</b>'+h(T('Present'))+'</div><div class="kpi"><b>'+a.absent+'</b>'+h(T('Absent'))+'</div><div class="kpi"><b>'+(a.total?Math.round(a.present/a.total*100)+'%':'—')+'</b>'+h(T('Attendance rate'))+'</div></div>'
     +tbl(['Date','Time','Course','Class status','Attendance'],d.classes.map(function(c){var e=d.enrollments.filter(function(x){return x.id===c.enrollment_id})[0];return [h(P.fmtDate(c.class_date)),h(c.start_time),h(e?cn(e):''),P.pill(c.status),c.attendance?P.pill(c.attendance):'—']}),'No classes have been recorded yet.');
  }
  function reps(d){
    return d.reports.length?d.reports.map(function(r){return '<article class="rep"><h4>'+h(cn(r))+' — '+h(r.month)+(r.rating?' · '+'★'.repeat(r.rating)+'☆'.repeat(5-r.rating):'')+'</h4>'
      +[['Progress','progress'],['Tajweed','tajweed'],['Strengths','strengths'],['Areas to improve','improve'],['Goals for next month','next_goals']].filter(function(x){return r[x[1]]}).map(function(x){return '<p><strong>'+h(T(x[0]))+'</strong>: '+h(r[x[1]])+'</p>'}).join('')+'</article>'}).join(''):'<p class="nt">'+h(T('No monthly progress report has been published yet.'))+'</p>';
  }
  function fees(d){return '<p class="nt">'+h(T('Fees are monthly. Payment is by bank transfer only. Bank details are shared privately by the academy after enrollment arrangements.'))+'</p>'+tbl(['Month','Amount','Due','Status','Paid on'],d.fees.map(function(f){return [h(f.month),money(f.amount,f.currency),h(P.fmtDate(f.due_on)),P.pill(f.status),h(P.fmtDate(f.paid_on))]}),'No fees have been recorded yet.')}
  function pays(d){return tbl(['Paid on','For month','Amount','Method','Reference'],d.payments.map(function(p){return [h(P.fmtDate(p.paid_on)),h(p.month),money(p.amount,p.currency),h(T(p.method)),h(p.reference||'—')]}),'No payments have been recorded yet.')}
  function prof(d){
    var s=d.student;
    return '<form class="fg2" data-prof novalidate><div class="msg full" hidden role="status"></div><div><label>'+h(T('Full name'))+'</label><input value="'+h(s.full_name)+'" disabled></div><div><label>'+h(T('Status'))+'</label><input value="'+h(T(s.status))+'" disabled></div>'
     +P.field('Phone or WhatsApp','phone','tel',{value:s.phone||'',attrs:'maxlength="30"'})+P.field('Country','country','text',{value:s.country||'',attrs:'maxlength="60"'})+P.tzSelect('timezone','Time zone',s.timezone,false)
     +'<div class="full bt"><button class="b" type="submit">'+h(T('SAVE CHANGES'))+'</button></div><p class="nt full">'+h(T('To change your name or course details, please contact the academy.'))+'</p></form>';
  }
  function acct(){
    return '<form class="fg2" data-pw novalidate><div class="msg full" hidden role="status"></div>'+P.field('Current password','current','password',{req:true,ac:'current-password'})+P.field('New password','password','password',{req:true,ac:'new-password',attrs:'minlength="10"'})+'<div class="full bt"><button class="b" type="submit">'+h(T('CHANGE PASSWORD'))+'</button></div></form>';
  }

  var LAZY={teacher:vTeacher,messages:vMessages,homework:vHomework,materials:vMaterials};
  var panel=function(){return root.querySelector('[data-panel]')};
  var tf=function(s){return s?h(String(s).slice(0,16)):''};
  function teacherCard(t){return '<article class="card"><h3 data-no-i18n>'+h(t.name)+'</h3>'+(t.role?'<p>'+h(T(t.role))+'</p>':'')+(t.languages?'<p><strong>'+h(T('Teaching languages'))+'</strong>: '+h(t.languages)+'</p>':'')+(t.experience?'<p><strong>'+h(T('Experience'))+'</strong>: '+h(t.experience)+'</p>':'')+(t.bio?'<p>'+h(t.bio)+'</p>':'')+'</article>'}
  function vTeacher(){
    P.api('GET','portal/teachers?student_id='+state.sid).then(function(r){var pn=panel();if(!pn)return;
      if(!r.ok){pn.innerHTML='<div class="msg bad">'+h(T(r.error||'Could not load.'))+'</div>';return}
      if(r.assigned){pn.innerHTML='<h2>'+h(T('Your teacher'))+'</h2>'+teacherCard(r.assigned)+'<p class="nt">'+h(T('Your teacher was assigned by the academy. You can message your teacher in the Messages section. If you would like a change, please contact the academy.'))+'</p>';return}
      var mine=r.pending?'<div class="msg inf">'+h(T('Your request is waiting for the academy:'))+' <b data-no-i18n>'+h(r.pending.teacher)+'</b>. '+h(T('You can send a different request to replace it.'))+'</div>':'';
      var dec=r.declined&&!r.pending?'<div class="msg inf">'+h(T('Your last request could not be approved.'))+(r.declined.decision_note?' '+h(r.declined.decision_note):'')+'</div>':'';
      pn.innerHTML='<h2>'+h(T('Choose your teacher'))+'</h2><p class="nt">'+h(T('You can message any teacher below to get to know them. When you have decided, send a request. The academy confirms it and assigns your teacher. After that, you will talk to your assigned teacher only.'))+'</p>'+mine+dec
       +'<div class="tg">'+(r.teachers.map(function(t){return '<article class="card">'+teacherCard(t).replace(/^<article class="card">|<\/article>$/g,'')+'<p>'+(t.courses||[]).map(function(c){return '<span class="pill active">'+h(T(c.name_en))+'</span> '}).join('')+'</p><div class="acts"><button type="button" class="mini" data-tmsg="'+t.id+'">'+h(T('Message'))+'</button><button type="button" class="mini" data-treq="'+t.id+'">'+h(T('Request this teacher'))+'</button></div></article>'}).join('')||'<p class="nt">'+h(T('No teachers are available to choose yet. The academy will assign one.'))+'</p>')+'</div><div data-slot></div>';
    });
  }
  function vMessages(tid){
    P.api('GET','portal/messages?student_id='+state.sid+(tid?'&teacher_id='+tid:'')).then(function(r){var pn=panel();if(!pn)return;
      if(!r.ok){pn.innerHTML='<div class="msg bad">'+h(T(r.error||'Could not load.'))+'</div>';return}
      var head2=r.assigned?'<p class="nt">'+h(T('You can message your assigned teacher here.'))+'</p>':'<p class="nt">'+h(T('Before a teacher is assigned you can write to any available teacher. Open the My teacher section to choose one.'))+'</p>';
      var tabsH=!r.assigned&&r.threads.length?'<div class="acts">'+r.threads.map(function(t){return '<button type="button" class="mini'+(r.teacher&&r.teacher.id===t.teacher_id?' on':'')+'" data-thr="'+t.teacher_id+'"><span data-no-i18n>'+h(t.teacher)+'</span>'+(t.unread?' ('+t.unread+')':'')+'</button>'}).join('')+'</div>':'';
      if(!r.teacher){pn.innerHTML='<h2>'+h(T('Messages'))+'</h2>'+head2+tabsH+'<p class="nt">'+h(T('No conversation selected. Open My teacher to write to a teacher.'))+'</p>';return}
      pn.innerHTML='<h2>'+h(T('Messages'))+'</h2>'+head2+tabsH+'<h3 data-no-i18n>'+h(r.teacher.name)+'</h3><div class="thread" data-msgs>'+(r.thread.map(function(m){return '<p class="mg '+(m.sender_role!=='teacher'?'me':'')+'"><b>'+h(T(P.cap(m.sender_role)))+'</b> <small data-no-i18n>'+tf(m.created_at)+'</small><br><span data-no-i18n style="white-space:pre-wrap">'+h(m.body)+'</span></p>'}).join('')||'<p class="nt">'+h(T('No messages yet. Say salam.'))+'</p>')+'</div><form class="fg2" data-send data-tid="'+r.teacher.id+'" novalidate><div class="msg full" hidden role="status"></div>'+P.field('Message','body','textarea',{req:true,cls:'full',attrs:'maxlength="2000"'})+'<div class="full bt"><button class="b" type="submit">'+h(T('SEND'))+'</button></div></form>';
      var m=pn.querySelector('[data-msgs]');m.scrollTop=m.scrollHeight;
    });
  }
  function vHomework(){
    P.api('GET','portal/homework?student_id='+state.sid).then(function(r){var pn=panel();if(!pn)return;var items=r.items||[];
      pn.innerHTML='<h2>'+h(T('Homework'))+'</h2>'+(items.map(function(x){return '<article class="rep"><h4 data-no-i18n>'+h(x.title)+'</h4><p>'+P.pill(x.status==='checked'?'active':x.status==='submitted'?'pending':'paused')+' '+h(T(P.cap(x.status)))+(x.due_on?' · '+h(T('Due'))+' <span data-no-i18n>'+h(x.due_on)+'</span>':'')+(x.teacher?' · <span data-no-i18n>'+h(x.teacher)+'</span>':'')+'</p>'+(x.details?'<p data-no-i18n style="white-space:pre-wrap">'+h(x.details)+'</p>':'')
        +(x.status==='checked'?'<p><strong>'+h(T('Feedback'))+'</strong>: <span data-no-i18n>'+h(x.feedback||'—')+'</span>'+(x.grade!=null?' · <strong>'+h(T('Grade'))+'</strong>: '+x.grade+'/100':'')+'</p>'
         :'<form class="fg2" data-hws data-id="'+x.id+'" novalidate><div class="msg full" hidden role="status"></div>'+P.field(x.status==='submitted'?'Your answer (you can update it until it is checked)':'Your answer','submission','textarea',{value:x.submission||'',req:true,cls:'full',attrs:'maxlength="3000"'})+'<div class="full bt"><button class="b" type="submit">'+h(T(x.status==='submitted'?'UPDATE ANSWER':'SUBMIT HOMEWORK'))+'</button></div></form>')+'</article>'}).join('')||'<p class="nt">'+h(T('No homework yet.'))+'</p>');
    });
  }
  function vMaterials(){
    P.api('GET','portal/materials?student_id='+state.sid).then(function(r){var pn=panel();if(!pn)return;var items=r.items||[];
      pn.innerHTML='<h2>'+h(T('Learning materials'))+'</h2>'+tbl(['Title','Course','Open'],items.map(function(m){return [h(m.title)+(m.description?'<br><small>'+h(m.description)+'</small>':''),h(m.course_slug?T(({qaida:'Qaida',nazra:'Nazra Quran',hifz:'Hifz Revision',arabic:'Basic Arabic Language'})[m.course_slug]):T('All courses')),m.has_file?'<a class="mini" href="/api/portal/materials/'+m.id+'/file">'+h(T('Download'))+'</a>':'<a class="mini" href="'+h(m.url)+'" target="_blank" rel="noopener">'+h(T('Open'))+'</a>']}),'No learning materials have been added yet.');
    });
  }
  root.addEventListener('click',function(e){
    if(e.target.closest('[data-menu]')){root.querySelector('[data-adm]').classList.add('open');return}
    if(e.target.closest('[data-menu-close]')||e.target.closest('[data-tab2]')){var ad=root.querySelector('[data-adm]');if(ad)ad.classList.remove('open')}
    var rq=e.target.closest('[data-treq]');if(rq){var note=window.prompt(T('Add a short note for the academy (optional)'),'');if(note===null)return;P.api('POST','portal/teacher-request',{student_id:state.sid,teacher_id:+rq.dataset.treq,note:note}).then(function(r){if(r.ok)vTeacher();else{var sl=panel().querySelector('[data-slot]');if(sl)sl.innerHTML='<div class="msg bad">'+h(T(r.error||'Something went wrong.'))+'</div>'}});return}
    var tm=e.target.closest('[data-tmsg]');if(tm){state.tab='messages';render('');vMessages(tm.dataset.tmsg);root.querySelectorAll('[data-tab2]').forEach(function(b){b.setAttribute('aria-selected',b.dataset.tab2==='messages')});return}
    var th=e.target.closest('[data-thr]');if(th){vMessages(th.dataset.thr);return}
    var t=e.target.closest('[data-tab2]');if(t){state.tab=t.dataset.tab2;render();return}
    if(e.target.closest('[data-logout]'))P.api('POST','auth/logout',{}).then(function(){location.replace('/login/')});
  });
  root.addEventListener('change',function(e){if(e.target.id==='kid'){state.sid=+e.target.value;load()}});
  root.addEventListener('submit',function(e){
    var f=e.target;e.preventDefault();var st=f.querySelector('.msg');st.hidden=true;
    if(f.matches('[data-prof]')){P.api('PATCH','portal/student/'+state.sid,{phone:f.phone.value,country:f.country.value,timezone:f.timezone.value||undefined}).then(function(r){if(r.ok){P.msg(st,'ok','Your changes were saved.');P.api('GET','portal/student/'+state.sid).then(function(x){if(x.ok)state.data=x})}else P.msg(st,'bad',r.error)})}
    if(f.matches('[data-pw]')){P.api('POST','auth/change-password',{current:f.current.value,password:f.password.value}).then(function(r){if(r.ok){f.reset();if(f.hasAttribute('data-first'))load();else P.msg(st,'ok','Your password was changed.')}else P.msg(st,'bad',r.error)})}
    if(f.matches('[data-send]')){P.api('POST','portal/messages',{student_id:state.sid,teacher_id:+f.dataset.tid,body:f.body.value}).then(function(r){if(r.ok)vMessages(f.dataset.tid);else P.msg(st,'bad',r.error)})}
    if(f.matches('[data-hws]')){P.api('POST','portal/homework/'+f.dataset.id+'/submit',{submission:f.submission.value}).then(function(r){if(r.ok)vHomework();else P.msg(st,'bad',r.error)})}
  });
  doc.addEventListener('qc:lang',function(){if(state.data)render()});
  load();
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot);else boot();
})();
