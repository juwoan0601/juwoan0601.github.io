// 암호화해 올린 사진첩 파일을 로그인한 브라우저에서만 풀어서 보여 준다. 열쇠가 없으면 로그인 화면(gate)이 그대로 나온다.
const ROOT = new URL('./', self.location).pathname, TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', bin: 'application/octet-stream' };
const db = () => new Promise((ok, no) => { const r = indexedDB.open('photo-lock', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const act = async (mode, fn) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('k', mode), r = fn(t.objectStore('k')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
let keys;                                                                    // {enc, mac}
const load = async () => keys || (keys = await act('readonly', s => s.get('keys')));
const forget = async () => { keys = null; await act('readwrite', s => s.delete('keys')); };
const utf = s => new TextEncoder().encode(s), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'reload-key') { keys = null; e.ports[0]?.postMessage('ok'); } });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(ROOT)) return;
  const p = decodeURIComponent(u.pathname.slice(ROOT.length));
  if (p === 'sw.js' || p.startsWith('e/')) return;
  e.respondWith(serve(e.request, u, p));
});
async function serve(req, u, p) {
  if (u.searchParams.has('logout')) { await forget(); return Response.redirect(ROOT, 302); }
  const k = await load().catch(() => null);
  if (!k) return fetch(req);
  if (p === '' || p.endsWith('/')) p += 'index.html';
  const id = hex(await crypto.subtle.sign('HMAC', k.mac, utf(p))).slice(0, 32), r = await fetch(ROOT + 'e/' + id);
  if (r.status === 404 && req.mode === 'navigate' && !p.endsWith('.html')) return Response.redirect(ROOT + p + '/', 302);
  if (!r.ok) return r;
  const b = new Uint8Array(await r.arrayBuffer()); let out;
  try { out = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: utf(p) }, k.enc, b.subarray(12)); }
  catch (err) { return new Response('사진을 풀지 못했습니다. 로그아웃한 뒤 다시 로그인해 주세요.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
  const type = TYPES[p.split('.').pop()] || TYPES.bin;
  if (p.endsWith('.html')) out = new TextDecoder().decode(out).replace('</nav>', '<a href="' + ROOT + '?logout">로그아웃</a></nav>');
  return new Response(out, { headers: { 'Content-Type': type, 'Cache-Control': p.endsWith('.webp') ? 'private, max-age=3600' : 'no-store' } });
}
