// SEO / structure checks on the built site: unique titles + descriptions, canonical == URL, sitemap integrity, noindex handling, JSON-LD validity, alt text.
import fs from 'fs';import path from 'path';
const ROOT=process.argv[2]||'website';let fails=0,ok=0;const ck=(n,c,i='')=>{if(c)ok++;else{fails++;console.log('FAIL',n,i)}};
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const pages=walk(ROOT).filter(f=>f.endsWith('index.html')||f.endsWith('404.html'));
const sm=fs.readFileSync(path.join(ROOT,'sitemap.xml'),'utf8');const smUrls=[...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const titles=new Map(),descs=new Map(),canon=new Map();let noindex=0;
for(const f of pages){
  const h=fs.readFileSync(f,'utf8');const rel='/'+path.relative(ROOT,f).replace(/index\.html$/,'').replace(/\\/g,'/');
  const t=(h.match(/<title>([^<]*)<\/title>/)||[])[1],d=(h.match(/<meta name="description" content="([^"]*)"/)||[])[1],c=(h.match(/<link rel="canonical" href="([^"]*)"/)||[])[1];
  const ni=/<meta name="robots" content="[^"]*noindex/.test(h);if(ni)noindex++;
  ck('title '+rel,t&&t.length>10&&t.length<=90,t);ck('description '+rel,d&&d.length>=50&&d.length<=200,d&&d.length);
  if(!rel.includes('404')){ck('canonical '+rel,c&&c.endsWith(rel),c);ck('og:url '+rel,h.includes('property="og:url"'));ck('og:image '+rel,h.includes('property="og:image"'));
    (titles.get(t)||titles.set(t,[]).get(t)).push(rel);(descs.get(d)||descs.set(d,[]).get(d)).push(rel);(canon.get(c)||canon.set(c,[]).get(c)).push(rel);
    ck('sitemap lists '+rel,ni?!smUrls.some(u=>u.endsWith(rel)):smUrls.some(u=>u.endsWith(rel)),ni?'noindex page listed':'indexable page missing from sitemap')}
  ck('html lang '+rel,/<html lang="en"/.test(h));ck('viewport '+rel,h.includes('name="viewport"'));
  for(const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){try{JSON.parse(m[1]);ok++}catch(e){ck('json-ld parses '+rel,false,e.message)}}
  for(const m of h.matchAll(/<img\b[^>]*>/g)){ck('img alt '+rel,/\balt="/.test(m[0]),m[0].slice(0,80));ck('img dims '+rel,/\bwidth="/.test(m[0])&&/\bheight="/.test(m[0]),m[0].slice(0,80))}
  ck('single h1 '+rel,(h.match(/<h1\b/g)||[]).length===1);
}
for(const [m,x] of [['title',titles],['description',descs],['canonical',canon]])for(const [k,v] of x)ck('unique '+m,v.length===1,v.join(', '));
for(const u of smUrls){const p=path.join(ROOT,new URL(u).pathname,'index.html');ck('sitemap url exists '+u,fs.existsSync(p))}
ck('robots.txt has sitemap',/Sitemap:\s*https?:\/\//.test(fs.readFileSync(path.join(ROOT,'robots.txt'),'utf8')));
console.log(`noindex pages: ${noindex}; sitemap urls: ${smUrls.length}\nPASSED ${ok} FAILED ${fails}`);process.exit(fails?1:0);
