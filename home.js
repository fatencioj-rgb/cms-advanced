/* Study Hub: INDEX (portada).
   This file and home.css are the only ones to edit when working on the index design.
   app.js calls window.StudyHubHome(api) every time the index is shown.
   api = { app, S, TOPICS, GROUPS, topicById, hasNotes, gcOf, esc, splitBlocks }
     app      the <main id="app"> element: write the page into app.innerHTML
     S        the saved state of this device (S.last = {id, bi} is the last topic and block opened)
     TOPICS   all syllabus topics (data.js); GROUPS = the 6 groups
     gcOf(id) pastel colour of a group; esc(s) escapes text; hasNotes(t) true if the topic has notes */
window.StudyHubHome=function(api){
  var app=api.app,S=api.S,TOPICS=api.TOPICS,GROUPS=api.GROUPS,esc=api.esc,gcOf=api.gcOf,hasNotes=api.hasNotes,topicById=api.topicById,splitBlocks=api.splitBlocks;
  var ready=TOPICS.filter(hasNotes).length,h='',cont='',last=S.last&&topicById(S.last.id);
  if(last){var sp=hasNotes(last)?splitBlocks(last.notes):null,bi=S.last.bi||0,bt=sp&&sp.blocks[bi]?sp.blocks[bi].title:'';
    cont='<a class="resume" href="#/t/'+last.id+(sp&&sp.blocks.length?'/'+(bi+1):'')+'"><span class="rl">CONTINUE WHERE YOU LEFT OFF</span><b>'+esc(last.name)+'</b>'+(bt?'<span class="rs">'+esc(bt)+'</span>':'')+'<span class="ra">Open →</span></a>'}
  h+='<section class="hero"><div><p class="eyebrow">Court of Master Sommeliers Europe · 2026/27</p><h1>Advanced Sommelier</h1>'+
     '<p class="lede">My study notes, organised by syllabus section. Each topic has what the syllabus asks for at Advanced level and, once researched, my notes on it.</p>'+
     '<p class="count">'+TOPICS.length+' sections · '+ready+' with notes written</p></div>'+cont+'</section>';
  h+='<section class="groups">'+GROUPS.map(function(g){
    var list=TOPICS.filter(function(t){return t.group===g.id}),n=list.filter(hasNotes).length;
    return '<article class="gcard" style="--gc:'+gcOf(g.id)+'"><a class="gc-head" href="#/g/'+g.id+'"><span class="gc-t">'+esc(g.name)+'</span><span class="gc-b">'+esc(g.blurb)+'</span></a>'+
      '<div class="gc-pills">'+list.map(function(t){return '<a class="pill" href="#/t/'+t.id+'">'+esc(t.name)+(hasNotes(t)?'<i class="nd"></i>':'')+'</a>'}).join('')+'</div>'+
      '<div class="gc-foot"><span>'+list.length+' topics · '+n+' with notes</span><a href="#/g/'+g.id+'">Open →</a></div></article>'}).join('')+'</section>';
  app.innerHTML=h;
};
