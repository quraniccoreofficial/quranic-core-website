/* Quranic Core — Free Level Test (20 questions, 4 categories). Content: content/level-test.json (embedded in the page). */
document.addEventListener('DOMContentLoaded',function(){
'use strict';
var QC=window.QC,t=QC.t,doc=document,root=doc.getElementById('lt'),dEl=doc.getElementById('lt-data');
if(!root||!dEl)return;
var LT=JSON.parse(dEl.textContent);
var h=function(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};
var L=function(o){return o[QC.lang]||o.en};
var COURSES={nazra:['Nazra Quran','/courses/quran-nazra/'],qaida:['Qaida','/courses/qaida/'],arabic:['Basic Arabic Language','/courses/basic-arabic-learning/'],hifz:['Hifz Revision (Manzil)','/courses/hifz-revision/']};
var CAL='https://calendly.com/quraniccore-official/30min',WA='https://wa.me/923719079975';
var st={step:'intro',name:'',email:'',i:0,ans:[],sent:0};
function qs(){return LT.questions}
function score(){
  var cat={},total=0;
  LT.categories.forEach(function(c){cat[c.id]={ok:0,n:0}});
  qs().forEach(function(q,i){cat[q.cat].n++;if(st.ans[i]===q.answer){cat[q.cat].ok++;total++}});
  var pct=Math.round(total/qs().length*100),hr=LT.hifzRule;
  var lv=LT.levels.slice().sort(function(a,b){return b.minPct-a.minPct}).filter(function(l){return pct>=l.minPct})[0]||LT.levels[LT.levels.length-1];
  if(hr&&cat[hr.area].ok>=hr.minOk&&cat[hr.alsoArea].ok>=hr.alsoMinOk)lv={title:hr.level};return {cat:cat,total:total,pct:pct,level:lv};
}
function intro(){
  root.innerHTML='<h2>'+h(t('Before you begin'))+'</h2><ul class="ck"><li>'+h(t('25 multiple-choice questions in 5 short sections.'))+'</li><li>'+h(t('It takes about 5 to 10 minutes. You can go back and change an answer.'))+'</li><li>'+h(t('When you finish, your score is sent to Quranic Core so a teacher can review it.'))+'</li></ul><label for="nm">'+h(t('Your name (optional)'))+'</label><input id="nm" type="text" maxlength="60" autocomplete="name" value="'+h(st.name)+'"><label for="em">'+h(t('Your email (optional, to receive the confirmed level)'))+'</label><input id="em" type="email" maxlength="120" autocomplete="email" value="'+h(st.email||'')+'"><p class="nt">'+h(L(LT.disclaimer))+'</p><div class="bt"><button type="button" class="b" data-go>'+h(t('Start the test'))+'</button></div>';
}
function question(){
  var q=qs()[st.i],c=LT.categories.filter(function(x){return x.id===q.cat})[0],n=qs().length,pct=Math.round(st.i/n*100),a=st.ans[st.i];
  var firstOfCat=qs().findIndex(function(x){return x.cat===q.cat})===st.i;
  root.innerHTML='<div class="stat" style="display:flex;justify-content:space-between;gap:10px;color:var(--mut);font-size:.9rem"><span>'+h(L(c.title))+'</span><span>'+h(t('Question {n} of {m}',{n:st.i+1,m:n}))+'</span></div><div class="bar2 qz" style="margin:8px 0 16px"><div class="bar2" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div></div>'
   +(firstOfCat?'<p class="cnt">'+h(L(c.intro))+'</p>':'')
   +'<fieldset style="border:0;padding:0;margin:0"><legend class="qp" style="font-size:1.2rem;font-weight:700;margin-bottom:14px">'+h(L(q.q))+'</legend><div class="opts qz" style="display:grid;gap:10px">'+q.opts.map(function(o,i){return '<button type="button" class="opt" data-pick="'+i+'" aria-pressed="'+(a===i)+'" style="'+(a===i?'border-color:var(--pri);background:var(--soft)':'')+'">'+h(L(o))+'</button>'}).join('')+'</div></fieldset>'
   +'<div class="bt"><button type="button" class="b o" data-prev '+(st.i===0?'disabled':'')+'>'+h(t('Previous'))+'</button><button type="button" class="b" data-next '+(a===undefined?'disabled':'')+'>'+h(st.i===n-1?t('Finish and see my result'):t('Next question'))+'</button></div>';
}
function result(){
  var s=score(),lv=s.level;
  var msg='Assalamu Alaikum, I took the Quranic Core free level test. '+(st.name?'Name: '+st.name+'. ':'')+'Total score: '+s.total+'/'+qs().length+' ('+s.pct+'%). Recommended level: '+lv.title.en+'.';
  root.innerHTML='<div style="text-align:center"><p>'+h(st.name?st.name+' — ':'')+h(t('Your result'))+'</p><p class="score" style="font:800 3rem \'Playfair Display\',serif;color:var(--pri)">'+s.total+' / '+qs().length+' <small style="font-size:1.2rem">('+s.pct+'%)</small></p><p>'+h(t('Total score'))+'</p><h2>'+h(L(lv.title))+'</h2><p>'+h(t('Recommended level'))+'</p><p class="nt" data-sent role="status"></p></div>'
   +'<p class="nt">'+h(L(LT.disclaimer))+'</p>'
   +'<div class="bt"><a class="b gd" href="/free-trial/">'+h(t('BOOK FREE TRIAL CLASS'))+'</a><a class="b" href="'+WA+'?text='+encodeURIComponent(msg)+'" target="_blank" rel="noopener noreferrer">'+h(t('SHARE RESULT ON WHATSAPP'))+'</a><button type="button" class="b o" data-restart>'+h(t('Restart the test'))+'</button></div>';
  if(!st.sent){st.sent=1;var areas={};LT.categories.forEach(function(c){areas[c.id]={ok:s.cat[c.id].ok,n:s.cat[c.id].n}});
    fetch('/api/tests',{method:'POST',headers:{'content-type':'application/json','x-requested-with':'qc'},body:JSON.stringify({name:st.name||undefined,email:st.email||undefined,level:lv.title.en,areas:areas})}).then(function(r){return r.json()}).then(function(j){var e=root.querySelector('[data-sent]');if(e)e.textContent=t(j&&j.ok?'Your result was sent to Quranic Core for teacher review.':'Your result could not be sent. You can share it on WhatsApp instead.')},function(){var e=root.querySelector('[data-sent]');if(e)e.textContent=t('Your result could not be sent. You can share it on WhatsApp instead.')})}
}
function draw(){if(st.step==='intro')intro();else if(st.step==='q')question();else result();var f=root.querySelector('legend,h2,button');}
root.addEventListener('click',function(e){
  var g=e.target.closest('[data-go]');if(g){var nm=root.querySelector('#nm'),em=root.querySelector('#em');st.name=nm?nm.value.trim():'';st.email=em?em.value.trim():'';st.step='q';st.i=0;draw();root.scrollIntoView({block:'start'});return}
  var p=e.target.closest('[data-pick]');if(p){st.ans[st.i]=+p.dataset.pick;draw();var nx=root.querySelector('[data-next]');if(nx)nx.focus();return}
  if(e.target.closest('[data-prev]')){if(st.i>0){st.i--;draw()}return}
  if(e.target.closest('[data-next]')){if(st.ans[st.i]===undefined)return;if(st.i<qs().length-1){st.i++;draw()}else{st.step='r';draw();root.scrollIntoView({block:'start'})}return}
  if(e.target.closest('[data-restart]')){st={step:'intro',name:st.name,email:st.email,i:0,ans:[],sent:0};draw();return}
});
doc.addEventListener('qc:lang',function(){var nm=root.querySelector('#nm');if(nm)st.name=nm.value;draw()});
draw();
});
