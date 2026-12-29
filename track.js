/* Portfolio analytics (Vercel Web Analytics custom events). No cookies, no personal data.
   Events, each with at most two properties so they stay within every plan's limit:
     Arrived via    {source, link}   UTM parameters on arrival
     Click          {page, target}   internal links, buttons, drawers; target = label, plus " → /path" for links
     Download       {page, file}     PDF and other file downloads (a[download] or a file extension)
     Outbound click {page, to}       links to other sites; to = host + path
     Contact click  {page, to}       mailto: and tel: links (scheme only, never the address)
     Time on page   {page, band}
   Counts left, middle and Ctrl/Cmd clicks, and keyboard activation (which fires "click").
   Clicks inside [data-no-track] (interactive demos that promise not to record choices) are ignored. */
(function(){
  window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};
  var page=location.pathname.replace(/\.html$/,'').replace(/\/index$/,'/')||'/';
  function ev(name,data){try{window.va('event',{name:name,data:data})}catch(e){}}
  function cut(s,n){return String(s||'').replace(/\s+/g,' ').trim().slice(0,n)}
  var q=new URLSearchParams(location.search),src=q.get('utm_source'),link=q.get('utm_content')||q.get('utm_medium');
  if(src||link)ev('Arrived via',{source:src||'(none)',link:link||'(none)'});

  var FILE=/\.(pdf|zip|csv|xlsx?|docx?|pptx?|epub|mp3|mp4|mov|png|jpe?g|svg)$/i;
  var SEL='a[href],button,summary,[role="button"],input[type="submit"],input[type="button"],.area,.t,canvas';
  function label(t){
    var h=t.querySelector&&t.querySelector('h1,h2,h3,h4');
    var l=t.getAttribute('aria-label')||(h&&h.textContent)||t.getAttribute('title')||t.innerText||t.textContent||t.getAttribute('alt')||'';
    if(!cut(l,1)){var img=t.querySelector&&t.querySelector('img[alt]');if(img)l=img.getAttribute('alt')}
    return cut(l,60)||t.tagName.toLowerCase();
  }
  function handle(e){
    if(e.type==='auxclick'&&e.button!==1)return;
    var t=e.target.closest&&e.target.closest(SEL);if(!t||t.closest('[data-no-track]'))return;
    if(t.tagName==='A'){
      var raw=t.getAttribute('href')||'',u;
      if(raw.charAt(0)==='#'){ev('Click',{page:page,target:cut(label(t)+' → '+raw,120)});return}
      try{u=new URL(t.href,location.href)}catch(x){return}
      if(u.protocol==='mailto:'||u.protocol==='tel:'){ev('Contact click',{page:page,to:u.protocol.replace(':','')});return}
      if(t.hasAttribute('download')||FILE.test(u.pathname)){ev('Download',{page:page,file:cut(decodeURIComponent(u.pathname.split('/').pop())||u.pathname,120)});return}
      if(u.host&&u.host!==location.host){ev('Outbound click',{page:page,to:cut(u.host.replace(/^www\./,'')+u.pathname,120)});return}
      ev('Click',{page:page,target:cut(label(t)+' → '+u.pathname+u.hash,120)});return;
    }
    var l=label(t);
    if(t.tagName==='SUMMARY'){var d=t.parentElement;l=(d&&d.open?'Close: ':'Open: ')+l}
    ev('Click',{page:page,target:cut(l,120)});
  }
  document.addEventListener('click',handle,true);
  document.addEventListener('auxclick',handle,true);

  var shown=0,start=Date.now(),sent=false;
  function band(s){return s<10?'0-10s':s<30?'10-30s':s<120?'30s-2m':s<300?'2-5m':'5m+'}
  function flush(){if(sent)return;sent=true;var s=(shown+(document.hidden?0:Date.now()-start))/1000;ev('Time on page',{page:page,band:band(s)})}
  document.addEventListener('visibilitychange',function(){if(document.hidden){shown+=Date.now()-start;flush()}else{start=Date.now()}});
  addEventListener('pagehide',flush);
})();
