/* Quranic Core — Time Zone Converter. Uses IANA zone ids and the browser's Intl API, so daylight saving is applied automatically. */
(function(){
'use strict';
// [IANA id, label, region]
var ZONES=[
['Asia/Karachi','Pakistan (Karachi, Lahore, Islamabad)','Pakistan'],
['Europe/London','United Kingdom (London)','United Kingdom'],
['America/New_York','USA — Eastern (New York)','USA'],['America/Chicago','USA — Central (Chicago)','USA'],['America/Denver','USA — Mountain (Denver)','USA'],['America/Los_Angeles','USA — Pacific (Los Angeles)','USA'],
['America/Toronto','Canada — Eastern (Toronto)','Canada'],['America/Vancouver','Canada — Pacific (Vancouver)','Canada'],
['Australia/Sydney','Australia — Sydney','Australia'],['Australia/Perth','Australia — Perth','Australia'],
['Asia/Riyadh','Saudi Arabia (Riyadh)','Saudi Arabia'],['Asia/Dubai','United Arab Emirates (Dubai)','UAE'],
['Asia/Qatar','Qatar (Doha)','Other'],['Asia/Kuwait','Kuwait','Other'],['Asia/Muscat','Oman (Muscat)','Other'],['Asia/Bahrain','Bahrain','Other'],
['Asia/Kolkata','India (Kolkata)','Other'],['Asia/Dhaka','Bangladesh (Dhaka)','Other'],['Asia/Kuala_Lumpur','Malaysia (Kuala Lumpur)','Other'],['Asia/Singapore','Singapore','Other'],['Asia/Jakarta','Indonesia (Jakarta)','Other'],
['Europe/Istanbul','Türkiye (Istanbul)','Other'],['Africa/Cairo','Egypt (Cairo)','Other'],['Africa/Johannesburg','South Africa (Johannesburg)','Other'],['Africa/Lagos','Nigeria (Lagos)','Other'],
['Europe/Berlin','Germany (Berlin)','Other'],['Europe/Paris','France (Paris)','Other'],['Europe/Dublin','Ireland (Dublin)','Other'],['Pacific/Auckland','New Zealand (Auckland)','Other']];
var DEFAULTS=['Asia/Karachi','Europe/London','America/New_York','America/Chicago','America/Los_Angeles','America/Toronto','Australia/Sydney','Asia/Riyadh','Asia/Dubai'];

function offsetMs(ts,tz){
  var f=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'});
  var p={};f.formatToParts(new Date(ts)).forEach(function(x){p[x.type]=x.value});
  return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute,+p.second)-Math.floor(ts/1000)*1000;
}
// Wall-clock time in a zone -> UTC milliseconds. Returns {ts, exists}. "exists" is false when clocks skip that time.
function zonedToUtc(y,m,d,h,mi,tz){
  var guess=Date.UTC(y,m-1,d,h,mi),ts=guess-offsetMs(guess,tz);
  ts=guess-offsetMs(ts,tz);
  var back=new Date(ts+offsetMs(ts,tz));
  var exists=back.getUTCHours()===h&&back.getUTCMinutes()===mi&&back.getUTCDate()===d;
  return {ts:ts,exists:exists};
}
function isDst(ts,tz){
  var y=new Date(ts).getUTCFullYear(),a=offsetMs(Date.UTC(y,0,1),tz),b=offsetMs(Date.UTC(y,6,1),tz);
  return a!==b&&offsetMs(ts,tz)===Math.max(a,b);
}
function ymd(ts,tz){var p={};new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date(ts)).forEach(function(x){p[x.type]=x.value});return Date.UTC(+p.year,+p.month-1,+p.day)/86400000}
window.QCTZ={ZONES:ZONES,offsetMs:offsetMs,zonedToUtc:zonedToUtc,isDst:isDst,ymd:ymd};

document.addEventListener('DOMContentLoaded',function(){
  var root=document.getElementById('tz');if(!root||!window.QC)return;
  var QC=window.QC,t=QC.t;
  var h=function(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};
  var ids=ZONES.map(function(z){return z[0]});
  var src=QC.get('qc-tz-src');if(ids.indexOf(src)<0){var guess='';try{guess=Intl.DateTimeFormat().resolvedOptions().timeZone}catch(e){}src=ids.indexOf(guess)>-1?guess:'Asia/Karachi'}
  var sel=QC.json('qc-tz-sel',DEFAULTS).filter(function(x){return ids.indexOf(x)>-1});if(!sel.length)sel=DEFAULTS.slice();
  var pad=function(n){return String(n).padStart(2,'0')};
  function nowIn(tz){var ts=Date.now(),o=offsetMs(ts,tz),d=new Date(ts+o);return {date:d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate()),time:pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())}}
  var cur=nowIn(src);var state={date:cur.date,time:cur.time};
  function loc(){return QC.lang==='ur'?'ur-PK-u-nu-latn':QC.lang==='ar'?'ar-u-nu-latn':'en-GB'}
  function opts(sel1){return ZONES.map(function(z){return '<option value="'+z[0]+'"'+(z[0]===sel1?' selected':'')+'>'+h(t(z[1]))+'</option>'}).join('')}
  function draw(keepFocus){
    var a=state.date.split('-').map(Number),b=state.time.split(':').map(Number);
    var valid=a.length===3&&b.length===2&&!a.concat(b).some(isNaN);
    var res=valid?zonedToUtc(a[0],a[1],a[2],b[0],b[1],src):null;
    var srcDay=valid?ymd(res.ts,src):0;
    var rows=valid?sel.map(function(id){
      var z=ZONES.filter(function(x){return x[0]===id})[0],fT=new Intl.DateTimeFormat(loc(),{timeZone:id,hour:'2-digit',minute:'2-digit',hourCycle:'h12'}).format(new Date(res.ts)),
      fD=new Intl.DateTimeFormat(loc(),{timeZone:id,weekday:'short',day:'numeric',month:'short',year:'numeric'}).format(new Date(res.ts)),
      off=new Intl.DateTimeFormat('en-US',{timeZone:id,timeZoneName:'shortOffset'}).formatToParts(new Date(res.ts)).filter(function(x){return x.type==='timeZoneName'})[0].value,
      diff=ymd(res.ts,id)-srcDay,dst=isDst(res.ts,id);
      return '<tr'+(id===src?' class="hl"':'')+'><th scope="row">'+h(t(z[1]))+'</th><td>'+h(fT)+'</td><td>'+h(fD)+(diff?'<span class="dd2">'+h(diff>0?t('Next day'):t('Previous day'))+'</span>':'')+'</td><td>'+h(off.replace('GMT','UTC'))+(dst?'<span class="dd2">'+h(t('Daylight saving'))+'</span>':'')+'</td><td><button type="button" class="rm" data-rm="'+id+'" aria-label="'+h(t('Remove'))+' '+h(t(z[1]))+'">✕</button></td></tr>';
    }).join(''):'';
    var avail=ZONES.filter(function(z){return sel.indexOf(z[0])<0});
    root.innerHTML='<div class="tzg"><div><label for="tzs">'+h(t('Your city or time zone'))+'</label><select id="tzs">'+opts(src)+'</select></div><div><label for="tzd">'+h(t('Date'))+'</label><input id="tzd" type="date" value="'+h(state.date)+'"></div><div><label for="tzt">'+h(t('Time'))+'</label><input id="tzt" type="time" value="'+h(state.time)+'"></div></div>'
     +'<div class="bt"><button type="button" class="b o" data-now>'+h(t('Use the current time'))+'</button></div>'
     +(valid?(res.exists?'':'<p class="nt" role="alert">'+h(t('That time does not exist on that date in the selected time zone because the clocks move forward. The nearest valid time is shown.'))+'</p>')+'<div class="tw"><table class="tzr dt2" style="min-width:560px"><caption>'+h(t('Converted times'))+'</caption><thead><tr><th scope="col">'+h(t('Place'))+'</th><th scope="col">'+h(t('Time'))+'</th><th scope="col">'+h(t('Date'))+'</th><th scope="col">'+h(t('UTC offset'))+'</th><th scope="col"><span class="sr">'+h(t('Remove'))+'</span></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p class="nt" role="alert">'+h(t('Please choose a valid date and time.'))+'</p>')
     +(avail.length?'<div class="tzg" style="margin-top:14px;align-items:end"><div><label for="tza">'+h(t('Add another time zone'))+'</label><select id="tza">'+avail.map(function(z){return '<option value="'+z[0]+'">'+h(t(z[1]))+'</option>'}).join('')+'</select></div><div><button type="button" class="b o" data-add>'+h(t('Add'))+'</button></div></div>':'')
     +'<p class="cnt" style="margin-top:14px">'+h(t('Times use the official time zone rules of each place, including daylight saving changes on the chosen date.'))+'</p>';
    if(keepFocus){var f=root.querySelector(keepFocus);if(f)f.focus()}
  }
  root.addEventListener('change',function(e){
    if(e.target.id==='tzs'){var old=src;src=e.target.value;QC.set('qc-tz-src',src);if(sel.indexOf(src)<0&&false)sel.push(src);draw('#tzs')}
    else if(e.target.id==='tzd'){state.date=e.target.value;draw('#tzd')}
    else if(e.target.id==='tzt'){state.time=e.target.value;draw('#tzt')}
  });
  root.addEventListener('input',function(e){if(e.target.id==='tzd'||e.target.id==='tzt'){if(e.target.value){state[e.target.id==='tzd'?'date':'time']=e.target.value;var pos=e.target.id;draw('#'+pos)}}});
  root.addEventListener('click',function(e){
    if(e.target.closest('[data-now]')){var n=nowIn(src);state.date=n.date;state.time=n.time;draw('[data-now]');return}
    var r=e.target.closest('[data-rm]');if(r){sel=sel.filter(function(x){return x!==r.dataset.rm});QC.save('qc-tz-sel',sel);draw();return}
    if(e.target.closest('[data-add]')){var v=root.querySelector('#tza').value;if(v&&sel.indexOf(v)<0){sel.push(v);QC.save('qc-tz-sel',sel)}draw('#tza');return}
  });
  document.addEventListener('qc:lang',function(){draw()});
  draw();
});
})();
