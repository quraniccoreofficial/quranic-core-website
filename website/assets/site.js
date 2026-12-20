const W='https://wa.me/923719079975',$=s=>document.querySelector(s),RM=matchMedia('(prefers-reduced-motion:reduce)').matches;let raf,mx=0,cur;
function scene(tries=0){const st=$('.stage');if(!st||RM)return;if(!window.THREE){if(tries<40)setTimeout(()=>scene(tries+1),150);return}
try{const T=THREE,cv=document.createElement('canvas');if(!cv.getContext('webgl'))return;const r=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,1.5));
const s=new T.Scene(),c=new T.PerspectiveCamera(35,1,.1,50);c.position.set(0,1.5,10);c.lookAt(0,0,0);s.add(new T.AmbientLight(0xffffff,.9));const l=new T.DirectionalLight(0xffffff,.8);l.position.set(4,6,6);s.add(l);
const g=new T.Group(),bk=new T.Group();s.add(g);g.add(bk);bk.rotation.x=1;bk.position.set(0,-1.8,0);
const M=(k,m=.05)=>new T.MeshStandardMaterial({color:k,roughness:.55,metalness:m}),B=(w,h,d,k,X,Y,Z,rz=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),M(k));m.position.set(X,Y,Z);m.rotation.z=rz;bk.add(m)};
B(3.2,.14,2.6,0x9a6a38,0,0,0);B(3.3,.08,2.2,0x0f6fd0,0,.12,0);B(1.5,.06,2,0xffffff,-.76,.2,0,-.07);B(1.5,.06,2,0xffffff,.76,.2,0,.07);
for(let i=0;i<5;i++)[-1,1].forEach(d=>B(1.1,.01,.04,0x4fb3f0,d*.76,.25,-.7+i*.35,d*.07));
const base=new T.Mesh(new T.BoxGeometry(3.2,.14,2.4),M(0x7a5128));base.position.set(0,-2.9,.4);g.add(base);
const stars=[];for(let i=0;i<8;i++){const m=new T.Mesh(new T.OctahedronGeometry(.16),M(i%2?0x4fb3f0:0xffffff,.3));const a=i/8*Math.PI*2;m.position.set(Math.cos(a)*2.6,1+Math.sin(a)*1.6,.5);m.userData.a=i;stars.push(m);g.add(m)}
st.appendChild(cv);st.classList.add('gl');const fit=()=>{const w=st.clientWidth,h=st.clientHeight;r.setSize(w,h,false);c.aspect=w/h;c.updateProjectionMatrix()};fit();addEventListener('resize',fit);
const loop=t=>{if(!document.body.contains(cv)){r.dispose();return}t/=1000;g.rotation.y=Math.sin(t*.4)*.12+mx*.2;stars.forEach(m=>{m.position.y+=Math.sin(t+m.userData.a)*.002;m.rotation.y=t*.5});r.render(s,c);raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop)}catch(e){}}
document.addEventListener('pointermove',e=>{if(RM||e.pointerType=='touch')return;mx=e.clientX/innerWidth-.5;const t=e.target.closest&&e.target.closest('.t');if(cur&&cur!==t){cur.style.removeProperty('--x');cur.style.removeProperty('--y')}cur=t;if(t){const b=t.getBoundingClientRect();t.style.setProperty('--y',((e.clientX-b.left)/b.width-.5)*10+'deg');t.style.setProperty('--x',(.5-(e.clientY-b.top)/b.height)*10+'deg')}const st=$('.stage');if(st){st.style.setProperty('--px',mx*2);st.style.setProperty('--py',(e.clientY/innerHeight-.5)*2)}});
function cw(f,er){if(window.Calendly)return f();let sc=document.getElementById('cw');if(!sc){sc=document.createElement('script');sc.id='cw';sc.src='https://assets.calendly.com/assets/external/widget.js';sc.async=true;sc.addEventListener('error',()=>sc.remove());document.head.appendChild(sc)}sc.addEventListener('load',f);if(er)sc.addEventListener('error',er)}
function cwcss(){if(!document.getElementById('cwc')){const l=document.createElement('link');l.id='cwc';l.rel='stylesheet';l.href='https://assets.calendly.com/assets/external/widget.css';document.head.appendChild(l)}}
function cal(){const w=document.querySelector('.calendly-inline-widget');if(!w)return;cw(()=>{if(!w.querySelector('iframe'))window.Calendly.initInlineWidget({url:w.dataset.url,parentElement:w})})}
/* Every "Book Free Trial" button (links to the Calendly URL) opens the Calendly popup; if Calendly cannot load, the link opens in a new tab as before. */
const cbk=e=>e.target.closest&&e.target.closest('a[href^="https://calendly.com/quraniccore-official/30min"]:not([data-new])');
['pointerover','focusin','touchstart'].forEach(v=>document.addEventListener(v,e=>{if(cbk(e)){cwcss();cw(()=>{})}},{passive:true}));
document.addEventListener('click',e=>{const a=cbk(e);if(!a||e.button||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();if(cbk.pend)return;cbk.pend=true;cwcss();cw(()=>{cbk.pend=false;window.Calendly.initPopupWidget({url:a.href})},()=>{cbk.pend=false;window.open(a.href,'_blank','noopener')})});
const tbl=()=>{const b=$('#th');if(b)b.setAttribute('aria-label',document.documentElement.dataset.theme=='dark'?'Switch to light mode':'Switch to dark mode')};tbl();
const cd=()=>document.querySelectorAll('.dd.open').forEach(p=>{p.classList.remove('open');p.firstElementChild.setAttribute('aria-expanded',false)});
document.addEventListener('click',e=>{const t=e.target.closest('#th'),d=e.target.closest('.dt');
if(t){const h=document.documentElement,n=h.dataset.theme=='dark'?'light':'dark';h.classList.add('tx');h.dataset.theme=n;try{localStorage.setItem('qc-theme',n)}catch(_){}tbl();setTimeout(()=>h.classList.remove('tx'),450);return}
if(d){const p=d.parentElement,o=!p.classList.contains('open');cd();p.classList.toggle('open',o);d.setAttribute('aria-expanded',o);return}
document.querySelectorAll('.dd.open').forEach(p=>{if(!p.contains(e.target))cd()})});
document.addEventListener('keydown',e=>{if(e.key=='Escape'){const o=document.querySelector('.dd.open');if(o){const b=o.firstElementChild;cd();b.focus()}}});

const mb=$('#mb'),mn=$('#mn');mb.onclick=()=>{const o=mn.classList.toggle('open');mb.setAttribute('aria-expanded',o)};const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('v');io.unobserve(e.target)}}),{threshold:.06});document.querySelectorAll('.r').forEach(e=>io.observe(e));cal();scene();
