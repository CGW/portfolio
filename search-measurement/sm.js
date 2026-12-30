// Search Measurement series. Visitor choices and answers stay in memory on this page; nothing is sent.
(function(){
  function $(s,r){return (r||document).querySelector(s)}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
  function pct(v){return v==null?'No responses':(100*v).toFixed(1)+'%'}

  /* ---------- charts: hover, touch and arrow keys move a cursor; values go to a live line below ---------- */
  $$('.sm-chartcard').forEach(function(card){
    var d; try{d=JSON.parse(card.getAttribute('data-chart'))}catch(e){return}
    var svg=$('svg.smc',card), out=$('.sm-read',card), cur=$('.cur',svg);
    if(!svg||!out) return;
    svg.setAttribute('tabindex','0');
    var n=d.x.length, g=d.geo, idx=-1, pw=g.w-g.ml-g.mr;
    var pointsMode=!!svg.querySelector('rect,circle');
    function xpos(i){
      var cat=pointsMode;
      return cat? g.ml+pw*(i+.5)/n : g.ml+pw*i/((n-1)||1);
    }
    function show(i){
      idx=Math.max(0,Math.min(n-1,i));
      var a=d.A[idx], b=d.B[idx];
      var ca=d.cA?(' ('+d.cA[idx].toLocaleString()+' of '+(d.nAs?d.nAs[idx]:d.nA).toLocaleString()+')'):'';
      var cb=d.cB?(' ('+d.cB[idx].toLocaleString()+' of '+(d.nBs?d.nBs[idx]:d.nB).toLocaleString()+')'):'';
      out.textContent=d.x[idx]+': control '+pct(a)+ca+', variant '+pct(b)+cb+'.';
      var x=xpos(idx); cur.setAttribute('x1',x); cur.setAttribute('x2',x); cur.setAttribute('visibility','visible');
    }
    function fromEvent(ev){
      var r=svg.getBoundingClientRect(), t=ev.touches?ev.touches[0]:ev;
      var x=(t.clientX-r.left)*(g.w/r.width), best=0, bd=1e9;
      for(var i=0;i<n;i++){var dd=Math.abs(xpos(i)-x); if(dd<bd){bd=dd;best=i}}
      show(best);
    }
    svg.addEventListener('mousemove',fromEvent);
    svg.addEventListener('touchstart',fromEvent,{passive:true});
    svg.addEventListener('touchmove',fromEvent,{passive:true});
    svg.addEventListener('keydown',function(e){
      if(e.key==='ArrowRight'||e.key==='ArrowUp'){show(idx<0?0:idx+1);e.preventDefault()}
      else if(e.key==='ArrowLeft'||e.key==='ArrowDown'){show(idx<0?0:idx-1);e.preventDefault()}
      else if(e.key==='Home'){show(0);e.preventDefault()} else if(e.key==='End'){show(n-1);e.preventDefault()}
    });
    svg.addEventListener('focus',function(){if(idx<0)show(0)});
  });

  /* ---------- predictions, reveals and next-step choices ---------- */
  function press(group,btn){$$('button',group).forEach(function(b){b.setAttribute('aria-pressed',b===btn?'true':'false')})}
  $$('[data-pred]').forEach(function(b){b.addEventListener('click',function(){press(b.parentNode,b)})});
  $$('.sm-reveal').forEach(function(b){
    b.addEventListener('click',function(){
      var t=document.getElementById(b.getAttribute('aria-controls')); if(!t) return;
      var on=!t.classList.contains('on'); t.classList.toggle('on',on);
      b.setAttribute('aria-expanded',on?'true':'false');
      b.textContent=(on?'Hide':'Show')+b.textContent.replace(/^(Show|Hide)/,'');
      if(on) window.dispatchEvent(new Event('resize'));
    });
  });
  $$('[data-choice]').forEach(function(b){b.addEventListener('click',function(){
    press(b.parentNode,b); var w=$('.sm-why',b.closest('section')); if(w) w.classList.add('on');
    var r2=document.getElementById('r2sec'); if(r2) r2.classList.add('on');
  })});
  var rs=$('#sm-reset'); if(rs) rs.addEventListener('click',function(){
    $$('[aria-pressed]').forEach(function(b){b.setAttribute('aria-pressed','false')});
    $$('.sm-hide.on').forEach(function(t){t.classList.remove('on')});
    $$('.sm-reveal').forEach(function(b){b.setAttribute('aria-expanded','false');b.textContent=b.textContent.replace(/^Hide/,'Show')});
    $$('.sm-why').forEach(function(w){w.classList.remove('on')});
    var r2=document.getElementById('r2sec'); if(r2) r2.classList.remove('on');
    window.scrollTo(0,0);
  });

  /* ---------- index filters: kept in the address (shareable, works with back) and for the session ---------- */
  var idx=$('.sm-index');
  if(idx){
    var KEYS=['cat','fam','q','meth','tags'], state={cat:[],fam:[],q:[],meth:[],tags:[],s:''}, KEY='sg-filters';
    function read(){
      var p=new URLSearchParams(location.search), any=false;
      KEYS.forEach(function(k){var v=p.get(k); state[k]=v?v.split(','):[]; if(v)any=true});
      state.s=p.get('s')||''; if(state.s) any=true;
      if(!any){try{var j=JSON.parse(sessionStorage.getItem(KEY)||'null'); if(j){KEYS.forEach(function(k){state[k]=j[k]||[]}); state.s=j.s||''}}catch(e){}}
    }
    function write(){
      var p=new URLSearchParams();
      KEYS.forEach(function(k){if(state[k].length)p.set(k,state[k].join(','))});
      if(state.s)p.set('s',state.s);
      var qs=p.toString(); history.replaceState(null,'',location.pathname+(qs?'?'+qs:''));
      try{sessionStorage.setItem(KEY,JSON.stringify(state))}catch(e){}
    }
    function apply(){
      var shown=0;
      var all=$$('.sm-grp .sm-e'); $$('.sm-grp .sm-e').forEach(function(e){
        function has(attr,k){var raw=e.getAttribute(attr)||'', v=attr==='data-cat'?[raw]:raw.split(' ');return !state[k].length||state[k].some(function(f){return v.indexOf(f)>-1})}
        var ok=has('data-cat','cat')&&has('data-fam','fam')&&has('data-q','q')&&has('data-meth','meth')&&has('data-tags','tags')
          &&(!state.s||e.getAttribute('data-text').indexOf(state.s.toLowerCase())>-1);
        e.hidden=!ok; if(ok)shown++;
      });
      $$('.sm-grp').forEach(function(g){g.hidden=!$$('.sm-e',g).some(function(e){return !e.hidden})});
      $$('.sm-f').forEach(function(b){b.setAttribute('aria-pressed',state[b.getAttribute('data-f')].indexOf(b.getAttribute('data-v'))>-1?'true':'false')});
      var inp=$('#sm-search'); if(inp&&inp.value!==state.s) inp.value=state.s;
      $$('.sm-famd').forEach(function(fd){ if($$('.sm-f[aria-pressed=true]',fd).length) fd.open=true });
      $('.sm-count').textContent=shown===all.length?'Showing all '+all.length+' studies.':'Showing '+shown+' of '+all.length+' studies.';
    }
    $$('.sm-f').forEach(function(b){b.addEventListener('click',function(){
      var k=b.getAttribute('data-f'), v=b.getAttribute('data-v'), i=state[k].indexOf(v);
      if(i>-1) state[k].splice(i,1); else state[k].push(v);
      apply(); write();
    })});
    var inp=$('#sm-search'); inp.addEventListener('input',function(){state.s=inp.value.trim(); apply(); write()});
    $('#sm-clear').addEventListener('click',function(){state={cat:[],fam:[],q:[],meth:[],tags:[],s:''}; apply(); write()});
    read(); apply(); write();
    window.addEventListener('pageshow',function(){read(); apply()});
  }

  /* ---------- authenticity study ---------- */
  var ad=$('#auth-data');
  if(ad){
    var D=JSON.parse(ad.textContent);
    // try the task
    var frame=$('.sm-frame'), after=$('.sm-after'), prog=$('.sm-prog'), done=$('.sm-done'), full=$('#sm-full'), ansBox=$('.sm-ans');
    var list, i, mine;
    function start(fullMode){
      list=D.task.filter(function(t){return fullMode||t.short}); i=0; mine=[];
      done.hidden=true; full.hidden=true; ansBox.hidden=false; frame.hidden=false; $('.sm-prompt').hidden=false; showOne();
    }
    function showOne(){
      var t=list[i]; frame.innerHTML=t.svg; after.hidden=true;
      $$('button',ansBox).forEach(function(b){b.disabled=false});
      prog.textContent='Scene '+(i+1)+' of '+list.length+'.';
    }
    $$('button',ansBox).forEach(function(b){b.addEventListener('click',function(){
      var t=list[i]; mine.push({id:t.id,a:b.getAttribute('data-a')});
      $$('button',ansBox).forEach(function(x){x.disabled=true});
      var you=b.getAttribute('data-a')==='skip'?'You skipped this one. ':'You said '+b.getAttribute('data-a')+'. ';
      after.innerHTML=you+'The simulated panel: '+(t.valid?t.yes+' of '+t.valid+' said YES ('+Math.round(t.rate)+'%).':'No responses.')+' <button type="button" class="s-btn" id="sm-next">'+(i+1<list.length?'Next scene':'See your summary')+'</button>';
      after.hidden=false; $('#sm-next').focus();
      $('#sm-next').addEventListener('click',function(){ i++; if(i<list.length) showOne(); else finish(); });
    })});
    function finish(){
      var y=mine.filter(function(m){return m.a==='YES'}).length, n=mine.filter(function(m){return m.a==='NO'}).length;
      frame.hidden=true; ansBox.hidden=true; after.hidden=true; $('.sm-prompt').hidden=true;
      done.hidden=false;
      done.textContent='You said YES to '+y+' of '+(y+n)+' scenes you answered'+(y+n?' ('+Math.round(100*y/(y+n))+'%)':'')+'. Your answers are kept only on this page and are not added to the simulated panel.';
      if(list.length<D.task.length) full.hidden=false;
      done.setAttribute('tabindex','-1'); done.focus();
    }
    full.addEventListener('click',function(){start(true)});
    $('#sm-treset').addEventListener('click',function(){start(false)});
    start(false);

    // map
    var map=$('.sm-amap svg'), pick=$('.sm-pick');
    if(map){
      map.setAttribute('tabindex','0');
      var pts=$$('.ap',map), order=pts.map(function(p){return +p.getAttribute('data-i')}), k=-1;
      function sel(j){
        k=Math.max(0,Math.min(order.length-1,j)); var m=D.map[order[k]];
        pts.forEach(function(p){p.classList.toggle('on',+p.getAttribute('data-i')===order[k])});
        var rep=m.repeat?('<br>Retest: '+m.repeat.yes+' of '+m.repeat.valid+' YES'+(m.repeat.stability!=null?'; same answer twice for '+Math.round(m.repeat.stability)+'% of '+m.repeat.paired+' raters':'')):'<br>Not repeated in the retest.';
        pick.innerHTML='<div>'+m.svg+'</div><div><b>'+m.id+(m.designed?' (designed example)':'')+'</b><br>'+(m.valid?Math.round(m.rate)+'% YES: '+m.yes+' YES, '+m.no+' NO, '+m.skip+' skipped; '+m.valid+' valid answers. 95% interval '+Math.round(m.lo)+'–'+Math.round(m.hi)+'%.':'No responses.')+'<br>Predicted score '+m.score.toFixed(2)+rep+'</div>';
      }
      map.addEventListener('keydown',function(e){
        if(e.key==='ArrowRight'||e.key==='ArrowUp'){sel(k+1);e.preventDefault()} else if(e.key==='ArrowLeft'||e.key==='ArrowDown'){sel(k-1);e.preventDefault()}
      });
      map.addEventListener('focus',function(){if(k<0)sel(0)});
      pts.forEach(function(p,j){p.addEventListener('mouseenter',function(){sel(j)}); p.addEventListener('click',function(){sel(j)})});
    }
    // pivot
    var gb=$('#sm-groups');
    gb.addEventListener('click',function(){
      var on=gb.getAttribute('aria-pressed')!=='true';
      gb.setAttribute('aria-pressed',on?'true':'false'); gb.textContent=on?'Hide the two groups':'Show the two groups';
      $('.sm-pv').classList.toggle('grouped',on); $('.sm-gnote').hidden=!on; $('.sm-retest').hidden=!on;
    });
    $$('[data-rt]').forEach(function(b){ if(b.tagName!=='BUTTON') return; b.addEventListener('click',function(){
      press(b.parentNode,b); var v=b.getAttribute('data-rt');
      $$('div.sm-rt').forEach(function(d){d.hidden=d.getAttribute('data-rt')!==v});
    })});
  }
})();
