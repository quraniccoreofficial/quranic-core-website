(()=>{'use strict';const Q=window.QC;if(!Q)return;
const L=document.documentElement.lang||'en',U=Q.ui[L]||Q.ui.en,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const E=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const sto={g(k,d){try{const v=localStorage.getItem('qc-'+k);return v==null?d:JSON.parse(v)}catch(_){return d}},s(k,v){try{localStorage.setItem('qc-'+k,JSON.stringify(v))}catch(_){}}};
const fmt=(s,o)=>s.replace(/\{(\w+)\}/g,(m,k)=>o[k]);
const norm=s=>s.toLowerCase().normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/\s+/g,' ').trim();
/* ---------- generic quiz (immediate feedback) ---------- */
function quiz(root,id,gen){let qs,i,sc;const best=()=>sto.g('best-'+id,0);
 const start=()=>{qs=gen();i=0;sc=0;draw()};
 const draw=()=>{root.innerHTML='';const q=qs[i],box=E('div','qz');box.append(E('p','qz-n',fmt(U.qn,{n:i+1,t:qs.length})+' · '+U.best+': '+best()+'/'+qs.length));
  if(q.show)box.append(E('div','qz-show ar-l',q.show));box.append(E('p','qz-q',q.text));const ol=E('div','qz-o'),fb=E('p','qz-f');fb.setAttribute('role','status');
  q.opts.forEach((o,k)=>{const b=E('button','qo');b.type='button';b.textContent=o;b.addEventListener('click',()=>pick(b,k));ol.append(b)});box.append(ol,fb);root.append(box);
  function pick(b,k){if(box.dataset.done)return;box.dataset.done=1;$$('.qo',ol).forEach((x,j)=>{x.disabled=true;if(j==q.a)x.classList.add('ok')});
   if(k==q.a){sc++;fb.textContent=U.right}else{b.classList.add('bad');fb.textContent=U.wrong+' '+U.was+' '+q.opts[q.a]}
   const nx=E('button','b');nx.type='button';nx.textContent=i<qs.length-1?U.next:U.finish;nx.addEventListener('click',()=>{i++;i<qs.length?draw():end()});box.append(nx);nx.focus()}};
 const end=()=>{if(sc>best())sto.s('best-'+id,sc);root.innerHTML='';const b=E('div','qz');b.append(E('h4','',fmt(U.res,{s:sc,t:qs.length})),E('p','',sc>=qs.length*.7?U.good:U.keep));const r=E('button','b');r.type='button';r.textContent=U.again;r.addEventListener('click',start);b.append(r);root.append(b);r.focus()};start()}
const gl=a=>a.g[L=='ur'?'ur':'en'];
const gens={
 letters:()=>shuf(Q.alpha).slice(0,10).map(a=>{const o=shuf([a,...shuf(Q.alpha.filter(x=>x.l!==a.l&&x.n[L]!==a.n[L])).slice(0,3)]);return {show:a.l,text:U.aq,opts:o.map(x=>x.n[L]),a:o.indexOf(a)}}),
 words:()=>shuf(Q.alpha).slice(0,10).map(a=>{const o=shuf([a,...shuf(Q.alpha.filter(x=>gl(x)!==gl(a))).slice(0,3)]);return {show:a.w,text:U.wq,opts:o.map(gl),a:o.indexOf(a)}}),
 numbers:()=>{const P=[...Q.num.base,...Q.num.big];return shuf(P).slice(0,10).map((n,k)=>{const d=shuf(P.filter(x=>x!==n)).slice(0,3),o=shuf([n,...d]);return k%2?{show:n.w,text:U.n2,opts:o.map(x=>String(x.v)),a:o.indexOf(n)}:{show:n.ai,text:U.n1,opts:o.map(x=>x.w),a:o.indexOf(n)}})}};
$$('[data-quiz]').forEach(el=>quiz(el,el.dataset.quiz,gens[el.dataset.quiz]));
/* ---------- filter grids (duas, resources, names) ---------- */
const grid=$('#lc-grid');
if(grid){const q=$('#lc-q'),none=$('#lc-none'),chips=$$('.chip');let cat='all';
 const run=()=>{const v=norm(q?q.value:'');let n=0;$$(':scope>*',grid).forEach(c=>{const ok=(cat=='all'||c.dataset.cat==cat)&&(!v||c.dataset.t.includes(v));c.hidden=!ok;if(ok)n++});none.hidden=n>0};
 if(q)q.addEventListener('input',run);chips.forEach(c=>c.addEventListener('click',()=>{cat=c.dataset.cat;chips.forEach(x=>{const on=x===c;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});run()}));
 if(grid.dataset.kind=='duas'){let done=sto.g('duas',[]);const prog=$('#dua-prog'),upd=()=>{prog.textContent=fmt(U.dp,{n:done.filter(x=>Q.duas.includes(x)).length,t:Q.duas.length});$$('.lrn').forEach(b=>{const on=done.includes(b.dataset.id);b.setAttribute('aria-pressed',on);b.textContent=on?U.dd:U.dl;b.classList.toggle('on',on)})};
  grid.addEventListener('click',e=>{const b=e.target.closest('.lrn');if(!b)return;const id=b.dataset.id;done=done.includes(id)?done.filter(x=>x!==id):[...done,id];sto.s('duas',done);upd()});upd()}
 run()}
/* ---------- level test ---------- */
const lt=$('#level-test');
if(lt){const T=U.T,N=Q.test.length,cats=['qaida','reading','tajweed','arabic'];let st;
 const opts=q=>Array.isArray(q.o)?q.o:q.o[L],qtxt=q=>q.q[L];
 const intro=()=>{lt.innerHTML='';const last=sto.g('lt-last',null),f=E('form','lt-f');f.innerHTML=`<p>${T.intro}</p><label>${T.name}<input name="n" maxlength="60" autocomplete="name"></label><label>${T.age}<input name="a" type="number" min="3" max="99" inputmode="numeric"></label>`;
  const b=E('button','b',T.start);b.type='submit';f.append(b);f.addEventListener('submit',e=>{e.preventDefault();st={i:0,ans:[],ord:Q.test.map(()=>shuf([0,1,2,3])),n:f.n.value.trim(),a:f.a.value.trim()};ask()});lt.append(f);if(last)lt.append(E('p','lt-last',`${U.best}: ${last.s}/${N} — ${T.lvl[last.lv][0]}`))};
 const ask=()=>{lt.innerHTML='';const q=Q.test[st.i],o=opts(q),ord=st.ord[st.i];
  const box=E('div','lt-q');box.append(E('div','lt-bar',`<span style="width:${Math.round(st.i/N*100)}%"></span>`),E('p','qz-n',fmt(T.qn,{n:st.i+1,t:N})+' · '+T.cat[q.cat]));if(q.show)box.append(E('div','qz-show ar-l',q.show));
  const fs=E('fieldset','lt-o'),lg=E('legend','qz-q',qtxt(q));fs.append(lg);
  ord.forEach(k=>{const lb=E('label','lt-opt'),r=E('input');r.type='radio';r.name='o';r.value=k;if(st.ans[st.i]===k)r.checked=true;r.addEventListener('change',()=>{st.ans[st.i]=k;msg.textContent='';nx.disabled=false});lb.append(r,E('span','',o[k]));fs.append(lb)});box.append(fs);
  const msg=E('p','qz-f');msg.setAttribute('role','status');const nav=E('div','lt-nav'),pv=E('button','b o',U.prev),nx=E('button','b',st.i<N-1?U.next:T.see);pv.type=nx.type='button';pv.disabled=st.i==0;nx.disabled=st.ans[st.i]===undefined;
  pv.addEventListener('click',()=>{st.i--;ask()});nx.addEventListener('click',()=>{if(st.ans[st.i]===undefined){msg.textContent=T.pick;return}if(st.i<N-1){st.i++;ask()}else result()});nav.append(pv,nx);box.append(msg,nav);lt.append(box);$('input:checked',fs)?$('input:checked',fs).focus():$('input',fs).focus()};
 const result=()=>{lt.innerHTML='';const by={qaida:0,reading:0,tajweed:0,arabic:0};let tot=0;Q.test.forEach((q,i)=>{if(st.ans[i]===q.a){by[q.cat]++;tot++}});
  const per=tot/N,core=(by.qaida+by.reading)/10;let lv=per<.4?'beginner':core<.5?'practice':per<.65?'elementary':'intermediate';
  const rec={beginner:['qaida'],elementary:['qaida','nazra'],intermediate:['nazra','arabic'],practice:['nazra']}[lv],I=T.lvl[lv];sto.s('lt-last',{s:tot,lv});
  const r=E('div','lt-r');r.append(E('h3','',T.rt),E('p','lt-sc',`${T.sc}: <b>${tot}/${N}</b>`),E('h4','',T.lv),E('p','lt-lv',`<b>${I[0]}</b> — ${I[1]}`),E('h4','',T.bd));
  const ul=E('ul','lt-bd');cats.forEach(c=>ul.append(E('li','',`<span>${T.cat[c]}</span><b>${by[c]}/5</b><i><u style="width:${by[c]*20}%"></u></i>`)));r.append(ul,E('h4','',T.rec),E('p','',I[2]));
  r.append(E('h4','',T.courses),E('ul','lt-c',rec.map(k=>`<li><a href="${Q.courses[k].p}">${Q.courses[k][L]}</a></li>`).join('')),E('p','lt-d',T.disc));
  const txt=['Assalamu Alaikum, I took the Quranic Core free level test.',st.n&&'Name: '+st.n,st.a&&'Age: '+st.a,`Level: ${T.lvl[lv][0]} (${lv})`,`Score: ${tot}/${N}`,cats.map(c=>`${c} ${by[c]}/5`).join(', '),'Language: '+L].filter(Boolean).join('\n');
  const bt=E('div','bt');bt.innerHTML=`<a class="b" href="${Q.wa}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener noreferrer">${T.wa}</a><a class="b gd" href="${Q.cal}" target="_blank" rel="noopener noreferrer">${T.book}</a>`;const rs=E('button','b o',T.again);rs.type='button';rs.addEventListener('click',intro);bt.append(rs);r.append(bt);lt.append(r);r.firstChild.setAttribute('tabindex','-1');r.firstChild.focus()};
 intro()}
/* ---------- time zone converter ---------- */
const tz=$('#tz-app');
if(tz){const Z=U.Z,zs=Q.tz,loc={en:'en-US',ur:'ur-PK',ar:'ar'}[L];
 const parts=(z,t)=>{const p={};new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'}).formatToParts(new Date(t)).forEach(x=>{if(x.type!='literal')p[x.type]=+x.value});return p};
 const off=(z,t)=>{const p=parts(z,t);return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-Math.floor(t/1000)*1000};
 const w2u=(z,y,m,d,h,mi)=>{const w=Date.UTC(y,m-1,d,h,mi);let t=w-off(z,w);t=w-off(z,t);const p=parts(z,t);return {t,ok:p.year==y&&p.month==m&&p.day==d&&p.hour==h&&p.minute==mi}};
 const dayN=p=>Date.UTC(p.year,p.month-1,p.day)/864e5,sign=o=>{const m=Math.round(Math.abs(o)/6e4);return 'UTC'+(o<0?'−':'+')+String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
 let all=[];try{all=Intl.supportedValuesOf('timeZone')}catch(_){all=zs.map(z=>z.id)}
 const mine=Intl.DateTimeFormat().resolvedOptions().timeZone,inList=zs.some(z=>z.id==mine);
 tz.innerHTML=`<div class="tz-f"><label>${Z.from}<select id="tz-s">${zs.map(z=>`<option value="${z.id}">${z[L]}</option>`).join('')}<option value="__o">${Z.other}</option></select></label><label id="tz-ol" hidden>${Z.other}<select id="tz-o">${all.map(z=>`<option>${z}</option>`).join('')}</select></label><label>${Z.date}<input type="date" id="tz-d"></label><label>${Z.time}<input type="time" id="tz-t"></label><button type="button" class="b o" id="tz-n">${Z.now}</button></div><p class="nt" id="tz-m" hidden></p><h2 class="bl-h">${Z.conv}</h2><div class="tz-g" id="tz-g" aria-live="polite"></div>`;
 const S=$('#tz-s'),O=$('#tz-o'),D=$('#tz-d'),Tm=$('#tz-t'),G=$('#tz-g'),M=$('#tz-m');S.value=inList?mine:'Asia/Karachi';
 const src=()=>S.value=='__o'?O.value:S.value;
 const setNow=()=>{const p=parts(src(),Date.now());D.value=`${p.year}-${String(p.month).padStart(2,'0')}-${String(p.day).padStart(2,'0')}`;Tm.value=`${String(p.hour).padStart(2,'0')}:${String(p.minute).padStart(2,'0')}`;run()};
 const run=()=>{$('#tz-ol').hidden=S.value!='__o';M.hidden=true;const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(D.value),h=/^(\d{2}):(\d{2})$/.exec(Tm.value);if(!m||!h){G.innerHTML=`<p>${Z.bad}</p>`;return}
  const z0=src(),r=w2u(z0,+m[1],+m[2],+m[3],+h[1],+h[2]);if(!r.ok){M.textContent=Z.gap;M.hidden=false}const p0=parts(z0,r.t),d0=dayN(p0);
  const list=zs.map(z=>z.id==z0?null:z).filter(Boolean);const rows=[{id:z0,l:(zs.find(z=>z.id==z0)||{[L]:z0})[L],src:1},...list.map(z=>({id:z.id,l:z[L]}))];
  G.innerHTML=rows.map(z=>{const p=parts(z.id,r.t),df=dayN(p)-d0,o=off(z.id,r.t),y=p.year,s=Math.min(off(z.id,Date.UTC(y,0,1)),off(z.id,Date.UTC(y,6,1))),dst=o>s;
   const f=new Intl.DateTimeFormat(loc,{timeZone:z.id,hour:'numeric',minute:'2-digit',hourCycle:L=='en'?'h12':'h23'}).format(new Date(r.t)),dt=new Intl.DateTimeFormat(loc,{timeZone:z.id,weekday:'short',day:'numeric',month:'short',year:'numeric'}).format(new Date(r.t));
   return `<div class="tz-c${z.src?' src':''}"><b>${z.l}</b><span class="tz-t" dir="ltr">${f}</span><span>${dt}</span><small>${df==0?Z.same:df>0?Z.next:Z.prev} · <bdi dir="ltr">${sign(o)}</bdi>${dst?' · '+Z.dst:''}</small></div>`}).join('')};
 [S,O,D,Tm].forEach(e=>e.addEventListener('input',run));$('#tz-n').addEventListener('click',setNow);setNow()}
})();
