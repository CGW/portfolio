/* Portfolio analytics. Same events as the Suno and Skool sites: Arrived via {source, link}, Click {page, target}, Time on page {page, band}. No cookies, no personal data. Clicks inside [data-no-track] (interactive demos that promise not to record choices) are ignored. */
(function(){
  window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};
  var page=location.pathname.replace(/\.html$/,'')||'/';
  function ev(name,data){try{window.va('event',{name:name,data:data})}catch(e){}}
  var q=new URLSearchParams(location.search),src=q.get('utm_source'),link=q.get('utm_content')||q.get('utm_medium');
  if(src||link)ev('Arrived via',{source:src||'(none)',link:link||'(none)'});
  document.addEventListener('click',function(e){if(e.target.closest('[data-no-track]'))return;var t=e.target.closest('a,button,.area,.t,canvas');if(!t)return;
    var label=(t.getAttribute('aria-label')||t.textContent||t.tagName||'').replace(/\s+/g,' ').trim().slice(0,60)||t.tagName;ev('Click',{page:page,target:label})},true);
  var shown=0,start=Date.now(),sent=false;
  function band(s){return s<10?'0-10s':s<30?'10-30s':s<120?'30s-2m':s<300?'2-5m':'5m+'}
  function flush(){if(sent)return;sent=true;var s=(shown+(document.hidden?0:Date.now()-start))/1000;ev('Time on page',{page:page,band:band(s)})}
  document.addEventListener('visibilitychange',function(){if(document.hidden){shown+=Date.now()-start;flush()}else{start=Date.now()}});
  addEventListener('pagehide',flush);
})();
