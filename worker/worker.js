/*
 * Alabasta order service (Cloudflare Worker).
 *
 * The store page sends each WhatsApp order here. This service takes the
 * quantities out of stock in data/products.json and adds the order to
 * data/orders.json as "pending", so the owner can mark it sold or cancel it
 * (cancelling puts the quantities back) from admin.html.
 *
 * The GitHub token lives only here, as the secret GITHUB_TOKEN. It never
 * reaches the store page.
 *
 * Setup: paste this whole file in the Cloudflare Worker editor, then add a
 * secret named GITHUB_TOKEN (Settings > Variables and Secrets).
 */

const OWNER = 'abdo5858a-pl';
const REPO = 'Alabasta';
const BRANCH = 'main';
const PRODUCTS = 'data/products.json';
const ORDERS = 'data/orders.json';

const MAX_ITEMS = 30;        // different products in one order
const MAX_QTY = 50;          // pieces of one product in one order
const MAX_ORDERS_KEPT = 300;
const RATE = { windowMs: 10 * 60 * 1000, max: 6 }; // per visitor IP, best effort

const hits = new Map();

export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    };
    const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method === 'GET') return reply(200, { ok: true, service: 'alabasta-orders', ready: !!env.GITHUB_TOKEN });
    if (request.method !== 'POST') return reply(405, { ok: false, error: 'method' });
    if (!env.GITHUB_TOKEN) return reply(500, { ok: false, error: 'not_configured' });

    /* rate limit per IP */
    const ip = request.headers.get('CF-Connecting-IP') || 'x';
    const now = Date.now();
    const list = (hits.get(ip) || []).filter(t => now - t < RATE.windowMs);
    if (list.length >= RATE.max) return reply(429, { ok: false, error: 'too_many' });
    list.push(now); hits.set(ip, list);

    /* validate */
    let body;
    try { body = await request.json(); } catch (e) { return reply(400, { ok: false, error: 'json' }); }
    const no = String(body && body.no || '');
    if (!/^[A-Z0-9]{3,12}$/.test(no)) return reply(400, { ok: false, error: 'no' });
    const want = new Map();
    for (const it of Array.isArray(body.items) ? body.items.slice(0, MAX_ITEMS) : []) {
      const id = String(it && it.id || ''), q = Math.floor(Number(it && it.q));
      if (!/^[A-Za-z0-9-]{1,40}$/.test(id) || !(q >= 1)) continue;
      want.set(id, Math.min(MAX_QTY, (want.get(id) || 0) + q));
    }
    if (!want.size) return reply(400, { ok: false, error: 'items' });
    const total = Number(body.total) || 0;

    const gh = github(env.GITHUB_TOKEN);

    /* take stock out (retry if the file changed meanwhile) */
    let taken = null;
    for (let attempt = 0; attempt < 4 && !taken; attempt++) {
      const [pf, of] = await Promise.all([gh.read(PRODUCTS), gh.read(ORDERS)]);
      const orders = parse(of.text, []);
      if (Array.isArray(orders) && orders.some(o => o && o.no === no)) return reply(200, { ok: true, duplicate: true });
      const products = parse(pf.text, []);
      if (!Array.isArray(products)) return reply(500, { ok: false, error: 'data' });
      const items = [];
      for (const [id, q] of want) {
        const p = products.find(x => x && x.id === id);
        if (!p || p.avail === false) continue;
        const tracked = p.stock !== null && p.stock !== undefined && p.stock !== '' && isFinite(Number(p.stock));
        const left = tracked ? Math.max(0, Math.floor(Number(p.stock))) : Infinity;
        const n = Math.min(q, left);
        if (n < 1) continue;
        if (tracked) p.stock = left - n;
        const name = p.name && typeof p.name === 'object' ? (p.name.ar || p.name.en || '') : String(p.name || '');
        items.push({ id, name, q: n, tracked });
      }
      if (!items.length) return reply(409, { ok: false, error: 'sold_out' });
      if (items.some(i => i.tracked)) {
        const r = await gh.write(PRODUCTS, JSON.stringify(products, null, 2) + '\n', `Order ${no}: take sold items out of stock`, pf.sha);
        if (r === 'conflict') continue;
      }
      taken = items;
    }
    if (!taken) return reply(503, { ok: false, error: 'busy' });

    /* record the order as pending */
    const rec = { no, at: Date.now(), status: 'pending', auto: true, total, items: taken.map(({ id, name, q, tracked }) => ({ id, name, q, tracked })) };
    for (let attempt = 0; attempt < 4; attempt++) {
      const of = await gh.read(ORDERS);
      let orders = parse(of.text, []);
      if (!Array.isArray(orders)) orders = [];
      if (orders.some(o => o && o.no === no)) break;
      const r = await gh.write(ORDERS, JSON.stringify([rec, ...orders].slice(0, MAX_ORDERS_KEPT), null, 2) + '\n', `New order ${no}`, of.sha);
      if (r !== 'conflict') break;
    }
    return reply(200, { ok: true, no, items: taken.map(({ id, q }) => ({ id, q })) });
  }
};

function parse(text, fallback) { try { return text ? JSON.parse(text) : fallback; } catch (e) { return fallback; } }

function github(token) {
  const base = `https://api.github.com/repos/${OWNER}/${REPO}/contents/`;
  const headers = {
    Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'alabasta-orders'
  };
  const toB64 = s => { const b = new TextEncoder().encode(s); let bin = ''; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(bin); };
  const fromB64 = s => { const bin = atob(s.replace(/\s/g, '')); const b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return new TextDecoder().decode(b); };
  return {
    async read(path) {
      const r = await fetch(`${base}${path}?ref=${BRANCH}`, { headers });
      if (r.status === 404) return { sha: null, text: '' };
      if (!r.ok) throw new Error(`read ${path}: ${r.status}`);
      const j = await r.json();
      if (!j.content && j.size > 0) {
        const raw = await fetch(`${base}${path}?ref=${BRANCH}`, { headers: { ...headers, Accept: 'application/vnd.github.raw+json' } });
        return { sha: j.sha, text: await raw.text() };
      }
      return { sha: j.sha, text: j.content ? fromB64(j.content) : '' };
    },
    async write(path, text, message, sha) {
      const body = { message, content: toB64(text), branch: BRANCH };
      if (sha) body.sha = sha;
      const r = await fetch(`${base}${path}`, { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (r.status === 409 || r.status === 422) return 'conflict';
      if (!r.ok) throw new Error(`write ${path}: ${r.status}`);
      return 'ok';
    }
  };
}
