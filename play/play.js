// SearchGames. Home: explore the metric-family wheel. "Design your own search game" opens a modal; the
// design is built on its own permalink page (/g/<id>/), cached in this browser and saved (abstracted)
// to the site's build log once a Blob store is connected.
(function(){
  'use strict';
  var D = JSON.parse(document.getElementById('sg-data').textContent), S = D.sample;
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function E(n,d){try{window.sgEv&&window.sgEv(n,d)}catch(e){}}
  function fresh(){return {scenario:'', design:null, md:'', sample:false, size:null, busy:false, loading:null, pending:{}, dives:{}}}
  var st = fresh();
  var LIMIT = 8, KEY = 'sg-designs';
  function used(){try{return +sessionStorage.getItem(KEY)||0}catch(e){return window.__sgN||0}}
  function bump(){var n=used()+1;try{sessionStorage.setItem(KEY,n)}catch(e){window.__sgN=n}}
  var MODE=document.body.getAttribute('data-mode')||'home';
  var note=$('#note'), stage=$('#stage'), ta=$('#say'), send=$('#send'), drawer=$('#dive');

  /* ---------- chat ---------- */
  function say(who, html){ if(who!=='ai'||!note) return {remove:function(){},set innerHTML(v){}}; note.innerHTML=html; note.hidden=false; return note; }
  function questions(d){
    if(!d.questions||!d.questions.length) return '';
    return '<p>Answers to these would sharpen it:</p>'+d.questions.map(function(q){
      return '<p class="qq">'+esc(q.q)+'</p><div class="chips">'+(q.options||[]).map(function(o){return '<button type="button" class="chip" data-ans="'+esc(q.q+': '+o)+'">'+esc(o)+'</button>'}).join('')+'</div>'}).join('');
  }
  function intro(){
    say('ai','<p>Describe a search, recommendation or discovery product and what you want to find out. I\'ll design the experiment: the test, the hypothesis, what to measure and how those measures connect on the chart, the plan, the next iterations and the report.</p>'+
      '<p class="cap">Try one:</p><div class="chips">'+D.starters.map(function(s){return '<button type="button" class="chip" data-start="'+esc(s)+'">'+esc(s)+'</button>'}).join('')+
      '<button type="button" class="chip" data-act="sample">See a finished example (streaming)</button></div>');
  }

  /* ---------- API ---------- */
  function api(mode, extra){
    var ctl=('AbortController' in window)?new AbortController():null, t=setTimeout(function(){if(ctl)ctl.abort()}, mode==='writeup'?70000:45000);
    return fetch('/api/search-game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({mode:mode,scenario:st.scenario},extra||{})),signal:ctl?ctl.signal:undefined})
      .then(function(r){clearTimeout(t); if(!r.ok) return r.json().catch(function(){return {}}).then(function(j){throw new Error(j.error||('HTTP '+r.status))}); return r.json()});
  }
  function failMsg(e){
    return '<p class="err">'+(/limit/.test(e.message)?'You\'ve reached this visit\'s limit for live designs.':'The designer isn\'t reachable here.')+'</p><p>You can still explore the finished streaming example.</p><div class="chips"><button type="button" class="chip" data-act="sample">Show the example</button></div>';
  }
  function setBusy(on){ st.busy=on; if(send) send.disabled=on; }

  function loadDetails(){
    // Two small calls in parallel: size and plan first (it unlocks the chart), methods and report alongside.
    var core=st.core;
    function get(mode, keys, need){ var f=function(){ return api(mode,{design:core}).then(function(r){ var x=r.details||{}; keys.forEach(function(k){ if(x[k]!=null) st.design[k]=x[k]; }); if(need&&!st.design[need]) throw 0; }); }; return f().catch(f); }
    st.pending.details=1; st.pending.methods=1; st.detailsFailed=0;
    var a=get('plan',['size','plan','decision','questions'],'size').catch(function(){ st.detailsFailed=1; }).then(function(){ delete st.pending.details; render(); });
    var b=get('methods',['analysis','iterations','report']).catch(function(){}).then(function(){ delete st.pending.methods; render(); });
    return Promise.all([a,b]);
  }
  // Sequential build: the core (test, hypothesis, metrics, links) first, then metric details and the plan in parallel.
  function build(instruction){
    if(st.busy) return;
    if(used()>=LIMIT){ say('ai',failMsg(new Error('limit'))); return; }
    setBusy(true); st.loading='Choosing the test and the metrics…'; st.md=''; render();
    var prev=st.design;
    api('core', instruction?{instruction:instruction, design:prev}:{}).then(function(j){
      bump(); st.design=j.design; st.size=null; st.loading=null; st.pending={metrics:1, details:1, methods:1}; render(true);
      say('ai','<p>'+(instruction?'Updated: ':'First design: ')+'<b>'+esc(j.design.title)+'</b>. The chart shows the families it measures and how they\'re read together. Filling in formulas and the plan…</p>');
      E('SearchGames step',{step:instruction?'refine':'design',mode:'live'});
      var core=JSON.parse(JSON.stringify(j.design));
      st.core=core; st.detailsFailed=0;
      var pd=loadDetails();
      var pm=api('metrics',{design:core}).then(function(r){ st.design.measurements=merge(st.design.measurements, r.measurements); }).catch(function(){}).then(function(){ delete st.pending.metrics; render(); });
      return Promise.all([pm,pd]).then(function(){
        saveBuild();
        var q=questions(st.design);
        say('ai','<p>Ready. Click any circle or metric to go deeper, answer the questions under <b>Sharpen it</b>, or change something here.</p>');
      });
    }).catch(function(e){ st.loading=null; st.design=prev; render(); say('ai',failMsg(e)); E('SearchGames step',{step:'design',mode:'unavailable'}); })
      .then(function(){ setBusy(false); });
  }
  function merge(a, b){
    if(!b) return a; var out={};
    ['primary','secondary','guardrails'].forEach(function(k){
      out[k]=(a[k]||[]).map(function(m,i){ var full=(b[k]||[]).filter(function(x){return x.name.toLowerCase()===m.name.toLowerCase()})[0]||(b[k]||[])[i]; return full?Object.assign({},m,full,{name:m.name,family:m.family||full.family}):m; });
    }); return out;
  }
  var cbox=$('#consent-box'), cwrap=$('#consent');
  function consented(){ try{ return localStorage.getItem('sg-consent')==='1' }catch(e){ return !!st.consent } }
  if(cwrap && consented()) cwrap.hidden=true;
  if(cbox) cbox.addEventListener('change',function(){ if(cbox.checked){ st.consent=1; try{localStorage.setItem('sg-consent','1')}catch(e){} cwrap.classList.remove('need'); } });
  function cacheBuild(){ try{ localStorage.setItem('sgb:'+st.buildId, JSON.stringify({id:st.buildId, scenario:st.scenario, changes:st.changes||[], design:st.design, md:st.md||''})) }catch(e){} }
  function newId(){ var a=new Uint8Array(8); crypto.getRandomValues(a); return Array.prototype.map.call(a,function(x){return ('0'+x.toString(36)).slice(-2)}).join('').slice(0,16); }
  function saveBuild(){
    if(st.sample||!st.design||!st.buildId) return; cacheBuild();
    fetch('/api/builds/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:st.buildId,consent:1,scenario:st.scenario,changes:st.changes||[],report:!!st.md,md:st.md||'',dives:st.diveCount||0,design:st.design})}).catch(function(){});
  }
  function submit(text){
    text=(text||'').trim(); if(text.length<3) return;
    if(!st.design){ return; }
    say('me','<p>'+esc(text)+'</p>'); if(ta) ta.value='';
    if(st.sample){ say('ai','<p>This is the pre-written example, so it can\'t be changed. Start your own from the wheel.</p><div class="chips"><a class="chip" href="/play/">Design your own search game</a></div>'); return; }
    (st.changes=st.changes||[]).push(text); build(text);
  }

  /* ---------- chord chart ---------- */
  var ROLECOL={p:['#FAECE7','#D85A30'], s:['#E1F5EE','#1D9E75'], g:['#FAEEDA','#BA7517']};
  var KEYS=Object.keys(D.families), CX=280, CY=238, R=180, POS={};
  KEYS.forEach(function(k,i){var a=-Math.PI/2+2*Math.PI*i/KEYS.length; POS[k]=[CX+R*Math.cos(a), CY+R*Math.sin(a)]});
  function roles(d){
    var r={}; if(!d) return r; var m=d.measurements||{};
    (m.guardrails||[]).forEach(function(x){ if(x.family) r[x.family]=r[x.family]||'g' });
    (m.secondary||[]).forEach(function(x){ if(x.family && r[x.family]!=='p') r[x.family]='s' });
    (m.primary||[]).forEach(function(x){ if(x.family) r[x.family]='p' });
    return r;
  }
  function curve(a,b){var mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,qx=mx*.45+CX*.55,qy=my*.45+CY*.55;return 'M'+a[0].toFixed(1)+' '+a[1].toFixed(1)+' Q'+qx.toFixed(1)+' '+qy.toFixed(1)+' '+b[0].toFixed(1)+' '+b[1].toFixed(1)}
  function nodes(r){
    return KEYS.map(function(k){
      var p=POS[k], ro=r[k], rad=ro==='p'?24:(ro?18:10), fill=ro?ROLECOL[ro][0]:'#efefef', stroke=ro?ROLECOL[ro][1]:'#b3b3b3';
      var right=p[0]>CX+8, left=p[0]<CX-8, top=p[1]<CY-R*.8, bottom=p[1]>CY+R*.8;
      var lx=right?p[0]+rad+10:left?p[0]-rad-10:p[0], ly=top?p[1]-rad-10:bottom?p[1]+rad+20:p[1]+5, an=right?'start':left?'end':'middle';
      return '<g class="nd" data-k="'+k+'" tabindex="0" role="button" aria-label="'+esc(D.families[k].name)+': open"><circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="'+rad+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+(ro?1.2:1)+'"/>'+
        '<text x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="'+an+'" font-size="'+(ro?16:13)+'" font-weight="'+(ro?600:400)+'" fill="'+(ro?'#15171b':'#7a7f87')+'">'+esc(D.families[k].short)+'</text></g>';
    }).join('');
  }
  function chart(d, animate){
    var r=roles(d), out=[];
    ((d&&d.links)||[]).forEach(function(l,i){
      var a=POS[l.a], b=POS[l.b]; if(!a||!b) return;
      var role=r[l.a]==='p'||r[l.b]==='p'?'p':(r[l.a]==='g'||r[l.b]==='g'?'g':'s');
      out.push('<path class="ch'+(animate?' draw':'')+'" data-a="'+l.a+'" data-b="'+l.b+'" pathLength="1" style="animation-delay:'+(i*.12)+'s" d="'+curve(a,b)+'" stroke="'+ROLECOL[role][1]+'" stroke-width="'+(i===0?5:role==='p'?3:2.2)+'"><title>'+esc(D.families[l.a].name+' + '+D.families[l.b].name+': '+l.why)+'</title></path>');
    });
    return '<svg viewBox="0 0 560 470" role="img" aria-label="Metric families used by this design; lines join families read together">'+out.join('')+nodes(r)+'</svg>';
  }
  function chartLoading(){
    var pairs=[['relevance','positive'],['ranking','depth'],['negative','commercial'],['breadth','retrieval'],['efficiency','refinement'],['positive','negative'],['relevance','ranking'],['commercial','breadth']];
    var paths=pairs.map(function(p,i){return '<path class="ch scan" pathLength="1" style="animation-delay:'+(i*.35)+'s" d="'+curve(POS[p[0]],POS[p[1]])+'" stroke="'+['#D85A30','#1D9E75','#BA7517'][i%3]+'" stroke-width="2.4"/>'}).join('');
    return '<svg class="loading" viewBox="0 0 560 470" role="img" aria-label="Designing: trying combinations of metric families">'+paths+nodes({}).replace(/class="nd"/g,'class="nd pulse"')+'<text x="'+CX+'" y="'+(CY+4)+'" text-anchor="middle" font-size="14" fill="#5f646c" font-style="italic">'+esc(st.loading||'')+'</text></svg>';
  }
  function legend(d){
    var h='<h4><i style="background:#FAECE7;border-color:#D85A30"></i>Primary: decides it</h4>', s='<h4><i style="background:#E1F5EE;border-color:#1D9E75"></i>Secondary: explains it</h4>', g='<h4><i style="background:#FAEEDA;border-color:#BA7517"></i>Guardrails: no harm</h4>';
    if(!d) return '<div class="lg">'+h+s+g+'<p class="note">Your design lights up the families it uses. Lines show which are read together.</p></div>';
    var m=d.measurements||{}; function li(a,role){return '<ul>'+(a||[]).map(function(x,i){var nm=String(x.name), sh=nm.replace(/\s*\(.*\)\s*$/,''); return '<li><button type="button" class="mlink" data-metric="'+role+':'+i+'" title="'+esc(nm)+'">'+esc(sh)+'</button>'+(x.custom?' <span class="new">new</span>':'')+'</li>'}).join('')+'</ul>'}
    return '<div class="lg">'+h+li(m.primary,'primary')+s+li(m.secondary,'secondary')+g+li(m.guardrails,'guardrails')+'<p class="note">Click a circle or a metric to go deeper. Lines: measured together in this design.</p></div>';
  }

  /* ---------- design sections ---------- */
  var ZA=1.959964, ZB=0.841621;
  function nPerArm(p,dd){var p2=Math.min(.999,p+dd),pb=(p+p2)/2;return Math.ceil(Math.pow(ZA*Math.sqrt(2*pb*(1-pb))+ZB*Math.sqrt(p*(1-p)+p2*(1-p2)),2)/(dd*dd))}
  function npdf(x,m,s){return Math.exp(-.5*Math.pow((x-m)/s,2))/(s*Math.sqrt(2*Math.PI))}
  function sec(t,html,id){return '<section class="sec"'+(id?' id="'+id+'"':'')+'><h3>'+t+'</h3><div>'+html+'</div></section>'}
  function wait(t){return '<p class="shimmer"><span></span><span></span><span></span></p><p class="cap">'+esc(t)+'</p>'}
  function mlist(a,role){return '<div class="mcards">'+(a||[]).map(function(x,i){var f=x.family&&D.families[x.family]; return '<div class="m mc-'+role+'"'+(f?' style="--fc:'+f.col+'"':'')+'>'+(f?'<span class="mfam">'+esc(f.short)+'</span>':'')+'<button type="button" class="mlink big-m" data-metric="'+role+':'+i+'">'+esc(x.name)+'</button>'+(x.custom?' <span class="badge">new metric</span>':'')+
    (x.definition?'<small>'+esc(x.definition)+'</small>':'')+(x.formula?'<code class="fx">'+esc(x.formula)+'</code>':'')+(x.analysis?'<small class="an"><b>Analysis</b> '+esc(x.analysis)+'</small>':'')+'</div>'}).join('')+'</div>'}
  function sections(d){
    if(!d) return ['Hypothesis','Experiment','Measurements','Plan','Iterations','Report'].map(function(t){return sec(t,'<p class="cap">Appears here once you describe your scenario.</p>')}).join('');
    var e=d.experiment||{}, m=d.measurements||{}, P=st.pending;
    var arms=(e.arms||[]), nA=arms.length||2, split=Math.round(100/nA);
    var experiment=sec('Experiment','<div class="abx">'+
      '<p class="abx-h"><b>'+esc(e.pattern||'A/B test')+'</b><span>randomised by '+esc(e.unit||'user')+'</span>'+(e.audience?'<span>'+esc(e.audience)+'</span>':'')+'</p>'+
      '<div class="abx-split" aria-hidden="true">'+arms.map(function(a,k){return '<i class="'+(k?'t':'c')+'" style="flex:1">'+String.fromCharCode(65+k)+' · '+split+'%</i>'}).join('')+'</div>'+
      '<div class="abx-arms" style="grid-template-columns:repeat('+nA+',minmax(0,1fr))">'+arms.map(function(a,k){return '<div class="abx-arm '+(k?'t':'c')+'">'+wire(k)+'<b>'+esc(a.name)+'</b><p>'+esc(a.description)+'</p></div>'}).join('')+'</div>'+
      (e.why?'<p class="cap">'+esc(e.why)+'</p>':'')+(e.quick?'<p class="abx-pilot"><b>Pilot</b> '+esc(e.quick)+'</p>':'')+'</div>');
    experiment=sec('Hypothesis','<p class="hyp">'+esc(d.hypothesis)+'</p>')+experiment;
    var rest=sec('Measurements','<div class="mrow"><span class="role r-p">Primary</span><div>'+mlist(m.primary,'primary')+'</div></div><div class="mrow"><span class="role r-s">Secondary</span><div>'+mlist(m.secondary,'secondary')+'</div></div><div class="mrow"><span class="role r-g">Guardrails</span><div>'+mlist(m.guardrails,'guardrails')+'</div></div>'+(P.metrics?wait('Adding formulas and analysis methods…'):''));
    if(P.details||!d.size) return { top:experiment+sec('Size',(!P.details&&st.detailsFailed)?'<p>The plan didn\'t come back this time.</p><div class="acts"><button type="button" class="ghost" data-act="retry-details">Try again</button></div>':wait('Working out the sample size and plan…')), rest: rest };
    if(!st.size) st.size={p:d.size.baseline,d:d.size.mde,daily:d.size.daily};
    var an=d.analysis||{};
    experiment+=sec('Size','<div class="sz sz2"><div class="kpi"><div><b id="k-n"></b><span>'+esc(String(e.unit||'people').replace(/\s*\(.*\)\s*$/,'').toLowerCase().replace(/([^s])$/,'$1s'))+' per arm</span></div><div><b id="k-days"></b><span>days to enrol them</span></div></div><p class="cap">Then wait for the outcome to be observed for the last person enrolled (for example a 28-day return window) before reading the result.</p><svg class="bell" id="bell" viewBox="0 0 560 170" role="img" aria-label="No-effect curve against the smallest detectable effect"></svg>'+
        '<details class="adj"><summary>Adjust the assumptions</summary><p class="cap">'+esc(d.size.note||'Baseline and effect are planning assumptions.')+'</p>'+
        '<label>Baseline for the primary metric: <output id="o-p"></output></label><input type="range" id="r-p" min="0.005" max="0.6" step="0.005" value="'+st.size.p+'">'+
        '<label>Smallest change worth detecting: <output id="o-d"></output></label><input type="range" id="r-d" min="0.002" max="0.1" step="0.001" value="'+st.size.d+'">'+
        '<label>Eligible per day: <output id="o-t"></output></label><input type="range" id="r-t" min="2" max="5.5" step="0.05" value="'+Math.log10(st.size.daily)+'"></details>'+
        '<p class="cap">Two-proportion test, 95% confidence, 80% power. Grey: the difference if the change does nothing. Coral: the effect you want to catch; shaded, the chance you detect it.</p></div>');
    rest+=(P.methods?sec('Methods &amp; tools',wait('Choosing statistical methods, iterations and the report…')):'')+
      ((an.checks||[]).length?sec('Methods &amp; tools','<div class="cgrid">'+an.checks.map(function(c){return '<div class="it"><b>'+esc(c.name)+'</b>'+esc(c.detail)+'</div>'}).join('')+(an.quick_test?'<div class="it"><b>Quick first test</b>'+esc(an.quick_test)+'</div>':'')+'</div>'+((an.tools||[]).length?'<p class="tl-h">Tools</p><ul class="tools">'+an.tools.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul>':'')):'')+
      sec('Plan','<ol class="tline">'+(d.plan||[]).map(function(p){return '<li><span class="dot"></span><b>'+esc(p.when)+'</b><p>'+esc(p.what)+'</p></li>'}).join('')+'</ol>')+
      sec('Decision','<p class="rule"><span aria-hidden="true">✓</span>'+esc(d.decision)+'</p>')+
      ((d.questions||[]).length&&!st.sample?sec('Sharpen it',questions(d)):'')+
      ((d.iterations||[]).length?sec('Iterations','<div class="cgrid">'+(d.iterations||[]).map(function(i,k){return '<div class="it"><small>Next '+(k+1)+'</small><b>'+esc(i.title)+'</b>'+esc(i.detail)+'</div>'}).join('')+'</div>'):'')+
      ((d.report||[]).length?sec('Report','<ol class="rep">'+(d.report||[]).map(function(r){return '<li>'+esc(r)+'</li>'}).join('')+'</ol>'+(st.md?'':'<div class="acts"><button type="button" class="ghost" data-act="writeup">Write the full report</button></div>')):'')+
      (st.md?sec('Write-up','<div class="wu">'+md(st.md)+'</div><div class="acts"><button type="button" class="ghost" data-act="copy">Copy as Markdown</button><button type="button" class="ghost" data-act="download">Download .md</button><button type="button" class="ghost" data-act="print">Print or save as PDF</button></div><p class="cap" id="copied" aria-live="polite"></p>'):'');
    return {top:experiment, rest:rest};
  }
  function wire(k){
    // A generic results page: grey rows; the treatment adds a highlighted band for the change being tested.
    var rows='', y=k?58:40; for(var i=0;i<4;i++){ rows+='<rect x="12" y="'+(y+i*22)+'" width="22" height="16" rx="3" fill="#ece8de"/><rect x="40" y="'+(y+i*22+2)+'" width="'+(110-i*12)+'" height="5" rx="2.5" fill="#d9d4c8"/><rect x="40" y="'+(y+i*22+10)+'" width="'+(70-i*6)+'" height="4" rx="2" fill="#ece8de"/>'; }
    var band=k?'<rect x="12" y="34" width="176" height="16" rx="8" fill="#FAECE7" stroke="#D85A30"/><rect x="18" y="39" width="30" height="6" rx="3" fill="#D85A30" opacity=".7"/><rect x="54" y="39" width="38" height="6" rx="3" fill="#D85A30" opacity=".7"/><rect x="98" y="39" width="26" height="6" rx="3" fill="#D85A30" opacity=".7"/>':'';
    return '<svg class="wire" viewBox="0 0 200 '+(k?150:132)+'" aria-hidden="true"><rect x="1" y="1" width="198" height="'+(k?148:130)+'" rx="10" fill="#fff" stroke="#e4e0d6"/><rect x="12" y="12" width="176" height="14" rx="7" fill="#f3f0e9"/>'+band+rows+'</svg>';
  }
  function drawSize(){
    var rp=$('#r-p'); if(!rp) return;
    var p=+rp.value, d=+$('#r-d').value, daily=Math.round(Math.pow(10,+$('#r-t').value)); st.size={p:p,d:d,daily:daily};
    var arms=((st.design.experiment||{}).arms||[]).length||2, n=nPerArm(p,d), days=Math.max(1,Math.ceil(n*arms/daily));
    $('#o-p').textContent=(p*100).toFixed(1)+'%'; $('#o-d').textContent=(d*100).toFixed(1)+' points'; $('#o-t').textContent=daily.toLocaleString();
    $('#k-n').textContent=n.toLocaleString(); $('#k-days').textContent=days<14?days+' (run 14+)':days;
    var se=Math.sqrt(2*p*(1-p)/n), lo=-4*se, hi=d+4*se, W=560,H=170,T=8,B=24,ph=H-T-B, X=function(x){return 8+(x-lo)/(hi-lo)*(W-16)}, ym=npdf(0,0,se)*1.1, Y=function(y){return T+ph-y/ym*ph};
    var path=function(m){var s='';for(var i=0;i<=140;i++){var x=lo+(hi-lo)*i/140;s+=(i?'L':'M')+X(x).toFixed(1)+','+Y(npdf(x,m,se)).toFixed(1)}return s};
    var c=ZA*se, sh='M'+X(c).toFixed(1)+','+Y(0); for(var i=0;i<=70;i++){var x=c+(hi-c)*i/70; sh+='L'+X(x).toFixed(1)+','+Y(npdf(x,d,se)).toFixed(1)} sh+='L'+X(hi).toFixed(1)+','+Y(0)+'Z';
    $('#bell').innerHTML='<line x1="8" x2="552" y1="'+(T+ph)+'" y2="'+(T+ph)+'" stroke="#e4e0d6"/><path d="'+sh+'" fill="#D85A30" opacity=".16"/><path d="'+path(0)+'" fill="none" stroke="#9aa0a8" stroke-width="2" stroke-dasharray="5 4"/><path d="'+path(d)+'" fill="none" stroke="#D85A30" stroke-width="2.4"/>'+
      '<text x="'+X(0)+'" y="'+(H-6)+'" font-size="12" fill="#5f646c" text-anchor="middle">no effect</text><text x="'+X(d)+'" y="'+(H-6)+'" font-size="12" fill="#D85A30" text-anchor="middle">+'+(d*100).toFixed(1)+' pts</text>';
  }
  function sizing(){var s=st.size||{p:.2,d:.02,daily:5000}, n=nPerArm(s.p,s.d); return 'Assumed baseline '+(s.p*100).toFixed(1)+'%, smallest change '+(s.d*100).toFixed(1)+' points, 95% confidence, 80% power: about '+n.toLocaleString()+' per arm, roughly '+Math.ceil(n*2/s.daily)+' days at '+s.daily.toLocaleString()+' per day.'}
  function md(t){var o=[],L=null;t.split('\n').forEach(function(line){var l=esc(line).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>'),m;
    if((m=l.match(/^(#{1,3})\s+(.*)/))){if(L){o.push('</ul>');L=null}o.push('<h'+m[1].length+'>'+m[2]+'</h'+m[1].length+'>')}
    else if((m=l.match(/^\s*[-*]\s+(.*)/))){if(!L){o.push('<ul>');L=1}o.push('<li>'+m[1]+'</li>')}
    else if(!l.trim()){if(L){o.push('</ul>');L=null}} else {if(L){o.push('</ul>');L=null}o.push('<p>'+l+'</p>')}});if(L)o.push('</ul>');return o.join('')}

  /* ---------- render ---------- */
  function render(animate){
    var d=st.design, s=sections(d), badge=st.sample?' <span class="badge">Worked example · a plan with assumptions</span>':(d&&MODE==='build'?' <span class="badge">Generated plan · not run</span>':'');
    stage.className='stage'+(d||st.loading?'':' empty');
    if(st.loading && !d){
      stage.innerHTML='<header class="hero"><h1>Designing…</h1><p>'+esc(st.scenario)+'</p></header><div class="chart">'+chartLoading()+legend(null)+'</div>'+s;
      return;
    }
    var head='<p class="kicker">'+esc(d?d.title:'Search experiment')+badge+'</p><h1>'+esc(d?(d.question||d.title):'Design a search experiment')+'</h1>';
    var body=(typeof s==='string'?'':s.top)+'<section class="sec map-sec" data-toc="Measurement map"><p class="fam-tip" id="tip" aria-live="polite"></p><div class="chart'+(st.loading?' busy':'')+'">'+(st.loading?chartLoading():chart(d,animate))+legend(d)+'</div></section>'+(typeof s==='string'?s:s.rest);
    if(MODE==='build' && d){
      stage.className='stage rep1';
      stage.innerHTML='<header class="hero rep-hero">'+head+'</header>'+body;
    } else stage.innerHTML='<header class="hero">'+head+'</header>'+body;
    if(d && !st.pending.details) drawSize();
  }
  var tocObs=null;
  function slug(s){return 'r-'+String(s).toLowerCase().replace(/&amp;/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
  function buildToc(){
    var nav=$('#toc-nav'); if(!nav) return; var secs=$$('.rep-main .sec'), seen={};
    nav.innerHTML=secs.map(function(s){ var h=s.querySelector('h3'), label=s.getAttribute('data-toc')||(h?h.textContent:''); if(!label) return '';
      var id=slug(label); if(seen[id]) id+='-'+(seen[id]++); else seen[id]=1; s.id=id; return '<a href="#'+id+'" data-id="'+id+'">'+esc(label)+'</a>'; }).join('');
    if(tocObs) tocObs.disconnect();
    if(!('IntersectionObserver' in window)) return;
    tocObs=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ $$('#toc-nav a').forEach(function(a){ var on=a.getAttribute('data-id')===e.target.id; a.classList.toggle('on',on); if(on) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current'); if(on&&a.scrollIntoView&&window.innerWidth<980) a.parentNode.scrollLeft=a.offsetLeft-20; }); } }); },{rootMargin:'-20% 0px -70% 0px'});
    secs.forEach(function(s){ tocObs.observe(s); });
  }
  function hl(k){
    var c=$('.chart'); if(!c) return;
    if(!k){ c.classList.remove('focus'); $$('.ch').forEach(function(x){x.classList.remove('hl')}); $$('.nd').forEach(function(x){x.classList.remove('dim')}); var t=$('#tip'); if(t) t.textContent=''; return; }
    var linked={}; linked[k]=1;
    c.classList.add('focus'); $$('.ch').forEach(function(x){var on=x.getAttribute('data-a')===k||x.getAttribute('data-b')===k; x.classList.toggle('hl',on); if(on){linked[x.getAttribute('data-a')]=1; linked[x.getAttribute('data-b')]=1}});
    $$('.nd').forEach(function(x){x.classList.toggle('dim',!linked[x.getAttribute('data-k')])});
    var t=$('#tip'); if(t){var u=usedIn(k); t.textContent=D.families[k].name+': '+(u.length?'this design measures '+u.map(function(x){return x.m.name}).join(', ')+'. Click for the cascade.':D.families[k].q)}
  }
  function usedIn(k){var d=st.design,out=[]; if(!d) return out; var m=d.measurements||{}; ['primary','secondary','guardrails'].forEach(function(r){(m[r]||[]).forEach(function(x,i){if(x.family===k) out.push({m:x,role:r,i:i})})}); return out;}

  /* ---------- deep-dive panel ---------- */
  function openDrawer(html){ drawer.innerHTML='<button type="button" class="x" data-act="close" aria-label="Close">×</button>'+html; drawer.hidden=false; document.body.classList.add('dive-open'); drawer.scrollTop=0; drawer.focus(); }
  function closeDrawer(){ drawer.hidden=true; document.body.classList.remove('dive-open'); hl(null); }
  function family(k){
    var f=D.families[k], u=usedIn(k), d=st.design, links=((d&&d.links)||[]).filter(function(l){return l.a===k||l.b===k});
    var studyLinks=D.edges.filter(function(e){return e[0]===k||e[1]===k}).sort(function(a,b){return b[2]-a[2]});
    var gloss=Object.keys(D.gloss).filter(function(n){return D.gloss[n].family===k}).map(function(n){return D.gloss[n]});
    hl(k);
    openDrawer('<p class="kick" style="color:'+f.col+'">Metric family</p><h2>'+esc(f.name)+'</h2><p class="lede">'+esc(f.q)+'</p>'+
      (u.length?'<h3>In this design</h3>'+u.map(function(x){return '<button type="button" class="dchip r-'+x.role[0]+'" data-metric="'+x.role+':'+x.i+'">'+esc(x.m.name)+' <small>'+x.role+'</small></button>'}).join(''):(d?'<p class="cap">This design doesn\'t measure this family.</p>':''))+
      (links.length?'<h3>Cascade: read together with</h3><ul class="casc">'+links.map(function(l){var o=l.a===k?l.b:l.a; return '<li><button type="button" class="flink" data-fam="'+o+'">'+esc(D.families[o].name)+'</button> '+esc(l.why)+'</li>'}).join('')+'</ul>':'')+
      (studyLinks.length?'<h3>Measured together in the Search Games studies</h3><p>'+studyLinks.map(function(e){var o=e[0]===k?e[1]:e[0]; return '<button type="button" class="flink" data-fam="'+o+'">'+esc(D.families[o].name)+' <small>'+e[2]+'</small></button>'}).join(' ')+'</p>':'')+
      '<h3>All metrics in this family</h3><p>'+gloss.map(function(g){return '<button type="button" class="dchip" data-gloss="'+esc(g.name.toLowerCase())+'">'+esc(g.name)+'</button>'}).join(' ')+'</p>');
    E('SearchGames dive',{kind:'family',name:f.name});
  }
  function findMetric(ref){var p=ref.split(':'), m=st.design&&st.design.measurements&&st.design.measurements[p[0]]; return m?m[+p[1]]:null}
  function metricPanel(m, role){
    var g=D.gloss[String(m.name).toLowerCase()], key=String(m.name).toLowerCase();
    if(m.family) hl(m.family);
    var base='<p class="kick">'+(role?esc(role)+' metric':'Glossary metric')+(m.family&&D.families[m.family]?' · '+esc(D.families[m.family].name):'')+'</p><h2>'+esc(m.name)+(m.custom?' <span class="badge">new metric</span>':'')+'</h2>'+(m.definition?'<p class="lede">'+esc(m.definition)+'</p>':'');
    var dv=st.dives[key] || (st.sample && S.dives && S.dives[m.name]);
    if(dv) return openDrawer(base+diveHtml(dv,m,g));
    openDrawer(base+localHtml(m,g)+(st.sample?'':'<div id="dv-live">'+wait('Working out the maths and a worked example…')+'</div>'));
    if(st.sample) return;
    st.diveCount=(st.diveCount||0)+1;
    api('dive',{metric:{name:m.name,definition:m.definition,formula:m.formula,analysis:m.analysis}}).then(function(j){ st.dives[key]=j.dive; if(!drawer.hidden && drawer.querySelector('h2') && drawer.querySelector('h2').textContent.indexOf(m.name)===0) openDrawer(base+diveHtml(j.dive,m,g)); })
      .catch(function(){ var x=$('#dv-live'); if(x) x.innerHTML='<p class="cap">The deeper explanation isn\'t reachable here; the summary above comes from the design and the glossary.</p>'; });
    E('SearchGames dive',{kind:'metric',name:m.name});
  }
  function localHtml(m,g){
    return (m.formula?'<h3>Formula</h3><code class="fx big-fx">'+esc(m.formula)+'</code>':'')+(m.analysis?'<h3>How to analyse it</h3><p>'+esc(m.analysis)+'</p>':'')+
      (g?'<h3>From the glossary</h3><dl class="gl"><dt>Unit</dt><dd>'+esc(g.unit)+'</dd><dt>Denominator</dt><dd>'+esc(g.denominator)+'</dd><dt>Window</dt><dd>'+esc(g.window)+'</dd><dt>Leaves out</dt><dd>'+esc(g.exclusions)+'</dd><dt>Worked example</dt><dd>'+esc(g.example)+'</dd><dt>Watch out</dt><dd>'+esc(g.misreading)+'</dd></dl>':'')+
      visual(guessVisual(m),m);
  }
  function glossVisual(g){var u=(g.unit+' '+g.name).toLowerCase();
    if(/second|minute|millisecond|latency|time to/.test(u)) return 'survival'; if(/rank|reciprocal|discounted|dcg|position|ap\b|map/.test(u)) return 'rank';
    if(/count|rewrites|pages viewed/.test(u)) return 'count'; if(/mean|currency|score|grade|distance/.test(u)) return 'mean'; if(/÷|ratio/.test(u)) return 'ratio'; return 'proportion'}
  function guessVisual(m){var t=((m.analysis||'')+' '+(m.formula||'')+' '+m.name).toLowerCase();
    if(/survival|kaplan|time to|watch time|dwell/.test(t)) return 'survival'; if(/rank|mrr|position|ndcg|slot/.test(t)) return 'rank';
    if(/count|poisson|binomial reg|sessions with/.test(t)) return 'count'; if(/mean|t-test|days|revenue/.test(t)) return 'mean'; if(/÷.*impression|ratio|delta/.test(t)) return 'ratio'; return 'proportion'}
  function diveHtml(v,m,g){
    return '<p class="plain">'+esc(v.plain||'')+'</p><h3>Formula</h3><code class="fx big-fx">'+esc(v.formula||m.formula||'')+'</code>'+
      ((v.variables||[]).length?'<dl class="vars">'+v.variables.map(function(x){return '<dt>'+esc(x.sym)+'</dt><dd>'+esc(x.meaning)+'</dd>'}).join('')+'</dl>':'')+
      visual(v.visual||guessVisual(m),m)+
      (v.example?'<h3>Worked example</h3><p>'+esc(v.example.setup)+'</p><ol class="steps">'+(v.example.steps||[]).map(function(s){return '<li><code>'+esc(s)+'</code></li>'}).join('')+'</ol><p class="res">'+esc(v.example.result||'')+'</p>':'')+
      (v.uncertainty?'<h3>Uncertainty</h3><p>'+esc(v.uncertainty)+'</p>':'')+(v.test?'<h3>Test</h3><p>'+esc(v.test)+'</p>':'')+
      ((v.assumptions||[]).length?'<h3>Assumptions</h3><ul>'+v.assumptions.map(function(a){return '<li>'+esc(a)+'</li>'}).join('')+'</ul>':'')+
      ((v.pitfalls||[]).length?'<h3>Pitfalls</h3><ul class="pit">'+v.pitfalls.map(function(a){return '<li>'+esc(a)+'</li>'}).join('')+'</ul>':'')+
      ((v.related||[]).length?'<h3>Related</h3><p>'+v.related.map(function(r){return D.gloss[String(r).toLowerCase()]?'<button type="button" class="dchip" data-gloss="'+esc(String(r).toLowerCase())+'">'+esc(r)+'</button>':'<span class="dchip off">'+esc(r)+'</span>'}).join(' ')+'</p>':'')+
      (g?'<h3>Glossary</h3><dl class="gl"><dt>Unit</dt><dd>'+esc(g.unit)+'</dd><dt>Watch out</dt><dd>'+esc(g.misreading)+'</dd></dl>':'');
  }
  // Illustrative visuals per metric type (shapes only; the numbers are an illustration, not data).
  function visual(type){
    var A='#9aa0a8', B='#D85A30', body='', W=340, H=170;
    if(type==='survival'){
      var sa='M20 20', sb='M20 20', ya=20, yb=20; for(var i=1;i<=12;i++){var x=20+i*25; var na=20+130*(1-Math.exp(-i/4.2)), nb=20+130*(1-Math.exp(-i/5.4)); sa+=' H'+x+' V'+na.toFixed(0); sb+=' H'+x+' V'+nb.toFixed(0)}
      body='<path d="'+sa+'" fill="none" stroke="'+A+'" stroke-width="2"/><path d="'+sb+'" fill="none" stroke="'+B+'" stroke-width="2.4"/><line x1="95" x2="95" y1="14" y2="152" stroke="#15171b" stroke-dasharray="3 3"/><text x="99" y="24" font-size="11" fill="#15171b">n minutes</text><text x="20" y="166" font-size="11" fill="#5f646c">watch time →</text><text x="250" y="70" font-size="11" fill="'+A+'">A</text><text x="250" y="52" font-size="11" fill="'+B+'">B</text>';
      return fig(body,'Share of starts still watching over time (Kaplan–Meier). Quick stops are the drop before the dashed line.');
    }
    if(type==='rank'){
      body=[1,2,3,4,5].map(function(k,i){var w=180/k; return '<text x="10" y="'+(30+i*26)+'" font-size="12" fill="#5f646c">slot '+k+'</text><rect x="60" y="'+(18+i*26)+'" width="'+w.toFixed(0)+'" height="16" rx="3" fill="'+B+'" opacity="'+(1-i*.15)+'"/><text x="'+(66+w)+'" y="'+(30+i*26)+'" font-size="12" fill="#15171b">1/'+k+' = '+(1/k).toFixed(2)+'</text>'}).join('');
      return fig(body,'Reciprocal rank: a start in slot k scores 1/k. MRR averages it over impressions.');
    }
    if(type==='count'){
      var rows=[[0,1,0,2,1,0,3,1],[0,0,1,0,1,0,1,0]];
      body=rows.map(function(r,j){return r.map(function(c,i){var s='';for(var q=0;q<c;q++) s+='<circle cx="'+(70+i*30)+'" cy="'+(40+j*70-q*12)+'" r="5" fill="'+(j?B:A)+'"/>'; return s+'<line x1="'+(60+i*30)+'" x2="'+(80+i*30)+'" y1="'+(48+j*70)+'" y2="'+(48+j*70)+'" stroke="#e4e0d6"/>'}).join('')+'<text x="10" y="'+(44+j*70)+'" font-size="12" fill="#5f646c">'+(j?'B':'A')+'</text>'}).join('');
      return fig(body,'Events per session (dots), compared between arms. Counts are skewed, so use Poisson or negative binomial models.');
    }
    if(type==='mean'){
      body='<line x1="30" x2="310" y1="140" y2="140" stroke="#e4e0d6"/><rect x="80" y="60" width="60" height="80" fill="'+A+'" opacity=".5"/><rect x="200" y="48" width="60" height="92" fill="'+B+'" opacity=".6"/><line x1="110" x2="110" y1="50" y2="70" stroke="#15171b"/><line x1="230" x2="230" y1="36" y2="60" stroke="#15171b"/><text x="102" y="158" font-size="12" fill="#5f646c">A</text><text x="222" y="158" font-size="12" fill="#5f646c">B</text>';
      return fig(body,'Means per arm with 95% intervals (whiskers). A Welch t-test asks whether the gap is bigger than the noise.');
    }
    if(type==='ratio'){
      body='<text x="10" y="44" font-size="12" fill="#5f646c">A</text><rect x="40" y="30" width="260" height="20" rx="3" fill="#efefef"/><rect x="40" y="30" width="62" height="20" rx="3" fill="'+A+'"/><text x="10" y="94" font-size="12" fill="#5f646c">B</text><rect x="40" y="80" width="260" height="20" rx="3" fill="#efefef"/><rect x="40" y="80" width="81" height="20" rx="3" fill="'+B+'"/><text x="40" y="130" font-size="11" fill="#5f646c">numerator (filled) ÷ denominator (whole bar)</text>';
      return fig(body,'A ratio of two sums. Both parts vary per user, so its variance needs the delta method or a bootstrap by user.');
    }
    var dots=''; for(var i=0;i<50;i++){var x=20+(i%10)*14, y=26+Math.floor(i/10)*14; dots+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+(i<9?A:'#e4e0d6')+'"/><circle cx="'+(x+170)+'" cy="'+y+'" r="5" fill="'+(i<11?B:'#e4e0d6')+'"/>'}
    body=dots+'<text x="20" y="112" font-size="12" fill="#5f646c">A: 9 of 50</text><text x="190" y="112" font-size="12" fill="#5f646c">B: 11 of 50</text>';
    return fig(body,'Each dot is one unit (a member). The metric is the filled share; the test asks whether B\'s share differs from A\'s by more than chance.');
    function fig(b,cap){return '<h3>Picture it</h3><svg class="dvis" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(cap)+'">'+b+'</svg><p class="cap">'+esc(cap)+' Illustration, not data.</p>'}
  }

  /* ---------- events ---------- */
  document.addEventListener('click',function(e){
    if(!drawer.hidden && !e.target.closest('#dive') && !e.target.closest('[data-gloss],[data-metric],[data-fam],.nd')) closeDrawer();
    var n=e.target.closest('.nd'); if(n && !n.closest('.loading')){ family(n.getAttribute('data-k')); return; }
    var b=e.target.closest('button, .sm-mc[data-gloss], .mx[data-gloss]'); if(!b) return;
    if(b.hasAttribute('data-start')) return;
    if(b.hasAttribute('data-ans')){ b.classList.add('on'); submit(b.getAttribute('data-ans')); return; }
    if(b.hasAttribute('data-metric')){ var r=b.getAttribute('data-metric'), m=findMetric(r); if(m) metricPanel(m, r.split(':')[0]); return; }
    if(b.hasAttribute('data-gloss')){ var g=D.gloss[b.getAttribute('data-gloss')]; if(g) metricPanel({name:g.name, family:g.family, definition:g.unit+' · ÷ '+g.denominator}, null); return; }
    if(b.hasAttribute('data-fam')){ family(b.getAttribute('data-fam')); return; }
    var a=b.getAttribute('data-act'); if(!a) return;
    if(a==='close'){ closeDrawer(); return; }
    if(a==='sample'){ st=fresh(); st.scenario=S.scenario; st.design=JSON.parse(JSON.stringify(S.design)); st.sample=true; say('me','<p>'+esc(S.scenario)+'</p>'); render(true);
      say('ai','<p>This is the finished example, written for the page. Click any circle or metric to go deeper (Rapid returns and Completed plays have full deep dives), ask for the report, or start your own design.</p><div class="chips"><button type="button" class="chip" data-act="writeup">Write the report</button><button type="button" class="chip" data-act="new">Start a new design</button></div>'); E('SearchGames step',{step:'example',mode:'sample'}); return; }
    if(a==='new'){ location.href='/play/'; return; }
    if(a==='open-modal'){ openModal(); return; }
    if(a==='close-modal'){ $('#modal').close(); return; }
    if(a==='retry-details'){ st.detailsFailed=0; loadDetails(); render(); return; }
    if(a==='writeup'){ var box=b.closest('.acts')||b.parentNode;
      function inl(h){ if(box){ box.innerHTML='<p class="cap wu-wait">'+h+'</p>'; } }
      if(!st.design) return;
      if(st.pending.details||st.pending.methods){ inl('The plan is still being filled in. The report button will work as soon as it finishes.'); setTimeout(function(){ render(); }, 4000); return; }
      if(st.sample){ st.md=S.writeup; render(); $('.wu').scrollIntoView({behavior:'smooth'}); return; }
      if(st.busy) return; setBusy(true); inl('<span class="dots"><span></span><span></span><span></span></span> Writing the full report. This takes about a minute.');
      api('writeup',{design:st.design, sizing:sizing()}).then(function(j){ st.md=j.markdown; render(); saveBuild(); var x=$('.wu'); if(x) x.scrollIntoView({behavior:'smooth'}); })
        .catch(function(e){ inl('The report couldn\'t be written just now. <button type="button" class="ghost" data-act="writeup">Try again</button>'); }).then(function(){ setBusy(false); }); return; }
    if(a==='copy'){ (navigator.clipboard?navigator.clipboard.writeText(st.md):Promise.reject()).then(function(){$('#copied').textContent='Copied.'}).catch(function(){$('#copied').textContent='Copy blocked here: select the text instead.'}); E('SearchGames action',{action:'copy'}); return; }
    if(a==='download'){ try{var l=document.createElement('a');l.href=URL.createObjectURL(new Blob([st.md],{type:'text/markdown'}));l.download=(st.design.title||'search-experiment').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()+'.md';document.body.appendChild(l);l.click();l.remove()}catch(x){$('#copied').textContent='Download blocked here: use Copy instead.'} E('SearchGames action',{action:'download'}); return; }
    if(a==='print'){ window.print(); return; }
  });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape' && !drawer.hidden) closeDrawer(); var n=e.target.closest&&e.target.closest('.nd'); if(n&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); family(n.getAttribute('data-k')); } });
  stage.addEventListener('mouseover',function(e){var n=e.target.closest('.nd'); if(n && drawer.hidden && !n.closest('.loading')) hl(n.getAttribute('data-k'))});
  stage.addEventListener('mouseout',function(e){var n=e.target.closest('.nd'); if(n && drawer.hidden) hl(null)});
  stage.addEventListener('input',function(e){ if(/^r-/.test(e.target.id)) drawSize(); });
  if(send){ send.addEventListener('click',function(){ submit(ta.value) });
    ta.addEventListener('keydown',function(e){ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); submit(ta.value) } }); }

  /* ---------- home: the families map (glossary style) ---------- */
  function cta(){ return ''; }
  function renderHome(){
    stage.className='stage home';
    stage.innerHTML=

      '<div class="gm-wrap">'+D.mapSvg+'<aside class="gm-panel" id="gm-panel" aria-live="polite"><p class="gm-hint">Pick a family on the map to see its metrics, what it\'s measured with, and the studies that use it.</p>'+cta()+'</aside></div>';
    if(!INLINE && !$('.foot-cta')){ var fb=document.createElement('footer'); fb.className='foot-cta'; fb.innerHTML='<div><button type="button" class="send big" data-act="open-modal">Design your own search game</button><p class="cap"><a href="/g/example/">See a finished example</a> · <a href="'+D.glossary+'">Full glossary</a></p></div>'; document.body.appendChild(fb); }
    $$('.mx-p[data-pic]').forEach(function(el){ var g=D.gloss[el.getAttribute('data-pic')]; if(g) el.innerHTML=visual(glossVisual(g)); });
    var svg=$('.gm-svg'), C=function(k){return D.families[k].col};
    // Pastel wheel styling: tinted circles with a coloured ring, coloured dots and chords.
    $$('.gm-n',svg).forEach(function(n){ var k=n.getAttribute('data-k'), c=n.querySelector('.gm-c'); c.setAttribute('fill',C(k)); c.style.setProperty('--c',C(k));
      n.querySelector('.gm-num').style.fill='#2a2d33'; $$('.gm-m',n).forEach(function(m){m.setAttribute('fill',C(k))}); });
    $$('.gm-e',svg).forEach(function(e){ e.style.setProperty('--c',C(e.getAttribute('data-a'))); });
    requestAnimationFrame(function(){ svg.classList.add('gm-in'); });
    pick('relevance',1);
  }
  function pick(k,auto){
    var M=D.map, f=M[k], svg=$('.gm-svg'), panel=$('#gm-panel'); if(!f) return;
    svg.classList.add('gm-focus');
    $$('.gm-n',svg).forEach(function(n){var kk=n.getAttribute('data-k'); n.classList.toggle('on',kk===k); n.classList.toggle('near',f.links.some(function(l){return l[0]===kk}))});
    $$('.gm-e',svg).forEach(function(e){var on=e.getAttribute('data-a')===k||e.getAttribute('data-b')===k; e.classList.toggle('on',on); e.style.setProperty('--c',D.families[on?k:e.getAttribute('data-a')].col)});
    var links=f.links.length?f.links.map(function(l){return '<button type="button" class="gm-chip" data-pick="'+l[0]+'" style="--c:'+D.families[l[0]].col+'">'+esc(M[l[0]].name)+' <small>'+l[1]+'</small></button>'}).join(' '):'<span class="cap">Not yet paired with another family in these studies.</span>';
    var fc=D.families[k].col;
    panel.innerHTML='<p class="gm-pk" style="--c:'+fc+'">'+esc(f.name)+'</p><p class="gm-pq">'+esc(f.q)+'</p>'+
      '<p class="gm-ph">Metrics · click one for its deep dive</p><p>'+f.metrics.map(function(m){return '<button type="button" class="gm-met" data-gloss="'+esc(m.toLowerCase())+'" style="--c:'+fc+'">'+esc(m)+'</button>'}).join(' ')+'</p>'+
      '<p class="gm-ph">Measured together with</p><p>'+links+'</p>'+
      '<p class="gm-ph">Studies</p><p class="cap studies">'+(f.studies.length?f.studies.map(function(s){return '<a href="/search-measurement/'+s[2]+'/">'+s[0]+' '+esc(s[1])+'</a>'}).join(' · '):'None yet.')+'</p>'+cta();
    if(!auto) E('SearchGames family',{family:f.name});
  }
  var INLINE=!!$('#design');
  var PRESETS={'new-interest':'We reserved one recommendation slot for an unfamiliar artist who shares something with artists a shopper already likes. Does it help shoppers discover someone new without reducing return visits?'};
  function openModal(){
    if(INLINE){ var d=$('#design'); d.scrollIntoView({behavior:'smooth',block:'start'}); setTimeout(function(){ $('#m-text').focus(); },250); return; }
    var m=$('#modal'); $('#m-text').value=$('#m-text').value||''; if(consented()) $('#m-consent').hidden=true;
    m.showModal(); $('#m-text').focus(); E('SearchGames step',{step:'modal'});
  }
  function startFromModal(){
    var txt=$('#m-text').value.trim(), cb=$('#m-consent-box');
    if(txt.length<12){ $('#m-err').textContent='Tell it a little more: what product, and what do you want to find out?'; return; }
    var norm=function(x){return String(x||'').replace(/\s+/g,' ').replace(/[’']/g,"'").trim().toLowerCase()};
    if(norm(txt)===norm($('#m-text').defaultValue)){ location.href='/g/preset/'; return; }  // the starter question has a saved design: no credits spent
    if(cb && !consented()){ if(!cb.checked){ $('#m-consent').classList.add('need'); cb.focus(); return; } try{localStorage.setItem('sg-consent','1')}catch(e){} }
    if(used()>=LIMIT){ $('#m-err').textContent='You\'ve reached this visit\'s limit for live designs.'; return; }
    if(startFromModal.busy) return; startFromModal.busy=1; var go=$('#m-go'); if(go){ go.disabled=true; go.classList.add('busy'); }
    var id=newId(); try{ sessionStorage.setItem('sg-pending-'+id, txt) }catch(e){}
    location.href='/g/'+id+'/';
  }

  /* ---------- build page: one design per permalink ---------- */
  function bootBuild(){
    var m=location.pathname.match(/\/g\/([a-z0-9]+)\/?$/), id=m&&m[1];
    if(!id){ location.replace('/play/'); return; }
    if(id==='preset'){ stage.innerHTML='<header class="hero"><h1>Opening this design…</h1></header>';
      fetch('/play/preset.json').then(function(r){ if(!r.ok) throw 0; return r.json() }).then(function(b){ show(b); st.buildId=null; })
        .catch(function(){ location.replace('/play/#design'); }); return; }
    if(id==='example'){ st=fresh(); st.scenario=S.scenario; st.design=JSON.parse(JSON.stringify(S.design)); st.sample=true; render(true);
      say('ai','<p>A finished example. Click any circle or metric to go deeper (Rapid returns and Completed plays have full deep dives).</p><div class="chips"><button type="button" class="chip" data-act="writeup">Write the report</button><a class="chip" href="/play/">Design your own search game</a></div>'); E('SearchGames step',{step:'example',mode:'sample'}); return; }
    st.buildId=id; st.changes=[]; st.diveCount=0;
    var pending=null; try{ pending=sessionStorage.getItem('sg-pending-'+id) }catch(e){}
    if(pending){ try{ sessionStorage.removeItem('sg-pending-'+id) }catch(e){} st.scenario=pending; build(); return; }
    var cached=null; try{ cached=JSON.parse(localStorage.getItem('sgb:'+id)||'null') }catch(e){}
    if(cached&&cached.design){ show(cached); return; }
    stage.innerHTML='<header class="hero"><h1>Opening this design…</h1></header>';
    fetch('/api/builds/?id='+id).then(function(r){ if(!r.ok) throw 0; return r.json() }).then(function(j){ if(!j.build) throw 0; show(j.build); })
      .catch(function(){ stage.innerHTML='<header class="hero"><h1>This design isn\'t here</h1><p>It may have been made in another browser before designs were saved online.</p></header><p><a class="send big" href="/play/">Design your own search game</a></p>'; });
  }
  function show(b){ st.scenario=b.scenario; st.design=b.design; st.changes=b.changes||[]; st.md=b.md||''; render(true);
    say('ai','<p>Click any circle or metric to go deeper, or change something here.</p>'); }

  if(MODE==='home'){ renderHome();
    stage.addEventListener('click',function(e){
      var c=e.target.closest('[data-pick]'); if(c){ pick(c.getAttribute('data-pick')); return; }
      var m=e.target.closest('.gm-m'); if(m){ var g=D.gloss[m.getAttribute('data-m')]; pick(m.closest('.gm-n').getAttribute('data-k')); if(g) metricPanel({name:g.name, family:g.family, definition:g.unit+' · ÷ '+g.denominator}, null); return; }
      var n=e.target.closest('.gm-n'); if(n) pick(n.getAttribute('data-k'));
    });
    stage.addEventListener('keydown',function(e){ var n=e.target.closest('.gm-n'); if(n&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); pick(n.getAttribute('data-k')); } });
    document.addEventListener('keydown',function(e){ var c=e.target.closest&&e.target.closest('.sm-mc[data-gloss], .mx[data-gloss]'); if(c&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); c.click(); } });
    $('#m-go').addEventListener('click',startFromModal); var go2=$('#m-go2'); if(go2) go2.addEventListener('click',startFromModal);
    $('#m-text').addEventListener('keydown',function(e){ if(e.key==='Enter'&&(INLINE?!e.shiftKey:(e.metaKey||e.ctrlKey))){ e.preventDefault(); startFromModal(); } });
    var box=$('#modal')||$('#design');
    box.addEventListener('click',function(e){ var s=e.target.closest('[data-start]'); if(s){ $('#m-text').value=s.getAttribute('data-start'); $('#m-text').focus(); E('SearchGames step',{step:'starter'}); } if($('#modal')&&e.target===$('#modal')) $('#modal').close(); });
    if(INLINE){ if(consented()&&$('#m-consent')) $('#m-consent').hidden=true;
      var pr=null; try{ pr=new URLSearchParams(location.search).get('preset') }catch(e){}
      if(pr&&PRESETS[pr]){ $('#m-text').value=PRESETS[pr]; setTimeout(function(){ $('#m-text').focus(); $('#design').scrollIntoView({block:'start'}); },50); }
      window.addEventListener('pageshow',function(){ startFromModal.busy=0; var go=$('#m-go'); if(go){ go.disabled=false; go.classList.remove('busy'); } }); }
  } else { bootBuild(); refineUI(); }

  /* ---------- refine sheet (results pages) ---------- */
  function refineUI(){
    var btn=document.createElement('button'); btn.type='button'; btn.className='rf-btn'; btn.textContent='Refine this experiment';
    var sh=document.createElement('div'); sh.className='rf-sheet'; sh.setAttribute('role','dialog'); sh.setAttribute('aria-modal','false'); sh.setAttribute('aria-labelledby','rf-h');
    sh.innerHTML='<div class="rf-in"><button type="button" class="rf-x" aria-label="Close">×</button><h2 id="rf-h" class="rf-h">Refine this experiment</h2>'+
      '<p class="rf-k">Original prompt</p><p class="rf-orig"></p><div class="rf-prev"></div>'+
      '<label class="rf-k" for="rf-t">What should change?</label><textarea id="rf-t" rows="3" maxlength="400" placeholder="e.g. Measure satisfaction with a survey instead of retention, and keep the test to two weeks."></textarea>'+
      '<p class="rf-msg cap" aria-live="polite"></p><div class="rf-row"><button type="button" class="send big rf-go">Refine</button></div></div>';
    document.body.appendChild(btn); document.body.appendChild(sh);
    var t=sh.querySelector('#rf-t'), msg=sh.querySelector('.rf-msg');
    function open(){ sh.querySelector('.rf-orig').textContent=st.scenario||'';
      var ch=st.changes||[]; sh.querySelector('.rf-prev').innerHTML=ch.length?'<p class="rf-k">Refinements so far</p><ol>'+ch.map(function(c){return '<li>'+esc(c)+'</li>'}).join('')+'</ol>':'';
      msg.textContent=''; sh.classList.add('open'); btn.setAttribute('aria-expanded','true'); setTimeout(function(){ t.focus() },250); E('SearchGames step',{step:'refine-open'}); }
    function close(){ sh.classList.remove('open'); btn.setAttribute('aria-expanded','false'); btn.focus(); }
    btn.addEventListener('click',function(){ sh.classList.contains('open')?close():open() });
    sh.querySelector('.rf-x').addEventListener('click',close);
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&sh.classList.contains('open')) close(); });
    t.addEventListener('keydown',function(e){ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); go(); } });
    sh.querySelector('.rf-go').addEventListener('click',go);
    function go(){ var v=t.value.trim();
      if(v.length<3){ msg.textContent='Say what should change.'; return; }
      if(!st.design||st.busy){ msg.textContent='The design is still loading. Try again in a moment.'; return; }
      if(st.sample){ msg.innerHTML='This is the written example, so it can\'t be changed. <a href="/play/#design">Design your own</a>.'; return; }
      if(!st.buildId){ st.buildId=newId(); try{ history.replaceState(null,'','/g/'+st.buildId+'/') }catch(e){} }
      t.value=''; close(); window.scrollTo({top:0,behavior:'smooth'}); submit(v); }
  }
})();
