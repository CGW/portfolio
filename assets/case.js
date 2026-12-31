// Case layer: open data tables and protocols for printing; keep the evidence label visible.
(function(){
  var opened=[];
  window.addEventListener('beforeprint',function(){
    document.querySelectorAll('details.cx-data,details.cx-proto').forEach(function(d){if(!d.open){d.open=true;opened.push(d)}});
  });
  window.addEventListener('afterprint',function(){opened.forEach(function(d){d.open=false});opened=[]});
})();
