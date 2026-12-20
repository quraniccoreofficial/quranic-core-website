/* Quranic Core — global behaviour: language switcher (EN / UR / AR), RTL, shared filters, tabs, lightbox, print.
   Works with the existing theme system (html[data-theme]) and does not replace it. */
(function(){
'use strict';
var LANGS=['en','ur','ar'],doc=document,root=doc.documentElement;
function sget(k){try{return localStorage.getItem(k)}catch(e){return null}}
function sset(k,v){try{localStorage.setItem(k,v)}catch(e){}}
var norm=function(s){return String(s).replace(/\s+/g,' ').trim()};
var pageDict={};try{var pd=doc.getElementById('qc-dict');if(pd)pageDict=JSON.parse(pd.textContent)}catch(e){}
var lang='en',gdictP=null,orig=new WeakMap(),origAttr=new WeakMap();
var ATTRS=['alt','aria-label','placeholder','title'];
var SKIP={SCRIPT:1,STYLE:1,NOSCRIPT:1,TEXTAREA:1,CODE:1};

function D(){return Object.assign({},window.QC_I18N||{},pageDict,window.QC_OV||{})}
function t(s,vars){
  var out=s;
  if(lang!=='en'){var e=D()[norm(s)];if(e){var v=e[lang==='ur'?0:1];if(v)out=v}}
  if(vars)for(var k in vars)out=out.split('{'+k+'}').join(vars[k]);
  return out;
}
function loadDict(){
  if(window.QC_I18N)return Promise.resolve();
  if(gdictP)return gdictP;
  gdictP=new Promise(function(res){var s=doc.createElement('script');s.src='/assets/i18n.js';s.onload=res;s.onerror=res;doc.head.appendChild(s)});
  return gdictP;
}
function loadFonts(){
  if(doc.getElementById('qc-fonts'))return;
  var l=doc.createElement('link');l.id='qc-fonts';l.rel='stylesheet';
  l.href='https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;700&family=Noto+Nastaliq+Urdu:wght@400;700&display=swap';
  doc.head.appendChild(l);
}
function skipEl(el){
  for(var n=el;n&&n!==doc.body;n=n.parentElement){
    if(SKIP[n.tagName]||n.hasAttribute('data-no-i18n')||n.classList.contains('ls'))return true;
    var l=n.getAttribute&&n.getAttribute('lang');if(l==='ar'||l==='ur')return true;
  }
  return false;
}
function tNode(node){
  var o=orig.has(node)?orig.get(node):node.data;
  if(lang==='en'){if(orig.has(node)&&node.data!==o)node.data=o;return}
  var key=norm(o);if(!key)return;
  var e=D()[key],v=e&&e[lang==='ur'?0:1];
  if(v){if(!orig.has(node))orig.set(node,o);var m=/^(\s*)[\s\S]*?(\s*)$/.exec(o);var nd=m[1]+v+m[2];if(node.data!==nd)node.data=nd}
}
function tAttrs(el){
  ATTRS.forEach(function(a){
    if(!el.hasAttribute(a))return;
    var rec=origAttr.get(el)||{};
    var o=a in rec?rec[a]:el.getAttribute(a);
    if(lang==='en'){if(a in rec)el.setAttribute(a,rec[a]);return}
    var e=D()[norm(o)],v=e&&e[lang==='ur'?0:1];
    if(v){rec[a]=o;origAttr.set(el,rec);el.setAttribute(a,v)}
  });
}
function translate(rootNode){
  rootNode=rootNode||doc.body;
  if(rootNode.nodeType===3){if(rootNode.parentElement&&!skipEl(rootNode.parentElement))tNode(rootNode);return}
  if(rootNode.nodeType!==1||skipEl(rootNode))return;
  var w=doc.createTreeWalker(rootNode,NodeFilter.SHOW_TEXT,null),n,list=[];
  while((n=w.nextNode()))list.push(n);
  list.forEach(function(x){if(x.parentElement&&!skipEl(x.parentElement))tNode(x)});
  if(!skipEl(rootNode))tAttrs(rootNode);
  rootNode.querySelectorAll('[alt],[aria-label],[placeholder],[title]').forEach(function(el){if(!skipEl(el))tAttrs(el)});
}
var titleOrig=doc.title;
function setLang(l,persist){
  if(LANGS.indexOf(l)<0)l='en';
  var go=function(){
    lang=l;
    root.setAttribute('lang',l);root.setAttribute('dir',l==='en'?'ltr':'rtl');
    if(persist!==false)sset('qc-lang',l);
    translate(doc.body);
    var tt=D()[norm(titleOrig.split(' | ')[0])];doc.title=(l!=='en'&&tt&&tt[l==='ur'?0:1])?tt[l==='ur'?0:1]+' | QURANIC CORE':titleOrig;
    doc.querySelectorAll('.ls [data-lang]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.lang===l)});
    doc.dispatchEvent(new CustomEvent('qc:lang',{detail:l}));
  };
  if(l==='en'){go();return}
  loadFonts();loadDict().then(go);
}
var QC=window.QC={t:t,setLang:setLang,get lang(){return lang},get:sget,set:sset,
  json:function(k,d){try{return JSON.parse(sget(k))||d}catch(e){return d}},save:function(k,v){sset(k,JSON.stringify(v))}};

// Observe dynamically added content (quizzes, test, converter) and translate it
new MutationObserver(function(ms){
  if(lang==='en')return;
  ms.forEach(function(m){m.addedNodes.forEach(function(n){translate(n)})});
}).observe(doc.body,{childList:true,subtree:true});

doc.addEventListener('click',function(e){
  var lb=e.target.closest('.ls [data-lang]');if(lb){setLang(lb.dataset.lang);return}
  var pr=e.target.closest('[data-print]');if(pr){window.print();return}
  var pb=e.target.closest('.pb');if(pb){openLightbox(pb);return}
  var tb=e.target.closest('[data-tab]');if(tb&&tb.closest('.tabs')){showTab(tb.dataset.tab);return}
  var chip=e.target.closest('.chip[data-cat],.chip[data-lang]');if(chip&&chip.tagName==='BUTTON'){
    var grp=chip.parentElement;grp.querySelectorAll('.chip').forEach(function(c){c.setAttribute('aria-pressed',c===chip)});
    if('cat' in chip.dataset)F.cat=chip.dataset.cat;else F.lang=chip.dataset.lang;applyFilter();return}
});

// Tabs
function showTab(name){
  doc.querySelectorAll('.tabs [data-tab]').forEach(function(b){var on=b.dataset.tab===name;b.setAttribute('aria-pressed',on);b.classList.toggle('o',!on)});
  doc.querySelectorAll('[data-panel]').forEach(function(p){p.hidden=p.dataset.panel!==name});
  doc.dispatchEvent(new CustomEvent('qc:tab',{detail:name}));
}
QC.showTab=showTab;

// Lightbox
var lastFocus=null;
function openLightbox(btn){
  lastFocus=doc.activeElement;
  var full=btn.dataset.full,title=btn.dataset.title||'';
  var o=doc.createElement('div');o.className='lb';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label',title);
  o.innerHTML='<img alt=""><p></p><div class="bar"><a class="b" download>Download</a><button type="button" class="b o" style="background:#fff;color:#0b1f4d">Close</button></div>';
  o.querySelector('img').src=full;o.querySelector('img').alt=title;o.querySelector('p').textContent=title;o.querySelector('a').href=full;
  doc.body.appendChild(o);if(lang!=='en')translate(o);
  var close=o.querySelector('button');close.focus();
  function done(){o.remove();doc.removeEventListener('keydown',key);if(lastFocus)lastFocus.focus()}
  function key(e){if(e.key==='Escape')done();if(e.key==='Tab'){var f=o.querySelectorAll('a,button');if(!f.length)return;var a=f[0],z=f[f.length-1];if(e.shiftKey&&doc.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&doc.activeElement===z){e.preventDefault();a.focus()}}}
  close.addEventListener('click',done);o.addEventListener('click',function(e){if(e.target===o)done()});doc.addEventListener('keydown',key);
}

// Shared search + category + language filter ([data-search] + [data-q] items)
var F={q:'',cat:'',lang:''},items=[];
function applyFilter(){
  var shown=0;
  items.forEach(function(el){
    var ok=(!F.q||el.dataset.q.indexOf(F.q)>-1)&&(!F.cat||el.dataset.cat===F.cat)&&(!F.lang||(el.dataset.langs||'').split(',').indexOf(F.lang)>-1);
    el.hidden=!ok;if(ok)shown++;
  });
  doc.querySelectorAll('details').forEach(function(d){if(F.q&&d.querySelector('[data-q]:not([hidden])'))d.open=true});
  var c=doc.querySelector('[data-count]');if(c)c.textContent=(F.q||F.cat||F.lang)?t('{n} of {m} shown',{n:shown,m:items.length}):'';
  var em=doc.querySelector('[data-empty]');if(em)em.hidden=shown>0||!items.length;
}
function initFilters(){
  var inp=doc.querySelector('[data-search]');
  items=[].slice.call(doc.querySelectorAll('[data-q]'));
  if(inp)inp.addEventListener('input',function(){F.q=norm(inp.value).toLowerCase();applyFilter()});
  applyFilter();
  doc.addEventListener('qc:lang',applyFilter);
}

// Boot
function boot(){
  initFilters();
  var q=null;try{q=new URLSearchParams(location.search).get('lang')}catch(e){}
  var want=(q&&LANGS.indexOf(q)>-1)?q:(sget('qc-lang')||'en');
  if(LANGS.indexOf(want)<0)want='en';
  doc.querySelectorAll('.ls [data-lang]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.lang===want)});
  if(want!=='en')setLang(want,!q);
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot);else boot();
try{if(!/^\/(admin|student|parent)\//.test(location.pathname)){var ov=doc.createElement('script');ov.src='/assets/overlay.js';ov.defer=true;doc.head.appendChild(ov)}}catch(e){}
})();
