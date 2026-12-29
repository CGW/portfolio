/* What Does a Poster Promise? — interactive pieces. Nothing here stores or sends anything. */
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const press = (group, btn) => group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));

/* ---------- hero mosaic ---------- */
{
  const picks = ['a-harbor-lights','b-long-quiet','c-paper-crowns','a-nightjar','b-understudy','c-meridian','b-kite-maker','a-second-shift','c-small-hours','b-salt-iron','a-meridian','c-winter-ledger'];
  if ($('heroGrid')) $('heroGrid').innerHTML = picks.map(p => `<img src="img/${p}.jpg" alt="" loading="eager" width="720" height="960">`).join('');
}

/* ---------- 1. wine shop ---------- */
{
  // Twelve fictional wines. Facts (name, grape, region, vintage, price, taste) never change.
  const W = [
    {name:'Château Lunel', grape:'Merlot blend', region:'Bordeaux', yr:2019, price:'€24', taste:'plum, cedar, firm', s:{bg:'#F4EBDA',ink:'#2B1D14',acc:'#8C1C13',glass:'#2E3A22',cap:'#7A1712',font:'classic',motif:'chateau'}},
    {name:'BLOCK 7', grape:'Syrah', region:'Barossa', yr:2021, price:'€19', taste:'blackberry, pepper, bold', s:{bg:'#151515',ink:'#F4F4F4',acc:'#E94B3C',glass:'#1C1C1C',cap:'#E94B3C',font:'grotesk',motif:'bars'}},
    {name:'Wren & Willow', grape:'Sauvignon Blanc', region:'Marlborough', yr:2023, price:'€15', taste:'lime, grass, bright', s:{bg:'#FBF7EF',ink:'#33415C',acc:'#6FA36A',glass:'#B8C99A',cap:'#33415C',font:'script',motif:'bird'}},
    {name:'Rocca Nera', grape:'Nebbiolo', region:'Piedmont', yr:2017, price:'€48', taste:'rose, tar, tannic', s:{bg:'#E8D4A6',ink:'#3B2A14',acc:'#1F5D3A',glass:'#2A2F1E',cap:'#1F5D3A',font:'slab',motif:'crest'}},
    {name:'sol / sal', grape:'Albariño', region:'Rías Baixas', yr:2023, price:'€17', taste:'peach, sea salt, crisp', s:{bg:'#F2E35B',ink:'#13355E',acc:'#13355E',glass:'#C9D9A0',cap:'#F2E35B',font:'grotesk',motif:'sun'}},
    {name:'Hollow Oak', grape:'Pinot Noir', region:'Willamette', yr:2020, price:'€32', taste:'cherry, earth, silky', s:{bg:'#D9CFC1',ink:'#2E2A26',acc:'#A2432E',glass:'#3A2E24',cap:'#2E2A26',font:'classic',motif:'tree'}},
    {name:'Kintsugi', grape:'Riesling', region:'Mosel', yr:2022, price:'€22', taste:'apricot, slate, off-dry', s:{bg:'#0F2A3A',ink:'#F3E6C4',acc:'#D4A84B',glass:'#9DB58A',cap:'#D4A84B',font:'classic',motif:'crack'}},
    {name:'Mama Lola', grape:'Garnacha', region:'Priorat', yr:2021, price:'€14', taste:'strawberry, spice, juicy', s:{bg:'#F08A6B',ink:'#2A1442',acc:'#FFF3D6',glass:'#2B1D2E',cap:'#2A1442',font:'script',motif:'flower'}},
    {name:'NORTH FACE OF THE HILL', grape:'Cabernet Franc', region:'Loire', yr:2020, price:'€21', taste:'raspberry, leaf, fresh', s:{bg:'#FFFFFF',ink:'#111111',acc:'#111111',glass:'#26301F',cap:'#111111',font:'grotesk',motif:'type'}},
    {name:'Vallée Douce', grape:'Chenin Blanc', region:'Vouvray', yr:2019, price:'€26', taste:'quince, honey, sweet', s:{bg:'#EFE3F2',ink:'#4D2B5C',acc:'#B07CC6',glass:'#C8BE86',cap:'#B07CC6',font:'script',motif:'hills'}},
    {name:'Cuvée 1898', grape:'Champagne blend', region:'Champagne', yr:2016, price:'€58', taste:'brioche, lemon, fine bubbles', s:{bg:'#111A2E',ink:'#E8D9A8',acc:'#E8D9A8',glass:'#1B2B1E',cap:'#E8D9A8',font:'classic',motif:'stars'}},
    {name:'Dusty Boots', grape:'Zinfandel', region:'Lodi', yr:2021, price:'€16', taste:'jam, vanilla, ripe', s:{bg:'#C9773E',ink:'#2A1A0E',acc:'#F7E7C6',glass:'#2B1A12',cap:'#2A1A0E',font:'slab',motif:'mesa'}}
  ];
  // Each bottle switches its discrete design features at its own point on the slider, so convergence is gradual.
  const thr = [0.22,0.48,0.31,0.62,0.18,0.55,0.4,0.27,0.7,0.36,0.58,0.45];
  const FONT = {classic:"'Newsreader',Georgia,serif", grotesk:"'Bricolage Grotesque',Arial,sans-serif", script:"'Newsreader',Georgia,serif", slab:"Rockwell,'Roboto Slab','Courier New',serif"};
  const FSTYLE = {classic:'normal', grotesk:'normal', script:'italic', slab:'normal'};
  const FWEIGHT = {classic:500, grotesk:800, script:400, slab:700};
  const hex = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
  const lum = h => { const [r,g,b]=hex(h).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4}); return .2126*r+.7152*g+.0722*b; };
  const contrast = (a,b) => { const x=lum(a),y=lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
  const mix = (a,b,t) => { const A=hex(a),B=hex(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); };
  const motif = (m, acc, ink) => ({
    chateau:`<path d="M30 78h40v-16l-6-6v-8h-4v4l-4-4-4 4v-4h-4v8l-6 6z M42 78v-8h6v8" fill="none" stroke="${acc}" stroke-width="1.6"/><path d="M26 80h48" stroke="${ink}" stroke-width="1"/>`,
    bars:`<rect x="30" y="50" width="8" height="30" fill="${acc}"/><rect x="42" y="58" width="8" height="22" fill="${ink}"/><rect x="54" y="44" width="8" height="36" fill="${acc}"/><rect x="66" y="62" width="4" height="18" fill="${ink}"/>`,
    bird:`<path d="M34 70c8-14 22-16 32-8-6 0-10 4-12 8 6-2 12 0 14 4-12-2-24 2-34-4z" fill="${acc}"/><circle cx="60" cy="62" r="1.4" fill="${ink}"/><path d="M28 78c14-4 30-4 44 0" stroke="${ink}" fill="none"/>`,
    crest:`<path d="M50 44l16 6v12c0 10-8 16-16 20-8-4-16-10-16-20V50z" fill="none" stroke="${acc}" stroke-width="2"/><path d="M50 52v22M42 62h16" stroke="${ink}" stroke-width="1.6"/>`,
    sun:`<circle cx="50" cy="62" r="13" fill="${acc}"/><path d="M26 80q12-8 24 0t24 0" stroke="${acc}" stroke-width="3" fill="none"/>`,
    tree:`<path d="M50 80V62" stroke="${ink}" stroke-width="2.4"/><circle cx="50" cy="56" r="14" fill="${acc}" opacity=".85"/><circle cx="41" cy="60" r="8" fill="${acc}"/><circle cx="59" cy="60" r="8" fill="${acc}"/>`,
    crack:`<path d="M30 52l14 8 -4 10 12 6 8-14 10 4" stroke="${acc}" stroke-width="2.2" fill="none"/><circle cx="50" cy="64" r="20" fill="none" stroke="${ink}" stroke-width=".8" opacity=".6"/>`,
    flower:`${[0,60,120,180,240,300].map(a=>`<ellipse cx="50" cy="52" rx="5" ry="11" fill="${acc}" transform="rotate(${a} 50 63)"/>`).join('')}<circle cx="50" cy="63" r="5" fill="${ink}"/>`,
    type:`<path d="M30 80h40" stroke="${ink}" stroke-width="1"/><path d="M30 46h40" stroke="${ink}" stroke-width="1"/>`,
    hills:`<path d="M24 80c8-16 18-20 26-12 8-14 20-14 26 12z" fill="${acc}" opacity=".85"/><circle cx="64" cy="50" r="4" fill="${ink}" opacity=".5"/>`,
    stars:`${[[38,52],[50,46],[62,54],[44,66],[58,70]].map(([x,y])=>`<path d="M${x} ${y-4}l1.2 2.8 3 .3-2.3 2 .7 3-2.6-1.6-2.6 1.6.7-3-2.3-2 3-.3z" fill="${acc}"/>`).join('')}`,
    mesa:`<path d="M24 80h52l-8-14h-8l-4-8H44l-4 8h-8z" fill="${acc}"/><circle cx="66" cy="48" r="5" fill="${ink}" opacity=".6"/>`
  })[m];
  const bottleSVG = (w, st) => {
    // Name sized to fit the label; two lines for long names.
    const words = w.name.split(' '), two = w.name.length > 13;
    const lines = two ? [words.slice(0, Math.ceil(words.length/2)).join(' '), words.slice(Math.ceil(words.length/2)).join(' ')] : [w.name];
    const longest = Math.max(...lines.map(l => l.length));
    const fs = Math.min(10, 50 / (longest * (st.font==='grotesk' ? 0.62 : 0.52)));
    const ny = st.motif==='type' ? 140 : 160;
    const name = lines.map((l,k) => `<text x="50" y="${ny + k*(fs+1.5)}" text-anchor="middle" font-family="${FONT[st.font]}" font-style="${FSTYLE[st.font]}" font-weight="${FWEIGHT[st.font]}" font-size="${fs.toFixed(1)}" fill="${st.ink}">${esc(l)}</text>`).join('');
    return `<svg viewBox="0 0 100 230" role="img" aria-label="${esc(w.name)}, ${esc(w.grape)}, ${esc(w.region)} ${w.yr}">
      <path d="M42 6h16v8c0 22 4 30 14 44 6 8 8 18 8 30v128c0 6-4 10-10 10H30c-6 0-10-4-10-10V88c0-12 2-22 8-30 10-14 14-22 14-44z" fill="${st.glass}"/>
      <rect x="41" y="4" width="18" height="34" rx="2" fill="${st.cap}"/>
      <path d="M30 70c6-8 9-14 10-26" stroke="#fff" stroke-opacity=".18" stroke-width="3" fill="none"/>
      <rect x="22" y="104" width="56" height="104" rx="3" fill="${st.bg}"/>
      <g transform="translate(14,${st.motif==='type'?70:74}) scale(.72)">${motif(st.motif, st.acc, st.ink)}</g>
      ${name}
      <text x="50" y="190" text-anchor="middle" font-family="'Bricolage Grotesque',Arial,sans-serif" font-size="6" font-weight="600" fill="${st.ink}">${esc(w.grape)}</text>
      <text x="50" y="199" text-anchor="middle" font-family="'Bricolage Grotesque',Arial,sans-serif" font-size="5.4" fill="${st.ink}" opacity=".8">${esc(w.region)} · ${w.yr}</text>
    </svg>`;
  };
  let chosen = -1, t = 0, showOrig = false;
  const styleAt = (i) => {
    const o = W[i].s; if (chosen < 0 || showOrig || i === chosen) return o;
    const p = W[chosen].s, k = Math.min(1, t * 1.05);
    const swap = t >= thr[i];
    const bg = mix(o.bg,p.bg,k); let ink = mix(o.ink,p.ink,k);
    if (contrast(ink,bg) < 4.5) ink = contrast('#141414',bg) > contrast('#F7F4EC',bg) ? '#141414' : '#F7F4EC';
    return {bg, ink, acc:mix(o.acc,p.acc,k), glass:mix(o.glass,p.glass,k), cap:mix(o.cap,p.cap,k),
      font: swap ? p.font : o.font, motif: t >= Math.min(.95, thr[i] + .2) ? p.motif : o.motif};
  };
  const shelf = $('shelf');
  shelf.innerHTML = W.map((w,i) => `<button class="bottle" role="radio" aria-checked="false" data-i="${i}" aria-label="${esc(w.name)}">${bottleSVG(w, w.s)}</button>`).join('');
  const draw = () => shelf.querySelectorAll('.bottle').forEach((b,i) => { b.innerHTML = bottleSVG(W[i], styleAt(i)); b.setAttribute('aria-checked', i === chosen ? 'true':'false'); });
  const detail = i => { const w = W[i]; $('wineDetail').textContent = `${w.name} · ${w.grape} · ${w.region} ${w.yr} · ${w.taste} · ${w.price}. These facts don't change with personalization.`; };
  shelf.addEventListener('click', e => {
    const b = e.target.closest('.bottle'); if (!b) return; const i = +b.dataset.i;
    if (chosen < 0 || t === 0) { chosen = i; $('pers').disabled = false; $('wOrig').disabled = false; $('wPers').disabled = false; $('persHint').textContent = `Now move the slider. Every label will drift toward ${W[i].name}'s look.`; }
    detail(i); draw();
  });
  shelf.addEventListener('keydown', e => {
    if (!/Arrow(Left|Right)/.test(e.key)) return; const bs=[...shelf.children]; const k=bs.indexOf(document.activeElement); if(k<0)return;
    e.preventDefault(); bs[(k+(e.key==='ArrowRight'?1:-1)+bs.length)%bs.length].focus();
  });
  $('pers').addEventListener('input', e => { t = e.target.value/100; $('persOut').textContent = e.target.value + '%'; showOrig = false; press($('wOrig').parentNode, $('wPers')); draw(); });
  $('wOrig').addEventListener('click', e => { showOrig = true; press(e.target.parentNode, e.target); draw(); });
  $('wPers').addEventListener('click', e => { showOrig = false; press(e.target.parentNode, e.target); draw(); });
}

/* ---------- 2. four promises ---------- */
{
  const F = [
    {img:'s-thriller', truth:'The farmhouse as the sisters arrive, the evening after the funeral.'},
    {img:'s-comedy', truth:'Dinner on the first night, when a story about their father sets them both off.'},
    {img:'s-mystery', truth:'The neighbour who keeps coming to the back door. He has a key.'},
    {img:'s-drama', truth:'Nora finds the photograph that explains why their father stopped writing to her.'}
  ];
  const kinds = ['Choose…','Family comedy','Psychological thriller','Emotional drama','Mystery','Horror','Romance'];
  const four = $('four');
  four.innerHTML = F.map((f,i) => `<div class="fcard"><div class="pimg"><img src="img/${f.img}.jpg" alt="Poster for film ${'ABCD'[i]}" width="720" height="960" loading="lazy"><span class="lbl">Film ${'ABCD'[i]}</span><span class="tt">Calder Road</span></div>
    <div class="body"><label class="note" for="k${i}">What kind of film is this?</label><select id="k${i}">${kinds.map(k=>`<option>${k}</option>`).join('')}</select>
    <p class="truth" hidden>${esc(f.truth)}</p></div></div>`).join('');
  $('revealFour').addEventListener('click', () => {
    four.classList.add('revealed');
    four.querySelectorAll('.truth').forEach(p => p.hidden = false);
    const picks = [...four.querySelectorAll('select')].map(s => s.selectedIndex ? s.value : null).filter(Boolean);
    const uniq = new Set(picks);
    $('fourYou').textContent = picks.length > 1 ? (uniq.size > 1 ? `You read one film as ${uniq.size} different kinds of film.` : `You read all ${picks.length} posters as the same kind of film.`) : '';
    $('fourReveal').hidden = false; $('revealFour').hidden = true;
    $('fourReveal').querySelector('h3').setAttribute('tabindex','-1'); $('fourReveal').querySelector('h3').focus();
  });
}

/* ---------- 4. twelve movies ---------- */
{
  const DESC = {
    a:'Every poster is a close-up of Teo Varga looking at you. Each one confirms the search. Together they all look alike.',
    b:'Every poster shows what separates its film from the other eleven: a place, a situation, a relationship. He appears only where that matters.',
    c:'Every poster tries to convey what watching the film feels like. Where he is a supporting player or a cameo, he is small or absent.'
  };
  const TASKS = [
    {q:'Find the film where he plays a reluctant detective', a:['second-shift']},
    {q:'Find something for a family evening', a:['kite-maker','paper-crowns']},
    {q:'Find the romantic comedy you vaguely remember', a:['harbor-lights']},
    {q:'Discover something unexpected from his career', a:['nightjar','understudy']},
    {q:'Find a film where he plays the central character', a:FILMS.filter(f=>f.role==='Lead').map(f=>f.id)}
  ];
  let sys = 'a', task = -1, opens = {a:0,b:0,c:0}, misses = {a:0,b:0,c:0}, solved = {a:0,b:0,c:0};
  const grid = $('grid12');
  const render = () => {
    grid.innerHTML = FILMS.map(f => `<div class="tile" data-id="${f.id}">
      <button class="pick" aria-label="Choose ${esc(f.title)}"><img src="img/${sys}-${f.id}.jpg" alt="" width="720" height="960" loading="lazy"><span class="ttl">${esc(f.title)}</span></button>
      <button class="info" aria-label="Details for ${esc(f.title)}">ⓘ</button></div>`).join('');
    $('sysDesc').textContent = DESC[sys];
  };
  const tally = () => $('tally').textContent = ['a','b','c'].map(s => `${s.toUpperCase()}: ${opens[s]} detail${opens[s]===1?'':'s'} opened, ${misses[s]} wrong pick${misses[s]===1?'':'s'}, ${solved[s]} solved`).join(' · ');
  $('taskBtns').innerHTML = TASKS.map((t,i) => `<button aria-pressed="${i===0}" data-t="${i}">${esc(t.q)}</button>`).join('');
  task = 0;
  const reveal = $('ppReveal');
  if (reveal) reveal.addEventListener('click', () => { if (task !== 0) { task = 0; press($('taskBtns'), $('taskBtns').querySelector('[data-t="0"]')); } const t = grid.querySelector('[data-id="second-shift"]'); grid.querySelectorAll('.tile').forEach(x => x.classList.remove('right','wrong')); t.classList.add('right'); $('ppAns').hidden = false; $('taskMsg').className='taskmsg ok'; $('taskMsg').textContent='Second Shift. Now switch between A and B and compare how easy it is to spot.'; });
  $('taskBtns').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; task = +b.dataset.t; press($('taskBtns'), b);
    grid.querySelectorAll('.tile').forEach(x => x.classList.remove('right','wrong'));
    $('taskMsg').className = 'taskmsg'; $('taskMsg').textContent = TASKS[task].q + '. Click a poster.';
  });
  grid.addEventListener('click', e => {
    const tile = e.target.closest('.tile'); if (!tile) return; const f = FILMS.find(x => x.id === tile.dataset.id);
    if (e.target.closest('.info')) {
      opens[sys]++; tally();
      const d = $('detail12'); d.hidden = false;
      d.innerHTML = `<b>${esc(f.title)}</b> (${f.year}) · ${esc(f.genre)} · ${esc(f.runtime)}<br>Teo Varga: ${esc(f.role.toLowerCase())}. ${esc(f.part)}.`;
      return;
    }
    if (task < 0) { $('taskMsg').textContent = 'Pick a task first.'; return; }
    const ok = TASKS[task].a.includes(f.id);
    tile.classList.add(ok ? 'right' : 'wrong'); ok ? solved[sys]++ : misses[sys]++; tally();
    $('taskMsg').className = 'taskmsg ' + (ok ? 'ok' : 'no');
    $('taskMsg').textContent = ok ? `Yes: ${f.title} (${f.genre.toLowerCase()}). Now try the same task under another system.` : `Not ${f.title}: it's a ${f.genre.toLowerCase()}. Try again, or open a title's details.`;
  });
  document.querySelector('#twelve .seg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; sys = b.dataset.sys; press(b.parentNode, b); render();
    if (!$('ppAns').hidden) grid.querySelector('[data-id="second-shift"]').classList.add('right');
    $('detail12').hidden = true; if (task >= 0) { $('taskMsg').className='taskmsg'; $('taskMsg').textContent = TASKS[task].q + '. Click a poster.'; }
  });
  render(); tally();
  const mx = 1.1;
  $('distinctBars').innerHTML = ['a','b','c'].map(s => [['colour','colour'],['layout','layout']].map(([k,l]) =>
    `<div class="row"><span>${s.toUpperCase()} · ${l}</span><span class="track"><span class="fill" style="width:${DISTINCT[s][k]/mx*100}%;background:${s==='a'?'var(--pink)':'var(--blue)'}"></span></span><span>${DISTINCT[s][k].toFixed(2)}</span></div>`).join('')).join('');
}

/* ---------- 5. survey chart ---------- */
{
  const S = [
    {name:'Parasite', rows:[['Main poster',3.43,'main'],['Leading actor (Song Kang-ho)',2.61,''],['Supporting actor: a cameo (Park Seo-joon)',2.13,'cameo'],['Sensual scene',2.20,'']], cap:'<b>Parasite.</b> 98.7% had seen the main poster. The three alternatives were made for the study.'},
    {name:'The Devil All the Time', rows:[['Main poster',2.54,'main'],['Leading actor',2.33,''],['Supporting actors, not famous',2.23,''],['Atmosphere and setting',2.50,'']], cap:'<b>The Devil All the Time.</b> 21.7% had seen the main poster. The main poster differed significantly only from the supporting-actor image.'}
  ];
  const draw = k => {
    const s = S[k];
    $('surveyChart').innerHTML = s.rows.map(([l,v,c]) => `<div class="row"><span>${esc(l)}</span><span class="track" role="img" aria-label="${esc(l)}: ${v.toFixed(2)} out of 4"><span class="fill ${c}" style="width:${(v-1)/3*100}%"></span></span><span>${v.toFixed(2)}</span></div>`).join('')
      + `<div class="axis"><span></span><span class="ticks"><span>1 · not at all</span><span>2</span><span>3</span><span>4 · very much</span></span><span></span></div>`;
    $('surveyCap').innerHTML = s.cap + ' Mean viewing intention, 152 respondents, four-point scale (Kim and Lee, 2021).';
  };
  document.querySelector('#survey .seg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; press(b.parentNode, b); draw(+b.dataset.film); });
  draw(0);
}

/* ---------- 6. Upworthy small multiples + histogram ---------- */
{
  const ci = (c,n) => { const p=c/n, se=Math.sqrt(p*(1-p)/n); return [100*p, 100*Math.max(0,p-1.96*se), 100*(p+1.96*se)]; };
  const draw = h => {
    $('smalls').innerHTML = UPW.tests.map(t => {
      const A = ci(t.c[2*h], t.n[2*h]), B = ci(t.c[2*h+1], t.n[2*h+1]);
      const top = Math.max(...UPW.tests.map(x => Math.max(...[0,1,2,3].map(j => ci(x.c[j],x.n[j])[2])))) ;
      const mx = Math.min(top, Math.max(A[2],B[2]) * 1.15);
      const y = v => 70 - v / mx * 62;
      const bar = (v,x,win) => `<rect x="${x}" y="${y(v[0])}" width="22" height="${70-y(v[0])}" rx="2" fill="${win?'var(--blue)':'#B9C0E8'}"/><path d="M${x+11} ${y(v[2])}V${y(v[1])}" stroke="var(--ink)" stroke-width="1"/>`;
      const label = `Test ending ${t.id.slice(-4)}, headline ${h+1}: image A ${A[0].toFixed(2)}%, image B ${B[0].toFixed(2)}%${t.rev?'; winner reverses between headlines':''}`;
      return `<div class="sm${t.rev?' rev':''}"><svg viewBox="0 0 70 80" role="img" aria-label="${label}">${bar(A,10,A[0]>=B[0])}${bar(B,38,B[0]>A[0])}<text x="21" y="79" font-size="7" text-anchor="middle" fill="var(--ink3)">A</text><text x="49" y="79" font-size="7" text-anchor="middle" fill="var(--ink3)">B</text></svg>
        <div class="cap"><span>…${t.id.slice(-4)}</span>${t.rev?'<span class="revtag">reversal</span>':''}</div></div>`;
    }).join('');
  };
  document.querySelector('#words .seg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; press(b.parentNode, b); draw(+b.dataset.h); });
  draw(0);
  // histogram of four-image ranges
  const H = UPW.rangeHist, bw = UPW.rangeBin, n = H.length, W = 640, Ht = 200, pad = 34, mxH = Math.max(...H);
  const x = v => pad + v / (n*bw) * (W - pad - 10), y = v => Ht - 26 - v / mxH * (Ht - 46);
  let s = `<svg viewBox="0 0 ${W} ${Ht}" role="img" aria-label="Histogram: most four-image tests have a best-minus-worst gap under one percentage point; median 0.59 versus about 0.39 expected from noise.">`;
  H.forEach((v,i) => s += `<rect x="${x(i*bw)+1}" y="${y(v)}" width="${x(bw)-pad-2}" height="${Ht-26-y(v)}" fill="var(--blue)" opacity=".8"/>`);
  for (let k = 0; k <= 4; k++) s += `<text x="${x(k)}" y="${Ht-8}" font-size="12" text-anchor="middle" fill="var(--ink3)">${k} pt</text>`;
  s += `<path d="M${x(0.389)} 14V${Ht-26}" stroke="var(--pink)" stroke-width="2" stroke-dasharray="5 4"/>`;
  s += `<path d="M${x(0.589)} 14V${Ht-26}" stroke="var(--ink)" stroke-width="2"/>`;
  s += `<text x="${W-12}" y="${y(mxH)+12}" font-size="12" text-anchor="end" fill="var(--ink3)">349 tests</text></svg>`;
  $('rangeHist').innerHTML = `<div class="histkey"><span><i></i>Observed median gap: 0.59 points</span><span><i class="n"></i>Median gap from noise alone: about 0.39</span></div>` + s;
}

/* ---------- 7. synopsis swap ---------- */
{
  const SYN = [
    ['Grief', 'After their father dies, two estranged sisters return to the farmhouse where they grew up, and find the letters he never sent.'],
    ['Comedy', 'Two sisters who can’t agree on anything have one week to clear out their late father’s farmhouse, his 400 jars of pickles, and a goat nobody mentioned.'],
    ['Suspense', 'Two sisters spend a week in their dead father’s isolated farmhouse. Every night, someone with a key lets themselves in.']
  ];
  const POS = [['Laughing','s-comedy'],['Photograph','s-drama'],['House','s-thriller'],['Doorway','s-mystery']];
  let si = 0, pi = 1, guess = -1;
  const kinds = ['Comedy','Drama','Thriller','Mystery','Hard to say'];
  $('synBtns').innerHTML = SYN.map((s,i) => `<button aria-pressed="${i===0}" data-s="${i}">${s[0]}</button>`).join('');
  $('posBtns').innerHTML = POS.map((p,i) => `<button aria-pressed="${i===1}" data-p="${i}">${p[0]}</button>`).join('');
  $('pairGuess').innerHTML = kinds.map((k,i) => `<button aria-pressed="false" data-k="${i}">${k}</button>`).join('');
  const seen = new Map();
  const upd = () => {
    $('synText').textContent = SYN[si][1];
    $('swapImg').src = `img/${POS[pi][1]}.jpg`; $('swapImg').alt = `Poster: ${POS[pi][0].toLowerCase()}`;
    guess = seen.has(si+'-'+pi) ? seen.get(si+'-'+pi) : -1;
    [...$('pairGuess').children].forEach((b,i) => b.setAttribute('aria-pressed', i===guess?'true':'false'));
    const vals = [...seen.values()]; const u = new Set(vals.map(v=>kinds[v]));
    $('pairNote').textContent = vals.length > 1 ? `Across ${vals.length} pairings of one film, you've read ${u.size} kind${u.size>1?'s':''} of film. Your readings stay on this page.` : 'Your reading stays on this page.';
  };
  $('synBtns').addEventListener('click', e => { const b=e.target.closest('button'); if(!b)return; si=+b.dataset.s; press($('synBtns'),b); upd(); });
  $('posBtns').addEventListener('click', e => { const b=e.target.closest('button'); if(!b)return; pi=+b.dataset.p; press($('posBtns'),b); upd(); });
  $('pairGuess').addEventListener('click', e => { const b=e.target.closest('button'); if(!b)return; seen.set(si+'-'+pi, +b.dataset.k); upd(); });
  upd();
}

/* ---------- stacked tables on phones ---------- */
document.querySelectorAll('table.stack').forEach(t => {
  const h = [...t.rows[0].cells].map(c => c.textContent);
  [...t.tBodies[0].rows].forEach(r => [...r.cells].forEach((c,i) => c.dataset.l = h[i] || ''));
});
}
