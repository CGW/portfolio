// Glossary: families map + metric assistant. Questions go only to this site's /api/metric-assistant.
(function(){
  function $(s,r){return (r||document).querySelector(s)}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
  function E(n,d){try{window.sgEv&&window.sgEv(n,d)}catch(e){}}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  var BASE=(function(){var s=document.querySelector('script[src*="glossary.js"]');return s?s.src.replace(/glossary\.js.*$/,''):'/search-measurement/'})(), LIDX='';
  /* ---------- families map ---------- */
  var gd=$('#gm-data');
  if(gd){
    var D=JSON.parse(gd.textContent), svg=$('.gm-svg'), panel=$('.gm-panel');
    var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){svg.classList.add('gm-in');io.disconnect()}})},{threshold:.25}):null;
    if(io) io.observe(svg); else svg.classList.add('gm-in');
    function pick(k,user){
      var f=D[k]; if(user) E('Glossary family',{family:f.name}); svg.classList.add('gm-focus');
      $$('.gm-n',svg).forEach(function(n){var on=n.getAttribute('data-k')===k, near=f.links.some(function(l){return l[0]===n.getAttribute('data-k')});
        n.classList.toggle('on',on); n.classList.toggle('near',near); n.setAttribute('aria-pressed',on?'true':'false')});
      $$('.gm-e',svg).forEach(function(e){e.classList.toggle('on',e.getAttribute('data-a')===k||e.getAttribute('data-b')===k)});
      var links=f.links.length?f.links.map(function(l){return '<button type="button" class="gm-chip" data-k="'+l[0]+'" style="--c:'+D[l[0]].col+'">'+esc(D[l[0]].name)+' <small>'+l[1]+'</small></button>'}).join(' '):'<span class="s-cap">Not yet paired with another family in these studies.</span>';
      panel.innerHTML='<p class="gm-pk" style="--c:'+f.col+'">'+esc(f.name)+'</p><p class="gm-pq">'+esc(f.q)+'</p>'+
        '<p class="gm-ph">Metrics</p><p>'+f.metrics.map(function(m,i){return '<a class="gm-met" href="#'+f.ids[i]+'" style="--c:'+f.col+'">'+esc(m)+'</a>'}).join(' ')+'</p>'+
        '<p class="gm-ph">Measured together with</p><p>'+links+'</p>'+
        '<p class="gm-ph">Studies</p><p class="s-cap">'+(f.studies.length?f.studies.map(function(s){return '<a href="'+BASE+s[2]+'/'+LIDX+'">'+s[0]+' '+esc(s[1])+'</a>'}).join(' · '):'None yet. This family is for questions the studies haven\'t reached.')+'</p>'+
        '<p><a href="#'+k+'">Read the '+esc(f.name.toLowerCase())+' definitions ↓</a></p>';
      $$('.gm-chip',panel).forEach(function(c){c.addEventListener('click',function(){pick(c.getAttribute('data-k'))})});
    }
    $$('.gm-n',svg).forEach(function(n){
      n.addEventListener('click',function(){pick(n.getAttribute('data-k'),1)});
      n.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(n.getAttribute('data-k'))}});
    });
    pick(Object.keys(D)[0]);
  }
  /* ---------- metric assistant ---------- */
  var form=$('.ga-form'); if(!form) return;
  var IDX=JSON.parse($('#ga-index').textContent), out=$('.ga-out'), q=$('#ga-q'), go=$('.ga-go'), left=$('.ga-left');
  var LIMIT=5, KEY='ga-count';
  function used(){try{return +sessionStorage.getItem(KEY)||0}catch(e){return window.__gaN||0}}
  function bump(){var n=used()+1; try{sessionStorage.setItem(KEY,n)}catch(e){window.__gaN=n}; show()}
  function show(){var r=Math.max(0,LIMIT-used()); left.textContent=r+' of '+LIMIT+' questions left this visit'; go.disabled=r===0}
  show();
  $$('.ga-try').forEach(function(b){b.addEventListener('click',function(){q.value=b.textContent; q.focus()})});
  function findId(name){var n=String(name||'').toLowerCase(); for(var i=0;i<IDX.length;i++){if(IDX[i].name.toLowerCase()===n)return IDX[i]} return null}
  function offline(text){
    var words=text.toLowerCase().match(/[a-z]{4,}/g)||[];
    var stop={'what':1,'that':1,'with':1,'have':1,'from':1,'this':1,'they':1,'would':1,'does':1,'just':1,'know':1,'people':1,'their':1,'about':1,'which':1,'when':1};
    var scored=IDX.map(function(m){var s=0; words.forEach(function(w){if(!stop[w]&&m.text.indexOf(w.slice(0,5))>=0)s++}); return [s,m]}).filter(function(x){return x[0]>0});
    scored.sort(function(a,b){return b[0]-a[0]});
    return scored.slice(0,4).map(function(x){return x[1]});
  }
  function render(res, isOffline){
    var html='';
    if(isOffline){
      html+='<p class="ga-badge">Offline match · no AI</p><p>The assistant isn\'t reachable here, so these are glossary metrics whose definitions share words with your question.</p>';
      var m=res; if(!m.length) html+='<p>No close matches. Try naming the behaviour you care about (clicks, purchases, giving up, refining a search).</p>';
      html+=m.map(function(x){return '<div class="ga-m"><a href="#'+x.id+'"><b>'+esc(x.name)+'</b></a> <span class="s-cap">'+esc(x.famname)+'</span></div>'}).join('');
    } else {
      html+='<p class="ga-badge">Suggested by Claude</p>'+(res.answer?'<p>'+esc(res.answer)+'</p>':'');
      html+=(res.metrics||[]).map(function(x){var g=findId(x.name);
        return '<div class="ga-m">'+(g?'<a href="#'+g.id+'"><b>'+esc(x.name)+'</b></a>':'<b>'+esc(x.name)+'</b>')+(x.family?' <span class="s-cap">'+esc(x.family)+'</span>':'')+
          (x.why?'<p>'+esc(x.why)+'</p>':'')+(x.caveat?'<p class="ga-cav"><b>Watch out</b> '+esc(x.caveat)+'</p>':'')+'</div>'}).join('');
      if(res.report) html+='<p class="ga-rep"><b>For a report</b> '+esc(res.report)+'</p>';
    }
    out.innerHTML=html;
  }
  form.addEventListener('submit',function(e){
    e.preventDefault(); var text=q.value.trim().slice(0,300); if(!text||used()>=LIMIT) return;
    go.disabled=true; out.innerHTML='<p class="s-cap ga-wait">Thinking…</p>';
    var ctl=('AbortController' in window)?new AbortController():null; var t=setTimeout(function(){if(ctl)ctl.abort()},20000);
    fetch('/api/metric-assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q:text}),signal:ctl?ctl.signal:undefined})
      .then(function(r){if(!r.ok) throw new Error(r.status); return r.json()})
      .then(function(j){clearTimeout(t); bump(); render(j,false); E('Design game asked',{mode:'live'})})
      .catch(function(){clearTimeout(t); render(offline(text),true); show(); E('Design game asked',{mode:'offline'})});
  });
})();
