/* Quranic Core — Arabic Learning Center & Duas: flashcards, quizzes, number lookup, progress (stored in this browser only). */
document.addEventListener('DOMContentLoaded',function(){
'use strict';
var QC=window.QC,t=QC.t,doc=document;
var dataEl=doc.getElementById('learn-data'),data={};try{if(dataEl)data=JSON.parse(dataEl.textContent)}catch(e){}
var h=function(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};
var rnd=function(n){return Math.floor(Math.random()*n)};
var shuffle=function(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=rnd(i+1),x=a[i];a[i]=a[j];a[j]=x}return a};
var sample=function(a,n,not){var r=shuffle(a.filter(function(x){return not?not(x):true}));return r.slice(0,n)};
var IND='٠١٢٣٤٥٦٧٨٩',PER='۰۱۲۳۴۵۶۷۸۹';
var conv=function(n,set){return String(n).replace(/\d/g,function(d){return set[d]})};

/* ---------- generic quiz engine ---------- */
function Quiz(root,cfg){
  var st={mode:null,qs:[],i:0,score:0,done:false,picked:null};
  var key='qc-best-'+cfg.id;
  function best(m){return (QC.json(key,{}))[m]||0}
  function saveBest(m,s){var o=QC.json(key,{});if(s>(o[m]||0)){o[m]=s;QC.save(key,o)}}
  function start(m){st.mode=m;st.qs=cfg.modes.filter(function(x){return x.id===m})[0].make(10);st.i=0;st.score=0;st.done=false;st.picked=null;render()}
  function render(){
    if(!st.mode){
      root.innerHTML='<div class="card qz"><h2 class="h2s" style="margin-top:0">'+h(t('Choose a quiz'))+'</h2><div class="opts">'+cfg.modes.map(function(m){return '<button type="button" class="opt" data-mode="'+m.id+'">'+h(t(m.label))+(best(m.id)?'<br><small>'+h(t('Best score: {n} / 10',{n:best(m.id)}))+'</small>':'')+'</button>'}).join('')+'</div></div>';
      return;
    }
    if(st.done){
      var sc=st.score,msg=sc>=9?t('Excellent work!'):sc>=6?t('Good progress. Keep practising.'):t('Keep going. Review the cards and try again.');
      root.innerHTML='<div class="card qz" style="text-align:center"><p>'+h(t('Your score'))+'</p><p class="score">'+sc+' / '+st.qs.length+'</p><p>'+h(msg)+'</p><p class="cnt">'+h(t('Best score: {n} / 10',{n:Math.max(best(st.mode),sc)}))+'</p><div class="bt" style="justify-content:center"><button type="button" class="b" data-act="again">'+h(t('Try again'))+'</button><button type="button" class="b o" data-act="modes">'+h(t('Choose another quiz'))+'</button></div></div>';
      return;
    }
    var q=st.qs[st.i],pct=Math.round(st.i/st.qs.length*100);
    var body='<div class="stat"><span>'+h(t('Question {n} of {m}',{n:st.i+1,m:st.qs.length}))+'</span><span>'+h(t('Score: {n}',{n:st.score}))+'</span></div><div class="bar2" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div>';
    body+='<p class="qp">'+h(t(q.p,q.v))+'</p>'+(q.big?'<p class="qbig" lang="ar">'+h(q.big)+'</p>':'');
    if(q.type==='text'){
      body+='<label class="sr" for="qa">'+h(t('Your answer'))+'</label><input id="qa" class="ans" inputmode="numeric" autocomplete="off" '+(st.picked!==null?'disabled value="'+h(st.picked)+'"':'')+'><div class="bt"><button type="button" class="b" data-act="check" '+(st.picked!==null?'disabled':'')+'>'+h(t('Check'))+'</button></div>';
    }else{
      body+='<div class="opts" role="group" aria-label="'+h(t('Answer choices'))+'">'+q.opts.map(function(o,i){
        var cls='opt';if(st.picked!==null){if(o.ok)cls+=' ok';else if(i===st.picked)cls+=' bad'}
        return '<button type="button" class="'+cls+'" data-opt="'+i+'" '+(o.ar?'lang="ar" ':'')+(st.picked!==null?'disabled':'')+'>'+h(o.ar?o.t:t(o.t))+'</button>';
      }).join('')+'</div>';
    }
    if(st.picked!==null){
      var right=st.lastOk;
      body+='<p class="fb2" role="status">'+h(right?t('Correct!'):t('Not quite.'))+' '+(q.why?h(t(q.why,q.v)):'')+'</p><div class="bt"><button type="button" class="b" data-act="next">'+h(st.i+1<st.qs.length?t('Next question'):t('See score'))+'</button></div>';
    }else body+='<p class="fb2" role="status"></p>';
    root.innerHTML='<div class="card qz">'+body+'</div>';
    var f=root.querySelector('#qa');if(f&&st.picked===null){f.focus();f.addEventListener('keydown',function(e){if(e.key==='Enter')answerText(f.value)})}
    var nb=root.querySelector('[data-act=next]');if(nb)nb.focus();
  }
  function answerOpt(i){var q=st.qs[st.i];if(st.picked!==null)return;st.picked=i;st.lastOk=!!q.opts[i].ok;if(st.lastOk)st.score++;render()}
  function answerText(v){var q=st.qs[st.i];if(st.picked!==null)return;v=String(v).trim();if(!v)return;st.picked=v;st.lastOk=(String(arabicToWestern(v))===String(q.answer));if(st.lastOk)st.score++;render()}
  root.addEventListener('click',function(e){
    var m=e.target.closest('[data-mode]');if(m){start(m.dataset.mode);return}
    var o=e.target.closest('[data-opt]');if(o){answerOpt(+o.dataset.opt);return}
    var a=e.target.closest('[data-act]');if(!a)return;
    if(a.dataset.act==='check'){answerText((root.querySelector('#qa')||{}).value);return}
    if(a.dataset.act==='next'){if(st.i+1<st.qs.length){st.i++;st.picked=null}else{st.done=true;saveBest(st.mode,st.score)}render();return}
    if(a.dataset.act==='again'){start(st.mode);return}
    if(a.dataset.act==='modes'){st.mode=null;render()}
  });
  doc.addEventListener('qc:lang',render);
  render();
}
function arabicToWestern(s){return String(s).replace(/[٠-٩]/g,function(d){return IND.indexOf(d)}).replace(/[۰-۹]/g,function(d){return PER.indexOf(d)})}

/* ---------- alphabet ---------- */
var AL=data.alphabet||[];
function optsFrom(pool,correct,field,n){
  var wrong=sample(pool,n-1,function(x){return x[field]!==correct[field]});
  return shuffle([correct].concat(wrong));
}
function alphaQuiz(){
  return {id:'alphabet',modes:[
   {id:'g2n',label:'See the letter, pick its name',make:function(n){return sample(AL,n).map(function(l){return {p:'Which name matches this letter?',big:l.glyph,opts:optsFrom(AL,l,'translit',4).map(function(o){return {t:o.translit,ok:o===l}}),why:'This letter is {name}.',v:{name:l.name}}})}},
   {id:'n2g',label:'See the name, pick the letter',make:function(n){return sample(AL,n).map(function(l){return {p:'Which letter is {name}?',v:{name:l.name,glyph:l.glyph},opts:optsFrom(AL,l,'glyph',4).map(function(o){return {t:o.glyph,ar:true,ok:o===l}}),why:'{name} is written {glyph}.',pv:1}})}},
   {id:'w2l',label:'See a word, pick its first letter',make:function(n){return sample(AL,n).map(function(l){return {p:'Which letter does this word start with?',big:l.word,opts:optsFrom(AL,l,'glyph',4).map(function(o){return {t:o.glyph,ar:true,ok:o===l}}),why:'{w} ({e}) starts with {name}.',v:{w:l.wordTr,e:l.en,name:l.name}}})}}]};
}
function vocabQuiz(){
  return {id:'vocab',modes:[
   {id:'a2e',label:'See the Arabic word, pick the English meaning',make:function(n){return sample(AL,n).map(function(l){return {p:'What does this word mean?',big:l.word,opts:optsFrom(AL,l,'en',4).map(function(o){return {t:o.en,ok:o===l}}),why:'{w} means {e}.',v:{w:l.wordTr,e:l.en}}})}},
   {id:'e2a',label:'See the English word, pick the Arabic word',make:function(n){return sample(AL,n).map(function(l){return {p:'Which Arabic word means "{e}"?',v:{e:l.en},opts:optsFrom(AL,l,'word',4).map(function(o){return {t:o.word,ar:true,ok:o===l}}),why:'{e} is {w} in Arabic.',v:{e:l.en,w:l.wordTr}}})}}]};
}
function flashAlphabet(root){
  var order=AL.slice(),i=0,flipped=false,known=QC.json('qc-known-alpha',[]);
  function draw(){
    var l=order[i];
    root.innerHTML='<div class="fc"><button type="button" class="card face" data-flip aria-live="polite" aria-label="'+h(t('Flip card'))+'">'+(flipped
      ?'<span class="big-t">'+h(l.name)+'</span><span>'+h(t(l.sound))+'</span><span class="ex"><span lang="ar" style="font-size:2rem">'+h(l.word)+'</span><br>'+h(l.wordTr)+' · '+h(t(l.en))+' · <span lang="ur">'+h(l.ur)+'</span></span>'
      :'<span class="big-g" lang="ar">'+h(l.glyph)+'</span><span class="cnt">'+h(t('Tap the card to see the name and sound'))+'</span>')+'</button>'
      +'<div class="ctl"><button type="button" class="b o" data-prev>'+h(t('Previous'))+'</button><button type="button" class="b o" data-flip>'+h(t('Flip'))+'</button><button type="button" class="b o" data-next>'+h(t('Next'))+'</button><button type="button" class="b o" data-shuf>'+h(t('Shuffle'))+'</button><button type="button" class="b '+(known.indexOf(l.slug)>-1?'':'o')+'" data-know aria-pressed="'+(known.indexOf(l.slug)>-1)+'">'+h(known.indexOf(l.slug)>-1?t('Known ✓'):t('I know this'))+'</button></div>'
      +'<p class="meta">'+h(t('Card {n} of {m}',{n:i+1,m:order.length}))+' · '+h(t('Known: {n} of {m}',{n:known.length,m:AL.length}))+'</p></div>';
  }
  root.addEventListener('click',function(e){
    if(e.target.closest('[data-flip]')){flipped=!flipped;draw();var f=root.querySelector('.face');if(f)f.focus();return}
    if(e.target.closest('[data-next]')){i=(i+1)%order.length;flipped=false;draw();return}
    if(e.target.closest('[data-prev]')){i=(i-1+order.length)%order.length;flipped=false;draw();return}
    if(e.target.closest('[data-shuf]')){order=shuffle(AL);i=0;flipped=false;draw();return}
    if(e.target.closest('[data-know]')){var s=order[i].slug,k=known.indexOf(s);if(k>-1)known.splice(k,1);else known.push(s);QC.save('qc-known-alpha',known);draw();return}
  });
  root.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){i=(i+1)%order.length;flipped=false;draw()}else if(e.key==='ArrowLeft'){i=(i-1+order.length)%order.length;flipped=false;draw()}});
  doc.addEventListener('qc:lang',draw);draw();
}

/* ---------- numbers ---------- */
var NR=data.rows||[];
var byN={};NR.forEach(function(r){byN[r.n]=r});
function compose(n){
  if(byN[n])return byN[n];
  if(n>100&&n<1000){var H=byN[Math.floor(n/100)*100],R=byN[n%100];if(H&&R)return {n:n,ind:conv(n,IND),ar:H.ar+' وَ'+R.ar,tr:H.tr+' wa '+R.tr,en:String(n),ur:''}}
  return null;
}
var qpool=NR.filter(function(r){return r.n<=20||(r.n<=100&&r.n%10===0)});
var tpool=NR.filter(function(r){return r.n<=100});
function numQuiz(){
  return {id:'numbers',modes:[
   {id:'n2w',label:'See the number, pick the Arabic word',make:function(n){return sample(qpool,n).map(function(r){return {p:'Which Arabic word is this number?',big:r.ind,opts:optsFrom(qpool,r,'ar',4).map(function(o){return {t:o.ar,ar:true,ok:o===r}}),why:'{ind} = {n} = {tr}.',v:{ind:r.ind,n:r.n,tr:r.tr}}})}},
   {id:'w2n',label:'See the Arabic word, pick the number',make:function(n){return sample(qpool,n).map(function(r){return {p:'Which number is this word?',big:r.ar,opts:optsFrom(qpool,r,'n',4).map(function(o){return {t:o.ind+'  ('+o.n+')',ar:true,ok:o===r}}),why:'{tr} means {n}.',v:{tr:r.tr,n:r.n}}})}},
   {id:'num',label:'See the digits, pick the Arabic-Indic numeral',make:function(n){return sample(qpool.filter(function(r){return r.n<=100}),n).map(function(r){return {p:'Which Arabic-Indic numeral is {n}?',v:{n:r.n},opts:optsFrom(qpool,r,'n',4).map(function(o){return {t:o.ind,ar:true,ok:o===r}}),why:'{n} is written {ind} with Arabic-Indic digits.',}})}},
   {id:'type',label:'See the Arabic word, type the number',make:function(n){return sample(tpool,n).map(function(r){return {type:'text',p:'Type the number (digits) for this word.',big:r.ar,answer:r.n,why:'{tr} = {n}.',v:{tr:r.tr,n:r.n}}})}}]};
}
function lookup(root){
  function draw(res,val){
    root.innerHTML='<h2 class="h2s" style="margin-top:0">'+h(t('Number lookup'))+'</h2><p>'+h(t('Type a number from 0 to 999 to see it in Arabic.'))+'</p><label for="ln">'+h(t('Number'))+'</label><input id="ln" type="text" inputmode="numeric" maxlength="3" autocomplete="off" value="'+h(val||'')+'" style="max-width:220px">'+
    (res?'<div class="tw" style="margin-top:16px"><table class="dt2" style="min-width:0"><tbody><tr><th scope="row">'+h(t('Western digits'))+'</th><td>'+res.n+'</td></tr><tr><th scope="row">'+h(t('Arabic-Indic digits'))+'</th><td lang="ar" class="ar-n">'+conv(res.n,IND)+'</td></tr><tr><th scope="row">'+h(t('Urdu and Persian digits'))+'</th><td lang="ur" class="ar-n">'+conv(res.n,PER)+'</td></tr><tr><th scope="row">'+h(t('Arabic word'))+'</th><td lang="ar" class="ar-w">'+h(res.ar)+'</td></tr><tr><th scope="row">'+h(t('Pronunciation'))+'</th><td>'+h(res.tr)+'</td></tr></tbody></table></div>':(val?'<p class="nt">'+h(t('Please enter a whole number from 0 to 999.'))+'</p>':''));
    var inp=root.querySelector('#ln');inp.addEventListener('input',function(){var v=arabicToWestern(inp.value).replace(/\D/g,'');var n=v===''?null:parseInt(v,10);var pos=inp.selectionStart;draw(n===null?null:compose(n),v);var i2=root.querySelector('#ln');i2.focus();i2.setSelectionRange(pos,pos)});
  }
  doc.addEventListener('qc:lang',function(){var i=root.querySelector('#ln');var v=i?i.value:'';var n=v===''?null:parseInt(v,10);draw(n===null?null:compose(n),v)});
  draw(null,'');
}

/* ---------- duas ---------- */
var DU=data.duas||[];
function duaCards(){
  var learned=QC.json('qc-duas-learned',[]);
  function mark(){doc.querySelectorAll('[data-learned]').forEach(function(b){var on=learned.indexOf(b.dataset.learned)>-1;b.setAttribute('aria-pressed',on);b.textContent=on?t('Learned ✓'):t('Mark as learned')})}
  doc.addEventListener('click',function(e){var b=e.target.closest('[data-learned]');if(!b)return;var s=b.dataset.learned,k=learned.indexOf(s);if(k>-1)learned.splice(k,1);else learned.push(s);QC.save('qc-duas-learned',learned);mark()});
  doc.addEventListener('qc:lang',function(){setTimeout(mark,0)});mark();
  var root=doc.getElementById('flash');if(!root)return;
  var order=DU.slice(),i=0,show=false;
  function draw(){
    var d=order[i],on=learned.indexOf(d.slug)>-1;
    var cat=(data.cats.filter(function(c){return c[0]===d.cat})[0]||[0,''])[1];
    root.innerHTML='<div class="fc"><button type="button" class="card face" data-flip aria-label="'+h(t('Flip card'))+'">'+(show
      ?'<img src="/assets/posters/duas/'+d.file+'" alt="'+h('Dua poster: '+d.title)+'" width="1080" height="1350">'
      :'<span class="cnt">'+h(t(cat))+'</span><span class="big-t">'+h(t(d.title))+'</span><span class="cnt">'+h(t('Can you recall this dua? Tap to see the poster.'))+'</span>')+'</button>'
      +'<div class="ctl"><button type="button" class="b o" data-prev>'+h(t('Previous'))+'</button><button type="button" class="b o" data-flip>'+h(show?t('Hide poster'):t('Show poster'))+'</button><button type="button" class="b o" data-next>'+h(t('Next'))+'</button><button type="button" class="b o" data-shuf>'+h(t('Shuffle'))+'</button><button type="button" class="b '+(on?'':'o')+'" data-know aria-pressed="'+on+'">'+h(on?t('Learned ✓'):t('Mark as learned'))+'</button></div><p class="meta">'+h(t('Card {n} of {m}',{n:i+1,m:order.length}))+' · '+h(t('Learned: {n} of {m}',{n:learned.length,m:DU.length}))+'</p></div>';
  }
  root.addEventListener('click',function(e){
    if(e.target.closest('[data-flip]')){show=!show;draw();return}
    if(e.target.closest('[data-next]')){i=(i+1)%order.length;show=false;draw();return}
    if(e.target.closest('[data-prev]')){i=(i-1+order.length)%order.length;show=false;draw();return}
    if(e.target.closest('[data-shuf]')){order=shuffle(DU);i=0;show=false;draw();return}
    if(e.target.closest('[data-know]')){var s=order[i].slug,k=learned.indexOf(s);if(k>-1)learned.splice(k,1);else learned.push(s);QC.save('qc-duas-learned',learned);draw();mark()}
  });
  doc.addEventListener('qc:lang',draw);draw();
}

/* ---------- progress summary on the hub ---------- */
function hubProgress(){
  var box=doc.getElementById('progress');if(!box)return;
  function draw(){
    var rows=[],a=QC.json('qc-best-alphabet',{}),n=QC.json('qc-best-numbers',{}),v=QC.json('qc-best-vocab',{}),k=QC.json('qc-known-alpha',[]),d=QC.json('qc-duas-learned',[]);
    var mx=function(o){var m=0;for(var x in o)m=Math.max(m,o[x]);return m};
    if(k.length)rows.push(t('Alphabet cards known: {n} of 28',{n:k.length}));
    if(mx(a))rows.push(t('Best alphabet quiz score: {n} / 10',{n:mx(a)}));
    if(mx(n))rows.push(t('Best numbers quiz score: {n} / 10',{n:mx(n)}));
    if(mx(v))rows.push(t('Best vocabulary quiz score: {n} / 10',{n:mx(v)}));
    if(d.length)rows.push(t('Duas marked as learned: {n} of 30',{n:d.length}));
    box.hidden=!rows.length;
    box.innerHTML=rows.length?'<h2 class="h2s" style="margin-top:0">'+h(t('Your progress'))+'</h2><ul class="ck">'+rows.map(function(r){return '<li>'+h(r)+'</li>'}).join('')+'</ul><p class="cnt">'+h(t('Progress is saved only in this browser on this device.'))+'</p>':'';
  }
  doc.addEventListener('qc:lang',draw);draw();
}

/* ---------- wire up by page ---------- */
var path=location.pathname;
if(/\/arabic-learning\/alphabet\/$/.test(path)){var f=doc.getElementById('flash'),q=doc.getElementById('quiz');if(f)flashAlphabet(f);if(q)Quiz(q,alphaQuiz())}
else if(/\/arabic-learning\/vocabulary\/$/.test(path)){var q2=doc.getElementById('quiz');if(q2)Quiz(q2,vocabQuiz())}
else if(/\/arabic-learning\/numbers\/$/.test(path)){var q3=doc.getElementById('quiz'),lk=doc.getElementById('lookup');if(q3)Quiz(q3,numQuiz());if(lk)lookup(lk)}
else if(/\/duas\/$/.test(path)){duaCards()}
else if(/\/arabic-learning\/$/.test(path)){hubProgress()}
});
