/* Quranic Core — portal core: API client, form helpers, login / password / admission / free-trial forms. */
(function(){
'use strict';
var doc=document,QC=window.QC||{t:function(s){return s}};
/* Text is written in English; the global language runtime translates anything added to the page, and restores English when switched back. */
function T(s,v){if(v)for(var k in v)s=s.split('{'+k+'}').join(v[k]);return s}
function h(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function api(method,path,body){
  var o={method:method,credentials:'same-origin',headers:{'x-requested-with':'qc'}};
  if(body!==undefined){o.headers['content-type']='application/json';o.body=JSON.stringify(body)}
  return fetch('/api/'+path,o).then(function(r){return r.json().catch(function(){return {}}).then(function(j){j.status=r.status;j.ok=r.ok&&j.ok!==false;return j})},function(){return {ok:false,status:0,error:'Network error. Please check your connection and try again.'}});
}
function field(label,name,type,o){
  o=o||{};var id='f-'+name,a=(o.req?' required':'')+(o.attrs?' '+o.attrs:'')+(o.ac?' autocomplete="'+o.ac+'"':'');
  var ctl=type==='textarea'?'<textarea id="'+id+'" name="'+name+'"'+a+'>'+h(o.value||'')+'</textarea>'
   :type==='select'?'<select id="'+id+'" name="'+name+'"'+a+'>'+(o.opts||[]).map(function(x){var v=Array.isArray(x)?x[0]:x,l=Array.isArray(x)?x[1]:x;return '<option value="'+h(v)+'"'+(String(v)===String(o.value)?' selected':'')+'>'+h(T(l))+'</option>'}).join('')+'</select>'
   :'<input id="'+id+'" name="'+name+'" type="'+type+'" value="'+h(o.value||'')+'"'+a+(o.list?' list="'+o.list+'"':'')+'>';
  return '<div class="'+(o.cls||'')+'"><label for="'+id+'">'+h(T(label))+(o.req?'<span aria-hidden="true"> *</span>':'')+'</label>'+ctl+'<span class="fe2" id="e-'+name+'" role="alert"></span></div>';
}
function check(label,name,req){return '<div class="full"><label class="ck2"><input type="checkbox" name="'+name+'"'+(req?' required':'')+'><span>'+label+'</span></label><span class="fe2" id="e-'+name+'" role="alert"></span></div>'}
function msg(el,kind,text){el.className='msg '+kind;el.textContent=T(text);el.hidden=false}
function clearErr(f){f.querySelectorAll('.fe2').forEach(function(e){e.textContent=''});f.querySelectorAll('[aria-invalid]').forEach(function(e){e.removeAttribute('aria-invalid')})}
function showErr(f,r,st){
  if(r.field){var n=String(r.field).toLowerCase().replace(/ /g,'_');var e=f.querySelector('#e-'+n);if(e){e.textContent=T(r.error);var i=f.elements[n];if(i){i.setAttribute('aria-invalid','true');i.focus()}return}}
  msg(st,'bad',r.error||'Something went wrong. Please try again.');
}
function tzList(){
  var l=[];try{l=Intl.supportedValuesOf('timeZone')}catch(e){}
  if(!l.length)l=['Asia/Karachi','Europe/London','America/New_York','America/Chicago','America/Los_Angeles','America/Toronto','Australia/Sydney','Asia/Riyadh','Asia/Dubai','Asia/Kolkata','Asia/Dhaka','Europe/Paris','Europe/Berlin','Africa/Cairo','Asia/Kuala_Lumpur','Asia/Singapore','Pacific/Auckland'];
  return l;
}
function myTz(){try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Karachi'}catch(e){return 'Asia/Karachi'}}
function tzSelect(name,label,value,req){return field(label,name,'select',{opts:[['','— Select —']].concat(tzList().map(function(z){return [z,z]})),value:value||myTz(),req:req})}
function confirmBox(text,okLabel){
  return new Promise(function(res){
    var d=doc.createElement('dialog');d.className='cf';d.setAttribute('aria-label',T('Please confirm'));
    d.innerHTML='<p>'+h(T(text))+'</p><div class="acts" style="justify-content:flex-end"><button type="button" class="mini" data-no>'+h(T('Cancel'))+'</button><button type="button" class="mini danger" data-yes>'+h(T(okLabel||'Delete'))+'</button></div>';
    doc.body.appendChild(d);var done=function(v){try{d.close()}catch(e){}d.remove();res(v)};
    d.addEventListener('click',function(e){if(e.target.closest('[data-yes]'))done(true);else if(e.target.closest('[data-no]'))done(false)});d.addEventListener('cancel',function(){done(false)});
    if(d.showModal)d.showModal();else d.setAttribute('open','');d.querySelector('[data-no]').focus();
  });
}
function dest(role){return role==='admin'?'/admin/':role==='parent'?'/parent/':role==='teacher'?'/teacher/':'/student/'}
/* The five sites share this code. On a portal site (admin / students / parents / teachers) the public menu is hidden. */
var HOSTKEY=(function(){var k=location.hostname.split('.')[0];return /^(admin|students|parents|teachers)$/.test(k)?k:''})();
var MAINURL=HOSTKEY?location.protocol+'//'+location.hostname.replace(/^[^.]+/,'qc')+'/':'/';
var PORTALNAME={admin:'Admin Portal',students:'Student Portal',parents:'Parent Portal',teachers:'Teacher Portal'};
if(HOSTKEY){doc.documentElement.classList.add('qc-portal-host');doc.addEventListener('DOMContentLoaded',function(){var b=doc.querySelector('#nv .br');if(b)b.setAttribute('href',MAINURL)})}
function fmtDate(s){if(!s)return '';try{var d=new Date(String(s).slice(0,10)+'T00:00:00Z');return d.toLocaleDateString((window.QC||{}).lang==='ur'?'ur-PK-u-nu-latn':(window.QC||{}).lang==='ar'?'ar-u-nu-latn':'en-GB',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short',year:'numeric'})}catch(e){return s}}
var DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function cap(v){v=String(v==null?'':v);return v.charAt(0).toUpperCase()+v.slice(1)}
window.QCP={hostKey:HOSTKEY,mainUrl:MAINURL,cap:cap,api:api,h:h,T:T,field:field,check:check,msg:msg,clearErr:clearErr,showErr:showErr,tzSelect:tzSelect,tzList:tzList,myTz:myTz,confirmBox:confirmBox,dest:dest,fmtDate:fmtDate,DAYS:DAYS,pill:function(s){return '<span class="pill '+h(s)+'">'+h(T(cap(s)))+'</span>'}};

var COURSES=[['qaida','Qaida'],['nazra','Nazra Quran'],['hifz','Hifz Revision (for students who have already memorized the Quran)'],['arabic','Basic Arabic Language']];
var root,page;
function busy(btn,on,label){btn.disabled=on;if(on){btn.dataset.l=btn.textContent;btn.textContent=T('Please wait…')}else btn.textContent=btn.dataset.l||label}
function formShell(inner,cls){return '<form class="card pf '+(cls||'')+'" novalidate><div class="msg" hidden role="status" aria-live="polite"></div>'+inner+'</form>'}
function submitter(f,fn){
  var st=f.querySelector('.msg'),btn=f.querySelector('button[type=submit]'),t0=Date.now();
  f.addEventListener('submit',function(e){e.preventDefault();clearErr(f);st.hidden=true;
    if(!f.checkValidity()){f.reportValidity();return}
    busy(btn,true);fn(f,st,t0).then(function(){busy(btn,false)},function(){busy(btn,false);msg(st,'bad','Something went wrong. Please try again.')});
  });
}
var fd=function(f){var o={};new FormData(f).forEach(function(v,k){o[k]=typeof v==='string'?v.trim():v});f.querySelectorAll('input[type=checkbox]').forEach(function(c){o[c.name]=c.checked});return o};

function loginPage(){
  QCPme().then(function(me){if(me&&me.user){location.replace(dest(me.user.role));return}});
  root.innerHTML=formShell('<h2>'+h(T(HOSTKEY?'Log in to the '+PORTALNAME[HOSTKEY]:'Log in'))+'</h2>'+field('Email','email','email',{req:true,ac:'username'})+field('Password','password','password',{req:true,ac:'current-password'})+'<div class="bt"><button class="b" type="submit">'+h(T('LOG IN'))+'</button></div><p><a href="/forgot-password/">'+h(T('Forgot your password?'))+'</a></p><p class="nt">'+h(T('Accounts are created by the academy after an admission request is approved.'))+' <a href="/admission/">'+h(T('Apply for admission'))+'</a></p>');
  if(!HOSTKEY||HOSTKEY==='admin')firstRun();
  submitter(root.querySelector('form'),function(f,st){var d=fd(f);return api('POST','auth/login',{email:d.email,password:d.password}).then(function(r){if(r.ok)location.replace(dest(r.user.role));else{msg(st,'bad',r.error);f.password.value='';f.password.focus()}})});
}
function firstRun(){
  api('GET','setup/status').then(function(r){
    if(!r.ok||!r.needed||!r.enabled)return;
    var box=doc.createElement('div');box.innerHTML=formShell('<h2>'+h(T('First-time setup: create the administrator'))+'</h2><p>'+h(T('No administrator exists yet. Enter the setup token that you saved as SETUP_TOKEN in Cloudflare, then choose the administrator email and password. This form disappears once an administrator exists.'))+'</p>'+field('Setup token','token','password',{req:true,ac:'off'})+field('Your name','name','text',{req:true,ac:'name'})+field('Administrator email','email','email',{req:true,ac:'username'})+field('Password','password','password',{req:true,ac:'new-password',attrs:'minlength="10"'})+'<div class="bt"><button class="b" type="submit">'+h(T('CREATE ADMINISTRATOR'))+'</button></div>');
    root.appendChild(box);
    submitter(box.querySelector('form'),function(f,st){var d=fd(f);
      return fetch('/api/setup',{method:'POST',credentials:'same-origin',headers:{'x-requested-with':'qc','content-type':'application/json','x-setup-token':d.token},body:JSON.stringify({name:d.name,email:d.email,password:d.password})}).then(function(x){return x.json().catch(function(){return {}}).then(function(j){if(x.ok){msg(st,'ok','The administrator was created. You can now log in above.');f.reset();setTimeout(function(){location.reload()},1500)}else msg(st,'bad',j.error||'Setup failed.')})});
    });
  });
}
function forgotPage(){
  root.innerHTML=formShell('<h2>'+h(T('Forgot your password?'))+'</h2><p>'+h(T('Enter your account email. If an account exists, we will email you a link to choose a new password.'))+'</p>'+field('Email','email','email',{req:true,ac:'username'})+'<div class="bt"><button class="b" type="submit">'+h(T('SEND RESET LINK'))+'</button></div><p><a href="/login/">'+h(T('Back to login'))+'</a></p>');
  submitter(root.querySelector('form'),function(f,st){return api('POST','auth/forgot',{email:fd(f).email}).then(function(r){msg(st,r.ok?'ok':'bad',r.ok?'If an account exists for this email, a password reset link has been sent.':r.error)})});
}
function resetPage(){
  var token=new URLSearchParams(location.search).get('token')||'',setup=new URLSearchParams(location.search).has('setup');
  if(!token){root.innerHTML='<div class="card pf"><div class="msg bad">'+h(T('This link is invalid or has expired.'))+'</div><p><a href="/forgot-password/">'+h(T('Request a new link'))+'</a></p></div>';return}
  root.innerHTML=formShell('<h2>'+h(T(setup?'Choose your password':'Choose a new password'))+'</h2>'+field('New password','password','password',{req:true,ac:'new-password',attrs:'minlength="10"'})+field('Confirm password','password2','password',{req:true,ac:'new-password'})+'<p class="nt">'+h(T('Use at least 10 characters with letters and numbers.'))+'</p><div class="bt"><button class="b" type="submit">'+h(T('SAVE PASSWORD'))+'</button></div>');
  submitter(root.querySelector('form'),function(f,st){var d=fd(f);if(d.password!==d.password2){msg(st,'bad','The two passwords do not match.');return Promise.resolve()}
    return api('POST','auth/reset',{token:token,password:d.password}).then(function(r){if(r.ok){root.innerHTML='<div class="card pf"><div class="msg ok">'+h(T('Your password has been set. You can now log in.'))+'</div><div class="bt"><a class="b" href="/login/">'+h(T('LOG IN'))+'</a></div></div>'}else msg(st,'bad',r.error)})});
}
var meP;function QCPme(){return meP||(meP=api('GET','auth/me'))}
window.QCP.me=function(fresh){if(fresh)meP=null;return QCPme()};

function admissionPage(){
  var tzs=tzList(),qs=new URLSearchParams(location.search);
  root.innerHTML=formShell('<h2>'+h(T('Apply for admission'))+'</h2><p>'+h(T('Submit your details. Our team reviews every request. Admission is not automatic. If it is approved, your account is created and instructions are emailed to you.'))+'</p>'
   +'<div class="row2">'+field('Who is applying?','applicant_type','select',{opts:[['adult','An adult student (18 or older)'],['child','A child (a parent or guardian applies)']],req:true})+field('Course','course_slug','select',{opts:COURSES,value:qs.get('course')||'qaida',req:true})+'</div>'
   +'<div class="row2">'+field('Student full name','student_name','text',{req:true,ac:'name',attrs:'maxlength="120"'})+field('Student email','student_email','email',{ac:'email'})+'</div>'
   +'<div class="row2">'+field('Student phone or WhatsApp','student_phone','tel',{ac:'tel'})+field('Country','country','text',{req:true,ac:'country-name'})+'</div>'
   +'<div class="row2">'+field('Gender','gender','select',{opts:[['','— Select —'],['male','Male'],['female','Female']]})+field('Birth year','birth_year','number',{attrs:'min="1900" max="'+new Date().getFullYear()+'"'})+'</div>'
   +'<div class="row2">'+tzSelect('timezone','Time zone')+field('Class type','class_type','select',{opts:[['either','No preference'],['one-to-one','One-to-one'],['group','Group']]})+'</div>'
   +field('Current level (optional)','level','text',{attrs:'maxlength="200"'})
   +'<div data-hifz hidden><label class="ck2"><input type="checkbox" name="hifz_confirmed"><span>'+h(T('I confirm that the student has already memorized the complete Holy Quran. Hifz Revision does not teach new memorization.'))+'</span></label><span class="fe2" id="e-hifz_confirmed" role="alert"></span></div>'
   +field('Preferred class times (optional)','preferred_times','text',{attrs:'maxlength="300"'})+field('Message (optional)','message','textarea',{attrs:'maxlength="1500"'})
   +'<fieldset data-child hidden style="border:1px solid var(--bd,#cfd8e6);border-radius:14px;margin:14px 0;padding:6px 14px"><legend>'+h(T('Parent or guardian'))+'</legend><div class="row2">'+field('Parent or guardian name','guardian_name','text',{attrs:'maxlength="120"'})+field('Relationship','guardian_relation','select',{opts:[['mother','Mother'],['father','Father'],['guardian','Legal guardian']]})+'</div><div class="row2">'+field('Parent or guardian email','guardian_email','email')+field('Parent or guardian phone or WhatsApp','guardian_phone','tel')+'</div></fieldset>'
   +'<div class="full"><label class="ck2"><input type="checkbox" name="consent" required><span data-consent></span></label><span class="fe2" id="e-consent" role="alert"></span></div>'
   +'<div style="position:absolute;left:-9999px" aria-hidden="true"><label>Leave empty<input name="website" tabindex="-1" autocomplete="off"></label></div>'
   +'<div class="bt"><button class="b" type="submit">'+h(T('SUBMIT ADMISSION REQUEST'))+'</button></div><p class="nt">'+h(T('Fees are monthly and paid by bank transfer. Bank details are shared privately by the academy after enrollment arrangements. Please do not send payments before then.'))+'</p>','wide');
  var f=root.querySelector('form');
  function sync(){var ch=f.applicant_type.value==='child';f.querySelector('[data-child]').hidden=!ch;f.querySelector('[data-hifz]').hidden=f.course_slug.value!=='hifz';
    f.guardian_name.required=f.guardian_email.required=f.guardian_phone.required=ch;f.student_email.required=!ch;
    f.querySelector('[data-consent]').innerHTML=ch?h(T('I am the parent or legal guardian and I consent to this application and to my child learning online with Quranic Core.'))+' <a href="/privacy-policy/" target="_blank" rel="noopener">'+h(T('Privacy Policy'))+'</a>':h(T('I have read and accept the'))+' <a href="/policies/terms-and-conditions/" target="_blank" rel="noopener">'+h(T('Terms and Conditions'))+'</a> '+h(T('and'))+' <a href="/privacy-policy/" target="_blank" rel="noopener">'+h(T('Privacy Policy'))+'</a>.'}
  f.addEventListener('change',sync);sync();doc.addEventListener('qc:lang',sync);
  submitter(f,function(f,st,t0){var d=fd(f);d.t=Date.now()-t0;
    return api('POST','admissions',d).then(function(r){if(r.ok){root.innerHTML='<div class="card pf"><div class="msg ok">'+h(T('Thank you. Your admission request has been received. Our team will review it and email you the decision.'))+'</div><div class="bt"><a class="b" href="/">'+h(T('BACK TO HOME'))+'</a></div></div>';scrollTo(0,0)}else showErr(f,r,st)})});
}
function trialForm(el){
  var today=new Date().toISOString().slice(0,10);
  el.innerHTML=formShell('<h2>'+h(T('Request your free trial class'))+'</h2><p>'+h(T('Send your details and preferred time. Our team confirms the trial by email or WhatsApp. You can also use the calendar below.'))+'</p>'
   +'<div class="row2">'+field('Your name','name','text',{req:true,ac:'name'})+field('Email','email','email',{req:true,ac:'email'})+'</div>'
   +'<div class="row2">'+field('Phone or WhatsApp (optional)','phone','tel',{ac:'tel'})+field('Trial is for','applicant_type','select',{opts:[['adult','An adult'],['child','A child']]})+'</div>'
   +'<div class="row2">'+field('Course','course_slug','select',{opts:COURSES.map(function(c){return c[0]==='hifz'?['hifz','Hifz Revision (already memorized the Quran)']:c}),req:true})+tzSelect('timezone','Your time zone')+'</div>'
   +'<div class="row2">'+field('Preferred date','pref_date','date',{attrs:'min="'+today+'"'})+field('Preferred time','pref_time','time')+'</div>'
   +field('Message (optional)','message','textarea',{attrs:'maxlength="1000"'})
   +'<div style="position:absolute;left:-9999px" aria-hidden="true"><label>Leave empty<input name="website" tabindex="-1" autocomplete="off"></label></div>'
   +'<div class="bt"><button class="b gd" type="submit">'+h(T('REQUEST FREE TRIAL'))+'</button></div>','wide');
  var f=el.querySelector('form');
  submitter(f,function(f,st,t0){var d=fd(f);d.t=Date.now()-t0;return api('POST','trials',d).then(function(r){if(r.ok){f.reset();msg(st,'ok','Thank you. Your trial class request has been received. Please check your email for confirmation. Our team will contact you to confirm the time.')}else showErr(f,r,st)})});
}
function boot(){
  root=doc.getElementById('portal');page=root&&root.dataset.page;
  var tf=doc.getElementById('trial-form');if(tf)trialForm(tf);
  if(!root)return;
  ({login:loginPage,forgot:forgotPage,reset:resetPage,admission:admissionPage})[page]&&({login:loginPage,forgot:forgotPage,reset:resetPage,admission:admissionPage})[page]();
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot);else boot();
})();
