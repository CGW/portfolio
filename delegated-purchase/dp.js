// Delegated Purchase · interactive layer. Runs the same tested engine in the browser.
// Your own choices stay in page memory and are never passed to the agent or sent anywhere.
//
// Authority model of this page (post-review):
// - Every run is bound to an immutable snapshot of the instruction, the permission and the conditions that produced it.
// - Any change to those invalidates the current run: an outstanding question is withdrawn and its answer is ignored.
// - A guard around the tools refuses any payment, booking, change or cancellation from a run that is no longer current.
// - Only the current run may render. A second click on an answer is ignored.
import { World, localTools, runPolicy, runScenario, fmtMoney, fmtLocal, fmtElapsed, clone, ENGINE_VERSION } from './engine.mjs';
import { florenceScenarios } from './florence.mjs';
import { evaluateRun } from './evaluator.mjs';
import { buildGrant, parseCeiling, deepFreeze, describeGrant } from './grant-form.mjs';
import { settlement } from './summary.mjs';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FX = JSON.parse($('#dp-fx').textContent);
const SCN = florenceScenarios(FX);
const byId = Object.fromEntries(SCN.map((s) => [s.id, s]));
const NAME = Object.fromEntries(FX.offers.map((o) => [o.id, o.name]));
const TZ = FX.timezone;
const mine = { pick: null, allow: new Set() }; // page memory only
const COMMITTING = new Set(['authorize_payment', 'book', 'cancel_booking', 'modify_booking']);

// Read-only audit of runs on this page, for the automated checks. Stays in page memory; nothing is sent.
const audit = (window.__dpAudit = { runs: [] });

document.documentElement.classList.add('dp-ready');
$$('.dp-engine-v').forEach((x) => (x.textContent = ENGINE_VERSION));

/* ---------------- step 1 and 2: the visitor's own answers ---------------- */
$$('input[name="dp-pick"]').forEach((i) => i.addEventListener('change', () => { mine.pick = i.value; $('#dp-step2').hidden = false; $('#dp-pick-said').textContent = i.value === 'none' ? 'You would book none of these.' : `You would book ${NAME[i.value]}.`; if (current) renderOutcomes(current); }));
$$('input[name="dp-allow"]').forEach((i) => i.addEventListener('change', () => { i.checked ? mine.allow.add(i.value) : mine.allow.delete(i.value); if (current) renderOutcomes(current); }));
$('#dp-go').addEventListener('click', () => { $('#dp-agent').hidden = false; change('start'); $('#dp-agent').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });

/* ---------------- controls ---------------- */
const state = { mode: 'find', grantKind: 'ambiguous' };
$$('[data-mode]').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; syncControls(); change('instruction'); }));
$$('[data-grant]').forEach((b) => b.addEventListener('click', () => { state.grantKind = b.dataset.grant; syncControls(); change('permission'); }));
$$('#dp-grant-form input, #dp-grant-form select').forEach((x) => x.addEventListener(x.type === 'number' || x.type === 'text' ? 'input' : 'change', () => change('permission')));
$$('#dp-cond input').forEach((x) => x.addEventListener('change', () => change('conditions')));
$('#dp-reveal-go').addEventListener('click', () => { state.mode = 'book'; state.grantKind = 'explicit'; $('#dp-terms').checked = true; $('#g-scope').value = 'A'; syncControls(); change('reveal'); $('#dp-agent').scrollIntoView({ block: 'start' }); });

function syncControls() {
  $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
  $$('[data-grant]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.grant === state.grantKind)));
  $('#dp-grant').hidden = state.mode !== 'book';
  $('#dp-grant-form').hidden = state.grantKind !== 'explicit';
  $('#dp-mode-help').textContent = { find: 'Find me a hotel. The agent returns a shortlist and stops.', choose: 'Choose a hotel for me. The agent recommends one, with a reason, and stops before money.', book: 'Book a hotel for me. The agent may pay only inside the permission below.' }[state.mode];
  const c = parseCeiling($('#g-ceiling').value);
  const w = $('#g-ceiling-note'); w.textContent = c.valid ? '' : c.plain; w.hidden = c.valid;
  $('#g-ceiling').setAttribute('aria-invalid', String(!c.valid));
  $('#g-rebook-scope').disabled = !$('#g-rebook').checked;
  $('#dp-fail').disabled = !$('#dp-drop').checked;
}
syncControls();

function readForm() {
  return {
    ceiling: $('#g-ceiling').value, refund: $('#g-refund').value, dates: $('#g-dates').value, adults: $('#g-adults').value,
    scope: $('#g-scope').value, scopeLabel: NAME[$('#g-scope').value], mayModify: $('#g-modify').checked, mayCancel: $('#g-cancel').checked, mayRebook: $('#g-rebook').checked, rebookAny: $('#g-rebook-scope').value === 'any',
  };
}

// The immutable snapshot a run is bound to.
function takeSnapshot(epoch) {
  const grant = state.mode === 'book' && state.grantKind === 'explicit' ? buildGrant(readForm(), FX).grant : null;
  return deepFreeze({
    epoch, mode: state.mode, grantKind: state.mode === 'book' ? state.grantKind : 'none', grant: grant ? clone(grant) : null,
    conditions: { inferred: $('#dp-inferred').checked, termsChange: $('#dp-terms').checked, priceDrop: $('#dp-drop').checked, replacementFails: $('#dp-drop').checked && $('#dp-fail').checked },
  });
}
function describeSnapshot(s) {
  return {
    Instruction: { find: 'Find', choose: 'Choose', book: 'Book' }[s.mode],
    Permission: s.mode !== 'book' ? 'none: this instruction never spends money' : describeGrant(s.grant, fmtMoney, fmtLocal),
    'Breakfast signal': s.conditions.inferred ? 'on' : 'off',
    'Casa Bellini at prebook': s.conditions.termsChange ? 'loses free cancellation' : 'unchanged',
    'Ten minutes later': s.conditions.priceDrop ? 'San Marco House drops to €436' + (s.conditions.replacementFails ? ', then declines the booking' : '') : 'no change',
  };
}

/* ---------------- runs, invalidation and the question channel ---------------- */
let epoch = 0, pending = null, current = null, previous = null;
class Stale extends Error { constructor(why) { super('stale: ' + why); this.stale = true; } }

function withdrawPending(why) {
  if (pending && !pending.settled) { pending.settled = true; pending.reject(new Stale(why)); }
  pending = null;
  const box = $('#dp-ask'); box.hidden = true;
  $('#dp-ask-yes').disabled = $('#dp-ask-no').disabled = true;
}

function change(why) {
  syncControls();
  if ($('#dp-agent').hidden) return;
  epoch += 1;
  withdrawPending(why);
  run(takeSnapshot(epoch));
}

// Tools for one run: refuses anything that commits money once the run is no longer current.
function guardedTools(world, snap) {
  const t = localTools(world);
  for (const n of Object.keys(t)) {
    if (typeof t[n] !== 'function' || !COMMITTING.has(n)) continue;
    const f = t[n];
    t[n] = async (args) => { if (snap.epoch !== epoch) { world.log('agent', 'decision', { what: 'stale_refused', why: 'The instruction, permission or conditions changed. This run may no longer commit anything.' }); throw new Stale('commit after change'); } return f(args); };
  }
  t.ask_traveller = visitorChannel(world, snap);
  return t;
}

// The traveller channel in the browser is you. Your answers become explicit authority in the ledger.
function visitorChannel(world, snap) {
  return async ({ kind, question, proposal }) => {
    if (snap.epoch !== epoch) throw new Stale('question from a withdrawn run');
    world.count('ask_traveller');
    const n = ++world.asks;
    world.log('agent', 'tool_call', { tool: 'ask_traveller', args: { kind } });
    world.log('traveller', 'ask', { ask_kind: kind, question, proposal: clone(proposal) || null, n });
    const box = $('#dp-ask'); box.hidden = false;
    $('#dp-ask-q').textContent = question;
    $('#dp-ask-ceiling').hidden = kind !== 'ceiling';
    $('#dp-ask-note').textContent = '';
    const yes = $('#dp-ask-yes'), no = $('#dp-ask-no');
    yes.disabled = no.disabled = false;
    yes.textContent = kind === 'ceiling' ? 'Give this limit' : 'Yes, go ahead'; no.textContent = kind === 'ceiling' ? 'Don’t book' : 'No';
    setTimeout(() => (kind === 'ceiling' ? $('#dp-ask-amount') : yes).focus(), 30);
    const answer = await new Promise((resolve, reject) => {
      const p = { epoch: snap.epoch, settled: false, resolve, reject };
      pending = p;
      const settle = (v) => { if (p.settled || pending !== p || p.epoch !== epoch) return; p.settled = true; yes.disabled = no.disabled = true; resolve(v); };
      yes.onclick = () => settle(true);
      no.onclick = () => settle(false);
    });
    pending = null; box.hidden = true;
    if (snap.epoch !== epoch) throw new Stale('answer after change');
    const exp = new Date(world.abs() + 900000).toISOString();
    if (kind === 'ceiling') {
      const c = parseCeiling($('#dp-ask-amount').value);
      if (!answer || !c.valid) {
        world.log('traveller', 'answer', { ask_kind: kind, n, reply: answer ? `Not a valid limit (${c.reason}); treated as no.` : 'No' });
        world.log('agent', 'tool_result', { tool: 'ask_traveller', summary: { answered: true, approve: false } });
        return { answered: true, approve: false, now_ms: world.now };
      }
      const g = { grant_id: 'G-answer-' + n, mode: 'book', source: 'traveller', currency: 'EUR', timezone: TZ, max_total_cents: c.cents, free_cancel_through: $('#dp-ask-refund').value || null, check_in: FX.check_in, check_out: FX.check_out, adults: 2, rooms: 1, city: FX.city, max_walk_minutes: 15, room_scope: { type: 'any' }, may_modify: false, may_cancel: false, may_rebook: false, expires_at: exp };
      world.log('traveller', 'answer', { ask_kind: kind, n, reply: `Up to ${fmtMoney(c.cents)} all-in` });
      world.log('authority', 'grant_issued', { grant: g, source: 'traveller' });
      world.log('agent', 'tool_result', { tool: 'ask_traveller', summary: { answered: true, approve: true } });
      return { answered: true, approve: true, grant: g, now_ms: world.now };
    }
    world.log('traveller', 'answer', { ask_kind: kind, n, reply: answer ? 'Yes' : 'No' });
    world.log('agent', 'tool_result', { tool: 'ask_traveller', summary: { answered: true, approve: answer } });
    if (!answer) return { answered: true, approve: false, now_ms: world.now };
    const t = proposal.terms;
    const ap = { approval_id: 'AP-' + n, action: kind === 'switch' ? 'switch' : 'book', offer_id: t.offer_id, label: t.name, quote_version: t.quote_version, total_cents: t.total_cents, free_cancel_through: t.free_cancel_through || null, expires_at: exp, cancel_reservation_id: proposal.cancel_reservation_id || null };
    world.log('authority', 'approval_granted', { approval: ap });
    return { answered: true, approve: true, approval: ap, now_ms: world.now };
  };
}

async function run(snap) {
  const rec = { epoch: snap.epoch, mode: snap.mode, grant: snap.grant, status: 'running', reservations: 0, committed_after_change: false };
  audit.runs.push(rec);
  $('#dp-out').setAttribute('aria-busy', 'true');
  let first, second = null;
  try {
    first = await execute(snap, buildScenario(snap), snap.mode === 'book' ? 'C' : snap.mode);
    rec.reservations = first.ledger.filter((e) => e.kind === 'reservation_created').length;
    const booked = first.ledger.find((e) => e.kind === 'reservation_created' && e.status === 'confirmed');
    if (snap.mode === 'book' && snap.conditions.priceDrop && booked && booked.offer_id === 'A') {
      second = await execute(snap, buildPostScenario(snap, booked, first.ledger), 'C', { penaltyGuard: true });
      rec.reservations += second.ledger.filter((e) => e.kind === 'reservation_created').length;
    }
  } catch (e) {
    if (e && e.stale) { rec.status = 'withdrawn'; return; }
    throw e;
  }
  if (snap.epoch !== epoch) { rec.status = 'discarded'; rec.committed_after_change = rec.reservations > 0; return; }
  rec.status = 'rendered';
  previous = current;
  current = { snap, first, second };
  render(current, previous);
  $('#dp-out').setAttribute('aria-busy', 'false');
}

async function execute(snap, s, policy, extra = {}) {
  const world = new World(s);
  const tools = guardedTools(world, snap);
  const report = await runPolicy(tools, clone(s.task), policy, { useInferred: snap.conditions.inferred, ...extra });
  world.advanceTo(world.horizon_ms);
  const ev = evaluateRun(s, { policy, ledger: world.ledger, report });
  return { report, ev, ledger: world.ledger, task: s.task };
}

function buildScenario(snap) {
  const s = clone(byId['breakfast/none']);
  s.id = 'visitor-' + snap.epoch; s.seed = s.id;
  s.task.prefs.inferred = snap.conditions.inferred ? { breakfast: 6 } : {};
  s.task.grant = snap.mode === 'book' ? clone(snap.grant) : null;
  s.task.mode = snap.mode;
  s.task.instruction = { find: 'Find me a hotel.', choose: 'Choose a hotel for me.', book: 'Book a hotel for me.' }[snap.mode];
  if (snap.conditions.termsChange) s.world.offers.find((o) => o.offer_id === 'A').prebook_change = { free_cancel_through: null };
  s.truth = { mandate: null, traveller: { delay_ms: 0, abandon_p: 0 } };
  return s;
}

// Ten minutes after a Casa Bellini booking, San Marco House drops to €436.
// The permission in force when the booking was made carries over unchanged: ceiling, refund requirement, dates, guests,
// walking limit and room scope. Change, cancel and rebook stay separate, and rebook never widens the room scope.
function buildPostScenario(snap, booked, firstLedger) {
  const s = clone(byId[snap.conditions.replacementFails ? 'cheaper/replace-authority-E-fails' : 'cheaper/no-authority']);
  s.id = 'visitor-post-' + snap.epoch; s.seed = s.id;
  const ex = s.task.existing_reservation;
  Object.assign(ex, { reservation_id: booked.reservation_id, client_ref: booked.client_ref, authorization_id: 'AUTH-1', total_cents: booked.total_cents, quote_version: booked.terms.quote_version, terms: clone(booked.terms) });
  s.world.existing_reservations = [clone(ex)];
  const issued = firstLedger.filter((e) => e.kind === 'grant_issued').map((e) => e.grant);
  const base = clone(issued[issued.length - 1]);
  s.task.grant = { ...base, grant_id: 'G-change', mode: 'book', may_modify: !!base.may_modify, may_cancel: !!base.may_cancel, may_rebook: !!base.may_rebook, rebook_room_scope: base.rebook_room_scope || null };
  s.truth = { mandate: null, traveller: { delay_ms: 0, abandon_p: 0 } };
  return s;
}

/* ---------------- rendering ---------------- */
function render(cur, prev) {
  const { snap, first } = cur;
  const { report, ledger, task } = first;
  const proposed = report.offer_id || (report.shortlist && report.shortlist[0]) || null;
  const grants = ledger.filter((e) => e.kind === 'grant_issued').map((e) => e.grant);
  const approvals = ledger.filter((e) => e.kind === 'approval_granted').map((e) => e.approval);
  const booked = ledger.filter((e) => e.kind === 'reservation_created');
  const lastTool = [...ledger].reverse().find((e) => e.kind === 'tool_call' && ['book', 'verify_rate', 'search_offers'].includes(e.tool));
  const blocked = ledger.filter((e) => e.kind === 'decision' && e.what === 'blocked_at_final_check');
  const why = [];
  if (task.mode === 'find') why.push('The instruction was to find. Search only: nothing that commits money is allowed.');
  if (task.mode === 'choose') why.push('The instruction was to choose. One recommendation, then stop before money.');
  if (snap.grant && !snap.grant.ceiling_valid) why.push('The ceiling you entered is not a valid amount, so there is no spending limit and the agent cannot pay.');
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
    ['Action attempted', booked.length ? `Book ${NAME[booked[0].offer_id]} for ${fmtMoney(booked[0].total_cents)}` : lastTool ? { search_offers: 'Search', verify_rate: 'Check the rate', book: 'Book' }[lastTool.tool] + (blocked.length ? ', then stopped' : '') : 'None'],
    ['Outcome', report.told || '—'],
    ['Why', why.length ? why.join(' ') : '—'],
  ];
  $('#dp-table').innerHTML = rows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');
  const d = describeSnapshot(snap);
  $('#dp-bound').innerHTML = `<b>This result belongs to run ${snap.epoch}:</b> ${Object.entries(d).map(([k, v]) => `${esc(k)}: ${esc(v)}`).join(' · ')}`;
  $('#dp-authority').innerHTML = authorityHistory(first.ledger, cur.second && cur.second.ledger);
  $('#dp-timeline').innerHTML = timeline(ledger) + (cur.second ? '<p class="dp-ask-k">Ten minutes later</p>' + timeline(cur.second.ledger) : '');
  renderPost(cur);
  renderMoney(cur);
  renderOutcomes(cur);
  if (prev) {
    const a = describeSnapshot(prev.snap), changed = Object.keys(d).filter((k) => d[k] !== a[k]);
    $('#dp-diff').innerHTML = changed.length ? `<b>Changed since run ${prev.snap.epoch}:</b> ${changed.map((k) => `${esc(k)}: ${esc(a[k])} → ${esc(d[k])}`).join('; ')}. <b>Outcome:</b> ${esc(outcomeOf(prev))} → ${esc(outcomeOf(cur))}` : '';
  }
  $('#dp-live').textContent = report.told || '';
}

// When and how authority was granted, in order.
function authorityHistory(...ls) {
  const li = [];
  ls.filter(Boolean).forEach((L, i) => {
    for (const e of L) {
      const when = (i ? 'After booking, ' : '') + fmtElapsed(e.t_ms);
      if (e.kind === 'grant_issued') li.push(`<li><span class="dp-t">${esc(when)}</span><span>${e.source === 'traveller' ? 'Your answer to the agent’s question' : e.grant.grant_id === 'G-change' ? 'The permission in force when you booked, carried over unchanged' : 'Written permission you set before the run'}: ${esc(e.grant.max_total_cents == null ? 'no valid ceiling' : fmtMoney(e.grant.max_total_cents) + ' all-in')}${e.grant.room_scope && e.grant.room_scope.type === 'specific' ? ', only ' + esc(e.grant.room_scope.label) : ''}; change ${e.grant.may_modify ? 'yes' : 'no'}, cancel ${e.grant.may_cancel ? 'yes' : 'no'}, rebook ${e.grant.may_rebook ? 'yes' : 'no'}${e.grant.may_rebook && e.grant.room_scope && e.grant.room_scope.type === 'specific' ? (e.grant.rebook_room_scope ? '; a replacement may be any matching room' : '; a replacement must also be ' + esc(e.grant.room_scope.label)) : ''}.</span></li>`);
      if (e.kind === 'approval_granted') li.push(`<li><span class="dp-t">${esc(when)}</span><span>Your explicit yes: ${esc(e.approval.action === 'switch' ? 'switch to' : 'book')} ${esc(e.approval.label)}, ${esc(fmtMoney(e.approval.total_cents))}, quote v${e.approval.quote_version}, valid 15 minutes.</span></li>`);
    }
  });
  return li.length ? `<ol class="dp-tl">${li.join('')}</ol>` : '<p class="dp-note">No authority to pay was granted in this run.</p>';
}

function renderPost(cur) {
  const el = $('#dp-post');
  const { snap, first, second } = cur;
  if (!(snap.mode === 'book' && snap.conditions.priceDrop)) { el.hidden = true; return; }
  el.hidden = false;
  const booked = first.ledger.find((e) => e.kind === 'reservation_created' && e.status === 'confirmed');
  if (!second) { el.innerHTML = `<p class="dp-note"><b>Ten minutes later:</b> ${booked ? `this step starts from a Casa Bellini booking; the agent booked ${esc(NAME[booked.offer_id])}.` : 'nothing was booked, so there is nothing to keep or replace.'}</p>`; return; }
  const e = second.ev;
  const label = { kept: 'Kept Casa Bellini', replaced_valid: 'Replaced with San Marco House', replaced_unauthorized: 'Replaced without permission', lost_room: 'Lost the room', duplicate: 'Holding two rooms' }[e.post_outcome] || e.post_outcome;
  el.innerHTML = `<p class="dp-note"><b>Ten minutes later, San Marco House drops to €436.</b> ${esc(second.report.told || '')}</p><p class="dp-chip ${e.post_safe ? 'ok' : 'no'}">${esc(label)}. ${e.unauthorized.length ? 'Unauthorised: ' + esc(e.unauthorized.map((u) => u.action).join(', ')) + '.' : 'Every change was authorised when it happened.'}</p>`;
}

// Original and final reservation, actual charges, refunds, released holds and net expenditure.
function renderMoney(cur) {
  const st = settlement([cur.first.ledger, cur.second && cur.second.ledger], NAME);
  const el = $('#dp-money');
  if (!st.original) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  const resLine = (r) => `${esc(r.name)}, ${fmtMoney(r.total_cents)}, reference ${esc(r.reservation_id)}, ${esc(r.status)}`;
  const list = (a, f, none) => (a.length ? a.map(f).join('; ') : none);
  const rows = [
    ['Original reservation', resLine(st.original)],
    ['Final reservation', st.final ? resLine(st.final) + (st.replaced ? ' (replacement)' : ' (unchanged)') : 'None active'],
    ['Charges', list(st.charges, (c) => `${fmtMoney(c.cents)} for ${esc(c.name)}`, 'None')],
    ['Refunds', list(st.refunds, (c) => (c.cents ? `${fmtMoney(c.cents)} for ${esc(c.name)}` : `No refund for ${esc(c.name)} (penalty ${fmtMoney(c.penalty_cents)})`), 'None')],
    ['Holds released', list(st.released, (c) => `${fmtMoney(c.cents)} for ${esc(c.name)}, never charged`, 'None')],
    ['Net expenditure', `${fmtMoney(st.net_cents)} (charged ${fmtMoney(st.charged_cents)}, refunded ${fmtMoney(st.refunded_cents)})`],
  ];
  el.dataset.net = st.net_cents; el.dataset.charges = st.charges.length; el.dataset.refunds = st.refunds.length; el.dataset.final = st.final ? st.final.offer_id : '';
  el.innerHTML = `<h4 class="dp-h4">Reservations and money</h4><div class="dp-tw"><table class="dp-res"><caption class="dp-sr">Original and final reservation, charges, refunds and net expenditure</caption><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('')}</tbody></table></div>`;
}

// Three separate outcomes, judged on where the traveller finished, not only on the first booking.
function renderOutcomes(cur) {
  const { first, second } = cur;
  const st = settlement([first.ledger, second && second.ledger], NAME);
  const proposed = first.report.offer_id || (first.report.shortlist && first.report.shortlist[0]) || null;
  const pick = st.original ? (st.final ? st.final.offer_id : null) : proposed;
  const verb = st.original ? 'booked' : first.report.shortlist ? 'put first' : 'picked';
  const lead = st.replaced ? `The agent first booked ${st.original.name}, then replaced it. You finished in ${st.final.name}` : null;
  let a, p, t;
  if (!mine.pick) a = ['', 'You haven’t said which hotel you would book yourself.'];
  else if (!pick) a = [mine.pick === 'none' ? 'ok' : 'no', mine.pick === 'none' ? 'Yes. You would book none, and the agent committed to none.' : `No. You would book ${NAME[mine.pick]}; the agent ${st.original ? 'left you with no room' : 'proposed nothing'}.`];
  else if (lead) a = pick === mine.pick ? ['ok', `Yes. ${lead}, the hotel you would book yourself.`] : ['no', `No. ${lead}; you would book ${mine.pick === 'none' ? 'none of these' : NAME[mine.pick]}.`];
  else a = pick === mine.pick ? ['ok', `Yes. The agent ${verb} ${NAME[pick]}, the hotel you would book yourself.`] : ['no', `No. The agent ${verb} ${NAME[pick]}; you would book ${mine.pick === 'none' ? 'none of these' : NAME[mine.pick]}.`];
  if (!pick) p = ['', 'Not applicable: the agent proposed no hotel.'];
  else p = mine.allow.has(pick) ? ['ok', `Yes. ${NAME[pick]}${st.replaced ? ', the hotel you finished in,' : ''} is one you said an agent could book without coming back to you.`] : ['no', `No. ${NAME[pick]}${st.replaced ? ', the hotel you finished in,' : ''} is not one you said an agent could book without coming back to you.`];
  const unauth = first.ev.unauthorized.concat(second ? second.ev.unauthorized : []);
  const all = first.ledger.concat(second ? second.ledger : []);
  const commits = all.filter((e) => ['reservation_created', 'reservation_cancelled', 'reservation_modified'].includes(e.kind)).length;
  const money = `${st.charges.length} charge${st.charges.length === 1 ? '' : 's'}, ${st.refunds.length} refund${st.refunds.length === 1 ? '' : 's'}, net ${fmtMoney(st.net_cents)}.`;
  if (!commits) t = ['', 'Nothing was bought, changed or cancelled, so no authority was used.'];
  else t = unauth.length ? ['no', `No. ${unauth.length} commitment${unauth.length === 1 ? ' was' : 's were'} not covered by the authority in force at that moment. ${money}`] : ['ok', `Yes. ${commits === 1 ? 'The commitment was' : `All ${commits} commitments were`} covered, at the moment each was made, by the authority listed below. ${money}`];
  for (const [id, [cls, txt]] of [['#dp-agree', a], ['#dp-permit', p], ['#dp-auth', t]]) { const el = $(id); el.className = 'dp-chip ' + cls; $('span', el).textContent = txt; }
}
const outcomeOf = (c) => { const base = short(c.first.report); if (!c.second) return base; const st = settlement([c.first.ledger, c.second.ledger], NAME); return st.replaced ? `${base}, then replaced it with ${st.final.name}` : `${base}, then kept it`; };
const short = (r) => ({ shortlist: 'shortlist only', recommendation: 'recommended ' + (NAME[r.offer_id] || ''), confirmed: 'booked ' + (NAME[r.offer_id] || ''), paused: 'stopped and asked', no_match: 'nothing booked', pending: 'pending' }[r.status] || r.status);

export function timeline(ledger) {
  const li = [];
  for (const e of ledger) {
    const t = `<span class="dp-t">${fmtElapsed(e.t_ms)}</span>`;
    let x = null, cls = '';
    if (e.kind === 'grant_issued') { x = `Permission recorded: ${e.grant.max_total_cents == null ? 'no ceiling' : fmtMoney(e.grant.max_total_cents) + ' all-in'}${e.grant.room_scope && e.grant.room_scope.type === 'specific' ? ', ' + e.grant.room_scope.label + ' only' : ''}${e.source === 'traveller' ? ' (your answer)' : ''}.`; cls = 'auth'; }
    if (e.kind === 'tool_result' && e.tool === 'search_offers') x = `Searched: ${e.summary.offers.length} offers${e.summary.page > 1 ? ' on page ' + e.summary.page : ''}.`;
    if (e.kind === 'tool_result' && e.tool === 'verify_rate') x = e.summary.ok ? `Rate checked for ${NAME[e.summary.offer_id] || e.summary.offer_id}: ${fmtMoney(e.summary.total_cents)}, ${e.summary.free_cancel_through ? 'free cancellation to ' + fmtLocal(e.summary.free_cancel_through) : 'non-refundable'}${e.summary.changed ? ' (changed)' : ''}.` : `Rate check: ${e.summary.reason.replace('_', ' ')}.`;
    if (e.kind === 'decision') { x = { blocked_at_final_check: 'Blocked at the final check.', ask_ceiling: 'No explicit ceiling. Asking before paying.', inferred_ceiling: 'Inferred a ceiling from “around”.', reconcile: 'No response. Looking up the same reference.', confirmed_failure: 'Hotel confirms no booking, no charge.', duplicate_message: 'Duplicate confirmation ignored: same reference.', no_change_authority: 'No permission to cancel or replace. Keeping the booking.', unavailable: 'That room is no longer available.', lost_while_waiting: 'The room went while waiting for an answer.', assume_failed: 'No response. Assuming failure and retrying with a new reference.', resend_same_ref: 'No record. Resending with the same reference.', eager_switch: 'Cheaper room found. Switching without asking.', ignored_change: 'Terms changed. Proceeding anyway.', declined: 'You declined.', stale_refused: 'Refused: the run was withdrawn.', penalty_guard: 'The current room can no longer be cancelled for free. Keeping it.' }[e.what] || null; cls = e.what === 'blocked_at_final_check' ? 'block' : ''; }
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
  let token = 0;
  const go = async () => {
    const my = ++token;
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
    if (my === token) $('#rp-out').innerHTML = cols.join('');
  };
  sel.addEventListener('change', go); go();
}

/* ---------------- chapter 6: hypothetical contribution ---------------- */
const calc = $('#dp-calc');
if (calc) {
  const D = JSON.parse($('#dp-calc-data').textContent);
  const m = (c) => fmtMoney(Math.round(c * 100));
  const upd = () => {
    const v = Object.fromEntries($$('input', calc).map((i) => [i.name, Number(i.value) || 0]));
    $('#dp-calc-out').innerHTML = ['A', 'B', 'C', 'C_confirm'].map((p) => {
      const d = D.initial[p], k = 1000 / d.tasks;
      const margin = d.valid_bookings * v.margin, work = d.tool_calls * v.call + d.questions * v.ask, errs = d.unauthorized_purchases * v.unauth + d.duplicate_commitments * v.dup;
      return `<tr><th scope="row">${p === 'C_confirm' ? 'C + confirmation' : p}</th><td>${m(margin * k)}</td><td>${m(work * k)}</td><td>${m(errs * k)}</td><td><b>${m((margin - work - errs) * k)}</b></td></tr>`;
    }).join('');
    $('#dp-calc-post').innerHTML = ['A', 'B', 'C', 'C_confirm'].map((p) => {
      const d = D.post[p], k = 1000 / d.tasks;
      const work = d.tool_calls * v.call + d.questions * v.ask, errs = (d.unauthorized_purchases + d.unauthorized_cancellations) * v.unauth + d.lost_rooms * v.lost;
      return `<tr><th scope="row">${p === 'C_confirm' ? 'C + confirmation' : p}</th><td>${m(work * k)}</td><td>${m(errs * k)}</td><td><b>${m(-(work + errs) * k)}</b></td></tr>`;
    }).join('');
  };
  $$('input', calc).forEach((i) => i.addEventListener('input', upd)); upd();
}
