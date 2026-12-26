/* 名片管家收件匣（Cloudflare Worker）
   Claude 把整理好的紀錄放進來，你的 App 打開時收走，收完就刪。
   兩把鑰匙分開：WRITE_KEY 只能「放」和問有幾筆；APP_KEY 才能「讀」和「刪」。
   需要的設定：KV 綁定 INBOX；密鑰 APP_KEY，加上 WRITE_KEY 或 WRITE_KEY_HASH（WRITE_KEY 的 SHA-256，十六進位）擇一；變數 ALLOW_ORIGIN（App 的網址，例 https://xxx.github.io）
   鑰匙不寫在這個檔案裡。 */
const TTL = 60 * 60 * 24 * 30;      // 30 天沒收就自動清掉
const MAX_BYTES = 20000;            // 一筆最多 20KB
const MAX_ITEMS = 200;

const digest = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
/* 比對鑰匙：不管錯在第幾個字，花的時間都一樣 */
async function sameKey(given, real) {
  if (!given || !real) return false;
  const [a, b] = await Promise.all([digest(given), digest(real)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

const toHex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
/* 只存指紋的鑰匙：先算出對方鑰匙的指紋再比 */
const sameHash = async (given, hash) => !!given && !!hash && sameKey(toHex(await digest(given)), hash);

export default {
  async fetch(req, env) {
    const cors = {
      'access-control-allow-origin': env.ALLOW_ORIGIN || 'null',
      'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
      'access-control-allow-headers': 'authorization, content-type',
      'access-control-max-age': '86400',
      'vary': 'origin',
      'cache-control': 'no-store',
    };
    const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'content-type': 'application/json; charset=utf-8' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const path = new URL(req.url).pathname;
    const key = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const isApp = await sameKey(key, env.APP_KEY);
    const isWriter = !isApp && (await sameKey(key, env.WRITE_KEY) || await sameHash(key, env.WRITE_KEY_HASH));
    if (!isApp && !isWriter) return json({ error: 'unauthorized' }, 401);

    if (path === '/items' && req.method === 'POST') {
      if (!isWriter) return json({ error: 'forbidden' }, 403);
      const text = await req.text();
      if (new TextEncoder().encode(text).length > MAX_BYTES) return json({ error: 'too_large' }, 413);
      let item;
      try { item = JSON.parse(text); } catch { return json({ error: 'bad_json' }, 400); }
      if (!item || typeof item !== 'object' || Array.isArray(item) || !(item.company || (item.person && item.person.name))) return json({ error: 'need_company_or_person' }, 400);
      const id = Date.now().toString(36) + crypto.randomUUID().replace(/-/g, '').slice(0, 12);
      await env.INBOX.put('item:' + id, JSON.stringify({ ...item, id, at: new Date().toISOString() }), { expirationTtl: TTL });
      return json({ ok: true, id }, 201);
    }
    if (path === '/count' && req.method === 'GET') {
      const l = await env.INBOX.list({ prefix: 'item:', limit: MAX_ITEMS });
      return json({ count: l.keys.length });
    }
    if (path === '/items' && req.method === 'GET') {
      if (!isApp) return json({ error: 'forbidden' }, 403);
      const l = await env.INBOX.list({ prefix: 'item:', limit: MAX_ITEMS });
      const items = (await Promise.all(l.keys.map(k => env.INBOX.get(k.name, 'json')))).filter(Boolean);
      return json({ items });
    }
    const m = path.match(/^\/items\/([a-z0-9]{8,40})$/);
    if (m && req.method === 'DELETE') {
      if (!isApp) return json({ error: 'forbidden' }, 403);
      await env.INBOX.delete('item:' + m[1]);
      return json({ ok: true });
    }
    return json({ error: 'not_found' }, 404);
  },
};
