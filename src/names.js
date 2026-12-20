(function(){
  var rows=[].slice.call(document.querySelectorAll('[data-nq]')),q=document.querySelector('[data-nsearch]'),
      cnt=document.querySelector('[data-ncount]'),empty=document.querySelector('[data-nempty]'),g='',l='';
  function norm(s){return String(s||'').toLowerCase()}
  function run(){
    var t=norm(q&&q.value).trim(),n=0;
    rows.forEach(function(r){
      var ok=(!g||r.dataset.g===g)&&(!l||r.dataset.l===l)&&(!t||r.dataset.nq.indexOf(t)>-1);
      r.hidden=!ok;if(ok)n++;
    });
    if(cnt)cnt.textContent=n+' / '+rows.length;
    if(empty)empty.hidden=n>0;
  }
  function wire(attr){
    [].slice.call(document.querySelectorAll('button[data-'+attr+']')).forEach(function(b){
      b.addEventListener('click',function(){
        [].slice.call(document.querySelectorAll('button[data-'+attr+']')).forEach(function(x){x.classList.remove('on');x.setAttribute('aria-pressed','false')});
        b.classList.add('on');b.setAttribute('aria-pressed','true');
        if(attr==='g')g=b.dataset.g;else l=b.dataset.l;run();
      });
    });
  }
  wire('g');wire('l');
  if(q)q.addEventListener('input',run);
  run();
})();
