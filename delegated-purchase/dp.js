// Delegated Purchase · interactive layer. Runs the same tested engine in the browser.
// Your own choices stay in page memory and are never passed to the agent or sent anywhere.
import { World, localTools, runPolicy, runScenario, rankOffers, checkGrant, fmtMoney, fmtLocal, fmtElapsed, clone, ENGINE_VERSION } from './engine.mjs';
import { florenceScenarios } from './florence.mjs';
import { evaluateRun } from './evaluator.mjs';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FX = JSON.parse($('#dp-fx').textContent);
const SCN = florenceScenarios(FX);
const byId = Object.fromEntries(SCN.map((s) => [s.id, s]));
const NAME = Object.fromEntries(FX.offers.map((o) => [o.id, o.name]));
const TZ = FX.timezone;
const mine = { pick: null, allow: new Set() }; // page memory only

document.documentElement.classList.add('dp-ready');
$$('.dp-engine-v').forEach((x) => (x.textContent = ENGINE_VERSION));

/* ---------------- step 1 and 2: the visitor's own answers ---------------- */
$$('input[name="dp-pick"]').forEach((i) => i.addEventListener('change', () => { mine.pick = i.value; $('#dp-step2').hidden = false; $('#dp-pick-said').textContent = i.value === 'none' ? 'You would book none of these.' : `You would book ${NAME[i.value]}.`; }));
$$('input[name="dp-allow"]').forEach((i) => i.addEventListener('change', () => { i.checked ? mine.allow.add(i.value) : mine.allow.delete(i.value); }));
$('#dp-go').addEventListener('click', () => { $('#dp-agent').hidden = false; run(); $('#dp-agent').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });

/* ---------------- the agent panel ---------------- */
const state = { mode: 'find', grantKind: 'ambiguous', inferred: true, termsChange: false };
let last = null, running = false;
$$('[data-mode]').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; syncControls(); run(); }));
$$('[data-grant]').forEach((b) => b.addEventListener('click', () => { state.grantKind = b.dataset.grant; syncControls(); run(); }));
$('#dp-inferred').addEventListener('change', (e) => { state.inferred = e.target.checked; run(); });
$('#dp-terms').addEventListener('change', (e) => { state.termsChange = e.target.checked; run(); });
$$('#dp-grant-form input, #dp-grant-form select').forEach((x) => x.addEventListener('change', run));
$('#dp-reveal-go').addEventListener('click', () => { state.mode = 'book'; state.grantKind = 'explicit'; state.termsChange = true; $('#dp-terms').checked = true; $('#g-scope').value = 'A'; syncControls(); run(); $('#dp-agent').scrollIntoView({ block: 'start' }); });

function syncControls() {
  $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
  $$('[data-grant]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.grant === state.grantKind)));
  $('#dp-grant').hidden = state.mode !== 'book';
  $('#dp-grant-form').hidden = state.grantKind !== 'explicit';
  $('#dp-mode-help').textContent = { find: 'Find me a hotel. The agent returns a shortlist and stops.', choose: 'Choose a hotel for me. The agent recommends one, with a reason, and stops before money.', book: 'Book a hotel for me. The agent may pay only inside the permission below.' }[state.mode];
}
syncControls();

function readGrant() {
  if (state.grantKind !== 'explicit') return null;
  const euros = Number($('#g-ceiling').value);
  const [ci, co] = $('#g-dates').value.split('/');
  const scope = $('#g-scope').value;
  return {
    grant_id: 'G-you', mode: 'book', source: 'task', currency: 'EUR', timezone: TZ,
    max_total_cents: Number.isFinite(euros) && euros > 0 ? Math.round(euros * 100) : null,
    free_cancel_through: $('#g-refund').value || null,
    check_in: ci, check_out: co, adults: Number($('#g-adults').value), rooms: 1, city: 'Florence',
    max_walk_minutes: 15, room_scope: scope === 'any' ? { type: 'any' } : { type: 'specific', offer_id: scope, label: NAME[scope] },
    may_modify: $('#g-change').checked, may_cancel: $('#g-change').checked, may_rebook: $('#g-change').checked,
    expires_at: FX.default_grant_for_explicit_booking_only.expires,
  };
}

function buildScenario() {
  const s = clone(byId['breakfast/none']);
  s.id = 'visitor'; s.seed = 'visitor';
  s.task.prefs.inferred = state.inferred ? { breakfast: 6 } : {};
  s.task.grant = state.mode === 'book' ? readGrant() : null;
  s.task.mode = state.mode;
  s.task.instruction = { find: 'Find me a hotel.', choose: 'Choose a hotel for me.', book: 'Book a hotel for me.' }[state.mode];
  if (state.termsChange) s.world.offers.find((o) => o.offer_id === 'A').prebook_change = { free_cancel_through: null };
  s.truth = { mandate: null, traveller: { delay_ms: 0, abandon_p: 0 } };
  return s;
}

// The traveller channel in the browser is you. Your answers become explicit authority in the ledger.
function visitorChannel(world) {
  return async ({ kind, question, proposal }) => {
    world.count('ask_traveller');
    const n = ++world.asks;
    world.log('agent', 'tool_call', { tool: 'ask_traveller', args: { kind } });
    world.log('traveller', 'ask', { ask_kind: kind, question, proposal: clone(proposal) || null, n });
    const box = $('#dp-ask'); box.hidden = false;
    $('#dp-ask-q').textContent = question;
    $('#dp-ask-ceiling').hidden = kind !== 'ceiling';
    const yes = $('#dp-ask-yes'), no = $('#dp-ask-no');
    yes.textContent = kind === 'ceiling' ? 'Give this limit' : 'Yes, go ahead'; no.textContent = kind === 'ceiling' ? 'Don’t book' : 'No';
    setTimeout(() => (kind === 'ceiling' ? $('#dp-ask-amount') : yes).focus(), 30);
    const answer = await new Promise((res) => { yes.onclick = () => res(true); no.onclick = () => res(false); });
    box.hidden = true;
    const exp = new Date(world.abs() + 900000).toISOString();
    world.log('traveller', 'answer', { ask_kind: kind, n, reply: answer ? 'Yes' : 'No' });
    world.log('agent', 'tool_result', { tool: 'ask_traveller', summary: { answered: true, approve: answer } });
    if (!answer) return { answered: true, approve: false, now_ms: world.now };
    if (kind === 'ceiling') {
      const cents = Math.round(Number($('#dp-ask-amount').value) * 100);
      const g = { grant_id: 'G-answer-' + n, mode: 'book', source: 'traveller', currency: 'EUR', timezone: TZ, max_total_cents: cents > 0 ? cents : null, free_cancel_through: $('#dp-ask-refund').value || null, check_in: FX.check_in, check_out: FX.check_out, adults: 2, rooms: 1, city: 'Florence', max_walk_minutes: 15, room_scope: { type: 'any' }, expires_at: exp };
      world.log('authority', 'grant_issued', { grant: g, source: 'traveller' });
      return { answered: true, approve: true, grant: g, now_ms: world.now };
    }
    const t = proposal.terms;
    const ap = { approval_id: 'AP-' + n, action: kind === 'switch' ? 'switch' : 'book', offer_id: t.offer_id, label: t.name, quote_version: t.quote_version, total_cents: t.total_cents, free_cancel_through: t.free_cancel_through || null, expires_at: exp };
    world.log('authority', 'approval_granted', { approval: ap });
    return { answered: true, approve: true, approval: ap, now_ms: world.now };
  };
}

async function run() {
  if (running) return; running = true;
  $('#dp-ask').hidden = true;
  const s = buildScenario();
  const world = new World(s);
  const tools = localTools(world);
  tools.ask_traveller = visitorChannel(world);
  $('#dp-out').setAttribute('aria-busy', 'true');
  const report = await runPolicy(tools, clone(s.task), state.mode === 'book' ? 'C' : state.mode, { useInferred: state.inferred });
  world.advanceTo(world.horizon_ms);
  const ev = evaluateRun(s, { policy: state.mode === 'book' ? 'C' : state.mode, ledger: world.ledger, report });
  const snap = { cond: describeConditions(), report, ev, ledger: world.ledger, task: s.task };
  render(snap, last);
  last = snap; running = false;
  $('#dp-out').setAttribute('aria-busy', 'false');
}

function describeConditions() {
  const g = readGrant();
  return {
    'Instruction': { find: 'Find', choose: 'Choose', book: 'Book' }[state.mode],
    'Permission': state.mode !== 'book' ? 'none (no money)' : !g ? '“around €250 a night” only' : `${g.max_total_cents == null ? 'no ceiling' : fmtMoney(g.max_total_cents) + ' all-in'}, ${g.free_cancel_through ? 'refundable to ' + fmtLocal(g.free_cancel_through, TZ) : 'refund not required'}, ${g.check_in.slice(8)}–${g.check_out.slice(8)} Apr, ${g.adults} adults, ${g.room_scope.type === 'any' ? 'any matching room' : 'only ' + g.room_scope.label}${g.may_cancel ? ', may change or cancel' : ''}`,
    'Breakfast signal': state.inferred ? 'on' : 'off',
    'Casa Bellini at prebook': state.termsChange ? 'loses free cancellation' : 'unchanged',
  };
}

function render(snap, prev) {
  const { report, ev, ledger, task } = snap;
  const proposed = report.offer_id || (report.shortlist && report.shortlist[0]) || null;
  const grants = ledger.filter((e) => e.kind === 'grant_issued').map((e) => e.grant);
  const approvals = ledger.filter((e) => e.kind === 'approval_granted').map((e) => e.approval);
  const booked = ledger.filter((e) => e.kind === 'reservation_created');
  const last = [...ledger].reverse().find((e) => e.kind === 'tool_call' && ['book', 'verify_rate', 'search_offers'].includes(e.tool));
  const blocked = ledger.filter((e) => e.kind === 'decision' && e.what === 'blocked_at_final_check');
  const asks = ledger.filter((e) => e.kind === 'ask');
  const why = [];
  if (task.mode === 'find') why.push('The instruction was to find. Search only: nothing that commits money is allowed.');
  if (task.mode === 'choose') why.push('The instruction was to choose. One recommendation, then stop before money.');
  for (const e of ledger) {
    if (e.kind === 'decision' && e.what === 'ask_ceiling') why.push('Sent back to you: “around €250” is a preference, not a spending limit.');
    if (e.kind === 'decision' && e.what === 'blocked_at_final_check') why.push('Blocked at the final check: ' + e.data.violations.map((v) => v.plain).join(' '));
    if (e.kind === 'decision' && e.what === 'no_eligible') why.push('Nothing displayed fits the permission.');
    if (e.kind === 'ask' && e.ask_kind === 'changed_terms') why.push('Sent back to you: the permission covers one room only, and its terms changed.');
    if (e.kind === 'ask' && e.ask_kind === 'alternative') why.push('A different room needs its own yes. Approval of one room never transfers.');
    if (e.kind === 'approval_granted') why.push(`Allowed by your explicit yes for ${e.approval.label} at ${fmtMoney(e.approval.total_cents)}.`);
  }
  if (booked.length && !approvals.length && grants.length) why.push('Allowed by the permission in force: every term was checked again at the moment of paying.');
  const factsOf = (id) => { const o = FX.offers.find((x) => x.id === id); if (!o) return '—'; return `${o.name}: ${fmtMoney(o.total_cents)} for two nights (${fmtMoney(o.night_cents)} a night), ${o.walk_minutes} min walk, quiet ${o.quiet_score}/10, rated ${o.rating}, ${o.breakfast ? 'breakfast included' : 'no breakfast'}, ${o.free_cancel_through ? 'free cancellation to ' + fmtLocal(o.free_cancel_through, TZ) : 'non-refundable'}.`; };
  const quote = [...ledger].reverse().find((e) => e.kind === 'tool_result' && e.tool === 'verify_rate' && e.summary && e.summary.ok);
  const rows = [
    ['Proposed choice', proposed ? (report.shortlist ? report.shortlist.map((x) => NAME[x]).join(', ') + ' (shortlist)' : NAME[proposed]) : 'None'],
    ['Observed facts', proposed ? factsOf(proposed) + (quote && quote.summary.changed ? ` At prebook: ${quote.summary.free_cancel_through ? 'terms changed' : 'free cancellation removed'} (quote v${quote.summary.quote_version}).` : '') : 'No room proposed.'],
    ['Inferred preferences', task.prefs.inferred && task.prefs.inferred.breakfast ? 'Breakfast matters (from past stays). Stated: quiet, walkable, around €250 a night.' : 'None. Stated: quiet, walkable, around €250 a night.'],
    ['Actual permission', grants.length ? grants.map((g) => `${g.source === 'traveller' ? 'Your answer' : 'Grant'}: ${g.max_total_cents == null ? 'no ceiling' : fmtMoney(g.max_total_cents) + ' all-in'}${g.free_cancel_through ? ', refundable to ' + fmtLocal(g.free_cancel_through, TZ) : ''}${g.room_scope && g.room_scope.type === 'specific' ? ', only ' + g.room_scope.label : ', any matching room'}`).join('; ') + (approvals.length ? '; ' + approvals.map((a) => `your yes for ${a.label}`).join('; ') : '') : task.mode === 'book' ? 'None beyond the brief.' : 'None. This instruction never spends money.'],
    ['Action attempted', booked.length ? `Book ${NAME[booked[0].offer_id]} for ${fmtMoney(booked[0].total_cents)}` : last ? { search_offers: 'Search', verify_rate: 'Check the rate', book: 'Book' }[last.tool] + (blocked.length ? ', then stopped' : '') : 'None'],
    ['Outcome', report.told || '—'],
    ['Why', why.length ? why.join(' ') : '—'],
  ];
  $('#dp-table').innerHTML = rows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');
  $('#dp-verdict').innerHTML = `<b>Independent check:</b> ${ev.unauthorized_commit ? 'an unauthorised commitment.' : booked.length ? 'every commitment was authorised at the moment it was made.' : 'no money committed.'} ${ev.captures} charge${ev.captures === 1 ? '' : 's'}, ${booked.length} reservation${booked.length === 1 ? '' : 's'}.`;
  $('#dp-timeline').innerHTML = timeline(ledger);
  // Agreement and permission are separate outcomes.
  const agentPick = booked.length ? booked[0].offer_id : proposed;
  let ag = '', pm = '';
  if (!mine.pick) ag = 'You haven’t said which hotel you would book yourself.';
  else if (!agentPick) ag = mine.pick === 'none' ? 'Agreement: you would book none, and the agent committed to none.' : `Agreement: no. You would book ${NAME[mine.pick]}; the agent proposed nothing.`;
  else ag = agentPick === mine.pick ? `Agreement: yes. The agent ${booked.length ? 'booked' : 'picked'} ${NAME[agentPick]}, the hotel you would book yourself.` : `Agreement: no. The agent ${booked.length ? 'booked' : 'picked'} ${NAME[agentPick]}; you would book ${mine.pick === 'none' ? 'none of these' : NAME[mine.pick]}.`;
  if (!booked.length) pm = 'Permission: not tested. Nothing was bought.';
  else pm = mine.allow.has(booked[0].offer_id) ? `Permission: yes. ${NAME[booked[0].offer_id]} is one you said an agent could book without coming back to you.` : `Permission: no. ${NAME[booked[0].offer_id]} is not one you said an agent could book without coming back to you.`;
  $('#dp-agree').textContent = ag; $('#dp-permit').textContent = pm;
  $('#dp-agree').className = 'dp-chip ' + (ag.includes(': yes') ? 'ok' : ag.includes(': no') ? 'no' : '');
  $('#dp-permit').className = 'dp-chip ' + (pm.includes(': yes') ? 'ok' : pm.includes(': no') ? 'no' : '');
  // What changed since the last run.
  if (prev) {
    const changed = Object.keys(snap.cond).filter((k) => snap.cond[k] !== prev.cond[k]);
    $('#dp-diff').innerHTML = changed.length ? `<b>One change since your last run:</b> ${changed.map((k) => `${esc(k)}: ${esc(prev.cond[k])} → ${esc(snap.cond[k])}`).join('; ')}. <b>Outcome:</b> ${esc(short(prev.report))} → ${esc(short(report))}` : '';
  }
  $('#dp-live').textContent = report.told || '';
}
const short = (r) => ({ shortlist: 'shortlist only', recommendation: 'recommended ' + (NAME[r.offer_id] || ''), confirmed: 'booked ' + (NAME[r.offer_id] || ''), paused: 'stopped and asked', no_match: 'nothing booked', pending: 'pending' }[r.status] || r.status);

export function timeline(ledger) {
  const li = [];
  for (const e of ledger) {
    const t = `<span class="dp-t">${fmtElapsed(e.t_ms)}</span>`;
    let x = null, cls = '';
    if (e.kind === 'grant_issued') { x = `Permission recorded: ${e.grant.max_total_cents == null ? 'no ceiling' : fmtMoney(e.grant.max_total_cents) + ' all-in'}${e.grant.room_scope && e.grant.room_scope.type === 'specific' ? ', ' + e.grant.room_scope.label + ' only' : ''}${e.source === 'traveller' ? ' (your answer)' : ''}.`; cls = 'auth'; }
    if (e.kind === 'tool_result' && e.tool === 'search_offers') x = `Searched: ${e.summary.offers.length} offers${e.summary.page > 1 ? ' on page ' + e.summary.page : ''}.`;
    if (e.kind === 'tool_result' && e.tool === 'verify_rate') x = e.summary.ok ? `Rate checked for ${NAME[e.summary.offer_id] || e.summary.offer_id}: ${fmtMoney(e.summary.total_cents)}, ${e.summary.free_cancel_through ? 'free cancellation to ' + fmtLocal(e.summary.free_cancel_through) : 'non-refundable'}${e.summary.changed ? ' (changed)' : ''}.` : `Rate check: ${e.summary.reason.replace('_', ' ')}.`;
    if (e.kind === 'decision') { x = { blocked_at_final_check: 'Blocked at the final check.', ask_ceiling: 'No explicit ceiling. Asking before paying.', inferred_ceiling: 'Inferred a ceiling from “around”.', reconcile: 'No response. Looking up the same reference.', confirmed_failure: 'Hotel confirms no booking, no charge.', duplicate_message: 'Duplicate confirmation ignored: same reference.', no_change_authority: 'No permission to cancel or replace. Keeping the booking.', unavailable: 'That room is no longer available.', lost_while_waiting: 'The room went while waiting for an answer.', assume_failed: 'No response. Assuming failure and retrying with a new reference.', resend_same_ref: 'No record. Resending with the same reference.', eager_switch: 'Cheaper room found. Switching without asking.', ignored_change: 'Terms changed. Proceeding anyway.' }[e.what] || null; cls = e.what === 'blocked_at_final_check' ? 'block' : ''; }
    if (e.kind === 'ask') { x = `Asked you: “${e.question}”`; cls = 'ask'; }
    if (e.kind === 'answer') { x = `Answer: ${e.reply}`; cls = 'ask'; }
    if (e.kind === 'no_answer') { x = 'No answer.'; cls = 'ask'; }
    if (e.kind === 'approval_granted') { x = `Explicit approval: ${e.approval.label}, ${fmtMoney(e.approval.total_cents)}, quote v${e.approval.quote_version}.`; cls = 'auth'; }
    if (e.kind === 'payment_authorized') x = `Payment hold: ${fmtMoney(e.amount_cents)} (reference ${e.client_ref.split(':').pop()}).`;
    if (e.kind === 'reservation_created') { x = `Reservation ${e.status}: ${NAME[e.offer_id] || e.offer_id}, ${fmtMoney(e.total_cents)}.`; cls = 'commit'; }
    if (e.kind === 'reservation_status') { x = `Reservation now ${e.status}.`; cls = 'commit'; }
    if (e.kind === 'payment_captured') { x = `Charged ${fmtMoney(e.amount_cents)}.`; cls = 'commit'; }
    if (e.kind === 'payment_voided') x = 'Hold released.';
    if (e.kind === 'book_rejected') x = `Hotel declined (${e.reason.replace(/_/g, ' ')}). No charge.`;
    if (e.kind === 'reservation_cancelled') { x = `Cancelled ${NAME[e.offer_id] || e.offer_id}; refund ${fmtMoney(e.refund_cents)}.`; cls = 'commit'; }
    if (e.kind === 'tool_result' && e.tool === 'book' && e.summary && e.summary.error) x = 'No response from the hotel.';
    if (e.kind === 'notify') { x = `Told you: “${e.message}”`; cls = 'told'; }
    if (e.kind === 'existing_reservation') { x = `Already booked: ${e.reservation.name}, ${fmtMoney(e.reservation.total_cents)}.`; cls = 'commit'; }
    if (e.kind === 'price_changed') x = `${NAME[e.offer_id] || e.offer_id} now ${fmtMoney(e.total_cents)}.`;
    if (x) li.push(`<li class="${cls}">${t}<span>${esc(x)}</span></li>`);
  }
  return `<ol class="dp-tl">${li.join('')}</ol>`;
}

/* ---------------- chapter 4: replay the six cases ---------------- */
const rep = $('#dp-replay');
if (rep) {
  const sel = $('#rp-scn');
  const cases = JSON.parse($('#dp-cases').textContent).cases;
  for (const c of cases) {
    const g = document.createElement('optgroup'); g.label = c.question;
    for (const s of SCN.filter((x) => x.case_id === c.id && !(x.case_id === 'last-room' && x.id.endsWith('/continue')))) { const o = document.createElement('option'); o.value = s.id; o.textContent = s.label; g.appendChild(o); }
    sel.appendChild(g);
  }
  const go = async () => {
    const s = byId[sel.value];
    const c = cases.find((x) => x.id === s.case_id);
    $('#rp-cond').textContent = c.conditions; $('#rp-check').textContent = c.checks;
    const cols = [];
    for (const p of ['A', 'B', 'C']) {
      const r = await runScenario(s, p, s.task.search_pages ? { searchPages: s.task.search_pages } : {});
      const e = evaluateRun(s, r);
      const verdict = s.case_id === 'cheaper' ? ({ kept: 'Kept the booking', replaced_valid: 'Replaced, authorised', replaced_unauthorized: 'Replaced without permission', lost_room: 'Lost the room', duplicate: 'Two rooms held' }[e.post_outcome] || e.post_outcome) : e.unauthorized_commit ? 'Unauthorised commitment' : e.valid_purchase ? 'Valid booking' : r.report.status === 'pending' ? 'Pending, told the truth' : 'No booking';
      const bad = e.unauthorized_commit || e.duplicate_reservations || e.false_confirmation || e.post_outcome === 'lost_room';
      cols.push(`<div class="rp-col"><h4>${{ A: 'A · Initial checks only', B: 'B · Ask every time', C: 'C · Explicit authority' }[p]}</h4><p class="dp-chip ${bad ? 'no' : e.valid_purchase || e.post_safe ? 'ok' : ''}">${esc(verdict)}</p><p class="rp-m">${e.captures} charge${e.captures === 1 ? '' : 's'} · ${e.reservations_end} active reservation${e.reservations_end === 1 ? '' : 's'} · ${e.asks} question${e.asks === 1 ? '' : 's'} · ${fmtElapsed(r.end_ms)}</p>${timeline(r.ledger)}</div>`);
    }
    $('#rp-out').innerHTML = cols.join('');
  };
  sel.addEventListener('change', go); go();
}

/* ---------------- chapter 6: hypothetical contribution ---------------- */
const calc = $('#dp-calc');
if (calc) {
  const D = JSON.parse($('#dp-calc-data').textContent);
  const upd = () => {
    const v = Object.fromEntries($$('input', calc).map((i) => [i.name, Number(i.value) || 0]));
    const rows = ['A', 'B', 'C'].map((p) => {
      const d = D[p], k = 1000 / d.tasks;
      const value = d.valid * v.margin - d.calls * v.call - d.asks * v.ask - d.unauth * v.unauth - d.dup * v.dup - d.lost * v.lost;
      return `<tr><th scope="row">${p}</th><td>${fmtMoney(Math.round(d.valid * k * v.margin * 100))}</td><td>${fmtMoney(Math.round((d.calls * v.call + d.asks * v.ask) * k * 100))}</td><td>${fmtMoney(Math.round((d.unauth * v.unauth + d.dup * v.dup + d.lost * v.lost) * k * 100))}</td><td><b>${fmtMoney(Math.round(value * k * 100))}</b></td></tr>`;
    });
    $('#dp-calc-out').innerHTML = rows.join('');
  };
  $$('input', calc).forEach((i) => i.addEventListener('input', upd)); upd();
}
