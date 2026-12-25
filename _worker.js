// Runs Stittch's special addresses on Cloudflare Pages. Keep this file in the main folder of the repo, next to index.html.
//   /p/<id>         shared post       /u/<username>   shared profile
//   /icon/<name>    home screen icons
//   /               the landing page for new visitors and for Google; the app for anyone who already uses it here
// _routes.json makes sure only these addresses come here. Everything else is served straight from the files.
const SUPABASE_URL = 'https://ljhitfxfnbvxovdkboyw.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_EXPx9UJ1VdFyGZniFIoJjw_lhVRGsj7';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function postPage(context) {
  const { request, params } = context;
  const raw = String(params.id || '').trim();
  const id = /^[A-Za-z0-9_-]{1,64}$/.test(raw) ? raw : '';
  const origin = new URL(request.url).origin;

  let p = null;
  if (id) {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_public_post_preview`, {
        method: 'POST',
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_id: id }),
      });
      if (r.ok) {
        const j = await r.json();
        p = Array.isArray(j) ? j[0] : j;
      }
    } catch (e) { /* fall back to the generic card */ }
  }

  const author = (p && p.author) || 'Stittch';
  const title = p ? `${author} on Stittch` : 'Stittch | Thread and Grow';
  const body = p && p.body ? String(p.body).trim() : '';
  const desc = body || (p ? `See ${author}'s post on Stittch.` : 'Join Stittch. Share, connect, study together and discover opportunities.');
  const image = p && /^https:\/\//i.test(p.image || '') ? p.image : `${origin}/assets/og-image.jpg`;
  const url = `${origin}/p/${encodeURIComponent(id)}`;
  const target = id ? `/?post=${encodeURIComponent(id)}` : '/';

  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Stittch">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:url" content="${esc(url)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
<script>location.replace(${JSON.stringify(target)});</script>
</head><body style="font-family:sans-serif;padding:24px"><a href="${esc(target)}">Open this post on Stittch</a></body></html>`;

  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600', 'X-Robots-Tag': 'noindex' },
  });
}

// ---- Receipt scan: a short flip animation (receipt card turns into the profile card), then on into the app ----
// Only used when the link carries ?s=r (the QR on a Stittch receipt). Every other visit redirects straight away as before.
const FLIP_HOLD_MS = 2300; // how long the page shows before opening the app (the flip itself takes ~0.9s)
// No photo: initials on a colour picked from the name. Same rule and colours as in the app (avColor and avLetters in chat.js),
// so a person has the same colour here as everywhere else in Stittch.
const AV_COLORS = ['#1f5fbf', '#0f766e', '#b4430f', '#4d7c0f', '#7c3aed', '#be185d', '#92600a', '#0e7490'];
const avKey = (n) => String(n || '').replace(/\(you\)\s*$/i, '').replace(/^@/, '').trim();
function avColor(n) { const k = avKey(n).toLowerCase(); let h = 7; for (let i = 0; i < k.length; i++) h = (h * 33 + k.charCodeAt(i)) >>> 0; return AV_COLORS[((h ^ (h >>> 9)) >>> 0) % 8]; }
function avLetters(n) {
  const k = avKey(n).replace(/^(mr|mrs|ms|dr|prof)\.?\s+/i, '');
  const w = k.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter((x) => /\p{L}/u.test(x));
  return w.length ? (Array.from(w[0])[0] + (w.length > 1 ? Array.from(w[w.length - 1])[0] : '')).toUpperCase() : '';
}
function flipTail({ name, username, bio, photo, target }) {
  const who = avLetters(name) ? name : username, letters = avLetters(who);
  const safePhoto = /^https:\/\//i.test(photo || '') ? photo : '';
  const avatar = safePhoto
    ? `<img src="${esc(safePhoto)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`
    : '';
  return `<noscript><meta http-equiv="refresh" content="0;url=${esc(target)}"></noscript>
<style>
:root{--bg:#f3f4f7;--ink:#14161b;--mute:#7b8190;--line:#dfe2e8;--card:#fff;--blue:#1e90ff}
@media (prefers-color-scheme:dark){:root{--bg:#0f1115;--ink:#f4f5f7;--mute:#8d93a1;--line:#2a2e37;--card:#191c22}}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;height:100%;background:var(--bg);color:var(--ink);font-family:'Montserrat',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
body{display:grid;place-items:center;overflow:hidden;cursor:pointer}
.wrap{display:flex;flex-direction:column;align-items:center;gap:22px;padding:24px}
.scene{perspective:1100px;width:min(300px,82vw);height:380px}
.card{position:relative;width:100%;height:100%;transform-style:preserve-3d;animation:flip .9s .55s cubic-bezier(.3,.9,.3,1.05) forwards}
.face{position:absolute;inset:0;border-radius:24px;background:var(--card);box-shadow:0 14px 30px rgba(15,23,42,.16);backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;overflow:hidden}
.back{transform:rotateY(180deg);justify-content:center;padding:28px 24px;text-align:center}
/* front: a little receipt */
.front{padding:26px 24px;align-items:stretch}
.brand{height:22px;width:96px;background:var(--blue);-webkit-mask:url(/assets/stitch-wordmark.png) left center/contain no-repeat;mask:url(/assets/stitch-wordmark.png) left center/contain no-repeat}
.front small{display:block;margin-top:14px;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
.sep{position:relative;margin:22px -24px;border-top:1.5px dashed var(--line)}
.sep:before,.sep:after{content:"";position:absolute;top:-11px;width:20px;height:20px;border-radius:50%;background:var(--bg)}
.sep:before{left:-10px}.sep:after{right:-10px}
.sk{height:11px;border-radius:6px;background:var(--line);margin:0 0 12px}
.sk.s{width:55%}.sk.m{width:78%}
.ok{margin-top:auto;display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:#16a34a}
.ok svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
/* back: the profile */
.av{position:relative;width:96px;height:96px;border-radius:50%;display:grid;place-items:center;overflow:hidden;opacity:0}
.av b{font:600 38px/1 Inter,'Montserrat',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;letter-spacing:-.01em;color:#fff}
.av img{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover}
.nm{margin:16px 0 0;font-size:21px;font-weight:800;letter-spacing:-.01em;line-height:1.2;max-width:100%;overflow-wrap:anywhere;opacity:0;transform:translateY(8px)}
.un{margin:4px 0 0;font-size:14px;font-weight:500;color:var(--mute);opacity:0;transform:translateY(8px)}
.bio{margin:12px 0 0;font-size:13px;line-height:1.45;color:var(--mute);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;opacity:0;transform:translateY(8px)}
.hint{font-size:12.5px;font-weight:500;color:var(--mute);opacity:0}
.bar{width:120px;height:3px;border-radius:2px;background:var(--line);overflow:hidden;opacity:0}
.bar b{display:block;height:100%;width:0;background:var(--blue);border-radius:2px}
.go{position:absolute;opacity:0;pointer-events:none}
@keyframes flip{0%{transform:rotateY(0) scale(1)}45%{transform:rotateY(100deg) scale(1.04)}100%{transform:rotateY(180deg) scale(1)}}
@keyframes rise{to{opacity:1;transform:none}}
@keyframes fill{to{width:100%}}
@keyframes show{to{opacity:1}}
.av{animation:show .4s 1.3s forwards}
.nm{animation:rise .5s 1.45s ease-out forwards}
.un{animation:rise .5s 1.55s ease-out forwards}
.bio{animation:rise .5s 1.65s ease-out forwards}
.hint{animation:show .4s 1.5s forwards}
.bar{animation:show .3s 1.5s forwards}
.bar b{animation:fill ${Math.max(300, FLIP_HOLD_MS - 1500)}ms 1.5s linear forwards}
@media (prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important}.card{transform:rotateY(180deg)}.av,.nm,.un,.bio,.hint,.bar{opacity:1;transform:none}.bar b{width:100%}}
</style>
<script>
(function(){
  var target = ${JSON.stringify(target)}, go = function(){ location.replace(target); };
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  setTimeout(go, reduce ? 0 : ${FLIP_HOLD_MS});
  document.addEventListener('click', go);
})();
</script>
</head><body>
<div class="wrap">
  <div class="scene"><div class="card">
    <div class="face front">
      <div class="brand" role="img" aria-label="Stittch"></div>
      <small>Receipt</small>
      <div class="sep"></div>
      <div class="sk m"></div><div class="sk s"></div><div class="sk m"></div>
      <div class="ok"><svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="m9 12 2 2 4-4"/></svg>Verified by Stittch</div>
    </div>
    <div class="face back">
      <div class="av" style="background:${avColor(who)}">${letters ? `<b aria-hidden="true">${esc(letters)}</b>` : `<svg viewBox="0 0 24 24" width="52" height="52" fill="#fff" aria-hidden="true"><circle cx="12" cy="8.5" r="4.2"/><path d="M3.8 21c.4-4.6 3.8-7.2 8.2-7.2s7.8 2.6 8.2 7.2z"/></svg>`}${avatar}</div>
      <h1 class="nm">${esc(name)}</h1>
      ${username ? `<p class="un">@${esc(username)}</p>` : ''}
      ${bio ? `<p class="bio">${esc(bio)}</p>` : ''}
    </div>
  </div></div>
  <div class="hint">Opening profile\u2026</div>
  <div class="bar"><b></b></div>
  <a class="go" href="${esc(target)}">Open ${esc(name)} on Stittch</a>
</div>
</body></html>`;
}

async function profilePage(context) {
  const { request, params } = context;
  const raw = String(params.username || '').trim().replace(/^@/, '');
  const username = /^[A-Za-z0-9._-]{1,40}$/.test(raw) ? raw : '';
  const origin = new URL(request.url).origin;

  let p = null;
  if (username) {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_public_profile_preview`, {
        method: 'POST',
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_username: username }),
      });
      if (r.ok) {
        const j = await r.json();
        p = Array.isArray(j) ? j[0] : j;
      }
    } catch (e) { /* fall back to the generic card */ }
  }

  const name = (p && (p.name || p.username)) || (username ? '@' + username : 'Stittch');
  const title = p ? `${name} (@${p.username || username}) on Stittch` : 'Stittch | Thread and Grow';
  const bio = p && p.bio ? String(p.bio).replace(/\s+/g, ' ').trim().slice(0, 200) : '';
  const desc = bio || (p ? `Connect with ${name} on Stittch.` : 'Join Stittch. Share, connect, study together and discover opportunities.');
  const image = p && /^https:\/\//i.test(p.photo || '') ? p.photo : `${origin}/assets/og-image.jpg`;
  const url = `${origin}/u/${encodeURIComponent(username)}`;
  const target = username ? `/?u=${encodeURIComponent(username)}` : '/';

  // Receipt QR scans (?s=r) get a short flip animation first; everyone else is redirected straight away.
  const fromReceipt = String(new URL(request.url).searchParams.get('s') || '') === 'r' && !!(p && username);
  const tail = fromReceipt
    ? flipTail({ name, username: (p && p.username) || username, bio, photo: p && p.photo, target })
    : `<meta http-equiv="refresh" content="0;url=${esc(target)}">
<script>location.replace(${JSON.stringify(target)});</script>
</head><body style="font-family:sans-serif;padding:24px"><a href="${esc(target)}">Open ${esc(name)} on Stittch</a></body></html>`;

  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="Stittch">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:url" content="${esc(url)}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
${tail}`;

  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600', 'X-Robots-Tag': 'noindex' },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const file = (path) => env.ASSETS.fetch(new Request(new URL(path, url.origin), { method: request.method, headers: request.headers }));
    if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request);

    if (url.pathname === '/') {
      const uses = /(?:^|;\s*)stittch_app=1/.test(request.headers.get('cookie') || '');
      const res = await (uses || url.search ? env.ASSETS.fetch(request) : file('/welcome'));
      const out = new Response(res.body, res);
      out.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      out.headers.set('Vary', 'Cookie');
      if (url.hostname.endsWith('.pages.dev')) out.headers.set('X-Robots-Tag', 'noindex'); // only stittch.com belongs on Google
      return out;
    }

    let m;
    const part = (s) => { try { return decodeURIComponent(s); } catch (e) { return ''; } };
    if ((m = url.pathname.match(/^\/p\/([^/]+)\/?$/))) return postPage({ request, params: { id: part(m[1]) } });
    if ((m = url.pathname.match(/^\/u\/([^/]+)\/?$/))) return profilePage({ request, params: { username: part(m[1]) } });
    // The old receipt check page is gone: scanning a receipt only plays the receipt-to-profile animation (/u/<username>?s=r)
    if (/^\/(?:r(?:\/.*)?|receipt(?:\.html)?\/?)$/.test(url.pathname)) return new Response(null, { status: 302, headers: { Location: '/', 'Cache-Control': 'no-store' } });
    if ((m = url.pathname.match(/^\/icon\/([\w.-]+)$/))) return file('/assets/' + m[1]);
    // Cloudflare shortens /offline.html to /offline. The app asks for the full name, so answer it directly.
    if (url.pathname === '/offline.html') return file('/offline');
    return env.ASSETS.fetch(request);
  },
};
