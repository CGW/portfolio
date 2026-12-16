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
const moods=['Slow it down','Bring the energy','Light & airy','Dark & rhythmic','Time to myself','Together','Build strength','Find my flow']
const axes=[0,2,3,1],alts=['Still, sunlit sea','A crashing wave at sunset','Sunlight through linen','Dancing in club lights','One swimmer in a pool','Friends running together']
const sceneNames=['Yoga','Boxing','Dance','Swimming','Climbing','Sound bath','Run club','Massage','Pickleball','Barre','HIIT','Meditation']
const sceneIds=[0,6,4,7,8,5,9,10,11,12,13,14]
const sceneAlts=['Stretch in a sunlit loft','Work out with a heavy bag','Dance with friends','Swim laps alone','Climb an indoor wall','Rest beside singing bowls','Run along the Hudson','Relax with a massage','Play doubles outside','Move at the barre','Try battle ropes','Meditate in a quiet room']
const options=['Clear my head','Break a sweat','Sunlit studio','Lose myself in music','Give me space','Meet people','Get stronger','Stretch it out']
const reasons=[['An easy pace','Sunlight and soft music','Room to focus on your breath','Long, fluid stretches'],['Fast intervals','Low lights and a heavy beat','Ride in sync with the group','Rhythmic cardio'],['Controlled movements','Natural light and quiet cues','Your own reformer','Core resistance work'],['Challenging sets','A bright, open loft','Individual stations','Heavy lifting']]
const state=[],saved=new Set(),booked=new Set(),modal=$('#modal')
let mode=1,step=0,expanded=false,allTime=0
const esc=w=>w.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const date=$('#date'),period=$('#period'),budget=$('#budget')
date.innerHTML=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((s,i)=>'<option>'+s+', Dec '+(14+i)+'</option>').join('')
for(const el of [date,period,budget])el.onchange=()=>{expanded=false;draw()}
$('#city').innerHTML=icon('pin')+'New York City'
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
function selectMode(n){mode=n;draw()}
function choose(i){
 if(mode===1){
  add({axis:5+step,label:sceneNames[i],id:sceneIds[i]})
  step=(step+1)%6;expanded=false;draw();return
 }
 let axis=axes[Math.floor(i/2)],sign=(i%2?1:-1)*(i>=6?-1:1)
 let label=mode===1?moods[i]:options[i]
 add({label,axis,sign})
 if(mode===1)step=(step+1)%6
 expanded=false;draw()
}
function add(t){let n=state.findIndex(h=>h.axis===t.axis);if(n>=0)state.splice(n,1);state.push(t)}
function clearPrefs(){state.length=0;round=0;step=0;expanded=false;draw()}
function typeIt(w){
 w=w.trim();if(!w)return
 const pairs=[[/slow|calm|gentle|tired|stress|unwind|relax|clear|easy|low impact|nothing intense|not intense|switch off|quiet|recover/i,/fast|intense|sweat|cardio|energ|power|burn|push/i],[/stretch|flow|flexib|loosen/i,/lift|strength|strong|weight|tone|muscle|core/i],[/light|bright|airy|soft|quiet|sun|no music/i,/loud|music|beat|dark|party/i],[/alone|solo|space|small|no crowd|myself|few people/i,/friend|group|meet|social|crowd/i]]
 const exact=[/yoga|nomad/i,/bike|spin|cycl|ride|williamsburg/i,/pilates|reformer|soho/i,/gym|barbell|heavy|dumbo|brooklyn/i,/dance/i,/sound bath/i,/box/i,/swim/i,/climb|boulder/i,/run/i,/massage/i,/pickle/i,/barre/i,/hiit|rope/i,/meditat/i].findIndex(x=>x.test(w))
 let used=false
 pairs.forEach(([a,b],axis)=>{let sign=a.test(w)?-1:b.test(w)?1:0;if(sign){used=true;add({axis,sign,label:moods[axes.indexOf(axis)*2+Number(axis===1?sign<0:sign>0)]})}})
 if(exact>=0){add({axis:4,exact,label:studios[exact].type});used=true}
 const cost=w.match(/(\d+)\s*credits?/i)
 if(cost){let n=Math.max(0,+cost[1]-(/under +[0-9]+ *credits?/i.test(w)?1:0));if(![...budget.options].some(o=>+o.value===n))budget.add(new Option(n+' or less',n));budget.value=n;used=true}
 const tm=[/any time/i,/morning|before work/i,/afternoon|lunch/i,/after work|evening|tonight|night/i].findIndex(r=>r.test(w))
 if(tm>=0){period.selectedIndex=tm;used=true}
 if(!used){$('#hint').textContent='Try a phrase like “quiet Pilates” or “high energy after work”.';return}
 expanded=false;draw()
}
let photos=location.hash==='#activities',round=0
const quotes=[
 ['I need my brain to go quiet.','I need to get this energy out.'],
 ['Give me sunlight and room to breathe.','I want to get lost in the music.'],
 ['I want an hour to myself.','I could use a little human connection.'],
 ['I want to feel strong again.','I want to shake off a day at my desk.']
]
const short=['Quiet my mind','Burn off energy','Light & space','Lost in music','Me time','Connection','Feel strong','Loosen up']
function quotePair(){
 const sides=quotes[round].map((q,i)=>'<button class="picture quote q'+(2*round+i)+'" onclick="quoteChoose('+i+')"><span class="words">“'+q+'”</span><span class="circle">'+icon('right')+'</span></button>').join('')
 return '<div class="pair">'+sides+'<span class="or">or</span></div><div class="controls"><div class="flex"><span class="dots">'+quotes.map((q,i)=>'<i class="'+(round===i?'now':'')+'"></i>').join('')+'</span>Which sounds more like you?</div><button onclick="round=(round+1)%4;draw()">Skip pair '+icon('right')+'</button></div>'
}
function quoteChoose(i){let n=2*round+i;add({axis:axes[round],sign:(i?1:-1)*(round===3?-1:1),label:short[n],original:quotes[round][i]});round=(round+1)%4;expanded=false;draw()}
window.onhashchange=()=>{photos=location.hash==='#activities';mode=1;clearPrefs()}
function draw(){
 offset=0
 const tones=[['#bde8ed','#ffdbc8'],['#ffdfae','#ebc6fc'],['#a8e8e4','#fad3dc'],['#fac2bd','#ffe3ae']][round]
 document.body.style.setProperty('--tone',tones[0]);document.body.style.setProperty('--warm',tones[1])
 $('.question').textContent=photos?'Which experience can you imagine yourself having?':'Choose the feeling. We’ll find the activity.'
 $('#compare').textContent=photos?'Try quotes instead':'Try activity photos instead'
 $('#compare').href=photos?'#quotes':'#activities'

 $('#experience').innerHTML=mode===1&&!photos?quotePair():mode===1?'<div class="pair">'+[2*step,2*step+1].map(n=>'<button class="picture" aria-label="'+sceneAlts[n]+'" onclick="choose('+n+')">'+image(n,true)+'<span class="circle">'+icon('right')+'</span></button>').join('')+'<span class="or">or</span></div><div class="controls"><div class="flex"><span class="dots">'+[0,1,2,3,4,5].map(n=>'<i class="'+(n===step?'now':'')+'"></i>').join('')+'</span>Choose a scene or skip ahead.</div><button onclick="step=(step+1)%6;draw()">Skip pair '+icon('right')+'</button></div>':mode===0?'<div class="other"><h3>What would feel good today?</h3><div class="options">'+options.map((w,i)=>'<button class="btn outline" onclick="choose('+i+')">'+w+'</button>').join('')+'</div></div>':'<div class="other"><h3>What would you like to do?</h3><form class="entry"><input aria-label="Describe your ideal class" placeholder="I need to clear my head after work…" maxlength="120"><button class="btn primary">Find classes</button></form><p id="hint" class="muted">Try “quiet Pilates” or “something energetic under 10 credits”.</p></div>'
 if(mode===2)$('.entry').onsubmit=e=>{e.preventDefault();typeIt($('input').value)}
 $('#trail').innerHTML=state.map((t,i)=>'<button class="chip" onclick="state.splice('+i+',1);draw()">'+esc(t.label)+icon('x')+'</button>').join('')+(state.length?'<button class="link" onclick="clearPrefs()">Start over</button>':'')
 results()
}
function slots(i){
 const p=period.selectedIndex
 return studios[i].slots.filter((s,k)=>{let h=parseInt(s)%12+(s.includes('PM')?12:0);return k!==(4+date.selectedIndex)%5&&(!p||p===(h<12?1:h<17?2:3))})
}
function score(i){return state.reduce((sum,t,n)=>{
 const v=studios[i].v
 const points=t.axis>4?(t.id===i?6:v.reduce((s,x,k)=>s+x*studios[t.id].v[k],0)/5):t.axis===4?(t.exact===i?14:0):v[t.axis]*t.sign*2
 return sum+points*Math.pow(.78,state.length-1-n)
},0)}
function why(i){
 const c=studios[i]
 if(state.some(t=>t.id===i))return c.type+' · You picked this'
 if(state.length){
 const features=[['Gentle pace','High energy'],['Fluid movement','Strength work'],['Quiet setting','Music & rhythm'],['Space to yourself','Group energy']]
 const match=state.slice().reverse().find(t=>t.axis<4&&c.v[t.axis]*t.sign>0)
 return c.type+' · '+(match?features[match.axis][Number(match.sign>0)]:c.teacher)
 }
 return c.type+' · '+c.teacher
}
const key=(i,n)=>i+'-'+date.selectedIndex+'-'+slots(i)[n]
let offset=0
const eligible=()=>studios.map((_,i)=>i).filter(i=>studios[i].cost<=+budget.value&&slots(i).length).sort((a,b)=>score(b)-score(a))
function browse(d){const n=eligible().length;if(!n)return;offset=(offset+n+d)%n;results()}
function results(){
 const ids=eligible();offset=offset<ids.length?offset:0
 $('#saved').innerHTML=icon('heart')+'<span>Saved'+(saved.size?' ('+saved.size+')':'')+'</span>'
 $('#previous').disabled=$('#next').disabled=ids.length<2
 if(!ids.length){$('#results').innerHTML='<div class="empty">No sessions fit. <button class="explain" onclick="filters()">Edit filters</button></div>';return}
 const i=ids[offset],c=studios[i],t=slots(i)
 $('#results').innerHTML='<div class="playing"><button class="studio" aria-label="View '+c.title+'" onclick="details('+i+')">'+image(i)+'</button><div class="copy"><div class="kicker">'+(state.length?(offset===0&&score(i)>0?'Your top match':'Explore more'):'Studio spotlight')+' &nbsp; '+(offset+1)+' / '+ids.length+'</div><button onclick="details('+i+')"><b>'+c.title+'</b></button><p>'+c.place+' · '+c.hood+' · '+c.mins+' min</p><button class="explain" onclick="explain('+i+')">'+(state.length?'Why this match?':'How it works')+'</button></div><div class="info"><strong>'+date.value+' · '+c.cost+' credits</strong><p>'+t[0]+(t.length>1?' + '+(t.length-1)+' more times':'')+'</p></div><div class="actions"><button aria-label="'+(saved.has(i)?'Unsave':'Save')+' class" class="circle '+(saved.has(i)?'saved':'')+'" onclick="save('+i+')">'+icon('heart')+'</button><button class="btn primary" onclick="details('+i+')">View times '+icon('right')+'</button></div></div>'
}
function about(){show('Behind the quotes','<p>Two people can love the same class for different reasons. One goes for the music. The other loves an hour without interruptions.</p><p>We wrote these prompts for the prototype by putting a feeling into everyday words. You might recognize “I need my brain to go quiet” before you know whether you want yoga, a massage or a long swim.</p><p>Each choice hints at pace, atmosphere, company or movement. We filter by day, time and credits, then rank the remaining sessions. Recent choices carry more weight. Remove a phrase to change your mix.</p><p class="note">Independent NYC prototype. The studios, images and schedules are illustrative. Reservations are simulated.</p>')}
function explain(i){
 if(!state.length)return about()
 let c=studios[i]
 const labels=[['a gentler pace','a higher pace'],['fluid movement','strength work'],['a softer atmosphere','a music-led room'],['individual space','a social setting']]
 const rows=state.slice().reverse().map(t=>{
 let yes=t.axis===4?t.exact===i:t.axis>4?t.id===i:c.v[t.axis]*t.sign>0
 const phrase=t.axis>=4?t.label:labels[t.axis][Number(t.sign>0)]
 return '<div class="quoteReason"><strong>“'+esc(t.original||t.label)+'”</strong><p class="muted">'+(yes?'Matches':'Less of a match for')+' '+esc(phrase)+'.</p></div>'
 }).join('')
 show('Why '+c.title+'?','<p>'+c.copy+'</p>'+rows+'<p class="note">These are guesses about today. Remove a phrase to change the ranking.</p><button class="link" onclick="about()">Behind the quotes</button>')
}
function filters(){$('#filterModal').showModal()}
$('#previous').innerHTML=icon('left');$('#next').innerHTML=icon('right')
document.addEventListener('keydown',e=>{if($('dialog[open]')||e.target.matches('input,select'))return;if(e.key==='ArrowRight')browse(1);if(e.key==='ArrowLeft')browse(-1)})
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
