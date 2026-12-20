/* Public overlay: applies content that the admin manages (social links, banners, language wording,
   extra Arabic names and duas) on top of the static pages. Every step fails silently, so the static site always works. */
(function(){
  'use strict';
  var doc=document;
  function get(type){
    return fetch('/api/public/content?type='+type,{credentials:'omit'}).then(function(r){return r.ok?r.json():{items:[]}}).then(function(j){return j.items||[]}).catch(function(){return[]});
  }
  function okUrl(u){return typeof u==='string'&&/^https:\/\/[^\s"'<>]+$/.test(u)}
  function el(tag,attrs,text){var e=doc.createElement(tag);for(var k in(attrs||{}))e.setAttribute(k,attrs[k]);if(text!=null)e.textContent=text;return e}
  window.QC_OV=window.QC_OV||{};
  // 1) social links (admin setting "social"); the built-in links stay as the defaults
  get('setting').then(function(items){
    var s=items.filter(function(i){return i.slug==='social'})[0];if(!s)return;
    var map=[['facebook','facebook.com'],['instagram','instagram.com'],['whatsapp_channel','whatsapp.com/channel']];
    map.forEach(function(m){
      var url=s[m[0]];if(!okUrl(url))return;
      [].slice.call(doc.querySelectorAll('a[href]')).forEach(function(a){if(a.href.indexOf(m[1])>-1&&a.href!==url)a.setAttribute('href',url)});
    });
    var th=items.filter(function(i){return i.slug==='theme'})[0];
    if(th&&(th.default_theme==='light'||th.default_theme==='dark')){try{if(!localStorage.getItem('qc-theme'))doc.documentElement.setAttribute('data-theme',th.default_theme)}catch(e){}}
  });
  // 2) wording overrides for Urdu / Arabic
  get('lang').then(function(items){
    items.forEach(function(i){if(i.en)window.QC_OV[String(i.en).replace(/\s+/g,' ').trim()]=[i.ur||'',i.ar||'']});
    if(items.length)doc.dispatchEvent(new CustomEvent('qc:lang'));
  });
  // 3) banners (shown as a slim notice under the header)
  get('banner').then(function(items){
    if(!items.length)return;var b=items[0],main=doc.getElementById('app');if(!main||!b.text)return;
    var d=el('div',{class:'card ovbanner',role:'note'});
    var inner=b.link&&okUrl(b.link)?el('a',{href:b.link},b.text):el('span',{},b.text);
    d.appendChild(inner);main.insertBefore(d,main.firstChild);
    window.QC_OV[b.text]=[b.text_ur||'',b.text_ar||''];
  });
  // 4) extra Arabic names
  var tb=doc.querySelector('table.dt2 tbody tr[data-nq]');
  if(tb){tb=tb.parentNode;get('name').then(function(items){
    items.forEach(function(n){
      if(!n.arabic||!n.translit)return;
      var g=n.gender==='girl'?'Girls':n.gender==='boy'?'Boys':'';
      var tr=el('tr',{'data-g':g,'data-l':String(n.translit)[0].toUpperCase(),'data-nq':[n.arabic,n.translit,n.meaning_en,n.meaning_ur].join(' ').toLowerCase()});
      var a=el('td',{lang:'ar',class:'ar-w','data-no-i18n':''},n.arabic),t=el('td',{'data-no-i18n':''},n.translit),m=el('td',{},n.meaning_en||''),c=el('td',{},g);
      [a,t,m,c].forEach(function(x){tr.appendChild(x)});tb.appendChild(tr);
      if(n.meaning_en)window.QC_OV[String(n.meaning_en).replace(/\s+/g,' ').trim()]=[n.meaning_ur||'',''];
    });
    if(items.length)doc.querySelector('[data-nsearch]')&&doc.querySelector('[data-nsearch]').dispatchEvent(new Event('input'));
  })}
  // 5) extra duas
  var grid=doc.querySelector('[data-panel=cards] .g');
  if(grid){get('dua').then(function(items){
    items.forEach(function(d){
      if(!d.arabic)return;
      var art=el('article',{class:'card dcard','data-g':d.category||'','data-nq':[d.title,d.arabic,d.translation_en,d.translation_ur].join(' ').toLowerCase()});
      art.appendChild(el('h3',{},d.title||''));
      art.appendChild(el('p',{class:'dar',lang:'ar',dir:'rtl','data-no-i18n':''},d.arabic));
      art.appendChild(el('p',{class:'den',lang:'en',dir:'ltr','data-no-i18n':''},'English: '+(d.translation_en||'')));
      art.appendChild(el('p',{class:'dur',lang:'ur',dir:'rtl','data-no-i18n':''},'اردو: '+(d.translation_ur||'')));
      if(d.source)art.appendChild(el('p',{class:'dref','data-no-i18n':''},'Reference: '+d.source));
      grid.appendChild(art);
    });
  })}

  // 6) admin-written blog articles and policy texts
  function lang(){var l=doc.documentElement.getAttribute('lang');return l==='ur'||l==='ar'?l:'en'}
  function pick(o,k){var l=lang();return (l!=='en'&&o[k+'_'+(l==='ur'?'ur':'ar')])||o[k]||''}
  function paras(text){
    var f=doc.createDocumentFragment(),ul=null;
    String(text||'').split(/\n\s*\n/).forEach(function(blk){
      blk=blk.trim();if(!blk)return;
      if(/^##\s+/.test(blk)){f.appendChild(el('h2',{},blk.replace(/^##\s+/,'')));return}
      var lines=blk.split('\n');
      if(lines.every(function(x){return /^[-*]\s+/.test(x)})){ul=el('ul');lines.forEach(function(x){ul.appendChild(el('li',{},x.replace(/^[-*]\s+/,'')))});f.appendChild(ul);return}
      f.appendChild(el('p',{},lines.join(' ')));
    });
    return f;
  }
  var pv=doc.querySelector('.pv');
  if(pv){var m=location.pathname.match(/^\/policies\/([^\/]+)\/?$/);
    if(m)get('policy').then(function(items){
      var it=items.filter(function(i){return i.slug===m[1]&&i.body})[0];if(!it)return;
      function draw(){while(pv.firstChild)pv.removeChild(pv.firstChild);pv.setAttribute('data-no-i18n','');pv.appendChild(paras(pick(it,'body')));var h1=doc.querySelector('.ph h1');if(h1&&pick(it,'title'))h1.textContent=pick(it,'title')}
      draw();doc.addEventListener('qc:lang',draw);
    });
  }
  var list=doc.querySelector('[data-list]');
  if(list&&location.pathname==='/blog/')get('blogpost').then(function(items){
    items.forEach(function(p){
      if(!p.title||!p.body)return;
      var a=el('article',{class:'card t pcard','data-cat':p.category||'','data-q':[p.title,p.excerpt,p.category].join(' ').toLowerCase()});
      a.appendChild(el('p',{class:'pk'},(p.category||'Blog')));
      var h=el('h3'),l=el('a',{href:'/blog/post/?s='+encodeURIComponent(p.slug)},p.title);h.appendChild(l);a.appendChild(h);
      if(p.excerpt)a.appendChild(el('p',{},p.excerpt));
      var mo=el('a',{class:'more',href:'/blog/post/?s='+encodeURIComponent(p.slug)},'Read article →');a.appendChild(mo);
      list.insertBefore(a,list.firstChild);
    });
  });
  var dyn=doc.querySelector('[data-dynpost]');
  if(dyn){var sl=new URLSearchParams(location.search).get('s')||'';
    get('blogpost').then(function(items){
      var p=items.filter(function(i){return i.slug===sl&&i.body})[0];
      function draw(){
        while(dyn.firstChild)dyn.removeChild(dyn.firstChild);
        if(!p){dyn.appendChild(el('p',{class:'nt'},'This article could not be found.'));dyn.appendChild(el('a',{href:'/blog/'},'Back to the blog'));return}
        dyn.setAttribute('data-no-i18n','');
        var hd=el('header',{class:'ah'});hd.appendChild(el('p',{class:'pk'},p.category||'Blog'));hd.appendChild(el('h1',{},pick(p,'title')));
        if(pick(p,'excerpt'))hd.appendChild(el('p',{class:'lead'},pick(p,'excerpt')));
        dyn.appendChild(hd);dyn.appendChild(paras(pick(p,'body')));
        var nx=el('section',{class:'card next'});nx.appendChild(el('p',{},'Check your starting point with the '));
        var a=el('a',{href:'/level-test/'},'free level test');nx.firstChild.appendChild(a);nx.firstChild.appendChild(doc.createTextNode('.'));dyn.appendChild(nx);
        doc.title=pick(p,'title')+' | QURANIC CORE';
      }
      draw();doc.addEventListener('qc:lang',draw);
    });
  }
})();
