// Search Games: play your own search game. Your text goes only to this site's /api/search-game,
// which sends it to Anthropic to answer. Nothing is stored; the game lives in this tab.
(function(){
  'use strict';
  var D = JSON.parse(document.getElementById('sg-data').textContent);
  var S = D.sample;
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  function E(n,d){try{window.sgEv&&window.sgEv(n,d)}catch(e){}}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  var stage = $('#stage'), STEPS = ['Scenario','Questions','Experiment','Proposal'];
  var st = {step:0, scenario:'', clarify:null, answers:{}, bp:null, md:'', sample:false, size:null, busy:false};
  var LIMIT = 3, KEY = 'sg-games';
  function used(){try{return +sessionStorage.getItem(KEY)||0}catch(e){return window.__sgN||0}}
  function bump(){var n=used()+1;try{sessionStorage.setItem(KEY,n)}catch(e){window.__sgN=n}}

  /* ---------- API ---------- */
  function ask(mode, extra){
    var payload = Object.assign({mode:mode, scenario:st.scenario}, extra||{});
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var t = setTimeout(function(){ if(ctl) ctl.abort() }, mode==='proposal'?60000:30000);
    return fetch('/api/search-game', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload), signal: ctl?ctl.signal:undefined})
      .then(function(r){ clearTimeout(t); if(!r.ok) return r.json().catch(function(){return {}}).then(function(j){ throw new Error(j.error||('HTTP '+r.status)) }); return r.json() });
  }
  function wait(msg){ return '<div class="wait"><span class="dots"><span></span><span></span><span></span></span>'+esc(msg)+'</div>' }
  function fail(e){
    var lim = /limit/.test(e.message);
    return '<div class="err"><p>'+(lim?'You\'ve reached this visit\'s limit for live games. ':'The game designer isn\'t reachable here. ')+'You can still play the sample game: a streaming-recommendations scenario I wrote to show the whole flow.</p><button type="button" class="ghost" data-act="sample">Play the sample game</button></div>';
  }

  /* ---------- rail ---------- */
  function rail(){
    var r = $('.rail'); r.innerHTML = STEPS.map(function(n,i){
      var ok = i===0 || (i===1 && st.clarify) || (i===2 && st.bp) || (i===3 && st.md);
      return '<button type="button" data-go="'+i+'" class="'+(i===st.step?'on':'')+(ok&&i<st.step?' done':'')+'"'+(ok?'':' disabled')+'>'+(i+1)+' · '+n+'</button>' }).join('');
  }
  function go(i){ E('Search game step',{step:STEPS[i],mode:st.sample?'sample':'live'}); st.step=i; render(); window.scrollTo({top:0,behavior:'smooth'}) }

  /* ---------- step 0: scenario ---------- */
  function s0(){
    return '<section class="step"><p class="kick">Search Games</p><h1>Play your own search game</h1>'+
      '<p class="lede">Describe a product and what you want to learn about how people find things in it. I\'ll ask a few questions, design the experiment with you (the pattern, the metrics, how they connect, how big it must be) and turn it into a proposal you can take to your team.</p>'+
      '<label for="sc" class="cap">Your scenario (up to 600 characters)</label><textarea id="sc" rows="5" maxlength="600" placeholder="e.g. Our marketplace added filters for price and style. Are people finding what they want faster, or giving up?">'+esc(st.scenario)+'</textarea>'+
      '<div class="row"><button type="button" class="btn" data-act="start">Design my game →</button><span class="cap">'+Math.max(0,LIMIT-used())+' of '+LIMIT+' live games left this visit</span></div>'+
      '<p class="cap">Or start from one of these:</p><div class="row">'+D.starters.map(function(s){return '<button type="button" class="chip" data-starter="'+esc(s)+'">'+esc(s)+'</button>'}).join('')+'</div>'+
      '<div class="row"><button type="button" class="ghost" data-act="sample">See a finished sample game</button></div>'+
      '<p class="cap">Your scenario is sent to Anthropic\'s API to design the game. This site stores nothing. Designs use the metric families from the <a href="'+D.glossary+'">Search Games glossary</a>.</p></section>';
  }

  /* ---------- step 1: questions ---------- */
  function s1(){
    var c = st.clarify; if(!c) return '';
    return '<section class="step"><p class="kick">Step 2 of 4 · Questions '+badge()+'</p><h2>'+esc(c.summary)+'</h2><p class="cap">Pick the answers closest to your situation, or write your own.</p>'+
      c.questions.map(function(q){ var a = st.answers[q.id]||'';
        return '<div class="q" data-q="'+esc(q.id)+'"><p>'+esc(q.q)+'</p><div class="opts">'+q.options.map(function(o){return '<button type="button" class="opt'+(a===o?' on':'')+'" data-opt="'+esc(o)+'">'+esc(o)+'</button>'}).join('')+'</div>'+
        '<input type="text" class="own" maxlength="200" placeholder="Something else…" value="'+(q.options.indexOf(a)<0?esc(a):'')+'" style="margin-top:10px"></div>' }).join('')+
      '<div class="row"><button type="button" class="btn" data-act="build">Build the experiment →</button><button type="button" class="ghost" data-go="0">← Edit scenario</button></div></section>';
  }

  /* ---------- step 2: experiment ---------- */
  function mcard(m, cls){ if(!m) return '';
    var f = famOf(m), col = f ? D.families[f].col : '#8b9098';
    return '<div class="metric" style="--c:'+col+'"><b>'+esc(m.name)+(m.custom?'<span class="new" title="Not in the glossary yet">new</span>':'')+'</b>'+
      (m.definition?'<small>'+esc(m.definition)+'</small>':'')+'<small>'+esc(m.why||'')+'</small><small>'+esc(f?D.families[f].name:(m.family||''))+'</small></div>' }
  function s2(){
    var b = st.bp; if(!b) return '';
    return '<section class="step"><p class="kick">Step 3 of 4 · Experiment '+badge()+'</p><h2>'+esc(b.title)+'</h2><p class="lede">'+esc(b.question)+'</p>'+
      '<div class="card"><h3>Hypothesis</h3><p class="big">'+esc(b.hypothesis)+'</p></div>'+
      '<div class="grid2"><div class="card"><h3>Pattern</h3><p class="big">'+esc(b.pattern.name)+'</p><p class="cap">'+esc(b.pattern.why)+'</p></div>'+
      '<div class="card"><h3>Randomised by</h3><p class="big">'+esc(b.unit)+'</p><p class="cap">'+esc(b.goal)+'</p></div></div>'+
      '<div class="card"><h3>Arms</h3><div class="arms">'+(b.arms||[]).map(function(a){return '<div class="arm"><b>'+esc(a.name)+'</b><br><span class="cap">'+esc(a.description)+'</span></div>'}).join('')+'</div></div>'+
      '<div class="card"><h3>What we\'ll measure</h3><p class="role r-p">Primary: decides the result</p>'+mcard(b.primary)+
      '<p class="role r-s">Secondary: explains it</p><div class="grid2">'+(b.secondary||[]).map(function(m){return mcard(m)}).join('')+'</div>'+
      '<p class="role r-g">Guardrails: must not get worse</p><div class="grid2">'+(b.guardrails||[]).map(function(m){return mcard(m)}).join('')+'</div></div>'+
      sizing()+
      '<div class="card"><h3>Decision rule</h3><p>'+esc(b.decision)+'</p><h3 style="margin-top:14px">Risks</h3><ul>'+(b.risks||[]).map(function(r){return '<li>'+esc(r)+'</li>'}).join('')+'</ul>'+
      '<h3 style="margin-top:14px">Timeline</h3><ol class="tl">'+(b.timeline||[]).map(function(t){return '<li><b>'+esc(t.step)+'</b>: '+esc(t.detail)+'</li>'}).join('')+'</ol></div>'+
      '<div class="card"><h3>Change something</h3><div class="revise"><input type="text" id="rev" maxlength="300" placeholder="e.g. Make it an interleaving test, or add a guardrail for latency"><button type="button" class="ghost" data-act="revise"'+(st.sample?' disabled title="Live games only"':'')+'>Revise</button></div><div id="revout"></div></div>'+
      '<div class="row"><button type="button" class="btn" data-act="proposal">Write the proposal →</button><button type="button" class="ghost" data-go="1">← Questions</button></div></section>';
  }

  /* ---------- sizing ---------- */
  var ZA = 1.959964, ZB = 0.841621;
  function nPerArm(p, d){ var p2 = Math.min(.999, p+d), pb=(p+p2)/2; return Math.ceil(Math.pow(ZA*Math.sqrt(2*pb*(1-pb)) + ZB*Math.sqrt(p*(1-p)+p2*(1-p2)), 2) / (d*d)); }
  function npdf(x,m,s){return Math.exp(-.5*Math.pow((x-m)/s,2))/(s*Math.sqrt(2*Math.PI))}
  function sizing(){
    var b = st.bp; if(!st.size) st.size = {p:b.baseline, d:b.mde, daily:5000};
    return '<div class="card sz"><h3>Size and duration</h3><p class="cap">Baseline and effect are planning assumptions'+(st.sample?'':' suggested for your scenario')+'. Move them to see what the test would need.</p>'+
      '<label>Baseline rate for the primary metric: <output id="o-p"></output></label><input type="range" id="r-p" min="0.005" max="0.6" step="0.005" value="'+st.size.p+'">'+
      '<label>Smallest change worth detecting: <output id="o-d"></output></label><input type="range" id="r-d" min="0.002" max="0.1" step="0.001" value="'+st.size.d+'">'+
      '<label>Eligible '+esc((b.unit||'units').split(' ')[0].toLowerCase())+'s per day: <output id="o-t"></output></label><input type="range" id="r-t" min="2" max="5" step="0.05" value="'+Math.log10(st.size.daily)+'">'+
      '<div class="kpi"><div><b id="k-n"></b><span>needed per arm</span></div><div><b id="k-tot"></b><span>in total ('+(b.arms||[]).length+' arms)</span></div><div><b id="k-days"></b><span>days at that traffic</span></div></div>'+
      '<svg class="bell" id="bell" viewBox="0 0 640 200" role="img" aria-label="No-effect curve against the smallest detectable effect"></svg>'+
      '<p class="cap">Two-proportion test, 95% confidence, 80% power. Left curve: what the measured difference looks like if the change does nothing. Right: the effect you want to catch. The shaded area is the chance you detect it.</p></div>';
  }
  function drawSize(){
    var rp=$('#r-p'); if(!rp) return;
    var p=+rp.value, d=+$('#r-d').value, daily=Math.round(Math.pow(10,+$('#r-t').value));
    st.size={p:p,d:d,daily:daily};
    var arms=(st.bp.arms||[]).length||2, n=nPerArm(p,d), tot=n*arms, days=Math.max(1,Math.ceil(tot/daily));
    $('#o-p').textContent=(p*100).toFixed(1)+'%'; $('#o-d').textContent=(d*100).toFixed(1)+' points'; $('#o-t').textContent=daily.toLocaleString();
    $('#k-n').textContent=n.toLocaleString(); $('#k-tot').textContent=tot.toLocaleString(); $('#k-days').textContent=days>=14?days+'':days+' (run 14+)';
    var se=Math.sqrt(2*p*(1-p)/n), lo=-4*se, hi=d+4*se, W=640,H=200,L=10,R=10,T=10,B=28,pw=W-L-R,ph=H-T-B;
    var X=function(x){return L+(x-lo)/(hi-lo)*pw}, ymax=npdf(0,0,se)*1.1, Y=function(y){return T+ph-y/ymax*ph};
    var pts=function(m){var s='';for(var i=0;i<=160;i++){var x=lo+(hi-lo)*i/160;s+=(i?'L':'M')+X(x).toFixed(1)+','+Y(npdf(x,m,se)).toFixed(1)}return s};
    var crit=ZA*se, sh='M'+X(crit).toFixed(1)+','+Y(0); for(var i=0;i<=80;i++){var x=crit+(hi-crit)*i/80; sh+='L'+X(x).toFixed(1)+','+Y(npdf(x,d,se)).toFixed(1)} sh+='L'+X(hi).toFixed(1)+','+Y(0)+'Z';
    $('#bell').innerHTML='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+(T+ph)+'" y2="'+(T+ph)+'" stroke="#2a3040"/>'+
      '<path d="'+sh+'" fill="#ff7a45" opacity=".2"/><path d="'+pts(0)+'" fill="none" stroke="#a8adb8" stroke-width="2.2" stroke-dasharray="6 4"/>'+
      '<path d="'+pts(d)+'" fill="none" stroke="#ff7a45" stroke-width="2.6"/>'+
      '<line x1="'+X(crit)+'" x2="'+X(crit)+'" y1="'+T+'" y2="'+(T+ph)+'" stroke="#f3efe6" stroke-dasharray="3 3"/>'+
      '<text x="'+(X(0))+'" y="'+(H-8)+'" fill="#a8adb8" font-size="12" text-anchor="middle">no effect</text>'+
      '<text x="'+(X(d))+'" y="'+(H-8)+'" fill="#ff7a45" font-size="12" text-anchor="middle">+'+(d*100).toFixed(1)+' pts</text>';
  }
  function sizeNote(){ var s=st.size||{p:st.bp.baseline,d:st.bp.mde,daily:5000}; var n=nPerArm(s.p,s.d);
    return 'Assumed baseline '+(s.p*100).toFixed(1)+'%, smallest change '+(s.d*100).toFixed(1)+' points, 95% confidence, 80% power: about '+n.toLocaleString()+' per arm; at '+s.daily.toLocaleString()+' eligible per day that is about '+Math.ceil(n*((st.bp.arms||[]).length||2)/s.daily)+' days.' }

  /* ---------- step 3: proposal ---------- */
  function md2html(md){
    var out=[], list=null;
    md.split(/\n/).forEach(function(line){
      var l=esc(line).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>');
      var m;
      if((m=l.match(/^(#{1,3})\s+(.*)/))){ if(list){out.push('</ul>');list=null} out.push('<h'+m[1].length+'>'+m[2]+'</h'+m[1].length+'>'); }
      else if((m=l.match(/^\s*[-*]\s+(.*)/))){ if(!list){out.push('<ul>');list=1} out.push('<li>'+m[1]+'</li>'); }
      else if(l.trim()===''){ if(list){out.push('</ul>');list=null} }
      else { if(list){out.push('</ul>');list=null} out.push('<p>'+l+'</p>'); }
    }); if(list) out.push('</ul>'); return out.join('');
  }
  function s3(){
    if(!st.md) return '';
    return '<section class="step"><p class="kick">Step 4 of 4 · Proposal '+badge(true)+'</p><div class="prop">'+md2html(st.md)+'</div>'+
      '<div class="row"><button type="button" class="btn" data-act="copy">Copy as Markdown</button><button type="button" class="ghost" data-act="download">Download .md</button><button type="button" class="ghost" data-act="print">Print or save as PDF</button><button type="button" class="ghost" data-go="2">← Back to the experiment</button></div>'+
      '<p class="cap" id="copied" aria-live="polite"></p><div class="row"><button type="button" class="ghost" data-act="new">Play another game</button></div></section>';
  }
  function badge(write){ return st.sample?' <span class="badge sample">Sample game · pre-written</span>':' <span class="badge ai">Designed with '+(write?'Claude Sonnet':'Claude Haiku')+'</span>' }

  /* ---------- side map ---------- */
  function famOf(m){ if(!m) return null; var k=D.metricFam[String(m.name||'').toLowerCase()]; if(k) return k;
    var f=String(m.family||'').toLowerCase(); for(var key in D.families){ var n=D.families[key].name.toLowerCase(); if(f && (f===n || f.indexOf(n)>=0 || n.indexOf(f)>=0 || f.indexOf(key)>=0)) return key } return null }
  function side(){
    var roles={}, b=st.bp;
    if(b){ (b.guardrails||[]).forEach(function(m){var f=famOf(m); if(f) roles[f]='g'}); (b.secondary||[]).forEach(function(m){var f=famOf(m); if(f) roles[f]='s'}); var f=famOf(b.primary); if(f) roles[f]='p'; }
    var keys=Object.keys(D.families), W=360, H=340, cx=180, cy=168, R=118, pos={};
    keys.forEach(function(k,i){var a=-Math.PI/2+2*Math.PI*i/keys.length; pos[k]=[cx+R*Math.cos(a), cy+R*Math.sin(a)]});
    var e=D.edges.map(function(x){var a=pos[x[0]],c=pos[x[1]],on=roles[x[0]]&&roles[x[1]];
      return '<path class="fe'+(on?' on':'')+'" d="M'+a[0].toFixed(1)+','+a[1].toFixed(1)+' Q'+cx+','+cy+' '+c[0].toFixed(1)+','+c[1].toFixed(1)+'" stroke-width="'+(1+x[2])+'" opacity="'+(on?1:.6)+'"/>'}).join('');
    var n=keys.map(function(k){var p=pos[k], r=roles[k], lx=p[0]+(p[0]>cx+5?14:p[0]<cx-5?-14:0), an=p[0]>cx+5?'start':p[0]<cx-5?'end':'middle', ly=p[1]+(p[1]<cy-90?-14:p[1]>cy+90?22:4);
      return '<g class="fn '+(r||'')+'"><circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="'+(r?13:8)+'"/><text x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="'+an+'">'+esc(D.families[k].short)+'</text></g>'}).join('');
    var used=Object.keys(roles).map(function(k){return D.families[k].name});
    var why = !b ? 'The ten families of search metrics. As your game takes shape, the families it draws on light up, and the lines show which of them are measured together in the studies.'
      : (used.length>1 ? 'Your design draws on '+used.length+' families: '+used.join(', ')+'. Lit lines are families the Search Games studies already measure together. A primary metric needs guardrails from a different family, because a change can win on one and lose on another.'
      : 'Your design draws on one family. Consider a guardrail from another family: a change can win on one measure and lose on another.');
    var custom = b ? [b.primary].concat(b.secondary||[], b.guardrails||[]).filter(function(m){return m&&m.custom}) : [];
    $('#side').innerHTML='<h3>How the metrics connect</h3><svg class="mapsvg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Metric families; families used by this game are highlighted">'+e+n+'</svg>'+
      '<div class="legend"><span><i style="background:var(--acc)"></i>Primary</span><span><i style="background:var(--teal)"></i>Secondary</span><span><i style="background:var(--amber)"></i>Guardrail</span></div>'+
      '<p class="why">'+esc(why)+'</p>'+(custom.length?'<p class="why">New metrics this game needs that the glossary doesn\'t have yet: '+custom.map(function(m){return '<b>'+esc(m.name)+'</b>'}).join(', ')+'.</p>':'')+
      '<p class="cap" style="margin-top:14px"><a href="'+D.glossary+'">Open the full glossary →</a></p>';
  }

  /* ---------- render + events ---------- */
  function render(){ rail(); stage.innerHTML=[s0,s1,s2,s3][st.step](); side(); if(st.step===2) drawSize(); }
  function sample(){ st.sample=true; st.scenario=S.scenario; st.clarify=S.clarify; st.answers={}; S.clarify.questions.forEach(function(q,i){st.answers[q.id]=S.answers[i].a}); st.bp=JSON.parse(JSON.stringify(S.blueprint)); st.size=null; st.md=S.proposal; go(2); }
  function busy(on, msg){ st.busy=on; $$('button',stage).forEach(function(b){b.disabled=on}); if(on){ var w=document.createElement('div'); w.id='busy'; w.innerHTML=wait(msg); stage.appendChild(w); w.scrollIntoView({behavior:'smooth',block:'center'}) } else { var x=$('#busy'); if(x) x.remove() } }
  function errorBox(e){ var w=document.createElement('div'); w.innerHTML=fail(e); stage.appendChild(w); }

  stage.addEventListener('input', function(e){ if(e.target.id==='sc') st.scenario=e.target.value; if(e.target.classList.contains('own')){ var q=e.target.closest('.q').getAttribute('data-q'); st.answers[q]=e.target.value; $$('.opt',e.target.closest('.q')).forEach(function(o){o.classList.remove('on')}) } if(/^r-/.test(e.target.id)) drawSize(); });
  document.addEventListener('click', function(e){
    var t=e.target.closest('button'); if(!t || st.busy) return;
    if(t.hasAttribute('data-go')) return go(+t.getAttribute('data-go'));
    if(t.hasAttribute('data-starter')){ st.scenario=t.getAttribute('data-starter'); $('#sc').value=st.scenario; $('#sc').focus(); return; }
    if(t.hasAttribute('data-opt')){ var q=t.closest('.q'); $$('.opt',q).forEach(function(o){o.classList.remove('on')}); t.classList.add('on'); st.answers[q.getAttribute('data-q')]=t.getAttribute('data-opt'); $('.own',q).value=''; return; }
    var act=t.getAttribute('data-act'); if(!act) return;
    if(act==='sample') return sample();
    if(act==='new'){ E('Search game action',{action:'new game',mode:st.sample?'sample':'live'}); st={step:0,scenario:'',clarify:null,answers:{},bp:null,md:'',sample:false,size:null,busy:false}; return render(); }
    if(act==='start'){ st.scenario=($('#sc').value||'').trim(); if(st.scenario.length<12){ $('#sc').focus(); return; }
      if(used()>=LIMIT){ errorBox(new Error('limit')); return; }
      st.sample=false; st.answers={}; st.bp=null; st.md=''; st.size=null; busy(true,'Reading your scenario…');
      ask('clarify').then(function(j){ bump(); busy(false); st.clarify=j; go(1) }).catch(function(e){ busy(false); errorBox(e) }); return; }
    if(act==='build'){ if(st.sample){ st.bp=JSON.parse(JSON.stringify(S.blueprint)); return go(2) }
      var answers=st.clarify.questions.map(function(q){return {q:q.q, a:st.answers[q.id]||'No preference'}});
      busy(true,'Designing the experiment…'); ask('blueprint',{answers:answers}).then(function(j){ busy(false); st.bp=j.blueprint; st.size=null; st.md=''; go(2) }).catch(function(e){ busy(false); errorBox(e) }); return; }
    if(act==='revise'){ E('Search game action',{action:'revise',mode:st.sample?'sample':'live'}); var ins=($('#rev').value||'').trim(); if(!ins) return; busy(true,'Revising…');
      ask('revise',{blueprint:st.bp, instruction:ins}).then(function(j){ busy(false); st.bp=j.blueprint; st.size=null; st.md=''; render() }).catch(function(e){ busy(false); errorBox(e) }); return; }
    if(act==='proposal'){ if(st.sample){ st.md=S.proposal; return go(3) }
      busy(true,'Writing the proposal with Claude Sonnet…'); ask('proposal',{blueprint:st.bp, sizing:sizeNote()}).then(function(j){ busy(false); st.md=j.markdown; go(3) }).catch(function(e){ busy(false); errorBox(e) }); return; }
    if(act==='copy'){ E('Search game action',{action:'copy',mode:st.sample?'sample':'live'}); (navigator.clipboard?navigator.clipboard.writeText(st.md):Promise.reject()).then(function(){ $('#copied').textContent='Copied.' }).catch(function(){ $('#copied').textContent='Copy blocked here: select the text and copy it.' }); return; }
    if(act==='download'){ E('Search game action',{action:'download',mode:st.sample?'sample':'live'}); try{ var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([st.md],{type:'text/markdown'})); a.download=(st.bp&&st.bp.title||'search-game').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()+'.md'; document.body.appendChild(a); a.click(); a.remove(); }catch(err){ $('#copied').textContent='Download blocked here: use Copy instead.' } return; }
    if(act==='print'){ window.print(); return; }
  });
  render();
})();
