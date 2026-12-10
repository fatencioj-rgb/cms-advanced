(function(){
'use strict';
/* Study notes site. Topic content lives in data.js (t.notes). Personal notes are stored locally. */
var KEY='cmsAdvanced.v2';
var GROUPS=window.CMS_GROUPS, TOPICS=window.CMS_TOPICS;
var app=document.getElementById('app'), qEl=document.getElementById('q');

function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}}
var S=load(); S.n=S.n||{};
if(S.cv!==1){S={n:{},d:{},cv:1,last:S.last};try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}try{indexedDB.deleteDatabase('cmsAdvancedImgs')}catch(e){}}
var tm;function save(){clearTimeout(tm);tm=setTimeout(function(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}},150)}

function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
/* inline: **bold** and *italic* */
var TKRE=/\{\{((?:[a-z]+(?:=[a-z]+)?)(?:,[a-z]+(?:=[a-z]+)?)*):([\s\S]*?)\}\}/g;
function tokSpan(at,t){var o='';at.split(',').forEach(function(x){var kv=x.split('=');if(kv[0]==='u')o+=' data-u="1"';else if(/^[fsc]$/.test(kv[0])&&kv[1])o+=' data-'+kv[0]+'="'+kv[1]+'"'});return '<span class="tk"'+o+'>'+t+'</span>'}
function inl(s){return esc(s).replace(TKRE,function(_,at,t){return tokSpan(at,t)}).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\[([^\]]+)\]\((#\/t\/[\w\/-]+)\)/g,'<a href="$2">$1</a>').replace(/\*\*\*(.+?)\*\*\*/g,'<b><i>$1</i></b>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>')}
function groupOf(id){return GROUPS.filter(function(g){return g.id===id})[0]}
function topicById(id){return TOPICS.filter(function(t){return t.id===id})[0]}
function num(n){return n<10?'0'+n:''+n}
function hasNotes(t){return !!(S.n[t.id+':canvas']||'').trim()}
function hl(text,q){var i=text.toLowerCase().indexOf(q);if(i<0)return esc(text);return esc(text.slice(0,i))+'<mark>'+esc(text.slice(i,i+q.length))+'</mark>'+esc(text.slice(i+q.length))}

/* ---- note blocks ----
 {h:'Heading'} {p:'Paragraph'} {list:[..]} {note:'Keep in mind...'} {btw:'By the way...'} {table:{head:[..],rows:[[..]]}}\n {img:'images/bordeaux/map.jpg',cap:'Caption'}  {imgs:[{img,cap},{img,cap}]} (side by side) */
var ADV_RE=/^\(A\)\s*/;
function chip(l){return '<span class="chip c'+l+'" title="'+({I:'Introductory',C:'Certified',A:'Advanced'})[l]+'">'+l+'</span>'}
function hsh(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return (h>>>0).toString(36)}
function ckState(){var c=curTopic();try{return c?JSON.parse(S.n[c+':ck']||'{}'):{}}catch(e){return {}}}
function li(x){var t=typeof x==='string'?x:x.t,sub=typeof x==='string'?null:x.sub,a=ADV_RE.test(t);if(a)t=t.replace(ADV_RE,'');
  var tk=t.match(/^\[( |x|X)\]\s+(.*)$/);
  if(tk){var kk=hsh(tk[2]),on=!!ckState()[kk]||(tk[1]!==' '&&ckState()[kk]===undefined);return '<li class="task'+(on?' done':'')+(a?' lvA':'')+'" data-k="'+kk+'"><button type="button" class="tick" role="checkbox" aria-checked="'+on+'" aria-label="Tick"></button><span>'+(a?chip('A'):'')+inl(tk[2].replace(ADV_RE,''))+'</span></li>'}
  return '<li'+(a?' class="lvA"':'')+'>'+(a?chip('A'):'')+inl(t)+(sub&&sub.length?'<ul class="ul">'+sub.map(li).join('')+'</ul>':'')+'</li>'}
/* level of a section, read from its heading: "(A) Title" = Advanced; "Title (Introductory and Certified)" = foundation */
function secInfo(txt){var lv='N',chips='',t=txt,m;
  if(ADV_RE.test(t)){lv='A';chips=chip('A');t=t.replace(ADV_RE,'')}
  else if((m=t.match(/\s*\(([^()]*(?:Introductory|Certified)[^()]*)\)\s*$/))){var lab=m[1];t=t.slice(0,m.index);
    if(/Introductory/.test(lab))chips+=chip('I');if(/Certified/.test(lab))chips+=chip('C');
    if(/Advanced/.test(lab)){chips+=chip('A');lv='N'}else lv='F'}
  return {lv:lv,chips:chips,title:t}}
function block(b){
  if(b.hide)return '<details class="hide"><summary>'+inl(b.hide.label)+' <em>(tap to reveal)</em></summary><div class="hide-b">'+b.hide.blocks.map(block).join('')+'</div></details>';
  if(b.kp)return '<div class="kp"><div class="kph">KEY POINTS TO REMEMBER</div><div class="one">'+inl(b.kp)+'</div></div>';
  if(b.mapslot!=null)return '<div class="mapslot" data-k="'+hsh(b.mapslot)+'" data-l="'+esc(b.mapslot)+'"><b>MAP</b><span>'+inl(b.mapslot)+'</span></div>';
  if(b.cols)return '<div class="cols">'+b.cols.map(function(c){return '<div class="col"><div class="col-t">'+inl(c.title)+'</div><div class="col-b">'+c.blocks.map(block).join('')+'</div></div>'}).join('')+'</div>';
  if(b.h)return b.lvl===3?'<h4>'+inl(b.h)+'</h4>':b.lvl>=4?'<h5>'+inl(b.h)+'</h5>':'<h3>'+inl(b.h)+'</h3>';
  if(b.hr)return '<hr>';
  if(b.p)return '<p>'+inl(b.p)+'</p>';
  if(b.list)return '<ul class="ul">'+b.list.map(li).join('')+'</ul>';
  if(b.ol)return '<ol class="ul">'+b.ol.map(li).join('')+'</ol>';
  if(b.note)return '<aside class="callout key"><b>Keep in mind</b><p>'+inl(b.note)+'</p></aside>';
  if(b.btw)return '<aside class="callout btw"><b>By the way</b><p>'+inl(b.btw)+'</p></aside>';
  if(b.trap)return '<aside class="callout trap"><b>Exam trap</b><p>'+inl(b.trap)+'</p></aside>';
  if(b.quote)return '<blockquote>'+b.quote.map(function(x){return '<p>'+inl(x)+'</p>'}).join('')+'</blockquote>';
  if(b.img)return '<figure class="fig'+(b.side?' side '+b.side:'')+'"><img src="'+esc(b.img)+'" alt="'+esc(b.cap||'')+'" loading="lazy" data-zoom>'+(b.cap?'<figcaption>'+inl(b.cap)+'</figcaption>':'')+'</figure>';
  if(b.imgs)return '<div class="figs">'+b.imgs.map(function(x){return '<figure class="fig"><img src="'+esc(x.img)+'" alt="'+esc(x.cap||'')+'" loading="lazy" data-zoom>'+(x.cap?'<figcaption>'+inl(x.cap)+'</figcaption>':'')+'</figure>'}).join('')+'</div>';
  if(b.table)return '<div class="tw"><table><thead><tr>'+b.table.head.map(function(c){return '<th>'+inl(c)+'</th>'}).join('')+'</tr></thead><tbody>'+
    b.table.rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+inl(c)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>';
  return '';
}
function flat(v){return typeof v==='string'?v:Array.isArray(v)?v.map(flat).join(' '):(v&&typeof v==='object')?Object.keys(v).map(function(k){return k==='lvl'||k==='img'?'':flat(v[k])}).join(' '):''}
function blockText(b){return flat(b).replace(/\{\{[a-z=,]+:/g,'').replace(/\}\}/g,'').replace(/\*+/g,'').replace(/\s+/g,' ').trim()}

/* ---- Markdown notes: notes/<topic id>.md  ->  blocks ----
   Supported: ## / ### headings, paragraphs, - lists (one nested level), 1. lists, | tables |,
   > KEEP IN MIND: / > BY THE WAY: / > EXAM TRAP: callouts, ![caption](images/..) , [text](https://..), **bold**, *italic*, --- */
function parseMd(src){
  var L=src.replace(/\r/g,'').split('\n'),out=[],i=0,m;
  function sep(l){return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l)}
  function cells(l){l=l.trim();if(l[0]==='|')l=l.slice(1);if(l[l.length-1]==='|')l=l.slice(0,-1);return l.split('|').map(function(c){return c.trim()})}
  function special(l,n){return !l.trim()||/^#{1,4}\s/.test(l)||/^\s*---+\s*$/.test(l)||/^>/.test(l)||/^\s*([-*]|\d+[.)])\s+/.test(l)||/^!\[/.test(l)||/^:::/.test(l)||/^\[\[map:/.test(l)||(l.indexOf('|')>-1&&n!==undefined&&sep(n))}
  while(i<L.length){
    var l=L[i];
    if(!l.trim()){i++;continue}
    if((m=l.match(/^:::\s*hide\s*(.*)$/))){var hl=[];i++;while(i<L.length&&!/^:::\s*$/.test(L[i])){hl.push(L[i]);i++}i++;
      out.push({hide:{label:m[1].trim()||'Test yourself',blocks:parseMd(hl.join('\n'))}});continue}
    if(/^:::\s*columns\s*$/.test(l)){
      var depth=1,inner=[];i++;
      while(i<L.length&&depth>0){var t=L[i];
        if(/^:::\s*\S/.test(t))depth++;else if(/^:::\s*$/.test(t)){depth--;if(depth===0){i++;break}}
        inner.push(t);i++}
      var cols=[],cur=null,d2=0;
      inner.forEach(function(t){var mc=t.match(/^:::\s*col\s+(.*)$/);
        if(mc&&d2===0){cur={title:mc[1].trim(),lines:[]};cols.push(cur);d2=1}
        else if(/^:::\s*$/.test(t)&&d2===1){d2=0;cur=null}
        else if(cur)cur.lines.push(t)});
      out.push({cols:cols.map(function(c){return {title:c.title,blocks:parseMd(c.lines.join('\n'))}})});continue}
    if((m=l.match(/^\[\[map:\s*(.*?)\]\]\s*$/))){out.push({mapslot:m[1]});i++;continue}
    if(/^\s*---+\s*$/.test(l)){out.push({hr:1});i++;continue}
    if((m=l.match(/^(#{1,4})\s+(.*)$/))){if(m[1].length>1)out.push({h:m[2].trim(),lvl:m[1].length});i++;continue}
    if(l.indexOf('|')>-1&&i+1<L.length&&sep(L[i+1])){
      var head=cells(l),rows=[];i+=2;
      while(i<L.length&&L[i].trim()&&L[i].indexOf('|')>-1){rows.push(cells(L[i]));i++}
      out.push({table:{head:head,rows:rows}});continue}
    if(/^>/.test(l)){
      var q=[];while(i<L.length&&/^>/.test(L[i])){q.push(L[i].replace(/^>\s?/,''));i++}
      var paras=[],cur=[];q.forEach(function(x){if(x.trim())cur.push(x.trim());else if(cur.length){paras.push(cur.join(' '));cur=[]}});if(cur.length)paras.push(cur.join(' '));
      var first=paras[0]||'',k=first.match(/^(?:\*\*\s*(KEEP IN MIND|BY THE WAY|EXAM TRAP|KEY POINTS(?: TO REMEMBER)?)\s*:?\s*\*\*\s*:?|(KEEP IN MIND|BY THE WAY|EXAM TRAP|KEY POINTS(?: TO REMEMBER)?)\s*:)\s*/i);
      if(k){var key=(k[1]||k[2]).toUpperCase(),txt=[first.slice(k[0].length)].concat(paras.slice(1)).filter(Boolean).join(' ');
        out.push(key.indexOf('KEY POINTS')===0?{kp:txt}:key==='KEEP IN MIND'?{note:txt}:key==='BY THE WAY'?{btw:txt}:{trap:txt})}
      else out.push({quote:paras});
      continue}
    if(/^\s*([-*]|\d+[.)])\s+/.test(l)){
      var ordered=/^\s*\d+[.)]/.test(l),items=[];
      while(i<L.length&&(/^\s*([-*]|\d+[.)])\s+/.test(L[i])||(/^\s+\S/.test(L[i])&&items.length))){
        var mm=L[i].match(/^(\s*)([-*]|\d+[.)])\s+(.*)$/);
        if(mm){var it={t:mm[3].trim(),sub:[]};if(mm[1].length>=2&&items.length)items[items.length-1].sub.push(it);else items.push(it)}
        else{var tgt=items[items.length-1];if(tgt.sub.length)tgt.sub[tgt.sub.length-1].t+=' '+L[i].trim();else tgt.t+=' '+L[i].trim()}
        i++}
      out.push(ordered?{ol:items}:{list:items});continue}
    if(/^!\[/.test(l)){
      var imgs=[];
      while(i<L.length&&(m=L[i].match(/^!\[(.*?)\]\((\S+?)\)(?:\{(right|left)\})?\s*$/))){if(/^(images\/|https:\/\/)/.test(m[2]))imgs.push({img:m[2],cap:m[1],side:m[3]||''});i++}
      if(imgs.length===1)out.push(imgs[0]);else if(imgs.length)out.push({imgs:imgs});
      if(!imgs.length)i++;continue}
    var p=[l.trim()];i++;
    while(i<L.length&&!special(L[i],L[i+1])){p.push(L[i].trim());i++}
    out.push({p:p.join(' ')})
  }
  return out}

/* topic notes live in notes/<id>.md; notes/index.json lists which ids exist */
var notesLoaded=false;
function loadNotes(){
  return fetch('notes/index.json?'+Date.now()).then(function(r){return r.ok?r.json():[]}).catch(function(){return []}).then(function(ids){
    return Promise.all((Array.isArray(ids)?ids:[]).map(function(id){var t=topicById(id);if(!t)return;
      return fetch('notes/'+id+'.md?'+Date.now()).then(function(r){return r.ok?r.text():null}).then(function(x){if(x){t.notes=parseMd(x);t.raw=x}}).catch(function(){})}))
  }).then(function(){notesLoaded=true})}

/* ---- views ---- */
var GC={france:'#CFE3F7',europe:'#D4EED9',newworld:'#FFF1B8',styles:'#E4D9F7',beyond:'#FFE0C7',skills:'#D0EFE8'};
function gcOf(id){return GC[id]||'#E3E9EC'}
var GDOT={france:'#7FA7D6',europe:'#7FB685',newworld:'#D9C15B',styles:'#B49FDC',beyond:'#E0A458',skills:'#6FC2C0'},SIDEO={};
function dotOf(id){return GDOT[id]||'#8FA1AC'}
/* side menu (OneNote style): groups with a small colour dot; only the open group shows its regions */
function renderNav(gid,tid){var el=document.getElementById('nav');if(!el)return;
  document.body.classList.add('side');document.body.classList.remove('home');document.body.classList.toggle('sidehid',!!S.sideHide);
  if(gid)SIDEO[gid]=1;
  el.innerHTML='<div class="sd">'+GROUPS.map(function(g){var op=!!SIDEO[g.id],list=TOPICS.filter(function(t){return t.group===g.id});
    return '<div class="sd-g'+(g.id===gid?' cur':'')+'"><div class="sd-gr"><a class="sd-gh'+(g.id===gid&&!tid?' on':'')+'" href="#/g/'+g.id+'"'+(g.id===gid&&!tid?' aria-current="page"':'')+'><i style="background:'+dotOf(g.id)+'"></i><span>'+esc(g.name)+'</span></a><button type="button" class="sd-tg" data-g="'+g.id+'" aria-expanded="'+op+'" aria-label="Show or hide the regions of '+esc(g.name)+'"><em>'+(op?'▾':'▸')+'</em></button></div>'+
      '<div class="sd-l"'+(op?'':' hidden')+'>'+list.map(function(t){return '<a class="sd-t'+(t.id===tid?' on':'')+'" href="#/t/'+t.id+'"'+(t.id===tid?' aria-current="page"':'')+'>'+esc(t.name)+'</a>'}).join('')+'</div></div>'}).join('')+
    '<div class="sd-foot"><button type="button" class="sd-hide" id="sdHide">« Hide this menu</button></div></div>';
  el.querySelectorAll('.sd-tg').forEach(function(b){b.onclick=function(){var g=b.dataset.g;SIDEO[g]=!SIDEO[g];var l=b.parentNode.nextElementSibling;l.hidden=!SIDEO[g];b.setAttribute('aria-expanded',!!SIDEO[g]);b.querySelector('em').textContent=SIDEO[g]?'▾':'▸'}});
  document.getElementById('sdHide').onclick=function(){S.sideHide=1;save();document.body.classList.add('sidehid');document.body.classList.remove('navopen')};
  sideChrome()}
function sideChrome(){if(document.getElementById('sdShow'))return;
  var s=document.createElement('button');s.type='button';s.id='sdShow';s.className='sd-show';s.setAttribute('aria-label','Show the menu');s.title='Show the menu';s.textContent='»';
  s.onclick=function(){S.sideHide=0;save();document.body.classList.remove('sidehid')};document.body.appendChild(s);
  var bg=document.createElement('button');bg.type='button';bg.id='sdBurger';bg.className='sd-burger';bg.setAttribute('aria-label','Menu');bg.innerHTML='<span></span><span></span><span></span>';
  bg.onclick=function(){document.body.classList.toggle('navopen');if(S.sideHide){S.sideHide=0;save();document.body.classList.remove('sidehid')}};
  var ti=document.querySelector('.top-in');if(ti)ti.insertBefore(bg,ti.firstChild);
  var sc=document.createElement('div');sc.className='sd-scrim';sc.onclick=function(){document.body.classList.remove('navopen')};document.body.appendChild(sc);
  window.addEventListener('hashchange',function(){document.body.classList.remove('navopen')})}
function card(t){
  var g=groupOf(t.group);
  return '<a class="card" style="--h:'+g.hue+';--gc:'+gcOf(t.group)+'" href="#/t/'+t.id+'"><span class="num">'+num(t.n)+'</span>'+
    '<span class="c-body"><h3>'+esc(t.name)+'</h3></span>'+
    (hasNotes(t)?'<span class="tag ready">Notes</span>':'<span class="tag">Outline</span>')+'</a>';
}

function home(){document.body.classList.remove('adv-only','side','navopen');document.body.classList.add('home');var nv=document.getElementById('nav');if(nv)nv.innerHTML='';
  /* the index (portada) lives in home.js; it receives what it needs here */
  var api={app:app,S:S,TOPICS:TOPICS,GROUPS:GROUPS,topicById:topicById,hasNotes:hasNotes,gcOf:gcOf,dotOf:dotOf,esc:esc,splitBlocks:splitBlocks,
    /* own data that syncs with GitHub like My own additions: use keys that start with 'home:' (text only; store JSON as a string) */
    getNote:function(k){return S.n[k]||''},
    setNote:function(k,v){S.n[k]=v;S.d[k]=1;save();clearTimeout(noteTimer);noteTimer=setTimeout(pushNotes,1500)},
    pull:function(){return pullNotes()}};
  if(window.StudyHubHome)window.StudyHubHome(api);else app.innerHTML='<p class="soon">Loading…</p>';
}
/* ---- long topics: blocks (## headings), levels and my own editable notes ---- */
function splitBlocks(notes){
  var pre=[],blocks=[],src=null,cur=null;
  notes.forEach(function(b){
    if(b.h&&b.lvl===2){
      if(/^sources$/i.test(b.h.trim())){cur=null;src=[];return}
      cur={title:b.h,items:[]};blocks.push(cur);src=null;return}
    if(b.hr)return;
    if(src){src.push(b);return}
    if(cur)cur.items.push(b);else pre.push(b)});
  return {pre:pre,blocks:blocks,src:src||[]}}

/* sections = what comes under each ### heading; returns the html and how many foundation sections the "Advanced only" view hides */
function sectionsHTML(items){
  var secs=[],cur={h:null,items:[]},hidden=0,c=0;secs.push(cur);
  items.forEach(function(b){
    if(b.hr)return;
    if(b.h&&b.lvl===3){cur={h:b.h,items:[]};secs.push(cur);return}
    cur.items.push(b)});
  var html=secs.filter(function(s){return s.h||s.items.length}).map(function(s){
    var info=s.h?secInfo(s.h):{lv:'N',chips:'',title:''},recap=!!s.h&&/^In short/i.test(s.h);
    var hasA=s.items.some(function(b){return b.list&&b.list.some(function(x){return ADV_RE.test(typeof x==='string'?x:x.t)})});
    if(info.lv==='F'&&!hasA)hidden++;
    var id=s.h?' id="s'+(c++)+'"':'';
    return '<section class="sec lv'+info.lv+(hasA?' has-a':'')+(recap?' recap':'')+'"'+id+'>'+
      (s.h?'<h4 class="sh">'+(recap?'Remember':info.chips+inl(info.title))+'</h4>':'')+s.items.map(block).join('')+'</section>'}).join('');
  return {html:html,hidden:hidden}}

function sideHTML(id,sp,bi,items){
  var h='<div class="side-t">'+esc(topicById(id).name)+'</div>';
  sp.blocks.forEach(function(b,i){
    h+='<a class="si'+(i===bi?' on':'')+'" href="#/t/'+id+'/'+(i+1)+'">'+esc(b.title)+'</a>';
    if(i===bi){var k=0;h+='<div class="subs">';
      items.forEach(function(x){if(x.h&&x.lvl===3){var inf=secInfo(x.h),rc=/^In short/i.test(x.h);h+='<a class="ss" href="#" data-go="s'+(k++)+'">'+(inf.lv==='A'?chip('A'):'')+esc(rc?'Remember':inf.title)+'</a>'}});
      h+='<a class="ss mine" href="#" data-go="ed-sum">My summary</a></div>'}});
  return h}

var ED_TOOLS=[['Heading','\n### ','Heading',0],['(A) heading','\n### (A) ','Advanced heading',0],['Bold','**','text',1],['Bullets','\n- ','point',0],['(A) point','\n- (A) ','advanced point',0],
  ['Table','\n| Column | Column |\n|---|---|\n| | |\n','',0],['Remember','\n> KEEP IN MIND: ','',0],['Exam trap','\n> EXAM TRAP: ','',0]];
function editorHTML(key,label,hint,rows,domId){
  return '<section class="myed" data-key="'+esc(key)+'"'+(domId?' id="'+domId+'"':'')+'><div class="ed-head"><h4 class="sh">'+esc(label)+'</h4><span class="ed-tabs"><button type="button" data-m="edit">Write</button><button type="button" data-m="view">Preview</button></span></div>'+
  (hint?'<p class="fine">'+hint+'</p>':'')+
  '<div class="ed-tools">'+ED_TOOLS.map(function(x,i){return '<button type="button" data-t="'+i+'">'+esc(x[0])+'</button>'}).join('')+
  '<label class="edimg">Image<input type="file" class="ed-img" accept="image/*" hidden></label><label class="edimg">Map beside the text<input type="file" class="ed-img" data-side="right" accept="image/*" hidden></label></div>'+
  '<textarea class="ed-ta" rows="'+(rows||8)+'" spellcheck="true" placeholder="Write here, in the same format as the notes: ### headings, - lists, tables, > KEEP IN MIND: ..."></textarea><div class="ed-view notes-body"></div><p class="fine ed-st"></p></section>'}

function fixLocalImgs(c){
  var imgs=[].filter.call(c.querySelectorAll('img'),function(i){return /^images\/uploads\//.test(i.getAttribute('src')||'')});if(!imgs.length)return;
  dbAll().then(function(loc){var m={};loc.forEach(function(l){m[l.id]=l});
    imgs.forEach(function(im){var mm=(im.getAttribute('src')||'').match(/\/([^\/]+)\.jpg$/);if(mm&&m[mm[1]])im.src=URL.createObjectURL(m[mm[1]].blob)})}).catch(function(){})}
function setMode(ed,m){
  var ta=ed.querySelector('.ed-ta'),v=ed.querySelector('.ed-view'),tools=ed.querySelector('.ed-tools');ed.dataset.mode=m;
  ed.querySelectorAll('.ed-tabs button').forEach(function(b){b.classList.toggle('on',b.dataset.m===m)});
  if(m==='edit'){ta.hidden=false;tools.hidden=false;v.hidden=true}
  else{ta.hidden=true;tools.hidden=true;v.hidden=false;
    v.innerHTML=ta.value.trim()?sectionsHTML(parseMd(ta.value)).html:'<p class="soon">Nothing written yet. Press Write to add your own notes.</p>';fixLocalImgs(v)}}
function edStatus(ed){var key=ed.dataset.key,el=ed.querySelector('.ed-st');if(!el)return;
  if(!GH){el.textContent='Saved on this device only. Connect GitHub in the “⋯” menu to sync with your other devices.';return}
  if(noteErr&&S.d[key]){el.textContent='Saved on this device. Not synced yet ('+noteErr+'); it will retry automatically.';return}
  el.textContent=S.d[key]?'Saving…':'Synced with GitHub · same on all your devices.'}
function refreshEditors(){document.querySelectorAll('.myed').forEach(function(ed){var key=ed.dataset.key,ta=ed.querySelector('.ed-ta');
  if(!ta||S.d[key]||document.activeElement===ta)return;var v=S.n[key]||'';
  if(ta.value!==v){ta.value=v;if(ed.dataset.mode==='view')setMode(ed,'view')}edStatus(ed)})}
function insertAt(ta,pre,ph,wrap){var s0=ta.selectionStart,e0=ta.selectionEnd,sel=ta.value.slice(s0,e0)||ph;
  ta.setRangeText(wrap?pre+sel+pre:pre+sel,s0,e0,'end');ta.focus();ta.dispatchEvent(new Event('input'))}
function bindEditors(){
  var topic=curTopic();
  document.querySelectorAll('.myed').forEach(function(ed){
    var key=ed.dataset.key,ta=ed.querySelector('.ed-ta');
    ta.value=S.n[key]||'';setMode(ed,ta.value.trim()?'view':'edit');
    ed.querySelectorAll('.ed-tabs button').forEach(function(b){b.onclick=function(){setMode(ed,b.dataset.m)}});
    ed.querySelectorAll('.ed-tools button[data-t]').forEach(function(b){b.onclick=function(){var x=ED_TOOLS[+b.dataset.t];insertAt(ta,x[1],x[2],x[3])}});
    ed.querySelectorAll('.ed-img').forEach(function(inp){inp.onchange=function(e){var side=inp.dataset.side||'';
      addFiles(topic,e.target.files).then(function(ids){ids.forEach(function(id){insertAt(ta,'\n![Caption](images/uploads/'+topic+'/'+id+'.jpg)'+(side?'{'+side+'}':'')+'\n','',0)})});e.target.value=''}});
    ta.oninput=function(){S.n[key]=ta.value;S.d[key]=1;save();edStatus(ed);clearTimeout(noteTimer);noteTimer=setTimeout(pushNotes,2000)};
    ta.onblur=function(){if(S.d[key]){clearTimeout(noteTimer);pushNotes()}};
    edStatus(ed)});
  if(document.querySelector('.myed'))pullNotes().then(function(){if(GH)pushNotes()})}

/* ---- edit mode: every block can be changed, moved, deleted, extended, with photos dragged in ----
   My version of a block is stored as Markdown in S.n[<topic>:<n>:doc] (plus a fingerprint of the original in ...:docbase).
   The researched notes in notes/*.md are never touched; "Revert to original" just removes my version. */
function hash(s){var h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36)}
function rawBlocks(raw){var out=[],cur=null,skip=false;
  raw.replace(/\r/g,'').split('\n').forEach(function(l){var m=l.match(/^##\s+(.*)$/);
    if(m){if(/^sources$/i.test(m[1].trim())){cur=null;skip=true}else{cur=[];out.push(cur);skip=false}return}
    if(cur&&!skip)cur.push(l)});
  return out.map(function(a){return a.join('\n').trim()})}
function chunksOf(body){
  var L=body.replace(/\r/g,'').split('\n'),out=[],cur=[],depth=0;
  function push(){var s=cur.join('\n').trim();if(s&&!/^-{3,}$/.test(s))out.push(s);cur=[]}
  L.forEach(function(l){var open=/^:::\s*\S/.test(l),close=/^:::\s*$/.test(l);
    if(depth===0&&open)push();
    if(open)depth++;
    if(depth>0||l.trim()!=='')cur.push(l);else push();
    if(close&&depth>0){depth--;if(depth===0)push()}});
  push();return out}
function chunkHTML(md){
  return parseMd(md).map(function(b){
    if(b.h&&b.lvl===3){var i=secInfo(b.h);return '<h4 class="sh">'+i.chips+inl(i.title)+'</h4>'}
    if(b.h&&b.lvl===2)return '<h3 class="sh">'+inl(b.h)+'</h3>';
    return block(b)}).join('')||'<p class="soon">(empty)</p>'}

var E=null;
var NEW_TPL={text:'Write here.',heading:'### New heading',aheading:'### (A) New heading',bullets:'- Point one\n- Point two',abullets:'- (A) Advanced point\n- (A) Another advanced point',
  table:'| Column | Column |\n|---|---|\n| | |',btw:'> BY THE WAY: ',checklist:'- [ ] First item\n- [ ] Second item',hide:'::: hide Test yourself\nWrite the answer here.\n:::',source:'Source: [Name](https://)',
  columns:'::: columns\n::: col First\n[[map: Map label]]\n> KEY POINTS: one line\n- Point one\n- Point two\n:::\n::: col Second\n[[map: Map label]]\n> KEY POINTS: one line\n- Point one\n- Point two\n:::\n:::',remember:'> KEEP IN MIND: ',trap:'> EXAM TRAP: '};
var ADD_MENU=[['text','Text'],['heading','Heading'],['aheading','(A) Heading'],['bullets','Bullets'],['abullets','(A) Bullets'],['table','Table'],['remember','Remember'],['trap','Exam trap'],['btw','By the way'],['checklist','Checklist'],['hide','Hide to test'],['source','Source'],['link','Link to block'],['columns','Columns'],['photo','Photo'],['photoside','Photo beside text'],['photopriv','Photo, this device only']];
function gapHTML(i){return '<div class="gap" data-g="'+i+'"><button type="button" class="gap-add" data-a="gap">+ Add here</button><div class="gap-menu" hidden>'+ADD_MENU.map(function(x){return '<button type="button" data-a="add" data-k="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div></div>'}
function edCommit(){if(!E)return;var k=E.key,b=E.key+'base';
  S.n[k]=E.chunks.join('\n\n');S.n[b]=E.baseHash;S.d[k]=1;S.d[b]=1;save();clearTimeout(noteTimer);noteTimer=setTimeout(pushNotes,1500);edSt()}
function edSt(){var el=document.getElementById('edSt');if(!el||!E)return;
  el.textContent=!GH?'Saved on this device only. Connect GitHub in the “⋯” menu to sync with your other devices.':(noteErr&&S.d[E.key]?'Saved on this device. Not synced yet ('+noteErr+').':(S.d[E.key]?'Saving…':'Saved.'))}
/* ---- rich text for pieces: fonts, sizes, colours, bold/italic/underline, lists.
   Saved as Markdown plus {{f=hand,s=l,c=accent,u:text}} for font, size, colour and underline. ---- */
var RTSEL=null;
var RTBAR='<div class="rt-bar">'+
 '<select class="rt-sel" data-k="f" aria-label="Font"><option value="">Font</option><option value="sans">Text</option><option value="mono">Titles</option><option value="serif">Definitions</option><option value="hand">Handwriting</option></select>'+
 '<select class="rt-sel" data-k="s" aria-label="Size"><option value="">Size</option><option value="s">S</option><option value="m">M</option><option value="l">L</option><option value="xl">XL</option></select>'+
 '<button type="button" data-a="rt-cmd" data-cmd="bold" title="Bold"><b>B</b></button><button type="button" data-a="rt-cmd" data-cmd="italic" title="Italic"><i>I</i></button><button type="button" data-a="rt-cmd" data-cmd="underline" title="Underline"><u>U</u></button>'+
 '<span class="rt-cols">'+[['ink','#1B1F24','Text colour'],['accent','#2F4858','Slate'],['muted','#55606B','Grey'],['clay','#A3573A','Clay']].map(function(c){return '<button type="button" class="rtc" data-a="rt-col" data-c="'+c[0]+'" title="'+c[2]+'" aria-label="'+c[2]+'" style="background:'+c[1]+'"></button>'}).join('')+'</span>'+
 '<button type="button" data-a="rt-cmd" data-cmd="insertUnorderedList" title="Bullets">• List</button><button type="button" data-a="rt-cmd" data-cmd="insertOrderedList" title="Numbers">1. List</button>'+
 '<button type="button" data-a="rt-md" class="rt-md" title="Edit as Markdown text">Markdown</button></div>';
function rtParse(md){
  var bl=parseMd(md);if(bl.length!==1)return null;var b=bl[0];
  if(b.p!=null)return '<div>'+inl(b.p)+'</div>';
  if(b.list||b.ol){var items=b.ol||b.list;
    return '<'+(b.ol?'ol':'ul')+'>'+items.map(function(x){return '<li>'+inl(x.t)+(x.sub&&x.sub.length?'<ul>'+x.sub.map(function(y){return '<li>'+inl(y.t)+'</li>'}).join('')+'</ul>':'')+'</li>'}).join('')+'</'+(b.ol?'ol':'ul')+'>'}
  return null}
function rtRuns(node,st,out){
  [].forEach.call(node.childNodes,function(n){
    if(n.nodeType===3){if(n.nodeValue)out.push({t:n.nodeValue,st:st});return}
    if(n.nodeType!==1)return;var tg=n.nodeName,s2=Object.assign({},st);
    if(tg==='BR'){out.push({t:' ',st:st});return}
    if(tg==='B'||tg==='STRONG')s2.b=1;else if(tg==='I'||tg==='EM')s2.i=1;else if(tg==='U')s2.u=1;
    else if(tg==='A'&&n.getAttribute('href'))s2.a=n.getAttribute('href');
    else if(tg==='SPAN'||tg==='FONT'){
      if(n.getAttribute('data-f'))s2.f=n.getAttribute('data-f');if(n.getAttribute('data-s'))s2.s=n.getAttribute('data-s');if(n.getAttribute('data-c'))s2.c=n.getAttribute('data-c');if(n.hasAttribute('data-u'))s2.u=1;
      var fw=n.style&&n.style.fontWeight;if(fw==='bold'||+fw>=600)s2.b=1;if(n.style&&n.style.fontStyle==='italic')s2.i=1;
      if(n.style&&/underline/.test(n.style.textDecorationLine||n.style.textDecoration||''))s2.u=1}
    if(tg==='UL'||tg==='OL')return;
    rtRuns(n,s2,out)})}
function runsMd(runs){
  var m=[];runs.forEach(function(r){var k=JSON.stringify(r.st),l=m[m.length-1];if(l&&l.k===k)l.t+=r.t;else m.push({k:k,t:r.t,st:r.st})});
  return m.map(function(r){var t=r.t.replace(/\u00a0/g,' ');if(!t.trim())return t;var st=r.st,lead=t.match(/^\s*/)[0],trail=t.match(/\s*$/)[0],core=t.trim(),at=[];
    if(st.f&&st.f!=='sans')at.push('f='+st.f);if(st.s&&st.s!=='m')at.push('s='+st.s);if(st.c&&st.c!=='ink')at.push('c='+st.c);if(st.u)at.push('u');
    if(st.a)core='['+core+']('+st.a+')';
    if(at.length)core='{{'+at.join(',')+':'+core+'}}';
    if(st.i)core='*'+core+'*';if(st.b)core='**'+core+'**';
    return lead+core+trail}).join('')}
function rtList(list,depth){
  var lines=[],ordered=list.nodeName==='OL',k=0;
  [].forEach.call(list.childNodes,function(li){if(li.nodeName!=='LI')return;k++;var o=[],subs=[];
    [].forEach.call(li.childNodes,function(c){if(c.nodeName==='UL'||c.nodeName==='OL')subs.push(c);else rtRuns({childNodes:[c]},{},o)});
    var t=runsMd(o).trim();if(t)lines.push(new Array(depth*2+1).join(' ')+(ordered?k+'. ':'- ')+t);
    subs.forEach(function(s){if(depth<1)lines.push(rtList(s,depth+1))})});
  return lines.join('\n')}
function rtMd(root){
  var chunks=[],cur=[];
  function flush(){var t=runsMd(cur).trim();cur=[];if(t)chunks.push(t)}
  [].forEach.call(root.childNodes,function(n){var tg=n.nodeName;
    if(tg==='UL'||tg==='OL'){flush();var l=rtList(n,0);if(l)chunks.push(l)}
    else if(tg==='DIV'||tg==='P'){flush();var o=[];rtRuns(n,{},o);var t=runsMd(o).trim();if(t)chunks.push(t)}
    else rtRuns({childNodes:[n]},{},cur)});
  flush();return chunks}
function rtTok(rt,kind,val){
  var sel=window.getSelection();if(!sel.rangeCount)return;var r=sel.getRangeAt(0);
  if(r.collapsed||!rt.contains(r.commonAncestorContainer))return;
  var w=document.createTreeWalker(rt,NodeFilter.SHOW_TEXT,null),nodes=[],n;while((n=w.nextNode()))if(r.intersectsNode(n))nodes.push(n);
  var first=null,last=null,sc=r.startContainer,so=r.startOffset,ec=r.endContainer,eo=r.endOffset;
  nodes.forEach(function(t){var a0=t===sc?so:0,b0=t===ec?eo:t.nodeValue.length;if(b0<=a0)return;
    var mid=a0>0?t.splitText(a0):t;if(b0-a0<mid.nodeValue.length)mid.splitText(b0-a0);
    var p=mid.parentNode,sp;
    if(p!==rt&&p.nodeName==='SPAN'&&p.classList.contains('tk')&&p.childNodes.length===1)sp=p;
    else{sp=document.createElement('span');sp.className='tk';p.insertBefore(sp,mid);sp.appendChild(mid)}
    sp.setAttribute('data-'+kind,val);if(!first)first=sp;last=sp});
  if(first){var nr=document.createRange();nr.setStartBefore(first);nr.setEndAfter(last);sel.removeAllRanges();sel.addRange(nr);RTSEL=nr.cloneRange()}}
function rtRestore(ck){var rt=ck&&ck.querySelector('.rt');if(!rt)return null;rt.focus();if(RTSEL){var s=window.getSelection();s.removeAllRanges();s.addRange(RTSEL)}return rt}
function rtFocus(rt){rt.focus();var r=document.createRange();r.selectNodeContents(rt);if(rt.textContent!=='Write here.')r.collapse(false);var s=window.getSelection();s.removeAllRanges();s.addRange(r);RTSEL=r.cloneRange()}
document.addEventListener('selectionchange',function(){if(!E)return;var rt=document.querySelector('#editzone .rt');if(!rt)return;var s=window.getSelection();
  if(s.rangeCount&&rt.contains(s.getRangeAt(0).commonAncestorContainer))RTSEL=s.getRangeAt(0).cloneRange()});

function renderEdit(){
  var box=document.getElementById('editzone');if(!box||!E)return;
  var h='<div class="editbar"><b>Editing this block</b><span class="fine">Drag the ⠿ handle to move a piece, or use ↑ ↓. Drop photos between pieces. It saves by itself.</span><span class="eb-r"><button type="button" id="edRevert" data-a="revert">Revert to original</button><button type="button" class="primary" data-a="done">Done</button></span></div><details class="fontguide"><summary>Fonts guide</summary><div class="fg-g"><span class="fg-s"><b>Text</b>Inter, for notes and lists</span><span class="fg-m"><b>Titles</b>IBM Plex Mono, for headings only</span><span class="fg-r"><b>Definitions</b>Source Serif, for meanings</span><span class="fg-h"><b>Handwriting</b>Caveat, for your own remarks</span></div></details><p class="fine" id="edSt"></p>';
  h+=gapHTML(0);
  E.chunks.forEach(function(c,i){
    var single=/^!\[[^\]]*\]\(\S+?\)(\{(?:right|left)\})?$/.test(c);
    h+='<div class="ck" data-i="'+i+'"><div class="ck-tools"><span class="grab" draggable="true" title="Drag to move">⠿</span>'+
       '<button type="button" data-a="up" title="Move up">↑</button><button type="button" data-a="down" title="Move down">↓</button>'+
       '<button type="button" data-a="edit">Edit</button>'+(single?'<button type="button" data-a="side">Beside text</button>':'')+'<button type="button" data-a="del" class="del">Delete</button></div>';
    var rtH=(E.open===i&&E.mdMode!==i)?rtParse(c):null;
    if(E.open===i&&rtH!==null)h+=RTBAR+'<div class="rt notes-body" contenteditable="true" spellcheck="true">'+rtH+'</div><div class="ck-actions"><button type="button" class="primary" data-a="save">Save</button><button type="button" data-a="cancel">Cancel</button></div>';
    else if(E.open===i)h+='<textarea class="ck-ta" rows="'+Math.max(3,Math.min(14,c.split('\n').length+1))+'" spellcheck="true"></textarea><div class="ck-actions"><button type="button" class="primary" data-a="save">Save</button><button type="button" data-a="cancel">Cancel</button></div>';
    else h+='<div class="ck-body notes-body">'+chunkHTML(c)+'</div>';
    h+='</div>'+gapHTML(i+1)});
  if(!E.chunks.length)h+='<p class="soon">This block is empty. Use “+ Add here”.</p>';
  h+='<input type="file" id="edFile" accept="image/*" multiple hidden>';
  box.innerHTML=h;fixLocalImgs(box);edSt();applyHL();
  if(E.open!=null){var ta=box.querySelector('.ck-ta');if(ta){ta.value=E.chunks[E.open];ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)}var rtn=box.querySelector('.rt');if(rtn){try{document.execCommand('styleWithCSS',false,false)}catch(x){}rtFocus(rtn)}}}
function edInsert(idx,arr,open){E.chunks.splice.apply(E.chunks,[idx,0].concat(arr));E.open=open==null?null:open;edCommit();renderEdit()}
function edPhotos(files,idx,side,priv){
  addFiles(E.topic,files,priv).then(function(ids){if(!E||!ids.length)return;
    edInsert(idx,ids.map(function(id){return '!['+(priv?'Photo (this device only)':'Photo')+'](images/uploads/'+E.topic+'/'+id+'.jpg)'+(side?'{right}':'')}),null)})}
function edMove(from,to){if(to<0||to>E.chunks.length)return;var c=E.chunks.splice(from,1)[0];if(from<to)to--;E.chunks.splice(to,0,c);E.open=null;edCommit();renderEdit()}
function startEdit(id,bi,rawBody,ov){
  var y=window.scrollY;
  E={topic:id,bi:bi,key:id+':'+(bi+1)+':doc',baseHash:hash(rawBody),chunks:chunksOf(ov||rawBody),open:null,drag:null,pendIdx:0,pendSide:false};
  document.body.classList.add('editing');
  document.getElementById('edBtn').hidden=true;
  renderEdit();
  var box=document.getElementById('editzone');
  box.onclick=function(e){var b=e.target.closest('button[data-a]');if(!b||!E)return;var a=b.dataset.a,ck=b.closest('.ck'),i=ck?+ck.dataset.i:-1;
    if(a==='gap'){var m=b.parentNode.querySelector('.gap-menu');m.hidden=!m.hidden;return}
    if(a==='add'){var g=+b.closest('.gap').dataset.g,k=b.dataset.k;
      if(k==='photo'||k==='photoside'||k==='photopriv'){E.pendIdx=g;E.pendSide=k==='photoside';E.pendPriv=k==='photopriv';document.getElementById('edFile').click();return}
      if(k==='link'){edInsert(g,['[Block title](#/t/'+E.topic+'/2)'],g);return}
      edInsert(g,[NEW_TPL[k]],g);return}
    if(a==='rt-cmd'){var r1=rtRestore(ck);if(r1){document.execCommand(b.getAttribute('data-cmd'))}return}
    if(a==='rt-col'){var r2=rtRestore(ck);if(r2)rtTok(r2,'c',b.getAttribute('data-c'));return}
    if(a==='rt-md'){var r3=ck.querySelector('.rt');if(r3){E.chunks[i]=rtMd(r3).join('\n\n');E.mdMode=i;renderEdit()}return}
    if(a==='up')edMove(i,i-1);
    else if(a==='down')edMove(i,i+2);
    else if(a==='edit'){E.open=i;E.mdMode=null;renderEdit()}
    else if(a==='cancel'){E.open=null;E.mdMode=null;renderEdit()}
    else if(a==='save'){var rtn2=ck.querySelector('.rt'),v=rtn2?rtMd(rtn2).join('\n\n'):ck.querySelector('.ck-ta').value.trim();var parts=chunksOf(v);E.chunks.splice.apply(E.chunks,[i,1].concat(parts));E.open=null;E.mdMode=null;edCommit();renderEdit()}
    else if(a==='del'){if(confirm('Delete this piece?')){E.chunks.splice(i,1);E.open=null;edCommit();renderEdit()}}
    else if(a==='side'){var c=E.chunks[i],m2=c.match(/^(!\[[^\]]*\]\(\S+?\))(?:\{(right|left)\})?$/);
      var nx={'':'{right}',right:'{left}',left:''}[m2[2]||''];E.chunks[i]=m2[1]+nx;edCommit();renderEdit()}
    else if(a==='revert'){if(confirm('Remove my changes to this block and go back to the researched version?')){S.n[E.key]='';S.n[E.key+'base']='';S.d[E.key]=1;S.d[E.key+'base']=1;save();clearTimeout(noteTimer);pushNotes();finishEdit(y)}}
    else if(a==='done')finishEdit(y)};
  box.onchange=function(e){if(!E||!e.target)return;
    if(e.target.id==='edFile'){edPhotos(e.target.files,E.pendIdx,E.pendSide,E.pendPriv);e.target.value='';return}
    if(e.target.classList&&e.target.classList.contains('rt-sel')){var ck2=e.target.closest('.ck'),rt2=rtRestore(ck2),v2=e.target.value;if(rt2&&v2)rtTok(rt2,e.target.getAttribute('data-k'),v2);e.target.value=''}};
  box.onpointerdown=function(e){if(e.target.closest&&e.target.closest('.rt-bar button'))e.preventDefault()};
  box.onpaste=function(e){var t=e.target.closest&&e.target.closest('.rt');if(!t)return;var cd=e.clipboardData;if(cd&&cd.files&&cd.files.length)return;e.preventDefault();document.execCommand('insertText',false,cd?cd.getData('text/plain'):'')};
  /* drag and drop: pieces by their handle, photos from the computer */
  var tgt=function(e){var el=e.target.closest&&e.target.closest('.ck,.gap');if(!el)return -1;
    if(el.classList.contains('gap'))return +el.dataset.g;var r=el.getBoundingClientRect(),i=+el.dataset.i;return e.clientY>r.top+r.height/2?i+1:i};
  var mark=function(idx){box.querySelectorAll('.gap').forEach(function(g){g.classList.toggle('on',+g.dataset.g===idx)})};
  box.ondragstart=function(e){var gr=e.target.closest&&e.target.closest('.grab');if(!gr){return}var ck=gr.closest('.ck');E.drag=+ck.dataset.i;
    e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','ck');try{e.dataTransfer.setDragImage(ck,20,20)}catch(x){}};
  box.ondragover=function(e){var files=e.dataTransfer&&[].indexOf.call(e.dataTransfer.types||[],'Files')>-1;if(E.drag==null&&!files)return;e.preventDefault();mark(tgt(e))};
  box.ondragleave=function(e){if(!box.contains(e.relatedTarget))mark(-9)};
  box.ondragend=function(){E.drag=null;mark(-9)};
  box.ondrop=function(e){var idx=tgt(e);mark(-9);var fs=e.dataTransfer?[].filter.call(e.dataTransfer.files,isImg):[];
    if(fs.length){e.preventDefault();e.stopPropagation();edPhotos(fs,idx<0?E.chunks.length:idx,false);return}
    if(E.drag!=null&&idx>=0){e.preventDefault();e.stopPropagation();var f=E.drag;E.drag=null;edMove(f,idx)}};
  window.scrollTo(0,y)}
function finishEdit(y){var id=E.topic,bi=E.bi;E=null;document.body.classList.remove('editing');topic(id,bi);if(y!=null)window.scrollTo(0,y)}


/* ---- highlighter: four colours with a fixed meaning, saved as annotations (quote + position) ----
   Stored as JSON text in S.n['<topic>:<block>:hl'], synced like My own additions. Works on researched and on my own text. */
var HLC={y:'Key point',g:'I know it',b:'Review',r:'Exam trap'},HLCTX=null,HLPEND=null,hlWatch=null;
var HLKEY='<span class="hlkey"><span>Select text to highlight:</span>'+['y','g','b','r'].map(function(c){return '<span><i class="hld hl-'+c+'"></i>'+HLC[c]+'</span>'}).join('')+'</span>';
var HLSKIP='textarea,script,style,.myed,.editbar,.ck-tools,.gap,.rt-bar,.hlbub,[contenteditable="true"]';
function hlCtx(id,nb,bi){return nb?{key:id+':'+(bi+1)+':hl',sel:'.blk'}:{key:id+':hl',sel:'.notes-body'}}
function getHL(){if(!HLCTX)return [];try{var x=JSON.parse(S.n[HLCTX.key]||'[]');return Array.isArray(x)?x:[]}catch(e){return []}}
function setHL(x){S.n[HLCTX.key]=x.length?JSON.stringify(x):'';S.d[HLCTX.key]=1;save();clearTimeout(noteTimer);noteTimer=setTimeout(pushNotes,1500)}
function hlRoot(){return HLCTX&&document.querySelector(HLCTX.sel)}
function hlNodes(root){var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),r=[],n;
  while((n=w.nextNode())){var p=n.parentNode;if(!n.nodeValue||(p.closest&&p.closest(HLSKIP)))continue;
    if(/^\s*$/.test(n.nodeValue)&&/^(UL|OL|TABLE|TBODY|THEAD|TR)$/.test(p.nodeName))continue;r.push(n)}return r}
function hlText(root){return hlNodes(root).map(function(n){return n.nodeValue}).join('')}
function hlLocate(T,x){
  if(x.s!=null&&T.substr(x.s,x.q.length)===x.q)return x.s;
  var i=-1,first=-1;
  while((i=T.indexOf(x.q,i+1))>-1){if(first<0)first=i;
    var okp=!x.p||T.slice(Math.max(0,i-6),i)===x.p.slice(-6),oks=!x.x||T.substr(i+x.q.length,6)===x.x.slice(0,6);
    if(okp&&oks)return i}
  return first}
function hlUnwrap(root){var ms=root.querySelectorAll('mark.hl');for(var i=0;i<ms.length;i++){var m=ms[i],p=m.parentNode;while(m.firstChild)p.insertBefore(m.firstChild,m);p.removeChild(m)}root.normalize()}
function hlWrap(root,start,end,c,idx){
  var nodes=hlNodes(root),pos=0;
  for(var k=0;k<nodes.length;k++){var n=nodes[k],len=n.nodeValue.length,ns=Math.max(start,pos)-pos,ne=Math.min(end,pos+len)-pos;pos+=len;
    if(ne<=ns)continue;
    var mid=ns>0?n.splitText(ns):n;if(ne-ns<mid.nodeValue.length)mid.splitText(ne-ns);
    var mk=document.createElement('mark');mk.className='hl hl-'+c;mk.setAttribute('data-i',idx);mk.title=HLC[c];
    mid.parentNode.insertBefore(mk,mid);mk.appendChild(mid)}}
function applyHL(){
  var root=hlRoot();if(!root)return;hlUnwrap(root);
  var list=getHL();if(!list.length)return;var T=hlText(root);
  list.forEach(function(x,i){var s=hlLocate(T,x);if(s<0)return;hlWrap(root,s,s+x.q.length,x.c,i)})}
function hlRefresh(){var sl=window.getSelection();if(HLCTX&&!(sl&&!sl.isCollapsed))applyHL()}
function hlSel(){
  var sel=window.getSelection();if(!HLCTX||!sel||sel.isCollapsed||!sel.rangeCount)return null;
  var r=sel.getRangeAt(0),root=hlRoot();if(!root||!root.contains(r.commonAncestorContainer))return null;
  var ce=r.commonAncestorContainer;ce=ce.nodeType===1?ce:ce.parentNode;if(ce.closest&&ce.closest(HLSKIP))return null;
  var T='',s=-1,e=-1;
  hlNodes(root).forEach(function(n){var len=n.nodeValue.length,a=-1,b=-1;
    if(n===r.startContainer&&n===r.endContainer){a=r.startOffset;b=r.endOffset}
    else if(n===r.startContainer){a=r.startOffset;b=len}
    else if(n===r.endContainer){a=0;b=r.endOffset}
    else if(r.intersectsNode(n)){a=0;b=len}
    if(a>=0&&b>a){if(s<0)s=T.length+a;e=T.length+b}
    T+=n.nodeValue});
  if(s<0||e<=s)return null;
  var q=T.slice(s,e),lead=q.length-q.replace(/^\s+/,'').length;s+=lead;q=q.trim();e=s+q.length;
  if(q.length<2)return null;
  return {s:s,e:e,q:q,p:T.slice(Math.max(0,s-24),s),x:T.slice(e,e+24),rect:r.getBoundingClientRect()}}
var hb=document.createElement('div');hb.className='hlbub';hb.hidden=true;
hb.innerHTML=['y','g','b','r'].map(function(c){return '<button type="button" class="hlb hl-'+c+'" data-c="'+c+'" title="'+HLC[c]+'" aria-label="'+HLC[c]+'"></button>'}).join('')+'<button type="button" class="hlx" data-x="1" title="Remove highlight" aria-label="Remove highlight">✕</button>';
document.body.appendChild(hb);
function hlHide(){hb.hidden=true;HLPEND=null}
function hlShow(rect){
  hb.hidden=false;var w=hb.offsetWidth||190,coarse=window.matchMedia&&matchMedia('(pointer:coarse)').matches;
  var top=coarse?rect.bottom+14:rect.top-50;if(top<8)top=rect.bottom+12;if(top>innerHeight-60)top=innerHeight-60;
  hb.style.left=Math.min(Math.max(8,rect.left+rect.width/2-w/2),innerWidth-w-8)+'px';hb.style.top=top+'px'}
function hlApply(c){
  if(!HLPEND||!HLCTX)return;var root=hlRoot();if(!root)return;var list=getHL(),T=hlText(root);
  if(HLPEND.idx!=null){if(!list[HLPEND.idx])return;if(c)list[HLPEND.idx].c=c;else list.splice(HLPEND.idx,1)}
  else{var q=HLPEND.sel;list=list.filter(function(x){var s=hlLocate(T,x);return s<0||s+x.q.length<=q.s||s>=q.e});
    if(c)list.push({c:c,q:q.q,p:q.p,x:q.x,s:q.s})}
  setHL(list);applyHL();hlHide();var sl=window.getSelection();if(sl)sl.removeAllRanges()}
hb.addEventListener('pointerdown',function(e){e.preventDefault()});
hb.addEventListener('mousedown',function(e){e.preventDefault()});
hb.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.getAttribute('data-c'))hlApply(b.getAttribute('data-c'));else hlApply(null)});
document.addEventListener('selectionchange',function(){clearTimeout(hlWatch);hlWatch=setTimeout(function(){
  if(!HLCTX)return;var info=hlSel();
  if(info){HLPEND={sel:info};hlShow(info.rect)}else if(!HLPEND||HLPEND.idx==null)hlHide()},200)});
document.addEventListener('pointerdown',function(e){if(hb.hidden||hb.contains(e.target))return;if(e.target.closest&&e.target.closest('mark.hl'))return;hlHide()});
document.addEventListener('click',function(e){
  var m=e.target.closest&&e.target.closest('mark.hl');if(!m||!HLCTX)return;
  var sl=window.getSelection();if(sl&&!sl.isCollapsed)return;
  HLPEND={idx:+m.getAttribute('data-i')};hlShow(m.getBoundingClientRect())});

/* ---- region canvas: one long page per region, written freely (like OneNote).
   Saved as clean HTML in S.n['<topic>:canvas'] and synced to mynotes.json.
   Syllabus on the left; each piece can be linked to syllabus points (data-sy="a0,f3"). ---- */
var CV=null;
function cvKey(id){return id+':canvas'}
var CV_TAGS={P:1,DIV:1,SPAN:1,B:1,STRONG:1,I:1,EM:1,U:1,BR:1,H2:1,H3:1,UL:1,OL:1,LI:1,TABLE:1,TBODY:1,THEAD:1,TR:1,TH:1,TD:1,IMG:1,A:1};
var CV_DROP={SCRIPT:1,STYLE:1,IFRAME:1,OBJECT:1,EMBED:1,LINK:1,META:1,svg:1,SVG:1,TEMPLATE:1,FORM:1,INPUT:1,BUTTON:1,SELECT:1,TEXTAREA:1};
function cvClean(html){
  var tp=document.createElement('template');tp.innerHTML=html||'';
  (function walk(el){[].slice.call(el.childNodes).forEach(function(n){
    if(n.nodeType===3)return;
    if(n.nodeType!==1){n.remove();return}
    if(CV_DROP[n.tagName]){n.remove();return}
    walk(n);
    if(!CV_TAGS[n.tagName]){while(n.firstChild)n.parentNode.insertBefore(n.firstChild,n);n.remove();return}
    [].slice.call(n.attributes).forEach(function(a){var k=a.name,v=a.value,ok=false;
      if(k==='class')ok=/^[\w -]*$/.test(v);
      else if(k==='data-sy')ok=/^[aicf\d,]*$/.test(v);
      else if(k==='data-c')ok=v==='0'||v==='1';
      else if(k==='data-w')ok=/^\d{1,4}$/.test(v);
      else if(k==='data-f')ok=/^(l|r|c|free)$/.test(v);
      else if(k==='data-x')ok=/^\d{1,3}(\.\d+)?$/.test(v);
      else if(k==='data-y')ok=/^\d{1,6}$/.test(v);
      else if(k==='data-z')ok=/^[1-8](\.\d+)?$/.test(v);
      else if(k==='data-px'||k==='data-py')ok=/^-?\d(\.\d+)?$/.test(v);
      else if(k==='data-lock')ok=v==='1';
      else if(k==='data-l'||k==='data-t')ok=/^\d{1,5}$/.test(v);
      else if(k==='data-id')ok=/^s[\w]{3,14}$/.test(v);
      else if(k==='data-col')ok=/^\d$/.test(v);
      else if(k==='data-fold')ok=v==='1';
      else if(k==='data-src')ok=/^images\/uploads\/[\w-]+\/[\w]+\.jpg$/.test(v);
      else if(k==='data-priv')ok=v==='1';
      else if(k==='data-pins'){try{var j=JSON.parse(v);ok=Array.isArray(j)&&j.every(function(p){return typeof p.x==='number'&&typeof p.y==='number'&&typeof p.t==='string'})}catch(e){ok=false}}
      else if(k==='href')ok=/^(https:\/\/|#\/)/.test(v);
      if(!ok)n.removeAttribute(k)});
  })})(tp.content);
  return tp.innerHTML}
function cvText(html){var d=document.createElement('div');d.innerHTML=cvClean(html);return (d.textContent||'').replace(/\s+/g,' ').trim()}

var CV_FONTS=[['','Font'],['f-cal','Calibri'],['f-con','Consolas']];
var CV_SIZES=[['','Size (px)']].concat([10,11,12,13,14,15,16,18,20,22,24,28,32,36].map(function(n){return ['s-'+n,n+' px']}));
function tbB(a,label,title,extra){return '<button type="button" class="tb-b'+(extra||'')+'" data-cv="'+a+'" title="'+esc(title||label)+'" aria-label="'+esc(title||label)+'">'+label+'</button>'}
function cvLoad(d){var html=cvClean(S.n[cvKey(CV.id)]||'');d.innerHTML=html.trim()?html:'<p><br></p>';cvDecorate(d);cvCount();cvFit()}
function cvSerialize(d){var c=d.cloneNode(true);
  c.querySelectorAll('[data-ui]').forEach(function(x){x.remove()});
  c.querySelectorAll('[data-syl]').forEach(function(x){x.removeAttribute('data-syl')});
  c.querySelectorAll('.open,.sel,.flash,.pinmode,.miss,.zoomed,.locked,.dragging,.linking,.bx-on,.srcon').forEach(function(x){x.classList.remove('open','sel','flash','pinmode','miss','zoomed','locked','dragging','linking','bx-on','srcon')});
  c.querySelectorAll('[contenteditable]').forEach(function(x){x.removeAttribute('contenteditable')});
  c.querySelectorAll('img').forEach(function(x){x.removeAttribute('src')});
  c.querySelectorAll('[style]').forEach(function(x){x.removeAttribute('style')});
  var out=cvClean(c.innerHTML);return /^\s*(<p><br><\/p>)?\s*$/.test(out)?'':out}
function cvDecorate(root){
  root.querySelectorAll('[data-sy],[data-syl]').forEach(function(p){var s=(p.getAttribute('data-sy')||'').split(',').filter(Boolean);if(s.length)p.setAttribute('data-syl',cvSyl(s));else p.removeAttribute('data-syl')});
  root.querySelectorAll('span.cimg,span.cmap').forEach(cvMedia);
  root.querySelectorAll(':scope>.cbox').forEach(cvBox);
  root.querySelectorAll('.gbar>span[data-w]').forEach(function(s){s.style.width=Math.min(100,+s.getAttribute('data-w'))+'%'});
  root.querySelectorAll('.cnote').forEach(function(n){var w=+n.getAttribute('data-w');n.style.width=w?w+'px':'';if(!/\brem-[ygbr]\b/.test(n.className)){var o=n.classList.contains('trap')?'r':'y';n.className='cnote rem-'+o}if(!(n.firstElementChild&&n.firstElementChild.classList.contains('rem-t'))){var tt=document.createElement('div');tt.className='rem-t';tt.textContent='Title';n.insertBefore(tt,n.firstChild)}});
  root.querySelectorAll('a[href]').forEach(function(a){a.title='Ctrl+click to open'});
}
function cvSetPins(sp,pins){sp.setAttribute('data-pins',JSON.stringify(pins));cvPins(sp);cvChanged()}

function cvStatus(){var el=document.getElementById('cvSt');if(!el||!CV)return;var k=cvKey(CV.id);
  el.textContent=!GH?'Saved on this device only. Connect GitHub in the “⋯” menu to see it on your other devices.':(noteErr&&S.d[k]?'Saved on this device. Not synced yet ('+noteErr+'); it will retry.':(S.d[k]||CV.dirty?'Saving…':'Saved and synced.'))}
function cvChanged(){if(!CV)return;CV.dirty=true;cvStatus();clearTimeout(CV.timer);CV.timer=setTimeout(cvSave,700)}
function cvSave(){if(!CV)return;var d=document.getElementById('cvd');if(!d)return;var k=cvKey(CV.id),v=cvSerialize(d);
  CV.dirty=false;if((S.n[k]||'')!==v){S.n[k]=v;S.d[k]=1;save();clearTimeout(noteTimer);noteTimer=setTimeout(pushNotes,1500)}cvCount();cvStatus()}
function cvRange(){var d=document.getElementById('cvd'),s=window.getSelection();if(s&&s.rangeCount){var r=s.getRangeAt(0);if(d&&d.contains(r.commonAncestorContainer))return r}
  if(CV&&CV.r&&d&&d.contains(CV.r.commonAncestorContainer)){s.removeAllRanges();s.addRange(CV.r);return CV.r}return null}
function cvTop(n){var d=document.getElementById('cvd');if(!d||!n)return null;while(n&&n.parentNode!==d)n=n.parentNode;return n&&n.parentNode===d?n:null}
function cvCaretEnd(el){var r=document.createRange();r.selectNodeContents(el);r.collapse(false);var s=window.getSelection();s.removeAllRanges();s.addRange(r)}
function cvInsertBlock(html,inflow){if(!inflow&&cvFreeInsert(html))return;var d=document.getElementById('cvd'),r=cvRange(),tp=document.createElement('template');tp.innerHTML=html;var nodes=[].slice.call(tp.content.childNodes);
  var bxn=r&&(r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentNode),box=bxn&&bxn.closest&&bxn.closest('#cvd>.cbox'),host=box||d;
  var top=r?(function(n){n=n.nodeType===1?n:n.parentNode;while(n&&n.parentNode!==host)n=n.parentNode;return n&&n.parentNode===host&&!n.hasAttribute('data-ui')?n:null})(r.startContainer):d.lastElementChild;
  if(top&&top.tagName==='P'&&!top.textContent.trim()&&!top.querySelector('span.cimg,span.cmap')){nodes.forEach(function(n){host.insertBefore(n,top)});top.remove()}
  else if(top)nodes.slice().reverse().forEach(function(n){top.after(n)});else nodes.forEach(function(n){host.appendChild(n)});
  var last=nodes[nodes.length-1];if(!last.nextElementSibling){var p=document.createElement('p');p.innerHTML='<br>';last.after(p)}
  var focusEl=nodes[0].querySelector&&nodes[0].querySelector('h3,p,td,th,li')||nodes[0];d.focus();cvCaretEnd(focusEl);cvDecorate(d);cvChanged()}
function cvWrap(grp,cls){var r=cvRange();if(!r||r.collapsed)return;
  var root=r.commonAncestorContainer.nodeType===1?r.commonAncestorContainer:r.commonAncestorContainer.parentNode,tn=[];
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){return r.intersectsNode(n)&&n.data.length&&!(n.parentNode.closest&&n.parentNode.closest('[data-ui]'))?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}});
  while(w.nextNode())tn.push(w.currentNode);if(!tn.length)return;
  var sc=r.startContainer,so=r.startOffset,ec=r.endContainer,eo=r.endOffset,first=null,last=null;
  tn.forEach(function(n){var s=n===sc?so:0,e=n===ec?eo:n.data.length;if(s>=e)return;
    if(e<n.data.length)n.splitText(e);if(s>0)n=n.splitText(s);
    var p=n.parentNode,span;
    if(!cls)for(var a=p;a&&a.id!=='cvd';a=a.parentNode){if(a.tagName==='SPAN'&&a.className&&!a.classList.contains('cimg')&&!a.classList.contains('cmap'))a.className=a.className.split(/\s+/).filter(function(c){return c.indexOf(grp+'-')!==0}).join(' ')}
    if(cls){span=document.createElement('span');span.className=cls;p.insertBefore(span,n);span.appendChild(n)}else span=n;
    if(!first)first=span;last=span});
  document.querySelectorAll('#cvd span:not([class]),#cvd span[class=""]').forEach(function(s){if(!s.closest('[data-ui]')){while(s.firstChild)s.parentNode.insertBefore(s.firstChild,s);s.remove()}});
  if(first&&first.parentNode&&last.parentNode){var nr=document.createRange();nr.setStartBefore(first);nr.setEndAfter(last);var sl=window.getSelection();sl.removeAllRanges();sl.addRange(nr);CV.r=nr}
  cvChanged()}
function cvClear(){['hl','c','f','s'].forEach(function(g){cvWrap(g,'')})}
function cvPick(kind){CV.pend=kind;var f=document.getElementById('cvFile');f.value='';f.click()}
function cvPlaceMedia(kind,src,priv){var d=document.getElementById('cvd'),r=cvRange();
  var sp=document.createElement('span');sp.className=kind==='map'?'cmap':'cimg';sp.setAttribute('data-f',kind==='map'?'c':'r');sp.setAttribute('data-w',kind==='map'?'520':'300');if(priv)sp.setAttribute('data-priv','1');if(kind==='map')sp.setAttribute('data-pins','[]');
  var im=document.createElement('img');im.setAttribute('data-src',src);sp.appendChild(im);
  if(r){r.collapse(true);r.insertNode(sp)}
  else{var p=document.createElement('p');p.appendChild(sp);d.appendChild(p)}
  if(!sp.parentNode||sp.parentNode===d){var p2=document.createElement('p');sp.before(p2);p2.appendChild(sp)}
  cvMedia(sp);cvChanged()}
function cvTable(){return '<div class="ctw"><table><tbody><tr><th>Heading</th><th>Heading</th><th>Heading</th></tr><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></tbody></table></div>'}
function cvCell(){var r=cvRange();if(!r)return null;var n=r.startContainer;n=n.nodeType===1?n:n.parentNode;return n.closest('td,th')}
function cvColBox(){var r=cvRange();if(!r)return null;var n=r.startContainer;n=n.nodeType===1?n:n.parentNode;return n.closest('.ccol')}
function cvRemBox(){var r=cvRange();if(!r)return null;var n=r.startContainer;n=n.nodeType===1?n:n.parentNode;return n.closest('.cnote')}
function cvRemOp(a,v){var b=cvRemBox();if(!b)return;var d=document.getElementById('cvd');
  if(a==='remc'){b.className='cnote rem-'+v}
  else{var w=b.offsetWidth;if(a==='remf'){b.removeAttribute('data-w');b.style.width=''}
    else{w=Math.max(160,Math.min(d.clientWidth,w+(a==='remw'?80:-80)));if(w>=d.clientWidth){b.removeAttribute('data-w');b.style.width=''}else{b.setAttribute('data-w',w);b.style.width=w+'px'}}}
  cvChanged()}
function cvCtx(){var c=document.getElementById('cvCtx');if(!c)return;c.hidden=!(cvCell()||cvColBox());var rm=document.getElementById('cvRem');if(rm)rm.hidden=!cvRemBox();var sb=document.getElementById('cvSub');if(sb)sb.hidden=!srBox();var row=document.getElementById('cvCtxRow');if(row)row.classList.toggle('on',!c.hidden||(rm&&!rm.hidden)||(sb&&!sb.hidden))}
function cvTblOp(op){var cell=cvCell(),col=cvColBox();
  if(cell){var tr=cell.parentNode,tb=tr.parentNode,ix=[].indexOf.call(tr.children,cell);
    if(op==='addrow'){var nr=document.createElement('tr');[].forEach.call(tr.children,function(){var td=document.createElement('td');td.innerHTML='<br>';nr.appendChild(td)});tr.after(nr)}
    else if(op==='delrow'){if(tb.children.length>1)tr.remove()}
    else if(op==='addcol'){[].forEach.call(tb.children,function(row,ri){var c=document.createElement(row.children[0]&&row.children[0].tagName==='TH'?'th':'td');c.innerHTML=c.tagName==='TH'?'Heading':'<br>';row.children[ix].after(c)})}
    else if(op==='delcol'){if(tr.children.length>1)[].forEach.call(tb.children,function(row){if(row.children[ix])row.children[ix].remove()})}
    cvChanged();return}
  if(col){var box=col.parentNode;
    if(op==='addcol'||op==='addrow'){if(box.children.length<4){var nc=document.createElement('div');nc.className='ccol';nc.innerHTML='<h3>Title</h3><p>Write here.</p>';col.after(nc)}}
    else if(op==='delcol'||op==='delrow'){if(box.children.length>1&&confirm('Remove this column and what is in it?'))col.remove()}
    cvChanged()}}
function cvMove(dir){var r=cvRange();if(!r)return;var top=cvTop(r.startContainer);if(!top)return;var sib=dir<0?top.previousElementSibling:top.nextElementSibling;if(!sib)return;
  var keep=r.cloneRange();if(dir<0)sib.before(top);else sib.after(top);var s=window.getSelection();s.removeAllRanges();s.addRange(keep);top.scrollIntoView({block:'nearest'});cvChanged()}
function cvSyPop(){var r=cvRange(),pop=document.getElementById('syPop');if(!r){alert('Click inside the piece of your notes that you want to link first.');return}
  var top=cvTop(r.startContainer);if(!top)return;CV.syTop=top;
  var cur=(top.getAttribute('data-sy')||'').split(',').filter(Boolean);
  var row=function(x){return '<label class="syp-r"><input type="checkbox" value="'+x.id+'"'+(cur.indexOf(x.id)>-1?' checked':'')+'><span class="chip '+(x.lv==='A'?'cA':'lvF')+'">'+x.n+'</span><span>'+esc(x.t)+'</span></label>'};
  pop.innerHTML='<div class="syp-h"><b>Link this piece to the syllabus</b><button type="button" id="sypX" aria-label="Close">✕</button></div><p class="syp-q">“'+esc((top.textContent||'').trim().slice(0,90)||'Picture or empty piece')+'”</p><div class="syp-l">'+
    '<div class="syp-g">Advanced</div>'+CV.items.filter(function(x){return x.lv==='A'}).map(row).join('')+'<div class="syp-g">Foundation (I + C)</div>'+CV.items.filter(function(x){return x.lv==='F'}).map(row).join('')+'</div><div class="syp-f"><button type="button" class="prim" id="sypOk">Done</button></div>';
  pop.hidden=false;
  pop.querySelectorAll('input').forEach(function(cb){cb.onchange=function(){var v=[].filter.call(pop.querySelectorAll('input'),function(x){return x.checked}).map(function(x){return x.value});
    if(v.length)CV.syTop.setAttribute('data-sy',v.join(','));else CV.syTop.removeAttribute('data-sy');cvDecorate(document.getElementById('cvd'));cvCount();cvChanged()}});
  document.getElementById('sypX').onclick=document.getElementById('sypOk').onclick=function(){pop.hidden=true}}
function cvGoSy(k,btn){var d=document.getElementById('cvd'),list=[].filter.call(d.querySelectorAll('[data-sy]'),function(p){return (p.getAttribute('data-sy')||'').split(',').indexOf(k)>-1});
  document.querySelectorAll('.sy-it.on').forEach(function(b){if(b!==btn)b.classList.remove('on')});btn.classList.add('on');
  if(!list.length){btn.classList.add('none');setTimeout(function(){btn.classList.remove('none')},1400);return}
  var i=(CV.cyc[k]||0)%list.length;CV.cyc[k]=i+1;var el=list[i];
  var y=el.getBoundingClientRect().top+window.scrollY-150;window.scrollTo({top:y,behavior:'smooth'});
  d.querySelectorAll('.flash').forEach(function(x){x.classList.remove('flash')});el.classList.add('flash');setTimeout(function(){el.classList.remove('flash')},1800)}

function cvBind(d){
  var tb=document.getElementById('cvtb'),wrap=document.getElementById('cvwrap');
  try{document.execCommand('styleWithCSS',false,false)}catch(e){}
  if(!window.__cvSel){document.addEventListener('selectionchange',cvSelWatch);window.__cvSel=1}
  d.addEventListener('input',function(){cvChanged()});
  d.addEventListener('blur',function(){if(CV&&CV.dirty){clearTimeout(CV.timer);cvSave()}});
  d.addEventListener('paste',function(e){var cd=e.clipboardData;if(!cd)return;var fs=[].filter.call(cd.files||[],isImg);
    e.preventDefault();e.stopPropagation();
    var pf=[].filter.call(cd.files||[],isPdf);if(!fs.length&&pf.length)fs=pf;
    if(fs.length){cvUpload(fs[0],'img');return}
    var html=cd.getData('text/html'),txt=cd.getData('text/plain');
    if(html){var c=cvClean(html).replace(/ class="[^"]*"/g,'');document.execCommand('insertHTML',false,c)}else document.execCommand('insertText',false,txt)});
  d.addEventListener('drop',function(e){var fs=[].filter.call(e.dataTransfer&&e.dataTransfer.files||[],function(f){return isImg(f)||isPdf(f)});if(!fs.length)return;e.preventDefault();e.stopPropagation();
    var pos=cvPoint(e.clientX,e.clientY);if(pos){var s=window.getSelection();s.removeAllRanges();s.addRange(pos);CV.r=pos}cvUpload(fs[0],'img')});
  d.addEventListener('dragover',function(e){if(e.dataTransfer&&[].some.call(e.dataTransfer.items||[],function(x){return x.kind==='file'}))e.preventDefault()});
  d.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&CV.link){cvLinkEnd();return}
    if(e.key==='Enter'&&!e.shiftKey){var r=cvRange();if(!r)return;var n=r.startContainer;n=n.nodeType===1?n:n.parentNode;
      var rtt=n.closest('.rem-t');if(rtt){e.preventDefault();var nx=rtt.nextElementSibling;if(!nx){nx=document.createElement('p');nx.innerHTML='<br>';rtt.after(nx)}cvCaretEnd(nx);return}var p=n.closest('p,h3');var box=p&&p.parentNode&&p.parentNode.closest&&p.parentNode.closest('.cnote,.chide');
      if(p&&box&&p.parentNode===box&&!p.textContent.trim()&&p===box.lastElementChild&&box.children.length>1){e.preventDefault();var np=document.createElement('p');np.innerHTML='<br>';cvTop(box).after(np);p.remove();cvCaretEnd(np);cvChanged()}}
    if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&/^[biu]$/i.test(e.key)){e.preventDefault();document.execCommand({b:'bold',i:'italic',u:'underline'}[e.key.toLowerCase()]);cvChanged()}});
  d.addEventListener('click',function(e){var bbt=e.target.closest('#cvd>.cbox>.bx-bar [data-b]');if(bbt){cvBoxOp(bbt.closest('.cbox'),bbt.dataset.b);return}
    var shd=e.target.closest('#cvd>.subr>.subr-h');if(shd&&e.offsetX<36){var sb2=shd.parentNode;if(sb2.getAttribute('data-fold')==='1')sb2.removeAttribute('data-fold');else sb2.setAttribute('data-fold','1');cvChanged();return}
    var a=e.target.closest('a[href]');if(a&&(e.ctrlKey||e.metaKey)){e.preventDefault();if(/^#\//.test(a.getAttribute('href')))location.hash=a.getAttribute('href');else window.open(a.href,'_blank','noopener');return}
    var li=e.target.closest('ul.cl>li');if(li&&e.offsetX<26){li.setAttribute('data-c',li.getAttribute('data-c')==='1'?'0':'1');cvChanged()}
    var hd=e.target.closest('.chide');if(hd&&!hd.classList.contains('open'))hd.classList.add('open');
    d.querySelectorAll('span.sel').forEach(function(s){if(!s.contains(e.target))s.classList.remove('sel')});
    var m=e.target.closest('span.cimg,span.cmap');if(m){if(m.getAttribute('data-lock')!=='1'||e.target.closest('.m-lock'))m.classList.add('sel');var mb=e.target.closest('[data-m]');if(mb)cvMediaOp(m,mb.dataset.m);
      else if(m.classList.contains('pinmode')&&e.target.tagName==='IMG'){var r=e.target.getBoundingClientRect(),x=Math.round((e.clientX-r.left)/r.width*1000)/10,y=Math.round((e.clientY-r.top)/r.height*1000)/10;
        var nm=prompt('Name this pin (for example Château Margaux):');m.classList.remove('pinmode');if(nm&&nm.trim()){var pins=JSON.parse(m.getAttribute('data-pins')||'[]');pins.push({x:x,y:y,t:nm.trim().slice(0,80)});cvSetPins(m,pins)}}}});
  d.addEventListener('pointerdown',cvPointerDown);
  d.addEventListener('pointerup',function(){setTimeout(function(){var ch=false;d.querySelectorAll('.cnote').forEach(function(n){if(!n.style.width)return;var w=Math.round(n.offsetWidth);if(w>=d.clientWidth-2){if(n.hasAttribute('data-w')){n.removeAttribute('data-w');n.style.width='';ch=true}return}if(+n.getAttribute('data-w')!==w){n.setAttribute('data-w',w);ch=true}});if(ch)cvChanged()},0)});
  d.addEventListener('wheel',cvWheel,{passive:false});
  if(!window.__cvRs){window.addEventListener('resize',function(){var dd=document.getElementById('cvd');if(dd){dd.querySelectorAll(':scope>span[data-f="free"]').forEach(cvPlace);cvFit()}});window.__cvRs=1}
  tb.addEventListener('mousedown',function(e){if(e.target.closest('button'))e.preventDefault()});
  tb.addEventListener('click',function(e){var b=e.target.closest('button[data-cv]');if(!b)return;var a=b.dataset.cv,v=b.dataset.v;
    if(b.classList.contains('ins-it')){document.getElementById('insMenu').hidden=true;document.getElementById('insBtn').setAttribute('aria-expanded','false')}
    if(a!=='sy'&&a!=='undo'&&a!=='redo')cvRange();
    var ex=function(c,arg){document.execCommand(c,false,arg||null);cvChanged()};
    if(a==='bold'||a==='italic'||a==='underline')ex(a);
    else if(a==='col')cvWrap('c',v);else if(a==='hl')cvWrap('hl',v);else if(a==='clear')cvClear();
    else if(a==='h2'||a==='h3'||a==='p')ex('formatBlock',a.toUpperCase());
    else if(a==='ul')ex('insertUnorderedList');else if(a==='ol')ex('insertOrderedList');
    else if(a==='check')cvInsertBlock('<ul class="cl"><li data-c="0">First thing</li><li data-c="0">Second thing</li></ul>');
    else if(a==='img'||a==='map')cvPick(a);
    else if(a==='table')cvInsertBlock(cvTable());
    else if(a==='cols')cvInsertBlock('<div class="ccols"><div class="ccol"><h3>Title</h3><p>Write here.</p></div><div class="ccol"><h3>Title</h3><p>Write here.</p></div></div>');
    else if(a==='box')cvBoxNew();
    else if(a==='rem'){cvInsertBlock('<div class="cnote rem-y" data-w="360"><div class="rem-t">Title</div><p><br></p></div>');var rt=cvRemBox();rt=rt&&rt.querySelector('.rem-t');if(rt){var rr=document.createRange();rr.selectNodeContents(rt);var ss=getSelection();ss.removeAllRanges();ss.addRange(rr)}}
    else if(a==='remc'||a==='remn'||a==='remw'||a==='remf')cvRemOp(a,v);
    else if(a==='hide')cvInsertBlock('<div class="chide open"><p>Write the answer here. It stays blurred until you click it.</p></div>');
    else if(a==='link'){var r=cvRange();if(!r||r.collapsed){alert('Select the words you want to turn into a link first.');return}var u=prompt('Paste the address (https://…) or a page of this site (#/t/bordeaux):','https://');if(!u)return;u=u.trim();if(!/^(https:\/\/|#\/)/.test(u)){alert('The link must start with https:// or #/');return}ex('createLink',u);cvDecorate(d)}
    else if(a==='up')cvMove(-1);else if(a==='down')cvMove(1);
    else if(a==='undo'||a==='redo'){d.focus();ex(a)}
    else if(/^(add|del)(row|col)$/.test(a))cvTblOp(a);
    else if(a==='sy')cvLinkStart();
    else if(a==='subr')srInsert();else if(a==='mem')memOpen();else if(a==='src'||a==='sfold'||a==='sunpin')srOp(a,v);
    cvCtx()});
  tb.querySelectorAll('select').forEach(function(s){s.onchange=function(){cvRange();var k=s.dataset.cv;
    if(k==='block'){if(s.value){d.focus();cvRange();document.execCommand('formatBlock',false,s.value.toUpperCase());cvChanged()}}else cvWrap(k==='font'?'f':'s',s.value);s.selectedIndex=0;d.focus()}});
  var ib=document.getElementById('insBtn'),im=document.getElementById('insMenu');
  ib.onclick=function(){var o=im.hidden;im.hidden=!o;ib.setAttribute('aria-expanded',o)};
  if(!window.__cvIns){document.addEventListener('mousedown',function(e){var m=document.getElementById('insMenu');if(m&&!m.hidden&&!e.target.closest('.tb-ins')){m.hidden=true;var b2=document.getElementById('insBtn');if(b2)b2.setAttribute('aria-expanded','false')}});window.__cvIns=1}
  document.getElementById('syLinkDone').onclick=function(){cvLinkEnd()};
  document.getElementById('cvFile').onchange=function(e){var f=e.target.files&&e.target.files[0];if(f)cvUpload(f,CV.pend||'img')};
  document.getElementById('syHide').onclick=function(){S.syHide=1;save();wrap.classList.add('syhid')};
  document.getElementById('syOpen').onclick=function(){S.syHide=0;save();wrap.classList.remove('syhid')};
  document.querySelectorAll('.sy-g').forEach(function(g){g.onclick=function(){var l=g.nextElementSibling,open=l.hidden;l.hidden=!open;g.setAttribute('aria-expanded',open);if(!CV.link){S.syO=S.syO||{A:1};S.syO[g.dataset.g]=open?1:0;save()}}});
  document.querySelectorAll('.sy-it').forEach(function(b){b.onclick=function(){if(CV.link)cvLinkToggle(b.dataset.sy);else cvGoSy(b.dataset.sy,b)}});
}
if(!window.__memEsc){document.addEventListener('keydown',function(e){if(e.key==='Escape'&&document.getElementById('memo'))memClose()});window.__memEsc=1}
function cvSelWatch(){if(!CV)return;var d=document.getElementById('cvd');if(!d)return;var s=window.getSelection();if(s&&s.rangeCount&&d.contains(s.getRangeAt(0).commonAncestorContainer)){CV.r=s.getRangeAt(0).cloneRange();cvCtx()}}
var PDFJS='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/',pdfLib=null;
function isPdf(f){return f&&(f.type==='application/pdf'||/\.pdf$/i.test(f.name||''))}
function pdfToImage(file){var st=document.getElementById('cvSt');if(st)st.textContent='Turning the PDF into an image…';
  if(!pdfLib)pdfLib=import(PDFJS+'pdf.min.mjs').then(function(m){m.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.mjs';return m});
  return pdfLib.then(function(lib){return file.arrayBuffer().then(function(buf){return lib.getDocument({data:buf,isEvalSupported:false}).promise})}).then(function(doc){
    var n=1;if(doc.numPages>1){var a=prompt('This PDF has '+doc.numPages+' pages. Which page do you want as the picture?','1');if(a===null)return null;n=Math.max(1,Math.min(doc.numPages,parseInt(a,10)||1))}
    return doc.getPage(n).then(function(pg){var v0=pg.getViewport({scale:1}),sc=Math.min(4,2600/Math.max(v0.width,v0.height)),v=pg.getViewport({scale:sc});
      var c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);var ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
      return pg.render({canvasContext:ctx,viewport:v}).promise.then(function(){return new Promise(function(ok){c.toBlob(function(b){ok(b?new File([b],(file.name||'map').replace(/\.pdf$/i,'')+'.jpg',{type:'image/jpeg'}):null)},'image/jpeg',0.92)})})})})
  .catch(function(){alert('That PDF could not be opened as a picture. Try saving the page as JPG or PNG.');return null}).then(function(f){cvStatus();return f})}
function cvUpload(file,kind){if(isPdf(file)){var keep0=CV.r;pdfToImage(file).then(function(f){if(f&&CV){CV.r=keep0;cvUpload(f,kind)}});return}var priv=!!(document.getElementById('cvPriv')||{}).checked;var keep=CV.r;
  addFiles(CV.id,[file],priv).then(function(ids){if(!ids.length||!CV)return;if(keep){var s=window.getSelection();s.removeAllRanges();s.addRange(keep);CV.r=keep}
    cvPlaceMedia(kind,'images/uploads/'+CV.id+'/'+ids[0]+'.jpg',priv);var pc=document.getElementById('cvPriv');if(pc)pc.checked=false})}
function cvPoint(x,y){var r=null;if(document.caretRangeFromPoint)r=document.caretRangeFromPoint(x,y);else if(document.caretPositionFromPoint){var p=document.caretPositionFromPoint(x,y);if(p){r=document.createRange();r.setStart(p.offsetNode,p.offset)}}
  var d=document.getElementById('cvd');if(!r||!d.contains(r.startContainer))return null;var n=r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentNode;if(n.closest('span.cimg,span.cmap'))return null;r.collapse(true);return r}
var LOCK_SVG='<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
var UNLOCK_SVG='<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 5.8-1" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
function mz(sp){return {z:Math.max(1,+sp.getAttribute('data-z')||1),x:+sp.getAttribute('data-px')||0,y:+sp.getAttribute('data-py')||0}}
function cvApplyZoom(sp){var im=sp.querySelector('img'),v=mz(sp);if(!im)return;
  var lim=(v.z-1)/2;v.x=Math.max(-lim,Math.min(lim,v.x));v.y=Math.max(-lim,Math.min(lim,v.y));
  if(v.z>1){sp.setAttribute('data-z',Math.round(v.z*100)/100);sp.setAttribute('data-px',Math.round(v.x*1000)/1000);sp.setAttribute('data-py',Math.round(v.y*1000)/1000)}
  else{sp.removeAttribute('data-z');sp.removeAttribute('data-px');sp.removeAttribute('data-py')}
  im.style.transform=v.z>1?'translate('+(v.x*100)+'%,'+(v.y*100)+'%) scale('+v.z+')':'';
  sp.classList.toggle('zoomed',v.z>1);cvPins(sp)}
function pinXY(sp,x,y){var v=mz(sp);return {l:50+(x/100-.5)*v.z*100+v.x*100,t:50+(y/100-.5)*v.z*100+v.y*100}}
function cvPlace(sp){var d=document.getElementById('cvd');if(!d)return;
  if(sp.getAttribute('data-f')!=='free'){sp.style.left=sp.style.top='';return}
  var W=d.clientWidth,w=Math.min(sp.offsetWidth||+sp.getAttribute('data-w')||300,W),x=(+sp.getAttribute('data-x')||0)/100*W;
  sp.style.left=Math.max(0,Math.min(W-w,x))+'px';sp.style.top=(+sp.getAttribute('data-y')||0)+'px'}
function cvMob(){return !!(window.matchMedia&&matchMedia('(max-width:860px)').matches)}
function cvFit(){var d=document.getElementById('cvd');if(!d)return;if(cvMob()){d.style.minHeight=d.style.minWidth='';return}var mx=0,mw=0;
  d.querySelectorAll(':scope>span[data-f="free"],:scope>.cbox').forEach(function(s){mx=Math.max(mx,s.offsetTop+s.offsetHeight);if(s.classList.contains('cbox'))mw=Math.max(mw,s.offsetLeft+s.offsetWidth)});d.style.minHeight=mx?(mx+60)+'px':'';d.style.minWidth=mw>d.parentNode.clientWidth-60?(mw+30)+'px':''}
function cvMedia(sp){sp.setAttribute('contenteditable','false');
  sp.querySelectorAll('[data-ui]').forEach(function(x){x.remove()});
  var w=+sp.getAttribute('data-w')||(sp.classList.contains('cmap')?520:300);sp.style.width=w+'px';
  var im=sp.querySelector('img');if(!im){sp.remove();return}
  im.setAttribute('draggable','false');im.alt=sp.classList.contains('cmap')?'Map':'Image';
  var src=im.getAttribute('data-src');if(src&&!im.getAttribute('src'))im.src=src;
  im.onerror=function(){sp.classList.add('miss')};im.onload=function(){cvFit()};
  fixLocalImgs(sp);
  var lk=sp.getAttribute('data-lock')==='1';sp.classList.toggle('locked',lk);
  var ui=document.createElement('span');ui.setAttribute('data-ui','1');ui.className='m-ui';
  ui.innerHTML='<button type="button" data-m="move" class="m-mv" title="Drag to move it anywhere">⠿ Move</button><button type="button" data-m="l" title="Back into the text, text on the right">◧</button><button type="button" data-m="c" title="Back into the text, on its own line">▣</button><button type="button" data-m="r" title="Back into the text, text on the left">◨</button><button type="button" data-m="smaller" title="Smaller frame">−</button><button type="button" data-m="bigger" title="Bigger frame">+</button><button type="button" data-m="zout" title="Zoom out">Zoom −</button><button type="button" data-m="zin" title="Zoom in (or use the mouse wheel)">Zoom +</button>'+'<button type="button" data-m="pin" title="Click the picture to add a pin">Add pin</button>'+'<button type="button" data-m="del" title="Remove">✕</button>';
  sp.appendChild(ui);
  var lb=document.createElement('button');lb.type='button';lb.setAttribute('data-ui','1');lb.className='m-lock';lb.setAttribute('data-m','lock');lb.title=lk?'Locked. Click to unlock':'Lock it here';lb.setAttribute('aria-label',lb.title);lb.innerHTML=lk?LOCK_SVG:UNLOCK_SVG;sp.appendChild(lb);
  var miss=document.createElement('span');miss.setAttribute('data-ui','1');miss.className='m-miss';miss.textContent=sp.getAttribute('data-priv')==='1'?'This picture is kept on another device only.':'Picture not available yet.';sp.appendChild(miss);
  var hd=document.createElement('span');hd.setAttribute('data-ui','1');hd.className='m-rs';hd.title='Drag to resize';sp.appendChild(hd);
  cvApplyZoom(sp);cvPlace(sp)}
function cvPins(sp){sp.querySelectorAll('.pin').forEach(function(x){x.remove()});
  var pins=[];try{pins=JSON.parse(sp.getAttribute('data-pins')||'[]')}catch(e){}
  pins.forEach(function(p,i){var b=document.createElement('span'),q=pinXY(sp,p.x,p.y);b.setAttribute('data-ui','1');b.className='pin';b.dataset.i=i;b.style.left=q.l+'%';b.style.top=q.t+'%';b.innerHTML='<i></i><em></em>';b.querySelector('em').textContent=p.t;b.title=p.t+' (drag to move, click to rename)';sp.appendChild(b)})}
function cvToFlow(m,f){var d=document.getElementById('cvd');
  if(m.getAttribute('data-f')==='free'){var rc=m.getBoundingClientRect();m.style.visibility='hidden';var r=cvPoint(rc.left+4,rc.top+4);m.style.visibility='';
    m.removeAttribute('data-x');m.removeAttribute('data-y');
    if(r){r.insertNode(m)}else{var p=document.createElement('p');p.appendChild(m);d.appendChild(p)}
    if(m.parentNode===d){var p2=document.createElement('p');m.before(p2);p2.appendChild(m)}}
  m.setAttribute('data-f',f);cvPlace(m);cvFit()}
function cvMediaOp(m,op){var w=+m.getAttribute('data-w')||300,lk=m.getAttribute('data-lock')==='1';
  if(op==='lock'){if(lk)m.removeAttribute('data-lock');else{m.setAttribute('data-lock','1');m.classList.remove('sel','pinmode')}cvMedia(m);cvChanged();return}
  if(lk)return;
  if(op==='l'||op==='c'||op==='r')cvToFlow(m,op);
  else if(op==='smaller'||op==='bigger'){w=Math.max(120,Math.min(1100,w+(op==='bigger'?60:-60)));m.setAttribute('data-w',w);m.style.width=w+'px';cvPlace(m);cvFit()}
  else if(op==='zin'||op==='zout'){var v=mz(m);m.setAttribute('data-z',Math.max(1,Math.min(8,v.z*(op==='zin'?1.25:0.8))));cvApplyZoom(m)}
  else if(op==='pin'){m.classList.toggle('pinmode');return}
  else if(op==='move')return;
  else if(op==='del'){if(!confirm('Remove this picture from your notes?'))return;m.remove();cvFit()}
  cvChanged()}
function cvFreeStart(m,e){if(cvMob())return;var d=document.getElementById('cvd'),dr=d.getBoundingClientRect(),rc=m.getBoundingClientRect(),ox=e.clientX-rc.left,oy=e.clientY-rc.top,moved=false;
  var mv=function(ev){if(!moved&&Math.abs(ev.clientX-e.clientX)+Math.abs(ev.clientY-e.clientY)<6)return;
    if(!moved){moved=true;m.classList.add('dragging');if(m.getAttribute('data-f')!=='free'){var par=m.parentNode;m.setAttribute('data-f','free');d.appendChild(m);if(par&&par!==d&&par.tagName==='P'&&!par.textContent.trim()&&!par.querySelector('span.cimg,span.cmap'))par.innerHTML='<br>'}}
    dr=d.getBoundingClientRect();var W=d.clientWidth,x=Math.max(0,Math.min(W-m.offsetWidth,ev.clientX-dr.left-ox)),y=Math.max(0,ev.clientY-dr.top-oy);
    m.setAttribute('data-x',Math.round(x/W*1000)/10);m.setAttribute('data-y',Math.round(y));cvPlace(m);cvFit()};
  var up=function(){document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);m.classList.remove('dragging');if(moved)cvChanged();else m.classList.add('sel')};
  document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up)}
/* every insert becomes a free box you can move and lock; inside an existing box it stays in that box */
function cvFreeInsert(html){var d=document.getElementById('cvd'),r=cvRange();if(!d)return false;
  var n=r&&(r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentNode);if(n&&n.closest&&n.closest('#cvd>.cbox'))return false;
  var dr=d.getBoundingClientRect(),y=0;if(r){var rc=r.getBoundingClientRect();if(!rc||(!rc.top&&!rc.bottom)){var tp=n&&cvTop(n);rc=tp?tp.getBoundingClientRect():null}if(rc)y=rc.bottom-dr.top+12}
  if(!y)y=Math.max(0,150-dr.top);
  var fb=0;[].forEach.call(d.children,function(c){if(c.classList.contains('cbox')||c.getAttribute('data-f')==='free')return;fb=Math.max(fb,c.offsetTop+c.offsetHeight)});y=Math.max(y,fb+16);
  var bxs=[].slice.call(d.querySelectorAll(':scope>.cbox')),moved=true,guard=0;while(moved&&guard++<50){moved=false;bxs.forEach(function(o){var ot=o.offsetTop,ob=ot+o.offsetHeight,ol=o.offsetLeft;if(ol<640&&ob>y-4&&ot<y+70){y=ob+12;moved=true}})}
  var w=/class="(ctw|ccols)"/.test(html)?Math.min(640,d.clientWidth):/class="cnote/.test(html)?380:320;
  var b=document.createElement('div');b.className='cbox';b.setAttribute('data-l','0');b.setAttribute('data-t',Math.round(Math.max(0,y)));b.setAttribute('data-w',w);b.innerHTML=html;
  d.appendChild(b);cvBox(b);cvDecorate(d);cvFit();
  var f=b.querySelector('.rem-t,h3,td,th,li,p')||b;d.focus();var rr=document.createRange();rr.selectNodeContents(f);if(!f.classList||!f.classList.contains('rem-t'))rr.collapse(false);var s=getSelection();s.removeAllRanges();s.addRange(rr);CV.r=rr;
  b.scrollIntoView({block:'nearest'});cvChanged();return true}
/* a small handle appears beside any piece of written text: drag it to turn the piece into a free box */
function cvHandle(d){var cv=d.closest('.cv');if(!cv||cv.querySelector('.pc-h'))return;var h=document.createElement('div');h.className='pc-h';h.title='Drag to move this freely';h.setAttribute('aria-hidden','true');h.textContent='⠿';cv.appendChild(h);var cur=null;
  d.addEventListener('mousemove',function(e){var tg=e.target.closest&&e.target.closest('#cvd>*');
    if(!tg||tg.classList.contains('cbox')||tg.tagName==='SPAN'||(!tg.textContent.trim()&&!tg.querySelector('img,table'))){h.style.display='none';cur=null;return}
    cur=tg;var cr=cv.getBoundingClientRect(),r=tg.getBoundingClientRect();h.style.display='block';h.style.top=(r.top-cr.top+cv.scrollTop+2)+'px';h.style.left=(r.left-cr.left+cv.scrollLeft-22)+'px'});
  cv.addEventListener('mouseleave',function(){h.style.display='none'});
  h.addEventListener('pointerdown',function(e){if(!cur)return;e.preventDefault();var p=cur,dr=d.getBoundingClientRect(),r=p.getBoundingClientRect();
    var b=document.createElement('div');b.className='cbox';b.setAttribute('data-l',Math.max(0,Math.round(r.left-dr.left)));b.setAttribute('data-t',Math.max(0,Math.round(r.top-dr.top)));b.setAttribute('data-w',Math.max(160,Math.round(r.width)));
    p.before(b);b.appendChild(p);d.appendChild(b);cvBox(b);h.style.display='none';cur=null;cvFit();cvBoxDrag(b,e,false)})}

/* ---- text boxes that move freely (OneNote style) ---- */
function cvBox(b){b.querySelectorAll(':scope>[data-ui]').forEach(function(x){x.remove()});
  var lk=b.getAttribute('data-lock')==='1';b.classList.toggle('locked',lk);
  b.style.left=(+b.getAttribute('data-l')||0)+'px';b.style.top=(+b.getAttribute('data-t')||0)+'px';b.style.width=(+b.getAttribute('data-w')||320)+'px';
  var bar=document.createElement('div');bar.setAttribute('data-ui','1');bar.setAttribute('contenteditable','false');bar.className='bx-bar';bar.title=lk?'Locked':'Drag to move';
  var inf=b.querySelector('.bx-src,[data-sy]')?'<button type="button" data-b="info" class="bx-i" title="Sources and syllabus" aria-label="Sources and syllabus" aria-pressed="'+(b.classList.contains('srcon')?'true':'false')+'">i</button>':'';
  bar.innerHTML=inf+'<span class="bx-grip">'+(lk?'':'⠿')+'</span><button type="button" data-b="lock" class="bx-lk" title="'+(lk?'Unlock':'Lock it here')+'" aria-label="'+(lk?'Unlock':'Lock it here')+'">'+(lk?LOCK_SVG:UNLOCK_SVG)+'</button>'+(lk?'':'<button type="button" data-b="del" title="Delete this box" aria-label="Delete this box">✕</button>');
  b.insertBefore(bar,b.firstChild);
  if(!lk){var rs=document.createElement('div');rs.setAttribute('data-ui','1');rs.setAttribute('contenteditable','false');rs.className='bx-rs';rs.title='Drag to change the width';b.appendChild(rs)}}
function cvBoxOp(b,op){if(op==='info'){b.classList.toggle('srcon');cvBox(b);return}
  if(op==='lock'){if(b.getAttribute('data-lock')==='1')b.removeAttribute('data-lock');else b.setAttribute('data-lock','1');cvBox(b);cvChanged()}
  else if(op==='del'){if(confirm('Delete this box and everything in it?')){b.remove();cvFit();cvChanged()}}}
function cvBoxDrag(b,e,resize){if(cvMob())return;if(b.getAttribute('data-lock')==='1')return;e.preventDefault();var sx=e.clientX,sy=e.clientY,l0=+b.getAttribute('data-l')||0,t0=+b.getAttribute('data-t')||0,w0=b.offsetWidth,moved=false;b.classList.add('bx-on');
  var mv=function(ev){var dx=ev.clientX-sx,dy=ev.clientY-sy;if(!moved&&Math.abs(dx)+Math.abs(dy)<3)return;moved=true;
    if(resize){var w=Math.max(160,Math.round(w0+dx));b.setAttribute('data-w',w);b.style.width=w+'px'}
    else{var l=Math.max(0,Math.round(l0+dx)),tp=Math.max(0,Math.round(t0+dy));b.setAttribute('data-l',l);b.setAttribute('data-t',tp);b.style.left=l+'px';b.style.top=tp+'px'}cvFit()};
  var up=function(){document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);b.classList.remove('bx-on');if(moved)cvChanged()};
  document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up)}
function cvBoxNew(){var d=document.getElementById('cvd'),n=d.querySelectorAll(':scope>.cbox').length,dr=d.getBoundingClientRect();
  var top=Math.max(0,Math.round(150-dr.top))+((n%4)*24),left=(n%4)*24+Math.min(n,3)*0;
  var b=document.createElement('div');b.className='cbox';b.setAttribute('data-l',left);b.setAttribute('data-t',top);b.setAttribute('data-w','320');b.innerHTML='<h3>Title</h3><p><br></p>';
  d.appendChild(b);cvBox(b);cvFit();var h=b.querySelector('h3'),r=document.createRange();r.selectNodeContents(h);var s=getSelection();s.removeAllRanges();s.addRange(r);d.focus();CV.r=r;cvChanged()}
function cvPointerDown(e){var d=document.getElementById('cvd');
  var bxh=e.target.closest('#cvd>.cbox>.bx-bar,#cvd>.cbox>.bx-rs');if(bxh){if(e.target.closest('[data-b]'))return;cvBoxDrag(bxh.parentNode,e,bxh.classList.contains('bx-rs'));return}
  var m0=e.target.closest('span.cimg,span.cmap');if(!m0||e.button>0)return;
  var lk=m0.getAttribute('data-lock')==='1';
  if(e.target.closest('.m-lock'))return;
  if(lk){return}
  var pin=e.target.closest('.pin');if(pin){var m=m0,im=m.querySelector('img'),rc=im.getBoundingClientRect(),moved=false,i=+pin.dataset.i;e.preventDefault();pin.setPointerCapture(e.pointerId);
    pin.onpointermove=function(ev){moved=true;var x=Math.max(0,Math.min(100,(ev.clientX-rc.left)/rc.width*100)),y=Math.max(0,Math.min(100,(ev.clientY-rc.top)/rc.height*100)),q=pinXY(m,x,y);pin.dataset.x=x;pin.dataset.y=y;pin.style.left=q.l+'%';pin.style.top=q.t+'%'};
    pin.onpointerup=function(){pin.onpointermove=pin.onpointerup=null;var pins=JSON.parse(m.getAttribute('data-pins')||'[]');if(!pins[i])return;
      if(moved){pins[i].x=Math.round(+pin.dataset.x*10)/10;pins[i].y=Math.round(+pin.dataset.y*10)/10;cvSetPins(m,pins)}
      else{var nt=prompt('Pin name (leave it empty to delete the pin):',pins[i].t);if(nt===null)return;if(!nt.trim())pins.splice(i,1);else pins[i].t=nt.trim().slice(0,80);cvSetPins(m,pins)}};return}
  var rs=e.target.closest('.m-rs');if(rs){var mm=m0,x0=e.clientX,w0=mm.offsetWidth;e.preventDefault();rs.setPointerCapture(e.pointerId);
    rs.onpointermove=function(ev){var w=Math.max(120,Math.min(d.clientWidth,Math.round(w0+ev.clientX-x0)));mm.style.width=w+'px';mm.setAttribute('data-w',w);cvFit()};
    rs.onpointerup=function(){rs.onpointermove=rs.onpointerup=null;cvPlace(mm);cvChanged()};return}
  if(e.target.closest('.m-mv')){e.preventDefault();cvFreeStart(m0,e);return}
  if(e.target.closest('[data-m]'))return;
  if(e.target.tagName!=='IMG'||m0.classList.contains('pinmode'))return;
  e.preventDefault();
  if(m0.classList.contains('zoomed')){var v=mz(m0),sx=e.clientX,sy=e.clientY,W=m0.offsetWidth,H=m0.offsetHeight,px=v.x,py=v.y,pm=false;
    var mv=function(ev){pm=true;m0.setAttribute('data-px',px+(ev.clientX-sx)/W);m0.setAttribute('data-py',py+(ev.clientY-sy)/H);cvApplyZoom(m0)};
    var up=function(){document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);m0.classList.add('sel');if(pm)cvChanged()};
    document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up);return}
  cvFreeStart(m0,e)}
function cvWheel(e){var m=e.target.closest&&e.target.closest('span.cimg.sel,span.cmap.sel');if(!m||m.getAttribute('data-lock')==='1')return;e.preventDefault();
  var v=mz(m);m.setAttribute('data-z',Math.max(1,Math.min(8,v.z*(e.deltaY<0?1.12:0.89))));cvApplyZoom(m);cvChanged()}

var LV={I:'Introductory',C:'Certified',IC:'Introductory + Certified',A:'Advanced'},LV_ORD={I:0,IC:1,C:2,A:3};
function syItems(t){var s=(window.CMS_SYL||{})[t.id]||{},o=[];
  function add(arr,lv){(arr||[]).forEach(function(x,i){o.push({id:lv.toLowerCase()+i,lv:lv,t:x,n:lv+(i+1)})})}
  if(s.IC&&s.IC.length)add(s.IC,'IC');else{add(s.I,'I');add(s.C,'C')}
  add(t.adv,'A');return o}
function cvSyl(ids){var m={};CV.items.forEach(function(x){m[x.id]=x});
  return ids.map(function(k){return m[k]}).filter(Boolean).sort(function(p,q){return LV_ORD[p.lv]-LV_ORD[q.lv]||(+p.n.replace(/\D/g,''))-(+q.n.replace(/\D/g,''))}).map(function(x){return x.n}).join(' · ')}
function cvToolbar(){
  var ins=[['box','Text box','Moves freely like in OneNote, with a lock'],['img','Image','JPG, PNG or PDF. Pins, zoom and lock'],['table','Table','Rows and columns'],['cols','Columns','Side by side, like OneNote'],['rem','Reminder','Small coloured box with your title'],['hide','Hide to test','Blurred until you click it'],['check','Checklist','Tick boxes'],['link','Link','Turn the selected words into a link']];
  return '<div class="cvtb" id="cvtb" role="toolbar" aria-label="Write and insert">'+
   '<div class="tg"><select class="tb-s" data-cv="block" aria-label="Paragraph style"><option value="">Style</option><option value="p">Text</option><option value="h2">Heading</option><option value="h3">Subheading</option></select>'+
   '<select class="tb-s" data-cv="font" aria-label="Font">'+CV_FONTS.map(function(f){return '<option value="'+f[0]+'">'+f[1]+'</option>'}).join('')+'</select>'+
   '<select class="tb-s" data-cv="size" aria-label="Size">'+CV_SIZES.map(function(f){return '<option value="'+f[0]+'">'+f[1]+'</option>'}).join('')+'</select></div>'+
   '<div class="tg">'+tbB('bold','<b>B</b>','Bold')+tbB('italic','<i>I</i>','Italic')+tbB('underline','<u>U</u>','Underline')+'</div>'+
   '<div class="tg">'+[['c-ink','#1B1F24','Black text'],['c-accent','#2F4858','Slate text'],['c-muted','#55606B','Grey text'],['c-clay','#A3573A','Clay text']].map(function(c){return '<button type="button" class="tb-sw" data-cv="col" data-v="'+c[0]+'" title="'+c[2]+'" aria-label="'+c[2]+'" style="background:'+c[1]+'"></button>'}).join('')+'</div>'+
   '<div class="tg">'+[['hl-y','#FFE45E','Highlight yellow'],['hl-g','#A6E3A1','Highlight green'],['hl-b','#9CCBFF','Highlight blue'],['hl-r','#FFB0C8','Highlight pink']].map(function(c){return '<button type="button" class="tb-sw sq" data-cv="hl" data-v="'+c[0]+'" title="'+c[2]+'" aria-label="'+c[2]+'" style="background:'+c[1]+'"></button>'}).join('')+tbB('clear','Clear','Remove highlight, colour, font and size')+'</div>'+
   '<div class="tg">'+tbB('ul','• List','Bullet list')+tbB('ol','1. List','Numbered list')+'</div>'+
   '<div class="tg tb-ins"><button type="button" class="tb-b tb-insb" id="insBtn" aria-haspopup="true" aria-expanded="false">+ Insert</button><div class="ins-menu" id="insMenu" hidden>'+
     ins.map(function(x){return '<button type="button" class="ins-it" data-cv="'+x[0]+'"><b>'+x[1]+'</b><span>'+x[2]+'</span></button>'}).join('')+
     '<label class="ins-chk"><input type="checkbox" id="cvPriv"> Keep the next picture on this device only</label></div></div>'+
   (HUB_ON?'<div class="tg">'+tbB('subr','+ Sub-region','Add a commune or district with its own number and colour')+tbB('mem','Memory map','Your map with every key line around it')+'</div>':'')+
   '<div class="tg">'+tbB('up','↑','Move this piece up')+tbB('down','↓','Move this piece down')+tbB('undo','↶','Undo')+tbB('redo','↷','Redo')+'</div>'+
   '<div class="tg tg-end">'+tbB('sy','Link to syllabus','Link the piece where the cursor is to syllabus points',' prim')+'</div>'+
   '<div class="tb-ctx" id="cvCtxRow">'+
   (HUB_ON?'':'<!--')+'<div class="tg tg-ctx" id="cvSub" hidden><span class="tg-l">Sub-region</span>'+SR_COL.map(function(c,i){return '<button type="button" class="tb-sw" data-cv="src" data-v="'+i+'" title="Colour '+(i+1)+'" aria-label="Sub-region colour '+(i+1)+'" style="background:'+c+'"></button>'}).join('')+tbB('sfold','Fold / unfold')+tbB('sunpin','Remove its pin')+'</div>'+(HUB_ON?'':'-->')+
   '<div class="tg tg-ctx" id="cvRem" hidden><span class="tg-l">Reminder</span>'+[['y','#FFE45E','Yellow'],['g','#A6E3A1','Green'],['b','#9CCBFF','Blue'],['r','#FFB0C8','Pink']].map(function(c){return '<button type="button" class="tb-sw sq" data-cv="remc" data-v="'+c[0]+'" title="'+c[2]+'" aria-label="Reminder colour: '+c[2]+'" style="background:'+c[1]+'"></button>'}).join('')+tbB('remn','Narrower')+tbB('remw','Wider')+tbB('remf','Full width')+'</div>'+
   '<div class="tg tg-ctx" id="cvCtx" hidden><span class="tg-l">Table / columns</span>'+tbB('addrow','+ Row')+tbB('addcol','+ Column')+tbB('delrow','− Row')+tbB('delcol','− Column')+'</div></div>'+
   '<input type="file" id="cvFile" accept="image/*,application/pdf,.pdf" hidden></div>'}
function syHTML(t,items){
  var groups=['I','IC','C','A'].filter(function(g){return items.some(function(x){return x.lv===g})}),open=S.syO||{A:1};
  return '<aside class="sy" id="sy"><button type="button" class="sy-open" id="syOpen" title="Show the syllabus" aria-label="Show the syllabus">»<span>Syllabus</span></button><div class="sy-in">'+
    '<div class="sy-h"><span>Syllabus</span><button type="button" id="syHide" class="sy-x" title="Hide the syllabus" aria-label="Hide the syllabus">«</button></div>'+
    '<div class="sy-link" id="syLink" hidden><p><b>Linking this piece</b><span id="syLinkQ"></span></p><p class="fine">Tap the points it covers. Tap again to remove.</p><button type="button" id="syLinkDone" class="prim">Done</button></div>'+
    (t.note?'<p class="sy-note">'+esc(t.note)+'</p>':'')+
    groups.map(function(g){var its=items.filter(function(x){return x.lv===g}),op=!!open[g];
      return '<section class="sy-sec lv-'+g+'"><button type="button" class="sy-g" data-g="'+g+'" aria-expanded="'+op+'"><i></i><span>'+LV[g]+'</span><em>'+its.length+'</em></button><div class="sy-l"'+(op?'':' hidden')+'>'+
        its.map(function(x){return '<button type="button" class="sy-it" data-sy="'+x.id+'"><span class="sy-n">'+x.n+'</span><span class="sy-t">'+esc(x.t)+'</span><span class="sy-c"></span></button>'}).join('')+'</div></section>'}).join('')+
    '</div></aside>'}
function topic(id){E=null;HLCTX=null;document.body.classList.remove('editing','adv-only');
  var t=topicById(id); if(!t){location.hash='#/';return}
  renderNav(t.group,t.id);S.last={id:id,bi:0};save();
  var items=syItems(t);
  var h='<div class="cvwrap'+(S.syHide||cvMob()?' syhid':'')+'" id="cvwrap">'+cvToolbar()+'<div class="cvlay">'+syHTML(t,items)+
    '<section class="cv"><div class="cv-top"><h1 class="cv-h">'+esc(t.name)+'</h1><p class="cv-st" id="cvSt"></p><button type="button" class="cv-tools" id="cvTools" aria-expanded="false">Edit tools</button></div>'+
    (HUB_ON?'<div class="kpb"><b>Key points to remember</b><div id="kpEd" class="kp-ed" contenteditable="true" spellcheck="true" data-ph="One or two lines: what you must never forget about '+esc(t.name)+'"></div></div>'+
    '<div class="hub" id="hub"></div>':'')+
    '<div class="cvd" id="cvd" contenteditable="true" spellcheck="true" aria-label="My notes for '+esc(t.name)+'"></div></section>'+(HUB_ON?'<aside class="wai" id="wai"></aside>':'')+'</div></div>';
  app.innerHTML=h;window.scrollTo(0,0);
  document.getElementById('cvTools').onclick=function(){var w=document.getElementById('cvwrap'),on=w.classList.toggle('tbon');this.setAttribute('aria-expanded',on?'true':'false');this.textContent=on?'Hide tools':'Edit tools'};
  CV={id:id,t:t,items:items,dirty:false,timer:null,r:null,cyc:{},link:null};
  var d=document.getElementById('cvd');cvLoad(d);cvBind(d);cvHandle(d);cvStatus();kpBind(id);CV.hubSig='';hubRender();
  pullNotes().then(function(){if(!CV||CV.id!==id||CV.dirty||document.activeElement===d)return;var cur=cvSerialize(d),rem=cvClean(S.n[cvKey(id)]||'');if(rem!==cur){cvLoad(d)}cvStatus();if(GH)pushNotes()});
}
function cvCount(){if(!CV)return;var d=document.getElementById('cvd');if(!d)return;var c={};
  [].forEach.call(d.querySelectorAll('[data-sy]'),function(p){(p.getAttribute('data-sy')||'').split(',').filter(Boolean).forEach(function(k){c[k]=(c[k]||0)+1})});
  document.querySelectorAll('.sy-it').forEach(function(b){var n=c[b.dataset.sy]||0;b.querySelector('.sy-c').textContent=n?n:'';b.classList.toggle('has',n>0)});hubRender()}
function cvLinkStart(){var w=document.getElementById('cvwrap');if(CV.link){cvLinkEnd();return}
  var r=cvRange(),top=r&&cvBlock(r.startContainer);var st=document.getElementById('cvSt');
  if(!top){if(st)st.textContent='Click inside the piece of your notes you want to link, then press Link to syllabus.';return}
  CV.link=top;top.classList.add('linking');w.classList.add('linkmode');w.classList.remove('syhid');
  document.getElementById('syLink').hidden=false;document.getElementById('syLinkQ').textContent='“'+((top.textContent||'').trim().slice(0,60)||'Picture')+'”';
  document.querySelectorAll('.sy-l[hidden]').forEach(function(l){l.hidden=false;l.previousElementSibling.setAttribute('aria-expanded','true')});
  cvLinkMark()}
function cvLinkMark(){var cur=CV.link?(CV.link.getAttribute('data-sy')||'').split(','):[];document.querySelectorAll('.sy-it').forEach(function(b){b.classList.toggle('picked',cur.indexOf(b.dataset.sy)>-1)})}
function cvLinkToggle(k){var p=CV.link;if(!p)return;var cur=(p.getAttribute('data-sy')||'').split(',').filter(Boolean),i=cur.indexOf(k);if(i>-1)cur.splice(i,1);else cur.push(k);
  if(cur.length)p.setAttribute('data-sy',cur.join(','));else p.removeAttribute('data-sy');cvDecorate(document.getElementById('cvd'));cvCount();cvLinkMark();cvChanged()}
function cvLinkEnd(){var w=document.getElementById('cvwrap');if(CV.link)CV.link.classList.remove('linking');CV.link=null;if(w){w.classList.remove('linkmode');if(S.syHide)w.classList.add('syhid')}
  var b=document.getElementById('syLink');if(b)b.hidden=true;cvLinkMark();
  var o=S.syO||{A:1};document.querySelectorAll('.sy-g').forEach(function(g){var op=!!o[g.dataset.g];g.nextElementSibling.hidden=!op;g.setAttribute('aria-expanded',op)})}

/* ---- map-first region: key points, hub map with numbered sub-regions, "where am I", memory map ---- */
var HUB_ON=false; /* map-first page switched off for now (Fiorella, 20 Nov); data kept in <topic>:hub and <topic>:kp */
var SR_COL=['#7FA7D6','#E0A458','#7FB685','#B49FDC','#E58F8F','#6FC2C0','#D9C15B','#C9A27E'];
var SR_SLOTS=['Where &amp; soil','Grapes &amp; style','Quality &amp; classification','Producers &amp; sites','Numbers','Watch out'];
function hubGet(){try{return JSON.parse(S.n[CV.id+':hub']||'{}')||{}}catch(e){return {}}}
function hubPut(h){var k=CV.id+':hub';S.n[k]=JSON.stringify(h);S.d[k]=1;save();clearTimeout(noteTimer);noteTimer=setTimeout(pushNotes,1500);CV.hubSig='';hubRender()}
function subrs(){return [].slice.call(document.querySelectorAll('#cvd>.subr')).map(function(el,i){var hd=el.querySelector('.subr-h'),kl=el.querySelector('.subr-kl');
  return {el:el,id:el.getAttribute('data-id'),n:i+1,col:SR_COL[(+el.getAttribute('data-col')||0)%SR_COL.length],name:(hd&&hd.textContent.trim())||'Sub-region',kl:(kl&&kl.textContent.trim())||''}})}
function hubMapHTML(h,list,id,big){var pins=h.pins||{};
  return '<div class="hubm'+(big?' big':'')+'" id="'+id+'"><img alt="Region map" data-src="'+esc(h.img)+'" draggable="false">'+
    list.filter(function(s){return pins[s.id]}).map(function(s){var p=pins[s.id];return '<button type="button" class="hpin" data-sid="'+s.id+'" style="left:'+p.x+'%;top:'+p.y+'%;background:'+s.col+'" title="'+esc(s.name)+'">'+s.n+'</button>'}).join('')+'</div>'}
function hubImgs(root){root.querySelectorAll('img[data-src]').forEach(function(im){if(!im.getAttribute('src'))im.src=im.getAttribute('data-src');im.onerror=function(){var p=im.parentNode;if(p&&!p.querySelector('.hub-miss')){var m=document.createElement('p');m.className='hub-miss';m.textContent='This map is kept on another device only.';p.appendChild(m)}}});fixLocalImgs(root)}
function hubRender(){if(!CV)return;var box=document.getElementById('hub'),wai=document.getElementById('wai');if(!box)return;
  var h=hubGet(),list=subrs(),sig=JSON.stringify([h,list.map(function(s){return [s.id,s.n,s.col,s.name,s.kl]}),CV.placing]);if(sig===CV.hubSig)return;CV.hubSig=sig;
  var pins=h.pins||{};
  var mapPart=h.img?hubMapHTML(h,list,'hubMap')+'<div class="hub-act"><label class="b-lite">Change map<input type="file" id="hubFile" accept="image/*,application/pdf,.pdf" hidden></label><label class="hub-priv"><input type="checkbox" id="hubPriv"'+(h.priv?' checked':'')+'> this device only</label></div>'
    :'<label class="hub-empty"><input type="file" id="hubFile" accept="image/*,application/pdf,.pdf" hidden><b>Add the region map</b><span>JPG, PNG or PDF. It becomes the index of this page.</span></label><label class="hub-priv"><input type="checkbox" id="hubPriv"> keep the map on this device only</label>';
  var listPart='<div class="hub-lh">Sub-regions'+(list.length?' · in page order':'')+'</div>'+(list.length?list.map(function(s){return '<div class="hub-it'+(CV.cur===s.id?' cur':'')+'" data-sid="'+s.id+'" style="--c:'+s.col+'"><span class="hdot" style="background:'+s.col+'">'+s.n+'</span><span class="hub-tx"><b>'+esc(s.name)+'</b>'+(s.kl?'<em>'+esc(s.kl)+'</em>':'')+'</span>'+
      (h.img?'<button type="button" class="b-lite hub-place'+(CV.placing===s.id?' on':'')+'" data-place="'+s.id+'">'+(CV.placing===s.id?'Click the map…':(pins[s.id]?'Move pin':'Place on map'))+'</button>':'')+'</div>'}).join('')
    :'<p class="hub-hint">Press <b>+ Sub-region</b> in the toolbar for each commune or district, in the order you want to learn them (north to south works well). Each one gets a number and a colour.</p>');
  box.innerHTML='<div class="hub-map'+(CV.placing?' placing':'')+'">'+mapPart+'</div><div class="hub-list">'+listPart+'</div>';
  hubImgs(box);hubBindMap(document.getElementById('hubMap'),true);
  var hf=document.getElementById('hubFile');if(hf)hf.onchange=function(){var f=hf.files&&hf.files[0];if(!f)return;var priv=!!(document.getElementById('hubPriv')||{}).checked;
    (isPdf(f)?pdfToImage(f):Promise.resolve(f)).then(function(ff){if(!ff)return;addFiles(CV.id,[ff],priv).then(function(ids){if(!ids.length)return;var hh=hubGet();hh.img='images/uploads/'+CV.id+'/'+ids[0]+'.jpg';hh.priv=priv?1:0;hubPut(hh)})})};
  box.querySelectorAll('.hub-it').forEach(function(it){it.onclick=function(e){var pl=e.target.closest('[data-place]');if(pl){CV.placing=CV.placing===pl.dataset.place?null:pl.dataset.place;CV.hubSig='';hubRender();return}srGo(it.dataset.sid)}});
  if(wai){wai.innerHTML=list.length||h.img?'<div class="wai-h">Where am I</div>'+(h.img?hubMapHTML(h,list,'waiMap'):'')+'<div class="wai-l">'+list.map(function(s){return '<button type="button" class="wai-it'+(CV.cur===s.id?' cur':'')+'" data-sid="'+s.id+'"><span class="hdot sm" style="background:'+s.col+'">'+s.n+'</span>'+esc(s.name)+'</button>'}).join('')+'</div>':'';
    hubImgs(wai);hubBindMap(document.getElementById('waiMap'),false);wai.querySelectorAll('.wai-it').forEach(function(b){b.onclick=function(){srGo(b.dataset.sid)}})}
  hubWatch(list)}
function hubBindMap(m,edit){if(!m)return;
  m.onclick=function(e){if(e.target.closest('.hpin'))return;if(!edit||!CV.placing||e.target.tagName!=='IMG')return;var r=e.target.getBoundingClientRect(),h=hubGet();h.pins=h.pins||{};
    h.pins[CV.placing]={x:Math.round((e.clientX-r.left)/r.width*1000)/10,y:Math.round((e.clientY-r.top)/r.height*1000)/10};CV.placing=null;hubPut(h)};
  m.querySelectorAll('.hpin').forEach(function(p){p.onpointerdown=function(e){e.preventDefault();var im=m.querySelector('img'),rc=im.getBoundingClientRect(),moved=false,sx=e.clientX,sy=e.clientY;if(edit)p.setPointerCapture(e.pointerId);
    p.onpointermove=function(ev){if(!edit)return;if(Math.abs(ev.clientX-sx)+Math.abs(ev.clientY-sy)>4)moved=true;if(!moved)return;p.style.left=Math.max(0,Math.min(100,(ev.clientX-rc.left)/rc.width*100))+'%';p.style.top=Math.max(0,Math.min(100,(ev.clientY-rc.top)/rc.height*100))+'%'};
    p.onpointerup=function(){p.onpointermove=p.onpointerup=null;if(moved){var h=hubGet();h.pins=h.pins||{};h.pins[p.dataset.sid]={x:Math.round(parseFloat(p.style.left)*10)/10,y:Math.round(parseFloat(p.style.top)*10)/10};hubPut(h)}else srGo(p.dataset.sid)}}})}
function srGo(sid){var el=document.querySelector('#cvd>.subr[data-id="'+sid+'"]');if(!el)return;if(el.getAttribute('data-fold')==='1'){el.removeAttribute('data-fold');cvChanged()}
  var mm=document.getElementById('memo');if(mm)memClose();
  window.scrollTo({top:el.getBoundingClientRect().top+window.scrollY-140,behavior:'smooth'});el.classList.add('flash');setTimeout(function(){el.classList.remove('flash')},1600)}
function hubCur(){if(!CV)return;var line=window.innerHeight*0.4,best=null;subrs().forEach(function(s){var r=s.el.getBoundingClientRect();if(r.top<line)best=s.id});if(!best){var f=subrs()[0];best=f&&f.id}if(best&&best!==CV.cur){CV.cur=best;document.querySelectorAll('.wai-it,.hub-it').forEach(function(b){b.classList.toggle('cur',b.dataset.sid===best)});document.querySelectorAll('#waiMap .hpin').forEach(function(p){p.classList.toggle('cur',p.dataset.sid===best)})}}
if(!window.__hubScroll){var __hr=0;window.addEventListener('scroll',function(){if(__hr)return;__hr=requestAnimationFrame(function(){__hr=0;hubCur()})},{passive:true});window.__hubScroll=1}
function hubWatch(list){hubCur();return;if(CV.io)CV.io.disconnect();if(!window.IntersectionObserver||!list.length)return;
  CV.io=new IntersectionObserver(function(){var best=null,y=170;subrs().forEach(function(s){var r=s.el.getBoundingClientRect();if(r.top<window.innerHeight*0.45&&r.bottom>y)best=s.id});if(best&&best!==CV.cur){CV.cur=best;
    document.querySelectorAll('.wai-it,.hub-it').forEach(function(b){b.classList.toggle('cur',b.dataset.sid===best)});
    document.querySelectorAll('#waiMap .hpin').forEach(function(p){p.classList.toggle('cur',p.dataset.sid===best)})}},{threshold:[0,0.2,0.5,1],rootMargin:'-120px 0px -40% 0px'});
  list.forEach(function(s){CV.io.observe(s.el)})}
function srInsert(){var name=prompt('Name of the sub-region (for example Pauillac):');if(!name||!name.trim())return;
  var used=subrs().map(function(s){return SR_COL.indexOf(s.col)}),col=0;for(var i=0;i<SR_COL.length;i++){if(used.indexOf(i)<0){col=i;break}col=used.length%SR_COL.length}
  var id='s'+Date.now().toString(36);
  cvInsertBlock('<div class="subr" data-id="'+id+'" data-col="'+col+'"><h2 class="subr-h">'+esc(name.trim().slice(0,60))+'</h2><p class="subr-kl"><br></p><div class="slots">'+SR_SLOTS.map(function(s){return '<div class="slot"><h3>'+s+'</h3><p><br></p></div>'}).join('')+'</div></div>');
  var el=document.querySelector('#cvd>.subr[data-id="'+id+'"] .subr-kl');if(el)cvCaretEnd(el);CV.hubSig='';hubRender()}
function srBox(){var r=cvRange();if(!r)return null;var n=r.startContainer;n=n.nodeType===1?n:n.parentNode;return n.closest('#cvd>.subr')}
function srOp(a,v){var b=srBox();if(!b)return;
  if(a==='src')b.setAttribute('data-col',v);
  else if(a==='sfold'){if(b.getAttribute('data-fold')==='1')b.removeAttribute('data-fold');else b.setAttribute('data-fold','1')}
  else if(a==='sunpin'){var h=hubGet();if(h.pins&&h.pins[b.getAttribute('data-id')]){delete h.pins[b.getAttribute('data-id')];hubPut(h)}return}
  cvChanged();CV.hubSig='';hubRender()}
/* memory map */
function memOpen(){var h=hubGet(),list=subrs(),kp=(S.n[CV.id+':kp']||'').trim();var o=document.createElement('div');o.id='memo';o.className='memo';
  var call=function(s){return '<div class="mcall" style="--c:'+s.col+'"><h3><span class="hdot" style="background:'+s.col+'">'+s.n+'</span>'+esc(s.name)+'</h3><p class="mtx">'+(s.kl?esc(s.kl):'<i>No key line yet</i>')+'</p></div>'};
  var L=list.filter(function(s,i){return i%2===1}),R=list.filter(function(s,i){return i%2===0});
  o.innerHTML='<div class="memo-h"><b>'+esc(CV.t.name)+' · Memory map</b><span class="memo-b"><button type="button" class="b-lite" id="memHide">Hide the text: test yourself</button><button type="button" class="b-dark" id="memX">Back to my notes</button></span></div>'+
    '<div class="memo-g"><div class="memo-c">'+(kp?'<div class="mkp"><b>Key points</b><p class="mtx">'+esc(kp)+'</p></div>':'')+L.map(call).join('')+'</div><div class="memo-m">'+(h.img?hubMapHTML(h,list,'memMap',true):'<p class="hub-hint">Add the region map at the top of the page to see it here.</p>')+'</div><div class="memo-c">'+R.map(call).join('')+'</div></div>';
  document.body.appendChild(o);document.body.style.overflow='hidden';hubImgs(o);hubBindMap(document.getElementById('memMap'),false);
  document.getElementById('memX').onclick=memClose;
  document.getElementById('memHide').onclick=function(){var on=o.classList.toggle('hidetx');this.textContent=on?'Show the text':'Hide the text: test yourself'};
  o.addEventListener('click',function(e){var t=e.target.closest('.mtx');if(t&&o.classList.contains('hidetx'))t.classList.toggle('show')})}
function memClose(){var o=document.getElementById('memo');if(o)o.remove();document.body.style.overflow=''}
function kpBind(id){var k=document.getElementById('kpEd');if(!k)return;k.textContent=S.n[id+':kp']||'';var tmo;
  k.addEventListener('input',function(){clearTimeout(tmo);tmo=setTimeout(function(){var v=k.textContent.replace(/\s+/g,' ').trim(),key=id+':kp';if((S.n[key]||'')!==v){S.n[key]=v;S.d[key]=1;save();clearTimeout(noteTimer);noteTimer=setTimeout(pushNotes,1500)}},600)});
  k.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();document.getElementById('cvd').focus()}});
  k.addEventListener('paste',function(e){e.preventDefault();document.execCommand('insertText',false,(e.clipboardData||window.clipboardData).getData('text/plain'))})}
function cvBlock(n){var d=document.getElementById('cvd');n=n&&(n.nodeType===1?n:n.parentNode);if(!n||!d.contains(n))return null;
  var b=n.closest('li,p,h2,h3,.cnote,.ctw,.ccols,.chide');if(b&&b!==d&&d.contains(b)){var w=b.closest('.ctw,.ccols,.cnote,.chide');if(w&&w!==b&&b.tagName!=='P'&&b.tagName!=='LI')b=w;return b}return cvTop(n)}

function search(q){
  q=q.trim().toLowerCase();if(!q){route();return}
  renderNav(null,null);
  var h='<a class="back" href="#/" id="clr">← All sections</a><section class="panel"><div class="panel-head"><h2>Results for “'+esc(q)+'”</h2></div>',n=0;
  TOPICS.forEach(function(t){
    var hits=[];
    t.adv.forEach(function(x){if(x.toLowerCase().indexOf(q)>-1)hits.push(['Syllabus',x])});
    var cvt=cvText(S.n[t.id+':canvas']||''),ci=cvt.toLowerCase().indexOf(q);if(ci>-1)hits.push(['My notes',cvt.slice(Math.max(0,ci-60),ci+100)]);
    if(t.name.toLowerCase().indexOf(q)>-1||hits.length){n++;
      h+='<a class="hit" href="#/t/'+t.id+'"><b>'+hl(t.name,q)+'</b>'+hits.slice(0,4).map(function(x){return '<br><small>'+x[0]+': '+hl(x[1],q)+'</small>'}).join('')+'</a>'}
  });
  if(!n)h+='<div class="empty">Nothing found.</div>';
  app.innerHTML=h+'</section>';
  document.getElementById('clr').onclick=function(e){e.preventDefault();qEl.value='';location.hash='#/';route()};
}

/* group page: cards like Petrus > Food. Cover picture chosen by Fiorella (S.n['<topic>:cover'] = image path). */
function groupPage(id){var g=groupOf(id);if(!g){location.hash='#/';return}
  document.body.classList.remove('adv-only');renderNav(id,null);
  var list=TOPICS.filter(function(t){return t.group===id});
  app.innerHTML='<section class="gp"><div class="gp-k"><i style="background:'+dotOf(id)+'"></i>Group</div><h1 class="gp-h">'+esc(g.name)+'</h1>'+(g.blurb?'<p class="gp-sub">'+esc(g.blurb)+'</p>':'')+
    '<div class="gp-grid">'+list.map(function(t){var cv=S.n[t.id+':cover']||'';
      return '<article class="rc" data-id="'+t.id+'"><a class="rc-a" href="#/t/'+t.id+'" aria-label="Open '+esc(t.name)+'"></a>'+
        '<div class="rc-m'+(cv?'':' empty')+'">'+(cv?'<img alt="" data-src="'+esc(cv)+'">':'')+'<span class="rc-sec">Section '+num(t.n)+'</span>'+
        '<button type="button" class="rc-cv" data-id="'+t.id+'" aria-haspopup="true">'+(cv?'Change cover':'Set cover')+'</button></div>'+
        '<div class="rc-b"><h2>'+esc(t.name)+'</h2></div></article>'}).join('')+'</div>'+
    '<div class="rc-pop" id="rcPop" hidden><label class="rc-pick">Choose a picture<input type="file" id="rcFile" accept="image/*,application/pdf,.pdf" hidden></label><label class="rc-priv"><input type="checkbox" id="rcPriv"> keep it on this device only</label><button type="button" class="rc-rm" id="rcRm">Remove cover</button></div></section>';
  window.scrollTo(0,0);
  app.querySelectorAll('.rc-m img[data-src]').forEach(function(im){im.src=im.getAttribute('data-src');im.onerror=function(){var m=im.parentNode;im.remove();m.classList.add('empty')}});fixLocalImgs(app);
  var pop=document.getElementById('rcPop'),cur=null;
  app.querySelectorAll('.rc-cv').forEach(function(bt){bt.onclick=function(e){e.preventDefault();e.stopPropagation();cur=bt.dataset.id;var r=bt.getBoundingClientRect(),hr=app.getBoundingClientRect();
    pop.style.left=Math.max(0,r.right-hr.left-240)+'px';pop.style.top=(r.bottom-hr.top+6)+'px';pop.hidden=false;document.getElementById('rcRm').hidden=!S.n[cur+':cover']}});
  document.addEventListener('mousedown',function cl(e){if(!document.getElementById('rcPop')){document.removeEventListener('mousedown',cl);return}if(!e.target.closest('.rc-pop')&&!e.target.closest('.rc-cv'))pop.hidden=true});
  var setCv=function(v){var k=cur+':cover';S.n[k]=v;S.d[k]=1;save();clearTimeout(noteTimer);noteTimer=setTimeout(pushNotes,1500);pop.hidden=true;groupPage(id)};
  document.getElementById('rcRm').onclick=function(){setCv('')};
  document.getElementById('rcFile').onchange=function(e){var f=e.target.files&&e.target.files[0];if(!f||!cur)return;var priv=document.getElementById('rcPriv').checked,tid=cur;
    (isPdf(f)?pdfToImage(f):Promise.resolve(f)).then(function(ff){if(!ff)return;return addFiles(tid,[ff],priv).then(function(ids){if(ids&&ids.length){cur=tid;setCv('images/uploads/'+tid+'/'+ids[0]+'.jpg')}})})}}
function route(){if(CV&&CV.dirty)cvSave();if(CV&&CV.io)CV.io.disconnect();memClose();CV=null;var m=location.hash.match(/^#\/t\/([\w-]+)(?:\/(\d+))?/),gm=location.hash.match(/^#\/g\/([\w-]+)/);if(m){qEl.value='';topic(m[1],m[2]?+m[2]-1:0)}else if(gm){qEl.value='';groupPage(gm[1])}else{home();window.scrollTo(0,0)}}
window.addEventListener('hashchange',route);
qEl.addEventListener('input',function(){search(qEl.value)});

/* ---- backup of my own additions ---- */
var sheet=document.getElementById('sheet'),msg=document.getElementById('sheetMsg');
function closeSheet(){sheet.hidden=true}
document.getElementById('menuBtn').onclick=function(){msg.textContent='';sheet.hidden=false};
document.getElementById('sheetClose').onclick=closeSheet;
sheet.addEventListener('click',function(e){if(e.target===sheet)closeSheet()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!sheet.hidden)closeSheet()});
document.getElementById('exportBtn').onclick=function(){
  var b=new Blob([JSON.stringify(S,null,1)],{type:'application/json'}),a=document.createElement('a');
  a.href=URL.createObjectURL(b);a.download='cms-advanced-notes-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href)},2000);msg.textContent='Backup downloaded.';
};
document.getElementById('importFile').onchange=function(e){
  var f=e.target.files[0];if(!f)return;var r=new FileReader();
  r.onload=function(){try{var d=JSON.parse(r.result);if(!d||typeof d.n!=='object')throw 0;S=d;S.d={};Object.keys(S.n).forEach(function(k){S.d[k]=1});pushNotes();localStorage.setItem(KEY,JSON.stringify(S));msg.textContent='Backup restored.';route()}catch(x){msg.textContent='That file is not a valid backup.'}};
  r.readAsText(f);e.target.value='';
};
document.getElementById('revertAll').onclick=function(){
  var ks=Object.keys(S.n).filter(function(k){return /:\d+:doc$/.test(k)&&S.n[k]});
  if(!ks.length){document.getElementById('sheetMsg').textContent='You have no edited blocks. Everything is already the original.';return}
  if(!confirm('Go back to the researched original in '+ks.length+' edited block'+(ks.length>1?'s':'')+'? Your highlights, checklists, maps and My own additions stay.'))return;
  ks.forEach(function(k){S.n[k]='';S.n[k+'base']='';S.d[k]=1;S.d[k+'base']=1});save();clearTimeout(noteTimer);pushNotes();
  document.getElementById('sheetMsg').textContent='Done. '+ks.length+' block'+(ks.length>1?'s are':' is')+' now the original.';route()};
document.getElementById('resetBtn').onclick=function(){
  if(confirm('Delete the copy of my own additions stored on this device? Anything already synced stays on GitHub.')){S={n:{},d:{}};localStorage.removeItem(KEY);msg.textContent='Cleared on this device.';route()}
};
/* ---- my images: stored on this device (IndexedDB) and synced to the GitHub repo ---- */
var GHK='cmsAdvanced.gh';
var GH=(function(){try{return JSON.parse(localStorage.getItem(GHK))}catch(e){return null}})();
if(GH&&!(GH.repo&&GH.token))GH=null;
var remote=[],dbp,syncQ=Promise.resolve();
function idb(){return dbp||(dbp=new Promise(function(ok,no){var r=indexedDB.open('cmsAdvancedImgs',1);r.onupgradeneeded=function(){r.result.createObjectStore('img',{keyPath:'id'})};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}}))}
function tx(mode,fn){return idb().then(function(d){return new Promise(function(ok,no){var q=fn(d.transaction('img',mode).objectStore('img'));q.onsuccess=function(){ok(q.result)};q.onerror=function(){no(q.error)}})})}
function dbAll(){return tx('readonly',function(s){return s.getAll()})}
function dbPut(o){return tx('readwrite',function(s){return s.put(o)})}
function dbDel(id){return tx('readwrite',function(s){return s['delete'](id)})}
function loadRemote(){return fetch('uploads.json?'+Date.now()).then(function(r){return r.ok?r.json():[]}).then(function(j){remote=Array.isArray(j)?j:[]}).catch(function(){})}
function isImg(f){return /^image\//.test(f.type)}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.tick');if(!b)return;var li2=b.closest('li.task'),c=curTopic();if(!li2||!c)return;
  var st=ckState(),k=li2.dataset.k,on=!li2.classList.contains('done');st[k]=on?1:0;li2.classList.toggle('done',on);b.setAttribute('aria-checked',on);
  var key=c+':ck';S.n[key]=JSON.stringify(st);S.d[key]=1;save();clearTimeout(noteTimer);noteTimer=setTimeout(pushNotes,1500)});

/* ---- map slots: add a picture, then pins you can drag. Stored in S.n['<topic>:maps'] as {slot:{img,pins:[{x,y,t}]}} ---- */
function mapsAll(c){try{return JSON.parse(S.n[c+':maps']||'{}')}catch(e){return {}}}
function mapsPut(c,all){var k=c+':maps';S.n[k]=JSON.stringify(all);S.d[k]=1;save();clearTimeout(noteTimer);noteTimer=setTimeout(pushNotes,1500)}
function mapsInit(root){var tp=curTopic();if(!tp||!root)return;
  root.querySelectorAll('.mapslot[data-k]').forEach(function(el){
    var key=el.dataset.k,label=el.dataset.l||'Map',mode=false;
    function get(){return mapsAll(tp)[key]||null}
    function put(v){var all=mapsAll(tp);if(v)all[key]=v;else delete all[key];mapsPut(tp,all)}
    function draw(){var st=get();
      if(!st||!st.img){el.classList.remove('has');el.innerHTML='<b>MAP</b><span>'+esc(label)+'</span><span class="mp-act"><label class="mp-b">Add map<input type="file" accept="image/*" hidden data-p="0"></label><label class="mp-b" title="Stays in this browser. Never uploaded.">This device only<input type="file" accept="image/*" hidden data-p="1"></label></span>';bindFile();return}
      el.classList.add('has');
      el.innerHTML='<div class="mapw'+(mode?' addp':'')+'"><img src="'+esc(st.img)+'" alt="'+esc(label)+'" draggable="false">'+(st.pins||[]).map(function(p,i){return '<button type="button" class="pin" data-i="'+i+'" style="left:'+p.x+'%;top:'+p.y+'%" title="'+esc(p.t)+'"><i></i><span>'+esc(p.t)+'</span></button>'}).join('')+'</div>'+
        '<div class="mp-act"><button type="button" class="mp-b'+(mode?' on':'')+'" data-m="pin">'+(mode?'Click the map to place':'Add pin')+'</button><label class="mp-b">Change<input type="file" accept="image/*" hidden data-p="0"></label><button type="button" class="mp-b" data-m="rm">Remove map</button></div>';
      fixLocalImgs(el);var im=el.querySelector('img');if(im)im.onerror=function(){im.replaceWith(Object.assign(document.createElement('p'),{className:'mp-miss',textContent:'This map is stored on another device.'}))};
      bindFile();bindMap()}
    function bindFile(){el.querySelectorAll('input[type=file]').forEach(function(inp){inp.onchange=function(){var priv=inp.dataset.p==='1',f=inp.files;if(!f||!f.length)return;
      var prev=get();addFiles(tp,[f[0]],priv).then(function(ids){if(!ids.length)return;put({img:'images/uploads/'+tp+'/'+ids[0]+'.jpg',pins:prev&&prev.pins||[]});mode=false;draw()})}})}
    function bindMap(){var w=el.querySelector('.mapw');if(!w)return;
      el.querySelector('[data-m=pin]').onclick=function(){mode=!mode;draw()};
      el.querySelector('[data-m=rm]').onclick=function(){if(confirm('Remove this map and its pins?')){put(null);mode=false;draw()}};
      w.onclick=function(e){if(!mode||e.target.closest('.pin'))return;var r=w.getBoundingClientRect(),x=Math.round((e.clientX-r.left)/r.width*1000)/10,y=Math.round((e.clientY-r.top)/r.height*1000)/10;
        var tx=prompt('Name this pin (for example Château Margaux):');if(!tx||!tx.trim())return;var st=get();st.pins=(st.pins||[]).concat([{x:x,y:y,t:tx.trim()}]);put(st);mode=false;draw()};
      w.querySelectorAll('.pin').forEach(function(pb){var moved=false;
        pb.onpointerdown=function(e){e.preventDefault();moved=false;pb.setPointerCapture(e.pointerId);var r=w.getBoundingClientRect();
          pb.onpointermove=function(ev){moved=true;var x=Math.max(0,Math.min(100,(ev.clientX-r.left)/r.width*100)),y=Math.max(0,Math.min(100,(ev.clientY-r.top)/r.height*100));pb.style.left=x+'%';pb.style.top=y+'%'};
          pb.onpointerup=function(){pb.onpointermove=null;pb.onpointerup=null;var i=+pb.dataset.i,st=get();
            if(moved){st.pins[i].x=Math.round(parseFloat(pb.style.left)*10)/10;st.pins[i].y=Math.round(parseFloat(pb.style.top)*10)/10;put(st)}
            else{var nt=prompt('Pin name (leave empty to delete it):',st.pins[i].t);if(nt===null)return;if(!nt.trim())st.pins.splice(i,1);else st.pins[i].t=nt.trim();put(st);draw()}}}})}
    draw()})}
function curTopic(){var m=location.hash.match(/^#\/t\/([\w-]+)/);return m&&m[1]}

function shrink(f){return new Promise(function(ok,no){var u=URL.createObjectURL(f),im=new Image();
  im.onload=function(){var M=2600,s=Math.min(1,M/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);
    var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(function(b){b?ok(b):no()},'image/jpeg',.88)};
  im.onerror=function(){no()};im.src=u})}

function imgItems(topic){return dbAll().then(function(loc){var m={};
  remote.forEach(function(r){if(r.topic===topic)m[r.id]={id:r.id,cap:r.cap||'',t:r.t,src:'images/uploads/'+r.topic+'/'+r.id+'.jpg',synced:true}});
  loc.forEach(function(l){if(l.topic===topic)m[l.id]={id:l.id,cap:l.cap||'',t:l.t,src:URL.createObjectURL(l.blob),synced:!!l.synced,local:true}});
  return Object.keys(m).map(function(k){return m[k]}).sort(function(a,b){return a.t-b.t})})}

/* GitHub contents API */
function api(path,opt){opt=opt||{};opt.headers={Authorization:'Bearer '+GH.token,Accept:'application/vnd.github+json'};return fetch('https://api.github.com/repos/'+GH.repo+'/contents/'+path,opt)}
function b64(blob){return new Promise(function(ok){var r=new FileReader();r.onload=function(){ok(r.result.split(',')[1])};r.readAsDataURL(blob)})}
function chk(r){if(!r.ok)throw new Error('GitHub '+r.status);return r}
function getMan(){return api('uploads.json?t='+Date.now()).then(function(r){if(r.status===404)return{list:[],sha:null};chk(r);return r.json().then(function(j){return{list:JSON.parse(decodeURIComponent(escape(atob(j.content.replace(/\n/g,''))))),sha:j.sha}})})}
function mutateMan(fn,msg,again){return getMan().then(function(m){var b={message:msg,content:btoa(unescape(encodeURIComponent(JSON.stringify(fn(m.list),null,1))))};if(m.sha)b.sha=m.sha;
  return api('uploads.json',{method:'PUT',body:JSON.stringify(b)}).then(function(r){if((r.status===409||r.status===422)&&!again)return mutateMan(fn,msg,true);chk(r)})}).then(loadRemote)}
function syncAll(){if(!GH)return Promise.resolve();
  syncQ=syncQ.then(function(){return dbAll()}).then(function(loc){var pend=loc.filter(function(l){return !l.synced&&!l.priv});if(!pend.length)return;
    return pend.reduce(function(p,l){return p.then(function(){return b64(l.blob).then(function(c){return api('images/uploads/'+l.topic+'/'+l.id+'.jpg',{method:'PUT',body:JSON.stringify({message:'Add image',content:c})})}).then(function(r){if(r.status!==422)chk(r)})})},Promise.resolve())
    .then(function(){return mutateMan(function(list){pend.forEach(function(l){list=list.filter(function(x){return x.id!==l.id});list.push({id:l.id,topic:l.topic,cap:l.cap,t:l.t})});return list},'Update image list')})
    .then(function(){return Promise.all(pend.map(function(l){l.synced=true;return dbPut(l)}))})})
  .then(function(){var t=curTopic();if(t)renderImages(t)},function(e){flash('Could not sync: '+e.message+'. Images are kept on this device.')});
  return syncQ}
function flash(m){var el=document.getElementById('imgmsg');if(el)el.textContent=m;msg.textContent=m}

function storeFiles(topic,files,priv){var list=[].filter.call(files,isImg);if(!list.length)return Promise.resolve([]);var now=Date.now();
  return Promise.all(list.map(function(f,i){return shrink(f).then(function(bl){var id=(now+i).toString(36)+Math.random().toString(36).slice(2,5);return dbPut({id:id,topic:topic,cap:'',blob:bl,synced:false,priv:!!priv,t:now+i}).then(function(){return id})})}))}
function addFiles(topic,files,priv){return storeFiles(topic,files,priv).then(function(ids){if(!ids.length)return ids;return renderImages(topic).then(function(){return syncAll()}).then(function(){return ids})},function(){flash('That file could not be read as an image.');return []})}

var renderSeq=0;
function renderImages(topic){var box=document.getElementById('myimgs');if(!box)return Promise.resolve();var my=++renderSeq;
  return imgItems(topic).then(function(items){if(my!==renderSeq||curTopic()!==topic)return;box=document.getElementById('myimgs');if(!box)return;
    var h='<div class="drop"><label class="btn small">Add images<input type="file" id="pick" accept="image/*" multiple hidden></label><span>Or paste with Ctrl+V, or drop them anywhere on this page.</span></div>';
    if(!GH)h+='<p class="fine">Saved on this device only. To see them on your phone too, connect GitHub in the “⋯” menu.</p>';
    h+='<p class="fine" id="imgmsg"></p><div class="figs">'+items.map(function(x){return '<figure class="fig" data-id="'+x.id+'"><img src="'+esc(x.src)+'" alt="" data-zoom><figcaption><input class="cap" value="'+esc(x.cap)+'" placeholder="Add a caption" aria-label="Caption"><span class="st">'+(x.synced?'On GitHub':'This device only')+'</span><button class="x" type="button">Delete</button></figcaption></figure>'}).join('')+'</div>';
    box.innerHTML=h;
    document.getElementById('pick').onchange=function(e){addFiles(topic,e.target.files);e.target.value=''};
    var byId={};items.forEach(function(x){byId[x.id]=x});
    box.querySelectorAll('.fig').forEach(function(fg){var it=byId[fg.dataset.id];
      fg.querySelector('.cap').onchange=function(e){var v=e.target.value;
        (it.local?dbAll().then(function(a){var r=a.filter(function(z){return z.id===it.id})[0];r.cap=v;return dbPut(r)}):Promise.resolve())
        .then(function(){if(it.synced){if(!GH){flash('Connect GitHub to edit captions of synced images.');return}return mutateMan(function(l){l.forEach(function(z){if(z.id===it.id)z.cap=v});return l},'Edit caption')}}).catch(function(er){flash(er.message)})};
      fg.querySelector('.x').onclick=function(){
        if(it.synced&&!GH){flash('Connect GitHub in the “⋯” menu to delete synced images.');return}
        if(!confirm('Delete this image?'))return;
        var p=Promise.resolve();
        if(it.synced)p=api('images/uploads/'+topic+'/'+it.id+'.jpg').then(function(r){return r.ok?r.json():null}).then(function(j){if(j)return api('images/uploads/'+topic+'/'+it.id+'.jpg',{method:'DELETE',body:JSON.stringify({message:'Delete image',sha:j.sha})}).then(chk)}).then(function(){return mutateMan(function(l){return l.filter(function(z){return z.id!==it.id})},'Remove image')});
        p.then(function(){return dbDel(it.id)}).then(function(){return renderImages(topic)}).catch(function(er){flash(er.message)})}})})}

document.addEventListener('paste',function(e){var t=curTopic();if(!t||!e.clipboardData||CV)return;var fs=[].filter.call(e.clipboardData.files,isImg);if(fs.length){e.preventDefault();if(E)edPhotos(fs,E.chunks.length,false);else addFiles(t,fs)}});
document.addEventListener('dragover',function(e){if(curTopic())e.preventDefault()});
document.addEventListener('drop',function(e){var t=curTopic();if(!t)return;e.preventDefault();if(CV)return;addFiles(t,e.dataTransfer.files)});
loadRemote().then(function(){var t=curTopic();if(t)renderImages(t)});

/* GitHub connection form (in the menu) */
var ghRepo=document.getElementById('ghRepo'),ghTok=document.getElementById('ghTok');
ghRepo.value=(GH&&GH.repo)||'fatencioj-rgb/cms-advanced';ghTok.value=(GH&&GH.token)||'';
document.getElementById('ghSave').onclick=function(){var r=ghRepo.value.trim(),t=ghTok.value.trim();
  if(!r||!t){GH=null;localStorage.removeItem(GHK);msg.textContent='GitHub disconnected.';return}
  GH={repo:r,token:t};msg.textContent='Checking…';
  fetch('https://api.github.com/repos/'+r,{headers:{Authorization:'Bearer '+t,Accept:'application/vnd.github+json'}}).then(function(x){
    if(!x.ok){GH=null;msg.textContent='GitHub refused it ('+x.status+'). Check the repository name and the token.';return}
    return x.json().then(function(j){if(!(j.permissions&&j.permissions.push)){GH=null;msg.textContent='This token cannot write to the repository. Give it Contents: Read and write.';return}
      localStorage.setItem(GHK,JSON.stringify(GH));msg.textContent='Connected. Syncing…';var tp=curTopic();if(tp)renderImages(tp);
      return Promise.all([syncAll(),pullNotes().then(pushNotes)]).then(function(){msg.textContent='Connected and synced.';var tp=curTopic();if(tp)bindNotes(tp)})})}).catch(function(){GH=null;msg.textContent='Could not reach GitHub.'})};

/* ---- "My own additions": saved on this device and synced to mynotes.json in the repo ----
   S.n = text per topic, S.d = topics edited here and not yet on GitHub. */
S.d=S.d||{};
var NF='mynotes.json',noteTimer=null,notePush=null,noteErr='';
function getNotesFile(){return api(NF+'?t='+Date.now()).then(function(r){if(r.status===404)return{data:{},sha:null};chk(r);
  return r.json().then(function(j){var d={};try{d=JSON.parse(decodeURIComponent(escape(atob(j.content.replace(/\n/g,'')))))||{}}catch(e){}return{data:d,sha:j.sha}})})}
function applyRemote(data){Object.keys(data).forEach(function(k){if(!S.d[k])S.n[k]=data[k]});save()}
/* read: with GitHub connected use the API (always fresh); otherwise the published copy (read only, may lag a minute) */
function pullNotes(){
  var p=GH?getNotesFile().then(function(f){return f.data}):fetch(NF+'?'+Date.now()).then(function(r){return r.ok?r.json():{}});
  return p.then(function(d){applyRemote(d||{});noteErr='';refreshEditors();hlRefresh()},function(e){noteErr=e.message||'offline'})}
function pushNotes(again){
  if(!GH||!Object.keys(S.d).length)return Promise.resolve();
  if(notePush)return notePush;
  var sending={};Object.keys(S.d).forEach(function(k){sending[k]=S.n[k]||''});
  notePush=getNotesFile().then(function(f){var d=f.data;
      Object.keys(sending).forEach(function(k){if(sending[k])d[k]=sending[k];else delete d[k]});
      var b={message:'Update my notes',content:btoa(unescape(encodeURIComponent(JSON.stringify(d,null,1))))};if(f.sha)b.sha=f.sha;
      return api(NF,{method:'PUT',body:JSON.stringify(b)}).then(function(r){
        if((r.status===409||r.status===422)&&!again){notePush=null;return pushNotes(true)}
        chk(r);Object.keys(sending).forEach(function(k){if((S.n[k]||'')===sending[k])delete S.d[k]});save();noteErr=''})})
    .catch(function(e){noteErr=e.message||'offline'})
    .then(function(){notePush=null;noteStatus();if(Object.keys(S.d).length&&!noteErr)return pushNotes()});
  return notePush}
function noteStatus(){if(CV)cvStatus();document.querySelectorAll('.myed').forEach(edStatus);var el=document.getElementById('mineSt'),t=curTopic();if(!el||!t)return;
  if(!GH){el.textContent='Saved on this device only. Connect GitHub in the “⋯” menu to sync with your other devices.';return}
  if(noteErr&&S.d[t]){el.textContent='Saved on this device. Not synced yet ('+noteErr+'); it will retry automatically.';return}
  el.textContent=S.d[t]?'Saving…':'Synced with GitHub · same on all your devices.'}
function bindNotes(id){var n=document.getElementById('mine');if(!n)return;
  noteStatus();
  n.oninput=function(){S.n[id]=n.value;S.d[id]=1;save();noteStatus();clearTimeout(noteTimer);noteTimer=setTimeout(pushNotes,2000)};
  n.onblur=function(){if(S.d[id]){clearTimeout(noteTimer);pushNotes()}};
  /* bring in changes made on another device, unless I am typing here */
  pullNotes().then(function(){if(curTopic()!==id)return;var el=document.getElementById('mine');
    if(el&&document.activeElement!==el&&!S.d[id]&&el.value!==(S.n[id]||''))el.value=S.n[id]||'';noteStatus();if(GH)pushNotes()})}
/* send pending edits when leaving the page or switching apps */
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden'){clearTimeout(noteTimer);pushNotes()}else{var t=curTopic();if(t)bindNotes(t)}});
window.addEventListener('online',function(){pushNotes()});

/* ---- image zoom ---- */
var lb=document.createElement('div');lb.className='lb';lb.hidden=true;lb.innerHTML='<button class="lb-x" aria-label="Close">✕</button><div class="lb-s"><img alt=""></div>';document.body.appendChild(lb);
var lbi=lb.querySelector('img');
document.addEventListener('click',function(e){var im=e.target.closest&&e.target.closest('img[data-zoom]');if(im){lbi.src=im.src;lbi.className='';lb.hidden=false;document.body.style.overflow='hidden'}});
lbi.onclick=function(){lbi.classList.toggle('big')};
function closeLb(){lb.hidden=true;document.body.style.overflow=''}
lb.addEventListener('click',function(e){if(e.target===lb||e.target.className==='lb-x'||e.target.className==='lb-s')closeLb()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!lb.hidden)closeLb()});
route();
/* load the written notes, then redraw once (keeping the scroll position, and not while typing) */
loadNotes().then(function(){
  var a=document.activeElement,typing=a&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT');
  if(typing)return;
  var y=window.scrollY;route();window.scrollTo(0,y)});
})();
