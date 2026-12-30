// Search Games, studies 11-19. Choices stay in memory on this page; nothing is stored or sent.
(function(){
  function $(s,r){return (r||document).querySelector(s)}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
  var main=$('.sg-study'); if(!main) return;
  var gate=$('.sg-gated');
  function openGate(){ try{window.sgEv&&window.sgEv('Game step',{game:location.pathname.split('/').filter(Boolean).pop(),step:'evidence'})}catch(e){} if(gate){gate.classList.add('on'); window.dispatchEvent(new Event('resize'));} }
  function press(group,btn){$$('button',group).forEach(function(b){if(b.hasAttribute('aria-pressed'))b.setAttribute('aria-pressed',b===btn?'true':'false')})}
  var turn=$('.sg-turn'), go=$('.sg-go',turn);
  function enable(){ if(go) go.disabled=false; }
  // generic picks
  $$('[data-pick]',turn).forEach(function(b){b.addEventListener('click',function(){press(b.parentNode,b);enable()})});
  // twin statements
  $$('.sg-tw',turn).forEach(function(w){
    $$('[data-tf]',w).forEach(function(b){b.addEventListener('click',function(){
      $$('[data-tf]',w).forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
      var ok=b.getAttribute('data-tf')===w.getAttribute('data-truth');
      $('.sg-fb',w).textContent=ok?'Correct.':'Not quite: the answer is '+(w.getAttribute('data-truth')==='T'?'True':'False')+'.';
    })});
  });
  // budget
  var bud=$('.sg-budget',turn);
  if(bud){
    var total=+bud.getAttribute('data-total'), left=$('.sg-left',turn);
    function used(){return $$('output',bud).reduce(function(s,o){return s+ +o.value},0)}
    $$('[data-b]',bud).forEach(function(b){b.addEventListener('click',function(){
      var o=$('output',b.parentNode), v=+o.value+ +b.getAttribute('data-b');
      if(v<0||used()+ +b.getAttribute('data-b')>total) return;
      o.value=v; o.textContent=v; var l=total-used(); left.textContent=l?l+' left to allocate.':'All '+total+' allocated.'; if(!l) enable();
    })});
  }
  // rank-by (illustrative members)
  var rk=$('.sg-rank',turn);
  if(rk){
    var out=$('.sg-rankout',turn), rows=$$('tbody tr',rk);
    function ranks(key){var a=rows.map(function(r){return JSON.parse(r.getAttribute('data-m'))});var s=a.slice().sort(function(x,y){return y[key]-x[key]});return a.map(function(m){return s.indexOf(m)+1}).map(function(v,i){return v})}
    function spearman(k1,k2){var a=rows.map(function(r){return JSON.parse(r.getAttribute('data-m'))});
      function rk_(k){var s=a.slice().sort(function(x,y){return y[k]-x[k]});return a.map(function(m){return s.indexOf(m)+1})}
      var r1=rk_(k1), r2=rk_(k2), n=a.length, d=0; for(var i=0;i<n;i++){d+=Math.pow(r1[i]-r2[i],2)} return 1-6*d/(n*(n*n-1));}
    $$('[data-sort]',turn).forEach(function(b){b.addEventListener('click',function(){
      press(b.parentNode,b); var k=b.getAttribute('data-sort');
      var sorted=rows.slice().sort(function(x,y){return JSON.parse(y.getAttribute('data-m'))[k]-JSON.parse(x.getAttribute('data-m'))[k]});
      var tb=$('tbody',rk); sorted.forEach(function(r){tb.appendChild(r)});
      var top=sorted.slice(0,3).map(function(r){return JSON.parse(r.getAttribute('data-m')).n});
      var mine=$$('.sg-pick3',rk).filter(function(c){return c.checked}).map(function(c){return c.closest('tr')}).map(function(r){return JSON.parse(r.getAttribute('data-m')).n});
      var hit=mine.filter(function(n){return top.indexOf(n)>-1}).length;
      out.textContent='Top three by this measure: '+top.join(', ')+'. '+(mine.length?hit+' of your '+mine.length+' picks are in it. ':'')+'Rank agreement with distinct participants per post in this made-up example: ρ = '+spearman(k,'distinct').toFixed(2)+'.';
      enable();
    })});
  }
  // scenarios
  $$('.sg-sc',turn).forEach(function(sc){
    $$('[data-sc]',sc).forEach(function(b){b.addEventListener('click',function(){
      press(b.parentNode,b); var fb=$('.sg-fb',sc), best=sc.getAttribute('data-best');
      fb.textContent=(b.getAttribute('data-sc')===best?'That\'s what I\'d do. ':'I\'d choose “'+best+'”. ')+fb.getAttribute('data-why');
    })});
  });
  // draft slider
  var sr=$('#sg-score'); if(sr){ sr.addEventListener('input',function(){$('#sg-scoreo').textContent=sr.value}) }
  if(go) go.addEventListener('click',function(){ var a=$('.sg-after',turn); if(a) a.hidden=false; openGate(); go.disabled=true; var t=$('#ev'+main.getAttribute('data-study')); if(t){var h=t.querySelector('h2'); if(h){h.setAttribute('tabindex','-1'); h.focus()}} });
  // measure differently: view toggles
  $$('.sg-diff').forEach(function(card){
    $$('[data-view]',card).forEach(function(b){ if(b.tagName!=='BUTTON') return; b.addEventListener('click',function(){
      press(b.parentNode,b); var v=b.getAttribute('data-view');
      $$('div.sg-view',card).forEach(function(d){d.hidden=d.getAttribute('data-view')!==v});
    })});
    // group checkboxes hide bars (study 12): rows are in SVG order
    $$('[data-grp]',card).forEach(function(ck){ck.addEventListener('change',function(){
      var svg=$('.sg-plot svg'); if(!svg) return; var i=+ck.getAttribute('data-grp');
      var bars=$$('rect',svg), texts=$$('text',svg);
      // each row: label text, sub text, bg rect, value rect, value text
      var per=2; [bars[i*per],bars[i*per+1]].forEach(function(r){if(r)r.style.opacity=ck.checked?'':'0.12'});
    })});
    var col=$('#sg-col',card); if(col){ var lv=JSON.parse(col.getAttribute('data-levels'));
      col.addEventListener('input',function(){var i=+col.value; $('#sg-colo').textContent=lv[i][0];
        $('.sg-colout',card).textContent=lv[i][1].toLocaleString()+' '+lv[i][0].toLowerCase()+(i?': about '+(lv[0][1]/lv[i][1]).toFixed(1)+' statements each.':'.');})}
    var th=$('#sg-th',card); if(th){ var known=JSON.parse(th.getAttribute('data-known'));
      function upd(){ $('#sg-tho').textContent=th.value; var k=th.value==='5'?null:known[th.value];
        $('.sg-thout',card).innerHTML=k?k:'<span class="s-chip sg-pend">Not available</span> It would take the 19 paired scores to say how many drafts change sides at '+th.value+'.'; }
      th.addEventListener('input',upd); upd(); }
  });
  var rs=$('#sm-reset'); if(rs) rs.addEventListener('click',function(){ location.reload(); });
})();
