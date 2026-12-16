let seed=23
const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
function sky(){
let s='<svg aria-hidden="true" viewBox="0 0 640 160" preserveAspectRatio="xMaxYMax slice"><defs><linearGradient id="fade"><stop stop-color="white" stop-opacity="0"/><stop offset=".4" stop-color="white"/></linearGradient><mask id="f"><rect width="640" height="160" fill="url(#fade)"/></mask></defs><g mask="url(#f)">'
for(let n=0;n<125;n++)s+='<circle cx="'+rnd()*640+'" cy="'+rnd()*117+'" r="'+(.4+rnd())+'" fill="white" opacity="'+(.25+rnd()*.7)+'"/>'
s+='<path d="M398 22a21 21 0 1 0 25 29 24 24 0 0 1-25-29" class="moon" fill="#ffefbf"/>'
for(let j=0;j<3;j++){
 let color=['#614399','#28235f','#0d102c'][j]
 s+='<g fill="'+color+'" opacity="'+[.45,.8,1][j]+'">'
 for(let x=0;x<650;){
 let w=12+Math.floor(rnd()*30),h=10+Math.floor(rnd()*(80-19*j)),y=160-h
 s+='<path d="M'+x+' 160v-'+h+'h'+w+'v'+h+'Z"/>'
 if(j)for(let k=x+4;k<x+w-3;k+=5)for(let l=y+5;l<160;l+=6)if(rnd()<.34)s+='<rect x="'+k+'" y="'+l+'" width="2" height="3" fill="'+(rnd()<.6?'#ffcd94':'#a8b7ff')+'" opacity=".8"/>'
 x+=w+1}
 if(j===1){s+='<path d="M478 160V93h6V63h5V51h5V41h4V17h2v24h4v10h5v12h5v30h6v67ZM570 160V84h5V63l10-25 10 25v21h5v76Z"/>'
 for(let x=490;x<510;x+=5)for(let y=68;y<130;y+=7)s+='<rect x="'+x+'" y="'+y+'" width="2" height="4" fill="#ffc795"/>'}
 s+='</g>'}
 return s+'</g></svg>'
}
document.querySelector('#hero').insertAdjacentHTML('beforeend',sky())
const lat=(a,st)=>[300+a*85*.923+(st-23)*27*.385,380+a*85*.385-(st-23)*27*.923]
function nightChart(view='0 0 600 760',marker){
let s='<svg viewBox="'+view+'" preserveAspectRatio="none"><rect x="-800" y="-800" width="2200" height="2300" fill="#171d37"/><g transform="translate(300 380) rotate(22.65)">'
for(let i=-9;i<10;i++)for(let j=-27;j<28;j++){
 let x=i*85,y=j*27
 s+='<rect x="'+(x+7)+'" y="'+(y+5)+'" width="71" height="17" rx="2" fill="'+(i%3?'#111831':'#151937')+'"/>'
}
for(let a=-5;a<6;a++)for(let b=-15;b<=15;b++){
 let x=a*85+7,y=b*27+5
 for(let k=0;k<6;k++){
 let width=8+Math.floor(rnd()*4)
 s+='<rect x="'+(x+12*k)+'" y="'+(y+1)+'" width="'+width+'" height="'+(10+Math.floor(rnd()*6))+'" rx="1" fill="'+(rnd()<.48?'#171f3b':'#1c2340')+'"/>'
 if(rnd()<.18)s+='<path d="M'+(x+12*k)+' '+(y+1)+'h'+(2+rnd()*3)+'" stroke="#ffbf8e" opacity=".34" stroke-width="1.5"/>'
 }}
 function path(d,width,col){s+='<path d="'+d+'" stroke="'+col+'" stroke-width="'+width+'" fill="none"/>'}
for(let j=-28;j<=28;j++)path('M-850 '+j*27+'h1700',[0,9,-11].includes(j)?10:4,[0,9,-11].includes(j)?'#3c4264':'#282f50')
for(let i=-9;i<=9;i++)path('M'+i*85+' -800v1600',9,'#303859')
path('M-220 -820L-90 -310L0 0L45 198L38 710',7,'#444a6b')
s+='<path d="M7 -6V-80H65V-6Z M29 170H80V236H29Z M-79 388H34V442H-79Z M176 9H215V46H176Z M-247 10H-180V48H-247Z" fill="#164449"/><path d="M7 -6L65 -80M7 -80L65 -6M29 170L80 236M80 170L29 236" stroke="#316766" stroke-width="2"/><path d="M-422 -900L-484 195L-420 640H-1000V-900ZM505 -900L444 -280L535 244L450 900H990V-900Z" fill="#080e22"/>'
function label(x,y,t,col='#939abd',size=11,rot=0){s+='<text x="'+x+'" y="'+y+'" transform="rotate('+rot+' '+x+' '+y+')" font-family="Arial" font-size="'+size+'" fill="'+col+'" text-anchor="middle" stroke="#131931" stroke-width="2.8" paint-order="stroke">'+t+'</text>'}
for(let j=-18;j<20;j+=3)for(let x of [-210,124])label(x,j*27+3,(x<0?'W ':'E ')+(23-j)+'th St'.replace('th',({1:'st',2:'nd',3:'rd'})[(23-j)%10]&&(!(23-j>=11&&23-j<=13))?({1:'st',2:'nd',3:'rd'})[(23-j)%10]:'th'))
for(let y of [-235,48,325])['9th Ave','8th Ave','7th Ave','6th Ave','5th Ave','Park Ave S','3rd Ave','2nd Ave','1st Ave'].forEach((a,i)=>label((i-4)*85+4,y,a,'#939abd',11,-90))
s+='</g>'
for(let [x,y,t] of [[115,222,'CHELSEA'],[312,165,'NOMAD'],[483,258,'KIPS BAY'],[223,451,'FLATIRON'],[460,510,'GRAMERCY'],[126,654,'GREENWICH VILLAGE'],[426,705,'EAST VILLAGE'],[404,65,'MIDTOWN SOUTH']])label(x,y,t,'#c3c6e2',13)
for(let [x,y,t] of [[351,351,'Madison Sq Park'],[269,592,'Union Square'],[138,733,'Washington Sq Park'],[155,105,'Penn Station'],[384,108,'Empire State Bldg']])label(x,y,t,y<150?'#b4a2ed':'#74dac1',12)
if(marker)s+='<circle cx="'+marker[0]+'" cy="'+marker[1]+'" r="13" fill="#ffb965" stroke="white" stroke-width="4"/>'
return s+'</svg>'
}

function dayChart(view='0 0 600 760',marker){
let s='<svg viewBox="'+view+'" preserveAspectRatio="none"><rect x="-800" y="-800" width="2200" height="2300" fill="#f1f0eb"/><g transform="translate(300 380) rotate(22.65)">'
for(let i=-9;i<10;i++)for(let j=-27;j<28;j++){
 let x=i*85,y=j*27
 s+='<rect x="'+(x+7)+'" y="'+(y+5)+'" width="71" height="17" rx="2" fill="'+(i%3?'#e7e6e2':'#efe8d9')+'"/>'
}
function path(d,width,col){s+='<path d="'+d+'" stroke="'+col+'" stroke-width="'+width+'" fill="none"/>'}
for(let j=-28;j<=28;j++)path('M-850 '+j*27+'h1700',[0,9,-11].includes(j)?12:6,'white')
for(let i=-9;i<=9;i++)path('M'+i*85+' -800v1600',12,'white')
path('M-220 -820L-90 -310L0 0L45 198L38 710',11,'#fff')
s+='<path d="M7 -6V-80H65V-6Z M29 170H80V236H29Z M-79 388H34V442H-79Z M176 9H215V46H176Z M-247 10H-180V48H-247Z" fill="#b9dfb1"/><path d="M7 -6L65 -80M7 -80L65 -6M29 170L80 236M80 170L29 236" stroke="white" stroke-width="2"/><path d="M-422 -900L-484 195L-420 640H-1000V-900ZM505 -900L444 -280L535 244L450 900H990V-900Z" fill="#a5d7f6"/>'
function label(x,y,t,col='#81868d',size=11,rot=0){s+='<text x="'+x+'" y="'+y+'" transform="rotate('+rot+' '+x+' '+y+')" font-family="Arial" font-size="'+size+'" fill="'+col+'" text-anchor="middle" stroke="#fff" stroke-width="2.8" paint-order="stroke">'+t+'</text>'}
for(let j=-18;j<20;j+=3)for(let x of [-210,124])label(x,j*27+3,(x<0?'W ':'E ')+(23-j)+'th St'.replace('th',({1:'st',2:'nd',3:'rd'})[(23-j)%10]&&(!(23-j>=11&&23-j<=13))?({1:'st',2:'nd',3:'rd'})[(23-j)%10]:'th'))
for(let y of [-235,48,325])['9th Ave','8th Ave','7th Ave','6th Ave','5th Ave','Park Ave S','3rd Ave','2nd Ave','1st Ave'].forEach((a,i)=>label((i-4)*85+4,y,a,'#85858a',11,-90))
s+='</g>'
for(let [x,y,t] of [[115,222,'CHELSEA'],[312,165,'NOMAD'],[483,258,'KIPS BAY'],[223,451,'FLATIRON'],[460,510,'GRAMERCY'],[126,654,'GREENWICH VILLAGE'],[426,705,'EAST VILLAGE'],[404,65,'MIDTOWN SOUTH']])label(x,y,t,'#626974',13)
for(let [x,y,t] of [[351,351,'Madison Sq Park'],[269,592,'Union Square'],[138,733,'Washington Sq Park'],[155,105,'Penn Station'],[384,108,'Empire State Bldg']])label(x,y,t,y<150?'#6576ad':'#24875c',12)
if(marker)s+='<circle cx="'+marker[0]+'" cy="'+marker[1]+'" r="13" fill="#05f" stroke="white" stroke-width="4"/>'
return s+'</svg>'
}

function chart(...args){return (tab===2?nightChart:dayChart)(...args)}
