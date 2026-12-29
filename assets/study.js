// Opens a disclosure when a link points inside it, and lets charts redraw when one opens.
(function(){
  function openTo(id){
    if(!id) return;
    var el=document.getElementById(decodeURIComponent(id));
    if(!el) return;
    var p=el, opened=false;
    while(p){ if(p.tagName==='DETAILS' && !p.open){p.open=true;opened=true;} p=p.parentElement; }
    if(opened){ setTimeout(function(){ el.scrollIntoView({block:'start'}); },30); }
  }
  function fromHash(){ openTo(location.hash.slice(1)); }
  document.addEventListener('click',function(e){
    var a=e.target.closest && e.target.closest('a[href^="#"]');
    if(a) openTo(a.getAttribute('href').slice(1));
  });
  window.addEventListener('hashchange',fromHash);
  document.addEventListener('DOMContentLoaded',function(){
    document.querySelectorAll('details').forEach(function(d){
      d.addEventListener('toggle',function(){ if(d.open) window.dispatchEvent(new Event('resize')); });
    });
    fromHash();
  });
})();
