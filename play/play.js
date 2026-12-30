// SearchGames experiment builder. Your text goes only to this site's /api/search-game, which sends it to
// Anthropic to design the experiment. Nothing is stored; the design lives in this tab.
(function(){
  'use strict';
  var D = JSON.parse(document.getElementById('sg-data').textContent), S = D.sample;
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function E(n,d){try{window.sgEv&&window.sgEv(n,d)}catch(e){}}
  var st = {scenario:'', design:null, md:'', sample:false, size:null, busy:false};
  var LIMIT = 6, KEY = 'sg-calls';
  function used(){try{return +sessionStorage.getItem(KEY)||0}catch(e){return window.__sgN||0}}
  function bump(){var n=used()+1;try{sessionStorage.setItem(KEY,n)}catch(e){window.__sgN=n}}
  var log = $('#log'), stage = $('#stage'), ta = $('#say'), send = $('#send');

  /* ---------- chat ---------- */
  function say(who, html){ var d=document.createElement('div'); d.className='msg '+who; d.innerHTML=(who==='ai'?'<p class="who">SearchGames</p>':'')+html; log.appendChild(d); log.scrollTop=log.scrollHeight; return d; }
  function thinking(t){ return say('ai','<p><span class="dots"><span></span><span></span><span></span></span> '+esc(t)+'</p>'); }
  function questions(d){
    if(!d.questions||!d.questions.length) return '';
    return '<p>Answers to these would sharpen it:</p>'+d.questions.map(function(q){
      return '<p class="qq">'+esc(q.q)+'</p><div class="chips">'+(q.options||[]).map(function(o){return '<button type="button" class="chip" data-ans="'+esc(q.q+': '+o)+'">'+esc(o)+'</button>'}).join('')+'</div>'}).join('');
  }
  function intro(){
    say('ai','<p>Describe a search, recommendation or discovery product and what you want to find out. I\'ll design the experiment: the hypothesis, the test, the plan, what to measure and how those measures connect on the chart, the next iterations and the report.</p>'+
      '<p class="cap">Try one:</p><div class="chips">'+D.starters.map(function(s){return '<button type="button" class="chip" data-start="'+esc(s)+'">'+esc(s)+'</button>'}).join('')+
      '<button type="button" class="chip" data-act="sample">See a finished example (streaming)</button></div>');
  }

  /* ---------- API ---------- */
  function api(mode, extra){
    var ctl=('AbortController' in window)?new AbortController():null, t=setTimeout(function(){if(ctl)ctl.abort()}, mode==='writeup'?60000:40000);
    return fetch('/api/search-game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({mode:mode,scenario:st.scenario},extra||{})),signal:ctl?ctl.signal:undefined})
      .then(function(r){clearTimeout(t); if(!r.ok) return r.json().catch(function(){return {}}).then(function(j){throw new Error(j.error||('HTTP '+r.status))}); return r.json()});
  }
  function failed(e, el){
    el.innerHTML='<p class="who">SearchGames</p><p class="err">'+(/limit/.test(e.message)?'You\'ve reached this visit\'s limit for live designs.':'The designer isn\'t reachable here.')+'</p><p>You can still explore the finished streaming example.</p><div class="chips"><button type="button" class="chip" data-act="sample">Show the example</button></div>';
  }
  function run(mode, extra, wait, done){
    if(st.busy) return; if(used()>=LIMIT){ failed(new Error('limit'), say('ai','')); return; }
    st.busy=true; send.disabled=true; var w=thinking(wait);
    api(mode, extra).then(function(j){ bump(); w.remove(); done(j); E('SearchGames step',{step:mode,mode:'live'}); })
      .catch(function(e){ failed(e, w); E('SearchGames step',{step:mode,mode:'unavailable'}); })
      .then(function(){ st.busy=false; send.disabled=false; });
  }
  function submit(text){
    text=(text||'').trim(); if(text.length<3) return;
    say('me','<p>'+esc(text)+'</p>'); ta.value='';
    if(st.sample){ say('ai','<p>This is the pre-written example, so I can\'t change it. Start a new design with your own scenario.</p><div class="chips"><button type="button" class="chip" data-act="new">Start a new design</button></div>'); return; }
    if(!st.design){
      if(text.length<12){ say('ai','<p>Tell me a little more: what product, and what do you want to find out?</p>'); return; }
      st.scenario=text;
      run('design',{},'Designing your experiment…',function(j){ st.design=j.design; st.size=null; st.md=''; render(true);
        say('ai','<p>Here\'s a first design: <b>'+esc(j.design.title)+'</b>. The chart shows which metric families it uses and how they\'re read together.</p>'+questions(j.design)+'<p class="cap">Or tell me what to change. When it looks right, ask me to write the report.</p><div class="chips"><button type="button" class="chip" data-act="writeup">Write the report</button></div>'); });
    } else {
      run('refine',{design:st.design, instruction:text},'Updating the design…',function(j){ st.design=j.design; st.size=null; st.md=''; render(true);
        say('ai','<p>Updated.</p>'+questions(j.design)+'<div class="chips"><button type="button" class="chip" data-act="writeup">Write the report</button></div>'); });
    }
  }

  /* ---------- chord chart ---------- */
  var ROLECOL = {p:['#FAECE7','#D85A30'], s:['#E1F5EE','#1D9E75'], g:['#FAEEDA','#BA7517']};
  function roles(d){
    var r={}; if(!d) return r; var m=d.measurements||{};
    (m.guardrails||[]).forEach(function(x){ if(x.family) r[x.family]=r[x.family]||'g' });
    (m.secondary||[]).forEach(function(x){ if(x.family && r[x.family]!=='p') r[x.family]='s' });
    (m.primary||[]).forEach(function(x){ if(x.family) r[x.family]='p' });
    return r;
  }
  function chart(d, animate){
    var keys=Object.keys(D.families), W=560, H=470, cx=280, cy=238, R=180, pos={}, r=roles(d);
    keys.forEach(function(k,i){var a=-Math.PI/2+2*Math.PI*i/keys.length; pos[k]=[cx+R*Math.cos(a), cy+R*Math.sin(a)]});
    var links=(d&&d.links)||[], out=[];
    links.forEach(function(l,i){
      var a=pos[l.a], b=pos[l.b]; if(!a||!b) return;
      var mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2, qx=mx*.45+cx*.55, qy=my*.45+cy*.55;
      var role = r[l.a]==='p'||r[l.b]==='p' ? 'p' : (r[l.a]==='g'||r[l.b]==='g' ? 'g' : 's');
      var wdt = i===0 ? 5 : (role==='p' ? 3 : 2.2);
      out.push('<path class="ch'+(animate?' draw':'')+'" data-a="'+l.a+'" data-b="'+l.b+'" pathLength="1" style="animation-delay:'+(i*.12)+'s" d="M'+a[0].toFixed(1)+' '+a[1].toFixed(1)+' Q'+qx.toFixed(1)+' '+qy.toFixed(1)+' '+b[0].toFixed(1)+' '+b[1].toFixed(1)+'" stroke="'+ROLECOL[role][1]+'" stroke-width="'+wdt+'"><title>'+esc(D.families[l.a].name+' + '+D.families[l.b].name+': '+l.why)+'</title></path>');
    });
    keys.forEach(function(k){
      var p=pos[k], ro=r[k], rad=ro==='p'?24:(ro?18:10), fill=ro?ROLECOL[ro][0]:'#efefef', stroke=ro?ROLECOL[ro][1]:'#b3b3b3';
      var right=p[0]>cx+8, left=p[0]<cx-8, top=p[1]<cy-R*.8, bottom=p[1]>cy+R*.8;
      var lx=right?p[0]+rad+10:left?p[0]-rad-10:p[0], ly=top?p[1]-rad-10:bottom?p[1]+rad+20:p[1]+5, an=right?'start':left?'end':'middle';
      out.push('<g class="nd" data-k="'+k+'" tabindex="0" role="button" aria-label="'+esc(D.families[k].name)+'"><circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="'+rad+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+(ro?1.2:1)+'"/>'+
        '<text x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="'+an+'" font-size="'+(ro?16:13)+'" font-weight="'+(ro?600:400)+'" fill="'+(ro?'#15171b':'#7a7f87')+'">'+esc(D.families[k].short)+'</text></g>');
    });
    return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Metric families used by this design; lines join families read together">'+out.join('')+'</svg>';
  }
  function legend(d){
    var h='<h4><i style="background:#FAECE7;border-color:#D85A30"></i>Primary: decides it</h4>', s='<h4><i style="background:#E1F5EE;border-color:#1D9E75"></i>Secondary: explains it</h4>', g='<h4><i style="background:#FAEEDA;border-color:#BA7517"></i>Guardrails: no harm</h4>';
    if(!d) return '<div class="lg">'+h+s+g+'<p class="note">Your design lights up the families it uses. Lines show which are read together.</p></div>';
    var m=d.measurements||{}; function li(a){return '<ul>'+(a||[]).map(function(x){return '<li>'+esc(x.name)+(x.custom?'<span class="new">new</span>':'')+'</li>'}).join('')+'</ul>'}
    return '<div class="lg">'+h+li(m.primary)+s+li(m.secondary)+g+li(m.guardrails)+'<p class="note">Lines: measured together in this design. Point at a family or a line for why.</p></div>';
  }

  /* ---------- design sections ---------- */
  var ZA=1.959964, ZB=0.841621;
  function nPerArm(p,dd){var p2=Math.min(.999,p+dd),pb=(p+p2)/2;return Math.ceil(Math.pow(ZA*Math.sqrt(2*pb*(1-pb))+ZB*Math.sqrt(p*(1-p)+p2*(1-p2)),2)/(dd*dd))}
  function npdf(x,m,s){return Math.exp(-.5*Math.pow((x-m)/s,2))/(s*Math.sqrt(2*Math.PI))}
  function sec(t,html){return '<section class="sec"><h3>'+t+'</h3><div>'+html+'</div></section>'}
  function mlist(a){return (a||[]).map(function(x){var f=x.family&&D.families[x.family]; return '<div class="m"><b>'+esc(x.name)+'</b>'+(x.custom?' <span class="badge">new metric</span>':'')+'<small>'+esc(x.definition)+'</small>'+(x.formula?'<code class="fx">'+esc(x.formula)+'</code>':'')+(x.analysis?'<small class="an"><b>Analysis</b> '+esc(x.analysis)+'</small>':'')+'<small>'+esc(x.why)+(f?' <span class="fam">· '+esc(f.name)+'</span>':'')+'</small></div>'}).join('')}
  function sections(d){
    if(!d) return ['Hypothesis','Experiment','Plan','Measurements','Iterations','Report'].map(function(t){return sec(t,'<p class="cap">Appears here once you describe your scenario.</p>')}).join('');
    var e=d.experiment||{}, m=d.measurements||{};
    if(!st.size) st.size={p:d.size.baseline,d:d.size.mde,daily:d.size.daily};
    return sec('Hypothesis','<p class="big">'+esc(d.hypothesis)+'</p>')+
      sec('Experiment','<p class="big">'+esc(e.pattern)+'</p><p>'+esc(e.why)+'</p><p><b>Randomised by</b> '+esc(e.unit)+(e.audience?' · <b>Who</b> '+esc(e.audience):'')+'</p><div class="arms">'+(e.arms||[]).map(function(a){return '<div><b>'+esc(a.name)+'</b>'+esc(a.description)+'</div>'}).join('')+'</div>'+(e.quick_test?'<p class="cap">'+esc(e.quick_test)+'</p>':''))+
      sec('Plan','<ol class="pl">'+(d.plan||[]).map(function(p){return '<li><b>'+esc(p.when)+'</b>: '+esc(p.what)+'</li>'}).join('')+'</ol>')+
      sec('Measurements','<div class="mrow"><span class="role r-p">Primary</span><div>'+mlist(m.primary)+'</div></div><div class="mrow"><span class="role r-s">Secondary</span><div>'+mlist(m.secondary)+'</div></div><div class="mrow"><span class="role r-g">Guardrails</span><div>'+mlist(m.guardrails)+'</div></div>')+
      sec('Size','<div class="sz"><p class="cap">'+esc(d.size.note||'Baseline and effect are planning assumptions.')+'</p>'+
        '<label>Baseline for the primary metric: <output id="o-p"></output></label><input type="range" id="r-p" min="0.005" max="0.6" step="0.005" value="'+st.size.p+'">'+
        '<label>Smallest change worth detecting: <output id="o-d"></output></label><input type="range" id="r-d" min="0.002" max="0.1" step="0.001" value="'+st.size.d+'">'+
        '<label>Eligible per day: <output id="o-t"></output></label><input type="range" id="r-t" min="2" max="5.5" step="0.05" value="'+Math.log10(st.size.daily)+'">'+
        '<div class="kpi"><div><b id="k-n"></b><span>per arm</span></div><div><b id="k-days"></b><span>days at that traffic</span></div></div><svg class="bell" id="bell" viewBox="0 0 560 170" role="img" aria-label="No-effect curve against the smallest detectable effect"></svg>'+
        '<p class="cap">Two-proportion test, 95% confidence, 80% power. Grey: the difference if the change does nothing. Coral: the effect you want to catch; shaded, the chance you detect it.</p></div>')+
      (d.analysis?sec('Methods &amp; tools',(d.analysis.checks||[]).map(function(c){return '<div class="it"><b>'+esc(c.name)+'</b>'+esc(c.detail)+'</div>'}).join('')+(d.analysis.quick_test?'<div class="it"><b>Quick first test</b>'+esc(d.analysis.quick_test)+'</div>':'')+((d.analysis.tools||[]).length?'<p class="tl-h">Tools</p><ul class="tools">'+d.analysis.tools.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul>':'')):'')+
      sec('Decision','<p>'+esc(d.decision)+'</p>')+
      sec('Iterations',(d.iterations||[]).map(function(i){return '<div class="it"><b>'+esc(i.title)+'</b>'+esc(i.detail)+'</div>'}).join(''))+
      sec('Report','<ol class="rep">'+(d.report||[]).map(function(r){return '<li>'+esc(r)+'</li>'}).join('')+'</ol>'+(st.md?'':'<div class="acts"><button type="button" class="ghost" data-act="writeup">Write the full report</button></div>'))+
      (st.md?sec('Write-up','<div class="wu">'+md(st.md)+'</div><div class="acts"><button type="button" class="ghost" data-act="copy">Copy as Markdown</button><button type="button" class="ghost" data-act="download">Download .md</button><button type="button" class="ghost" data-act="print">Print or save as PDF</button></div><p class="cap" id="copied" aria-live="polite"></p>'):'');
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
  function sizing(){var s=st.size, n=nPerArm(s.p,s.d); return 'Assumed baseline '+(s.p*100).toFixed(1)+'%, smallest change '+(s.d*100).toFixed(1)+' points, 95% confidence, 80% power: about '+n.toLocaleString()+' per arm, roughly '+Math.ceil(n*2/s.daily)+' days at '+s.daily.toLocaleString()+' per day.'}
  function md(t){var o=[],L=null;t.split('\n').forEach(function(line){var l=esc(line).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>'),m;
    if((m=l.match(/^(#{1,3})\s+(.*)/))){if(L){o.push('</ul>');L=null}o.push('<h'+m[1].length+'>'+m[2]+'</h'+m[1].length+'>')}
    else if((m=l.match(/^\s*[-*]\s+(.*)/))){if(!L){o.push('<ul>');L=1}o.push('<li>'+m[1]+'</li>')}
    else if(!l.trim()){if(L){o.push('</ul>');L=null}} else {if(L){o.push('</ul>');L=null}o.push('<p>'+l+'</p>')}});if(L)o.push('</ul>');return o.join('')}

  /* ---------- render ---------- */
  function render(animate){
    var d=st.design;
    stage.className='stage'+(d?'':' empty');
    stage.innerHTML='<header class="hero"><h1>'+esc(d?d.title:'Design a search experiment')+(st.sample?' <span class="badge">Example · pre-written</span>':(d?' <span class="badge">Designed with Claude</span>':''))+'</h1><p>'+esc(d?d.question:'Start in the chat. Your design appears here: the families it measures, how they connect, and everything you need to run it.')+'</p></header>'+
      '<p class="fam-tip" id="tip" aria-live="polite"></p><div class="chart">'+chart(d,animate)+legend(d)+'</div>'+sections(d);
    if(d) drawSize();
  }
  function tip(k){
    var d=st.design, t=$('#tip'), c=$('.chart'); if(!t) return;
    if(!k){ t.textContent=''; c.classList.remove('focus'); $$('.ch').forEach(function(x){x.classList.remove('hl')}); return; }
    var f=D.families[k], u=[]; if(d){var m=d.measurements; [].concat(m.primary||[],m.secondary||[],m.guardrails||[]).forEach(function(x){if(x.family===k) u.push(x.name)})}
    t.textContent=f.name+': '+(u.length?'this design measures '+u.join(', ')+'.':f.q);
    c.classList.add('focus'); $$('.ch').forEach(function(x){x.classList.toggle('hl', x.getAttribute('data-a')===k||x.getAttribute('data-b')===k)});
  }

  /* ---------- events ---------- */
  document.addEventListener('click',function(e){
    var b=e.target.closest('button'); if(!b) return;
    if(b.hasAttribute('data-start')){ ta.value=b.getAttribute('data-start'); ta.focus(); return; }
    if(b.hasAttribute('data-ans')){ b.classList.add('on'); submit(b.getAttribute('data-ans')); return; }
    var a=b.getAttribute('data-act'); if(!a) return;
    if(a==='sample'){ st={scenario:S.scenario, design:JSON.parse(JSON.stringify(S.design)), md:'', sample:true, size:null, busy:false}; say('me','<p>'+esc(S.scenario)+'</p>'); render(true);
      say('ai','<p>This is the finished example, written for the page. Ask for the report to see the write-up, or start your own design.</p><div class="chips"><button type="button" class="chip" data-act="writeup">Write the report</button><button type="button" class="chip" data-act="new">Start a new design</button></div>'); E('SearchGames step',{step:'example',mode:'sample'}); return; }
    if(a==='new'){ st={scenario:'',design:null,md:'',sample:false,size:null,busy:false}; log.innerHTML=''; intro(); render(); ta.focus(); return; }
    if(a==='writeup'){ if(!st.design) return; if(st.sample){ st.md=S.writeup; render(); $('.wu').scrollIntoView({behavior:'smooth'}); return; }
      run('writeup',{design:st.design, sizing:sizing()},'Writing the report with Claude Sonnet…',function(j){ st.md=j.markdown; render(); say('ai','<p>The full report is at the bottom of the design.</p>'); var w=$('.wu'); if(w) w.scrollIntoView({behavior:'smooth'}); }); return; }
    if(a==='copy'){ (navigator.clipboard?navigator.clipboard.writeText(st.md):Promise.reject()).then(function(){$('#copied').textContent='Copied.'}).catch(function(){$('#copied').textContent='Copy blocked here: select the text instead.'}); E('SearchGames action',{action:'copy'}); return; }
    if(a==='download'){ try{var l=document.createElement('a');l.href=URL.createObjectURL(new Blob([st.md],{type:'text/markdown'}));l.download=(st.design.title||'search-experiment').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()+'.md';document.body.appendChild(l);l.click();l.remove()}catch(x){$('#copied').textContent='Download blocked here: use Copy instead.'} E('SearchGames action',{action:'download'}); return; }
    if(a==='print'){ window.print(); return; }
  });
  stage.addEventListener('mouseover',function(e){var n=e.target.closest('.nd'); if(n) tip(n.getAttribute('data-k'))});
  stage.addEventListener('mouseout',function(e){var n=e.target.closest('.nd'); if(n) tip(null)});
  stage.addEventListener('focusin',function(e){var n=e.target.closest('.nd'); if(n) tip(n.getAttribute('data-k'))});
  stage.addEventListener('focusout',function(e){var n=e.target.closest('.nd'); if(n) tip(null)});
  stage.addEventListener('input',function(e){ if(/^r-/.test(e.target.id)) drawSize(); });
  send.addEventListener('click',function(){ submit(ta.value) });
  ta.addEventListener('keydown',function(e){ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); submit(ta.value) } });
  intro(); render();
})();
