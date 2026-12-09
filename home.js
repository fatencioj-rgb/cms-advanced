/* Study Hub: INDEX (intro page), Petrus-style welcome.
   app.js calls window.StudyHubHome(api) every time the index is shown.
   api = { app, S, TOPICS, GROUPS, topicById, hasNotes, gcOf, esc, splitBlocks, getNote, setNote, pull, dotOf } */
window.StudyHubHome=function(api){
  var app=api.app,S=api.S,TOPICS=api.TOPICS,GROUPS=api.GROUPS,esc=api.esc,topicById=api.topicById,dotOf=api.dotOf||function(){return '#8FA1AC'};
  var hr=new Date().getHours(),greet=hr<12?'Good morning.':hr<18?'Good afternoon.':'Good evening.';
  var last=S.last&&topicById(S.last.id),lg=last&&GROUPS.filter(function(g){return g.id===last.group})[0];
  var WORD={france:'regions',europe:'regions',newworld:'regions'};
  var h='<section class="sh-intro"><div class="in-l">'+
    '<div class="in-lock"><span class="l1">Study <i>Hub</i></span><span class="l2">FIORELLA ATENCIO</span></div>'+
    '<h1 class="in-greet">'+greet+'</h1>'+
    '<p class="in-meta">Court of Master Sommeliers · Advanced Certificate · syllabus 2026/27.<br>Your notes, organised by region.</p>'+
    (last?'<a class="in-cont" href="#/t/'+last.id+'"><span class="in-k">Continue where you left off</span><span class="in-row"><i style="background:'+dotOf(last.group)+'"></i><b>'+esc(last.name)+'</b><span class="in-btn">Open →</span></span><span class="in-sub">'+esc(lg?lg.name:'')+'</span></a>'
         :'<div class="in-cont in-empty"><span class="in-k">Where to start</span><span class="in-sub">Pick a group on the right, then a region. Everything you write is saved as you type.</span></div>')+
    '</div><div class="in-r"><div class="in-k">The syllabus</div><nav class="in-list">'+
    GROUPS.map(function(g){var n=TOPICS.filter(function(t){return t.group===g.id}).length;
      return '<a class="in-g" href="#/g/'+g.id+'"><i style="background:'+dotOf(g.id)+'"></i><b>'+esc(g.name)+'</b><span>'+n+' '+(WORD[g.id]||'topics')+'</span><em>→</em></a>'}).join('')+
    '</nav></div></section>';
  app.innerHTML=h;
};
