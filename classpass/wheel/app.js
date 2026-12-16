const $=s=>document.querySelector(s),icons={
pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
heart:'M12 21 3.5 12.5C-3 5.5 7-1 12 6c5-7 15-.5 8.5 6.5Z',
wave:'M2 7q2-3 5 0t5 0t5 0t5 0M2 12q2-3 5 0t5 0t5 0t5 0M2 17q2-3 5 0t5 0t5 0t5 0',
bolt:'M14 2 4 14h7l-1 8 10-13h-7z',right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',
next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',x:'M5 5l14 14M5 19 19 5',spark:'M10 2Q11 11 20 12Q11 13 10 22Q9 13 0 12Q9 11 10 2M20 0Q20 4 24 4Q20 4 20 8Q20 4 16 4Q20 4 20 0',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',skip:'M5 5l10 7-10 7zM19 5v14',undo:'M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
const studios=[
{place:'Solstice Yoga',hood:'NoMad',title:'Skyline Flow',type:'Vinyasa yoga',mins:60,stars:'4.9',reviews:412,cost:9,copy:'Slow down above the city. Move through a gentle flow as the light shifts over Manhattan.',teacher:'Maya Chen',note:'All levels welcome. Mats and blocks are included.',slots:['7:30 AM','12:15 PM','4:00 PM','6:30 PM','8:00 PM'],v:[-2,-2,-2,-1]},
{place:'Afterglow Cycle',hood:'Williamsburg',title:'Rhythm Ride',type:'Indoor cycling',mins:45,stars:'4.9',reviews:326,cost:11,copy:'Lights low, bass up. Ride the beat through sprints and climbs with a room full of energy.',teacher:'Alex Rivera',note:'Cycling shoes are included. Arrive 15 minutes early for bike setup.',slots:['8:00 AM','11:30 AM','5:15 PM','6:45 PM','8:30 PM'],v:[2,-1,2,2]},
{place:'Forma Studio',hood:'SoHo',title:'Reformer Sculpt',type:'Pilates',mins:50,stars:'4.8',reviews:287,cost:13,copy:'Small movements, deep focus. Find your balance on the reformer in a sunlit SoHo loft.',teacher:'Nina Ellis',note:'Beginner friendly. Bring grip socks or pick up a pair at the studio.',slots:['8:30 AM','10:15 AM','2:30 PM','5:30 PM','7:45 PM'],v:[-1,2,-1,-2]},
{place:'Bridge Works',hood:'DUMBO',title:'Brooklyn Strong',type:'Strength training',mins:55,stars:'4.9',reviews:214,cost:10,copy:'Lift with a view of the Manhattan Bridge. Your coach will help you find the right weight for every set.',teacher:'Jordan Bell',note:'Wear training shoes. All equipment is provided.',slots:['7:00 AM','12:30 PM','4:45 PM','6:00 PM','7:15 PM'],v:[2,2,1,-1]}]
Object.assign(icons,{image:'M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2ZM2 17l6-6 4 4 4-5 6 7M14 7a1 1 0 1 0 2 0 1 1 0 1 0-2 0',pick:'M3 6l2 2 4-5M12 6h9M3 16l2 2 4-5M12 16h9',type:'M4 5h16M12 5v15M8 20h8'})
studios[3].cost=8
studios.push({place:'Joy Moves',hood:'Chelsea',title:'Dance Party',type:'Dance cardio',mins:50,stars:'4.9',cost:8,copy:'Learn playful combinations with friends and finish with a roomful of dancers moving as one.',teacher:'Liv Santos',note:'All levels welcome. Bring sneakers and water.',slots:['9:30 AM','12:00 PM','4:30 PM','6:15 PM','7:45 PM']},{place:'Still Space',hood:'Tribeca',title:'Candlelit Sound Bath',type:'Meditation',mins:45,stars:'4.8',cost:7,copy:'Lie back in a candlelit room and listen to slow, resonant crystal bowls.',teacher:'Nora Lee',note:'Mats, blankets and bolsters are provided.',slots:['8:00 AM','1:15 PM','3:00 PM','6:45 PM','8:00 PM']})
studios[4].v=[1,-1,2,2];studios[5].v=[-2,-2,-1,-1]
const extra=[
['Heavy Bag Rounds','Corner Club','Flatiron','Boxing',45,10,'Ana Cruz','Fast combinations on your own bag, with short rests and coaching between rounds.',[2,1,1,-1]],
['Lap Swim','Pier Pool','Chelsea','Swimming',45,6,'Sam Kim','Pick a lane and swim at your own pace in a quiet indoor pool.',[0,-1,-2,-2]],
['First Ascent','Stone Yard','Gowanus','Bouldering',60,11,'Jo Taylor','Try a new route with a small group. Your instructor helps you find the next hold.',[1,2,0,1]],
['Hudson Run Club','West Side Miles','West Village','Running',45,5,'Kim Bell','An easy group run along the Hudson with a skyline view and time to chat.',[1,-1,-1,2]],
['Restorative Massage','Soft Landing','NoHo','Massage',50,18,'Dev Patel','A private session with warm towels, low lighting and pressure tailored to you.',[-2,-2,-2,-2]],
['Pickleball Social','East River Courts','Brooklyn Heights','Pickleball',60,9,'Cal Young','Meet a new partner for each round on an open-air court. Paddles included.',[1,0,0,2]],
['Barre Foundations','Studio Line','SoHo','Barre',50,10,'Lucy Hart','Move to the beat through controlled holds and small pulses at the barre.',[0,1,1,1]],
['Ropes & Rounds','The Foundry','Bushwick','HIIT',40,8,'Lee Stone','Switch between battle ropes and bodyweight intervals with a partner.',[2,2,2,1]],
['Morning Stillness','Breathing Room','Greenpoint','Meditation',30,5,'Cam Lake','Settle into a quiet, plant-filled loft for a guided breath meditation.',[-2,-1,-2,-1]]]
extra.forEach(([title,place,hood,type,mins,cost,teacher,copy,v],j)=>studios.push({title,place,hood,type,mins,cost,teacher,copy,v,stars:j%3?'4.9':'4.8',note:'Arrive ten minutes before the session starts.',slots:[['7:15 AM','12:00 PM','3:30 PM','6:15 PM','8:00 PM'],['8:30 AM','11:30 AM','2:15 PM','5:30 PM','7:45 PM'],['9:00 AM','1:00 PM','4:00 PM','7:00 PM','8:15 PM']][j%3]}))
function image(i,visual=false){
 let file='actions',n=i
 if(visual){file=i<6?'scenes':'more';n=i%6}
 else if(i>=9){file='more';n=i-9}
 else if(i>=6){file='scenes';n=[1,3,4][i-6]}
 let x=n%2?75:25,y=(Math.floor(n/2)+.5)*100/3
 return '<img src="../tonight/'+file+'.png" alt="" style="--x:-'+x+'%;--y:-'+y+'%;--ox:'+x+'%;--oy:'+y+'%">'
}
const rings=[
 ['Clear my head','Feel stronger','Let loose','Get energized','Find focus','Unwind','Try a skill','Connect','Recharge'],
 ['Slow flow','Steady','Build up','Fast','All out','Stillness','Intervals','Playful','Self-paced'],
 ['Sunlit','Open loft','Big beats','Low lights','Candlelit','Quiet','Outdoors','Industrial','Waterfront'],
 ['Small group','With friends','Big crowd','Coach-led','My own space','One on one','Partner up','Meet people','Move in sync']]
const profiles=[
 [[0,5],[0,1],[0,1],[0,8]],
 [[3,2],[3,4],[2,3],[2,3,8]],
 [[4,1],[1,0],[0,5],[0,3]],
 [[1,4],[2,4],[1,7],[3,4]],
 [[2,7],[7,3],[0,2],[1,2,8]],
 [[5,8],[5],[4,3],[4,0]],
 [[3,1],[6,4],[7,3],[3,4]],
 [[0,4],[8,1],[5],[4]],
 [[6,4],[2,8],[7],[0,3,1]],
 [[7,3],[1,2],[8,6],[1,7]],
 [[8,5],[5],[4,5],[5]],
 [[7,6],[7,6],[6,8],[6,7]],
 [[4,6],[0,1],[0,1],[8,3]],
 [[1,3],[4,6],[7,2],[6,3]],
 [[0,8],[5,0],[5,1],[4,0]]]
const names=['Mood','Pace','Setting','Company']
let angles=[0,0,0,0],pick=[0,0,0,0],expanded=false,latest=-1,drag=null,items=[],frame=0
const mod=n=>((n%9)+9)%9, saved=new Set(),booked=new Set(),modal=$('#modal'),date=$('#date'),period=$('#period'),budget=$('#budget')
date.innerHTML=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((s,i)=>'<option>'+s+', Dec '+(14+i)+'</option>').join('')
for(const el of [date,period,budget])el.onchange=()=>{expanded=false;results()}
$('#city').innerHTML=icon('pin')+'New York City'
$('#spin').innerHTML=icon('undo')+' Spin'
const svg=$('#wheel')
let W,H,R,S
function build(){
 W=svg.clientWidth;H=svg.clientHeight;R=W<600?Math.max(465,W*1.05):W*1.04;S=(H-89)/4
 const cx=W/2,cy=R+6
 let pt=(r,a)=>[cx+r*Math.sin(a),cy-r*Math.cos(a)].join(' ')
 let out=''
 for(let k=0;k<4;k++){
 let r=R-k*S,inner=r-S+2,mid=r-S/2,a=(W<600?Math.min(126,W*.37):Math.min(151,W*.172))/mid/2,b=a-.0015
 const d='M'+pt(r,-b)+' A'+r+' '+r+' 0 0 1 '+pt(r,b)+' L'+pt(inner,b)+' A'+inner+' '+inner+' 0 0 0 '+pt(inner,-b)+'Z'
 out+='<g data-k="'+k+'" role="slider" tabindex="0" aria-label="'+names[k]+'" aria-valuemin="0" aria-valuemax="8">'
 for(let i=-5;i<=5;i++)out+='<g data-slot="'+i+'" data-step="'+(2*a*180/Math.PI)+'"><path d="'+d+'"/><text x="'+cx+'" y="'+(cy-mid+1)+'" dominant-baseline="middle" text-anchor="middle"></text></g>'
 out+='</g>'
 }
 svg.innerHTML=out;items=[...svg.children];paint()
}
function paint(){
 items.forEach((g,k)=>{
 let base=Math.round(angles[k]),frac=angles[k]-base
 g.setAttribute('aria-valuenow',mod(base));g.setAttribute('aria-valuetext',rings[k][mod(base)])
 for(const cell of g.children){
 let i=Number(cell.dataset.slot),t=cell.lastChild,label=rings[k][mod(base+i)]
 cell.setAttribute('transform','rotate('+((i-frac)*Number(cell.dataset.step))+' '+(W/2)+' '+(R+6)+')')
 cell.classList.toggle('selected',i===0)
 if(t.textContent!==label)t.textContent=label
 }
 })
}
function settle(target,spin=false){
 cancelAnimationFrame(frame);const start=angles.slice(),t0=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:spin?920:340
 pick=target.map(mod);expanded=false
 function tick(t){
 let done=true
 angles=start.map((v,k)=>{let p=duration?Math.min(1,(t-t0)/(duration+(spin?70*k:0))):1;if(p<1)done=false;return v+(target[k]-v)*(1-(1-p)**3)})
 paint()
 if(!done)frame=requestAnimationFrame(tick)
 else{angles=pick.slice();paint();results()}
 }
 frame=requestAnimationFrame(tick)
}
function turn(k,n){let target=angles.map(Math.round);target[k]+=n;latest=k;settle(target)}
svg.onpointerdown=e=>{
 let g=e.target.closest('[data-k]'),c=e.target.closest('[data-slot]');if(!g||!c)return
 cancelAnimationFrame(frame);const k=+g.dataset.k;drag={k,x:e.clientX,from:angles[k],slot:+c.dataset.slot,moved:false};svg.setPointerCapture(e.pointerId)
}
svg.onpointermove=e=>{if(!drag)return;let dx=e.clientX-drag.x;if(Math.abs(dx)>5)drag.moved=true;if(drag.moved){angles[drag.k]=drag.from-dx/(W<600?105:158);paint()}}
svg.onpointerup=()=>{if(!drag)return;let {k,slot,moved}=drag;drag=null;turn(k,moved?0:slot)}
svg.onpointercancel=()=>{drag=null;settle(angles.map(Math.round))}
svg.onkeydown=e=>{if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();turn(+e.target.dataset.k,['ArrowRight','ArrowUp'].includes(e.key)?1:-1)}}
$('#spin').onclick=()=>{latest=-1;let pool=ranked().slice(1);let i=pool.length?pool[Math.floor(Math.random()*pool.length)]:(ranked()[0]??Math.floor(Math.random()*6));settle(profiles[i].map((p,k)=>{const a=Math.round(angles[k]);return a+9+mod(p[Math.floor(Math.random()*p.length)]-a)}),true)}
$('#reset').onclick=()=>{latest=-1;settle(angles.map(a=>9*Math.round(a/9)))}
new ResizeObserver(build).observe(svg)
function draw(){results()}
function score(i){return profiles[i].reduce((s,p,k)=>s+(p.includes(pick[k])?(k===latest?4:1)+(p[0]===pick[k]?.2:0):0),0)}
function ranked(){return studios.map((_,i)=>i).filter(i=>studios[i].cost<=+budget.value&&slots(i).length).sort((a,b)=>score(b)-score(a))}
function why(i){if(latest>=0&&!profiles[i][latest].includes(pick[latest]))return 'Alternative · '+studios[i].type;return profiles[i].map((p,k)=>p.includes(pick[k])?rings[k][pick[k]]:'').filter(Boolean).join(' · ')||'Alternative · '+studios[i].type}
function slots(i){
 const p=period.selectedIndex
 return studios[i].slots.filter((s,k)=>{let h=parseInt(s)%12+(s.includes('PM')?12:0);return k!==(4+date.selectedIndex)%5&&(!p||p===(h<12?1:h<17?2:3))})
}
const key=(i,n)=>i+"-"+date.selectedIndex+"-"+slots(i)[n]
function results(){
 $('#saved').innerHTML=icon('heart')+'<span>Saved'+(saved.size?' ('+saved.size+')':'')+'</span>'
 let ids=ranked()
 $('#heading').textContent='Your matches'
 const fits=ids.filter(i=>profiles[i].every((p,k)=>p.includes(pick[k]))).length
 const matched=latest<0?ids:ids.filter(i=>profiles[i][latest].includes(pick[latest]))
 $('#supply').textContent=ids.length+' available · '+(latest<0?'':matched.length+' for “'+rings[latest][pick[latest]]+'” · ')+fits+' matching all four'
 
 $('#results').innerHTML=ids.length?'<div class="cards">'+ids.slice(0,expanded?15:6).map((i,n)=>{
 const c=studios[i]
 return '<article style="animation-delay:'+n*30+'ms"><button class="studio" aria-label="View '+c.title+'" onclick="details('+i+')">'+image(i)+(n===0&&score(i)>0&&matched.length>0?'<span class="tag">'+(fits?'All four match':'Closest match')+'</span>':'')+'</button><button class="circle heart '+(saved.has(i)?'saved':'')+'" aria-label="'+(saved.has(i)?'Unsave ':'Save ')+c.title+'" onclick="save('+i+')">'+icon('heart')+'</button><div class="title"><button onclick="details('+i+')">'+c.title+'</button><span>★ '+c.stars+'</span></div><p>'+c.place+' · '+c.hood+'</p><p class="why">'+why(i)+'</p><div class="meta"><span>'+c.mins+' min</span><strong>'+c.cost+' credits</strong></div><div class="times">'+slots(i).map((s,k)=>'<button onclick="details('+i+','+k+')">'+(booked.has(key(i,k))?'✓ ':'')+s+'</button>').join('')+'</div></article>'
 }).join('')+'</div>'+(ids.length>6?'<div class="center"><button class="btn outline" onclick="expanded=!expanded;results()">'+(expanded?'Show fewer':'See all '+ids.length+' classes')+'</button></div>':''):'<div class="empty">No sessions fit these filters.<br><button class="btn outline" onclick="period.selectedIndex=budget.selectedIndex=0;draw()">Clear time and credit limits</button></div>'
}
function save(i){if(saved.has(i))saved.delete(i);else saved.add(i);results()}
function show(title,html){modal.innerHTML='<div class="meta"><h2>'+title+'</h2><button class="circle" aria-label="Close" onclick="modal.close()">'+icon('x')+'</button></div>'+html;if(!modal.open)modal.showModal()}
function details(i,n=0){
 const c=studios[i],times=slots(i)
 if(!times.length||c.cost>+budget.value){show(c.title,'<p>This class falls outside your filters.</p><button class="btn primary" onclick="period.selectedIndex=budget.selectedIndex=0;draw();details('+i+')">Clear filters and view</button>');return}
 let yes=booked.has(key(i,n))
 show(c.title,'<div class="studio">'+image(i)+'</div><strong>'+c.place+' · '+c.hood+'</strong><p>'+c.copy+'</p><p class="muted">'+c.type+' with '+c.teacher+' · '+c.mins+' min<br>'+c.note+'</p><strong>'+date.value+' · New York time</strong><div class="times">'+times.map((s,k)=>'<button class="'+(k===n?'chosen':'')+'" onclick="details('+i+','+k+')">'+s+'</button>').join('')+'</div><p>'+(yes?'Demo reservation confirmed for '+times[n]+'.':'Demo only. No credits will be charged.')+'</p><button class="btn primary" onclick="reserve('+i+','+n+')">'+(yes?'Cancel demo reservation':'Reserve · '+c.cost+' credits')+'</button>')
}
function reserve(i,n){const k=key(i,n);if(booked.has(k))booked.delete(k);else booked.add(k);results();details(i,n)}
$('#saved').onclick=()=>show('Saved classes',saved.size?[...saved].map(i=>'<button class="savedRow" onclick="details('+i+')">'+studios[i].title+' · '+studios[i].hood+'</button>').join(''):'<p>Tap the heart on a class to save it during this visit.</p>')
draw()
