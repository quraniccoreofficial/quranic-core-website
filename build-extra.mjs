// Generates the extra sections (Arabic Learning Center, Duas, Resources, Level Test, Time Zone Converter, Blog, Policies).
// Called from build.mjs. Content lives in ./content (JSON / data.mjs); scripts and styles live in ./src.
import {pathToFileURL} from 'url';

export async function buildExtra(c){
const {D,OUT,SITE,M,fix,esc,jl,head,body,write,SM,fs,path}=c;
const J=f=>JSON.parse(fs.readFileSync(path.join(D,f),'utf8'));
const A=await import(pathToFileURL(path.join(D,'content/arabic/data.mjs')).href);
const E=s=>esc(String(s??''));
const md=s=>E(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g,'<a href="$2">$1</a>');
const W='https://wa.me/923719079975',CAL='https://calendly.com/quraniccore-official/30min';
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const sizeOf=f=>{const b=fs.statSync(path.join(D,f)).size;return b>1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB'};
const bcLd=items=>jl({'@type':'BreadcrumbList',itemListElement:items.map((x,i)=>({'@type':'ListItem',position:i+1,name:x[0],item:SITE+x[1]}))});
const bc=items=>`<nav class="bc" aria-label="Breadcrumb"><ol>${items.map((x,i)=>i<items.length-1?`<li><a href="${x[1]}">${E(x[0])}</a></li>`:`<li aria-current="page">${E(x[0])}</li>`).join('')}</ol></nav>`;
const dictTag=d=>d&&Object.keys(d).length?`<script type="application/json" id="qc-dict">${JSON.stringify(d).replace(/</g,'\\u003c')}</script>`:'';
const dataTag=(id,o)=>`<script type="application/json" id="${id}">${JSON.stringify(o).replace(/</g,'\\u003c')}</script>`;
const sc=(...f)=>f.map(x=>`<script src="/assets/${x}" defer></script>`).join('');
// page(path, nav key, title, description, main html, options)
const BD={};
const page=(p,key,title,desc,main,o={})=>{
  if(p.startsWith('/blog'))o={...o,dict:{...BD,...(o.dict||{})}};
  const u=SITE+p;
  const ex=(o.crumbs?bcLd([['Home','/'],...o.crumbs]):'')+(o.ld||'')+(o.noindex?'<meta name="robots" content="noindex,follow">':'')+dictTag(o.dict);
  write(p.slice(1)+'index.html',head(title+' | QURANIC CORE',desc,u,ex,o.og||'website')+body(key,fix(main),o.act||p,{scripts:o.scripts||'',learn:o.learn}));
  if(!o.noindex)SM.push(p);
};
const ph=(h,p)=>M.ph(h,p);
const wrap=(inner,cls='')=>`<section class="w ${cls}"><div class="i2">${inner}</div></section>`;
const tile=(href,h,p,extra='')=>`<a class="card t lk" href="${href}"><h3>${E(h)}</h3><p>${E(p)}</p>${extra}</a>`;
const thumb=(kind,file,alt)=>`<button type="button" class="pb" data-full="/assets/posters/${kind}/${file}" data-title="${E(alt)}" aria-label="View larger: ${E(alt)}"><img src="/assets/thumbs/${kind}/${file}" alt="${E(alt)}" width="360" height="450" loading="lazy" decoding="async"></button>`;
const search=(id,ph,label)=>`<label class="srch" for="${id}"><span class="sr">${E(label)}</span><input id="${id}" type="search" placeholder="${E(ph)}" autocomplete="off" data-search></label>`;
const lnk=(t,h,c='')=>`<a class="b ${c}" href="${h}">${t}</a>`;
const noJs=t=>`<noscript><p class="nt">${E(t)}</p></noscript>`;

// ---------- Arabic Learning Center ----------
const names=J('content/arabic/names.json');
const hasNames=Array.isArray(names.entries)&&names.entries.length>0;
const hub=[['/arabic-learning/alphabet/','Arabic Alphabet','28 letters with names, sounds, picture words, flashcards and a quiz.'],['/arabic-learning/numbers/','Arabic Numbers and Counting','Numerals, number words, pronunciation, a number lookup and practice quizzes.'],['/arabic-learning/vocabulary/','Basic Arabic Words','28 everyday words from the picture cards, with English and Urdu meanings.'],['/duas/','Daily Duas','30 dua posters by category with search, flashcards and downloads.']];
if(hasNames)hub.push(['/arabic-learning/names/','Arabic Names','Arabic spelling, transliteration and verified meanings.']);
hub.push(['/level-test/','Free Level Test','Check your Quran and Arabic level in a few minutes.']);
page('/arabic-learning/','arabic-learning','Arabic Learning Center | Alphabet, Numbers, Words and Duas','Learn the Arabic alphabet, numbers, basic words and daily duas with picture cards, flashcards and quizzes from Quranic Core.',
 ph('ARABIC LEARNING CENTER','Learn the Arabic alphabet, numbers, everyday words and duas with picture cards, flashcards and practice quizzes.')+
 wrap(`${bc([['Home','/'],['Arabic Learning Center','/arabic-learning/']])}<div class="g">${hub.map(h=>tile(h[0],h[1],h[2])).join('')}</div><div id="progress" class="card prog" hidden></div><div class="card cta2"><h2>Learn with a teacher</h2><p>These tools support lessons; they do not replace a teacher. Our Qaida and Basic Arabic courses are taught one-to-one online, and every new student receives a free 30-minute trial class.</p><div class="bt">${M.bt('QAIDA COURSE','#qaida','o')}${M.bt('BASIC ARABIC COURSE','#arabic','o')}${M.cb()}</div></div>`),
 {crumbs:[['Arabic Learning Center','/arabic-learning/']],scripts:sc('learn.js')});

const learnData={alphabet:A.alphabet,rows:A.allNumberRows,large:A.largeNumbers};

// Alphabet
const alphaCard=l=>`<article class="card lc" data-q="${E([l.name,l.translit,l.glyph,l.word,l.wordTr,l.en,l.ur,l.sound].join(' ').toLowerCase())}"><div class="lcp">${thumb('alphabet',l.poster,`Arabic letter ${l.name} (${l.glyph}) picture card: ${l.wordTr}, ${l.en}`)}</div><h3><span lang="ar" class="g1">${l.glyph}</span> ${E(l.name)} <small>${l.n} of 28</small></h3><p class="snd">${E(l.sound)}</p><p class="ex"><span lang="ar">${l.word}</span> · ${E(l.wordTr)} · ${E(l.en)} · <span lang="ur">${l.ur}</span></p></article>`;
page('/arabic-learning/alphabet/','arabic-learning','Arabic Alphabet for Beginners | 28 Letters','Learn all 28 Arabic letters with names, sounds, example words, picture cards, flashcards and a practice quiz.',
 ph('ARABIC ALPHABET','Learn the 28 Arabic letters with names, sounds and picture words.')+
 wrap(`${bc([['Home','/'],['Arabic Learning Center','/arabic-learning/'],['Arabic Alphabet','/arabic-learning/alphabet/']])}
 <div class="card"><h2 class="h2s">Before you start</h2><ul class="ck"><li>Arabic is written and read from right to left.</li><li>Most letters change shape depending on where they sit in a word. The cards below show each letter on its own.</li><li>Six letters (ا د ذ ر ز و) do not join to the letter after them.</li><li>Some sounds have no exact English match. Listen to a teacher for the heavy letters (ص ض ط ظ), the throat letters (ع ح غ خ) and ق.</li></ul></div>
 <div class="tabs" role="group" aria-label="Practice mode"><button type="button" class="b" data-tab="letters" aria-pressed="true">Letters</button><button type="button" class="b o" data-tab="flash" aria-pressed="false">Flashcards</button><button type="button" class="b o" data-tab="quiz" aria-pressed="false">Quiz</button></div>
 <div data-panel="letters">${search('s1','Search letters or words','Search letters')}<p class="cnt" aria-live="polite" data-count></p><div class="g lg28">${A.alphabet.map(alphaCard).join('')}</div><p class="nt" data-empty hidden>No letters match your search.</p></div>
 <div data-panel="flash" hidden><div id="flash"></div></div><div data-panel="quiz" hidden><div id="quiz"></div></div>${noJs('Search, flashcards and quizzes need JavaScript. The letter cards above work without it.')}
 <div class="bt" style="justify-content:center">${M.cb()}</div>`,'learn'),
 {crumbs:[['Arabic Learning Center','/arabic-learning/'],['Arabic Alphabet','/arabic-learning/alphabet/']],learn:true,
  ld:jl({'@type':'LearningResource',name:'Arabic Alphabet for Beginners',description:'The 28 Arabic letters with names, sounds and example words.',inLanguage:['en','ar','ur'],learningResourceType:'Reference and practice',provider:{'@type':'EducationalOrganization',name:'Quranic Core',url:SITE+'/'}}),
  scripts:dataTag('learn-data',{alphabet:A.alphabet})+sc('learn.js')});

// Numbers
const nrow=r=>`<tr data-q="${E([r.n,r.ind,r.tr,r.en,r.ur].join(' ').toLowerCase())}"><td>${r.n}</td><td lang="ar" class="ar-n">${r.ind}</td><td lang="ar" class="ar-w">${r.ar}</td><td>${E(r.tr)}</td><td>${E(/^\d+$/.test(r.en)?'':r.en)}</td><td lang="ur">${E(r.ur)}</td></tr>`;
const tbl=(rows,cap)=>`<div class="tw"><table class="dt2"><caption>${E(cap)}</caption><thead><tr><th scope="col">Digits</th><th scope="col">Arabic-Indic</th><th scope="col">Arabic word</th><th scope="col">Pronunciation</th><th scope="col">English</th><th scope="col">Urdu</th></tr></thead><tbody>${rows.map(nrow).join('')}</tbody></table></div>`;
const R=A.allNumberRows;
const grp=(a,b)=>R.filter(r=>r.n>=a&&r.n<=b);
page('/arabic-learning/numbers/','arabic-learning','Arabic Numbers and Counting 0 to 100','Learn Arabic numerals and number words from 0 to 100 and beyond, with pronunciation, English and Urdu meanings, a number lookup and practice quizzes.',
 ph('ARABIC NUMBERS AND COUNTING','Numerals, number words and pronunciation, with a number lookup and practice quizzes.')+
 wrap(`${bc([['Home','/'],['Arabic Learning Center','/arabic-learning/'],['Arabic Numbers','/arabic-learning/numbers/']])}
 <div class="card"><h2 class="h2s">Three things that are easy to confuse</h2><ul class="ck"><li><strong>Western digits</strong> 0 1 2 3 4 5 6 7 8 9 are used with English and are also common in parts of the Arab world.</li><li><strong>Arabic-Indic digits</strong> <span lang="ar" class="ar-n">٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩</span> are the digits used with Arabic script in much of the Middle East.</li><li><strong>Urdu and Persian digits</strong> <span lang="ur" class="ar-n">۰ ۱ ۲ ۳ ۴ ۵ ۶ ۷ ۸ ۹</span> look like Arabic-Indic digits, but 4, 5 and 6 are written differently (۴ ۵ ۶ instead of ٤ ٥ ٦).</li><li><strong>Number words</strong> such as <span lang="ar">ثَلَاثَة</span> (thalaatha, three) are spelled out in letters. Numbers are written digit by digit from left to right, even inside Arabic text.</li></ul><p class="nt">The words on this page are the masculine counting forms used for simple counting. Arabic number grammar has further rules; your teacher will guide you as you progress.</p></div>
 <div class="tabs" role="group" aria-label="Practice mode"><button type="button" class="b" data-tab="table" aria-pressed="true">Number table</button><button type="button" class="b o" data-tab="lookup" aria-pressed="false">Number lookup</button><button type="button" class="b o" data-tab="quiz" aria-pressed="false">Practice quiz</button><button type="button" class="b o" data-tab="cards" aria-pressed="false">Picture cards</button></div>
 <div data-panel="table">${search('s2','Search by digits or word, e.g. 12 or khamsa','Search numbers')}<p class="cnt" aria-live="polite" data-count></p>
 <details open><summary>0 to 20</summary>${tbl(grp(0,20),'Arabic numbers 0 to 20')}</details>
 <details><summary>21 to 99 (unit + wa + tens)</summary><p class="pad">From 21 to 99 the unit comes first, then <span lang="ar">وَ</span> (wa, "and"), then the tens: <span lang="ar">وَاحِد وَعِشْرُون</span> = 21.</p>${tbl(grp(21,99).filter(r=>true),'Arabic numbers 21 to 99')}</details>
 <details><summary>100 to 900</summary>${tbl(R.filter(r=>r.n>=100),'Arabic hundreds')}</details>
 <details><summary>1,000 to 1,000,000,000</summary><div class="tw"><table class="dt2"><caption>Large numbers</caption><thead><tr><th scope="col">Digits</th><th scope="col">Arabic-Indic</th><th scope="col">Arabic word</th><th scope="col">Pronunciation</th><th scope="col">English</th><th scope="col">Urdu</th></tr></thead><tbody>${A.largeNumbers.map(l=>`<tr data-q="${E([l.n,l.tr,l.en,l.ur].join(' ').toLowerCase())}"><td>${l.n.toLocaleString('en-US')}</td><td lang="ar" class="ar-n">${l.ind}</td><td lang="ar" class="ar-w">${l.ar}</td><td>${E(l.tr)}</td><td>${E(l.en)}</td><td lang="ur">${E(l.ur)}</td></tr>`).join('')}</tbody></table></div></details>
 <p class="nt" data-empty hidden>No numbers match your search.</p></div>
 <div data-panel="lookup" hidden><div id="lookup" class="card"></div></div><div data-panel="quiz" hidden><div id="quiz"></div></div>
 <div data-panel="cards" hidden><div class="g lg28">${A.numberPosters.map(p=>`<div class="card lc">${thumb('numbers',p.file,'Arabic numbers picture card: '+p.title)}<h3>${E(p.title)}</h3></div>`).join('')}</div></div>${noJs('The lookup and quiz need JavaScript. The tables work without it.')}
 <div class="bt" style="justify-content:center">${M.cb()}</div>`),
 {crumbs:[['Arabic Learning Center','/arabic-learning/'],['Arabic Numbers','/arabic-learning/numbers/']],learn:true,
  ld:jl({'@type':'LearningResource',name:'Arabic Numbers and Counting',description:'Arabic numerals and number words from 0 to 100 and beyond.',inLanguage:['en','ar','ur'],provider:{'@type':'EducationalOrganization',name:'Quranic Core',url:SITE+'/'}}),
  scripts:dataTag('learn-data',{rows:A.allNumberRows,large:A.largeNumbers})+sc('learn.js')});

// Vocabulary
page('/arabic-learning/vocabulary/','arabic-learning','Basic Arabic Words for Beginners','28 basic Arabic words from the Quranic Core picture cards with pronunciation, English and Urdu meanings, plus a practice quiz.',
 ph('BASIC ARABIC WORDS','Twenty-eight everyday words, one for each letter of the alphabet.')+
 wrap(`${bc([['Home','/'],['Arabic Learning Center','/arabic-learning/'],['Basic Arabic Words','/arabic-learning/vocabulary/']])}
 <div class="tabs" role="group" aria-label="Practice mode"><button type="button" class="b" data-tab="list" aria-pressed="true">Word list</button><button type="button" class="b o" data-tab="quiz" aria-pressed="false">Practice quiz</button></div>
 <div data-panel="list">${search('s3','Search words','Search words')}<p class="cnt" aria-live="polite" data-count></p><div class="tw"><table class="dt2"><caption>Basic Arabic words</caption><thead><tr><th scope="col">Letter</th><th scope="col">Arabic word</th><th scope="col">Pronunciation</th><th scope="col">English</th><th scope="col">Urdu</th></tr></thead><tbody>${A.alphabet.map(l=>`<tr data-q="${E([l.glyph,l.word,l.wordTr,l.en,l.ur].join(' ').toLowerCase())}"><td lang="ar" class="ar-n">${l.glyph}</td><td lang="ar" class="ar-w">${l.word}</td><td>${E(l.wordTr)}</td><td>${E(l.en)}</td><td lang="ur">${l.ur}</td></tr>`).join('')}</tbody></table></div><p class="nt" data-empty hidden>No words match your search.</p></div>
 <div data-panel="quiz" hidden><div id="quiz"></div></div>${noJs('Search and the quiz need JavaScript. The word list works without it.')}
 <div class="bt" style="justify-content:center">${M.bt('BASIC ARABIC COURSE','#arabic','o')}${M.cb()}</div>`),
 {crumbs:[['Arabic Learning Center','/arabic-learning/'],['Basic Arabic Words','/arabic-learning/vocabulary/']],learn:true,scripts:dataTag('learn-data',{alphabet:A.alphabet})+sc('learn.js')});

// Names (only when the academy supplies names.json entries)
if(hasNames){
 const nd={};const add=(en,ur,ar)=>{nd[en]=[ur,ar]};
 add('Arabic Names',' عربی نام','الأسماء العربية');add('Arabic','عربی','العربية');add('Name','نام','الاسم');add('Meaning','مطلب','المعنى');add('Category','زمرہ','الفئة');add('All','سب','الكل');add('Boys','لڑکے','أولاد');add('Girls','لڑکیاں','بنات');add('Filter','فلٹر','تصفية');add('Browse by letter','حرف کے مطابق دیکھیں','تصفّح حسب الحرف');add('Search names','نام تلاش کریں','ابحث عن اسم');
 add('No names match your search.','آپ کی تلاش سے کوئی نام نہیں ملا۔','لا توجد أسماء مطابقة لبحثك.');add('Arabic names with their meanings in English, Urdu and Arabic.','عربی ناموں کے مطالب انگریزی، اردو اور عربی میں۔','أسماء عربية مع معانيها بالإنجليزية والأردية والعربية.');
 for(const n of names.entries)add(n.meaning,n.meaning_ur||'',n.meaning_ar||'');
 const letters=[...new Set(names.entries.map(n=>n.translit[0].toUpperCase()))].sort();
 page('/arabic-learning/names/','arabic-learning','Arabic Names for Boys and Girls with Meanings','100 Arabic names for boys and girls with Arabic spelling, transliteration and meanings in English, Urdu and Arabic. Search, filter and browse by letter.',
  ph('ARABIC NAMES','Arabic names with their meanings in English, Urdu and Arabic.')+wrap(`${bc([['Home','/'],['Arabic Learning Center','/arabic-learning/'],['Arabic Names','/arabic-learning/names/']])}${search('s4','Search names','Search names').replace('data-search','data-nsearch')}<div class="nfl" role="group" aria-label="Filter"><button type="button" class="ch on" data-g="">All</button><button type="button" class="ch" data-g="Boys">Boys</button><button type="button" class="ch" data-g="Girls">Girls</button></div><div class="nfl" role="group" aria-label="Browse by letter"><button type="button" class="ch on" data-l="">All</button>${letters.map(l=>`<button type="button" class="ch" data-l="${l}" data-no-i18n>${l}</button>`).join('')}</div><p class="cnt" aria-live="polite" data-ncount data-no-i18n></p><div class="tw"><table class="dt2"><caption class="sr">Arabic Names</caption><thead><tr><th scope="col">Arabic</th><th scope="col">Name</th><th scope="col">Meaning</th><th scope="col">Category</th></tr></thead><tbody>${names.entries.map(n=>`<tr data-g="${E(n.category)}" data-l="${n.translit[0].toUpperCase()}" data-nq="${E([n.ar,n.translit,n.meaning,n.meaning_ur,n.meaning_ar].join(' ').toLowerCase())}"><td lang="ar" class="ar-w" data-no-i18n>${E(n.ar)}</td><td data-no-i18n>${E(n.translit)}</td><td>${E(n.meaning)}</td><td>${E(n.category)}</td></tr>`).join('')}</tbody></table></div><p class="nt" data-nempty hidden>No names match your search.</p>`),
  {crumbs:[['Arabic Learning Center','/arabic-learning/'],['Arabic Names','/arabic-learning/names/']],dict:nd,scripts:sc('names.js')});
}

// ---------- Duas ----------
const dcat=Object.fromEntries(A.duaCategories);
const DU=J('content/duas.json');
const dd={};{const a=(en,ur,ar)=>{dd[en]=[ur,ar]};a('Dua cards','دعا کارڈز','بطاقات الأدعية');a('Search dua cards','دعا کارڈز تلاش کریں','ابحث في بطاقات الأدعية');a('Reference','حوالہ','المرجع');a('Arabic','عربی','العربية');a('English','انگریزی','الإنجليزية');a('Urdu','اردو','الأردية');a('No duas match your search.','آپ کی تلاش سے کوئی دعا نہیں ملی۔','لا توجد أدعية مطابقة لبحثك.');for(const c of DU.categories)a(c.en,c.ur,c.ar);for(const d of DU.duas)a(d.title.en,d.title.ur,d.title.ar)}
const DUACARDS=`<div data-panel="cards">${search('s6','Search dua cards','Search dua cards').replace('data-search','data-nsearch')}<div class="nfl" role="group" aria-label="Filter by category"><button type="button" class="ch on" data-g="">All</button>${DU.categories.map(c=>`<button type="button" class="ch" data-g="${c.id}">${E(c.en)}</button>`).join('')}</div><p class="cnt" aria-live="polite" data-ncount data-no-i18n></p><div class="g">${DU.duas.map(d=>`<article class="card dcard" data-g="${d.cat}" data-nq="${E([d.title.en,d.title.ur,d.title.ar,d.en,d.ur,d.arabic,d.ref].join(' ').toLowerCase())}"><h3>${E(d.title.en)}</h3><p class="snd">${E(DU.categories.find(c=>c.id===d.cat).en)}</p><p class="dar" lang="ar" dir="rtl" data-no-i18n>${E(d.arabic)}</p><p class="den" lang="en" dir="ltr" data-no-i18n><strong>English:</strong> ${E(d.en)}</p><p class="dur" lang="ur" dir="rtl" data-no-i18n><strong>اردو:</strong> ${E(d.ur)}</p>${d.ref?`<p class="dref"><span>Reference</span>: <span dir="ltr" data-no-i18n>${E(d.ref)}</span></p>`:''}</article>`).join('')}</div><p class="nt" data-nempty hidden>No duas match your search.</p></div>`;
page('/duas/','duas','Daily Duas | Dua Posters by Category','Daily duas with Arabic text, English and Urdu translation and references in seven categories, plus thirty dua posters, search and flashcards.',
 ph('DAILY DUAS','Thirty dua posters grouped by occasion, with search, flashcards and a downloadable set.')+
 wrap(`${bc([['Home','/'],['Duas','/duas/']])}
 <p class="nt">These posters are learning aids made by Quranic Core. Each one shows the Arabic text, an English translation and the source reference. Please learn the pronunciation from a qualified teacher, and ask a teacher about any question of religious ruling.</p>
 <div class="tabs" role="group" aria-label="Mode"><button type="button" class="b" data-tab="cards" aria-pressed="true">Dua cards</button><button type="button" class="b o" data-tab="posters" aria-pressed="false">Posters</button><button type="button" class="b o" data-tab="flash" aria-pressed="false">Flashcards</button></div>
 ${DUACARDS}
 <div data-panel="posters" hidden>${search('s5','Search duas, e.g. sleeping, travel','Search duas')}<div class="chips" role="group" aria-label="Filter by category"><button type="button" class="chip" data-cat="" aria-pressed="true">All</button>${A.duaCategories.map(c=>`<button type="button" class="chip" data-cat="${c[0]}" aria-pressed="false">${E(c[1])}</button>`).join('')}</div><p class="cnt" aria-live="polite" data-count></p>
 <div class="g lg28">${A.duas.map(d=>`<article class="card lc" data-cat="${d.cat}" data-q="${E((d.title+' '+dcat[d.cat]).toLowerCase())}" data-id="${d.slug}"><div class="lcp">${thumb('duas',d.file,'Dua poster: '+d.title)}</div><h3>${E(d.title)}</h3><p class="snd">${E(dcat[d.cat])}</p><div class="bt sm"><a class="b o" href="/assets/posters/duas/${d.file}" download>Download</a><button type="button" class="b o" data-learned="${d.slug}" aria-pressed="false">Mark as learned</button></div></article>`).join('')}</div><p class="nt" data-empty hidden>No duas match your search.</p></div>
 <div data-panel="flash" hidden><div id="flash"></div></div>${noJs('Search, filters and flashcards need JavaScript. The posters above work without it.')}
 <div class="bt" style="justify-content:center">${M.bt('ARABIC LEARNING CENTER','#arabic-learning','o')}</div>`),
 {crumbs:[['Duas','/duas/']],dict:dd,scripts:dataTag('learn-data',{duas:A.duas,cats:A.duaCategories})+sc('learn.js','names.js'),
  ld:jl({'@type':'LearningResource',name:'Daily Duas poster set',description:'Thirty dua posters with Arabic text, translation and references.',inLanguage:['ar','en'],provider:{'@type':'EducationalOrganization',name:'Quranic Core',url:SITE+'/'}})});

// ---------- Level test ----------
const LT=J('content/level-test.json');
const ltDict={};const addPair=o=>{if(o&&o.en&&(o.ur||o.ar))ltDict[o.en]=[o.ur||'',o.ar||'']};
LT.categories.forEach(x=>{addPair(x.title);addPair(x.intro)});LT.questions.forEach(q=>{addPair(q.q);addPair(q.why);q.opts.forEach(addPair)});LT.levels.forEach(l=>{addPair(l.title);addPair(l.desc)});Object.values(LT.advice).forEach(a=>{addPair(a.low);addPair(a.high)});addPair(LT.disclaimer);
page('/level-test/','level-test','Free Online Quran and Arabic Level Test','Take the free Quranic Core level test: 25 multiple-choice questions on Qaida, Quran reading, Tajweed, Hifz revision and basic Arabic. A teacher reviews and confirms your level.',
 ph('FREE ONLINE LEVEL TEST','Twenty short questions to estimate your starting point in Quran reading, Qaida, Tajweed basics and Arabic basics.')+
 wrap(`${bc([['Home','/'],['Free Level Test','/level-test/']])}<div id="lt" class="card lt"><p>Loading the test…</p></div>${noJs('The level test needs JavaScript. You can also message us on WhatsApp and a teacher will help you find the right course.')}<p class="nt">${E(LT.disclaimer.en)}</p>`),
 {crumbs:[['Free Level Test','/level-test/']],dict:ltDict,scripts:dataTag('lt-data',LT)+sc('leveltest.js'),
  ld:jl({'@type':'Quiz',name:'Quranic Core Free Level Test',description:'A 25-question self-assessment across Qaida, Nazra, Tajweed, Hifz revision and basic Arabic, reviewed by a teacher.',educationalLevel:'Beginner to intermediate',provider:{'@type':'EducationalOrganization',name:'Quranic Core',url:SITE+'/'}})});

// ---------- Time zone converter ----------
page('/time-zone-converter/','timezone','Time Zone Converter for Class Timings','Convert class times between Pakistan, UK, USA, Canada, Australia, Saudi Arabia, UAE and more, with daylight saving handled automatically.',
 ph('TIME ZONE CONVERTER','Pick a date and time in your city and see the matching time around the world, with daylight saving applied automatically.')+
 wrap(`${bc([['Home','/'],['Time Zone Converter','/time-zone-converter/']])}<div id="tz" class="card tzc"><p>Loading the converter…</p></div>${noJs('The converter needs JavaScript. Message us on WhatsApp and we will suggest class times for your country.')}<p class="nt">Class timings are agreed with our team according to student and teacher availability. This tool only helps you compare clock times.</p><div class="bt" style="justify-content:center">${M.cb()}${M.bt('MESSAGE US ON WHATSAPP',W,'o')}</div>`),
 {crumbs:[['Time Zone Converter','/time-zone-converter/']],scripts:sc('tz.js')});

// ---------- Blog ----------
const cats=J('content/blog/categories.json');
const posts=fs.readdirSync(path.join(D,'content/blog')).filter(f=>f.endsWith('.json')&&f!=='categories.json'&&f!=='i18n.json').map(f=>J('content/blog/'+f)).sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title));
const bySlug=Object.fromEntries(posts.map(p=>[p.slug,p]));
const cat=Object.fromEntries(cats.map(x=>[x.slug,x]));
const glyph={'qaida-learning':'ا','quran-reading':'ق','tajweed':'ت','hifz-revision':'ح','arabic-language':'ع','quran-learning-methods':'م'};
const BI=J('content/blog/i18n.json');for(const [en,v] of Object.entries(BI.categories)){BD[en]=v.title;BD[cats.find(c=>c.title===en).description]=v.description}for(const v of Object.values(BI.posts)){BD[v.title_en]=v.title;BD[v.summary_en]=v.summary}
const fmt=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const pcard=(p,big)=>`<article class="card t pcard${big?' big':''}" data-q="${E((p.title+' '+p.summary+' '+cat[p.category].title).toLowerCase())}" data-cat="${p.category}"><a class="pcv c-${p.category}" href="/blog/${p.slug}/" tabindex="-1" aria-hidden="true"><span lang="ar">${glyph[p.category]||'ق'}</span></a><p class="pk"><a href="/blog/category/${p.category}/">${E(cat[p.category].title)}</a> · ${p.readMinutes} min read</p><h3><a href="/blog/${p.slug}/">${E(p.title)}</a></h3><p>${E(p.summary)}</p><a class="more" href="/blog/${p.slug}/">Read article <span aria-hidden="true">→</span></a></article>`;
const catChips=(active)=>`<nav class="chips" aria-label="Blog categories"><a class="chip" href="/blog/" ${!active?'aria-current="page"':''}>All</a>${cats.map(x=>`<a class="chip" href="/blog/category/${x.slug}/" ${active==x.slug?'aria-current="page"':''}>${E(x.title)}</a>`).join('')}</nav>`;
const feat=posts.filter(p=>p.featured);
page('/blog/','blog','Quran and Arabic Learning Blog','Practical guides on learning Quran reading, Qaida, Tajweed, Hifz revision and online Quran classes from the Quranic Core team.',
 ph('QURANIC CORE BLOG','Practical guides on Quran reading, Qaida, Tajweed, Hifz revision and learning online.')+
 wrap(`${bc([['Home','/'],['Blog','/blog/']])}${catChips('')}${search('s7','Search articles','Search articles')}${feat.length?`<h2 class="h2s">Featured</h2><div class="g">${feat.map(p=>pcard(p,true)).join('')}</div>`:''}<h2 class="h2s">All articles</h2><p class="cnt" aria-live="polite" data-count></p><div class="g" data-list>${posts.map(p=>pcard(p)).join('')}</div><p class="nt" data-empty hidden>No articles match your search.</p>`),
 {crumbs:[['Blog','/blog/']],scripts:sc('learn.js'),
  ld:jl({'@type':'Blog',name:'Quranic Core Blog',url:SITE+'/blog/',publisher:{'@type':'EducationalOrganization',name:'Quranic Core',url:SITE+'/'},blogPost:posts.map(p=>({'@type':'BlogPosting',headline:p.title,url:SITE+'/blog/'+p.slug+'/',datePublished:p.date}))})});
page('/blog/post/','blog','Article','Read an article from the Quranic Core blog on learning the Quran, Tajweed, Arabic and Hifz revision online.',ph('ARTICLE','From the Quranic Core blog.')+wrap(`${bc([['Home','/'],['Blog','/blog/']])}<article class="art" data-dynpost><p class="nt">Loading…</p></article>`),{noindex:true,act:'/blog/'});
for(const x of cats){const ps=posts.filter(p=>p.category==x.slug);
 page(`/blog/category/${x.slug}/`,'blog',x.title+' | Blog',x.description,ph(x.title.toUpperCase(),x.description)+wrap(`${bc([['Home','/'],['Blog','/blog/'],[x.title,`/blog/category/${x.slug}/`]])}${catChips(x.slug)}<div class="g">${ps.map(p=>pcard(p)).join('')}</div>`),{crumbs:[['Blog','/blog/'],[x.title,`/blog/category/${x.slug}/`]],act:'/blog/'})}
const courseTitle={nazra:['Nazra Quran','/courses/quran-nazra/'],qaida:['Qaida','/courses/qaida/'],arabic:['Basic Arabic Language','/courses/basic-arabic-learning/'],hifz:['Hifz Revision (Manzil)','/courses/hifz-revision/']};
for(const p of posts){
 const ids=p.sections.map((s,i)=>[slug(s.h)||'s'+i,s.h]);
 const blk=b=>typeof b=='string'?`<p>${md(b)}</p>`:b.ul?`<ul>${b.ul.map(i=>`<li>${md(i)}</li>`).join('')}</ul>`:b.ol?`<ol>${b.ol.map(i=>`<li>${md(i)}</li>`).join('')}</ol>`:b.h3?`<h3>${E(b.h3)}</h3>${b.p?`<p>${md(b.p)}</p>`:''}`:b.note?`<aside class="nt">${md(b.note)}</aside>`:'';
 const rel=(p.related||[]).map(s=>bySlug[s]).filter(Boolean);
 const main=`<article class="art"><header class="ah">${bc([['Home','/'],['Blog','/blog/'],[cat[p.category].title,`/blog/category/${p.category}/`],[p.title,`/blog/${p.slug}/`]])}<p class="pk"><a href="/blog/category/${p.category}/">${E(cat[p.category].title)}</a> · ${p.readMinutes} min read · Updated <time datetime="${p.updated}">${fmt(p.updated)}</time></p><h1>${E(p.title)}</h1><p class="lead">${E(p.summary)}</p></header>
 <nav class="toc card" aria-label="In this article"><b>In this article</b><ol>${ids.map(i=>`<li><a href="#${i[0]}">${E(i[1])}</a></li>`).join('')}${p.faqs?.length?'<li><a href="#faqs">Frequently asked questions</a></li>':''}</ol></nav>
 ${p.sections.map((s,i)=>`<section id="${ids[i][0]}"><h2>${E(s.h)}</h2>${s.blocks.map(blk).join('')}</section>`).join('')}
 ${p.faqs?.length?`<section id="faqs"><h2>Frequently asked questions</h2>${p.faqs.map(f=>`<details><summary>${E(f.q)}</summary><p>${md(f.a)}</p></details>`).join('')}</section>`:''}
 <section class="card next"><h2>Suggested next steps</h2><ul>${(p.courses||[]).map(k=>`<li>Explore the <a href="${courseTitle[k][1]}">${courseTitle[k][0]} course</a>.</li>`).join('')}<li>Check your starting point with the <a href="/level-test/">free level test</a>.</li><li>Practise with the <a href="/arabic-learning/">Arabic Learning Center</a>.</li></ul><div class="bt">${M.cb()}${M.bt('MESSAGE US ON WHATSAPP',W,'o')}</div></section>
 ${p.references?.length?`<section class="refs"><h2>References</h2><ul>${p.references.map(r=>`<li>${E(r.text)}${r.url?` — <a href="${E(r.url)}" target="_blank" rel="noopener noreferrer">source</a>`:''}</li>`).join('')}</ul></section>`:''}
 <p class="nt">This article is general educational guidance. It is not a religious ruling. For questions of ruling, please ask a qualified teacher or scholar.</p></article>
 ${rel.length?wrap(`<h2 class="h2s">Related articles</h2><div class="g">${rel.map(r=>pcard(r)).join('')}</div>`):''}`;
 const art={'@type':'BlogPosting',headline:p.title,description:p.description,datePublished:p.date,dateModified:p.updated,inLanguage:'en',mainEntityOfPage:SITE+'/blog/'+p.slug+'/',image:SITE+'/assets/og-image.jpg',author:{'@type':'Organization',name:'Quranic Core',url:SITE+'/'},publisher:{'@type':'Organization',name:'Quranic Core',logo:{'@type':'ImageObject',url:SITE+'/assets/logo.jpg'}}};
 const faq=p.faqs?.length?jl({'@type':'FAQPage',mainEntity:p.faqs.map(f=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a.replace(/\*\*|\[([^\]]+)\]\([^)]*\)/g,'$1')}}))}):'';
 page(`/blog/${p.slug}/`,'blog',p.title,p.description,main,{crumbs:[['Blog','/blog/'],[cat[p.category].title,`/blog/category/${p.category}/`],[p.title,`/blog/${p.slug}/`]],ld:jl(art)+faq,og:'article',act:'/blog/'});
}

// Portal translations are appended to the global dictionary (existing entries are never overridden)
{const pd2=J('content/portal-i18n.json');
 const target=path.join(OUT,'assets/i18n.js');
 fs.appendFileSync(target,`\n(function(a){var d=window.QC_I18N=window.QC_I18N||{};for(var k in a)if(!(k in d))d[k]=a[k]})(${JSON.stringify(pd2)});\n`);}
// ---------- Portal: login, admission, dashboards ----------
const portal=(p,kind,title,desc,heading,sub,o={})=>page(p,kind,title,desc,`${ph(heading,sub)}<section class="w"><div class="i2"><div id="portal" data-page="${kind}"><noscript><p class="nt">This page needs JavaScript. You can also contact us on WhatsApp.</p></noscript></div></div></section>`,{noindex:o.noindex!==false,scripts:sc('portal.js',...(o.js||[]))});
portal('/login/','login','Login','Log in to your Quranic Core student, parent or admin account.','LOGIN','Student, parent and admin access.');
portal('/forgot-password/','forgot','Forgot Password','Request a password reset link for your Quranic Core account.','FORGOT PASSWORD','We will email you a reset link.');
portal('/reset-password/','reset','Choose a Password','Choose a new password for your Quranic Core account.','CHOOSE A PASSWORD','Use the secure link from your email.');
portal('/student/','student','Student Dashboard','Your Quranic Core courses, schedule, attendance, progress reports and fees.','STUDENT DASHBOARD','Courses, schedule, attendance, reports and fees.',{js:['dash.js']});
portal('/parent/','parent','Parent Dashboard','Your child\'s Quranic Core courses, schedule, attendance, progress reports and fees.','PARENT DASHBOARD','Follow your child\'s learning.',{js:['dash.js']});
portal('/teacher/','teacher','Teacher Dashboard','Quranic Core teacher area: students, classes, attendance, reports, homework and messages.','TEACHER DASHBOARD','Teach, guide and follow up.',{js:['teacher.js']});
portal('/admin/','admin','Admin Dashboard','Quranic Core administration area for authorised academy staff.','ADMIN DASHBOARD','Manage the academy.',{js:['admin.js']});
{
 const PL=[['Student Portal','For students: class schedule, attendance, reports, homework, messages and learning materials.','https://students.quraniccoreofficial.workers.dev/'],['Parent Portal','For parents: follow your child\'s classes, progress reports, fees and messages with the teacher.','https://parents.quraniccoreofficial.workers.dev/'],['Teacher Portal','For teachers: your students, classes, attendance, progress reports and homework.','https://teachers.quraniccoreofficial.workers.dev/'],['Admin Portal','For authorised academy staff only.','https://admin.quraniccoreofficial.workers.dev/']];
 page('/portals/','portals','Portals','Open the Quranic Core student, parent, teacher or admin portal. Accounts are created by the academy after admission is approved.',`${ph('PORTALS','Sign in to your Quranic Core portal.')}<section class="w"><div class="i2"><div class="g">${PL.map(x=>`<article class="card"><h2>${E(x[0])}</h2><p>${E(x[1])}</p><div class="bt"><a class="b" href="${x[2]}" rel="noopener">OPEN ${E(x[0].toUpperCase())}</a></div></article>`).join('')}</div><p class="nt">Accounts are created by the academy after an admission request is approved. You cannot register on your own. <a href="/admission/">Apply for admission</a></p></div></section>`,{act:'/portals/'});
}
portal('/admission/','admission','Apply for Admission | Online Quran Classes','Apply for admission to Quranic Core online Quran and Arabic classes for children and adults. Every request is reviewed by our team.','APPLY FOR ADMISSION','Online classes for children and adults.',{noindex:false});

// ---------- Policies ----------
const PO=J('content/policies.json');
const pd={};const pp=o=>{if(o&&o.en&&(o.ur||o.ar)){pd[o.en]=[o.ur||'',o.ar||''];pd[o.en.toUpperCase()]=[o.ur||'',o.ar||'']}};
pp(PO.banner);const polPath=s=>`/policies/${s}/`;
const keyBySlug={};
for(const pg of PO.pages){pp(pg.title);pp(pg.intro);pg.sections.forEach(s=>{pp(s.h);s.blocks.forEach(b=>{if(b.p)pp(b.p);if(b.owner)pp(b.owner);if(b.ul)b.ul.en.forEach((t,i)=>{pd[t]=[b.ul.ur?.[i]||'',b.ul.ar?.[i]||'']})})})}
const ban=`<div class="card draft" role="note"><strong>Draft</strong> <span>${E(PO.banner.en)}</span></div>`;
const nIdx=PO.pages.some(p=>!p.reviewed);
page('/policies/','policies','Policies and Guidelines','Quranic Core policies: terms, refunds and cancellation, child protection, online classes, attendance, payment, conduct, privacy, cookies and copyright.',
 ph('POLICIES AND GUIDELINES','How online classes at Quranic Core are organised.')+wrap(`${bc([['Home','/'],['Policies','/policies/']])}${nIdx?ban:''}<div class="g">${tile('/privacy-policy/','Privacy Policy','How information submitted through our forms is handled.')}${PO.pages.map(p=>tile(polPath(p.slug),p.title.en,p.intro.en)).join('')}</div>`),
 {crumbs:[['Policies','/policies/']],dict:pd,noindex:nIdx,act:'/policies/'});
for(const pg of PO.pages){
 const rb=b=>b.p?`<p>${E(b.p.en)}</p>`:b.ul?`<ul>${b.ul.en.map(i=>`<li>${E(i)}</li>`).join('')}</ul>`:b.owner?`<aside class="owner" role="note"><strong>Owner review</strong><p>${E(b.owner.en)}</p></aside>`:'';
 page(polPath(pg.slug),'policies',pg.title.en,pg.intro.en.length<50?pg.intro.en+' Policy of the Quranic Core online Quran academy.':pg.intro.en,ph(pg.title.en.toUpperCase(),pg.intro.en)+wrap(`${bc([['Home','/'],['Policies','/policies/'],[pg.title.en,polPath(pg.slug)]])}${pg.reviewed?'':ban}<div class="pv">${pg.sections.map(s=>`<h2>${E(s.h.en)}</h2>${s.blocks.map(rb).join('')}`).join('')}</div>`),
  {crumbs:[['Policies','/policies/'],[pg.title.en,polPath(pg.slug)]],dict:pd,noindex:!pg.reviewed,act:'/policies/'});
}
console.log(`Extra pages: ${posts.length} articles, ${PO.pages.length} policy pages (${PO.pages.filter(p=>!p.reviewed).length} unreviewed/noindex), names ${hasNames?'on':'off (no entries in content/arabic/names.json)'}`);
}
