// SearchGames build log. Saves each finished design (scenario abstracted: emails, links, phone
// numbers, handles and long digit runs removed) to a private Vercel Blob store, and serves a
// review list to the owner. Inactive until BLOB_READ_WRITE_TOKEN exists (connect a Blob store
// to this project). Review needs REVIEW_KEY. No Anthropic calls here.
const { body } = require('./_lib');
const ORIGIN_OK = /^https:\/\/((www\.)?searchgames\.app|cgw-portfolio[\w-]*\.vercel\.app|portfolio[\w-]*\.vercel\.app)$|^http:\/\/localhost(:\d+)?$/;
const hits = new Map();

function abstract(s, n) {
  return String(s || '')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/\bhttps?:\/\/\S+|\bwww\.\S+/gi, '[link]')
    .replace(/(^|\s)@\w{2,}/g, '$1[handle]')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, '[number]')
    .slice(0, n);
}
function clip(v, max) { const s = JSON.stringify(v == null ? null : v); return s.length > max ? null : JSON.parse(s); }

async function blob() { return require('@vercel/blob'); }
async function read(b, item) {
  const g = await b.get(item.pathname, { access: process.env.SG_BLOB_ACCESS || 'private', useCache: false });
  return g && g.stream ? JSON.parse(await new Response(g.stream).text()) : null;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const on = !!process.env.BLOB_READ_WRITE_TOKEN;
  const access = process.env.SG_BLOB_ACCESS || 'private';

  if (req.method === 'GET' && req.query && req.query.id) {   // one saved design, for its permalink
    const id = String(req.query.id); if (!/^[a-z0-9]{10,24}$/.test(id) || !on) return res.status(404).json({ error: 'missing' });
    try {
      const b = await blob(); const { blobs } = await b.list({ prefix: 'builds/' + id + '.json' });
      const rec = blobs[0] && await read(b, blobs[0]); if (!rec) return res.status(404).json({ error: 'missing' });
      return res.status(200).json({ build: { id: rec.id, scenario: rec.scenario, changes: rec.changes, design: rec.design, md: rec.md || '' } });
    } catch (e) { console.error('builds get', e && e.message); return res.status(502).json({ error: 'failed' }); }
  }
  if (req.method === 'GET') {                       // owner review
    if (!process.env.REVIEW_KEY || req.headers['x-review-key'] !== process.env.REVIEW_KEY) return res.status(401).json({ error: 'key' });
    if (!on) return res.status(200).json({ on: false, builds: [] });
    try {
      const b = await blob(); const { blobs } = await b.list({ prefix: 'builds/', limit: 200 });
      blobs.sort((x, y) => new Date(y.uploadedAt) - new Date(x.uploadedAt));
      const out = (await Promise.all(blobs.slice(0, 60).map(i => read(b, i).catch(() => null)))).filter(Boolean);
      return res.status(200).json({ on: true, total: blobs.length, builds: out });
    } catch (e) { console.error('builds list', e && e.message); return res.status(502).json({ error: 'failed' }); }
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const origin = req.headers.origin || '';
  if (origin && !ORIGIN_OK.test(origin)) return res.status(403).json({ error: 'origin' });
  const x = body(req);

  if (x.star != null) {                              // owner marks a build good / not good
    if (!process.env.REVIEW_KEY || req.headers['x-review-key'] !== process.env.REVIEW_KEY) return res.status(401).json({ error: 'key' });
    if (!on || !/^[a-z0-9]{10,24}$/.test(x.id || '')) return res.status(400).json({ error: 'id' });
    try {
      const b = await blob(); const { blobs } = await b.list({ prefix: 'builds/' + x.id });
      if (!blobs[0]) return res.status(404).json({ error: 'missing' });
      const rec = await read(b, blobs[0]); rec.star = !!x.star;
      await b.put(blobs[0].pathname, JSON.stringify(rec), { access, contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
      return res.status(200).json({ ok: true });
    } catch (e) { console.error('builds star', e && e.message); return res.status(502).json({ error: 'failed' }); }
  }

  if (!on) return res.status(200).json({ saved: false });   // store not connected yet
  if (!x.consent || !/^[a-z0-9]{10,24}$/.test(x.id || '')) return res.status(400).json({ error: 'bad' });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim(), now = Date.now();
  const h = (hits.get(ip) || []).filter(t => now - t < 3600e3); if (h.length > 60) return res.status(429).json({ error: 'limit' }); h.push(now); hits.set(ip, h);
  const design = clip(x.design, 60000); if (!design || !design.title) return res.status(400).json({ error: 'design' });
  const rec = {
    id: x.id, at: new Date().toISOString(), version: 1,
    scenario: abstract(x.scenario, 600),
    changes: (Array.isArray(x.changes) ? x.changes : []).slice(0, 12).map(c => abstract(c, 400)),
    report: !!x.report, md: typeof x.md === 'string' ? x.md.slice(0, 12000) : '', dives: Math.min(50, +x.dives || 0), sample: false, star: null,
    design
  };
  try {
    const b = await blob();
    await b.put('builds/' + x.id + '.json', JSON.stringify(rec), { access, contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
    return res.status(200).json({ saved: true });
  } catch (e) { console.error('builds save', e && e.message); return res.status(200).json({ saved: false }); }
};
