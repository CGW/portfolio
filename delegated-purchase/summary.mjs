// Pure settlement summary: what was reserved, charged, refunded and released across a booking and anything after it.
// No DOM. Unit-tested in Node against real engine ledgers.
export function settlement(ledgers, names = {}) {
  const res = [], charges = [], refunds = [], released = [];
  ledgers.filter(Boolean).forEach((L, stage) => {
    const holds = new Map();
    for (const e of L) {
      if (e.kind === 'payment_authorized') holds.set(e.authorization_id, e);
      if (e.kind === 'reservation_created') res.push({ reservation_id: e.reservation_id, offer_id: e.offer_id, name: names[e.offer_id] || e.offer_id, total_cents: e.total_cents, status: e.status, stage });
      if (e.kind === 'reservation_status') { const r = res.find((x) => x.reservation_id === e.reservation_id); if (r) r.status = e.status; }
      if (e.kind === 'payment_captured') { const r = res.find((x) => x.reservation_id === e.reservation_id); charges.push({ cents: e.amount_cents, reservation_id: e.reservation_id, name: r ? r.name : '', stage }); }
      if (e.kind === 'reservation_cancelled') { const r = res.find((x) => x.reservation_id === e.reservation_id); if (r) r.status = 'cancelled'; refunds.push({ cents: e.refund_cents, penalty_cents: e.penalty_cents, reservation_id: e.reservation_id, name: names[e.offer_id] || e.offer_id, stage }); }
      if (e.kind === 'payment_voided') { const h = holds.get(e.authorization_id); released.push({ cents: h ? h.amount_cents : null, name: h ? names[h.offer_id] || h.offer_id : '', stage }); }
    }
  });
  const active = res.filter((r) => r.status === 'confirmed' || r.status === 'pending');
  const charged_cents = charges.reduce((s, c) => s + c.cents, 0), refunded_cents = refunds.reduce((s, c) => s + c.cents, 0);
  const original = res[0] || null, final = active.length ? active[active.length - 1] : null;
  return { original, final, replaced: !!(original && final && original.reservation_id !== final.reservation_id), reservations: res, active, charges, refunds, released, charged_cents, refunded_cents, net_cents: charged_cents - refunded_cents };
}
