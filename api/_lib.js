// Shared helpers for the portfolio AI functions. These helpers never log questions; SearchGames builds are saved separately by api/builds.js.
const ORIGIN_OK = /^https:\/\/((www\.)?searchgames\.app|cgw-portfolio[\w-]*\.vercel\.app|portfolio[\w-]*\.vercel\.app)$|^http:\/\/localhost(:\d+)?$/;
const buckets = new Map(); let day = '', dayCount = 0;

function guard(req, res, { perHour, dailyCap, key }) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return false; }
  const origin = req.headers.origin || '';
  if (origin && !ORIGIN_OK.test(origin)) { res.status(403).json({ error: 'origin' }); return false; }
  if (!process.env.ANTHROPIC_API_KEY) { res.status(503).json({ error: 'not configured' }); return false; }
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; dayCount = 0; buckets.clear(); }
  if (dayCount >= dailyCap) { res.status(429).json({ error: 'daily limit' }); return false; }
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const k = key + ':' + ip, now = Date.now(), list = (buckets.get(k) || []).filter(t => now - t < 3600e3);
  if (list.length >= perHour) { res.status(429).json({ error: 'hourly limit' }); return false; }
  list.push(now); buckets.set(k, list); dayCount++;
  return true;
}

function body(req) {
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  return b || {};
}

async function claude({ model, system, user, maxTokens, temperature = 0.3 }) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: maxTokens, temperature, system, messages: [{ role: 'user', content: user }] })
  });
  if (!r.ok) { const t = await r.text().catch(() => ''); console.error('claude upstream', r.status, t.slice(0, 300)); throw new Error('upstream ' + r.status); }
  const j = await r.json();
  if (j.stop_reason === 'max_tokens') console.error('claude: output hit max_tokens', model, maxTokens);
  return (j.content || []).map(c => c.text || '').join('');
}

function json(text) {
  const m = text.match(/\{[\s\S]*\}/); if (!m) throw new Error('no json');
  try { return JSON.parse(m[0]); } catch (e) {
    // Repair the usual model slips: trailing commas, then a cut-off tail (close open strings, arrays, objects).
    let s = m[0].replace(/,\s*([}\]])/g, '$1').replace(/([}\]"])\s*\n?\s*([{"])/g, (x, a, b) => a + ',' + b);
    try { return JSON.parse(s); } catch (e2) {}
    s = text.slice(text.indexOf('{'));
    const stack = []; let inStr = false, esc = false, lastSafe = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true; else if (c === '{' || c === '[') stack.push(c); else if (c === '}' || c === ']') { stack.pop(); lastSafe = i + 1; } else if (c === ',') lastSafe = i;
    }
    let cut = s.slice(0, lastSafe).replace(/,\s*$/, '');
    const st2 = []; inStr = false; esc = false;
    for (const c of cut) { if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; } if (c === '"') inStr = true; else if (c === '{' || c === '[') st2.push(c); else if (c === '}' || c === ']') st2.pop(); }
    cut += st2.reverse().map(c => c === '{' ? '}' : ']').join('');
    return JSON.parse(cut.replace(/,\s*([}\]])/g, '$1'));
  }
}

module.exports = { guard, body, claude, json };
