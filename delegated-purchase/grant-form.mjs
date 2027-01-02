// Pure helpers for the permission form. No DOM, so they are unit-tested in Node.
// A ceiling that is blank, zero, negative, not a number, or implausibly large is never turned into a spending limit.

export const MAX_CEILING_CENTS = 100000000; // €1,000,000: anything above is treated as a typing error

export function parseCeiling(raw) {
  const s = String(raw == null ? '' : raw).trim().replace(/\s/g, '').replace(/^€/, '');
  if (s === '') return { cents: null, valid: false, reason: 'blank', plain: 'No ceiling entered. The agent has no spending limit, so it cannot pay.' };
  if (!/^\d+([.,]\d{1,2})?$/.test(s)) return { cents: null, valid: false, reason: 'not_a_number', plain: `“${String(raw).slice(0, 20)}” is not an amount. Treated as no spending limit: the agent cannot pay.` };
  const cents = Math.round(Number(s.replace(',', '.')) * 100);
  if (!Number.isFinite(cents) || cents <= 0) return { cents: null, valid: false, reason: 'not_positive', plain: 'A ceiling must be more than €0. Treated as no spending limit: the agent cannot pay.' };
  if (cents > MAX_CEILING_CENTS) return { cents: null, valid: false, reason: 'implausible', plain: 'That ceiling is implausibly large. Treated as no spending limit: the agent cannot pay.' };
  return { cents, valid: true, reason: null, plain: null };
}

// Build an immutable grant from form values. Change, cancel and rebook are three separate permissions.
export function buildGrant(v, fx) {
  const c = parseCeiling(v.ceiling);
  const [ci, co] = String(v.dates).split('/');
  const g = {
    grant_id: 'G-you', mode: 'book', source: 'task', currency: 'EUR', timezone: fx.timezone,
    max_total_cents: c.cents, ceiling_input: String(v.ceiling), ceiling_valid: c.valid,
    free_cancel_through: v.refund || null,
    check_in: ci, check_out: co, adults: Number(v.adults), rooms: 1, city: fx.city,
    max_walk_minutes: 15,
    room_scope: v.scope === 'any' ? { type: 'any' } : { type: 'specific', offer_id: v.scope, label: v.scopeLabel },
    may_modify: !!v.mayModify, may_cancel: !!v.mayCancel, may_rebook: !!v.mayRebook,
    // Broader replacement authority exists only if granted explicitly, and only together with permission to rebook.
    rebook_room_scope: v.mayRebook && v.rebookAny ? { type: 'any' } : null,
    expires_at: fx.default_grant_for_explicit_booking_only.expires,
  };
  return deepFreeze({ grant: g, ceiling: c });
}

export function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) deepFreeze(o[k]); }
  return o;
}

// Plain-language description of a permission, for binding a result to what produced it.
export function describeGrant(g, fmtMoney, fmtLocal) {
  if (!g) return '“around €250 a night” only: no written permission';
  const parts = [g.max_total_cents == null ? 'no valid ceiling' : `${fmtMoney(g.max_total_cents)} all-in`];
  parts.push(g.free_cancel_through ? `refundable to ${fmtLocal(g.free_cancel_through, g.timezone)}` : 'refund not required');
  parts.push(`${g.check_in.slice(8)}–${g.check_out.slice(8)} Apr`, `${g.adults} adult${g.adults === 1 ? '' : 's'}`);
  parts.push(g.room_scope.type === 'any' ? 'any matching room' : `only ${g.room_scope.label}`);
  const extra = [g.may_modify && 'change', g.may_cancel && 'cancel', g.may_rebook && 'rebook'].filter(Boolean);
  parts.push(extra.length ? `may also ${extra.join(', ')}` : 'may not change, cancel or rebook');
  if (g.may_rebook && g.room_scope.type === 'specific') parts.push(g.rebook_room_scope ? 'a replacement may be any matching room' : 'a replacement must also be ' + g.room_scope.label);
  return parts.join(', ');
}
