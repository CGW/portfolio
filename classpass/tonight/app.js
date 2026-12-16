const $=q=>document.querySelector(q),dialog=$('dialog')
const paths={heart:'M12 21 3.5 12.5C-3 5.5 7-1 12 6c5-7 15-.5 8.5 6.5Z',down:'M5 9l7 7 7-7',pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',moon:'M20.8 14a9 9 0 0 1-11-11 9.2 9.2 0 1 0 11 11Z M17 3v6m-3-3h6',locate:'M12 1v5m0 12v5M1 12h5m12 0h5M20 12a8 8 0 1 0-16 0 8 8 0 1 0 16 0',walk:'M14 4a1.6 1.6 0 1 0-.1 0M5 12l2-4 5-1 3 5 4 1M12 7l-2 7 5 3 1 5M10 14l-2 4-4 3'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(x=>x.innerHTML=icon(x.dataset.i))
const data=[
[0,'Sunset Vinyasa','Solstice Yoga','28 W 27th St',-.46,27,6,45,5,9,60,'Yoga','A slow, all-levels flow in a sunlit loft. Mats and blocks are included.'],
[2,'Reformer Sculpt','Forma Studio','125 W 20th St',-1.42,20,9,50,6,12,105,'Pilates','Controlled core and balance work in a small group. Bring grip socks.'],
[1,'Rhythm Ride','Afterglow Cycle','115 E 23rd St',1.45,23,11,45,4,10,75,'Cycling','Intervals set to a house playlist in a low-lit room. Cycling shoes included.'],
[6,'Boxing Fundamentals','Corner Club','45 W 17th St',-.7,17,10,45,3,8,90,'Boxing','Practice footwork and combinations on your own bag. Loaner gloves available.'],
[5,'Candlelit Sound Bath','Still Space','60 E 17th St',.7,17,12,60,5,11,120,'Wellness','Settle in with blankets and bolsters for a guided sound meditation.'],
[4,'Dance Cardio','Joy Moves','210 W 26th St',-2.23,26,15,50,4,9,135,'Dance','Follow a pop routine with a group. No dance experience required.'],
[3,'Full Body Strength','Bridge Works','16 E 31st St',.25,31,13,55,5,10,150,'Strength','Dumbbell sets and strength circuits with individual coaching.'],
[10,'Restorative Massage','Soft Landing','134 E 19th St',1.73,19,14,30,6,14,165,'Wellness','Choose your preferred pressure for a private back and shoulder massage.'],
[12,'Barre Foundations','Studio Line','201 W 18th St',-2.14,18,17,50,4,9,180,'Barre','Small pulses and controlled holds at the barre. Bring grip socks.'],
[13,'Ropes & Rounds','The Foundry','112 W 32nd St',-1.3,32,18,45,3,8,195,'Strength','Alternate between ropes and short bodyweight intervals.'],
[14,'Evening Reset','Breathing Room','205 E 27th St',2.24,27,19,30,2,6,210,'Wellness','An easy introduction to guided breathing and seated meditation.'],
[7,'Open Lap Swim','Pier Pool','31 W 14th St',-.56,14,16,45,3,7,225,'Swimming','Swim at your own pace in a shared lane. Bring goggles and a swim cap.']
].map(([img,title,studio,addr,a,st,walk,mins,min,usual,start,type,copy],id)=>({id,img,title,studio,addr,walk,mins,min,usual,start,type,copy,xy:lat(a,st)}))
const time=n=>{let m=315+n;return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')+' PM'}
const cr=n=>n+' credit'+(n===1?'':'s')
let available=[],deck=[],tab=0,selected=0,bids={},saved=new Set(),choice={type:0,when:0,walk:0,cost:0,sort:0},amount
const free=()=>6-Object.values(bids).reduce((a,b)=>a+b,0)
const opts={type:['Activities',...new Set(data.map(d=>d.type))],when:['Any time','Before 7 PM','7 – 8 PM','After 8 PM'],walk:['Within 20 min','Within 15 min','Within 10 min'],cost:['Any credits','Up to 3 credits','Up to 4 credits','Up to 5 credits','Up to 6 credits'],sort:['Recommended','Starting soon','Closest first','Lowest credits']}
function photo(d){let i=d.img,n=i<6?i:i>=9?i-9:i===6?1:3;return '<div class="photo"><img alt="" src="'+(i<6?'actions':i>=9?'more':'scenes')+'.png" style="--x:-'+(n%2?75:25)+'%;--y:-'+((Math.floor(n/2)+.5)*100/3)+'%"><button aria-label="'+(saved.has(d.id)?'Unsave':'Save')+' '+d.title+'" class="save '+(saved.has(d.id)?'liked':'')+'" onclick="event.stopPropagation();toggle('+d.id+')">'+icon('heart')+'</button></div>'}
function toggle(id){saved.has(id)?saved.delete(id):saved.add(id);document.querySelectorAll('.save').forEach(b=>{if(b.getAttribute('aria-label').endsWith(' '+data[id].title)){b.classList.toggle('liked',saved.has(id));b.setAttribute('aria-label',(saved.has(id)?'Unsave ':'Save ')+data[id].title)}})}
function show(t,s){dialog.innerHTML='<div class="meta"><h2>'+t+'</h2><button aria-label="Close" onclick="dialog.close()">×</button></div>'+s;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()}
function menu(k){show(({sort:'Sort by',when:'Start time',type:'Activity',cost:tab===2?'Starting bid':'Credits',walk:'Walking time'})[k],opts[k].map((x,i)=>'<button class="option '+(choice[k]===i?'on':'')+'" onclick="choice.'+k+'='+i+';dialog.close();render();resetMap()">'+(i===0&&k==='type'?'All activities':x)+(choice[k]===i?' <span>✓</span>':'')+'</button>').join(''))}
const price=d=>tab===2?d.min:d.usual
function render(){
 let {type,when,walk,cost,sort}=choice,items=data.filter(d=>(!type||d.type===opts.type[type])&&d.walk<=20-walk*5&&(!cost||price(d)<=cost+2)&&(!when||when===(d.start<105?1:d.start<=165?2:3)))
 if(sort)items.sort((a,b)=>sort===1?a.start-b.start:sort===2?a.walk-b.walk:price(a)-price(b))
 available=items.filter(d=>!bids[d.id]&&d.min<=free())
 deck=deck.filter(id=>available.some(d=>d.id===id))
 $('#lucky').hidden=tab!==2||!available.length
 if(!items.some(d=>d.id===selected))selected=items[0]?.id
 $('nav').innerHTML=['Classes','Studios','Tonight'].map((x,i)=>'<button class="'+(i===tab?'on':'')+'" onclick="switchTab('+i+')">'+(i===2?icon('moon'):'')+x+'</button>').join('')
 $('#hero').hidden=tab!==2
 $('#hero h1').innerHTML=free()?'You have <b>'+cr(free())+'</b> to spend in the next 3 days.':'All 6 credits are held in pending bids.'
 $('#balance').textContent=cr(free());$('#bids').textContent='My bids'+(Object.keys(bids).length?' ('+Object.keys(bids).length+')':'')
 $('#filters').innerHTML=['type','when','walk','cost'].map(k=>'<button class="'+(choice[k]?'on':'')+'" onclick="menu(\''+k+'\')">'+opts[k][choice[k]]+icon('down')+'</button>').join('')+(type+when+walk+cost?'<button onclick="clearAll()">Reset</button>':'')
 $('#count').textContent=items.length+' '+(['class','studio','offer'][tab])+(items.length===1?'':tab===0?'es':'s')+(tab===2?' tonight':' nearby')
 $('#sort').innerHTML=opts.sort[sort]+icon('down')
 $('#list').innerHTML=items.map(d=>'<article id="r'+d.id+'" class="row" onmouseenter="highlight('+d.id+')" onmouseleave="highlight(selected)" onclick="details('+d.id+')">'+photo(d)+'<div class="body"><div class="time">'+time(d.start)+' <span> · '+d.mins+' min</span></div><button class="name">'+(tab===1?d.studio:d.title)+'</button><div class="place">'+(tab===1?d.title:d.studio)+' · '+d.addr+'</div><div class="walk">'+icon('walk')+d.walk+' min walk'+(tab===2?' &nbsp;·&nbsp; Bids close '+time(d.start-30):'')+'</div></div><div class="price">'+(tab===2?'<small>'+(bids[d.id]?'Bid · '+cr(bids[d.id]):'From '+cr(d.min))+'</small>':'')+'<button class="buy">'+(tab!==2?cr(d.usual):bids[d.id]?'My bid':'Bid now')+'</button>'+(tab===2?'<small>Usually '+cr(d.usual)+'</small>':'')+'</div></article>').join('')||'<div class="empty">No matches. <button onclick="clearAll()">Reset filters</button></div>'
 $('#pins').innerHTML='<div class="here" title="You · Madison Square"></div>'+items.map(d=>'<button class="pin" id="p'+d.id+'" style="left:'+d.xy[0]/6+'%;top:'+d.xy[1]/7.6+'%" onmouseenter="highlight('+d.id+',true)" onmouseleave="highlight(selected)" onclick="details('+d.id+')" aria-label="'+d.title+' at '+d.addr+'">'+(tab===2?'Bid ':'')+price(d)+'</button>').join('')
 highlight(selected)
}
function highlight(i,b=false){
 const route=$('#route')
 if(tab!==2||i==null||!$('#p'+i))route.innerHTML=''
 else{
 let [x,y]=data[i].xy
 let path='M300 380 L'+(300+(x-300)*.45+(y-380)*.2)+' '+(380+(y-380)*.45-(x-300)*.2)+' L'+x+' '+y
 route.innerHTML='<svg viewBox="0 0 600 760" preserveAspectRatio="none"><path d="'+path+'" stroke="#ffc67a" stroke-dasharray="2 7" stroke-width="2.7" fill="none" stroke-linecap="round"/></svg>'
 }
 document.querySelectorAll('.hot').forEach(x=>x.classList.remove('hot'));$('#p'+i)?.classList.add('hot');if(b)$('#r'+i)?.classList.add('hot')}
function surprise(){
 if(!available.length)return
 if(!deck.length)deck=available.map(d=>d.id)
 let pool=deck.filter(i=>i!==selected)
 if(!pool.length)pool=deck
 selected=pool[Math.floor(Math.random()*pool.length)]
 deck=deck.filter(i=>i!==selected)
 resetMap();highlight(selected,true);details(selected)
 }
const papers=[dayChart(),null,nightChart()]
const tabs=['classes','studios','tonight']
function switchTab(i,write=true){
 if(write&&tab!==i)history.pushState(null,'','#'+tabs[i])
 if(tab===i){render();return}
 const entering=i===2
 const changed=entering||tab===2
 tab=i
 if(changed){
  $('#nightTheme').media=entering?'all':'not all'
  $('#paper').innerHTML=papers[entering?2:0]
  document.body.classList.toggle('dusk',entering)
 }
 clearAll()
}
function clearAll(){Object.keys(choice).forEach(k=>choice[k]=0);render();resetMap();$('#left').scrollTop=0}
function credits(){show('Your credits','<p>6 credits expire in 3 days. These are above your rollover limit.</p><p><b>'+cr(free())+' available · '+cr(6-free())+' held</b></p><p>Pending bids hold credits until you withdraw the bid or the studio decides. An unsuccessful bid releases the hold.</p><p class="hint">Prototype only. This balance and the bidding rules are simulated.</p><button class="primary" onclick="collection(true)">My bids</button>')}
function account(){show('New York City','<p>Demo location · Madison Square Park</p><p>Monday, December 14 · 5:15 PM ET</p><p>Studios, addresses, walking times, prices and offers are illustrative. No live bookings or bids.</p><button class="option" onclick="credits()">Credit balance →</button><button class="option" onclick="collection(true)">My bids →</button>')}
function collection(pending){let a=data.filter(d=>pending?bids[d.id]:saved.has(d.id));show(pending?'My bids':'Saved experiences',a.map(d=>'<button class="option" onclick="details('+d.id+',true)"><span>'+d.title+'<small>'+d.studio+' · '+time(d.start)+'</small></span>'+(pending?cr(bids[d.id])+' · Pending':'→')+'</button>').join('')||'<p>'+(pending?'You haven’t placed a bid yet.':'Tap a heart to save an experience.')+'</p>')}
function details(i,offer=tab===2){
 selected=i;highlight(i);let d=data[i],limit=free()+(bids[i]||0),[x,y]=d.xy;amount=bids[i]||d.min
 show((offer?'Bid on ':'')+d.title,photo(d)+'<p class="at"><strong>'+d.studio+'</strong><br>Tonight · '+time(d.start)+' · '+d.mins+' min · '+d.type+'</p><p>'+d.copy+'</p><a class="directions" href="https://www.google.com/maps/dir/?api=1&origin=Madison+Square+Park+Manhattan&destination='+encodeURIComponent(d.addr+', Manhattan, New York, NY')+'&travelmode=walking" target="_blank" rel="noopener">'+d.addr+', New York, NY · Directions <span>'+d.walk+' min walk</span></a><div class="mini">'+chart([x-200,y-69,400,138].join(' '),d.xy)+'</div>'+(offer?'<p>Usually '+cr(d.usual)+' · Bids close at '+time(d.start-30)+'</p>'+(limit>=d.min?'<div class="bidbox"><b>Your bid</b><div class="stepper"><button aria-label="Lower bid" onclick="adjust(-1)">−</button><span id="amount"></span><button aria-label="Raise bid" onclick="adjust(1)">+</button></div></div><button class="primary full" onclick="placeBid()">'+(bids[i]?'Update bid':'Place bid')+'</button>':'<p>Minimum bid is '+cr(d.min)+'. You have '+cr(limit)+' free.</p><button class="primary full" onclick="collection(true)">Manage pending bids</button>')+(bids[i]?'<button class="option" onclick="withdraw()">Withdraw pending bid</button>':'')+'<p class="hint">Demo only. A bid holds credits and does not guarantee a spot. Addresses and walking times are illustrative.</p>':'<p>Standard price · '+cr(d.usual)+'</p><button class="primary full" onclick="details('+i+',true)">See tonight’s bid offer</button><p class="hint">Illustrative address and class. Demo only.</p>'))
 if($('#amount'))adjust(0)
}
function adjust(n){let low=data[selected].min,high=free()+(bids[selected]||0);amount=Math.max(low,Math.min(high,amount+n));let a=$('#amount');a.textContent=cr(amount);a.previousElementSibling.disabled=amount<=low;a.nextElementSibling.disabled=amount>=high}
function placeBid(){let d=data[selected];bids[selected]=amount;render();show('Bid pending','<p><b>'+d.title+' · '+cr(amount)+'</b></p><p>'+d.studio+' · '+time(d.start)+'<br>'+d.addr+', New York, NY</p><p>Bids close at '+time(d.start-30)+'. Your spot is not confirmed.</p><p class="hint">Demo bid only. No studio has been contacted.</p><div class="foot"><button onclick="collection(true)">My bids</button><button class="primary" onclick="dialog.close()">Done</button></div>');celebrate()}
function withdraw(){delete bids[selected];render();collection(true)}
function swap(){document.body.classList.toggle('mapping');$('#switch').textContent=document.body.classList.contains('mapping')?'Show list':'Show map'}
let z=1,tx=0,ty=0,drag
const map=$('#map')
$('#paper').innerHTML=papers[0]
$('aside').insertAdjacentHTML('beforeend','<button class="maptitle" onclick="account()">'+icon('pin')+'New York City</button>')
function transform(){let x=map.clientWidth*(z-1)/2,y=map.clientHeight*(z-1)/2;tx=Math.max(-x,Math.min(x,tx));ty=Math.max(-y,Math.min(y,ty));$('#plane').style.transform='translate('+tx+'px,'+ty+'px) scale('+z+')';$('#plane').style.setProperty('--inv',1/z)}
function resetMap(){z=1;tx=ty=0;transform()}
function zoom(f){z=Math.max(1,Math.min(3,z*f));transform()}
map.onpointerdown=e=>{if(!e.target.closest('button')){drag=[e.clientX-tx,e.clientY-ty];map.setPointerCapture(e.pointerId)}}
map.onpointermove=e=>{if(drag){tx=e.clientX-drag[0];ty=e.clientY-drag[1];transform()}}
map.onpointerup=map.onpointercancel=()=>drag=null
function openTab(){
 const index=tabs.indexOf(location.hash.slice(1).toLowerCase())
 switchTab(index<0?2:index,false)
}
window.addEventListener('popstate',openTab)
openTab()

function celebrate(){
 for(let n=0;n<16;n++){
 const spark=document.createElement('span')
 spark.className='spark'
 spark.style.cssText='--tx:'+(Math.random()*340-170)+'px;--ty:'+(-12-Math.random()*78)+'px;animation-delay:'+Math.random()*.15+'s;background:'+['#ffbf74','#cbb2ff','#779bff'][n%3]
 dialog.append(spark);spark.onanimationend=()=>spark.remove()
 }
}
