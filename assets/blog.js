(()=>{const g=document.getElementById('bl-grid');
if(g){const q=document.getElementById('bl-q'),m=document.getElementById('bl-more'),n=document.getElementById('bl-none'),cs=[...g.children],P=9;let shown=P;
const norm=s=>s.toLowerCase().normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/\s+/g,' ').trim();
const run=()=>{const v=norm(q?q.value:'');let vis=0,hit=0;cs.forEach(c=>{const ok=!v||c.dataset.t.includes(v);if(ok){hit++;c.hidden=vis>=shown;if(!c.hidden)vis++}else c.hidden=true});n.hidden=hit>0;m.hidden=hit<=shown};
if(q)q.addEventListener('input',()=>{shown=P;run()});m.addEventListener('click',()=>{shown+=P;run()});run()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-copy]');if(b&&navigator.clipboard)navigator.clipboard.writeText(location.href.split('#')[0]).then(()=>{const o=b.textContent;b.textContent=b.dataset.done;setTimeout(()=>{b.textContent=o},1800)})})})();
