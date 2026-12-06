// Storage: Upstash Redis over REST (what Vercel's "Upstash for Redis" storage adds to a project).
// Env vars (either pair): KV_REST_API_URL + KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN.
// JV_LOCAL_STORE=<path to a json file> switches to a small file-backed store for local testing only.
const fs = require('fs');

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const LOCAL = process.env.JV_LOCAL_STORE || '';

const enabled = () => Boolean((URL_ && TOKEN) || LOCAL);

async function redis(cmds) {
  const r = await fetch(URL_.replace(/\/$/, '') + '/pipeline', {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error('storage ' + r.status);
  const out = await r.json();
  return out.map(x => { if (x.error) throw new Error(x.error); return x.result; });
}

// ---- local file store (tests only) ----
function load() { try { return JSON.parse(fs.readFileSync(LOCAL, 'utf8')); } catch (e) { return { kv: {}, exp: {} }; } }
function save(db) { fs.writeFileSync(LOCAL, JSON.stringify(db)); }
function local(cmds) {
  const db = load(), now = Date.now(), out = [];
  for (const k of Object.keys(db.exp)) if (db.exp[k] <= now) { delete db.kv[k]; delete db.exp[k]; }
  for (const [c, key, ...a] of cmds) {
    const C = c.toUpperCase(); let v = db.kv[key];
    if (C === 'GET') out.push(v === undefined ? null : v);
    else if (C === 'SET') {
      const nx = a.includes('NX'), ex = a.indexOf('EX');
      if (nx && v !== undefined) { out.push(null); continue; }
      db.kv[key] = String(a[0]); if (ex > -1) db.exp[key] = now + Number(a[ex + 1]) * 1000; else delete db.exp[key]; out.push('OK');
    } else if (C === 'DEL') { out.push(v === undefined ? 0 : 1); delete db.kv[key]; delete db.exp[key]; }
    else if (C === 'INCR') { db.kv[key] = String((Number(v) || 0) + 1); out.push(Number(db.kv[key])); }
    else if (C === 'EXPIRE') { if (v !== undefined) db.exp[key] = now + Number(a[0]) * 1000; out.push(v === undefined ? 0 : 1); }
    else if (C === 'HSET') { v = db.kv[key] = v || {}; for (let i = 0; i < a.length; i += 2) v[a[i]] = String(a[i + 1]); out.push(a.length / 2); }
    else if (C === 'HGET') out.push(v && v[a[0]] !== undefined ? v[a[0]] : null);
    else if (C === 'HMGET') out.push(a.map(f => (v && v[f] !== undefined ? v[f] : null)));
    else if (C === 'HDEL') { if (v) a.forEach(f => delete v[f]); out.push(1); }
    else if (C === 'HGETALL') { const arr = []; if (v) for (const [f, x] of Object.entries(v)) arr.push(f, x); out.push(arr); }
    else if (C === 'HINCRBY') { v = db.kv[key] = v || {}; v[a[0]] = String((Number(v[a[0]]) || 0) + Number(a[1])); out.push(Number(v[a[0]])); }
    else if (C === 'ZADD') { v = db.kv[key] = v || {}; v[a[1]] = Number(a[0]); out.push(1); }
    else if (C === 'ZREM') { if (v) delete v[a[0]]; out.push(1); }
    else if (C === 'ZREVRANGE') { const ids = Object.entries(v || {}).sort((x, y) => y[1] - x[1]).map(x => x[0]); out.push(ids.slice(Number(a[0]), Number(a[1]) + 1)); }
    else throw new Error('local store: unsupported ' + C);
  }
  save(db); return out;
}

async function pipe(cmds) { if (!enabled()) throw new Error('storage not configured'); return LOCAL ? local(cmds) : redis(cmds); }
async function cmd(...args) { return (await pipe([args]))[0]; }

module.exports = { enabled, pipe, cmd };
