/* Stittch: collaborations with class tools
   Quizzes, assignments, exams and practice; groups with their own chats and live files;
   member permissions, join requests, scheduled calls and the class report.
   Loaded after live.js. Everything here is checked again on the server. */
(function(){
  'use strict';
  if (window.CW) return;
  var CW = window.CW = {};

  /* ---------------- basics ---------------- */
  function sb(){ return window.LW ? LW.sb() : null; }
  function me(){ return window.LW ? LW.me() : { id: '', name: 'You' }; }
  function toast(t){ if (window.LW) LW.toast(t); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function jsq(s){ return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;').replace(/</g, '\\x3c'); }
  function meta(cid){ try { return (typeof convoMeta !== 'undefined' && convoMeta[cid]) || null; } catch (e) { return null; } }
  // Older collaborations start with "collab-"; the ones made now are c + time + a random part. Both are collaborations.
  function isCollab(cid){ return /^(collab-|c\d{12,}-[0-9a-f]{8,}$)/.test(String(cid || '')); }
  function isMeId(id){ var my = me().id; return !!id && (id === my || id === 'me' || (typeof isMe === 'function' && isMe(id))); }
  /* Soft colours for profile pictures without a photo: each person always gets the same one */
  function avTint(seed){ seed = String(seed || '?'); return 'avt avt' + avIndex(seed); }
  window.stittchAvTint = avTint;
  function first(n){ return String(n || '').trim().split(/\s+/)[0] || 'Someone'; }
  function isUuid(s){ return /^[0-9a-f-]{36}$/i.test(String(s || '')); }
  function isDesk(){ return window.innerWidth >= 1100; }

  var KIND = {
    assignment: { label: 'Assignment', noun: 'assignment' },
    quiz: { label: 'Quiz', noun: 'quiz' },
    exam: { label: 'Exam', noun: 'exam' },
    practice: { label: 'Practice', noun: 'practice set' }
  };

  /* ---------------- icons (thin outline, no emojis) ---------------- */
  var PATH = {
    check: '<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4.5V3.5h6v1"/><path d="M8.8 13.2l2.2 2.2 4.4-4.6"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    files: '<path d="M8 7V5a2 2 0 0 1 2-2h6l4 4v10a2 2 0 0 1-2 2h-2"/><rect x="4" y="7" width="12" height="14" rx="2"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    shield: '<path d="M12 3l7.5 3v6c0 4.5-3.2 7.9-7.5 9-4.3-1.1-7.5-4.5-7.5-9V6z"/><path d="M9 12l2 2 4-4"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.2-3.6 4.1-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/><path d="M18.5 4.5v4M16.5 6.5h4"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>',
    hand: '<path d="M12 3v12M7.5 10.5L12 15l4.5-4.5"/><path d="M4 17v1.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V17"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
    upload: '<path d="M12 16V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 16v2.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V16"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.5l5-3v9l-5-3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    arrow: '<path d="M9 5l7 7-7 7"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    share: '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3"/>',
    send: '<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    download: '<path d="M12 4v12M7.5 11.5L12 16l4.5-4.5"/><path d="M4 16v2.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V16"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    star: '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
    exam: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.6M10 3h4M12 3v3M18.2 6.8l1.4-1.4"/>',
    practice: '<path d="M20 11a8 8 0 0 0-14.3-4.9M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9M20 20v-4h-4"/>'
  };
  function ic(n, s, sw){ s = s || 22; return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (PATH[n] || '') + '</svg>'; }
  function people(s){ s = s || 22; try { if (typeof membersOutlineIcon === 'function') return String(membersOutlineIcon('')).replace('<svg', '<svg width="' + s + '" height="' + s + '" style="width:' + s + 'px;height:' + s + 'px;flex-shrink:0"'); } catch (e) {} return ic('person', s); }
  var EYE = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-2.6 3.6M6.6 6.6C3.6 8.5 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/></svg>';

  /* ---------------- styles ---------------- */
  (function css(){
    if (document.getElementById('cw-css')) return;
    var st = document.createElement('style'); st.id = 'cw-css';
    st.textContent = [
      '.cw-qra{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 2px 4px}.cw-qb{height:50px;border-radius:16px;corner-shape:squircle;display:flex;align-items:center;justify-content:center;gap:8px;font-size:15px;font-weight:600}.cw-qb.g{background:var(--lw-surf,#f1f3f5);color:var(--lw-ink,#111)}.cw-qb.p{background:#1e90ff;color:#fff}body.dark-mode .cw-qb.g{background:#1e1e1e;color:#f2f2f2}body.dark-mode .cw-qb.p{background:#2f2f32;color:#f2f2f2}' +
      '.cw-sic-search{display:flex;align-items:center;gap:10px;height:48px;padding:0 14px;margin:2px 0 10px;border-radius:16px;corner-shape:squircle;border:1px solid #e5e7eb;background:#f9fafb;color:#9ca3af}body.dark-mode .cw-sic-search{background:#1e1e1e;border-color:#2f2f32}.cw-sic-search input{flex:1;min-width:0;height:100%;border:0 !important;outline:none;background:transparent !important;box-shadow:none !important;padding:0 !important;border-radius:0 !important;font-size:15.5px;color:var(--lw-ink,#111)}' +
      '.cw-sic-list{display:flex;flex-direction:column;gap:4px;padding-bottom:6px}' +
      '.cw-sic-search{position:sticky;top:0;z-index:2}.cw-sic-sheet .lw-sbody{position:relative}' +
      '@media (max-width:1099px){.lw-sheet.cw-sic-sheet{height:64vh;max-height:94vh;transition:height .32s cubic-bezier(.2,.8,.2,1)}.lw-sheet.cw-sic-sheet.full{height:94vh}}' +
      '.cw-sic-row{display:flex;align-items:center;gap:14px;width:100%;min-height:62px;padding:8px 10px;border-radius:16px;corner-shape:squircle;text-align:left;background:none;color:var(--lw-ink,#111)}.cw-sic-row:active{background:var(--lw-surf,#f1f3f5)}body.dark-mode .cw-sic-row{color:#f2f2f2}body.dark-mode .cw-sic-row:active{background:#1e1e1e}' +
      '.cw-sic-av{width:44px;height:44px;border-radius:50%;flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#e5e7eb;color:#4b5563}.cw-sic-av img{width:100%;height:100%;object-fit:cover}.cw-sic-in{font-size:14px;font-weight:600}body.dark-mode .cw-sic-av{background:#2f2f32;color:#e5e7eb}' +
      '.cw-sic-nm{flex:1;min-width:0;font-size:16.5px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.cw-page{--c-bg:#fff;--c-surf:#f4f5f7;--c-line:#eceef1;--c-ink:#111;--c-txt:#1f2937;--c-sub:#6b7280;--c-blue:#1e90ff;--c-head:#1e90ff;position:fixed;inset:0;z-index:8800;background:var(--c-bg);color:var(--c-txt);display:flex;flex-direction:column;font-family:Inter,Montserrat,-apple-system,system-ui,sans-serif;-webkit-font-smoothing:antialiased;animation:cwIn .2s ease}',
      'body.dark-mode .cw-page{--c-bg:#121212;--c-surf:#1e1e1e;--c-line:#262626;--c-ink:#f2f2f2;--c-txt:#e6e6e6;--c-sub:#9aa3b2;--c-head:#f2f2f2}',
      '@media(min-width:1100px){.cw-page{left:auto;width:520px;border-left:1px solid var(--c-line);box-shadow:-10px 0 30px rgba(15,35,80,.10)}}',
      '.cw-dcrumb{display:none}',
      '@media(min-width:1100px){.cw-page .cw-hd{display:none !important}.cw-dcrumb{display:flex;align-items:center;gap:10px;flex-shrink:0;padding:calc(var(--top-safe-pad,0px) + 18px) 20px 12px;border-bottom:1px solid var(--c-line);margin-bottom:6px;background:var(--c-bg)}' +
        '.cw-crumb{display:flex;align-items:center;gap:10px;flex:1;min-width:0;font-size:14.5px;font-weight:500;overflow:hidden}' +
        '.cw-crumb button{border:0;background:none;padding:6px 0;color:var(--c-sub);font:inherit;white-space:nowrap;max-width:170px;overflow:hidden;text-overflow:ellipsis;flex-shrink:1;min-width:0;cursor:pointer}.cw-crumb button:hover{color:var(--c-ink)}' +
        '.cw-crumb i{font-style:normal;color:#b6c0cf;flex-shrink:0}body.dark-mode .cw-crumb i{color:#4b5563}' +
        '.cw-crumb b{color:var(--c-ink);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0;max-width:60%}' +
        '.cw-dhr{display:flex;align-items:center;gap:6px;flex-shrink:0}}',
      '@keyframes cwIn{from{transform:translateX(24px);opacity:.4}to{transform:none;opacity:1}}',
      '.cw-hd{display:flex;align-items:center;gap:6px;padding:calc(var(--top-safe-pad,0px) + 8px) 8px 8px;flex-shrink:0}',
      '.cw-hd .cw-b{width:44px;height:44px;display:flex;align-items:center;justify-content:center;color:var(--c-head);background:none;border:0}',
      '.cw-ttl{flex:1;min-width:0;font-family:Gendy,Montserrat,sans-serif;font-weight:400;font-size:19px;color:var(--c-head);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.cw-bd{flex:1;overflow-y:auto;overflow-x:hidden;overscroll-behavior-x:none;padding:4px 18px 24px;-webkit-overflow-scrolling:touch;min-width:0}',
      '.cw-page{overflow:hidden;max-width:100vw}.cw-bd input,.cw-bd textarea,.cw-bd select{min-width:0;max-width:100%;box-sizing:border-box}.cw-bd > *{min-width:0;max-width:100%}',
      '.cw-hd{position:relative;z-index:2;background:var(--c-bg)}',
      '.cw-page.cw-ovh{position:fixed}.cw-page.cw-ovh .cw-hd{position:absolute;left:0;right:0;top:0;transition:transform .26s cubic-bezier(.2,.8,.2,1)}',
      '.cw-page.cw-ovh.hd-hide .cw-hd{transform:translateY(calc(-100% + var(--top-safe-pad,0px)))}.cw-page.cw-ovh .cw-hd > *{transition:opacity .15s}.cw-page.cw-ovh.hd-hide .cw-hd > *{opacity:0}',
      '.cw-pills{touch-action:pan-x}',
      /* Class work: the same side menu as the admin page (.adp in mobile-refresh.css). Slides in on phones, stays beside the page on computers */
      '.cwm.is-open .adp{transform:none;visibility:visible}.cwm.is-open .adp-s{opacity:1;visibility:visible}.cwm .adp-me{cursor:default}.cwm .adp-i svg{width:20px!important;height:20px!important}.cwm .adp-av{color:#fff;font-weight:600}.cwm .adp-av img{width:100%;height:100%;object-fit:cover}',
      '@media(min-width:1100px){.cw-page.cwm{width:736px;padding-left:216px;transition:width .24s cubic-bezier(.22,.68,0,1),padding-left .24s cubic-bezier(.22,.68,0,1)}.cw-page.cwm.is-folded{width:580px;padding-left:60px}.cwm.is-folded .adp{width:60px}.cw-page.cw-in{box-shadow:none;animation:none}}',
      '@media(prefers-reduced-motion:reduce){.cw-page.cwm{transition:none}}',
      '.cw-imp{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px 14px;margin:2px 0 14px;border:1px dashed var(--c-line2,#cfd5dd);border-radius:16px;corner-shape:squircle;background:none;color:var(--c-txt)}.cw-imp-ic{color:#1e90ff;flex-shrink:0;display:flex}body.dark-mode .cw-imp{border-color:#3a3a3d}body.dark-mode .cw-imp-ic{color:#f2f2f2}.cw-imp b{display:block;font-size:14.5px;font-weight:600}.cw-imp small{display:block;font-size:12.5px;color:var(--c-sub);margin-top:2px;line-height:1.35}',
      '.cw-f input,.cw-f select,.cw-f textarea{width:100%;min-width:0;max-width:100%}.cw-f input[type=datetime-local],.cw-f input[type=date]{-webkit-appearance:none;appearance:none;display:block}',
      '.cw-ft{flex-shrink:0;padding:10px 18px calc(env(safe-area-inset-bottom,0px) + 14px);display:flex;gap:10px}',
      '.cw-pb{flex:1;height:50px;border:0;border-radius:18px;corner-shape:squircle;background:#1e90ff;color:#fff;font-family:Gendy,Montserrat,sans-serif;font-weight:400;font-size:16px;letter-spacing:.01em}',
      '.cw-pb.g{background:var(--c-surf);color:var(--c-txt)}',
      '.cw-pb:disabled{opacity:.5}',
      'body.dark-mode .cw-pb:not(.g){background:#2f2f32;color:#f2f2f2}',
      'body.dark-mode .cw-pb:disabled{background:#1e1e1e;color:#5f5f64;opacity:1}',
      'body.dark-mode .cw-sm.p{background:#2f2f32;color:#f2f2f2}',
      'body.dark-mode .cw-tog.on{background:#f2f2f2}body.dark-mode .cw-tog.on:after{background:#121212}',
      'body.dark-mode .cw-opt.on .cw-rd{border-color:#f2f2f2}body.dark-mode .cw-opt.on .cw-rd:after{background:#f2f2f2}',
      'body.dark-mode .cw-bar .cw-bn{background:#f2f2f2;color:#121212}',
      'body.dark-mode .cw-dot.cur{outline-color:#f2f2f2}',
      '.cw-pills{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:4px 0 10px}',
      '.cw-pills::-webkit-scrollbar{display:none}',
      /* same pills as Messages and Opportunities: outlined, the chosen one gets a light tint and a coloured outline */
      '.cw-pill{flex-shrink:0;height:38px;padding:0 15px;border-radius:16px;corner-shape:squircle;background:#fff;color:#1f2937;font-family:Gendy,Montserrat,sans-serif;font-size:13px;font-weight:600;border:1px solid rgba(156,163,175,.45);white-space:nowrap}',
      '.cw-pill.on{background:#eef6ff;color:#1e90ff;border-color:#1e90ff}',
      'body.dark-mode .cw-pill{background:#1e1e1e;color:#f2f2f2;border-color:rgba(255,255,255,.18)}',
      'body.dark-mode .cw-pill.on{background:#2e2e2e;color:#fff;border-color:rgba(255,255,255,.5)}',
      '.cw-row{display:flex;align-items:center;gap:13px;width:100%;padding:13px 0;border:0;border-bottom:1px solid var(--c-line);background:none;text-align:left;color:inherit}',
      '.cw-row:last-child{border-bottom:0}',
      '.cw-row .cw-ri{width:24px;display:flex;justify-content:center;color:var(--c-sub);flex-shrink:0}',
      '.cw-row .cw-rm{flex:1;min-width:0}',
      '.cw-row b{display:block;font-size:15px;font-weight:500;color:var(--c-txt);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.cw-row small{display:block;font-size:12.5px;color:var(--c-sub);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.cw-row .cw-rv{font-size:13px;color:var(--c-sub);flex-shrink:0}',
      '.cw-row .cw-ra{color:#c4c8cf;flex-shrink:0;display:flex}',
      '.cw-row.d b{color:#dc2626}',
      '.cw-av{width:36px;height:36px;border-radius:50%;background:#e5e7eb;color:#374151;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;flex-shrink:0;overflow:hidden}',
      'body.dark-mode .cw-av{background:#2f2f32;color:#f2f2f2}',
      '.cw-av img{width:100%;height:100%;object-fit:cover}',
      '.cw-grow{display:flex;align-items:center;gap:13px;width:100%;padding:14px 2px;border-bottom:1px solid rgba(156,163,175,.22);text-align:left;background:none}',
      '.cw-gic{width:46px;height:46px;border-radius:15px;corner-shape:squircle;background:#f3f4f6;color:#1f2937;display:flex;align-items:center;justify-content:center;flex-shrink:0}',
      'body.dark-mode .cw-gic{background:#2a2a2c;color:#f2f2f2}',
      '.cw-gm{flex:1;min-width:0;display:flex;flex-direction:column}.cw-gm b{font-size:15.5px;font-weight:600;color:var(--lw-ink,#111827)}.cw-gm small{font-size:13px;color:#6b7280;margin-top:2px;line-height:1.35}',
      'body.dark-mode .cw-gm b{color:#f2f2f2}body.dark-mode .cw-gm small{color:#9ca3af}',
      '.cw-gav{display:flex;margin-top:9px;padding-left:7px}.cw-gav .cw-av{width:31px;height:31px;font-size:11px;margin-left:-7px;box-shadow:0 0 0 2px #fff}body.dark-mode .cw-gav .cw-av{box-shadow:0 0 0 2px #121212}',
      '.cw-gmore{background:#f3f4f6;color:#4b5563}body.dark-mode .cw-gmore{background:#2a2a2c;color:#d1d5db}.cw-gnone{font-size:12.5px;color:#9ca3af;margin-left:-7px}',
      '.cw-chk{width:22px;height:22px;border-radius:7px;border:2px solid #d1d5db;flex-shrink:0}.cw-chk.on{background:#1e90ff;border-color:#1e90ff;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27white%27 stroke-width=%273%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M5 12l5 5L19 7%27/%3E%3C/svg%3E");background-size:16px;background-position:center;background-repeat:no-repeat}body.dark-mode .cw-chk.on{background-color:#f2f2f2;border-color:#f2f2f2;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23121212%27 stroke-width=%273%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M5 12l5 5L19 7%27/%3E%3C/svg%3E")}',
      '.cw-sec{font-size:12.5px;font-weight:600;color:var(--c-sub);margin:18px 0 2px;text-transform:none}',
      '.cw-top{padding:6px 0 12px;border-bottom:1px solid var(--c-line)}',
      '.cw-kind{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:10px;corner-shape:squircle;background:var(--c-surf);color:var(--c-sub);font-size:12px;font-weight:600}',
      '.cw-h1{font-family:Gendy,Montserrat,sans-serif;font-weight:400;font-size:22px;color:var(--c-ink);margin:10px 0 4px;line-height:1.25}',
      '.cw-meta{font-size:13px;color:var(--c-sub)}',
      '.cw-ins{font-size:14.5px;line-height:1.55;color:var(--c-txt);margin-top:10px;white-space:pre-wrap}',
      '.cw-note{font-size:13px;color:var(--c-sub);line-height:1.5;margin:12px 0}',
      '.cw-score{display:flex;align-items:baseline;gap:8px;margin:14px 0 4px}',
      '.cw-score b{font-family:Gendy,Montserrat,sans-serif;font-weight:400;font-size:38px;color:var(--c-ink)}',
      '.cw-score span{font-size:14px;color:var(--c-sub)}',
      '.cw-f{display:flex;flex-direction:column;gap:6px;margin:12px 0;font-size:12.5px;color:var(--c-sub)}',
      '.cw-f input,.cw-f select,.cw-f textarea{height:44px;border:1px solid var(--c-line);border-radius:14px;corner-shape:squircle;padding:0 13px;font-size:15px;background:var(--c-bg);color:var(--c-txt);outline:none;font-family:inherit}',
      'body.dark-mode .cw-f input,body.dark-mode .cw-f select,body.dark-mode .cw-f textarea{border-color:#2f2f32}',
      '.cw-f textarea{height:auto;min-height:90px;padding:11px 13px;resize:vertical;line-height:1.45}',
      '.cw-f input:focus,.cw-f textarea:focus,.cw-f select:focus{border-color:#1e90ff}',
      '.cw-two{display:flex;gap:10px}.cw-two>*{flex:1;min-width:0}',
      '.cw-opt{display:flex;align-items:center;gap:12px;width:100%;padding:12px 0;border:0;border-bottom:1px solid var(--c-line);background:none;text-align:left;color:inherit}',
      '.cw-opt:last-child{border-bottom:0}',
      '.cw-opt .cw-rd{width:20px;height:20px;border-radius:50%;border:2px solid #c4c8cf;flex-shrink:0;position:relative}',
      '.cw-opt.on .cw-rd{border-color:#1e90ff}.cw-opt.on .cw-rd:after{content:"";position:absolute;inset:3px;border-radius:50%;background:#1e90ff}',
      '.cw-opt b{display:block;font-size:15px;font-weight:500}.cw-opt small{display:block;font-size:12.5px;color:var(--c-sub);margin-top:2px}',
      '.cw-seg{display:inline-flex;background:var(--c-surf);border-radius:12px;corner-shape:squircle;padding:3px;flex-shrink:0}',
      '.cw-seg button{height:30px;padding:0 11px;border:0;border-radius:9px;corner-shape:squircle;background:none;font-size:12.5px;font-weight:600;color:var(--c-sub)}',
      '.cw-seg button.on{background:var(--c-bg);color:var(--c-txt);box-shadow:0 1px 3px rgba(0,0,0,.08)}',
      'body.dark-mode .cw-seg button.on{background:#2f2f32}',
      '.cw-tog{width:46px;height:28px;border-radius:14px;background:#d1d5db;position:relative;border:0;flex-shrink:0;transition:background .15s}',
      '.cw-tog:after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .15s}',
      '.cw-tog.on{background:#1e90ff}.cw-tog.on:after{transform:translateX(18px)}',
      'body.dark-mode .cw-tog{background:#3a3a3d}',
      '.cw-sm{height:32px;padding:0 12px;border-radius:11px;corner-shape:squircle;border:0;background:var(--c-surf);color:var(--c-txt);font-size:13px;font-weight:600;flex-shrink:0}',
      '.cw-sm.p{background:#1e90ff;color:#fff}',
      '.cw-q{padding:14px 0;border-bottom:1px solid var(--c-line)}',
      '.cw-q textarea{width:100%}',
      '.cw-qo{display:flex;align-items:center;gap:10px;margin-top:8px}',
      '.cw-qo input[type=text]{flex:1;height:40px;border:1px solid var(--c-line);border-radius:12px;corner-shape:squircle;padding:0 12px;font-size:14.5px;background:var(--c-bg);color:var(--c-txt);outline:none}',
      '.cw-qo .cw-rd{width:22px;height:22px;border-radius:50%;border:2px solid #c4c8cf;flex-shrink:0;position:relative;background:none}',
      '.cw-qo .cw-rd.on{border-color:#16a34a}.cw-qo .cw-rd.on:after{content:"";position:absolute;inset:3px;border-radius:50%;background:#16a34a}',
      '.cw-qx{width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:0;background:none;color:var(--c-sub)}',
      '.cw-link{display:inline-flex;align-items:center;gap:6px;border:0;background:none;color:#1e90ff;font-size:13.5px;font-weight:600;padding:8px 0;white-space:nowrap}',
      'body.dark-mode .cw-link{color:#f2f2f2}',
      '.cw-tq{font-size:12.5px;color:var(--c-sub);margin:8px 0 6px}',
      '.cw-tqq{font-size:18px;line-height:1.45;color:var(--c-ink);font-weight:500;margin-bottom:16px;white-space:pre-wrap}',
      '.cw-ch{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:12px 14px;margin-bottom:10px;border-radius:18px;corner-shape:squircle;background:var(--c-surf);border:2px solid transparent;text-align:left;color:var(--c-txt);font-size:15px}',
      '.cw-ch.on{border-color:#1e90ff;background:rgba(30,144,255,.08)}',
      'body.dark-mode .cw-ch.on{border-color:#f2f2f2;background:#2f2f32}',
      '.cw-ch.ok{border-color:#16a34a;background:rgba(22,163,74,.08)}.cw-ch.no{border-color:#dc2626;background:rgba(220,38,38,.07)}',
      '.cw-ch .cw-l{width:26px;height:26px;border-radius:9px;corner-shape:squircle;background:var(--c-bg);display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:700;color:var(--c-sub);flex-shrink:0}',
      '.cw-dots{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 14px}',
      '.cw-dot{width:30px;height:30px;border-radius:10px;corner-shape:squircle;border:0;background:var(--c-surf);font-size:12px;font-weight:600;color:var(--c-sub)}',
      '.cw-dot.done{background:rgba(30,144,255,.14);color:#1e90ff}.cw-dot.cur{outline:2px solid #1e90ff}',
      'body.dark-mode .cw-dot.done{background:#2f2f32;color:#f2f2f2}',
      '.cw-tbl{width:100%;border-collapse:collapse;font-size:13px}',
      '.cw-tbl th{font-weight:600;color:var(--c-sub);text-align:left;padding:8px 6px;border-bottom:1px solid var(--c-line);white-space:nowrap}',
      '.cw-tbl td{padding:9px 6px;border-bottom:1px solid var(--c-line);white-space:nowrap}',
      '.cw-tblw{overflow-x:auto;margin:8px -18px 0;padding:0 18px}',
      '.cw-empty{text-align:center;color:var(--c-sub);font-size:14px;padding:40px 10px;line-height:1.5}',
      '.cw-tag{display:inline-block;font-size:11px;font-weight:600;padding:2px 7px;border-radius:7px;background:rgba(220,38,38,.1);color:#dc2626;margin-left:6px;vertical-align:1px}',
      /* chat cards */
      '.cw-card{display:flex;align-items:center;gap:11px;width:100%;min-width:230px;max-width:320px;padding:11px 12px;border-radius:18px;corner-shape:squircle;background:#fff;border:1px solid #eceef1;text-align:left;color:#1f2937}',
      'body.dark-mode .cw-card{background:#1e1e1e;border-color:#2f2f32;color:#e6e6e6}',
      '.cw-card .cw-ci{width:28px;height:40px;border-radius:13px;corner-shape:squircle;background:transparent;color:#6b7280;display:flex;align-items:center;justify-content:center;flex-shrink:0}',
      'body.dark-mode .cw-card .cw-ci{background:transparent;color:#a1a1aa}',
      /* the kind (Quiz, Assignment...) is the bold line; the title you typed is plain and smaller */
      '.cw-card small{display:block;font-size:14.5px;color:inherit;font-weight:700}',
      '.cw-card b{display:block;font-size:12.5px;font-weight:400;color:#4b5563;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}',
      'body.dark-mode .cw-card b{color:#d1d5db}',
      '.cw-card em{display:block;font-style:normal;font-size:12px;color:#6b7280;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.cw-card .cw-co{font-family:Gendy,Montserrat,sans-serif;font-size:13px;color:#111827;background:#f1f2f4;border-radius:14px;corner-shape:squircle;padding:7px 12px;flex-shrink:0}',
      'body.dark-mode .cw-card .cw-co{color:#f2f2f2;background:#2a2a2d}',
      /* bars under the chat header */
      '.cw-bar{display:flex;align-items:center;gap:10px;width:100%;padding:9px 14px;border:0;border-bottom:1px solid #eceef1;background:#fff;text-align:left;color:#1f2937}',
      '.cw-gacts{display:flex;gap:8px;padding:8px 14px;border-bottom:1px solid #eceef1;background:#fff;overflow-x:auto;scrollbar-width:none}.cw-gacts::-webkit-scrollbar{display:none}',
      '.cw-gacts button{flex-shrink:0;display:flex;align-items:center;gap:6px;height:34px;padding:0 13px;border-radius:12px;corner-shape:squircle;border:1px solid rgba(156,163,175,.45);background:#fff;color:#1f2937;font-family:Gendy,Montserrat,sans-serif;font-size:13px;white-space:nowrap;max-width:70vw;overflow:hidden;text-overflow:ellipsis}',
      '.cw-gacts button span{overflow:hidden;text-overflow:ellipsis}',
      'body.dark-mode .cw-gacts{background:#121212;border-bottom-color:#262626}body.dark-mode .cw-gacts button{background:#1e1e1e;color:#f2f2f2;border-color:rgba(255,255,255,.32)}',
      'body.dark-mode .cw-bar{background:#121212;border-color:#262626;color:#e6e6e6}',
      '.cw-bar .cw-bi{color:#1e90ff;display:flex;flex-shrink:0}',
      'body.dark-mode .cw-bar .cw-bi{color:#f2f2f2}',
      '.cw-bar .cw-bm{flex:1;min-width:0}',
      '.cw-bar b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.cw-bar small{display:block;font-size:11.5px;color:#6b7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.cw-bar .cw-bn{min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#1e90ff;color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center}',
      '.cw-bar .cw-ra{color:#c4c8cf;display:flex}',
      '.cw-ro{padding:12px 16px calc(env(safe-area-inset-bottom,0px) + 12px);text-align:center;font-size:13px;color:#6b7280;border-top:1px solid #eceef1}',
      'body.dark-mode .cw-ro{border-color:#262626;color:#9aa3b2}',
      '.cw-timer{display:inline-flex;align-items:center;gap:4px}',
      '.cw-timer .cw-tt{font-family:Gendy,Montserrat,sans-serif;font-size:18px;color:var(--c-head);font-variant-numeric:tabular-nums}',
      '.cw-timer .cw-tt.low{color:#dc2626}',
      '.cw-timer.off .cw-tt{display:none}',
      '.cw-timer .cw-eye{width:36px;height:36px;display:flex;align-items:center;justify-content:center;border:0;background:none;color:var(--c-head)}'
    ].join('\n');
    document.head.appendChild(st);
  })();

  /* ---------------- pages ---------------- */
  var pages = [], work = null;   // work: the Class work page while it is open, with its side menu
  function page(o){
    var el = document.createElement('div'); el.className = 'cw-page'; el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="cw-hd"><button class="cw-b no-circ" data-back aria-label="Back"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.5L3.8 12l7.2 7.5M4.8 12h15.4"/></svg></button><div class="cw-ttl">' + esc(o.title || '') + '</div><div class="cw-hr"></div></div><div class="cw-dcrumb"></div><div class="cw-bd"></div><div class="cw-ft" style="display:none"></div>';
    document.body.appendChild(el);
    var api = { el: el, body: el.querySelector('.cw-bd'), right: el.querySelector('.cw-hr'), closed: false };
    api.close = function(){ if (api.closed) return; api.closed = true; el.remove(); pages = pages.filter(function(p){ return p !== api; }); if (o.onClose) o.onClose(); if (work) work.sync(); };
    api.title = function(t){ el.querySelector('.cw-ttl').textContent = t; };
    api.foot = function(btns){
      var ft = el.querySelector('.cw-ft');
      btns = (btns || []).filter(Boolean);
      ft.style.display = btns.length ? 'flex' : 'none';
      ft.innerHTML = btns.map(function(b, i){ return '<button class="cw-pb' + (b.ghost ? ' g' : '') + '" data-f="' + i + '"' + (b.disabled ? ' disabled' : '') + '>' + esc(b.label) + '</button>'; }).join('');
      ft.querySelectorAll('[data-f]').forEach(function(b){ b.onclick = function(){ var it = btns[+b.dataset.f]; if (it && it.run) it.run(b); }; });
    };
    el.querySelector('[data-back]').onclick = api.close;
    // Phones: the header floats over the page and slides away while you scroll down, and comes back
    // when you scroll up (moving it never changes the page's layout, so nothing jumps or bounces)
    (function(){
      var bd = api.body, hd = el.querySelector('.cw-hd'), last = 0, acc = 0;
      function fit(){
        if (isDesk()) { el.classList.remove('cw-ovh'); bd.style.paddingTop = ''; return; }
        el.classList.add('cw-ovh');
        var h = hd.getBoundingClientRect().height;
        if (h) bd.style.paddingTop = h + 'px';
      }
      requestAnimationFrame(fit);
      try { new ResizeObserver(fit).observe(hd); } catch (e) {}
      window.addEventListener('resize', fit);
      bd.addEventListener('scroll', function(){
        if (isDesk()) return;
        var y = Math.max(0, bd.scrollTop), dy = y - last; last = y;
        if (y <= 8) { show(); acc = 0; return; }
        acc = (dy > 0) === (acc > 0) ? acc + dy : dy;
        if (acc > 10 && y > 16) { hide(); acc = 0; } else if (acc < -10) { show(); acc = 0; }
      }, { passive: true });
      function hide(){ if (!el.classList.contains('hd-hide')) el.classList.add('hd-hide'); }
      function show(){ if (el.classList.contains('hd-hide')) el.classList.remove('hd-hide'); }
    })();
    pages.push(api); if (work) requestAnimationFrame(function(){ if (work) work.sync(); });
    // Desktop: the same breadcrumb header as every other desktop page (Parent | Page, thin line under it)
    api.crumbs = (function(){
      var root = o.root;
      if (!root) { try { var cm = (typeof convoMeta !== 'undefined' && typeof activeConvoId !== 'undefined') ? convoMeta[activeConvoId] : null; root = cm && cm.name ? cm.name : 'Messages'; } catch (e) { root = 'Messages'; } }
      var list = [{ label: root, page: null }];
      pages.slice(0, -1).forEach(function(pp){ list.push({ label: pp.el.querySelector('.cw-ttl').textContent, page: pp }); });
      return list;
    })();
    (function(){
      var box = el.querySelector('.cw-dcrumb');
      box.innerHTML = '<div class="cw-crumb"></div><div class="cw-dhr"></div>';
      if (isDesk()) api.right = box.querySelector('.cw-dhr');   // header actions (like Edit) sit right of the breadcrumb on desktop
    })();
    api.paintCrumb = function(){
      var cr = el.querySelector('.cw-crumb'), t = el.querySelector('.cw-ttl').textContent;
      cr.innerHTML = api.crumbs.map(function(c, i){ return '<button type="button" data-ci="' + i + '">' + esc(c.label) + '</button><i>|</i>'; }).join('') + '<b>' + esc(t) + '</b>';
      cr.querySelectorAll('[data-ci]').forEach(function(b){ b.onclick = function(){
        var c = api.crumbs[+b.dataset.ci];
        var idx = c.page ? pages.indexOf(c.page) : -1;
        pages.slice(idx + 1).reverse().forEach(function(pp){ pp.close(); });
      }; });
    };
    api.paintCrumb();
    var _t = api.title; api.title = function(t){ _t(t); api.paintCrumb(); };
    if (o.foot) api.foot(o.foot);
    return api;
  }
  function closeAll(){ pages.slice().forEach(function(p){ p.close(); }); }
  CW.closeAll = closeAll; CW.page = page; CW.notify = notify;   // used by collab-home.js
  function loading(p){ p.body.innerHTML = '<div class="cw-empty">Loading...</div>'; }
  function rowHTML(o){
    return '<button class="cw-row' + (o.danger ? ' d' : '') + '"' + (o.id ? ' data-r="' + o.id + '"' : '') + '>' +
      (o.av != null ? o.av : '<span class="cw-ri">' + (o.icon || '') + '</span>') +
      '<span class="cw-rm"><b>' + esc(o.label) + (o.tag ? '<span class="cw-tag">' + esc(o.tag) + '</span>' : '') + '</b>' + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span>' +
      (o.val ? '<span class="cw-rv">' + esc(o.val) + '</span>' : '') + (o.right || '') + (o.noArrow ? '' : '<span class="cw-ra">' + ic('arrow', 16, 2.4) + '</span>') + '</button>';
  }
  function bind(root, map){ root.querySelectorAll('[data-r]').forEach(function(b){ var f = map[b.dataset.r]; if (f) b.onclick = function(e){ f(e, b); }; }); }
  function avatar(m){
    var n = (m && m.name) || '?', init = n.split(/\s+/).map(function(x){ return x[0] || ''; }).join('').slice(0, 2).toUpperCase();
    var ph = m && (m.photo || m.avatar);
    var hasPh = ph && /^https:\/\//.test(ph);
    return '<span class="cw-av' + (hasPh ? '' : ' ' + avTint(n)) + '">' + (hasPh ? '<img src="' + esc(ph) + '" alt="">' : esc(init)) + '</span>';
  }

  /* ---------------- dates ---------------- */
  function fmtWhen(iso){
    if (!iso) return '';
    var d = new Date(iso), now = new Date();
    var t = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    var day0 = function(x){ return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
    var diff = Math.round((day0(d) - day0(now)) / 86400000);
    if (diff === 0) return 'today at ' + t;
    if (diff === 1) return 'tomorrow at ' + t;
    if (diff === -1) return 'yesterday at ' + t;
    if (diff > 1 && diff < 7) return d.toLocaleDateString(undefined, { weekday: 'long' }) + ' at ' + t;
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' at ' + t;
  }
  function dueLabel(w){
    if (!w) return '';
    if (w.closed) return 'Closed';
    if (w.kind === 'practice') return 'Practice, no marks';
    if (!w.due_at) return 'No due date';
    return (Date.parse(w.due_at) < Date.now() ? 'Was due ' : 'Due ') + fmtWhen(w.due_at);
  }
  function toLocalInput(iso){ if (!iso) return ''; var d = new Date(iso); var p = function(n){ return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function ago(iso){ return window.LW && LW.ago ? LW.ago(Date.parse(iso)) : fmtWhen(iso); }

  /* =====================================================================
     Roles and permissions
     ===================================================================== */
  CW.isAdmin = function(cid, depth){
    var m = meta(cid); if (!m || !isCollab(cid)) return false;
    if (isMeId(m.createdBy)) return true;
    var my = me().id;
    var mm = (m.members || []).find(function(x){ return x.mine || (my && x.otherUserId === my); });
    if (mm && mm.role === 'admin') return true;
    if (m.parentId && !(depth > 2)) return CW.isAdmin(m.parentId, (depth || 0) + 1);
    return false;
  };
  var PERMS = [
    ['messages', 'Send messages'],
    ['calls', 'Start calls'],
    ['schedule', 'Schedule calls'],
    ['livefiles', 'Create and share live files'],
    ['livetasks', 'Give tasks in live files'],
    ['media', 'Share media and docs'],
    ['pin', 'Pin messages'],
    ['add', 'Add people'],
    ['edit', 'Edit name, photo and description'],
    ['work', 'Create tasks and quizzes'],
    ['report', 'See the class report'],
    ['present', 'Present slides and share screen', 'In calls'],
    ['board', 'Draw on the whiteboard', 'In calls']
  ];
  var PHRASE = { messages: 'send messages', calls: 'start calls', schedule: 'schedule calls', livefiles: 'make live files', livetasks: 'give tasks', media: 'share media and documents', pin: 'pin messages', add: 'add people', edit: 'change the name, photo or description', work: 'set work', present: 'present or share their screen', board: 'draw on the whiteboard' };
  function permDefault(m, k){
    if (k === 'messages' || k === 'calls' || k === 'livefiles' || k === 'media' || k === 'board') return 'everyone';
    if (k === 'present') return m.parentId ? 'everyone' : 'admins';
    if (k === 'add') return m.membersCanAdd ? 'everyone' : 'admins';
    if (k === 'schedule' || k === 'livetasks') return m.parentId ? 'everyone' : 'admins';
    if (k === 'report') return 'own';
    return 'admins';
  }
  function permVal(m, k){ var p = (m && m.perms) || {}; return p[k] || permDefault(m || {}, k); }
  CW.allows = function(cid, k){
    if (!isCollab(cid)) return true;
    var m = meta(cid); if (!m) return true;
    if (CW.isAdmin(cid)) return true;
    return permVal(m, k) === 'everyone';
  };
  // Same check for someone else (used to trust signals other people send in a call)
  CW.userIsAdmin = function(cid, uid, depth){
    var m = meta(cid); if (!m || !isCollab(cid) || !uid) return false;
    if (m.createdBy && m.createdBy !== 'me' && m.createdBy === uid) return true;
    if (isMeId(m.createdBy) && uid === me().id) return true;
    var mm = (m.members || []).find(function(x){ return x.otherUserId === uid || (x.mine && uid === me().id); });
    if (mm && mm.role === 'admin') return true;
    if (m.parentId && !(depth > 2)) return CW.userIsAdmin(m.parentId, uid, (depth || 0) + 1);
    return false;
  };
  CW.allowsUser = function(cid, k, uid){
    if (!isCollab(cid)) return true;
    var m = meta(cid); if (!m) return true;
    if (CW.userIsAdmin(cid, uid)) return true;
    return permVal(m, k) === 'everyone';
  };
  CW.adminIds = function(cid){
    var m = meta(cid); if (!m || !isCollab(cid)) return [];
    var out = [];
    if (m.createdBy && m.createdBy !== 'me') out.push(m.createdBy);
    (m.members || []).forEach(function(x){ if (x.role === 'admin' && x.otherUserId && out.indexOf(x.otherUserId) < 0) out.push(x.otherUserId); });
    if (m.parentId) CW.adminIds(m.parentId).forEach(function(u){ if (out.indexOf(u) < 0) out.push(u); });
    return out;
  };
  CW.guard = function(cid, k){
    if (CW.allows(cid, k)) return true;
    toast('Only admins can ' + (PHRASE[k] || 'do that') + ' here');
    return false;
  };

  function nonAdminMembers(cid){
    var m = meta(cid); if (!m) return [];
    return (m.members || []).filter(function(x){ return x.otherUserId && x.role !== 'admin' && x.otherUserId !== m.createdBy && !(x.mine && CW.isAdmin(cid)); });
  }
  function adminMembers(cid){
    var m = meta(cid); if (!m) return [];
    var my = me().id;
    return (m.members || []).map(function(x){ return x.mine && !x.otherUserId ? Object.assign({}, x, { otherUserId: my }) : x; })
      .filter(function(x){ return x.otherUserId && (x.role === 'admin' || x.otherUserId === m.createdBy || (x.otherUserId === my && CW.isAdmin(cid))); });
  }
  function memberName(cid, uid){
    var m = meta(cid); var x = m && (m.members || []).find(function(y){ return y.otherUserId === uid; });
    if (x) return x.name || 'Member';
    if (uid === me().id) return me().name;
    return 'Member';
  }
  function memberObj(cid, uid){ var m = meta(cid); return (m && (m.members || []).find(function(y){ return y.otherUserId === uid; })) || { name: memberName(cid, uid) }; }

  /* ---------------- notices ---------------- */
  async function notify(uids, o){
    var my = me(), rows = [];
    (uids || []).forEach(function(u){ if (!u || u === my.id || rows.some(function(r){ return r.user_id === u; })) return;
      rows.push({ user_id: u, sender_id: my.id, type: o.type, title: o.title, message: String(o.message || '').slice(0, 400), metadata: Object.assign({ collabId: o.collabId, workId: o.workId || null, name: my.name }, o.meta || {}) });
    });
    if (!rows.length) return;
    try { await sb().from('notifications').insert(rows); } catch (e) { console.warn('cw notify', e); }
    rows.forEach(function(r){ try { if (typeof sendPushTo === 'function') sendPushTo(r.user_id, { title: o.pushTitle || o.title, body: String(o.message || '').slice(0, 160), tag: 'cw-' + (o.workId || o.collabId), data: { type: o.type, kind: 'collabwork', workId: o.workId || null, collabId: o.collabId } }); } catch (e) {} });
  }
  CW.openFromNotice = function(n){
    if (n.workId) return CW.openWork(n.workId);
    if (n.type === 'cw_join' && n.collabId) return openChat(n.collabId, function(){ CW.openRequests(n.collabId); });
    if (n.collabId) openChat(n.collabId);
  };
  async function openChat(cid, after){
    if (!meta(cid) && typeof loadMyCollaborations === 'function') { try { await loadMyCollaborations(); } catch (e) {} }
    if (!meta(cid)) { toast("That collaboration isn't available"); return; }
    closeAll();
    try { if (typeof closeConvoProfile === 'function' && document.querySelector('.mg-cphead')) closeConvoProfile(); } catch (e) {}
    try { openConversation(cid); } catch (e) { console.warn(e); }
    if (after) setTimeout(after, 250);
  }
  CW.openChat = openChat;

  /* ---------------- posting a card in the chat ---------------- */
  async function postCard(cid, w, note){
    try {
      var m = meta(cid); if (!m) return false;
      var att = [{ type: 'stitch/work', name: String(w.title || '').slice(0, 140), workId: w.id, kind: w.kind, groups: w.mode === 'groups' }];
      var text = note || '';
      var localId = 'lm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      var msg = { from: 'me', text: text, attachments: att, time: Date.now(), read: false, localId: localId };
      (conversationMessages[cid] = conversationMessages[cid] || []).push(msg);
      try { queueSaveUserState(); } catch (e) {}
      try { refreshConvoLogIfOpen(cid); } catch (e) {}
      try { updateConvoPreview(cid, CW.previewText(att[0])); } catch (e) {}
      var rec = (m.members || []).filter(function(x){ return !x.mine && x.otherUserId; });
      var res = await Promise.all(rec.map(function(x){ return sendMessageRemote(cid, x.otherUserId, text, null, null, att, localId); }));
      if (rec.length && res.every(function(x){ return !x; })) msg.unsent = true;
      try { refreshConvoLogIfOpen(cid); } catch (e) {}
      return !msg.unsent;
    } catch (e) { console.warn('cw card', e); return false; }
  }
  CW.previewText = function(a){ var k = KIND[a && a.kind] ? a.kind : 'assignment'; return 'New ' + KIND[k].noun + (a && a.name ? ': ' + a.name : ''); };

  var cardCache = {};
  CW.chatCardHTML = function(list){
    var html = (list || []).map(function(a){
      if (!isUuid(a.workId)) return '';
      var k = KIND[a.kind] ? a.kind : 'assignment';
      return '<button type="button" class="cw-card" onclick="event.stopPropagation();CW.openWork(\'' + a.workId + '\')"><span class="cw-ci">' + (a.groups ? people(22) : ic(k === 'assignment' ? 'doc' : 'check', 22)) + '</span>' +
        (function(){ var nm = a.name || KIND[k].label, has = nm.toLowerCase().indexOf(KIND[k].label.toLowerCase()) >= 0;
          // the kind is only shown on its own line when the title doesn't already say it
          var top = has ? (a.groups ? 'In groups' : '') : KIND[k].label + (a.groups ? ', in groups' : '');
          return '<span style="min-width:0;flex:1">' + (top ? '<small>' + top + '</small><b>' : '<b class="cw-ct">') + esc(nm) + '</b>'; })() + '<em data-cwcard="' + a.workId + '">' + esc(cardCache[a.workId] || 'Tap to open') + '</em></span><span class="cw-co">Open</span></button>';
    }).join('');
    setTimeout(fillCards, 30);
    return html;
  };
  var fillT = null;
  function fillCards(){
    var els = document.querySelectorAll('[data-cwcard]'); if (!els.length) return;
    var need = [];
    els.forEach(function(e){ var id = e.dataset.cwcard; if (cardCache[id]) e.textContent = cardCache[id]; else if (need.indexOf(id) < 0) need.push(id); });
    if (!need.length || fillT) return;
    fillT = setTimeout(async function(){
      fillT = null;
      try {
        var r = await sb().from('collab_work').select('id,kind,due_at,closed').in('id', need);
        (r.data || []).forEach(function(w){ cardCache[w.id] = dueLabel(w); });
        need.forEach(function(id){ if (!cardCache[id]) cardCache[id] = 'No longer available'; });
        document.querySelectorAll('[data-cwcard]').forEach(function(e){ if (cardCache[e.dataset.cwcard]) e.textContent = cardCache[e.dataset.cwcard]; });
      } catch (e) {}
    }, 200);
  }

  /* =====================================================================
     Group info rows
     ===================================================================== */
  function infoRow(icon, label, val, onclick, danger){
    return '<button onclick="' + onclick + '" class="cp-row cp-press w-full flex items-center text-left' + (danger ? ' cp-row-danger' : '') + '" style="gap:14px;padding:13px 0;">' +
      '<span class="cp-ico flex items-center justify-center flex-shrink-0" style="width:24px;">' + icon + '</span>' +
      '<span class="cp-lbl flex-1 min-w-0 truncate" style="font-size:15px;font-weight:500;">' + esc(label) + '</span>' +
      (val ? '<span class="cp-val flex-shrink-0" style="font-size:13px;"' + (val.id ? ' id="' + val.id + '"' : '') + '>' + esc(typeof val === 'object' ? val.text : val) + '</span>' : '') +
      (danger ? '' : (typeof RowArrow === 'function' ? RowArrow('w-4 h-4 text-gray-300 flex-shrink-0') : '')) + '</button>';
  }
  CW.infoRowsHTML = function(cid){
    if (!isCollab(cid)) return '';
    var m = meta(cid); if (!m) return '';
    if (m.parentId) {
      var pm = meta(m.parentId);
      setTimeout(function(){ groupDocInfo(cid); }, 50);
      return '<div class="mg-sec"><span>Group</span></div><div class="flat-list cp-list mg-rows">' +
        (m.project ? infoRow(ic('star'), 'Project', { text: m.project.length > 26 ? m.project.slice(0, 25) + '...' : m.project }, "CW.showProject('" + cid + "')") : '') +
        (window.CH ? infoRow(CH.icon, 'Who is doing what', CH.countHTML(cid), "CH.openParts('" + cid + "')") : '') +
        infoRow(ic('doc'), 'Group document', '', "CW.openGroupDoc('" + cid + "')") +
        (m.workId ? infoRow(ic('hand'), 'Submit work', { id: 'cw-gstat', text: '' }, "CW.handInGroup('" + cid + "')") : '') +
        (pm ? infoRow(ic('share'), 'Share to ' + (pm.name || 'the collaboration'), '', "CW.shareGroupWork('" + cid + "')") : '') +
        (pm ? infoRow(people(22), 'Back to ' + (pm.name || 'the collaboration'), '', "CW.openChat('" + m.parentId + "')") : '') +
        '</div>';
    }
    setTimeout(function(){ countGroups(cid); }, 60);
    return '<div class="mg-sec"><span>Class</span></div><div class="flat-list cp-list mg-rows">' +
      infoRow(ic('check'), 'Class work', '', "CW.openList('" + cid + "')") +
      (window.CH ? infoRow(CH.icon, 'Who is doing what', CH.countHTML(cid), "CH.openParts('" + cid + "')") : '') +
      infoRow(people(22), 'Groups', { id: 'cw-gcount', text: '' }, "CW.openGroups('" + cid + "')") +
      infoRow(ic('files'), 'Live files', '', "CW.openLiveFiles('" + cid + "')") +
      infoRow(ic('cal'), 'Scheduled calls', '', "CW.openCalls('" + cid + "')") +
      infoRow(ic('chart'), 'Class report', '', "CW.openReport('" + cid + "')") +
      '</div>';
  };
  async function countGroups(cid){
    try {
      var list = await loadGroups(cid);
      var el = document.getElementById('cw-gcount'); if (!el) return;
      el.textContent = list.length ? list.length + (list.length === 1 ? ' group' : ' groups') : (CW.isAdmin(cid) ? 'Make groups' : 'None yet');
    } catch (e) {}
  }
  CW.adminRowsHTML = function(cid){
    if (!isCollab(cid) || !CW.isAdmin(cid)) return '';
    var m = meta(cid); if (!m || m.parentId) return '';
    setTimeout(function(){ countRequests(cid); }, 50);
    return '<div class="mg-sec"><span>Admin</span></div><div class="flat-list cp-list mg-rows">' +
      infoRow(ic('shield'), 'Member permissions', '', "CW.openPerms('" + cid + "')") +
      infoRow(people(22), 'Join requests', { id: 'cw-jr-count', text: (m.perms && m.perms.approve) ? '' : 'Off' }, "CW.openRequests('" + cid + "')") +
      infoRow(ic('link'), 'Collaboration link', '', "CW.openInvite('" + cid + "')") +
      '</div>';
  };
  async function countRequests(cid){
    try {
      var r = await sb().from('collab_join_requests').select('user_id', { count: 'exact', head: true }).eq('collab_id', cid);
      var el = document.getElementById('cw-jr-count'); if (!el) return;
      if (r.count) el.textContent = String(r.count);
    } catch (e) {}
  }
  CW.openLiveFiles = function(cid){ if (window.LW) LW.openWorkSheet(cid); };

  /* ---------------- member actions ---------------- */
  CW.memberMenu = function(ev, uid, name){
    var cid = typeof activeConvoId !== 'undefined' ? activeConvoId : null;
    if (!cid || !uid) return;
    var m = meta(cid), x = (m.members || []).find(function(y){ return y.otherUserId === uid; });
    var isAdm = x && x.role === 'admin';
    var anchor = (ev && ev.currentTarget) || document.body; anchor.title = name;
    LW.menu(anchor, [
      { label: isAdm ? 'Remove as admin' : 'Make admin', icon: 'users', run: function(){ setRole(cid, uid, isAdm ? 'member' : 'admin', name); } },
      { label: 'Remove from the group', icon: 'x', danger: true, run: function(){ if (typeof removeCollabMemberTap === 'function') removeCollabMemberTap(uid, name); } }
    ]);
  };
  async function setRole(cid, uid, role, name){
    var r = await sb().from('collaboration_members').update({ role: role }).eq('collab_id', cid).eq('user_id', uid);
    if (r.error) { toast("That didn't work. Try again."); return; }
    var m = meta(cid), x = (m.members || []).find(function(y){ return y.otherUserId === uid; }); if (x) x.role = role;
    try { queueSaveUserState(); } catch (e) {}
    try { if (typeof sendGroupSystemEvent === 'function') sendGroupSystemEvent(cid, me().name + (role === 'admin' ? ' made ' + name + ' an admin' : ' removed ' + name + ' as admin')); } catch (e) {}
    toast(role === 'admin' ? name + ' is now an admin' : name + ' is no longer an admin');
    try { if (typeof openCollabMembers === 'function' && document.querySelector('[onclick="openAddCollabMembers()"], [onclick^="CW.memberMenu"]')) openCollabMembers(); } catch (e) {}
  }

  /* ---------------- member permissions ---------------- */
  CW.openPerms = function(cid){
    var m = meta(cid); if (!m) return;
    var p = page({ title: 'Member permissions' });
    function draw(){
      var perms = Object.assign({}, m.perms || {});
      p.body.innerHTML = '<div class="cw-note">Admins can always do everything. Choose what members can do.</div>' +
        '<div>' + PERMS.map(function(it){
          var k = it[0], v = permVal(m, k);
          var opts = k === 'report' ? [['own', 'Own only'], ['everyone', 'Everyone']] : [['everyone', 'Everyone'], ['admins', 'Admins']];
          return '<div class="cw-row" style="cursor:default"><span class="cw-rm"><b style="white-space:normal">' + esc(it[1]) + '</b>' + (k === 'report' ? '<small>Who members can see in the report</small>' : (it[2] ? '<small>' + esc(it[2]) + '</small>' : '')) + '</span><span class="cw-seg">' +
            opts.map(function(o){ return '<button data-k="' + k + '" data-v="' + o[0] + '" class="' + (v === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</span></div>';
        }).join('') + '</div>' +
        '<div class="cw-sec">Joining</div>' +
        '<div class="cw-row" style="cursor:default"><span class="cw-rm"><b style="white-space:normal">Approve people before they join</b><small>New people wait until an admin lets them in</small></span><button class="cw-tog' + (perms.approve ? ' on' : '') + '" data-tog aria-label="Approve people before they join"></button></div>';
      p.body.querySelectorAll('[data-k]').forEach(function(b){ b.onclick = function(){ save(b.dataset.k, b.dataset.v); }; });
      p.body.querySelector('[data-tog]').onclick = function(){ save('approve', !(m.perms || {}).approve); };
    }
    async function save(k, v){
      var before = Object.assign({}, m.perms || {});
      var next = Object.assign({}, before); next[k] = v;
      m.perms = next; draw();
      var upd = { perms: next };
      if (k === 'add') { upd.members_can_add = v === 'everyone'; m.membersCanAdd = v === 'everyone'; }
      var r = await sb().from('collaborations').update(upd).eq('id', cid);
      if (r.error) { m.perms = before; draw(); toast("That didn't save. Try again."); return; }
      try { queueSaveUserState(); } catch (e) {}
    }
    draw();
  };

  /* ---------------- join requests ---------------- */
  CW.openRequests = async function(cid){
    var m = meta(cid); if (!m) return;
    var p = page({ title: 'Join requests' });
    async function load(){
      loading(p);
      var r = await sb().from('collab_join_requests').select('user_id,name,photo,created_at').eq('collab_id', cid).order('created_at');
      var list = r.data || [];
      var on = !!(m.perms && m.perms.approve);
      p.body.innerHTML = (on ? '' : '<div class="cw-note">Anyone with the invite link joins straight away. Turn on "Approve people before they join" in Member permissions to check people first.</div>') +
        (list.length ? list.map(function(x){
          return '<div class="cw-row" style="cursor:default">' + avatar(x) + '<span class="cw-rm"><b>' + esc(x.name || 'Someone') + '</b><small>Asked ' + esc(ago(x.created_at)) + '</small></span>' +
            '<button class="cw-sm" data-no="' + x.user_id + '">Decline</button><button class="cw-sm p" data-yes="' + x.user_id + '">Let in</button></div>';
        }).join('') : '<div class="cw-empty">No one is waiting to join.</div>') +
        (on ? '' : '<button class="cw-link" data-perm>Open member permissions</button>');
      p.body.querySelectorAll('[data-yes],[data-no]').forEach(function(b){ b.onclick = function(){ answer(b.dataset.yes || b.dataset.no, !!b.dataset.yes, list); }; });
      var pb = p.body.querySelector('[data-perm]'); if (pb) pb.onclick = function(){ p.close(); CW.openPerms(cid); };
    }
    async function answer(uid, yes, list){
      var r = await sb().rpc('answer_collab_join', { p_collab_id: cid, p_user: uid, p_accept: yes });
      if (r.error || !r.data || (r.data.status !== 'accepted' && r.data.status !== 'declined')) { toast("That didn't work. Try again."); return; }
      if (yes) {
        var x = list.find(function(y){ return y.user_id === uid; }) || {};
        if (!(m.members || []).some(function(y){ return y.otherUserId === uid; })) (m.members = m.members || []).push({ otherUserId: uid, name: x.name || 'Member', photo: x.photo || null, avatarBg: 'bg-blue-100', icon: 'user', role: 'member' });
        try { queueSaveUserState(); } catch (e) {}
        try { if (typeof sendGroupSystemEvent === 'function') sendGroupSystemEvent(cid, me().name + ' let ' + (x.name || 'someone') + ' in'); } catch (e) {}
        try { sendPushTo(uid, { title: m.name || 'Collaboration', body: 'You were let into ' + (m.name || 'the collaboration'), tag: 'cw-join-' + cid, data: { kind: 'collab_join', convoId: cid } }); } catch (e) {}
      }
      load();
    }
    load();
  };

  /* ---------------- group link (invite) ---------------- */
  function inviteLink(cid){
    if (typeof buildCollabInviteLink === 'function') return buildCollabInviteLink(cid);
    var m = meta(cid) || {}; return location.origin + '/?joinCollab=' + encodeURIComponent(cid) + (m.inviteKey ? '&k=' + encodeURIComponent(m.inviteKey) : '');
  }
  function copyText(t, done){
    try { navigator.clipboard.writeText(t).then(function(){ toast(done || 'Copied'); }, function(){ toast(t); }); } catch (e) { toast(t); }
  }
  function loadQR(){ return new Promise(function(res, rej){ if (typeof QRCode !== 'undefined') return res(); var sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; sc.onload = function(){ res(); }; sc.onerror = rej; document.head.appendChild(sc); }); }
  CW.openInvite = function(cid){
    var m = meta(cid); if (!m) return;
    var admin = CW.isAdmin(cid);
    var p = page({ title: 'Collaboration link' });
    function draw(){
      var link = inviteLink(cid), approve = !!(m.perms && m.perms.approve);
      var av = m.photo && /^(https:|data:image)/.test(m.photo) ? '<img src="' + esc(m.photo) + '" style="width:64px;height:64px;border-radius:50%;object-fit:cover;flex:none">' : '<span class="cw-av" style="width:64px;height:64px;color:var(--c-sub)">' + people(28) + '</span>';
      p.body.innerHTML = '<div style="display:flex;align-items:center;gap:14px;padding:10px 0 16px;border-bottom:1px solid var(--c-line)">' + av +
        '<div style="min-width:0"><div style="font-size:16.5px;font-weight:600;color:var(--c-ink);margin-bottom:4px">' + esc(m.name || 'Collaboration') + '</div><div style="font-size:13px;color:#1e90ff;word-break:break-all;line-height:1.45" data-link>' + esc(link) + '</div></div></div>' +
        rowHTML({ id: 'copy', icon: ic('copy'), label: 'Copy link', noArrow: true }) +
        rowHTML({ id: 'send', icon: ic('send'), label: 'Send in a Stittch chat', noArrow: true }) +
        rowHTML({ id: 'share', icon: ic('share'), label: 'Share link', sub: 'WhatsApp, SMS, email and more', noArrow: true }) +
        rowHTML({ id: 'qr', icon: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6" height="6" rx="1.2"/><rect x="14" y="4" width="6" height="6" rx="1.2"/><rect x="4" y="14" width="6" height="6" rx="1.2"/><path d="M14 14h2v2h-2zM18 14h2M14 18h2M18 18h2v2"/></svg>', label: 'QR code', noArrow: true }) +
        (admin ? rowHTML({ id: 'reset', icon: '<span style="color:#dc2626;display:flex">' + ic('x') + '</span>', label: 'Reset link', sub: 'The old link stops working', danger: true, noArrow: true }) : '') +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin:22px 0 6px"><div style="font-size:15px;font-weight:600;color:var(--c-ink)">Who can join</div>' + (admin ? '<button class="cw-sm" data-edit>Edit</button>' : '') + '</div>' +
        '<div style="display:flex;gap:12px;align-items:flex-start;padding:8px 0;color:var(--c-sub)">' + ic('shield', 20) + '<span style="font-size:13.5px;line-height:1.5">' + (approve ? 'An admin approves people before they join.' : 'People do not need admin approval to join. Joining is free.') + '</span></div>' +
        '<div style="display:flex;gap:12px;align-items:flex-start;padding:8px 0;color:var(--c-sub)">' + people(20) + '<span style="font-size:13.5px;line-height:1.5">' + (CW.allowsAll(cid, 'add') ? 'Everyone in the group can share this link.' : 'Only admins can add people, but anyone with the link can ' + (approve ? 'ask to join.' : 'join.')) + '</span></div>';
      var ed = p.body.querySelector('[data-edit]'); if (ed) ed.onclick = function(){ CW.openPerms(cid); };
      bind(p.body, {
        copy: function(){ copyText(inviteLink(cid), 'Link copied'); },
        share: function(){ var l = inviteLink(cid); if (navigator.share) navigator.share({ title: m.name || 'Stittch', text: 'Join "' + (m.name || 'our collaboration') + '" on Stittch', url: l }).catch(function(){}); else copyText(l, 'Link copied'); },
        send: function(){ sendInChat(cid); },
        qr: function(){ showQR(cid); },
        reset: async function(){
          var ok = await LW.confirm('Reset the link?', 'The current link stops working straight away. Anyone who has it will need the new one.', 'Reset link', true); if (!ok) return;
          var r = await sb().rpc('reset_collab_invite', { p_collab_id: cid });
          if (r.error || !r.data || r.data.status !== 'ok') { toast("That didn't work. Try again."); return; }
          m.inviteKey = r.data.key; try { queueSaveUserState(); } catch (e) {}
          toast('New link made'); draw();
        }
      });
    }
    draw();
  };
  CW.allowsAll = function(cid, k){ var m = meta(cid); return permVal(m, k) === 'everyone'; };
  function sendInChat(cid){
    var m = meta(cid) || {}, link = inviteLink(cid);
    var list = [];
    try { convoArrays().forEach(function(arr){ arr.forEach(function(c){ if (c.id !== cid && list.every(function(x){ return x.id !== c.id; })) list.push(c); }); }); } catch (e) {}
    var s = LW.sheet({ title: 'Send in a chat', html: '<label class="cw-sic-search">' + ic('search', 18) + '<input data-q class="bg-transparent" placeholder="Search chats" autocomplete="off"></label><div class="cw-sic-list" data-l></div>' });
    function av(c){
      var cm = (typeof convoMeta !== 'undefined' && convoMeta[c.id]) || c;
      if (c.icon === 'users' || cm.icon === 'users') return '<span class="cw-sic-av">' + (cm.photo ? '<img src="' + esc(cm.photo) + '" alt="">' : people(22)) + '</span>';
      if (cm.photo) return '<span class="cw-sic-av"><img src="' + esc(cm.photo) + '" alt=""></span>';
      var n = String(c.name || '?').trim(); var parts = n.split(/\s+/);
      return '<span class="cw-sic-av cw-sic-in">' + esc(((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()) + '</span>';
    }
    function paint(q){
      q = String(q || '').toLowerCase();
      s.body.querySelector('[data-l]').innerHTML = list.filter(function(c){ return !q || String(c.name || '').toLowerCase().indexOf(q) >= 0; }).slice(0, 60).map(function(c){
        return '<button class="cw-sic-row" data-c="' + esc(c.id) + '">' + av(c) + '<span class="cw-sic-nm">' + esc(c.name || 'Chat') + '</span></button>';
      }).join('') || '<div style="padding:18px 6px;color:var(--lw-sub);font-size:14px">No chats found</div>';
      s.body.querySelectorAll('[data-c]').forEach(function(b){ b.onclick = function(){
        try { postTextToConvo(b.dataset.c, 'Join "' + (m.name || 'our collaboration') + '" on Stittch: ' + link); toast('Link sent'); } catch (e) { toast("That didn't send"); }
        s.close();
      }; });
    }
    s.body.querySelector('[data-q]').oninput = function(){ paint(this.value); };
    paint('');
    // A long list: scrolling down pulls the whole sheet up to full height
    s.el.classList.add('cw-sic-sheet');
    s.body.addEventListener('scroll', function(){ if (s.body.scrollTop > 6) s.el.classList.add('full'); }, { passive: true });
  }
  async function showQR(cid){
    var m = meta(cid) || {}, link = inviteLink(cid);
    var s = LW.sheet({ title: 'QR code', html: '<div style="text-align:center"><div data-qr style="width:240px;height:240px;margin:6px auto 12px;border-radius:22px;corner-shape:squircle;overflow:hidden;background:var(--lw-surf)"></div>' +
      '<div style="font-size:15px;font-weight:600;color:var(--lw-ink)">' + esc(m.name || 'Collaboration') + '</div><div style="font-size:12.5px;color:var(--lw-sub);margin:4px 0 14px">Scan with a phone camera to join on Stittch</div>' +
      '<div class="cw-qra"><button class="cw-qb g" data-save>' + ic('download', 18) + '<span>Save image</span></button><button class="cw-qb p" data-share>' + ic('share', 18) + '<span>Share</span></button></div></div>' });
    var cv = null;
    try {
      await loadQR();
      var dark = document.body.classList.contains('dark-mode');
      if (typeof makeStyledQRCanvas === 'function') cv = makeStyledQRCanvas(link, cid, 720, dark);
      else { var h = document.createElement('div'); new QRCode(h, { text: link, width: 720, height: 720 }); cv = h.querySelector('canvas'); }
      cv.style.cssText = 'width:100%;height:100%;display:block';
      s.body.querySelector('[data-qr]').appendChild(cv);
    } catch (e) { s.body.querySelector('[data-qr]').innerHTML = '<div style="padding:90px 10px;font-size:13px;color:var(--lw-sub)">The QR code needs a connection</div>'; }
    function blob(cb){ if (!cv) return; cv.toBlob(function(b){ cb(b); }, 'image/png'); }
    s.body.querySelector('[data-save]').onclick = function(){ blob(function(b){ LW.download(b, LW.safeName((m.name || 'Collaboration') + ' QR', 'png')); }); };
    s.body.querySelector('[data-share]').onclick = function(){ blob(function(b){ var f = new File([b], 'stittch-group-qr.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: m.name || 'Stittch', text: 'Scan to join "' + (m.name || 'our collaboration') + '" on Stittch' }).catch(function(){}); else LW.download(b, 'stittch-group-qr.png'); }); };
  }

  /* ---------------- scheduled calls ---------------- */
  CW.openCalls = function(cid){
    var p = page({ title: 'Scheduled calls', foot: CW.allows(cid, 'schedule') ? [{ label: 'Schedule a call', run: function(){ p.close(); try { closeConvoProfile(); } catch (e) {} setTimeout(function(){ try { groupScheduleCall(); } catch (e) {} }, 120); } }] : null });
    var msgs = (typeof conversationMessages !== 'undefined' && conversationMessages[cid]) || [];
    var calls = [];
    msgs.forEach(function(x){
      var t = String(x.text || '');
      var mm = t.match(/Group call scheduled for (.+?):\s*(https?:\/\/\S+)/i);
      if (mm) { var code = (mm[2].match(/[?&]meeting=([^&\s]+)/) || [])[1]; calls.push({ when: mm[1], link: mm[2], code: code ? decodeURIComponent(code) : '', time: x.time, by: x.from === 'me' ? 'You' : (x.senderName || '') }); }
    });
    calls.reverse();
    p.body.innerHTML = calls.length ? calls.map(function(c, i){ return rowHTML({ id: 'c' + i, icon: ic('video'), label: c.when, sub: (c.by ? c.by + ' scheduled this ' : 'Scheduled ') + (c.time ? ago(new Date(c.time).toISOString()) : ''), val: 'Join' }); }).join('')
      : '<div class="cw-empty">No calls scheduled yet.</div>';
    var map = {};
    calls.forEach(function(c, i){ map['c' + i] = function(){ closeAll(); if (c.code && typeof openMeetingByCode === 'function') openMeetingByCode(c.code); else location.href = c.link; }; });
    bind(p.body, map);
  };

  /* =====================================================================
     Class work: assignments, quizzes, exams and practice, with a side menu
     ===================================================================== */
  var PANEL = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3.6"/><path d="M8.4 8.6v6.8"/></svg>';
  var GRID = '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>';
  /* [key, name, icon, what to say when the list is empty] */
  var LISTS = [['all', 'All work', 'grid'], ['assignment', 'Assignments', 'doc', 'assignments'], ['quiz', 'Quizzes', 'check', 'quizzes'], ['exam', 'Exams', 'exam', 'exams'], ['practice', 'Practice', 'practice', 'practice sets']];
  /* pages of the same group that open from the menu; the name is also the title of the page it opens */
  function menuPages(cid){
    return [['groups', 'Groups', people(20), function(){ CW.openGroups(cid); }],
      window.CH && CH.openParts ? ['parts', 'Who is doing what', CH.icon, function(){ CH.openParts(cid); }] : null,
      ['files', 'Live files', ic('files', 20), function(){ CW.openLiveFiles(cid); }],
      ['calls', 'Scheduled calls', ic('cal', 20), function(){ CW.openCalls(cid); }],
      ['report', 'Class report', ic('chart', 20), function(){ CW.openReport(cid); }]].filter(Boolean);
  }
  CW.openList = async function(cid, tab){
    var m = meta(cid); if (!m) return;
    if (work) work.p.close();
    var admin = CW.isAdmin(cid), can = CW.allows(cid, 'work'), more = menuPages(cid), open = false, backOn = false, sub = '';
    tab = LISTS.some(function(t){ return t[0] === tab; }) ? tab : 'all';
    var row = function(){ return LISTS.find(function(t){ return t[0] === tab; }); };
    var p = page({ title: row()[1], root: m.name || 'Messages', onClose: function(){
      work = null; document.removeEventListener('keydown', esc_, true);
      if (backOn) { backOn = false; popModalBackHandler(false); }
    } });
    var works = [], subs = [];
    async function load(){
      loading(p);
      var r = await sb().from('collab_work').select('id,kind,title,due_at,closed,mode,points,questions,settings,created_at').eq('collab_id', cid).order('created_at', { ascending: false });
      works = (r.data || []).filter(function(w){ return !(w.settings && w.settings.general); });
      var s = await sb().from('collab_submissions').select('work_id,user_id,group_id,status,score,max_score').eq('collab_id', cid);
      subs = s.data || [];
      draw();
    }
    function status(w){
      var mine = subs.filter(function(x){ return x.work_id === w.id; });
      if (admin) {
        var n = nonAdminMembers(cid).length;
        if (w.kind === 'assignment') {
          if (w.mode === 'groups') { var g = mine.filter(function(x){ return x.group_id && x.status !== 'working'; }).length; return g + ' of ' + mine.filter(function(x){ return x.group_id; }).length + ' groups submitted'; }
          var h = {}; mine.forEach(function(x){ if (x.status !== 'working') h[x.user_id] = 1; }); return Object.keys(h).length + ' of ' + n + ' submitted';
        }
        var t = {}; mine.forEach(function(x){ t[x.user_id] = 1; }); return Object.keys(t).length + ' of ' + n + ' took it';
      }
      if (w.kind === 'assignment') {
        var my = mine[0]; if (!my) return dueLabel(w);
        if (my.status === 'returned') return 'Returned, ' + fmtN(my.score) + '/' + fmtN(my.max_score || w.points);
        if (my.status === 'handed_in') return 'Submitted';
        return 'In progress, ' + dueLabel(w).toLowerCase();
      }
      if (!mine.length) return dueLabel(w);
      var best = mine.reduce(function(a, b){ return (b.score || 0) > (a.score || 0) ? b : a; });
      return (w.kind === 'practice' ? 'Best ' : 'Score ') + fmtN(best.score) + '/' + fmtN(best.max_score);
    }
    /* ---- the side menu ---- */
    var el = p.el; el.classList.add('cwm');
    try { if (localStorage.getItem('stitchWorkPanel') === 'folded') el.classList.add('is-folded'); } catch (e) {}
    var shade = document.createElement('div'); shade.className = 'adp-s'; shade.setAttribute('aria-hidden', 'true'); shade.onclick = function(){ drawer(false); };
    var side = document.createElement('aside'); side.className = 'adp'; side.setAttribute('aria-label', 'Class work pages');
    side.innerHTML = '<div class="adp-h"><b>Class work</b><button type="button" class="adp-x">' + PANEL + '</button></div><nav class="adp-l"></nav>' +
      '<div class="adp-f"><div class="adp-me"><em class="adp-av"></em><span>' + esc(m.name || 'Group') + '</span></div><button type="button" class="adp-ex">Exit</button></div>';
    el.appendChild(shade); el.appendChild(side);
    (function(){
      var av = side.querySelector('.adp-av'), n = m.name || 'Group';
      if (/^https:\/\//.test(m.photo || '')) { var i = document.createElement('img'); i.alt = ''; i.onerror = function(){ i.remove(); ini(); }; i.src = m.photo; av.appendChild(i); } else ini();
      function ini(){ av.style.background = typeof avColor === 'function' ? avColor(n) : '#0f766e'; av.appendChild(document.createTextNode(typeof avLetters === 'function' ? avLetters(n) : n[0].toUpperCase())); }
    })();
    var nav = side.querySelector('.adp-l'), knob = side.querySelector('.adp-x'), opener = el.querySelector('[data-back]');
    opener.innerHTML = PANEL; opener.setAttribute('aria-label', 'Open the class work menu'); opener.onclick = function(){ drawer(true); };
    function knobName(){ knob.setAttribute('aria-label', isDesk() && el.classList.contains('is-folded') ? 'Open the class work menu' : 'Close the class work menu'); }
    knob.onclick = function(){
      if (!isDesk()) return drawer(false);
      var f = el.classList.toggle('is-folded'); try { localStorage.setItem('stitchWorkPanel', f ? 'folded' : 'open'); } catch (e) {} knobName();
    };
    side.querySelector('.adp-ex').onclick = function(){ leave(); };
    function leave(){ above().reverse().forEach(function(x){ x.close(); }); p.close(); }
    function above(){ var i = pages.indexOf(p); return i < 0 ? [] : pages.slice(i + 1); }
    function drawer(o){
      o = !!o && !isDesk(); if (o === open) return; open = o; el.classList.toggle('is-open', o);
      [p.body, el.querySelector('.cw-hd'), el.querySelector('.cw-ft')].forEach(function(x){ x.inert = o; });
      (o ? knob : opener).focus({ preventScroll: true });
    }
    var sx = null;
    side.addEventListener('touchstart', function(e){ var t = e.changedTouches[0]; sx = { x: t.clientX, y: t.clientY }; }, { passive: true });
    side.addEventListener('touchend', function(e){ var t = e.changedTouches[0], s = sx; sx = null; if (s && !isDesk() && s.x - t.clientX > 50 && Math.abs(t.clientY - s.y) < 40) drawer(false); }, { passive: true });
    function esc_(e){ if (e.key === 'Escape' && open) { e.stopPropagation(); drawer(false); } }
    document.addEventListener('keydown', esc_, true);
    function menu(){
      var n = {}; works.forEach(function(w){ n[w.kind] = (n[w.kind] || 0) + 1; }); n.all = works.length;
      var btn = function(k, name, icon, on, c){ return '<button type="button" class="adp-i' + (on ? ' on' : '') + '" data-m="' + k + '" title="' + esc(name) + '" aria-label="' + esc(name) + (c ? ', ' + c : '') + '"' + (on ? ' aria-current="page"' : '') + '>' + icon + '<span>' + esc(name) + '</span>' + (c ? '<em>' + c + '</em>' : '') + '</button>'; };
      var keep = nav.scrollTop;
      nav.innerHTML = LISTS.map(function(t){ return btn(t[0], t[1], t[2] === 'grid' ? ic('check', 20).replace(/>.*<\/svg>/, '>' + GRID + '</svg>') : ic(t[2], 20), !sub && tab === t[0], n[t[0]]); }).join('') +
        '<div class="adp-g">In this group</div>' + more.map(function(t){ return btn(t[0], t[1], t[2], sub === t[0]); }).join('');
      nav.scrollTop = keep;
      nav.querySelectorAll('[data-m]').forEach(function(b){ b.onclick = function(){ pick(b.dataset.m); }; });
    }
    function pick(k){
      drawer(false); above().reverse().forEach(function(x){ x.close(); });
      var o = more.find(function(t){ return t[0] === k; });
      if (o) return o[3]();
      if (tab !== k) { tab = k; p.body.scrollTop = 0; if (ready) draw(); else { p.title(row()[1]); foot(); menu(); } }
    }
    /* keeps the menu on the page that is showing; on a computer that page sits beside the menu */
    work = { p: p, sync: function(){
      if (p.closed) return; var up = above(), t = up[0] && up[0].el.querySelector('.cw-ttl').textContent, hit = more.find(function(x){ return x[1] === t; });
      up.forEach(function(x){ if (!x.el.classList.contains('pj')) x.el.classList.add('cw-in'); });
      var k = hit ? hit[0] : ''; if (k !== sub) { sub = k; menu(); }
    } };
    /* the phone's own back: a sheet, then the menu, then the page on top, then All work, then back to the group */
    if (!isDesk() && typeof pushModalBackHandler === 'function') {
      backOn = true;
      pushModalBackHandler(function(){
        var stay = true, sc = document.querySelectorAll('.lw-scrim'), up = above();
        if (sc.length) sc[sc.length - 1].click(); else if (open) drawer(false); else if (up.length) up[up.length - 1].close(); else if (tab !== 'all') pick('all'); else stay = false;
        if (stay) { try { history.pushState({ stitchModal: 1 }, ''); } catch (e) {} return; }
        backOn = false; popModalBackHandler(true); p.close();
      });
    }
    function foot(){ if (can) p.foot([{ label: 'Set new ' + (tab === 'all' ? 'work' : KIND[tab].noun), run: function(){ CW.openNew(cid, function(){ load(); }, tab === 'all' ? null : tab); } }]); }
    var ready = false;
    function draw(){
      if (p.closed) return; ready = true; p.title(row()[1]); foot(); menu();
      var list = works.filter(function(w){ return tab === 'all' || w.kind === tab; });
      p.body.innerHTML = list.length ? list.map(function(w){ return rowHTML({ id: w.id, icon: w.mode === 'groups' ? people(22) : ic(w.kind === 'assignment' ? 'doc' : w.kind === 'quiz' ? 'check' : w.kind, 22), label: w.title, sub: (tab === 'all' ? KIND[w.kind].label + ', ' + status(w) : status(w).replace(/^./, function(c){ return c.toUpperCase(); })) }); }).join('')
        : '<div class="cw-empty">' + (tab !== 'all' ? 'No ' + row()[3] + ' yet.' : can ? 'Nothing set yet. Set an assignment, quiz, exam or practice set and it posts in the chat.' : 'Nothing has been set yet.') + '</div>';
      var map = {}; works.forEach(function(w){ map[w.id] = function(){ CW.openWork(w.id, load); }; }); bind(p.body, map);
    }
    foot(); menu(); knobName();
    load();
  };
  function fmtN(n){ if (n == null || n === '') return '-'; n = Number(n); return Math.round(n * 10) / 10 + ''; }

  /* ---------------- setting new work ---------------- */
  CW.openNew = function(cid, done, kind){
    if (!CW.guard(cid, 'work')) return;
    if (kind) return kind === 'assignment' ? assignmentForm(cid, done) : quizForm(cid, kind, done);
    var types = [
      ['assignment', 'Assignment', 'Members submit a live document or a file', 'doc'],
      ['quiz', 'Quiz', 'Marked for them as soon as they finish', 'check'],
      ['exam', 'Exam', 'One try, locks if they leave the app', 'exam'],
      ['practice', 'Practice', 'Answers shown, no marks, as many tries as they like', 'practice']
    ];
    var s = LW.sheet({ title: 'Set new work', html: '<div class="lw-list">' + types.map(function(t){ return '<button class="lw-li" data-k="' + t[0] + '"><span class="lw-li-ic">' + ic(t[3], 20) + '</span><span style="flex:1">' + t[1] + '<small>' + t[2] + '</small></span></button>'; }).join('') + '</div>' });
    s.body.querySelectorAll('[data-k]').forEach(function(b){ b.onclick = function(){ s.close(); if (b.dataset.k === 'assignment') assignmentForm(cid, done); else quizForm(cid, b.dataset.k, done); }; });
  };

  function seedDocUpdate(title, ins){
    return LW.kindModule('doc').then(function(mod){
      if (!mod.fromHTML) return null;
      var Y = window.LWV.Y, d = new Y.Doc(); if (mod.init) mod.init(d, Y);
      var html = '<h1>' + esc(title) + '</h1>' + (ins ? String(ins).split(/\n+/).map(function(l){ return '<p>' + esc(l) + '</p>'; }).join('') : '') + '<p><br></p>';
      d.getText('quill').applyDelta(mod.fromHTML(html).ops);
      var u = Y.encodeStateAsUpdate(d); d.destroy(); return u;
    }).catch(function(){ return null; });
  }

  function assignmentForm(cid, done){
    var p = page({ title: 'New assignment' });
    var st = { mode: 'own', fk: 'doc' };
    var modes = [
      ['own', 'Their own live document', 'Each person works in a private document only they and the admins can see'],
      ['shared', 'One shared document', 'Everyone works together in one live document'],
      ['upload', 'Upload a file', 'They submit a file from their phone or computer'],
      ['groups', 'In groups', 'You put people in groups; each group gets a chat and a live document']
    ];
    p.body.innerHTML =
      '<label class="cw-f">Title<input name="t" maxlength="140" placeholder="Assignment 3: Demand and supply"></label>' +
      '<label class="cw-f">Instructions<textarea name="i" maxlength="4000" placeholder="What should they do?"></textarea></label>' +
      '<div class="cw-two"><label class="cw-f">Points<input name="p" type="number" min="0" max="1000" value="10"></label><label class="cw-f">Due<input name="d" type="datetime-local"></label></div>' +
      '<div class="cw-sec">How members do it</div><div data-modes></div>' +
      '<div data-fk><div class="cw-sec">Kind of live file</div><div class="cw-pills">' + [['doc', 'Document'], ['sheet', 'Spreadsheet'], ['slides', 'Slides']].map(function(k){ return '<button class="cw-pill' + (k[0] === 'doc' ? ' on' : '') + '" data-k="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div></div>';
    function drawModes(){
      p.body.querySelector('[data-modes]').innerHTML = modes.map(function(x){ return '<button class="cw-opt' + (st.mode === x[0] ? ' on' : '') + '" data-m="' + x[0] + '"><span class="cw-rd"></span><span style="flex:1;min-width:0"><b>' + x[1] + '</b><small>' + x[2] + '</small></span></button>'; }).join('');
      p.body.querySelectorAll('[data-m]').forEach(function(b){ b.onclick = function(){ st.mode = b.dataset.m; drawModes(); }; });
      p.body.querySelector('[data-fk]').style.display = st.mode === 'upload' ? 'none' : '';
      p.foot([{ label: st.mode === 'groups' ? 'Next: make groups' : 'Post to the chat', run: save }]);
    }
    p.body.querySelectorAll('[data-k]').forEach(function(b){ b.onclick = function(){ st.fk = b.dataset.k; p.body.querySelectorAll('[data-k]').forEach(function(x){ x.classList.toggle('on', x === b); }); }; });
    drawModes();
    var busy = false;
    async function save(btn){
      if (busy) return;
      var f = function(n){ return p.body.querySelector('[name="' + n + '"]').value; };
      var title = f('t').trim(); if (!title) { toast('Give it a title'); return; }
      var due = f('d') ? new Date(f('d')).toISOString() : null;
      if (due && Date.parse(due) < Date.now()) { toast('Pick a due date in the future'); return; }
      busy = true; btn.disabled = true;
      try {
        var row = { collab_id: cid, kind: 'assignment', title: title, instructions: f('i').trim() || null, points: Math.max(0, Math.min(1000, parseInt(f('p'), 10) || 0)), due_at: due, mode: st.mode, settings: { fileKind: st.fk }, created_by: me().id };
        var r = await sb().from('collab_work').insert(row).select('*').single();
        if (r.error) throw r.error;
        var w = r.data;
        if (st.mode === 'shared') {
          await LW.vendor();
          var seed = st.fk === 'doc' ? await seedDocUpdate(title, row.instructions) : null;
          var file = await LW.create(cid, st.fk, title, seed);
          if (file) { await sb().from('collab_work').update({ shared_file_id: file.id }).eq('id', w.id); w.shared_file_id = file.id; }
        }
        p.close();
        if (st.mode === 'groups') { setupGroups(cid, w, done); return; }
        await announce(cid, w);
        if (done) done();
        toast('Posted to the chat');
      } catch (e) { console.warn(e); toast("That didn't save. Check your connection and try again."); busy = false; btn.disabled = false; }
    }
  }
  async function announce(cid, w){
    await postCard(cid, w, '');
    var m = meta(cid);
    notify(nonAdminMembers(cid).map(function(x){ return x.otherUserId; }), { type: 'cw_new', collabId: cid, workId: w.id, title: (m && m.name) || 'New work', pushTitle: 'New ' + KIND[w.kind].noun + ' in ' + ((m && m.name) || 'your collaboration'), message: first(me().name) + ' set "' + w.title + '"' + (w.due_at ? ', due ' + fmtWhen(w.due_at) : '') });
  }

  function quizForm(cid, kind, done){
    var p = page({ title: 'New ' + KIND[kind].noun });
    var qs = [{ q: '', o: ['', '', '', ''], a: null }];
    p.body.innerHTML =
      '<label class="cw-f">Title<input name="t" maxlength="140" placeholder="' + (kind === 'exam' ? 'Mid-semester exam' : 'Quiz 2: Elasticity') + '"></label>' +
      '<label class="cw-f">Instructions<textarea name="i" maxlength="2000" style="min-height:70px" placeholder="Optional"></textarea></label>' +
      '<div class="cw-two"><label class="cw-f">Time limit (minutes)<input name="m" type="number" min="1" max="600" placeholder="None"></label>' +
      (kind === 'practice' ? '' : '<label class="cw-f">Due<input name="d" type="datetime-local"></label>') + '</div>' +
      (kind === 'quiz' ? '<div class="cw-two"><label class="cw-f">Tries<select name="a"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="99">As many as they like</option></select></label>' +
        '<label class="cw-f">Show the answers<select name="s"><option value="after_close">After the due date</option><option value="after_submit">Right after they finish</option><option value="never">Never</option></select></label></div>' : '') +
      (kind === 'exam' ? '<label class="cw-f">Show the answers<select name="s"><option value="after_close">After the due date</option><option value="never">Never</option></select></label><div class="cw-note">Members get one try. If they leave the app for more than 4 seconds, the exam hands itself in.</div>' : '') +
      '<div class="cw-sec">Questions</div>' +
      '<button class="cw-imp" data-imp><span class="cw-imp-ic">' + ic('upload', 20) + '</span><span class="cw-rm"><b>Upload a Word document</b><small>Questions with A, B, C, D options and the answers are filled in for you. Also reads PDF and text files.</small></span></button>' +
      '<div data-qs></div><button class="cw-link" data-add>' + ic('plus', 15, 2.2) + ' Add a question</button>';
    // A teacher's question file (same reader as courses): the simple layout is read for free, anything else can go to Festus
    p.body.querySelector('[data-imp]').onclick = function(){
      var inp = document.createElement('input'); inp.type = 'file';
      inp.accept = '.docx,.pdf,.txt,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf,text/plain';
      inp.onchange = async function(){
        var f = inp.files && inp.files[0]; if (!f) return;
        var btn = p.body.querySelector('[data-imp] b'), was = btn.textContent;
        btn.textContent = 'Reading ' + f.name + '...';
        var text = '', found = [];
        try {
          if (typeof courseFileToText !== 'function' || typeof courseParseQuestions !== 'function') throw new Error('reader');
          text = await courseFileToText(f);
          found = courseParseQuestions(text) || [];
        } catch (e) {
          btn.textContent = was;
          toast(e && e.message === 'old-doc' ? 'This is an old Word file (.doc). Save it as .docx and upload it again.' : "We couldn't read that file. Try a Word (.docx), PDF or text file.");
          return;
        }
        var marked = found.filter(function(q){ return q.correct != null; }).length;
        if (!(found.length && marked >= Math.ceil(found.length * 0.6)) && typeof courseAiParseQuestions === 'function') {
          var useAi = await LW.confirm('Read this file with AI?', (found.length ? 'Only ' + found.length + ' question' + (found.length === 1 ? '' : 's') + ' could be read in the simple layout.' : "This file isn't in the simple layout, so the free reader couldn't find the questions.") + ' Festus can read it in any layout. This counts as one of your uploads into questions.', 'Use AI');
          if (useAi) {
            btn.textContent = 'Festus is reading your file...';
            try { found = (await courseAiParseQuestions(text)) || []; }
            catch (e2) { if (!(e2 && e2.lowTokens)) toast((e2 && e2.message) || "Festus couldn't read that file. Try again."); }
          }
        }
        btn.textContent = was;
        found = found.filter(function(q){ return q && q.text && q.options && q.options.length >= 2; }).slice(0, 200);
        if (!found.length) { toast('No questions were found in that file'); return; }
        var add = found.map(function(q){ var o = q.options.slice(0, 6).map(function(x){ return String(x || '').slice(0, 300); }); return { q: String(q.text).slice(0, 1000), o: o, a: (q.correct != null && q.correct < o.length) ? q.correct : null }; });
        var blank = qs.length === 1 && !qs[0].q.trim() && qs[0].o.every(function(x){ return !String(x).trim(); });
        qs = blank ? add : qs.concat(add);
        drawQs();
        var missing = add.filter(function(q){ return q.a == null; }).length;
        toast(add.length + ' question' + (add.length === 1 ? '' : 's') + ' added' + (missing ? '. Tap the right answer on ' + missing + ' of them.' : ''));
      };
      inp.click();
    };
    function drawQs(){
      var box = p.body.querySelector('[data-qs]');
      box.innerHTML = qs.map(function(q, i){
        return '<div class="cw-q" data-q="' + i + '"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><span style="font-size:12.5px;font-weight:600;color:var(--c-sub);flex:1">Question ' + (i + 1) + '</span>' + (qs.length > 1 ? '<button class="cw-qx" data-delq="' + i + '" aria-label="Remove question">' + ic('trash', 17) + '</button>' : '') + '</div>' +
          '<label class="cw-f" style="margin:0"><textarea data-qt="' + i + '" style="min-height:60px" maxlength="1000" placeholder="Type the question">' + esc(q.q) + '</textarea></label>' +
          q.o.map(function(o, j){ return '<div class="cw-qo"><button class="cw-rd' + (q.a === j ? ' on' : '') + '" data-ok="' + i + ':' + j + '" aria-label="Mark as the right answer"></button><input type="text" data-ot="' + i + ':' + j + '" maxlength="300" value="' + esc(o) + '" placeholder="Option ' + String.fromCharCode(65 + j) + '">' + (q.o.length > 2 ? '<button class="cw-qx" data-delo="' + i + ':' + j + '" aria-label="Remove option">' + ic('x', 16) + '</button>' : '') + '</div>'; }).join('') +
          (q.o.length < 6 ? '<button class="cw-link" data-addo="' + i + '">Add an option</button>' : '') +
          '<div style="font-size:12px;color:' + (q.a == null ? '#dc2626' : 'var(--c-sub)') + ';margin-top:4px">' + (q.a == null ? 'Tap the circle beside the right answer' : 'Right answer: ' + String.fromCharCode(65 + q.a)) + '</div></div>';
      }).join('');
      box.querySelectorAll('[data-qt]').forEach(function(t){ t.oninput = function(){ qs[+t.dataset.qt].q = t.value; }; });
      box.querySelectorAll('[data-ot]').forEach(function(t){ t.oninput = function(){ var a = t.dataset.ot.split(':'); qs[+a[0]].o[+a[1]] = t.value; }; });
      box.querySelectorAll('[data-ok]').forEach(function(b){ b.onclick = function(){ var a = b.dataset.ok.split(':'); qs[+a[0]].a = +a[1]; drawQs(); }; });
      box.querySelectorAll('[data-delo]').forEach(function(b){ b.onclick = function(){ var a = b.dataset.delo.split(':'), q = qs[+a[0]], j = +a[1]; q.o.splice(j, 1); if (q.a === j) q.a = null; else if (q.a > j) q.a--; drawQs(); }; });
      box.querySelectorAll('[data-addo]').forEach(function(b){ b.onclick = function(){ qs[+b.dataset.addo].o.push(''); drawQs(); }; });
      box.querySelectorAll('[data-delq]').forEach(function(b){ b.onclick = function(){ qs.splice(+b.dataset.delq, 1); drawQs(); }; });
    }
    p.body.querySelector('[data-add]').onclick = function(){ qs.push({ q: '', o: ['', '', '', ''], a: null }); drawQs(); setTimeout(function(){ var l = p.body.querySelectorAll('[data-qt]'); var t = l[l.length - 1]; if (t) { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (isDesk()) t.focus(); } }, 50); };
    drawQs();
    var busy = false;
    p.foot([{ label: 'Post to the chat', run: async function(btn){
      if (busy) return;
      var g = function(n){ var e = p.body.querySelector('[name="' + n + '"]'); return e ? e.value : ''; };
      var title = g('t').trim(); if (!title) { toast('Give it a title'); return; }
      var clean = [];
      for (var i = 0; i < qs.length; i++) {
        var q = qs[i], opts = q.o.map(function(x){ return String(x || '').trim(); });
        if (!String(q.q || '').trim()) { toast('Question ' + (i + 1) + ' has no text'); return; }
        var keep = [], ans = null;
        opts.forEach(function(o, j){ if (o) { if (q.a === j) ans = keep.length; keep.push(o); } });
        if (keep.length < 2) { toast('Question ' + (i + 1) + ' needs at least two options'); return; }
        if (ans == null) { toast('Mark the right answer for question ' + (i + 1)); return; }
        clean.push({ q: String(q.q).trim(), o: keep, a: ans });
      }
      var due = g('d') ? new Date(g('d')).toISOString() : null;
      if (due && Date.parse(due) < Date.now()) { toast('Pick a due date in the future'); return; }
      var mins = parseInt(g('m'), 10);
      busy = true; btn.disabled = true;
      try {
        var settings = { minutes: mins > 0 ? Math.min(600, mins) : null, show: kind === 'practice' ? 'after_submit' : (g('s') || 'after_close') };
        if (kind === 'quiz') settings.attempts = parseInt(g('a'), 10) || 1;
        var row = { collab_id: cid, kind: kind, title: title, instructions: g('i').trim() || null, points: clean.length, due_at: kind === 'practice' ? null : due, mode: 'own', questions: clean.map(function(x){ return { q: x.q, o: x.o }; }), settings: settings, created_by: me().id };
        var r = await sb().from('collab_work').insert(row).select('*').single();
        if (r.error) throw r.error;
        var k = await sb().from('collab_work_keys').insert({ work_id: r.data.id, answers: clean.map(function(x){ return x.a; }) });
        if (k.error) { await sb().from('collab_work').delete().eq('id', r.data.id); throw k.error; }
        p.close();
        await announce(cid, r.data);
        if (done) done();
        toast('Posted to the chat');
      } catch (e) { console.warn(e); toast("That didn't save. Check your connection and try again."); busy = false; btn.disabled = false; }
    } }]);
  }

  /* =====================================================================
     One piece of work
     ===================================================================== */
  CW.openWork = async function(workId, onChange){
    if (!isUuid(workId)) return;
    var p = page({ title: '' });
    loading(p);
    var r = await sb().from('collab_work').select('*').eq('id', workId).maybeSingle();
    if (!r.data) { p.body.innerHTML = '<div class="cw-empty">This is no longer available.</div>'; return; }
    var w = r.data, cid = w.collab_id;
    if (!meta(cid) && typeof loadMyCollaborations === 'function') { try { await loadMyCollaborations(); } catch (e) {} }
    p.title(KIND[w.kind].label);
    var ctx = { p: p, w: w, cid: cid, changed: function(){ cardCache[w.id] = null; if (onChange) onChange(); } };
    if (CW.isAdmin(cid)) adminWork(ctx); else memberWork(ctx);
  };

  function topHTML(w){
    var bits = [dueLabel(w)];
    if (w.kind !== 'practice' && w.points) bits.push(w.points + ' points');
    if (w.kind !== 'assignment') { bits.push((w.questions || []).length + ' questions'); if (w.settings && w.settings.minutes) bits.push(w.settings.minutes + ' minutes'); }
    return '<div class="cw-top"><span class="cw-kind">' + (w.mode === 'groups' ? people(14) : ic(w.kind === 'assignment' ? 'doc' : 'check', 14, 2)) + KIND[w.kind].label + (w.mode === 'groups' ? ', in groups' : '') + '</span>' +
      '<div class="cw-h1">' + esc(w.title) + '</div><div class="cw-meta">' + esc(bits.filter(Boolean).join(', ')) + '</div>' +
      (w.instructions ? '<div class="cw-ins">' + esc(w.instructions) + '</div>' : '') + '</div>';
  }
  function isOpen(w){ return !w.closed && !(w.due_at && Date.parse(w.due_at) + 120000 < Date.now()) && !(w.opens_at && Date.parse(w.opens_at) > Date.now()); }

  /* ---------------- member side ---------------- */
  async function memberWork(ctx){
    var p = ctx.p, w = ctx.w, cid = ctx.cid, my = me().id;
    if (w.kind !== 'assignment') return memberQuiz(ctx);
    loading(p);
    var fk = (w.settings && w.settings.fileKind) || 'doc';
    if (w.mode === 'groups') return memberGroupWork(ctx);
    var s = await sb().from('collab_submissions').select('*').eq('work_id', w.id).eq('user_id', my).is('group_id', null).order('attempt', { ascending: false }).limit(1);
    var sub = (s.data || [])[0] || null;
    var html = topHTML(w), rows = [], foot = [];
    if (sub && sub.status === 'returned') html += resultHTML(sub, w);
    else if (sub && sub.status === 'handed_in') html += '<div class="cw-note">You submitted this ' + esc(ago(sub.handed_in_at)) + (sub.late ? ', after the due date' : '') + '. You\'ll get a notice when it\'s marked.</div>';
    if (w.mode === 'own') {
      if (sub && sub.file_id) rows.push(rowHTML({ id: 'open', icon: ic('doc'), label: 'Open my document', sub: sub.status === 'working' ? 'Only you and the admins can see it' : 'Locked after you submitted' }));
      if (!sub && !w.closed) foot.push({ label: 'Start', run: async function(btn){
        btn.disabled = true;
        try {
          await LW.vendor();
          var seed = fk === 'doc' ? await seedDocUpdate(w.title, w.instructions) : null;
          var file = await LW.create(cid, fk, w.title + ' - ' + me().name, seed, { restrict_to: [my] });
          if (!file) throw new Error('no file');
          var ins = await sb().from('collab_submissions').insert({ work_id: w.id, collab_id: cid, user_id: my, file_id: file.id, status: 'working' }).select('*').single();
          if (ins.error) throw ins.error;
          ctx.changed(); memberWork(ctx); LW.openFile(file.id);
        } catch (e) { console.warn(e); toast("That didn't start. Try again."); btn.disabled = false; }
      } });
    }
    if (w.mode === 'shared' && w.shared_file_id) rows.push(rowHTML({ id: 'shared', icon: ic('doc'), label: 'Open the shared document', sub: 'Everyone works in this one' }));
    if (sub && sub.upload && sub.upload.url) rows.push(rowHTML({ id: 'up', icon: ic('upload'), label: sub.upload.name || 'Your file', sub: 'What you submitted' }));
    var canHand = isOpen(w) || (w.due_at && !w.closed);
    if (canHand && (!sub || sub.status === 'working')) {
      if (w.mode === 'upload') foot.push({ label: 'Upload your work', run: function(btn){ uploadWork(ctx, btn); } });
      else if (w.mode === 'own' && sub) foot.push({ label: 'Submit', run: function(){ handIn(ctx, sub); } });
      else if (w.mode === 'shared') foot.push({ label: 'Submit', run: function(){ handIn(ctx, null); } });
    }
    if (!sub && !canHand) html += '<div class="cw-note">This is closed, so you can\'t hand it in anymore.</div>';
    p.body.innerHTML = html + (rows.length ? '<div style="margin-top:6px">' + rows.join('') + '</div>' : '');
    p.foot(foot);
    bind(p.body, {
      open: function(){ LW.openFile(sub.file_id); },
      shared: function(){ LW.openFile(w.shared_file_id); },
      up: function(){ window.open(sub.upload.url, '_blank', 'noopener'); }
    });
  }
  function resultHTML(sub, w){
    return '<div class="cw-score"><b>' + fmtN(sub.score) + '</b><span>out of ' + fmtN(sub.max_score || w.points) + '</span></div>' +
      (sub.remark ? '<div class="cw-ins" style="margin-top:4px">' + esc(sub.remark) + '</div>' : '') +
      '<div class="cw-meta" style="margin:6px 0 4px">Returned ' + esc(ago(sub.returned_at || sub.handed_in_at)) + '</div>';
  }
  async function handIn(ctx, sub){
    var ok = await LW.confirm('Submit work?', sub && sub.file_id ? 'Your document locks once you submit. You can still read it.' : 'The admins will see that you submitted this.', 'Submit');
    if (!ok) return;
    var r;
    if (sub) r = await sb().from('collab_submissions').update({ status: 'handed_in' }).eq('id', sub.id);
    else r = await sb().from('collab_submissions').insert({ work_id: ctx.w.id, collab_id: ctx.cid, user_id: me().id, status: 'handed_in' });
    if (r.error) { toast(/already/i.test(r.error.message || '') ? 'This was already submitted' : "That didn't work. Try again."); return; }
    toast('Submitted'); ctx.changed(); memberWork(ctx);
  }
  async function uploadWork(ctx, btn){
    var f = await LW.pickFile('*/*'); if (!f) return;
    if (f.size > 25 * 1024 * 1024) { toast('Files must be under 25 MB'); return; }
    btn.disabled = true; btn.textContent = 'Uploading...';
    try {
      var url = await LW.upload(f, ctx.cid);
      var r = await sb().from('collab_submissions').insert({ work_id: ctx.w.id, collab_id: ctx.cid, user_id: me().id, upload: { url: url, name: String(f.name || 'File').slice(0, 140), size: f.size, type: f.type || '' }, status: 'handed_in' });
      if (r.error) throw r.error;
      toast('Submitted'); ctx.changed(); memberWork(ctx);
    } catch (e) { console.warn(e); toast("That didn't upload. Try again."); btn.disabled = false; btn.textContent = 'Upload your work'; }
  }

  /* ---------------- quizzes: member side ---------------- */
  async function memberQuiz(ctx){
    var p = ctx.p, w = ctx.w, my = me().id;
    loading(p);
    var s = await sb().from('collab_submissions').select('id,score,max_score,attempt,handed_in_at,answers').eq('work_id', w.id).eq('user_id', my).is('group_id', null).order('attempt', { ascending: false });
    var tries = s.data || [];
    var maxT = w.kind === 'practice' ? 1000 : w.kind === 'exam' ? 1 : ((w.settings && w.settings.attempts) || 1);
    var left = Math.max(0, maxT - tries.length);
    var best = tries.reduce(function(a, b){ return !a || (b.score || 0) > (a.score || 0) ? b : a; }, null);
    var html = topHTML(w);
    if (best && w.kind !== 'practice') html += '<div class="cw-score"><b>' + fmtN(best.score) + '</b><span>out of ' + fmtN(best.max_score) + (tries.length > 1 ? ', your best' : '') + '</span></div>';
    if (w.kind === 'exam' && !tries.length) html += '<div class="cw-note">You get one try. If you leave the app for more than 4 seconds, the exam hands itself in.</div>';
    if (w.kind === 'quiz' && maxT > 1 && maxT < 99) html += '<div class="cw-note">' + (left ? left + (left === 1 ? ' try' : ' tries') + ' left' : 'No tries left') + '</div>';
    if (tries.length) html += '<div class="cw-sec">Your tries</div>' + tries.map(function(t){ return rowHTML({ id: 't' + t.id, icon: ic('clock'), label: 'Try ' + t.attempt + ': ' + fmtN(t.score) + '/' + fmtN(t.max_score), sub: ago(t.handed_in_at) }); }).join('');
    p.body.innerHTML = html;
    var key = null;
    if (tries.length) { try { var k = await sb().rpc('collab_quiz_answers', { p_work: w.id }); key = k.data || null; } catch (e) {} }
    var map = {};
    tries.forEach(function(t){ map['t' + t.id] = function(){ if (key) review(w, t.answers || [], key, t); else toast(w.settings && w.settings.show === 'never' ? "The answers aren't shown for this one" : 'The answers show after the due date'); }; });
    bind(p.body, map);
    var open = w.kind === 'practice' || isOpen(w);
    p.foot(left && open ? [{ label: w.kind === 'exam' ? 'Start exam' : w.kind === 'practice' ? (tries.length ? 'Practise again' : 'Start practice') : (tries.length ? 'Try again' : 'Start quiz'), run: function(){ runQuiz(ctx); } }] : []);
    if (!open && !tries.length) p.body.insertAdjacentHTML('beforeend', '<div class="cw-note">This is closed.</div>');
  }

  function runQuiz(ctx){
    var w = ctx.w, qs = w.questions || [], n = qs.length;
    if (!n) { toast('This has no questions'); return; }
    var ans = new Array(n).fill(null), cur = 0, done = false;
    var p = page({ title: w.title, onClose: function(){ stop(); } });
    var mins = w.settings && w.settings.minutes, endAt = mins ? Date.now() + mins * 60000 : 0;
    if (w.due_at && w.kind !== 'practice') { var dueEnd = Date.parse(w.due_at) + 60000; if (!endAt || dueEnd < endAt) endAt = Math.max(Date.now() + 30000, dueEnd); }
    var hidden = false, tick = null, awayAt = 0;
    if (endAt) {
      p.right.innerHTML = '<span class="cw-timer"><span class="cw-tt" data-tt></span><button class="cw-eye" data-eye aria-label="Hide timer">' + EYE + '</button></span>';
      var eye = p.right.querySelector('[data-eye]');
      eye.onclick = function(){ hidden = !hidden; p.right.querySelector('.cw-timer').classList.toggle('off', hidden); eye.innerHTML = hidden ? EYE_OFF : EYE; eye.setAttribute('aria-label', hidden ? 'Show timer' : 'Hide timer'); };
      var paint = function(){
        var left = Math.max(0, endAt - Date.now()), s = Math.ceil(left / 1000);
        var el = p.right.querySelector('[data-tt]'); if (el) { el.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); el.classList.toggle('low', s <= 60); }
        if (left <= 0 && !done) submit('time');
      };
      paint(); tick = setInterval(paint, 500);
    }
    function onVis(){
      if (w.kind !== 'exam' || done) return;
      if (document.hidden) awayAt = Date.now();
      else if (awayAt) { var away = Date.now() - awayAt; awayAt = 0; if (away > 4000) submit('away'); }
    }
    function onBlur(){ if (w.kind === 'exam' && !done && !awayAt) awayAt = Date.now(); }
    function onFocus(){ if (w.kind === 'exam' && !done && awayAt && !document.hidden) { var away = Date.now() - awayAt; awayAt = 0; if (away > 4000) submit('away'); } }
    document.addEventListener('visibilitychange', onVis); window.addEventListener('blur', onBlur); window.addEventListener('focus', onFocus);
    function stop(){ clearInterval(tick); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('blur', onBlur); window.removeEventListener('focus', onFocus); }
    // leaving before the end asks first (except practice)
    var origClose = p.close;
    p.close = async function(){
      if (!done && w.kind !== 'practice' && ans.some(function(a){ return a != null; })) {
        var ok = await LW.confirm('Leave?', w.kind === 'exam' ? 'Leaving hands in your exam with the answers you have so far.' : 'Your answers so far will be submitted and marked.', 'Submit and leave');
        if (!ok) return;
        await submit('leave'); return;
      }
      if (!done && w.kind === 'exam') { var ok2 = await LW.confirm('Leave the exam?', 'This uses your one try. Your exam will be submitted with no answers.', 'Leave', true); if (!ok2) return; await submit('leave'); return; }
      stop(); origClose();
    };
    p.el.querySelector('[data-back]').onclick = function(){ p.close(); };
    function draw(){
      var q = qs[cur];
      p.body.innerHTML = '<div class="cw-dots">' + qs.map(function(_, i){ return '<button class="cw-dot' + (ans[i] != null ? ' done' : '') + (i === cur ? ' cur' : '') + '" data-go="' + i + '">' + (i + 1) + '</button>'; }).join('') + '</div>' +
        '<div class="cw-tq">Question ' + (cur + 1) + ' of ' + n + '</div><div class="cw-tqq" style="--ql:' + String(q.q || '').length + '">' + esc(q.q) + '</div>' +
        q.o.map(function(o, j){ return '<button class="cw-ch' + (ans[cur] === j ? ' on' : '') + '" data-c="' + j + '"><span class="cw-l">' + String.fromCharCode(65 + j) + '</span><span style="flex:1">' + esc(o) + '</span></button>'; }).join('');
      p.body.querySelectorAll('[data-c]').forEach(function(b){ b.onclick = function(){ ans[cur] = +b.dataset.c; draw(); }; });
      p.body.querySelectorAll('[data-go]').forEach(function(b){ b.onclick = function(){ cur = +b.dataset.go; draw(); }; });
      var last = cur === n - 1;
      p.foot([cur > 0 ? { label: 'Previous', ghost: true, run: function(){ cur--; draw(); } } : null,
        last ? { label: 'Submit', run: function(){ confirmSubmit(); } } : { label: 'Next', run: function(){ cur++; draw(); } }]);
    }
    async function confirmSubmit(){
      var blank = ans.filter(function(a){ return a == null; }).length;
      var ok = await LW.confirm('Submit?', blank ? blank + (blank === 1 ? ' question has' : ' questions have') + ' no answer. Submit anyway?' : 'You answered every question.', 'Submit');
      if (ok) submit('done');
    }
    var sending = false;
    async function submit(why){
      if (sending || done) return; sending = true; done = true; stop();
      p.foot([]); p.body.innerHTML = '<div class="cw-empty">Marking...</div>';
      var r = await sb().rpc('submit_collab_quiz', { p_work: w.id, p_answers: ans });
      var d = r.data || {};
      if (r.error || d.status !== 'ok') {
        p.body.innerHTML = '<div class="cw-empty">' + (d.status === 'closed' ? 'This closed before you finished.' : d.status === 'no_attempts' ? 'You have no tries left.' : "That didn't go through. Check your connection.") + '</div>';
        if (r.error || !d.status) { done = false; sending = false; p.foot([{ label: 'Try again', run: function(){ submit(why); } }]); }
        else p.foot([{ label: 'Done', run: function(){ origClose(); ctx.changed(); memberQuiz(ctx); } }]);
        return;
      }
      ctx.changed();
      p.title(KIND[w.kind].label + ' finished');
      p.body.innerHTML = (why === 'away' ? '<div class="cw-note" style="color:#dc2626">You left the app, so the exam was submitted.</div>' : why === 'time' ? '<div class="cw-note">Time is up, so your answers were submitted.</div>' : '') +
        '<div class="cw-score"><b>' + fmtN(d.score) + '</b><span>out of ' + fmtN(d.max) + '</span></div>' +
        '<div class="cw-meta">You got ' + d.right + ' of ' + d.total + ' right' + (w.kind === 'quiz' && d.attemptsLeft && d.attemptsLeft < 90 ? '. ' + d.attemptsLeft + (d.attemptsLeft === 1 ? ' try' : ' tries') + ' left' : '') + '.</div>' +
        (d.answers ? reviewHTML(w, ans, d.answers) : '<div class="cw-note">' + (w.settings && w.settings.show === 'never' ? '' : 'The answers show after the due date.') + '</div>');
      p.foot([{ label: 'Done', run: function(){ origClose(); memberQuiz(ctx); } }]);
      notifyAdminsOnce(ctx, d);
    }
    draw();
  }
  function notifyAdminsOnce(ctx, d){
    if (ctx.w.kind === 'practice') return;
    var ids = adminMembers(ctx.cid).map(function(x){ return x.otherUserId; });
    notify(ids, { type: 'cw_new', collabId: ctx.cid, workId: ctx.w.id, title: ctx.w.title, pushTitle: first(me().name) + ' finished ' + ctx.w.title, message: first(me().name) + ' scored ' + fmtN(d.score) + '/' + fmtN(d.max) + ' on "' + ctx.w.title + '"' });
  }
  function reviewHTML(w, ans, key){
    return '<div class="cw-sec">Answers</div>' + (w.questions || []).map(function(q, i){
      return '<div style="padding:12px 0;border-bottom:1px solid var(--c-line)"><div class="cw-tq" style="margin-top:0">Question ' + (i + 1) + '</div><div style="font-size:15px;font-weight:500;margin-bottom:10px;white-space:pre-wrap">' + esc(q.q) + '</div>' +
        q.o.map(function(o, j){ var cls = j === key[i] ? ' ok' : (ans[i] === j ? ' no' : ''); return '<div class="cw-ch' + cls + '" style="min-height:46px;margin-bottom:7px"><span class="cw-l">' + String.fromCharCode(65 + j) + '</span><span style="flex:1">' + esc(o) + '</span>' + (ans[i] === j ? '<span style="font-size:11.5px;font-weight:600;color:var(--c-sub)">Your answer</span>' : '') + '</div>'; }).join('') + '</div>';
    }).join('');
  }
  function review(w, ans, key, t){
    var p = page({ title: 'Try ' + t.attempt });
    p.body.innerHTML = '<div class="cw-score"><b>' + fmtN(t.score) + '</b><span>out of ' + fmtN(t.max_score) + '</span></div>' + reviewHTML(w, ans, key);
  }

  /* ---------------- admin side ---------------- */
  async function adminWork(ctx){
    var p = ctx.p, w = ctx.w, cid = ctx.cid;
    loading(p);
    var s = await sb().from('collab_submissions').select('*').eq('work_id', w.id).order('handed_in_at', { ascending: false, nullsFirst: false });
    var subs = s.data || [];
    ctx.subs = subs;
    var members = nonAdminMembers(cid);
    var tab = ctx.tab || 'all';
    var actions = [];
    if (w.mode === 'groups') actions.push(rowHTML({ id: 'groups', icon: people(22), label: 'Groups', sub: 'See each group, its chat and its document' }));
    if (w.mode === 'shared' && w.shared_file_id) actions.push(rowHTML({ id: 'shared', icon: ic('doc'), label: 'Open the shared document' }));
    if (w.kind !== 'practice' && w.mode !== 'groups') actions.push(rowHTML({ id: 'remind', icon: ic('bell'), label: 'Remind the missing', sub: 'Sends a notice to everyone who hasn\'t finished' }));
    actions.push(rowHTML({ id: 'close', icon: ic('lock'), label: w.closed ? 'Reopen' : 'Close', sub: w.closed ? 'Let members submit again' : 'Stop taking submissions' }));
    actions.push(rowHTML({ id: 'del', icon: ic('trash'), label: 'Delete', danger: true, noArrow: true }));
    var html = topHTML(w) + '<div style="margin-top:4px">' + actions.join('') + '</div>';

    if (w.mode !== 'groups') {
      var byUser = {};
      subs.forEach(function(x){ if (x.group_id) return; var b = byUser[x.user_id]; if (!b || (w.kind !== 'assignment' ? (x.score || 0) > (b.score || 0) : (x.attempt || 1) > (b.attempt || 1))) byUser[x.user_id] = x; });
      var rows = members.map(function(mm){ return { m: mm, s: byUser[mm.otherUserId] || null }; });
      Object.keys(byUser).forEach(function(u){ if (!rows.some(function(r){ return r.m.otherUserId === u; })) rows.push({ m: { otherUserId: u, name: memberName(cid, u) }, s: byUser[u] }); });
      var cnt = { all: rows.length, grade: rows.filter(function(r){ return r.s && r.s.status === 'handed_in'; }).length, missing: rows.filter(function(r){ return !r.s || r.s.status === 'working'; }).length };
      var tabs = w.kind === 'assignment' ? [['all', 'All ' + cnt.all], ['grade', 'To grade ' + cnt.grade], ['missing', 'Missing ' + cnt.missing]] : [['all', 'All ' + cnt.all], ['missing', 'Missing ' + cnt.missing]];
      var list = rows.filter(function(r){ return tab === 'all' || (tab === 'grade' && r.s && r.s.status === 'handed_in') || (tab === 'missing' && (!r.s || r.s.status === 'working')); });
      ctx.queue = rows.filter(function(r){ return r.s && r.s.status === 'handed_in'; }).map(function(r){ return r.s; });
      html += '<div class="cw-sec">' + (w.kind === 'assignment' ? 'Submissions' : 'Results') + '</div><div class="cw-pills">' + tabs.map(function(t){ return '<button class="cw-pill' + (tab === t[0] ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        (list.length ? list.map(function(r){
          var st = !r.s ? 'Not started' : r.s.status === 'working' ? 'Working on it' : r.s.status === 'handed_in' ? 'Submitted ' + ago(r.s.handed_in_at) : (w.kind === 'assignment' ? 'Returned, ' : '') + fmtN(r.s.score) + '/' + fmtN(r.s.max_score || w.points);
          return rowHTML({ id: r.s ? 's' + r.s.id : 'u' + r.m.otherUserId, av: avatar(r.m), label: r.m.name || 'Member', sub: st, tag: r.s && r.s.late ? 'Late' : '' });
        }).join('') : '<div class="cw-empty">No one here.</div>');
    }
    p.body.innerHTML = html;
    p.body.querySelectorAll('[data-t]').forEach(function(b){ b.onclick = function(){ ctx.tab = b.dataset.t; adminWork(ctx); }; });
    var map = {
      groups: function(){ CW.openGroups(cid, w.id); },
      shared: function(){ LW.openFile(w.shared_file_id); },
      remind: function(){ remindMissing(ctx); },
      close: async function(){
        var r = await sb().from('collab_work').update({ closed: !w.closed }).eq('id', w.id);
        if (r.error) { toast("That didn't work."); return; }
        w.closed = !w.closed; ctx.changed();
        if (w.closed && w.shared_file_id) { try { await sb().from('live_files').update({ locked: true }).eq('id', w.shared_file_id); } catch (e) {} }
        if (!w.closed && w.shared_file_id) { try { await sb().from('live_files').update({ locked: false }).eq('id', w.shared_file_id); } catch (e) {} }
        toast(w.closed ? 'Closed' : 'Reopened'); adminWork(ctx);
      },
      del: async function(){
        var ok = await LW.confirm('Delete "' + w.title + '"?', 'This removes it and every submission and mark. It can\'t be undone.', 'Delete', true); if (!ok) return;
        var r = await sb().from('collab_work').delete().eq('id', w.id);
        if (r.error) { toast("That didn't delete."); return; }
        ctx.changed(); p.close(); toast('Deleted');
      }
    };
    subs.forEach(function(x){ map['s' + x.id] = function(){ if (w.kind === 'assignment') gradeOne(ctx, x); else quizDetail(ctx, x); }; });
    members.forEach(function(mm){ map['u' + mm.otherUserId] = function(){ toast((mm.name || 'They') + " hasn't started yet"); }; });
    bind(p.body, map);
    p.foot(ctx.queue && ctx.queue.length && w.kind === 'assignment' ? [{ label: 'Grade ' + ctx.queue.length + ' waiting', run: function(){ gradeOne(ctx, ctx.queue[0]); } }] : []);
  }

  async function remindMissing(ctx){
    var w = ctx.w, done = {};
    (ctx.subs || []).forEach(function(x){ if (x.status !== 'working') done[x.user_id] = 1; });
    var miss = nonAdminMembers(ctx.cid).filter(function(m){ return !done[m.otherUserId]; }).map(function(m){ return m.otherUserId; });
    if (!miss.length) { toast('Everyone has finished'); return; }
    var ok = await LW.confirm('Remind ' + miss.length + (miss.length === 1 ? ' person' : ' people') + '?', 'They get a notice about "' + w.title + '".', 'Remind'); if (!ok) return;
    await notify(miss, { type: 'cw_remind', collabId: ctx.cid, workId: w.id, title: w.title, pushTitle: 'Reminder: ' + w.title, message: first(me().name) + ' reminded you about "' + w.title + '"' + (w.due_at ? ', due ' + fmtWhen(w.due_at) : '') });
    toast('Reminder sent');
  }

  async function quizDetail(ctx, sub){
    var w = ctx.w, p = page({ title: memberName(ctx.cid, sub.user_id) });
    var k = await sb().from('collab_work_keys').select('answers').eq('work_id', w.id).maybeSingle();
    p.body.innerHTML = '<div class="cw-score"><b>' + fmtN(sub.score) + '</b><span>out of ' + fmtN(sub.max_score) + ', try ' + (sub.attempt || 1) + '</span></div><div class="cw-meta">Finished ' + esc(ago(sub.handed_in_at)) + '</div>' +
      (k.data ? reviewHTML(w, sub.answers || [], k.data.answers || []) : '');
  }

  function gradeOne(ctx, sub){
    var w = ctx.w, cid = ctx.cid, m = memberObj(cid, sub.user_id);
    var p = page({ title: m.name || 'Member' });
    var rows = [];
    if (sub.file_id) rows.push(rowHTML({ id: 'file', icon: ic('doc'), label: 'Open their document' }));
    if (sub.upload && sub.upload.url) rows.push(rowHTML({ id: 'up', icon: ic('upload'), label: sub.upload.name || 'Their file', sub: sub.upload.size ? Math.max(1, Math.round(sub.upload.size / 1024)) + ' KB' : '' }));
    if (w.mode === 'shared' && w.shared_file_id) rows.push(rowHTML({ id: 'shared', icon: ic('doc'), label: 'Open the shared document' }));
    p.body.innerHTML = '<div class="cw-top" style="display:flex;align-items:center;gap:12px">' + avatar(m) + '<div><div style="font-size:16px;font-weight:600">' + esc(m.name || 'Member') + '</div><div class="cw-meta">' + (sub.status === 'returned' ? 'Returned ' + esc(ago(sub.returned_at)) : 'Submitted ' + esc(ago(sub.handed_in_at))) + (sub.late ? '<span class="cw-tag">Late</span>' : '') + '</div></div></div>' +
      rows.join('') +
      '<div class="cw-two" style="align-items:flex-end"><label class="cw-f">Score<input name="sc" type="number" min="0" step="0.5" value="' + (sub.score != null ? sub.score : '') + '" placeholder="0"></label><div class="cw-f" style="padding-bottom:12px;font-size:15px;color:var(--c-sub)">out of ' + (w.points || 0) + '</div></div>' +
      '<label class="cw-f">Remark<textarea name="rm" maxlength="1500" placeholder="Good work. Next time, show your working.">' + esc(sub.remark || '') + '</textarea></label>';
    bind(p.body, { file: function(){ LW.openFile(sub.file_id); }, up: function(){ window.open(sub.upload.url, '_blank', 'noopener'); }, shared: function(){ LW.openFile(w.shared_file_id); } });
    var next = (ctx.queue || []).filter(function(x){ return x.id !== sub.id; })[0];
    p.foot([next ? { label: 'Next student', ghost: true, run: async function(){ if (await save(true)) { p.close(); gradeOne(ctx, next); } } } : null, { label: sub.status === 'returned' ? 'Update' : 'Return', run: async function(){ if (await save(false)) p.close(); } }]);
    async function save(quiet){
      var sc = parseFloat(p.body.querySelector('[name=sc]').value);
      if (isNaN(sc) || sc < 0) { toast('Enter a score'); return false; }
      if (w.points && sc > w.points) { toast('The score can\'t be more than ' + w.points); return false; }
      var rm = p.body.querySelector('[name=rm]').value.trim();
      var r = await sb().from('collab_submissions').update({ score: sc, max_score: w.points || null, remark: rm || null, status: 'returned' }).eq('id', sub.id);
      if (r.error) { toast("That didn't save. Try again."); return false; }
      notify([sub.user_id], { type: 'cw_grade', collabId: cid, workId: w.id, title: w.title, pushTitle: 'Marked: ' + w.title, message: 'Your work on "' + w.title + '" was returned: ' + fmtN(sc) + '/' + fmtN(w.points) });
      ctx.queue = (ctx.queue || []).filter(function(x){ return x.id !== sub.id; });
      ctx.changed(); adminWork(ctx);
      if (!quiet) toast('Returned');
      return true;
    }
  }

  /* =====================================================================
     Class report
     ===================================================================== */
  CW.openReport = async function(cid){
    var m = meta(cid) || {};
    var p = page({ title: 'Class report' });
    loading(p);
    var r = await sb().rpc('collab_report', { p_collab: cid });
    var d = r.data || {};
    if (r.error || d.status !== 'ok') { p.body.innerHTML = '<div class="cw-empty">The report didn\'t load. Check your connection.</div>'; return; }
    var works = d.works || [], rows = (d.rows || []).slice().sort(function(a, b){ return String(a.name).localeCompare(String(b.name)); });
    if (!works.length) { p.body.innerHTML = '<div class="cw-empty">Marks show here once work has been set and marked.</div>'; return; }
    function pct(row){ var got = 0, tot = 0; works.forEach(function(w){ var s = row.scores && row.scores[w.id]; if (s != null) { got += Number(s); } tot += Number(w.points || 0); }); return tot ? Math.round(got / tot * 100) : 0; }
    var html = '';
    if (!d.all) {
      var mine = rows[0] || { scores: {} };
      html += '<div class="cw-note">Only you can see your marks here.</div><div class="cw-score"><b>' + pct(mine) + '%</b><span>overall</span></div>' +
        works.map(function(w){ var s = mine.scores && mine.scores[w.id]; return rowHTML({ icon: ic(w.kind === 'assignment' ? 'doc' : 'check'), label: w.title, sub: KIND[w.kind] ? KIND[w.kind].label : '', val: s == null ? 'Not marked' : fmtN(s) + '/' + fmtN(w.points), noArrow: true }); }).join('');
    } else {
      var avg = rows.length ? Math.round(rows.reduce(function(a, x){ return a + pct(x); }, 0) / rows.length) : 0;
      html += '<div class="cw-meta">' + rows.length + ' members, class average ' + avg + '%</div>' +
        '<div class="cw-tblw"><table class="cw-tbl"><thead><tr><th>Name</th>' + works.map(function(w){ return '<th title="' + esc(w.title) + '">' + esc(w.title.length > 14 ? w.title.slice(0, 13) + '...' : w.title) + '<br><span style="font-weight:400">/' + fmtN(w.points) + '</span></th>'; }).join('') + '<th>Total</th></tr></thead><tbody>' +
        rows.map(function(x){ return '<tr><td>' + esc(x.name) + '</td>' + works.map(function(w){ var s = x.scores && x.scores[w.id]; return '<td>' + (s == null ? '-' : fmtN(s)) + '</td>'; }).join('') + '<td><b>' + pct(x) + '%</b></td></tr>'; }).join('') +
        '</tbody></table></div>' + (d.admin ? '<button class="cw-link" data-perm style="margin-top:10px">Members see ' + (permVal(m, 'report') === 'everyone' ? 'everyone' : 'only their own row') + '. Change this</button>' : '');
    }
    p.body.innerHTML = html;
    var pb = p.body.querySelector('[data-perm]'); if (pb) pb.onclick = function(){ CW.openPerms(cid); };
    p.foot([{ label: 'Download PDF', run: function(){
      var t = '<h1 style="font-family:Gendy,Montserrat,sans-serif;font-weight:400;font-size:24px;margin:0 0 4px">' + esc(m.name || 'Class') + ' report</h1><div style="color:#6b7280;font-size:12px;margin-bottom:16px">' + esc(new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })) + '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:11px"><thead><tr><th style="text-align:left;border-bottom:1px solid #ddd;padding:6px">Name</th>' + works.map(function(w){ return '<th style="text-align:left;border-bottom:1px solid #ddd;padding:6px">' + esc(w.title) + ' (/' + fmtN(w.points) + ')</th>'; }).join('') + '<th style="text-align:left;border-bottom:1px solid #ddd;padding:6px">Total</th></tr></thead><tbody>' +
        rows.map(function(x){ return '<tr><td style="border-bottom:1px solid #eee;padding:6px">' + esc(x.name) + '</td>' + works.map(function(w){ var s = x.scores && x.scores[w.id]; return '<td style="border-bottom:1px solid #eee;padding:6px">' + (s == null ? '-' : fmtN(s)) + '</td>'; }).join('') + '<td style="border-bottom:1px solid #eee;padding:6px"><b>' + pct(x) + '%</b></td></tr>'; }).join('') + '</tbody></table>';
      LW.printHTML(t, { title: (m.name || 'Class') + ' report', landscape: works.length > 5 });
    } }]);
  };

  /* =====================================================================
     Groups
     ===================================================================== */
  function shuffle(a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function setupGroups(cid, w, done){
    var mems = nonAdminMembers(cid);
    var st = { how: 'auto', size: 4, count: Math.max(2, Math.ceil(mems.length / 4)), topics: 'same', leader: true };
    var p = page({ title: 'Make groups' });
    function draw(){
      p.body.innerHTML = '<div class="cw-top"><div class="cw-h1" style="margin-top:0">' + esc(w.title) + '</div><div class="cw-meta">' + mems.length + ' members to put in groups</div></div>' +
        '<div class="cw-sec">How to make the groups</div>' +
        [['auto', 'Make them for me', 'Mixed at random by the group size you pick'], ['hand', "I'll pick", 'You choose who goes in each group'], ['choose', 'Members choose', 'Each person joins a group with space']].map(function(x){ return '<button class="cw-opt' + (st.how === x[0] ? ' on' : '') + '" data-h="' + x[0] + '"><span class="cw-rd"></span><span style="flex:1;min-width:0"><b>' + x[1] + '</b><small>' + x[2] + '</small></span></button>'; }).join('') +
        (st.how === 'auto' ? '<label class="cw-f">People in each group<input name="size" type="number" min="2" max="50" value="' + st.size + '"></label>'
          : '<div class="cw-two"><label class="cw-f">Number of groups<input name="count" type="number" min="1" max="60" value="' + st.count + '"></label>' + (st.how === 'choose' ? '<label class="cw-f">Most people in a group<input name="size" type="number" min="1" max="50" value="' + st.size + '"></label>' : '') + '</div>') +
        '<div class="cw-sec">Project</div>' +
        [['same', w.general ? 'No topics' : 'Same task for every group', w.general ? 'The groups just work together' : 'Every group does "' + w.title + '"'], ['each', 'A topic for each group', 'Type one topic per line, in group order']].map(function(x){ return '<button class="cw-opt' + (st.topics === x[0] ? ' on' : '') + '" data-p="' + x[0] + '"><span class="cw-rd"></span><span style="flex:1;min-width:0"><b>' + x[1] + '</b><small>' + esc(x[2]) + '</small></span></button>'; }).join('') +
        (st.topics === 'each' ? '<label class="cw-f">Topics<textarea name="tp" placeholder="Group 1: Inflation in Ghana&#10;Group 2: Cocoa prices">' + esc(st.tp || '') + '</textarea></label>' : '') +
        (st.how !== 'choose' ? '<div class="cw-row" style="cursor:default"><span class="cw-rm"><b>Pick a leader in each group</b><small>' + (st.how === 'auto' ? 'Chosen at random' : 'The first person you put in each group') + '</small></span><button class="cw-tog' + (st.leader ? ' on' : '') + '" data-l aria-label="Pick a leader"></button></div>' : '') +
        '<div class="cw-note">Each group gets its own chat inside this collaboration and its own live document. Members only see their own group; admins see every group.</div>';
      p.body.querySelectorAll('[data-h]').forEach(function(b){ b.onclick = function(){ keep(); st.how = b.dataset.h; draw(); }; });
      p.body.querySelectorAll('[data-p]').forEach(function(b){ b.onclick = function(){ keep(); st.topics = b.dataset.p; draw(); }; });
      var l = p.body.querySelector('[data-l]'); if (l) l.onclick = function(){ st.leader = !st.leader; l.classList.toggle('on', st.leader); };
      p.foot([{ label: st.how === 'hand' ? 'Next: put people in groups' : 'Make groups', run: go }]);
    }
    function keep(){
      var g = function(n){ var e = p.body.querySelector('[name="' + n + '"]'); return e ? e.value : null; };
      if (g('size') != null) st.size = Math.max(1, Math.min(50, parseInt(g('size'), 10) || 4));
      if (g('count') != null) st.count = Math.max(1, Math.min(60, parseInt(g('count'), 10) || 2));
      if (g('tp') != null) st.tp = g('tp');
    }
    function topicFor(i){
      var dflt = w.general ? '' : w.title;
      if (st.topics !== 'each') return dflt;
      var lines = String(st.tp || '').split('\n').map(function(x){ return x.replace(/^\s*group\s*\d+\s*[:.\-]\s*/i, '').trim(); }).filter(Boolean);
      return lines[i] || dflt;
    }
    function go(){
      keep();
      if (!mems.length && st.how !== 'choose') { toast('There are no members to put in groups yet'); return; }
      var groups = [];
      if (st.how === 'auto') {
        var n = Math.max(1, Math.ceil(mems.length / st.size)); var sh = shuffle(mems);
        for (var i = 0; i < n; i++) groups.push([]);
        sh.forEach(function(x, j){ groups[j % n].push(x); });
        create(groups);
      } else if (st.how === 'choose') {
        for (var k = 0; k < st.count; k++) groups.push([]);
        create(groups);
      } else handPick();
    }
    function handPick(){
      var pick = {}; mems.forEach(function(x, i){ pick[x.otherUserId] = i % st.count; });
      var q = page({ title: 'Put people in groups' });
      q.body.innerHTML = '<div class="cw-note">Choose a group for each person.</div>' + mems.map(function(x){
        return '<div class="cw-row" style="cursor:default">' + avatar(x) + '<span class="cw-rm"><b>' + esc(x.name || 'Member') + '</b></span><label class="cw-f" style="margin:0"><select data-u="' + x.otherUserId + '" style="height:38px">' +
          Array.from({ length: st.count }, function(_, i){ return '<option value="' + i + '"' + (pick[x.otherUserId] === i ? ' selected' : '') + '>Group ' + (i + 1) + '</option>'; }).join('') + '</select></label></div>';
      }).join('');
      q.body.querySelectorAll('[data-u]').forEach(function(s){ s.onchange = function(){ pick[s.dataset.u] = +s.value; }; });
      q.foot([{ label: 'Make groups', run: function(){
        var groups = Array.from({ length: st.count }, function(){ return []; });
        mems.forEach(function(x){ groups[pick[x.otherUserId] || 0].push(x); });
        q.close(); create(groups.filter(function(g){ return g.length; }));
      } }]);
    }
    var busy = false;
    async function create(groups){
      if (busy) return; busy = true;
      p.foot([{ label: 'Making groups...', disabled: true }]);
      try {
        await LW.vendor();
        var admins = adminMembers(cid), my = me().id, fk = (w.settings && w.settings.fileKind) || 'doc', base = Date.now();
        var made = [];
        for (var i = 0; i < groups.length; i++) {
          var gid = 'collab-' + (base + i) + Math.floor(Math.random() * 90 + 10);
          var name = 'Group ' + (i + 1), mem = groups[i];
          var leader = st.how !== 'choose' && st.leader && mem.length ? (st.how === 'auto' ? mem[Math.floor(Math.random() * mem.length)] : mem[0]).otherUserId : null;
          var row = { id: gid, name: name, description: topicFor(i), created_by: my, members_can_add: false, visibility: 'private', parent_id: cid, work_id: w.id || null, project: topicFor(i), leader: leader, perms: st.how === 'choose' ? { choose: true } : {}, group_size: st.how === 'choose' ? st.size : null, group_set: w.title };
          var r = await sb().from('collaborations').insert(row);
          if (r.error && /group_set/.test(String(r.error.message || ''))) { delete row.group_set; r = await sb().from('collaborations').insert(row); }
          if (r.error) throw r.error;
          var mrows = admins.map(function(a){ return { collab_id: gid, user_id: a.otherUserId, name: a.otherUserId === my ? me().name : (a.name || 'Admin'), avatar_bg: 'bg-blue-100', icon: 'user', photo: a.otherUserId === my ? (me().photo || null) : (a.photo || null), role: 'admin' }; })
            .concat(mem.map(function(x){ return { collab_id: gid, user_id: x.otherUserId, name: x.name || 'Member', avatar_bg: x.avatarBg || 'bg-blue-100', icon: 'user', photo: x.photo || null, role: 'member' }; }));
          var seen = {}; mrows = mrows.filter(function(x){ if (seen[x.user_id]) return false; seen[x.user_id] = 1; return true; });
          var mr = await sb().from('collaboration_members').insert(mrows);
          if (mr.error) throw mr.error;
          var seed = fk === 'doc' ? await seedDocUpdate(name + (topicFor(i) ? ': ' + topicFor(i) : ''), w.instructions) : null;
          var file = await LW.create(gid, fk, name + ': ' + w.title, seed);
          if (file && w.id) await sb().from('collab_submissions').insert({ work_id: w.id, collab_id: cid, user_id: my, group_id: gid, file_id: file.id, status: 'working' });
          made.push({ id: gid, name: name, file: file, members: mem, project: topicFor(i), leader: leader });
        }
        if (typeof loadMyCollaborations === 'function') { try { await loadMyCollaborations(); } catch (e) {} }
        for (var j = 0; j < made.length; j++) {
          var g = made[j];
          var hasTopic = g.project && g.project !== w.title;
          if (g.file && meta(g.id)) await LW.postCard(g.id, g.file, 'Your group document for ' + w.title + (hasTopic ? '. Your topic: ' + g.project : '') + (g.leader ? '. Leader: ' + memberName(cid, g.leader) : ''));
          if (g.members.length) notify(g.members.map(function(x){ return x.otherUserId; }), { type: 'cw_new', collabId: g.id, workId: w.id || null, title: w.title, pushTitle: "You're in " + g.name, message: "You're in " + g.name + (w.general ? ' (' + w.title + ')' : ' for "' + w.title + '"') + (hasTopic ? ': ' + g.project : '') });
        }
        p.close();
        if (w.id && !w.general) {
          await postCard(cid, w, st.how === 'choose' ? 'Choose your group for this one' : 'Groups are ready. Open it to see yours.');
          if (st.how === 'choose') notify(mems.map(function(x){ return x.otherUserId; }), { type: 'cw_new', collabId: cid, workId: w.id, title: w.title, pushTitle: 'Choose your group', message: 'Pick a group for "' + w.title + '"' });
        } else {
          try { if (typeof sendGroupSystemEvent === 'function') sendGroupSystemEvent(cid, me().name + ' made ' + made.length + ' groups: ' + w.title + '. Open Collaboration info, then Groups, to see yours.'); } catch (e) {}
          if (st.how === 'choose') notify(mems.map(function(x){ return x.otherUserId; }), { type: 'cw_new', collabId: cid, title: w.title, pushTitle: 'Choose your group', message: 'Pick a group in ' + w.title });
        }
        groupCache[cid] = null; paintBars(true);
        if (done) done();
        toast(made.length + ' groups made');
      } catch (e) { console.warn(e); toast("Some groups didn't save. Check your connection."); busy = false; draw(); }
    }
    draw();
  }

  var groupCache = {};
  async function loadGroups(cid, force){
    var c = groupCache[cid];
    if (c && !force && Date.now() - c.at < 30000) return c.list;
    var r = await sb().from('collaborations').select('id,name,work_id,project,leader,parent_id,group_size,group_set,created_at').eq('parent_id', cid).order('created_at');
    if (r.error) r = await sb().from('collaborations').select('id,name,work_id,project,leader,parent_id,group_size,created_at').eq('parent_id', cid).order('created_at');
    var list = r.data || [];
    groupCache[cid] = { at: Date.now(), list: list };
    return list;
  }

  /* Groups page: every set of groups in the collaboration (general project groups and groups
     made for a piece of work). Admins see all of them; members see only the groups they are in. */
  CW.openGroups = async function(cid, workId){
    var admin = CW.isAdmin(cid);
    var p = page({ title: 'Groups', foot: admin ? [{ label: 'Make groups', run: function(){ CW.makeGroups(cid, function(){ p.close(); CW.openGroups(cid, workId); }); } }] : null });
    loading(p);
    if (workId === 'null' || workId === 'undefined') workId = null;
    try { if (await upgradeSets(cid, await loadGroups(cid, true))) {} } catch (e) {}
    var groups = (await loadGroups(cid, true)).filter(function(g){ return !workId || g.work_id === workId; });
    var ids = groups.map(function(g){ return g.id; });
    var mm = ids.length ? await sb().from('collaboration_members').select('collab_id,user_id,name,role,photo').in('collab_id', ids) : { data: [] };
    var ss = ids.length ? await sb().from('collab_submissions').select('*').in('group_id', ids) : { data: [] };
    var subs = ss.data || [], works = {};
    var wids = groups.map(function(g){ return g.work_id; }).filter(Boolean);
    if (wids.length) { var wr = await sb().from('collab_work').select('id,title').in('id', wids); (wr.data || []).forEach(function(x){ works[x.id] = x.title; }); }
    var setOf = function(g){ return g.group_set || (g.work_id && works[g.work_id]) || 'Groups'; };
    var sets = []; groups.forEach(function(g){ var k = setOf(g); if (sets.indexOf(k) < 0) sets.push(k); });
    var tab = workId && works[workId] ? works[workId] : 'all';
    var memOf = function(g){ return (mm.data || []).filter(function(x){ return x.collab_id === g.id && x.role !== 'admin'; }); };
    function stack(mem){
      if (!mem.length) return '<span class="cw-gnone">No one yet</span>';
      var shown = mem.slice(0, 6);
      return shown.map(function(x){ return avatar({ name: x.name, photo: x.photo, user_id: x.user_id }); }).join('') + (mem.length > shown.length ? '<span class="cw-av cw-gmore">+' + (mem.length - shown.length) + '</span>' : '');
    }
    function draw(){
      var list = groups.filter(function(g){ return tab === 'all' || setOf(g) === tab; });
      var html = sets.length > 1 ? '<div class="cw-pills">' + [['all', 'All']].concat(sets.map(function(x){ return [x, x]; })).map(function(t){ return '<button class="cw-pill' + (tab === t[0] ? ' on' : '') + '" data-t="' + esc(t[0]) + '">' + esc(t[1]) + '</button>'; }).join('') + '</div>' : '';
      if (!groups.length) html += '<div class="cw-empty">' + (admin ? 'No groups yet. Make groups for a project, a discussion or a piece of work. Each group gets its own chat and live document.' : "You're not in any group yet.") + '</div>';
      list.forEach(function(g){
        var mem = memOf(g), s = subs.find(function(x){ return x.group_id === g.id; });
        var st = !s ? '' : s.status === 'working' ? 'Working' : s.status === 'handed_in' ? 'Submitted' : 'Returned ' + fmtN(s.score) + '/' + fmtN(s.max_score);
        var lead = mem.find(function(x){ return x.user_id === g.leader; });
        var bits = []; if (g.project && g.project !== works[g.work_id] && g.project !== g.group_set) bits.push(g.project); if (lead) bits.push('Leader: ' + first(lead.name)); if (st) bits.push(st);
        if (tab === 'all' && sets.length > 1) bits.unshift(setOf(g));
        html += '<button class="cw-grow" data-g="' + g.id + '"><span class="cw-gm"><b>' + esc(g.name) + (s && s.late ? '<span class="cw-tag">Late</span>' : '') + '</b>' + (bits.length ? '<small>' + esc(bits.join('. ')) + '</small>' : '') + '<span class="cw-gav">' + stack(mem) + '</span></span><span class="cw-ra">' + ic('arrow', 16, 2.4) + '</span></button>';
      });
      p.body.innerHTML = html;
      p.body.querySelectorAll('[data-t]').forEach(function(b){ b.onclick = function(){ tab = b.dataset.t; draw(); }; });
      p.body.querySelectorAll('[data-g]').forEach(function(b){ b.onclick = function(){ var g = groups.find(function(x){ return x.id === b.dataset.g; }); if (g) openGroup(cid, g, { works: works, subs: subs, mem: memOf(g), set: setOf(g), refresh: function(){ p.close(); CW.openGroups(cid, workId); } }); }; });
    }
    draw();
  };

  // One group: its chat, document and members; admins can move people and give the group work
  function openGroup(cid, g, ctx){
    var admin = CW.isAdmin(cid);
    var s = ctx.subs.find(function(x){ return x.group_id === g.id; });
    var mem = ctx.mem;
    var p = page({ title: g.name });
    var sub = [ctx.set]; if (g.project && g.project !== ctx.set) sub.push(g.project);
    var lead = mem.find(function(x){ return x.user_id === g.leader; });
    var html = '<div class="cw-meta" style="margin:-4px 2px 6px">' + esc(sub.join('. ')) + '</div>' +
      rowHTML({ id: 'chat', icon: (typeof navLineIcon === 'function' ? String(navLineIcon('messages')).replace('<svg', '<svg width="22" height="22" style="width:22px;height:22px"') : ic('doc')), label: 'Group chat', sub: 'Only this group and the admins' }) +
      rowHTML({ id: 'doc', icon: ic('doc'), label: 'Group document', sub: s && s.file_id ? 'Live document for the group' : 'Live files for the group' }) +
      rowHTML({ id: 'mem', icon: people(22), label: 'Members', sub: mem.length ? mem.map(function(x){ return first(x.name) + (x.user_id === g.leader ? ' (leader)' : ''); }).join(', ') : 'No one yet' });
    if (admin) {
      html += '<div class="cw-sec">Admin</div>' +
        rowHTML({ id: 'move', icon: people(22), label: 'Move or add people', sub: 'Choose who is in this group' }) +
        rowHTML({ id: 'work', icon: ic('check'), label: 'Give this group work', sub: 'Set an assignment, quiz or practice in the group chat' });
      if (s && s.status !== 'working') html += rowHTML({ id: 'grade', icon: ic('check'), label: s.status === 'returned' ? 'Change the grade' : 'Grade this group' });
    }
    p.body.innerHTML = html;
    bind(p.body, {
      chat: function(){ CW.openGroupChat(g.id); },
      doc: function(){ if (s && s.file_id) LW.openFile(s.file_id); else LW.openWorkSheet(g.id); },
      mem: function(){ LW.sheet({ title: 'Members', html: mem.length ? mem.map(function(x){ return '<div class="cw-row" style="cursor:default">' + avatar({ name: x.name, photo: x.photo, user_id: x.user_id }) + '<span class="cw-rm"><b>' + esc(x.name || 'Member') + '</b>' + (x.user_id === g.leader ? '<small>Leader</small>' : '') + '</span></div>'; }).join('') : '<div class="cw-empty">No one yet</div>' }); },
      move: function(){ moveGroupPeople(cid, g, ctx, function(){ p.close(); ctx.refresh(); }); },
      work: function(){ if (!meta(g.id)) { toast('Open the group chat once, then try again'); return; } CW.openNew(g.id, function(){ toast('Posted in ' + g.name); }); },
      grade: function(){ gradeGroup(cid, g, s, mem, function(){ p.close(); ctx.refresh(); }); }
    });
  }

  // Pick who is in a group. People moved here leave the other groups in the same set.
  async function moveGroupPeople(cid, g, ctx, done){
    var all = nonAdminMembers(cid);
    var groups = (await loadGroups(cid, true)).filter(function(x){ return (x.group_set || x.work_id || '') === (g.group_set || g.work_id || '') && x.id !== g.id; });
    var gids = groups.map(function(x){ return x.id; });
    var other = gids.length ? (await sb().from('collaboration_members').select('collab_id,user_id').in('collab_id', gids).neq('role', 'admin')).data || [] : [];
    var inG = {}; ctx.mem.forEach(function(x){ inG[x.user_id] = true; });
    var elsewhere = {}; other.forEach(function(x){ var gg = groups.find(function(y){ return y.id === x.collab_id; }); if (gg) elsewhere[x.user_id] = gg.name; });
    var pick = Object.assign({}, inG);
    var p = page({ title: 'People in ' + g.name });
    function draw(){
      p.body.innerHTML = '<div class="cw-note">Tick everyone who should be in ' + esc(g.name) + '. Anyone you tick who is in another group of this set moves here.</div>' +
        (all.length ? all.map(function(x){ var on = !!pick[x.otherUserId]; return '<button class="cw-row" data-u="' + x.otherUserId + '">' + avatar(x) + '<span class="cw-rm"><b>' + esc(x.name || 'Member') + '</b><small>' + esc(on && inG[x.otherUserId] ? 'In this group' : elsewhere[x.otherUserId] ? 'In ' + elsewhere[x.otherUserId] : 'Not in a group') + '</small></span><span class="cw-chk' + (on ? ' on' : '') + '"></span></button>'; }).join('') : '<div class="cw-empty">No members yet</div>');
      p.body.querySelectorAll('[data-u]').forEach(function(b){ b.onclick = function(){ var u = b.dataset.u; if (pick[u]) delete pick[u]; else pick[u] = true; draw(); }; });
    }
    draw();
    p.foot([{ label: 'Save', run: async function save(){
      p.foot([{ label: 'Saving...', disabled: true }]);
      try {
        var add = all.filter(function(x){ return pick[x.otherUserId] && !inG[x.otherUserId]; });
        var drop = Object.keys(inG).filter(function(u){ return !pick[u]; });
        if (add.length) {
          var moving = add.map(function(x){ return x.otherUserId; }).filter(function(u){ return elsewhere[u]; });
          if (moving.length && gids.length) await sb().from('collaboration_members').delete().in('collab_id', gids).in('user_id', moving).neq('role', 'admin');
          var r = await sb().from('collaboration_members').insert(add.map(function(x){ return { collab_id: g.id, user_id: x.otherUserId, name: x.name || 'Member', avatar_bg: x.avatarBg || 'bg-blue-100', icon: 'user', photo: x.photo || null, role: 'member' }; }));
          if (r.error) throw r.error;
          notify(add.map(function(x){ return x.otherUserId; }), { type: 'cw_new', collabId: g.id, title: g.name, pushTitle: "You're in " + g.name, message: "You're now in " + g.name + ' (' + ctx.set + ')' });
        }
        if (drop.length) { var d = await sb().from('collaboration_members').delete().eq('collab_id', g.id).in('user_id', drop).neq('role', 'admin'); if (d.error) throw d.error; }
        groupCache[cid] = null;
        if (typeof loadMyCollaborations === 'function') { try { await loadMyCollaborations(); } catch (e) {} }
        p.close(); toast('Saved'); if (done) done();
      } catch (e) { console.warn(e); toast("That didn't save. Check your connection."); draw(); p.foot([{ label: 'Save', run: save }]); }
    } }]);
  }

  // The hidden assignment behind a set of general groups: it is what a group hands in to, and what the admins grade
  async function setWork(cid, name){
    try {
      var r = await sb().from('collab_work').insert({ collab_id: cid, kind: 'assignment', title: String(name || 'Groups').slice(0, 140), instructions: '', points: 100, mode: 'groups', questions: [], settings: { general: true, fileKind: 'doc' }, created_by: me().id }).select('id,points').single();
      return r.error ? null : r.data;
    } catch (e) { return null; }
  }
  // Groups made before that existed get it the first time an admin opens Groups
  async function upgradeSets(cid, groups){
    if (!CW.isAdmin(cid)) return false;
    var bySet = {};
    groups.forEach(function(g){ if (!g.work_id && g.group_set) (bySet[g.group_set] = bySet[g.group_set] || []).push(g); });
    var names = Object.keys(bySet); if (!names.length) return false;
    var my = me().id;
    for (var i = 0; i < names.length; i++) {
      var w = await setWork(cid, names[i]); if (!w) continue;
      for (var j = 0; j < bySet[names[i]].length; j++) {
        var g = bySet[names[i]][j];
        await sb().from('collaborations').update({ work_id: w.id }).eq('id', g.id);
        g.work_id = w.id;
        var fid = null;
        try { var files = window.LW && LW.listFiles ? await LW.listFiles(g.id, true) : []; var d = (files || []).filter(function(f){ return f.convo_id === g.id; }).pop(); fid = d ? d.id : null; } catch (e) {}
        await sb().from('collab_submissions').insert({ work_id: w.id, collab_id: cid, user_id: my, group_id: g.id, file_id: fid, status: 'working' });
      }
    }
    groupCache[cid] = null;
    if (typeof loadMyCollaborations === 'function') { try { await loadMyCollaborations(); } catch (e) {} }
    return true;
  }
  CW.upgradeSets = upgradeSets;

  // Make groups from the Groups page: general groups, or groups for a piece of work
  CW.makeGroups = async function(cid, done){
    if (!CW.isAdmin(cid)) return;
    var st = { kind: 'general', name: 'Project groups', work: null };
    var works = ((await sb().from('collab_work').select('id,kind,title,mode,settings,instructions').eq('collab_id', cid).order('created_at', { ascending: false })).data || []).filter(function(w){ return w.kind === 'assignment'; });
    var p = page({ title: 'Make groups' });
    function draw(){
      p.body.innerHTML = '<label class="cw-f">Name for these groups<input name="nm" maxlength="60" value="' + esc(st.name) + '" placeholder="Project groups"></label>' +
        '<div class="cw-sec">What the groups are for</div>' +
        [['general', 'General groups', 'For a project, a discussion or any team work'], ['work', 'For a piece of work', works.length ? 'Pick an assignment to do in groups' : 'Set an assignment first, then make groups for it']].map(function(x){ return '<button class="cw-opt' + (st.kind === x[0] ? ' on' : '') + '" data-k="' + x[0] + '"><span class="cw-rd"></span><span style="flex:1;min-width:0"><b>' + x[1] + '</b><small>' + x[2] + '</small></span></button>'; }).join('') +
        (st.kind === 'work' && works.length ? '<div class="cw-sec">Assignment</div>' + works.map(function(w){ return '<button class="cw-opt' + (st.work === w.id ? ' on' : '') + '" data-w="' + w.id + '"><span class="cw-rd"></span><span style="flex:1;min-width:0"><b>' + esc(w.title) + '</b>' + (w.mode === 'groups' ? '<small>Already has groups</small>' : '') + '</span></button>'; }).join('') : '');
      var nm = p.body.querySelector('[name=nm]'); nm.oninput = function(){ st.name = nm.value; };
      p.body.querySelectorAll('[data-k]').forEach(function(b){ b.onclick = function(){ st.kind = b.dataset.k; draw(); }; });
      p.body.querySelectorAll('[data-w]').forEach(function(b){ b.onclick = function(){ st.work = b.dataset.w; var w = works.find(function(x){ return x.id === st.work; }); if (w) st.name = w.title; draw(); }; });
    }
    draw();
    p.foot([{ label: 'Next', run: async function(){
      var name = String(st.name || '').trim().slice(0, 60);
      if (st.kind === 'general') {
        if (!name) { toast('Give these groups a name'); return; }
        var bw = await setWork(cid, name);
        p.close(); setupGroups(cid, { id: bw ? bw.id : null, title: name, general: true, kind: 'assignment', points: bw ? bw.points : 100, settings: { fileKind: 'doc', general: true } }, done);
        return;
      }
      if (!works.length) { p.close(); CW.openNew(cid, done); return; }
      var w = works.find(function(x){ return x.id === st.work; });
      if (!w) { toast('Pick an assignment'); return; }
      if (w.mode !== 'groups') await sb().from('collab_work').update({ mode: 'groups' }).eq('id', w.id);
      p.close(); setupGroups(cid, w, done);
    } }]);
  };

  async function gradeGroup(cid, g, sub, mem, done){
    var wr = await sb().from('collab_work').select('id,title,points').eq('id', sub.work_id).maybeSingle();
    var w = wr.data || { title: '', points: 0 };
    var weights = {}, tot = 0;
    if (sub.file_id) {
      var ch = await sb().from('live_file_changes').select('user_id,weight').eq('file_id', sub.file_id).limit(5000);
      (ch.data || []).forEach(function(x){ if (!mem.some(function(m){ return m.user_id === x.user_id; })) return; weights[x.user_id] = (weights[x.user_id] || 0) + (Number(x.weight) || 1); tot += Number(x.weight) || 1; });
    }
    var n = mem.length || 1;
    var p = page({ title: g.name });
    var per = Object.assign({}, sub.per_person || {});
    p.body.innerHTML = '<div class="cw-top"><div class="cw-h1" style="margin-top:0">' + esc(w.title) + '</div><div class="cw-meta">Submitted ' + esc(ago(sub.handed_in_at)) + (sub.late ? '<span class="cw-tag">Late</span>' : '') + '</div></div>' +
      (sub.file_id ? rowHTML({ id: 'file', icon: ic('doc'), label: 'Open the group document' }) : '') +
      '<div class="cw-two" style="align-items:flex-end"><label class="cw-f">Group score<input name="sc" type="number" min="0" step="0.5" value="' + (sub.score != null ? sub.score : '') + '"></label><div class="cw-f" style="padding-bottom:12px;font-size:15px;color:var(--c-sub)">out of ' + (w.points || 0) + '</div></div>' +
      '<div class="cw-sec">Each person</div><div class="cw-note" style="margin-top:4px">Shares come from the contribution report. Change any mark you want.</div>' +
      mem.map(function(m){ var sh = tot ? (weights[m.user_id] || 0) / tot : 1 / n; return '<div class="cw-row" style="cursor:default"><span class="cw-rm"><b>' + esc(m.name) + (m.user_id === g.leader ? ' (leader)' : '') + '</b><small>' + Math.round(sh * 100) + '% of the work</small></span><label class="cw-f" style="margin:0;width:90px"><input data-pp="' + m.user_id + '" data-sh="' + sh + '" type="number" min="0" step="0.5" style="height:38px" value="' + (per[m.user_id] != null ? per[m.user_id] : '') + '"></label></div>'; }).join('') +
      '<label class="cw-f">Remark<textarea name="rm" maxlength="1500">' + esc(sub.remark || '') + '</textarea></label>';
    bind(p.body, { file: function(){ LW.openFile(sub.file_id); } });
    var sc = p.body.querySelector('[name=sc]');
    function suggest(){
      var v = parseFloat(sc.value); if (isNaN(v)) return;
      p.body.querySelectorAll('[data-pp]').forEach(function(i){ if (i.dataset.touched) return; var s = Number(i.dataset.sh); var val = Math.min(w.points || v, Math.round(v * s * n * 2) / 2); i.value = val; });
    }
    sc.oninput = suggest;
    p.body.querySelectorAll('[data-pp]').forEach(function(i){ i.oninput = function(){ i.dataset.touched = '1'; }; });
    if (sub.score == null) {} else if (!Object.keys(per).length) suggest();
    p.foot([{ label: sub.status === 'returned' ? 'Update' : 'Return', run: async function(){
      var v = parseFloat(sc.value); if (isNaN(v) || v < 0) { toast('Enter a group score'); return; }
      if (w.points && v > w.points) { toast("The score can't be more than " + w.points); return; }
      var pp = {}; p.body.querySelectorAll('[data-pp]').forEach(function(i){ var x = parseFloat(i.value); pp[i.dataset.pp] = isNaN(x) ? v : Math.max(0, x); });
      var r = await sb().from('collab_submissions').update({ score: v, max_score: w.points || null, per_person: pp, remark: p.body.querySelector('[name=rm]').value.trim() || null, status: 'returned' }).eq('id', sub.id);
      if (r.error) { toast("That didn't save. Try again."); return; }
      mem.forEach(function(m){ notify([m.user_id], { type: 'cw_grade', collabId: cid, workId: w.id, title: w.title, pushTitle: 'Marked: ' + w.title, message: g.name + "'s work on \"" + w.title + '" was returned. Your mark: ' + fmtN(pp[m.user_id]) + '/' + fmtN(w.points) }); });
      toast('Returned'); p.close(); if (done) done();
    } }]);
  }

  async function memberGroupWork(ctx){
    var p = ctx.p, w = ctx.w, cid = ctx.cid;
    var groups = (await loadGroups(cid, true)).filter(function(g){ return g.work_id === w.id; });
    // members can only read the groups they are in, so any group returned here is theirs
    var mine = groups.filter(function(g){ var m = meta(g.id); return m && (m.members || []).some(function(x){ return x.mine; }); })[0] || groups.filter(function(g){ return meta(g.id); })[0] || groups[0] || null;
    var html = topHTML(w);
    if (mine) {
      var s = await sb().from('collab_submissions').select('*').eq('group_id', mine.id).maybeSingle();
      var sub = s.data;
      if (sub && sub.status === 'returned') {
        var myMark = sub.per_person && sub.per_person[me().id] != null ? sub.per_person[me().id] : sub.score;
        html += resultHTML(Object.assign({}, sub, { score: myMark }), w) + (myMark !== sub.score ? '<div class="cw-meta">Group score ' + fmtN(sub.score) + '/' + fmtN(sub.max_score) + '</div>' : '');
      } else if (sub && sub.status === 'handed_in') html += '<div class="cw-note">Your group submitted this ' + esc(ago(sub.handed_in_at)) + '.</div>';
      html += rowHTML({ id: 'chat', icon: people(22), label: 'Your group: ' + mine.name, sub: mine.project && mine.project !== w.title ? mine.project : 'Open your group chat' });
      if (sub && sub.file_id) html += rowHTML({ id: 'doc', icon: ic('doc'), label: 'Group document' });
      p.body.innerHTML = html;
      bind(p.body, { chat: function(){ CW.openGroupChat(mine.id); }, doc: function(){ LW.openFile(sub.file_id); } });
      p.foot(sub && sub.status === 'working' && !w.closed ? [{ label: 'Submit work', run: function(){ CW.handInGroup(mine.id, function(){ memberWork(ctx); }); } }] : []);
      return;
    }
    var og = await sb().rpc('collab_open_groups', { p_parent: cid, p_work: w.id });
    var open = og.data || [];
    var canChoose = open.length && groups.length === 0;
    if (!canChoose) {
      p.body.innerHTML = html + '<div class="cw-note">You haven\'t been put in a group yet. You\'ll get a notice when you are.</div>';
      p.foot([]); return;
    }
    p.body.innerHTML = html + '<div class="cw-sec">Choose your group</div>' + open.map(function(g){
      var full = g.size && g.count >= g.size;
      return '<div class="cw-row" style="cursor:default"><span class="cw-ri">' + people(22) + '</span><span class="cw-rm"><b>' + esc(g.name) + (g.project && g.project !== w.title ? ': ' + esc(g.project) : '') + '</b><small>' + (g.names && g.names.length ? esc(g.names.map(first).join(', ')) : 'No one yet') + (g.size ? '. ' + g.count + ' of ' + g.size + ' places taken' : '') + '</small></span>' +
        (full ? '<span class="cw-rv">Full</span>' : '<button class="cw-sm p" data-j="' + esc(g.id) + '">Join</button>') + '</div>';
    }).join('');
    p.foot([]);
    p.body.querySelectorAll('[data-j]').forEach(function(b){ b.onclick = async function(){
      b.disabled = true;
      var r = await sb().rpc('join_collab_group', { p_group: b.dataset.j });
      var st = r.data && r.data.status;
      if (st !== 'joined') { toast(st === 'full' ? 'That group is full' : st === 'already' ? "You're already in a group" : "That didn't work. Try again."); b.disabled = false; return; }
      if (typeof loadMyCollaborations === 'function') { try { await loadMyCollaborations(); } catch (e) {} }
      groupCache[cid] = null; toast('You joined'); memberWork(ctx); paintBars(true);
    }; });
  }

  CW.openGroupChat = async function(gid){
    if (!meta(gid) && typeof loadMyCollaborations === 'function') { try { await loadMyCollaborations(); } catch (e) {} }
    if (!meta(gid)) { toast("That group isn't available"); return; }
    try { localStorage.setItem('cw_seen_' + gid, String(Date.now())); } catch (e) {}
    openChat(gid);
  };
  async function groupSub(gid){
    var r = await sb().from('collab_submissions').select('*').eq('group_id', gid).limit(1);
    return (r.data || [])[0] || null;
  }
  CW.openGroupDoc = async function(gid){
    var s = await groupSub(gid);
    if (s && s.file_id) LW.openFile(s.file_id); else LW.openWorkSheet(gid);
  };
  CW.showProject = function(gid){ var m = meta(gid) || {}; LW.sheet({ title: 'Project', html: '<div style="font-size:15px;line-height:1.55;white-space:pre-wrap;margin:0 2px 8px">' + esc(m.project || '') + '</div>' + (m.leader ? '<div style="font-size:13px;color:var(--lw-sub)">Leader: ' + esc(memberName(gid, m.leader)) + '</div>' : '') }); };
  async function groupDocInfo(gid){
    var s = await groupSub(gid); var el = document.getElementById('cw-gstat'); if (!el) return;
    el.textContent = !s ? '' : s.status === 'working' ? 'Not yet' : s.status === 'handed_in' ? 'Submitted' : 'Returned';
  }
  // Share something the group made to the main collaboration (everyone there can see it)
  CW.shareGroupWork = async function(gid){
    var m = meta(gid); if (!m || !m.parentId || !window.LW) return;
    var pm = meta(m.parentId) || {};
    var files = [];
    try { files = await LW.listFiles(gid, true); } catch (e) {}
    if (!files.length) { toast('Nothing to share yet. Start a document in the group first.'); return; }
    var go = async function(f){
      var ok = await LW.shareTo(f.id, m.parentId, 'view');
      if (!ok) { toast("It couldn't be shared"); return; }
      await LW.postCard(m.parentId, f, m.name + ' shared their work');
      toast('Shared to ' + (pm.name || 'the collaboration'));
    };
    if (files.length === 1) { var ok1 = await LW.confirm('Share to ' + (pm.name || 'the collaboration') + '?', 'Everyone there can open "' + (files[0].title || 'the document') + '". They can look at it but not change it.', 'Share'); if (ok1) go(files[0]); return; }
    var sh = LW.sheet({ title: 'Share to ' + (pm.name || 'the collaboration'), html: '<div style="font-size:12.5px;color:var(--lw-sub);margin:0 4px 10px">Everyone there can open it and look at it.</div><div class="lw-list">' + files.map(function(f, i){ return '<button class="lw-li" data-i="' + i + '"><span style="flex:1;min-width:0"><b style="display:block;font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(f.title || 'Untitled') + '</b></span></button>'; }).join('') + '</div>' });
    sh.body.querySelectorAll('[data-i]').forEach(function(b){ b.onclick = function(){ sh.close(); go(files[+b.dataset.i]); }; });
  };
  CW.handInGroup = async function(gid, after){
    var s = await groupSub(gid);
    if (!s) { toast('Your admin needs to open Groups once before work can be submitted here'); return; }
    if (s.status !== 'working') { toast(s.status === 'returned' ? 'This was already marked' : 'Your group already submitted this'); return; }
    var w = await sb().from('collab_work').select('title,closed').eq('id', s.work_id).maybeSingle();
    if (w.data && w.data.closed) { toast('This is closed'); return; }
    var ok = await LW.confirm('Submit work for the group?', 'This hands in "' + ((w.data && w.data.title) || 'the work') + '" for everyone in the group, and the group document locks.', 'Submit'); if (!ok) return;
    var r = await sb().from('collab_submissions').update({ status: 'handed_in' }).eq('id', s.id);
    if (r.error) { toast("That didn't work. Try again."); return; }
    toast('Submitted');
    try { if (typeof sendGroupSystemEvent === 'function') sendGroupSystemEvent(gid, me().name + ' submitted the group\'s work'); } catch (e) {}
    var m = meta(gid); if (m && m.parentId) notify(adminMembers(m.parentId).map(function(x){ return x.otherUserId; }), { type: 'cw_new', collabId: m.parentId, workId: s.work_id, title: (w.data && w.data.title) || '', pushTitle: m.name + ' submitted', message: m.name + ' submitted "' + ((w.data && w.data.title) || '') + '"' });
    groupDocInfo(gid);
    if (after) after();
  };

  /* =====================================================================
     Bars under the chat header, and the composer for admin-only chats
     ===================================================================== */
  function unreadIn(gid){
    var seen = 0; try { seen = +localStorage.getItem('cw_seen_' + gid) || 0; } catch (e) {}
    var list = (typeof conversationMessages !== 'undefined' && conversationMessages[gid]) || [];
    return list.filter(function(x){ return x.from !== 'me' && (x.time || 0) > seen; }).length;
  }
  var lastPaint = '';
  async function paintBars(force){
    var slot = document.getElementById('cw-slot'); if (!slot) return;
    var cid = typeof activeConvoId !== 'undefined' ? activeConvoId : null;
    if (!isCollab(cid)) { if (slot.innerHTML) slot.innerHTML = ''; lastPaint = ''; composer(cid); return; }
    var m = meta(cid); if (!m) return;
    composer(cid);
    if (m.parentId) {
      try { localStorage.setItem('cw_seen_' + cid, String(Date.now())); } catch (e) {}
      var key = 'g:' + cid;
      if (!force && slot.dataset.k === key) return;
      slot.dataset.k = key;
      var pm = meta(m.parentId);
      slot.innerHTML = '<button class="cw-bar" data-gdoc><span class="cw-bi">' + ic('doc', 20) + '</span><span class="cw-bm"><b>' + esc(m.name) + ' document</b><small>Only ' + esc(m.name) + ' and the admins can see this' + (pm ? ', inside ' + esc(pm.name || '') : '') + '</small></span><span class="cw-ra">' + ic('arrow', 15, 2.4) + '</span></button>';
      slot.querySelector('[data-gdoc]').onclick = function(){ CW.openGroupDoc(cid); };
      // quick actions for the group: share to the collaboration, hand in the final work
      var acts = document.createElement('div'); acts.className = 'cw-gacts';
      acts.innerHTML = '<button type="button" data-gshare>' + ic('share', 16) + '<span>Share to ' + esc((pm && pm.name) || 'the collaboration') + '</span></button>' + (m.workId ? '<button type="button" data-ghand>' + ic('hand', 16) + '<span>Submit work</span></button>' : '');
      slot.appendChild(acts);
      acts.querySelector('[data-gshare]').onclick = function(){ CW.shareGroupWork(cid); };
      var hb = acts.querySelector('[data-ghand]'); if (hb) hb.onclick = function(){ CW.handInGroup(cid); };
      return;
    }
    var groups;
    try { groups = await loadGroups(cid, force); } catch (e) { return; }
    if (typeof activeConvoId === 'undefined' || activeConvoId !== cid) return;
    var admin = CW.isAdmin(cid), html = '';
    if (groups.length) {
      if (admin) {
        var last = groups[groups.length - 1];
        var setKey = function(g){ return g.group_set || g.work_id || ''; };
        var same = groups.filter(function(g){ return setKey(g) === setKey(last); });
        var title = last.group_set || (last.work_id ? cardCache['t' + last.work_id] : '') || '';
        if (!title && last.work_id) { try { var wr = await sb().from('collab_work').select('title').eq('id', last.work_id).maybeSingle(); title = cardCache['t' + last.work_id] = (wr.data && wr.data.title) || 'Group work'; } catch (e) { title = 'Group work'; } }
        if (!title) title = 'Groups';
        html = '<button class="cw-bar" data-gall="' + (last.work_id || '') + '"><span class="cw-bm"><b>Groups: ' + esc(title) + '</b><small>' + same.length + ' groups. Tap to see each one</small></span><span class="cw-ra">' + ic('arrow', 15, 2.4) + '</span></button>';
      } else {
        var mine = groups.filter(function(g){ var gm = meta(g.id); return gm && (gm.members || []).some(function(x){ return x.mine; }); });
        if (!mine.length) mine = groups.filter(function(g){ return meta(g.id); });
        var g1 = mine[mine.length - 1];
        if (g1) { var un = unreadIn(g1.id); html = '<button class="cw-bar" data-gone="' + g1.id + '"><span class="cw-bm"><b>Your group: ' + esc(g1.name) + '</b><small>' + esc(g1.project || 'Tap to open your group chat') + '</small></span>' + (un ? '<span class="cw-bn">' + (un > 99 ? '99+' : un) + '</span>' : '') + '<span class="cw-ra">' + ic('arrow', 15, 2.4) + '</span></button>'; }
      }
    }
    var sig = cid + '|' + html;
    if (!force && sig === lastPaint) return;
    lastPaint = sig; slot.dataset.k = 'p:' + cid;
    slot.innerHTML = html;
    var a = slot.querySelector('[data-gall]'); if (a) a.onclick = function(){ CW.openGroups(cid, a.dataset.gall || null); };
    var b = slot.querySelector('[data-gone]'); if (b) b.onclick = function(){ CW.openGroupChat(b.dataset.gone); };
  }
  CW.paintBars = paintBars;
  function composer(cid){
    var input = document.getElementById('convo-input'); if (!input) return;
    var row = input.closest('.wa-row'); if (!row) return;
    var host = row.parentElement;
    var blocked = isCollab(cid) && !CW.allows(cid, 'messages');
    var note = host.querySelector('.cw-ro');
    if (blocked) {
      row.style.display = 'none';
      if (!note) { note = document.createElement('div'); note.className = 'cw-ro'; note.textContent = 'Only admins can send messages here'; row.insertAdjacentElement('afterend', note); }
    } else {
      if (row.style.display === 'none') row.style.display = '';
      if (note) note.remove();
    }
  }

  var obsT = null, lastCid = null;
  new MutationObserver(function(){
    if (obsT) return;
    obsT = setTimeout(function(){
      obsT = null;
      var cid = typeof activeConvoId !== 'undefined' ? activeConvoId : null;
      var slot = document.getElementById('cw-slot');
      if (!slot) { lastCid = null; return; }
      var fresh = cid !== lastCid || !slot.dataset.k; lastCid = cid;
      paintBars(fresh);
      fillCards();
    }, 150);
  }).observe(document.body, { childList: true, subtree: true });

  /* ---------------- ?work= link from a notification ---------------- */
  try {
    var q = new URLSearchParams(location.search), wid = q.get('work');
    if (wid && isUuid(wid)) {
      var tries = 0, t = setInterval(function(){
        tries++;
        if ((me().id && typeof convoMeta !== 'undefined') || tries > 40) {
          clearInterval(t);
          try { q.delete('work'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } catch (e) {}
          CW.openWork(wid);
        }
      }, 400);
    }
  } catch (e) {}
})();
