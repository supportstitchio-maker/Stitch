/* Stittch live files.
   Documents, spreadsheets and slides that everyone in a chat or collaboration edits together, live.
   - Edits merge with Yjs (no one overwrites anyone), travel over a private Supabase Realtime channel
     ("lw:<file id>") and are saved as small updates in public.live_file_updates.
   - Who is here, their cursor and their selection travel as Yjs "awareness".
   - Every change is logged with a name (public.live_file_changes) and versions can be restored
     (public.live_file_versions).
   - The editors themselves live in live-doc.js, live-sheet.js and live-slides.js and are loaded the
     first time a file of that kind opens, together with live-vendor.js (Yjs + Quill). */
(function(){
  'use strict';
  var V = '20261231p1';
  var LW = window.LW = window.LW || {};
  LW.kinds = LW.kinds || {};
  var KIND = {
    doc:    { label: 'Document',    ext: 'DOC', noun: 'document',    file: 'live-doc.js' },
    sheet:  { label: 'Spreadsheet', ext: 'XLS', noun: 'spreadsheet', file: 'live-sheet.js', deps: ['live-sheet-engine.js'] },
    slides: { label: 'Slides',      ext: 'PPT', noun: 'slides',      file: 'live-slides.js' }
  };
  LW.KIND = KIND;

  /* ---------------- icons (plain line icons, no fills) ---------------- */
  var P = {
    undo:'<path d="M9 7L4 12l5 5M4 12h11a5 5 0 010 10h-2"/>', redo:'<path d="M15 7l5 5-5 5M20 12H9a5 5 0 000 10h2"/>',
    paint:'<path d="M18.5 3.5a2 2 0 012.8 2.8L12 15.6 9.2 12.8z"/><path d="M9 13c-2.5 0-4 1.5-4 3.5 0 1.3-.7 2.3-2 2.8 1.2 1.1 2.8 1.7 4.5 1.7 2.8 0 4.7-2 4.5-5"/>',
    bold:'<path d="M7 4.5h6a3.5 3.5 0 010 7H7zM7 11.5h7a4 4 0 010 8H7z"/>', ital:'<path d="M10 4.5h8M6 19.5h8M14 4.5l-4 15"/>',
    under:'<path d="M7 4v7a5 5 0 0010 0V4M5 20.5h14"/>', strike:'<path d="M4 12h16M16.5 7.5C16 5.5 14.2 4.5 12 4.5c-2.8 0-4.5 1.5-4.5 3.5M7.5 16.5c.5 2 2.3 3 4.5 3 2.8 0 4.5-1.5 4.5-3.5"/>',
    sub:'<path d="M4 5l7 9M11 5l-7 9M15 15.5a2 2 0 114 0c0 1.5-4 3-4 4.5h4"/>', sup:'<path d="M4 9l7 9M11 9l-7 9M15 4.5a2 2 0 114 0c0 1.5-4 3-4 4.5h4"/>',
    color:'<path d="M6 16L12 3l6 13M8.3 11h7.4"/>', hl:'<path d="M14.5 4l5.5 5.5-8 8-5.5-5.5zM7 12l-3 6.5h5l1.5-1.5"/>',
    clear:'<path d="M6 4.5h12M12 4.5L9 19.5M14 14l6 6M20 14l-6 6"/>',
    chevD:'<path d="M6 9l6 6 6-6"/>',
    mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>', user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    poll:'<path d="M5 20V11M12 20V4M19 20v-6"/>', cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', tmpl:'<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    al:'<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', ac:'<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', ar:'<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>', aj:'<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>',
    bul:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="2.4"/>', num:'<path d="M10 6h10M10 12h10M10 18h10M4 4.5h1.5v4M3.5 14.5a1.3 1.3 0 012.5.4c0 1-2.5 1.6-2.5 3h2.6"/>',
    check:'<rect x="3.5" y="4.5" width="6" height="6" rx="1.5"/><path d="M5 7.5l1.3 1.3L8.5 6M13 7.5h7.5M3.5 14.5h6v6h-6zM13 17.5h7.5"/>',
    indent:'<path d="M4 6h16M11 10h9M11 14h9M4 18h16M4 9.5l3 2.5-3 2.5"/>', outdent:'<path d="M4 6h16M11 10h9M11 14h9M4 18h16M7 9.5L4 12l3 2.5"/>',
    spacing:'<path d="M10 6h10M10 12h10M10 18h10M5 4v16M3 6l2-2 2 2M3 18l2 2 2-2"/>',
    table:'<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 9.3h17M3.5 14.6h17M9.5 4v16M15 4v16"/>',
    img:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8 8.5"/>',
    shape:'<circle cx="8.5" cy="8.5" r="4.5"/><path d="M12 12.5h8.5V21H12z"/>', chart:'<path d="M4 20V10M10 20V4M16 20v-7M2.5 20h19"/>',
    link:'<path d="M10 14a4.5 4.5 0 006.4 0l3-3a4.5 4.5 0 00-6.4-6.4l-1 1M14 10a4.5 4.5 0 00-6.4 0l-3 3a4.5 4.5 0 006.4 6.4l1-1"/>',
    eq:'<path d="M18 5H7l6 7-6 7h11"/>', sym:'<path d="M8 20h-4v-2.5a7 7 0 1116 0V20h-4v-3a4 4 0 10-8 0z"/>',
    cite:'<path d="M10 7H6a2 2 0 00-2 2v3h4v4H4M20 7h-4a2 2 0 00-2 2v3h4v4h-4"/>', foot:'<path d="M4 5h16M4 9h16M4 13h10M4 19h3M10 19h10M17 12.5v3.5"/>',
    toc:'<path d="M4 5h16M7 10h13M7 14h13M4 19h16"/>', brk:'<path d="M6 3v6h12V3M6 21v-6h12v6M3 12h3M9 12h2M13 12h2M18 12h3"/>',
    cols:'<rect x="3.5" y="4" width="7" height="16" rx="1.5"/><rect x="13.5" y="4" width="7" height="16" rx="1.5"/>',
    margin:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18M16 3v18" stroke-dasharray="2 2"/>', orient:'<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M3 9h3M3 15h3"/>',
    cmt:'<path d="M6 4.5h12A2.5 2.5 0 0120.5 7v8a2.5 2.5 0 01-2.5 2.5h-5.3l-3.6 3a.6.6 0 01-.98-.46V17.5H6A2.5 2.5 0 013.5 15V7A2.5 2.5 0 016 4.5z"/>',
    track:'<path d="M4 20l1-4L15.5 5.5a2.1 2.1 0 013 3L8 19zM13.5 7.5l3 3M14 20h6"/>', spell:'<text x="2.5" y="13" font-family="Montserrat,sans-serif" font-size="8.5" font-weight="700" fill="currentColor" stroke="none">abc</text><path d="M6 18l2.5 2.5L15 15"/>',
    count:'<path d="M4 6h10M4 10h10M4 14h7M15 15.5h5M15 19h5M17.5 13v8.5"/>', hist:'<path d="M4 12a8 8 0 102.3-5.6M4 4v4h4M12 8v4.5l3 1.8"/>',
    ai:'<path d="M6 4.5h12A2.5 2.5 0 0120.5 7v8a2.5 2.5 0 01-2.5 2.5h-5.3l-3.6 3a.6.6 0 01-.98-.46V17.5H6A2.5 2.5 0 013.5 15V7A2.5 2.5 0 016 4.5z"/><path d="M10 9a2 2 0 113.6 1.2c-.5.7-1.6 1-1.6 2"/><circle cx="12" cy="14.7" r=".85" fill="currentColor" stroke="none"/>',
    find:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>', pdf:'<path d="M6 3h9l4 4v14H6z"/><path d="M12 10v7M9 14l3 3 3-3"/>',
    print:'<path d="M7 8V3.5h10V8M7 17H5a1.5 1.5 0 01-1.5-1.5v-6A1.5 1.5 0 015 8h14a1.5 1.5 0 011.5 1.5v6A1.5 1.5 0 0119 17h-2M7 14h10v6.5H7z"/>',
    fx:'<path d="M11 4.5c-2 0-2.5 1-2.8 3L6.5 19.5M5 9.5h6M13 10.5l6 8M19 10.5l-6 8"/>', sum:'<path d="M18 5H7l6 7-6 7h11"/>',
    sort:'<path d="M7 4v16M3.5 16.5L7 20l3.5-3.5M17 20V4M13.5 7.5L17 4l3.5 3.5"/>', filter:'<path d="M3.5 5h17l-6.5 8v6l-4 1.5V13z"/>',
    merge:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M7 12h10M9 9.5L6.5 12 9 14.5M15 9.5l2.5 2.5-2.5 2.5"/>',
    wrap:'<path d="M4 6h16M4 12h13a3 3 0 010 6h-5M14 15.5L11.5 18l2.5 2.5M4 18h4"/>', border:'<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 4v16M4 12h16" stroke-dasharray="2 2"/>',
    fill:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><path d="M17 13c2 2.3 3 3.8 3 5a3 3 0 01-6 0c0-1.2 1-2.7 3-5z"/>',
    cur:'<circle cx="12" cy="12" r="9"/><path d="M15.5 9.2A4 4 0 1015.5 14.8"/><path d="M12 6.5v11"/>', pct:'<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    decp:'<path d="M4 17.5h.01M8 12a2.5 3.5 0 105 0 2.5 3.5 0 10-5 0M15 15h6M18 12l3 3-3 3"/>', decm:'<path d="M4 17.5h.01M8 12a2.5 3.5 0 105 0 2.5 3.5 0 10-5 0M21 15h-6M18 12l-3 3 3 3"/>',
    cond:'<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M3 12h18M12 3v18"/><path d="M6 9.5l1.5-2 1.5 2"/><path d="M15 6.5l1.5 2 1.5-2"/><circle cx="7.5" cy="16.5" r="1.4" fill="currentColor" stroke="none"/>',
    pivot:'<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 9h17M9 4v16M13 14.5h4l-1.5-1.5M15.5 16l1.5-1.5"/>',
    valid:'<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M8 12.5l2.5 2.5L16 9.5"/>', freeze:'<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 9h17M9 4v16" stroke-width="2.6"/>',
    insrow:'<rect x="3.5" y="5" width="17" height="5" rx="1.5"/><rect x="3.5" y="14" width="17" height="5" rx="1.5"/><path d="M12 10v4"/>',
    inscol:'<rect x="5" y="3.5" width="5" height="17" rx="1.5"/><rect x="14" y="3.5" width="5" height="17" rx="1.5"/><path d="M10 12h4"/>',
    delrow:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/>',
    regress:'<path d="M3.5 3.5v17h17"/><path d="M6.5 17L20 6.5"/><circle cx="8.5" cy="11" r="1.4" fill="currentColor" stroke="none"/><circle cx="11.5" cy="16.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="14.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="18" cy="13" r="1.4" fill="currentColor" stroke="none"/>',
    stats:'<path d="M3 19c3 0 4-13 9-13s6 13 9 13M3 19h18"/>', newsl:'<rect x="3" y="5" width="15" height="11" rx="2"/><path d="M21 9v10H7M10.5 8.5v4M8.5 10.5h4"/>',
    layout:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9h17M11 9v10.5"/>',
    theme:'<rect x="3" y="3" width="15" height="6" rx="1.8"/><path d="M18 6h2.5v5.5H11.5V14"/><rect x="10" y="14" width="3" height="7" rx="1.2"/>',
    bg:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 15l5-4 4 3 3-2 5 3.5"/>', text:'<path d="M5 5h14M12 5v14M9 19h6"/>',
    video:'<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/>', icons:'<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.4 6.8 19.2l1-5.9L3.5 9.2l5.9-.8z"/>',
    diagram:'<rect x="9" y="3" width="6" height="5" rx="1.3"/><rect x="3" y="16" width="6" height="5" rx="1.3"/><rect x="15" y="16" width="6" height="5" rx="1.3"/><path d="M12 8v4M6 16v-4h12v4"/>',
    trans:'<rect x="3" y="5" width="9" height="14" rx="1.5"/><path d="M15 5h6M15 12h6M15 19h6M12 9l3-1M12 15l3 1"/>', anim:'<rect x="11" y="6" width="10" height="10" rx="2.5"/><path d="M3 8.5h5M2 12h6M3 15.5h5"/><path d="M11 20h10" stroke-dasharray="2 2.5"/>',
    play:'<path d="M7 4.5v15l12.5-7.5z"/>', notes:'<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    timer:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>', arrange:'<rect x="3.5" y="3.5" width="10" height="10" rx="1.5"/><rect x="10.5" y="10.5" width="10" height="10" rx="1.5"/>',
    front:'<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M4 16V5a1 1 0 011-1h11"/>', back:'<rect x="4" y="4" width="12" height="12" rx="1.5"/><path d="M20 8v11a1 1 0 01-1 1H8"/>',
    alL:'<path d="M4 3v18M7 7h11v4H7zM7 14h7v4H7z"/>', alC:'<path d="M12 3v18M6 7h12v4H6zM8 14h8v4H8z"/>', alR:'<path d="M20 3v18M6 7h11v4H6zM10 14h7v4h-7z"/>',
    dup:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>', crop:'<path d="M6 2.5V18h15.5M2.5 6H18v15.5"/>',
    zoom:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5h5M10.5 8v5"/>', zoomo:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5h5"/>',
    x:'<path d="M6 6l12 12M18 6L6 18"/>', share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    more:'<circle cx="12" cy="3.2" r="1.9" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.9" fill="currentColor" stroke="none"/><circle cx="12" cy="20.8" r="1.9" fill="currentColor" stroke="none"/>', chev:'<path d="M7 10l5 5 5-5"/>', chevR:'<path d="M10 7l5 5-5 5"/>', chevL:'<path d="M14 7l-5 5 5 5"/>',
    present:'<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M12 16.5v3.5M8 20h8M10 8.5v4.5l4-2.25z"/>',
    file:'<path d="M14 3H8a2 2 0 00-2 2v14a2 2 0 002 2h8a2 2 0 002-2V7z"/><path d="M14 3v4h4M9 12h6M9 16h4"/>',
    doc:'<path d="M6 3.5h9l4 4v13H6z"/><path d="M9 11h7M9 14.5h7M9 18h4"/>', sheetI:'<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 9.3h17M3.5 14.6h17M9.5 4v16M15 4v16"/>',
    slide:'<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M12 16.5v3.5M8 20h8"/>', copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    pen:'<path d="M4 20l1-4L15.5 5.5a2.1 2.1 0 013 3L8 19zM13.5 7.5l3 3"/>', save:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
    send:'<path d="M4 12l16-8-6 16-3-7z"/>', plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>', ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    users:'<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 18c.8-2.5 2.7-4 5-4s4.2 1.5 5 4M11 18c.8-2.5 2.7-4 5-4s4.2 1.5 5 4"/>',
    download:'<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>', restore:'<path d="M4 12a8 8 0 102.3-5.6M4 4v4h4"/>',
    lock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>', eye:'<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    arrow:'<path d="M4 12h15M14 7l5 5-5 5"/>', line:'<path d="M4 20L20 4"/>', circle:'<circle cx="12" cy="12" r="8"/>', rect:'<rect x="4" y="6" width="16" height="12" rx="1.5"/>', tri:'<path d="M12 4l9 16H3z"/>',
    hr:'<path d="M3 12h18"/>', quote:'<path d="M10 7H6a2 2 0 00-2 2v3h4v4H4M20 7h-4a2 2 0 00-2 2v3h4v4h-4"/>', code:'<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>',
    sigma:'<path d="M18 5H7l6 7-6 7h11"/>', calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" stroke-width="2.2"/>',
    tr:'<path d="M4 6h8M8 4v2M5.5 6c.5 3 3 5.5 6 6.5M10.5 6c-.5 3-3 5.5-6 6.5M12.5 20l4-9 4 9M14 17h5"/>'
  };
  LW.P = P;
  LW.icon = function(n, s, sw){ s = s || 20; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.7) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || P.file) + '</svg>'; };
  var I = LW.icon;

  /* ---------------- small helpers ---------------- */
  var esc = LW.esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); };
  function sb(){ try { return typeof getSupabaseClient === 'function' ? getSupabaseClient() : null; } catch (e) { return null; } }
  LW.sb = sb;
  function myId(){ try { return (typeof _cachedAuthUser !== 'undefined' && _cachedAuthUser && _cachedAuthUser.id) || ''; } catch (e) { return ''; } }
  async function ensureMe(){ if (myId()) return myId(); try { if (typeof getCachedAuthUser === 'function') { var u = await getCachedAuthUser(); return (u && u.id) || ''; } } catch (e) {} return ''; }
  function myName(){ try { if (typeof profileData !== 'undefined' && profileData) return String(profileData.name || profileData.username || 'You').trim().slice(0, 60) || 'You'; } catch (e) {} return 'You'; }
  function myPhoto(){ try { if (typeof profileData !== 'undefined' && profileData && /^https:\/\//.test(String(profileData.photo || ''))) return profileData.photo; } catch (e) {} return ''; }
  LW.me = function(){ return { id: myId(), name: myName(), photo: myPhoto() }; };
  var PAL = ['#1e90ff','#f59e0b','#8b5cf6','#10b981','#ef4444','#ec4899','#14b8a6','#6366f1','#f97316','#0ea5e9'];
  function colorFor(id){ var h = 0; id = String(id || ''); for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return PAL[h % PAL.length]; }
  LW.colorFor = colorFor;
  function initials(n){ n = String(n || '?').trim(); var p = n.split(/\s+/); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
  // People without a profile picture get their initial on the same colour as everywhere else in the app
  function avHTML(p, extra){ return '<span class="lw-av' + (p.photo ? '' : ' lw-av-np') + '" title="' + esc(p.name || '') + '" style="' + (extra || '') + (!p.photo && typeof avColor === 'function' ? ';color:#fff;background:' + avColor(p.name) : '') + '">' + (p.photo ? '<img src="' + esc(p.photo) + '" alt="">' : esc(p.me ? (initials(p.name)[0] || 'Y') : initials(p.name)[0])) + '</span>'; }
  LW.avHTML = avHTML;
  function ago(ts){
    var t = typeof ts === 'number' ? ts : Date.parse(ts); if (!t) return '';
    var s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 45) return 'just now';
    if (s < 3600) { var m = Math.round(s / 60); return m + ' min ago'; }
    if (s < 86400) { var h = Math.round(s / 3600); return h + (h === 1 ? ' hour ago' : ' hours ago'); }
    var d = new Date(t), now = new Date();
    var days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (days === 1) return 'yesterday';
    if (days < 7) return 'on ' + d.toLocaleDateString(undefined, { weekday: 'long' });
    return 'on ' + d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }
  LW.ago = ago;
  function when(ts){ var d = new Date(ts); return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); }
  LW.when = when;
  function b64e(u8){ var s = '', CH = 0x8000; for (var i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); }
  function b64d(s){ var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  LW.b64e = b64e; LW.b64d = b64d;
  function uid8(){ return Math.random().toString(36).slice(2, 10); }
  LW.uid8 = uid8;
  var isDesk = LW.isDesk = function(){ return window.matchMedia('(min-width:1100px)').matches; };

  /* Short messages come down from the top in the app's own notification card, like every other notice */
  function toast(msg){
    msg = String(msg == null ? '' : msg).trim(); if (!msg) return;
    if (typeof window.pushInAppNotification === 'function') {
      document.querySelectorAll('.app-toast[data-lw]').forEach(function(o){ o.remove(); });
      var had = Array.prototype.slice.call(document.querySelectorAll('.app-toast'));
      var m = /^(.{3,88}?[.?!])\s+(\S[\s\S]*)$/.exec(msg);
      window.pushInAppNotification(m ? m[1].replace(/\.$/, '') : (msg.length < 90 ? msg.replace(/\.$/, '') : msg), m ? m[2] : '');
      var el = Array.prototype.filter.call(document.querySelectorAll('.app-toast'), function(o){ return had.indexOf(o) < 0; })[0];
      if (el) { el.setAttribute('data-lw', '1'); setTimeout(function(){ el.style.transition = 'opacity .25s'; el.style.opacity = '0'; setTimeout(function(){ el.remove(); }, 260); }, Math.min(6500, 2600 + msg.length * 32)); }
      return;
    }
    var t = document.createElement('div'); t.className = 'lw-toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(function(){ t.remove(); }, 2900);
  }
  LW.toast = toast;

  var loaded = {};
  function loadScript(src){
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise(function(res, rej){ var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function(){ delete loaded[src]; rej(new Error('Could not load ' + src)); }; document.head.appendChild(s); });
    return loaded[src];
  }
  LW.loadScript = loadScript;
  function loadCss(){
    if (document.getElementById('lw-css')) return;
    var l = document.createElement('link'); l.id = 'lw-css'; l.rel = 'stylesheet'; l.href = '/live.css?v=' + V; document.head.appendChild(l);
  }
  LW.loadCss = loadCss;
  LW.vendor = function(){ loadCss(); return window.LWV ? Promise.resolve() : loadScript('/live-vendor.js?v=' + V); };
  LW.kindModule = async function(kind){
    await LW.vendor();
    if (!LW.kinds[kind]) { for (var i = 0; i < (KIND[kind].deps || []).length; i++) await loadScript('/' + KIND[kind].deps[i] + '?v=' + V); await loadScript('/' + KIND[kind].file + '?v=' + V); }
    return LW.kinds[kind];
  };
  LW.exportLib = function(name){ return loadScript('/live-' + name + '.js?v=' + V); };
  // The extra tools (imports, templates, tasks, reports, polls, voice typing) load the first time they are used
  LW.more = function(){ return LW.vendor().then(function(){ return loadScript('/live-more.js?v=' + V); }); };
  var RANK = { view: 1, comment: 2, edit: 3 };
  LW.ROLE_LABEL = { edit: 'Can edit', comment: 'Can comment', view: 'Can view' };
  LW.can = function(lvl){ var s = S; if (!s || !s.role) return true; return (RANK[s.role] || 0) >= (RANK[lvl || 'edit'] || 3); };
  LW.noEdit = function(){ toast(S && S.role === 'comment' ? 'You can comment on this file, but not change it' : 'You can view this file, but not change it'); };

  /* ---------------- fonts (Office-style picker) ----------------
     Office fonts use free look-alikes with the same letter widths when the device lacks them,
     so a file exported to Word or PowerPoint keeps its layout. Google fonts load only when used. */
  var FONT_LIST = [
    { n: 'Calibri', v: 'Calibri, Carlito, sans-serif', g: 'Carlito', office: 1 },
    { n: 'Cambria', v: 'Cambria, Caladea, serif', g: 'Caladea', office: 1 },
    { n: 'Arial', v: 'Arial, Arimo, sans-serif', g: 'Arimo', office: 1 },
    { n: 'Times New Roman', v: '"Times New Roman", Tinos, serif', g: 'Tinos', office: 1 },
    { n: 'Georgia', v: 'Georgia, Gelasio, serif', g: 'Gelasio', office: 1 },
    { n: 'Courier New', v: '"Courier New", Cousine, monospace', g: 'Cousine', office: 1 },
    { n: 'Garamond', v: 'Garamond, "EB Garamond", serif', g: 'EB Garamond', office: 1 },
    { n: 'Comic Sans MS', v: '"Comic Sans MS", "Comic Neue", cursive', g: 'Comic Neue', office: 1 },
    { n: 'Gabarito', v: 'Gabarito, Gendy, sans-serif', g: 'Gabarito' },
    { n: 'Inter', v: 'Inter, sans-serif', g: 'Inter' },
    { n: 'Roboto', v: 'Roboto, sans-serif', g: 'Roboto' },
    { n: 'Open Sans', v: '"Open Sans", sans-serif', g: 'Open Sans' },
    { n: 'Lato', v: 'Lato, sans-serif', g: 'Lato' },
    { n: 'Poppins', v: 'Poppins, sans-serif', g: 'Poppins' },
    { n: 'Nunito', v: 'Nunito, sans-serif', g: 'Nunito' },
    { n: 'Raleway', v: 'Raleway, sans-serif', g: 'Raleway' },
    { n: 'Source Sans 3', v: '"Source Sans 3", sans-serif', g: 'Source Sans 3' },
    { n: 'Noto Sans', v: '"Noto Sans", sans-serif', g: 'Noto Sans' },
    { n: 'Ubuntu', v: 'Ubuntu, sans-serif', g: 'Ubuntu' },
    { n: 'Oswald', v: 'Oswald, sans-serif', g: 'Oswald' },
    { n: 'Merriweather', v: 'Merriweather, serif', g: 'Merriweather' },
    { n: 'Lora', v: 'Lora, serif', g: 'Lora' },
    { n: 'Playfair Display', v: '"Playfair Display", serif', g: 'Playfair Display' },
    { n: 'PT Serif', v: '"PT Serif", serif', g: 'PT Serif' },
    { n: 'Libre Baskerville', v: '"Libre Baskerville", serif', g: 'Libre Baskerville' },
    { n: 'Roboto Mono', v: '"Roboto Mono", monospace', g: 'Roboto Mono' }
  ];
  LW.FONTS = FONT_LIST;
  function fontFirst(v){ return String(v || '').split(',')[0].replace(/["']/g, '').trim(); }
  LW.fontName = function(v){ var f = fontFirst(v); return f === 'Gendy' ? 'Gabarito' : f === 'Montserrat' ? 'Inter' : f; };   // the old names
  function fontEntry(v){ var f = LW.fontName(v).toLowerCase(); if (!f) return null; return FONT_LIST.find(function(x){ return x.n.toLowerCase() === f || (x.g && x.g.toLowerCase() === f); }) || null; }
  var fontLoaded = {};
  // Loads the real font file (only for fonts that are not on the device)
  LW.loadFont = function(v){
    var e = fontEntry(v); if (!e || !e.g || fontLoaded[e.g]) return;
    fontLoaded[e.g] = 1;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.lwfont = '1';
    l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(e.g).replace(/%20/g, '+') + ':ital,wght@0,400;0,700;1,400;1,700&display=swap';
    document.head.appendChild(l);
  };
  // Loads every font used inside a piece of HTML or a list of values
  LW.loadFontsIn = function(list){ (list || []).forEach(function(v){ LW.loadFont(v); }); };
  LW.fontLinks = function(){ return Array.prototype.map.call(document.querySelectorAll('link[data-lwfont]'), function(l){ return '<link rel="stylesheet" href="' + esc(l.href) + '">'; }).join(''); };
  var fontPreviewLoaded = false;
  function loadFontPreviews(){
    if (fontPreviewLoaded) return; fontPreviewLoaded = true;
    // just the letters of each name, so the list shows every font for a few kilobytes
    var fams = FONT_LIST.filter(function(f){ return f.g; }).map(function(f){ return 'family=' + encodeURIComponent(f.g).replace(/%20/g, '+'); }).join('&');
    var text = Array.from(new Set(FONT_LIST.map(function(f){ return f.n; }).join('') + 'Aa')).join('');
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + fams + '&text=' + encodeURIComponent(text) + '&display=swap'; document.head.appendChild(l);
  }
  function recentFonts(){ try { return JSON.parse(localStorage.getItem('lw-fonts-recent') || '[]').slice(0, 5); } catch (e) { return []; } }
  function addRecent(v){ try { var r = recentFonts().filter(function(x){ return x !== v; }); r.unshift(v); localStorage.setItem('lw-fonts-recent', JSON.stringify(r.slice(0, 5))); } catch (e) {} }
  // The picker: every font is shown in its own typeface, with search and recently used, like Office
  LW.fontPicker = function(anchor, current, onPick, themeLabel){
    loadCss(); loadFontPreviews();
    var curName = fontFirst(current).toLowerCase();
    var row = function(f){ var on = curName && (f.n.toLowerCase() === curName || (f.g && f.g.toLowerCase() === curName)); return '<button type="button" class="lw-fp-r' + (on ? ' on' : '') + '" data-v="' + esc(f.v) + '" style="font-family:' + esc(f.v) + '"><span>' + esc(f.n) + '</span>' + (on ? I('ok', 16, 2.2) : '') + '</button>'; };
    var paint = function(q){
      q = (q || '').toLowerCase();
      var match = function(f){ return !q || f.n.toLowerCase().indexOf(q) >= 0; };
      var rec = recentFonts().map(function(v){ return FONT_LIST.find(function(f){ return f.v === v; }); }).filter(Boolean).filter(match);
      var h = '';
      if (!q) h += '<div class="lw-fp-h">' + esc(themeLabel || 'Default') + '</div><button type="button" class="lw-fp-r' + (!curName ? ' on' : '') + '" data-v=""><span>' + esc(themeLabel ? themeLabel : 'Default font') + '</span>' + (!curName ? I('ok', 16, 2.2) : '') + '</button>';
      if (rec.length) h += '<div class="lw-fp-h">Recently used</div>' + rec.map(row).join('');
      var off = FONT_LIST.filter(function(f){ return f.office && match(f); }), rest = FONT_LIST.filter(function(f){ return !f.office && match(f); });
      if (off.length) h += '<div class="lw-fp-h">Office fonts</div>' + off.map(row).join('');
      if (rest.length) h += '<div class="lw-fp-h">More fonts</div>' + rest.map(row).join('');
      if (!h) h = '<div class="lw-empty">No fonts match</div>';
      box.innerHTML = h;
      box.querySelectorAll('[data-v]').forEach(function(b){ b.onclick = function(){ var v = b.dataset.v; close(); if (v) { LW.loadFont(v); addRecent(v); } onPick(v); }; });
    };
    var box, close;
    if (isDesk() && anchor && anchor.getBoundingClientRect) {
      var r = anchor.getBoundingClientRect();
      var m = document.createElement('div'); m.className = 'lw-menu lw-fp';
      m.innerHTML = '<input class="lw-fp-q" placeholder="Search fonts"><div class="lw-fp-l"></div>';
      m.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 270)) + 'px'; m.style.top = Math.min(r.bottom + 4, window.innerHeight - 420) + 'px';
      document.body.appendChild(m); box = m.querySelector('.lw-fp-l');
      var away = function(e){ if (!m.contains(e.target) && e.target !== anchor) close(); };
      close = function(){ m.remove(); document.removeEventListener('mousedown', away, true); };
      setTimeout(function(){ document.addEventListener('mousedown', away, true); m.querySelector('input').focus(); }, 0);
      m.querySelector('input').oninput = function(e){ paint(e.target.value); };
    } else {
      var sh = sheet({ title: 'Font', html: '<label class="lw-field" style="margin-bottom:6px"><input class="lw-fp-q" placeholder="Search fonts"></label><div class="lw-fp-l"></div>' });
      box = sh.body.querySelector('.lw-fp-l'); close = sh.close;
      sh.body.querySelector('input').oninput = function(e){ paint(e.target.value); };
    }
    paint('');
  };
  // Toolbar button for a font item ({ font: true, value(), set(v) })
  function fontBtnHTML(it){
    var v = it.value ? it.value() : '', e = fontEntry(v), name = v ? (e ? e.n : fontFirst(v)) : (it.themeLabel || 'Default');
    if (v) LW.loadFont(v);
    return '<button type="button" class="lw-dd lw-fontbtn" data-lw-font="' + it.id + '" title="Font" style="' + (it.w ? 'width:' + it.w + 'px;' : '') + (v ? 'font-family:' + esc(v) + ';' : '') + '"><span>' + esc(name) + '</span>' + I('chevD', 14, 2) + '</button>';
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-lw-font]'); if (!b || !S) return;
    var it = S.items[b.dataset.lwFont]; if (!it) return;
    e.preventDefault();
    LW.fontPicker(b, it.value ? it.value() : '', function(v){ if (it.set) it.set(v); setTimeout(function(){ refreshToolbar(S); }, 30); }, it.themeLabel);
  });

  /* ---------------- sheets, prompts and menus ---------------- */
  function sheet(o){
    loadCss();
    var scrim = document.createElement('div'); scrim.className = 'lw-scrim';
    var el = document.createElement('div'); el.className = 'lw-sheet';
    if (o.wide && isDesk()) el.style.width = (o.wide === true ? 760 : o.wide) + 'px';
    el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="lw-grab"></div><div class="lw-sh"><h3>' + esc(o.title || '') + '</h3><button class="lw-ib" data-x aria-label="Close">' + I('x', 22, 2.1) + '</button></div><div class="lw-sbody">' + (o.html || '') + '</div>';
    var host = document.getElementById('lw-root') && o.inRoot !== false ? document.body : document.body;
    host.appendChild(scrim); host.appendChild(el);
    var api = { el: el, body: el.querySelector('.lw-sbody'), close: close, closed: false };
    function close(){ if (api.closed) return; api.closed = true; unlift(); scrim.remove(); el.remove(); if (o.onClose) o.onClose(); }
    scrim.onclick = close; el.querySelector('[data-x]').onclick = close;
    // Phones: the keyboard lies over the page, so the sheet moves up to sit on top of it and the box being typed in stays in view
    var vv = window.visualViewport, vk = navigator.virtualKeyboard, was = 0;
    function lift(){
      if (isDesk()) return; var k = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0; if (vk && vk.boundingRect) k = Math.max(k, vk.boundingRect.height || 0); if (k < 80) k = 0;
      if (k !== was) { was = k; el.style.bottom = k ? k + 'px' : ''; el.style.maxHeight = k ? (window.innerHeight - k - 40) + 'px' : ''; }
      var a = document.activeElement; if (k && a && el.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName)) setTimeout(function(){ try { a.scrollIntoView({ block: 'center' }); } catch (e) {} }, 60);
    }
    function unlift(){ if (vv) vv.removeEventListener('resize', lift); if (vk) vk.removeEventListener('geometrychange', lift); }
    if (vv) vv.addEventListener('resize', lift); if (vk) vk.addEventListener('geometrychange', lift); el.addEventListener('focusin', lift);
    // pulling up/down is handled by the shared sheet pull (overlays.js), the same as Notifications
    if (o.onMount) o.onMount(api);
    return api;
  }
  LW.sheet = sheet;

  LW.form = function(title, fields, ok, extraHtml){
    return new Promise(function(resolve){
      var done = false;
      var html = '<form class="lw-form" autocomplete="off">' + fields.map(function(f, i){
        var id = 'lwf' + i, v = f.value == null ? '' : f.value;
        if (f.type === 'select') return '<label class="lw-field">' + esc(f.label) + '<select name="' + f.name + '">' + f.options.map(function(o){ var ov = Array.isArray(o) ? o[0] : o, ol = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(ov) + '"' + (String(ov) === String(v) ? ' selected' : '') + '>' + esc(ol) + '</option>'; }).join('') + '</select></label>';
        if (f.type === 'textarea') return '<label class="lw-field">' + esc(f.label) + '<textarea name="' + f.name + '" placeholder="' + esc(f.placeholder || '') + '">' + esc(v) + '</textarea></label>';
        if (f.type === 'note') return '<div style="font-size:12.5px;color:var(--lw-sub);margin:0 2px 10px">' + f.html + '</div>';
        return '<label class="lw-field">' + esc(f.label) + '<input name="' + f.name + '" type="' + (f.type || 'text') + '" value="' + esc(v) + '" placeholder="' + esc(f.placeholder || '') + '"' + (f.step ? ' step="' + f.step + '"' : '') + '></label>';
      }).join('') + (extraHtml || '') + '<div class="lw-actions"><button type="button" class="lw-btn g" data-c>Cancel</button><button type="submit" class="lw-btn p">' + esc(ok || 'Done') + '</button></div></form>';
      var s = sheet({ title: title, html: html, onClose: function(){ if (!done) { done = true; resolve(null); } } });
      var form = s.body.querySelector('form');
      form.querySelector('[data-c]').onclick = function(){ s.close(); };
      form.onsubmit = function(e){ e.preventDefault(); var out = {}; fields.forEach(function(f){ if (f.name) { var el = form.elements[f.name]; out[f.name] = el ? el.value : ''; } }); done = true; s.close(); resolve(out); };
      setTimeout(function(){ var first = form.querySelector('input,textarea'); if (first && isDesk()) first.focus(); }, 60);
    });
  };
  LW.confirm = function(title, text, ok, danger){
    return new Promise(function(resolve){
      var done = false;
      var s = sheet({ title: title, html: '<div style="font-size:14px;color:var(--lw-txt);line-height:1.5;margin:0 2px 14px">' + esc(text) + '</div><div class="lw-actions"><button class="lw-btn g" data-c>Cancel</button><button class="lw-btn ' + (danger ? 'd' : 'p') + '" data-o>' + esc(ok || 'OK') + '</button></div>', onClose: function(){ if (!done) { done = true; resolve(false); } } });
      s.body.querySelector('[data-c]').onclick = function(){ s.close(); };
      s.body.querySelector('[data-o]').onclick = function(){ done = true; s.close(); resolve(true); };
    });
  };
  var openMenuEl = null;
  function closeMenu(){ if (openMenuEl) { openMenuEl.remove(); openMenuEl = null; document.removeEventListener('mousedown', menuAway, true); document.removeEventListener('touchstart', menuAway, true); } }
  function menuAway(e){ if (openMenuEl && !openMenuEl.contains(e.target)) closeMenu(); }
  LW.menu = function(anchor, items){
    closeMenu(); loadCss();
    if (!isDesk() && !anchor.forceMenu) {
      // phones: menus open as a pull-up sheet
      var s = sheet({ title: anchor.title || '', html: '<div class="lw-list">' + items.filter(function(x){ return x !== '-'; }).map(function(it, i){ return '<button class="lw-li' + (it.danger ? ' d' : '') + '" data-i="' + i + '" style="' + (it.danger ? 'color:#dc2626' : '') + '"><span class="lw-li-ic" style="' + (it.danger ? 'color:#dc2626' : '') + '">' + I(it.icon || 'chevR', 20) + '</span><span style="flex:1">' + esc(it.label) + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</span></button>'; }).join('') + '</div>' });
      var list = items.filter(function(x){ return x !== '-'; });
      s.body.querySelectorAll('[data-i]').forEach(function(b){ b.onclick = function(){ var it = list[+b.dataset.i]; s.close(); setTimeout(function(){ it.run(); }, 10); }; });
      return;
    }
    var m = document.createElement('div'); m.className = 'lw-menu';
    m.innerHTML = items.map(function(it, i){ return it === '-' ? '<hr>' : '<button data-i="' + i + '" class="' + (it.danger ? 'd' : '') + '">' + I(it.icon || 'chevR', 18) + '<span>' + esc(it.label) + '</span></button>'; }).join('');
    document.body.appendChild(m); openMenuEl = m;
    var r = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: anchor.x, right: anchor.x, top: anchor.y, bottom: anchor.y };
    var mw = m.offsetWidth, mh = m.offsetHeight;
    var x = Math.min(window.innerWidth - mw - 10, Math.max(10, r.right - mw)); if (anchor.alignLeft) x = Math.min(window.innerWidth - mw - 10, r.left);
    var y = r.bottom + 6; if (y + mh > window.innerHeight - 10) y = Math.max(10, r.top - mh - 6);
    m.style.left = x + 'px'; m.style.top = y + 'px';
    m.querySelectorAll('[data-i]').forEach(function(b){ b.onclick = function(){ var it = items[+b.dataset.i]; closeMenu(); it.run(); }; });
    setTimeout(function(){ document.addEventListener('mousedown', menuAway, true); document.addEventListener('touchstart', menuAway, true); }, 0);
  };

  LW.download = function(blob, name){
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
  };
  LW.safeName = function(t, ext){ return (String(t || 'Untitled').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Untitled') + '.' + ext; };

  // Opens the browser's print view for the given HTML (Save as PDF lives there on every device).
  LW.printHTML = function(html, opts){
    opts = opts || {};
    var fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(fr);
    var d = fr.contentWindow.document;
    d.open();
    d.write('<!doctype html><html><head><meta charset="utf-8"><title>' + esc(opts.title || 'Stittch') + '</title>' + LW.fontLinks() + '<style>@page{size:' + (opts.landscape ? 'A4 landscape' : 'A4') + ';margin:' + (opts.margin || '18mm') + '}body{font-family:Georgia,"Times New Roman",serif;color:#111;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}' + (opts.css || '') + '</style></head><body>' + html + '</body></html>');
    d.close();
    var go = function(){ try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { toast('Printing is blocked here'); } setTimeout(function(){ fr.remove(); }, 60000); };
    var imgs = d.images, left = imgs.length; if (!left) setTimeout(go, 250); else { var t = setTimeout(go, 2500); Array.prototype.forEach.call(imgs, function(im){ if (im.complete) { if (--left === 0) { clearTimeout(t); setTimeout(go, 150); } } else im.onload = im.onerror = function(){ if (--left === 0) { clearTimeout(t); setTimeout(go, 150); } }; }); }
  };

  // Uploads a picture (or other file) for use inside a live file. Same bucket and folder as chat files.
  LW.upload = async function(file, convoId){
    var c = sb(); if (!c) throw new Error('offline');
    var ext = (String(file.name || '').split('.').pop() || (file.type || '').split('/')[1] || 'png').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'png';
    var path = (convoId || (S && S.file && S.file.convo_id) || 'live') + '/lw-' + Date.now() + '-' + uid8() + '.' + ext;
    var r = await c.storage.from('chat-media').upload(path, file, { contentType: file.type || 'application/octet-stream' });
    if (r.error) throw r.error;
    return c.storage.from('chat-media').getPublicUrl(path).data.publicUrl;
  };
  LW.pickFile = function(accept){
    return new Promise(function(res){ var inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept || 'image/*'; inp.onchange = function(){ res(inp.files && inp.files[0] || null); }; inp.click(); });
  };
  LW.pickImageUrl = async function(){
    var f = await LW.pickFile('image/*'); if (!f) return null;
    if (f.size > 8 * 1024 * 1024) { toast('Pictures must be under 8 MB'); return null; }
    toast('Adding picture');
    try { return await LW.upload(f); } catch (e) { toast('The picture could not be uploaded'); return null; }
  };

  /* ---------------- files in a chat ---------------- */
  var listCache = {};
  LW.listFiles = async function(convoId, force){
    var c = sb(); if (!c || !convoId) return [];
    var hit = listCache[convoId];
    if (hit && !force && Date.now() - hit.t < 20000) return hit.rows;
    var cols = 'id,convo_id,kind,title,created_by,created_at,updated_at,updated_by,updated_by_name,restrict_to';
    var a = await c.from('live_files').select(cols).eq('convo_id', convoId).eq('trashed', false).order('updated_at', { ascending: false }).limit(60);
    var rows = (a.data || []).slice();
    try {
      var s = await c.from('live_file_shares').select('file_id').eq('convo_id', convoId).limit(60);
      var ids = (s.data || []).map(function(r){ return r.file_id; }).filter(function(id){ return !rows.some(function(x){ return x.id === id; }); });
      if (ids.length) { var b = await c.from('live_files').select(cols).in('id', ids).eq('trashed', false); rows = rows.concat(b.data || []); }
    } catch (e) {}
    rows = rows.filter(function(r){ return !r.restrict_to; });
    rows.sort(function(x, y){ return Date.parse(y.updated_at) - Date.parse(x.updated_at); });
    listCache[convoId] = { t: Date.now(), rows: rows };
    return rows;
  };

  // Did I make this file, here in this chat? (from the chat's own file list; a new card carries the answer itself)
  LW.mineIn = function(fileId, convoId){ var h = listCache[convoId], f = h && h.rows.filter(function(x){ return x.id === fileId; })[0]; return !!(f && f.convo_id === convoId && f.created_by === myId()); };
  // Deletes a file for everyone (its maker deleted its card)
  LW.trashFile = async function(fileId, convoId){
    var r = await sb().from('live_files').update({ trashed: true }).eq('id', fileId).select('id');
    if (r.error || !(r.data || []).length) return false;
    if (listCache[convoId]) listCache[convoId].rows = listCache[convoId].rows.filter(function(x){ return x.id !== fileId; });
    var st = convoPresence[convoId]; if (st) st.listeners.forEach(function(fn){ try { fn(); } catch (e) {} });
    return true;
  };
  // The live card on top of a chat can be closed. It stays away until somebody starts working in that file again later.
  var HIDE_KEY = 'lw-card-hide', hideMem = null;
  function hides(){ if (!hideMem) { try { hideMem = JSON.parse(localStorage.getItem(HIDE_KEY) || '{}') || {}; } catch (e) { hideMem = {}; } } return hideMem; }
  function setHide(id, v){ var h = hides(); if (v) h[id] = v; else delete h[id]; var k = Object.keys(h); if (k.length > 60) k.sort(function(a, b){ return h[a].t - h[b].t; }).slice(0, 20).forEach(function(x){ delete h[x]; }); try { localStorage.setItem(HIDE_KEY, JSON.stringify(h)); } catch (e) {} }
  function closedCard(id, live){
    var h = hides()[id]; if (!h) return false;
    if (!live) { if (!h.idle) setHide(id, { t: h.t, idle: 1 }); return true; }
    if (h.idle && Date.now() - h.t > 10 * 60000) { setHide(id, null); return false; }
    return true;
  }

  function ftIcon(kind, size){ return '<span class="lw-ft">' + I('file', size || 24) + '<em>' + (KIND[kind] ? KIND[kind].ext : 'DOC') + '</em></span>'; }
  LW.ftIcon = ftIcon;
  function editedLine(f){
    if (!f.updated_by || String(f.updated_at) === String(f.created_at)) return (f.created_by === myId() ? 'You made this ' : 'Made ') + ago(f.created_at);
    return (f.updated_by === myId() ? 'You' : (f.updated_by_name || 'Someone')) + ' edited ' + ago(f.updated_at);
  }

  // New file: the creator builds the starting content so two people never start it twice.
  LW.create = async function(convoId, kind, title, seed, extra){
    var me = await ensureMe(); var c = sb();
    if (!c || !me) { toast('Sign in to make a ' + KIND[kind].noun); return null; }
    var mod = await LW.kindModule(kind);
    var Y = window.LWV.Y, d = new Y.Doc();
    if (seed) Y.applyUpdate(d, seed); else if (mod.init) mod.init(d, Y);
    var row = { convo_id: convoId, kind: kind, title: (title || ('Untitled ' + KIND[kind].noun)).slice(0, 120), state: b64e(Y.encodeStateAsUpdate(d)), created_by: me, updated_by: me, updated_by_name: myName() };
    if (extra) Object.keys(extra).forEach(function(k){ row[k] = extra[k]; });
    var r = await c.from('live_files').insert(row).select('id,convo_id,kind,title,created_by,created_at,updated_at,updated_by,updated_by_name').single();
    d.destroy();
    if (r.error) { console.warn('live file create', r.error); toast("That didn't work. Check your connection and try again."); return null; }
    delete listCache[convoId];
    try { await c.from('live_file_changes').insert({ file_id: r.data.id, user_id: me, user_name: myName(), summary: 'created the ' + KIND[kind].noun, weight: 1 }); } catch (e) {}
    return r.data;
  };

  // The whole current content of a file, as one Yjs update (used to copy a template)
  LW.fileState = async function(fileId){
    await LW.vendor(); var c = sb(), Y = window.LWV.Y;
    var f = await c.from('live_files').select('id,kind,state,state_upto').eq('id', fileId).maybeSingle(); if (!f.data) return null;
    var d = new Y.Doc(); if (f.data.state) Y.applyUpdate(d, b64d(f.data.state));
    var ups = await c.from('live_file_updates').select('upd').eq('file_id', fileId).gt('id', f.data.state_upto || 0).order('id').limit(2000);
    (ups.data || []).forEach(function(u){ try { Y.applyUpdate(d, b64d(u.upd)); } catch (e) {} });
    var u = Y.encodeStateAsUpdate(d); d.destroy(); return { kind: f.data.kind, seed: u };
  };
  /* ---------------- the words in a file, for Festus ----------------
     Read as the person who asked: the database only gives a file to someone who can open it. */
  function docWords(d){
    var out = '', line = '', rowId = null;
    d.getText('quill').toDelta().forEach(function(o){
      var at = o.attributes || {};
      if (typeof o.insert !== 'string') { var e = o.insert || {}; line += e.image ? '[picture]' : e.lwmath ? ' ' + e.lwmath + ' ' : e.lwchart ? '[chart]' : ''; return; }
      o.insert.split('\n').forEach(function(t, i, l){
        line += t; if (i === l.length - 1) return;
        if (at.lwhint && !line.trim()) line = '(still to fill in: ' + at.lwhint + ')'; if (at.lwasn) line += ' (for ' + at.lwasn + ')';
        if (at.table) { out += (rowId === at.table ? ' | ' : (rowId ? '\n' : '')) + line; rowId = at.table; }
        else { if (rowId) out += '\n'; rowId = null; out += (at.header && line ? '\n## ' : at.list === 'checked' ? '[done] ' : at.list === 'unchecked' ? '[to do] ' : at.list ? '- ' : '') + line + '\n'; }
        line = '';
      });
    });
    return (out + line).replace(/\n{3,}/g, '\n\n').trim();
  }
  async function sheetWords(d){
    await LW.kindModule('sheet'); var SX = LW.SX, ids = d.getArray('order').toArray(), size = {};
    var cells = function(id){ return d.getMap('c:' + id); }, nm = function(id){ return d.getMap('sm:' + id).get('name') || 'Sheet'; };
    var used = function(id){ if (size[id]) return size[id]; var r = -1, c = -1; cells(id).forEach(function(v, k){ if (!v || v.v == null || v.v === '') return; var p = k.split(':'); r = Math.max(r, +p[0]); c = Math.max(c, +p[1]); }); return (size[id] = { r: r, c: c }); };
    var eng = new SX.Engine({ raw: function(id, r, c){ var x = cells(id).get(r + ':' + c); return x ? x.v : undefined; }, sheetByName: function(n){ return ids.filter(function(id){ return nm(id).toLowerCase() === String(n).toLowerCase(); })[0] || null; }, used: used });
    return ids.slice(0, 5).map(function(id){
      var u = used(id); if (u.r < 0) return ''; var lines = ['Sheet "' + nm(id) + '", columns ' + SX.colName(0) + ' to ' + SX.colName(Math.min(u.c, 25)) + ':'];
      for (var r = 0; r <= Math.min(u.r, 200); r++) {
        var row = []; for (var c = 0; c <= Math.min(u.c, 25); c++) { var x = cells(id).get(r + ':' + c), v = ''; if (x) { try { v = SX.formatValue(eng.cell(id, r, c), x.s); } catch (e) { v = String(x.v == null ? '' : x.v); } } row.push(v); }
        if (row.join('').trim()) lines.push('Row ' + (r + 1) + ': ' + row.join(' | '));
      }
      return lines.join('\n');
    }).filter(Boolean).join('\n\n');
  }
  function slideWords(d){
    var plain = function(h){ var x = document.createElement('div'); x.innerHTML = String(h || '').replace(/<\/(p|li|div)>|<br\s*\/?>/gi, ' $&'); return (x.textContent || '').replace(/\s+/g, ' ').trim(); };
    return d.getArray('slides').toArray().map(function(id, i){
      var els = []; d.getMap('el:' + id).forEach(function(e){ if (e && e.html && (e.type === 'text' || e.type === 'shape')) els.push(e); });
      els.sort(function(a, b){ return (a.y - b.y) || (a.x - b.x); }); var sl = d.getMap('sl:' + id);
      return 'Slide ' + (i + 1) + ':\n' + els.map(function(e){ return plain(e.html); }).filter(Boolean).join('\n') + (sl.get('presenter') ? '\nPresented by: ' + sl.get('presenter') : '') + (sl.get('notes') ? '\nNotes: ' + sl.get('notes') : '');
    }).join('\n\n');
  }
  LW.fileWords = async function(fileId){
    var st = await LW.fileState(fileId); if (!st) return null;
    var d = new window.LWV.Y.Doc(); try { window.LWV.Y.applyUpdate(d, st.seed); return { kind: st.kind, text: st.kind === 'sheet' ? await sheetWords(d) : st.kind === 'slides' ? slideWords(d) : docWords(d) }; } finally { d.destroy(); }
  };
  /* ---------------- chat: share cards ---------------- */
  // Posts the file as a card into a chat, the same way a forwarded message is sent.
  LW.postCard = async function(convoId, file, note){
    try {
      if (typeof convoMeta === 'undefined' || typeof conversationMessages === 'undefined') return false;
      var meta = convoMeta[convoId]; if (!meta) return false;
      var att = [{ type: 'stitch/livefile', name: String(file.title || '').slice(0, 120), fileId: file.id, kind: file.kind }];
      var text = note || '';
      // The first card of a new file carries the file's own id, so the chat knows whether its card is there or was deleted
      var firstId = 'lf_' + file.id, isFirst = file.convo_id === convoId && Date.now() - Date.parse(file.created_at || 0) < 120000 && !(conversationMessages[convoId] || []).some(function(m){ return m && m.localId === firstId; });
      var localId = isFirst ? firstId : 'lm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      var msg = { from: 'me', text: text, attachments: att, time: Date.now(), read: false, localId: localId };
      (conversationMessages[convoId] = conversationMessages[convoId] || []).push(msg);
      try { queueSaveUserState(); } catch (e) {}
      try { refreshConvoLogIfOpen(convoId); } catch (e) {}
      try { updateConvoPreview(convoId, 'Shared a ' + KIND[file.kind].noun + ': ' + file.title); renderInboxTab(); } catch (e) {}
      var ok = true;
      if (meta.otherUserId) {
        var id = await sendMessageRemote(convoId, meta.otherUserId, text, null, null, att, localId);
        if (id) msg.id = id; else { msg.unsent = true; ok = false; }
      } else if (meta.icon === 'users' && Array.isArray(meta.members)) {
        var rec = meta.members.filter(function(m){ return !m.mine && m.otherUserId; });
        var res = await Promise.all(rec.map(function(m){ return sendMessageRemote(convoId, m.otherUserId, text, null, null, att, localId); }));
        if (rec.length && res.every(function(x){ return !x; })) { msg.unsent = true; ok = false; }
        else { var got = res.filter(Boolean)[0]; if (got) msg.id = got; delete msg.unsent; }
      }
      try { refreshConvoLogIfOpen(convoId); } catch (e) {}
      return ok;
    } catch (e) { console.warn('live card', e); return false; }
  };

  // The card a shared live file makes inside a chat bubble
  LW.chatCardHTML = function(list, mine){
    return (list || []).map(function(a){
      if (!/^[0-9a-f-]{36}$/i.test(String(a.fileId || ''))) return '';
      var k = KIND[a.kind] ? a.kind : 'doc';
      return '<button type="button" class="lw-mcard" onclick="event.stopPropagation();LW.openFile(\'' + a.fileId + '\')">' + ftIcon(k, 24) +
        '<span style="min-width:0;flex:1"><b data-lwname="' + a.fileId + '">' + esc((cardInfo[a.fileId] && cardInfo[a.fileId].f && cardInfo[a.fileId].f.title) || a.name || ('Untitled ' + KIND[k].noun)) + '</b><small data-lwcard="' + a.fileId + '">' + KIND[k].label + '</small></span>' +
        '<span class="lw-cshare" role="button" aria-label="Share to another chat" onclick="event.stopPropagation();LW.shareFromCard(\'' + a.fileId + '\')">' + I('share', 18) + '</span><span class="lw-open">Open</span><span class="lw-cardx" data-lwcardx="' + a.fileId + '"></span></button>';
    }).join('');
  };
  LW.previewText = function(a){ var k = KIND[a && a.kind] ? a.kind : 'doc'; return 'Shared a ' + KIND[k].noun + (a && a.name ? ': ' + a.name : ''); };

  // Ask for a name, make the file, post its card in the chat and open it
  LW.newFile = async function(convoId, k, btn, before){
    try { await LW.more(); await loadScript('/live-templates.js?v=' + V); } catch (e) { toast("That didn't load. Check your connection and try again."); return; }
    return LW.templatePicker(convoId, k, before);
  };
  // Open a Word, Excel or PowerPoint file from the phone as a live file in this chat
  LW.importPick = async function(convoId){
    try { await LW.more(); } catch (e) { toast("That didn't load. Check your connection and try again."); return; }
    return LW.importFromDevice(convoId);
  };
  LW.importChatFile = async function(encUrl, encName){
    try { await LW.more(); } catch (e) { toast("That didn't load. Check your connection and try again."); return; }
    return LW.importFromChat(decodeURIComponent(encUrl), decodeURIComponent(encName || ''));
  };

  /* ---------------- chat: "Work together, live" sheet ---------------- */
  LW.openWorkSheet = async function(convoId){
    convoId = convoId || (typeof activeConvoId !== 'undefined' ? activeConvoId : null);
    if (!convoId) return;
    loadCss();
    var s = sheet({ title: 'Collaborate', html:
      '<div style="font-size:12.5px;color:var(--lw-sub);margin:0 4px">Everyone in this chat can open it, edit it and watch it change as you type.</div>' +
      '<div class="lw-sec">Start something new</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:9px">' +
      ['doc','sheet','slides'].map(function(k){ return '<button class="lw-t" data-new="' + k + '" style="min-height:84px;font-size:12.5px">' + I(k === 'doc' ? 'doc' : k === 'sheet' ? 'sheetI' : 'slide', 26) + KIND[k].label + '</button>'; }).join('') + '</div>' +
      '<button class="lw-imp" data-imp>' + I('download', 20) + '<span><b>Open a Word, Excel or PowerPoint file</b><small>It becomes a live file everyone here can edit</small></span></button>' +
      '<div class="lw-sec">In this chat</div><div class="lw-list" data-list><div class="lw-load" style="padding:18px"><span class="lw-spin"></span></div></div>' });
    s.body.querySelectorAll('[data-new]').forEach(function(b){
      b.onclick = function(){ LW.newFile(convoId, b.dataset.new, b, function(){ s.close(); }); };
    });
    s.body.querySelector('[data-imp]').onclick = function(){ s.close(); LW.importPick(convoId); };
    var rows = await LW.listFiles(convoId, true);
    var box = s.body.querySelector('[data-list]'); if (!box) return;
    if (!rows.length) { box.innerHTML = '<div class="lw-empty">Nothing yet. Start a document, spreadsheet or slides above.</div>'; return; }
    var here = convoPresence[convoId] ? convoPresence[convoId].byFile() : {};
    box.innerHTML = rows.map(function(f){
      var ppl = (here[f.id] || []).slice(0, 4);
      return '<button class="lw-li" data-open="' + f.id + '">' + ftIcon(f.kind, 24) + '<span style="flex:1;min-width:0"><b style="display:block;font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(f.title) + '</b><small>' + esc(editedLine(f)) + '</small></span>' +
        (ppl.length ? '<span class="lw-avs">' + ppl.map(function(p){ return avHTML(p, 'width:22px;height:22px;font-size:9px'); }).join('') + '</span>' : '') + '</button>';
    }).join('');
    box.querySelectorAll('[data-open]').forEach(function(b){ b.onclick = function(){ s.close(); LW.openFile(b.dataset.open); }; });
  };

  /* ---------------- chat: who is editing what, per chat ---------------- */
  var convoPresence = {};
  function watchConvo(convoId){
    if (convoPresence[convoId]) return convoPresence[convoId];
    var c = sb(); if (!c) return null;
    var st = { ch: null, rows: null, listeners: [], byFile: function(){ var out = {}; try { var ps = st.ch ? st.ch.presenceState() : {}; Object.keys(ps).forEach(function(k){ (ps[k] || []).forEach(function(p){ if (!p || !p.fileId || p.uid === myId()) return; var l = out[p.fileId] = out[p.fileId] || []; if (!l.some(function(x){ return x.uid === p.uid; })) l.push(p); }); }); } catch (e) {} return out; } };
    convoPresence[convoId] = st;
    var fire = function(){ st.listeners.forEach(function(fn){ try { fn(); } catch (e) {} }); };
    (async function(){
      try { if (c.realtime && c.realtime.setAuth) await c.realtime.setAuth(); } catch (e) {}
      st.ch = c.channel('lwc:' + convoId, { config: { private: true, presence: { key: myId() + ':' + uid8() } } })
        .on('presence', { event: 'sync' }, fire)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'live_files', filter: 'convo_id=eq.' + convoId }, function(){ delete listCache[convoId]; fire(); })
        .subscribe();
    })();
    return st;
  }
  LW.watchConvo = watchConvo;

  async function fillSlot(slot, convoId){
    var st = watchConvo(convoId); if (!st) return;
    var render = async function(){
      if (!document.body.contains(slot)) { st.listeners = st.listeners.filter(function(f){ return f !== render; }); return; }
      var rows = await LW.listFiles(convoId);
      if (typeof convoFileCards === 'function') convoFileCards(convoId, rows);
      var here = st.byFile();
      var pick = null, ppl = [];
      rows.forEach(function(f){ var p = here[f.id] || []; if (p.length > ppl.length) { pick = f; ppl = p; } });
      if (!pick) { var r = rows.find(function(f){ return f.updated_by && f.updated_by !== myId() && Date.now() - Date.parse(f.updated_at) < 3 * 60000; }); if (r) pick = r; }
      rows.forEach(function(f){ if (hides()[f.id]) closedCard(f.id, !!(here[f.id] || []).length); });
      clearTimeout(slot._t); if (pick && !ppl.length) slot._t = setTimeout(render, 60000);   // nobody is in it any more: it goes by itself after three minutes
      if (!pick || closedCard(pick.id, !!ppl.length)) { slot.innerHTML = ''; return; }
      var names = ppl.map(function(p){ return p.name.split(' ')[0]; });
      var line = names.length ? (names.length === 1 ? names[0] + ' is editing now' : names.length === 2 ? names[0] + ' and ' + names[1] + ' are editing now' : names[0] + ', ' + names[1] + ' and ' + (names.length - 2) + ' more are editing now') : editedLine(pick);
      slot.innerHTML = '<div class="lw-lcard" data-open="' + pick.id + '">' + ftIcon(pick.kind, 24) + '<div style="flex:1;min-width:0"><b>' + esc(pick.title) + '</b><small>' + esc(line) + '</small>' +
        '</div><button class="lw-join" type="button">' + (ppl.length ? 'Join' : 'Open') + '</button><button class="lw-lx" type="button" title="Close" aria-label="Close this card">' + I('x', 18) + '</button></div>';
      slot.querySelector('[data-open]').onclick = function(){ LW.openFile(pick.id); };
      slot.querySelector('.lw-lx').onclick = function(e){ e.stopPropagation(); setHide(pick.id, { t: Date.now(), idle: ppl.length ? 0 : 1 }); slot.innerHTML = ''; };
    };
    st.listeners.push(render);
    render();
  }

  // Finds the slot the chat view leaves for the live card, and adds "Work live" to the attach sheet.
  function scanChat(){
    document.querySelectorAll('#lw-live-slot').forEach(function(slot){
      var cid = (typeof activeConvoId !== 'undefined') ? activeConvoId : null;
      if (!cid || slot.dataset.cid === String(cid)) return;
      slot.dataset.cid = String(cid);
      loadCss();
      fillSlot(slot, cid);
    });
    var cid = (typeof activeConvoId !== 'undefined') ? activeConvoId : null;
    if (!cid) return;
    var WL_IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h4"/><path d="M14 3v5h5M19 8v2"/><path d="M13.5 20.5l.8-2.7 5.4-5.4a1.4 1.4 0 012 2l-5.4 5.4z"/></svg>';
    // A: "Work live" icon in the chat header, with a green dot while someone is working in a file
    document.querySelectorAll('.cv-wa-acts').forEach(function(acts){
      var btn = acts.querySelector('.lw-hd');
      if (!btn) {
        loadCss();
        btn = document.createElement('button'); btn.type = 'button'; btn.className = 'cv-act lw-hd'; btn.title = 'Work live'; btn.setAttribute('aria-label', 'Work live');
        btn.innerHTML = WL_IC + '<i class="lw-hd-dot"></i>';
        btn.onclick = function(){ LW.openWorkSheet(); };
        acts.insertBefore(btn, acts.firstChild);
      }
      if (btn.dataset.cid === String(cid)) return;
      btn.dataset.cid = String(cid);
      var st = watchConvo(cid);
      var paint = function(){
        if (btn.dataset.cid !== String(cid)) return;
        var here = st ? st.byFile() : {};
        var live = Object.keys(here).some(function(k){ return here[k].length; });
        btn.classList.toggle('lw-hd-on', live);
        btn.title = live ? 'Work live, someone is editing now' : 'Work live';
      };
      paint();
      if (st) st.listeners.push(function(){ if (document.body.contains(btn)) paint(); });
    });
    // C: "Work together, live" section in the attach sheet
    document.querySelectorAll('#convo-attach-sheet').forEach(function(sh){
      var sec = sh.querySelector('.lw-att');
      if (!sec) {
        loadCss();
        sec = document.createElement('div'); sec.className = 'lw-att';
        sec.innerHTML = '<div class="lw-att-h">Collaborate</div><div class="lw-att-tiles">' +
          ['doc','sheet','slides'].map(function(k){ return '<button type="button" class="lw-att-t" data-new="' + k + '"><span>' + I(k === 'doc' ? 'doc' : k === 'sheet' ? 'sheetI' : 'slide', 24) + '</span>' + KIND[k].label + '</button>'; }).join('') +
          '</div><button type="button" class="lw-att-imp" data-imp>' + I('download', 18) + '<span>Open a Word, Excel or PowerPoint file</span></button><div class="lw-att-list"></div>';
        var grid = sh.querySelector('.cv-attach-grid'); if (grid && grid.nextSibling) sh.insertBefore(sec, grid.nextSibling); else sh.appendChild(sec);
        var shut = function(){ try { closeConvoAttachSheet(); } catch (e) {} };
        sec.querySelectorAll('[data-new]').forEach(function(b){ b.onclick = function(){ var c = activeConvoId; shut(); LW.newFile(c, b.dataset.new, null); }; });
        sec.querySelector('[data-imp]').onclick = function(){ var c = activeConvoId; shut(); LW.importPick(c); };
      }
      if (sec.dataset.cid === String(cid)) return;
      sec.dataset.cid = String(cid);
      var st = watchConvo(cid);
      var paint = function(){
        if (sec.dataset.cid !== String(cid)) return;
        LW.listFiles(cid).then(function(rows){
          if (sec.dataset.cid !== String(cid)) return;
          var here = st ? st.byFile() : {};
          var box = sec.querySelector('.lw-att-list');
          box.innerHTML = rows.slice(0, 2).map(function(f){
            var ppl = here[f.id] || [];
            var line = ppl.length ? (ppl.length === 1 ? ppl[0].name.split(' ')[0] + ' is editing now' : ppl.length + ' people editing now') : editedLine(f);
            return '<div class="lw-att-row">' + ftIcon(f.kind, 22) + '<span><b>' + esc(f.title) + '</b><small>' + esc(line) + '</small></span><button type="button" class="lw-att-open" data-open="' + f.id + '">Open</button></div>';
          }).join('') + (rows.length > 2 ? '<button type="button" class="lw-att-all">See all ' + rows.length + ' files</button>' : '');
          box.querySelectorAll('[data-open]').forEach(function(b){ b.onclick = function(){ try { closeConvoAttachSheet(); } catch (e) {} LW.openFile(b.dataset.open); }; });
          var all = box.querySelector('.lw-att-all'); if (all) all.onclick = function(){ try { closeConvoAttachSheet(); } catch (e) {} LW.openWorkSheet(); };
        });
      };
      paint();
      if (st) st.listeners.push(function(){ if (document.body.contains(sec)) paint(); });
    });
  }
  // Live cards in chat bubbles show the deadline and how many tasks are done
  var cardInfo = {}, cardAsk = {};
  function dueText(iso){
    var d = new Date(iso), now = new Date(), ms = d - now;
    if (ms < 0) return { t: 'Past due', c: 'late' };
    var day = function(x){ return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
    var days = Math.round((day(d) - day(now)) / 86400000);
    var wd = d.toLocaleDateString(undefined, { weekday: 'long' });
    if (days === 0) return { t: ms < 3 * 3600000 ? 'Due in ' + Math.max(1, Math.round(ms / 3600000)) + (Math.round(ms / 3600000) === 1 ? ' hour' : ' hours') : 'Due today', c: 'soon' };
    if (days === 1) return { t: 'Due tomorrow', c: 'soon' };
    if (days < 7) return { t: 'Due ' + wd + ', ' + days + ' days left', c: days <= 3 ? 'soon' : '' };
    return { t: 'Due ' + d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), c: '' };
  }
  LW.dueText = dueText;
  function paintCard(el, f){
    if (!f) { el.innerHTML = ''; return; }
    var nm = el.parentNode && el.parentNode.querySelector('[data-lwname]'); if (nm && f.title && nm.textContent !== f.title) nm.textContent = f.title;   // the name it has now, not the one it was shared with
    var h = '';
    if (f.due_at) { var d = dueText(f.due_at); h += '<span class="lw-duepill ' + d.c + '">' + esc(d.t) + '</span>'; }
    if (f.tasks_total) h += '<span class="lw-prog"><i style="width:' + Math.round(100 * f.tasks_done / f.tasks_total) + '%"></i></span><span class="lw-progt">' + f.tasks_done + ' of ' + f.tasks_total + ' tasks</span>';
    el.innerHTML = h; el.style.display = h ? '' : 'none';
  }
  function fillCards(){
    var els = Array.prototype.slice.call(document.querySelectorAll('[data-lwcardx]'));
    if (!els.length) return;
    var need = [];
    els.forEach(function(el){ var id = el.dataset.lwcardx; var hit = cardInfo[id]; if (hit && Date.now() - hit.t < 60000) { if (el.dataset.done !== String(hit.t)) { el.dataset.done = String(hit.t); paintCard(el, hit.f); } } else if (!cardAsk[id]) need.push(id); });
    if (!need.length || !sb()) return;
    need = need.slice(0, 40); need.forEach(function(id){ cardAsk[id] = 1; });
    sb().from('live_files').select('id,title,due_at,tasks_done,tasks_total').in('id', need).then(function(r){
      var t = Date.now();
      need.forEach(function(id){ delete cardAsk[id]; cardInfo[id] = { t: t, f: null }; });
      (r.data || []).forEach(function(f){ cardInfo[f.id] = { t: t, f: f }; });
      fillCards();
    }, function(){ need.forEach(function(id){ delete cardAsk[id]; }); });
  }
  LW.nameNow = function(id){ var c = cardInfo[id]; return (c && c.f && c.f.title) || ''; };
  LW.forgetCard = function(id){ delete cardInfo[id]; fillCards(); };
  // Opened from a push notification while the app was closed: /?livefile=<id>
  (function(){
    try {
      var q = new URLSearchParams(location.search), id = q.get('livefile'), cm = q.get('comment'); if (!id) return;
      var tries = 0, t = setInterval(function(){ if (myId() && typeof convoMeta !== 'undefined') { clearInterval(t); try { history.replaceState(history.state, '', location.pathname); } catch (e) {} LW.openFile(id, null, { comment: cm }); } else if (++tries > 40) clearInterval(t); }, 500);
    } catch (e) {}
  })();
  var scanT = null;
  new MutationObserver(function(){ if (scanT) return; scanT = setTimeout(function(){ scanT = null; scanChat(); try { fillCards(); } catch (e) {} }, 120); }).observe(document.documentElement, { childList: true, subtree: true });

  /* =====================================================================================
     The editor session
     ===================================================================================== */
  var S = null, swallowPop = false;
  LW.session = function(){ return S; };
  // The phone's back button closes the editor and nothing else: this runs before the app's own back
  // handling and stops it, so the chat underneath stays open.
  window.addEventListener('popstate', function(e){
    if (swallowPop) { swallowPop = false; window.__lwSwallowPop = false; e.stopImmediatePropagation(); return; }
    if (document.querySelector('.sd-pres')) { e.stopImmediatePropagation(); try { history.pushState({ lw: 1 }, ''); } catch (x) {} return; }
    var sh = document.querySelectorAll('.lw-sheet'); if (sh.length && S) { e.stopImmediatePropagation(); try { history.pushState({ lw: 1 }, ''); } catch (x) {} var sc = document.querySelectorAll('.lw-scrim'); if (sc.length) sc[sc.length - 1].click(); return; }
    if (S && !S.closed) { e.stopImmediatePropagation(); LW.closeFile(true); }
  }, true);

  LW.openFile = async function(fileId, row, opts){
    if (!/^[0-9a-f-]{36}$/i.test(String(fileId || ''))) return;
    if (S && S.file && S.file.id === fileId) return;
    if (S) await LW.closeFile();
    var c = sb(); var me = await ensureMe();
    if (!c || !me) { (typeof openAppAlertModal === 'function' ? openAppAlertModal : alert)('Sign in to open this file.'); return; }
    loadCss();
    var root = document.createElement('div'); root.id = 'lw-root';
    root.innerHTML = '<div class="lw-top"><button class="lw-x" data-close aria-label="Close">' + I('x', 24, 2.1) + '</button><span class="lw-kind">' + (row ? KIND[row.kind].label : '') + '</span></div><div class="lw-load"><span class="lw-spin"></span>Opening</div>';
    document.body.appendChild(root);
    root.querySelector('[data-close]').onclick = function(){ LW.closeFile(); };
    try { history.pushState({ lw: fileId }, ''); } catch (e) {}
    S = { opening: true, root: root, pend: [], lastUpd: 0, saving: false, online: true, people: [], tab: null, items: {}, changeBuf: {}, closed: false };
    // the chat this file was opened from: closing the file comes back to it, not to the Messages list
    // also when it was opened from that chat's info page or Live files: closing goes straight to the chat
    try {
      if (typeof activeConvoId !== 'undefined' && activeConvoId && typeof currentOverlayKind !== 'undefined') {
        var ovEl = document.getElementById('overlay');
        if (currentOverlayKind === 'conversation') { S.fromConvo = activeConvoId; S.fromInfo = typeof collabProfileOverlayOpen !== 'undefined' && !!collabProfileOverlayOpen; }
        else if (ovEl && !ovEl.classList.contains('hidden')) S.fromConvoCand = activeConvoId;
      }
    } catch (e) {}
    var sess = S;
    try {
      var fr = await c.from('live_files').select('*').eq('id', fileId).single();
      if (fr.error || !fr.data || fr.data.trashed) throw new Error(fr.error ? fr.error.message : 'gone');
      if (sess.closed) return;
      var file = fr.data; if (row && row.fresh) file.fresh = row.fresh; sess.file = file;
      if (!sess.fromConvo && sess.fromConvoCand && String(sess.fromConvoCand) === String(file.convo_id)) sess.fromConvo = sess.fromConvoCand;
      try { var rr = await c.rpc('live_file_role', { fid: file.id }); sess.role = (rr && !rr.error && rr.data) ? rr.data : 'edit'; } catch (e) { sess.role = 'edit'; }
      var mod = await LW.kindModule(file.kind);
      var Y = window.LWV.Y;
      var ydoc = new Y.Doc();
      if (file.state) Y.applyUpdate(ydoc, b64d(file.state), 'load');
      var ups = await c.from('live_file_updates').select('id,upd').eq('file_id', file.id).gt('id', file.state_upto || 0).order('id').limit(2000);
      (ups.data || []).forEach(function(u){ try { Y.applyUpdate(ydoc, b64d(u.upd), 'load'); } catch (e) {} sess.lastUpd = Math.max(sess.lastUpd, u.id); });
      // changes made offline on this device that never reached the server
      try { var lp = localStorage.getItem('lw-pend-' + file.id); if (lp) { Y.applyUpdate(ydoc, b64d(lp), 'local-restore'); sess.pend.push(b64d(lp)); } } catch (e) {}
      if (sess.closed) { ydoc.destroy(); return; }
      sess.Y = Y; sess.ydoc = ydoc; sess.mod = mod; sess.kind = file.kind;
      var A = window.LWV.awarenessProtocol;
      sess.aw = new A.Awareness(ydoc);
      sess.me = { uid: me, name: myName(), color: colorFor(me), photo: myPhoto() };
      sess.aw.setLocalStateField('user', sess.me);
      buildShell(sess);
      mod.mount(ctxFor(sess));
      try { if (mod.setMode) mod.setMode(sess.role); } catch (e) {}
      sess.opening = false;
      if (sess.role !== 'edit') { var rb = root.querySelector('[data-role]'); if (rb) { rb.textContent = sess.role === 'comment' ? 'You can comment' : 'View only'; rb.style.display = ''; } }
      if (sess.role !== 'edit') {
        root.classList.add('lw-ro');
        if (sess.role === 'comment' && mod.addComment) { var cb = document.createElement('div'); cb.className = 'lw-cbar'; cb.innerHTML = '<button type="button">' + I('cmt', 18) + (sess.kind === 'sheet' ? 'Comment on this cell' : 'Select text, then tap to comment') + '</button>'; cb.querySelector('button').onclick = function(){ mod.addComment(); }; var qk = root.querySelector('[data-quick]'); if (qk) qk.parentNode.insertBefore(cb, qk); }
      }
      if (opts && opts.comment && mod.showComment) setTimeout(function(){ try { mod.showComment(opts.comment); } catch (e) {} }, 400);
      if (file.due_at) LW.more().then(function(){ LW.paintDue(sess); }).catch(function(){});
      renderToolbar(sess);
      connect(sess);
      ydoc.on('update', function(u, origin){ onLocalUpdate(sess, u, origin); });
      if (sess.pend.length) scheduleFlush(sess);
      if ((ups.data || []).length > 60) setTimeout(function(){ compact(sess); }, 4000);
      sess.compactT = setInterval(function(){ compact(sess); }, 5 * 60000);
      sess.onVis = function(){ if (document.visibilityState === 'visible') catchUp(sess); else { flush(sess); flushChanges(sess, true); } };
      document.addEventListener('visibilitychange', sess.onVis);
      sess.onUnload = function(){ try { if (sess.pend.length) localStorage.setItem('lw-pend-' + sess.file.id, b64e(sess.Y.mergeUpdates(sess.pend))); } catch (e) {} };
      window.addEventListener('pagehide', sess.onUnload);
      sess.onKey = function(e){ if (e.key === 'Escape' && !document.querySelector('.lw-sheet,.lw-menu') && !(sess.mod.escape && sess.mod.escape())) { } };
    } catch (e) {
      console.warn('live open', e);
      if (S === sess) { root.querySelector('.lw-load').innerHTML = '<div style="text-align:center;padding:30px"><div class="lw-g" style="font-size:18px;color:var(--lw-ink);margin-bottom:6px">This file can\'t be opened</div><div>It may have been deleted, or you are not in the chat it belongs to.</div></div>'; }
    }
  };

  LW.closeFile = async function(fromPop){
    var sess = S; if (!sess) return;
    S = null; sess.closed = true;
    try { if (!fromPop && history.state && history.state.lw) { swallowPop = true; window.__lwSwallowPop = true; history.back(); setTimeout(function(){ swallowPop = false; window.__lwSwallowPop = false; }, 1500); } } catch (e) {}
    try { if (sess.mod && sess.mod.destroy) sess.mod.destroy(); } catch (e) {}
    try { flushChanges(sess, true); } catch (e) {}
    try { await flush(sess); } catch (e) {}
    try { if (sess.aw) { window.LWV.awarenessProtocol.removeAwarenessStates(sess.aw, [sess.ydoc.clientID], 'local'); } } catch (e) {}
    setTimeout(function(){ try { if (sess.ch) sb().removeChannel(sess.ch); } catch (e) {} try { if (sess.cch) sess.cch.untrack(); } catch (e) {} }, 300);
    clearInterval(sess.compactT); clearInterval(sess.peopleT); clearInterval(sess.pollT);
    if (sess.onVis) document.removeEventListener('visibilitychange', sess.onVis);
    if (sess.onUnload) window.removeEventListener('pagehide', sess.onUnload);
    if (sess.onResize) window.removeEventListener('resize', sess.onResize);
    try { if (sess.aw) sess.aw.destroy(); } catch (e) {}
    try { if (sess.ydoc) sess.ydoc.destroy(); } catch (e) {}
    document.querySelectorAll('.lw-sheet,.lw-scrim,.lw-menu').forEach(function(n){ n.remove(); });
    if (sess.file) { delete listCache[sess.file.convo_id]; document.querySelectorAll('#lw-live-slot').forEach(function(s){ s.dataset.cid = ''; }); }
    var back = sess.fromConvo;
    var isOpen = function(){ return typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'conversation' && typeof activeConvoId !== 'undefined' && String(activeConvoId) === String(back); };
    var onInfo = function(){ return typeof collabProfileOverlayOpen !== 'undefined' && collabProfileOverlayOpen; };
    if (!back || (isOpen() && !onInfo())) { if (sess.root) sess.root.remove(); if (sess.file) scanChat(); return; }
    // The editor stays on screen until the chat is back, so the info page or Messages never flash in between
    if (sess.root) { sess.root.innerHTML = ''; sess.root.style.pointerEvents = 'none'; }
    setTimeout(function(){
      try { if (!isOpen() && typeof openConversation === 'function') openConversation(back); } catch (e) {}
      // opened from the chat's info page or Live files: land on the chat itself, not the info page
      try { if (isOpen() && onInfo() && typeof closeConvoProfile === 'function') closeConvoProfile(); } catch (e) {}
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ if (sess.root) sess.root.remove(); try { scanChat(); } catch (e) {} }); });
    }, 120);
  };

  /* ---------------- syncing ---------------- */
  function connect(sess){
    var c = sb(), A = window.LWV.awarenessProtocol, Y = sess.Y;
    (async function(){
      try { if (c.realtime && c.realtime.setAuth) await c.realtime.setAuth(); } catch (e) {}
      if (sess.closed) return;
      var ch = c.channel('lw:' + sess.file.id, { config: { private: true, broadcast: { self: false, ack: false } } });
      sess.ch = ch;
      ch.on('broadcast', { event: 'up' }, function(m){ try { Y.applyUpdate(sess.ydoc, b64d(m.payload.u), 'remote'); } catch (e) {} })
        .on('broadcast', { event: 'aw' }, function(m){ try { A.applyAwarenessUpdate(sess.aw, b64d(m.payload.u), 'remote'); } catch (e) {} })
        .on('broadcast', { event: 'poke' }, function(){ catchUp(sess); })
        .on('broadcast', { event: 'sv' }, function(m){
          try {
            var diff = Y.encodeStateAsUpdate(sess.ydoc, b64d(m.payload.sv));
            if (diff.length > 2 && diff.length < 180000) send(sess, 'up', { u: b64e(diff) });
            send(sess, 'aw', { u: b64e(A.encodeAwarenessUpdate(sess.aw, [sess.ydoc.clientID])) });
          } catch (e) {}
        })
        .on('broadcast', { event: 'meta' }, function(m){ if (m.payload && m.payload.title) { sess.file.title = String(m.payload.title).slice(0, 120); var t = sess.root.querySelector('.lw-title'); if (t && document.activeElement !== t) t.textContent = sess.file.title; } })
        .subscribe(function(status){
          if (status === 'SUBSCRIBED') {
            sess.online = true; setStatus(sess);
            send(sess, 'sv', { sv: b64e(Y.encodeStateVector(sess.ydoc)) });
            send(sess, 'aw', { u: b64e(A.encodeAwarenessUpdate(sess.aw, [sess.ydoc.clientID])) });
            catchUp(sess);
            if (sess.pend.length) scheduleFlush(sess);
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            sess.online = navigator.onLine; setStatus(sess);
          }
        });
      sess.aw.on('update', function(ch2, origin){
        if (origin === 'local') { var ids = ch2.added.concat(ch2.updated, ch2.removed); send(sess, 'aw', { u: b64e(A.encodeAwarenessUpdate(sess.aw, ids)) }); }
        renderPeople(sess);
      });
      // chat-level presence, so the chat can show "Abena and Kofi are editing now"
      try {
        var st = watchConvo(sess.file.convo_id);
        var track = function(){ if (sess.closed) return; if (st && st.ch && st.ch.state === 'joined') st.ch.track({ uid: sess.me.uid, name: sess.me.name, color: sess.me.color, photo: sess.me.photo, fileId: sess.file.id }); else setTimeout(track, 800); };
        track(); sess.cch = { untrack: function(){ try { st.ch.untrack(); } catch (e) {} } };
      } catch (e) {}
    })();
    sess.peopleT = setInterval(function(){ renderPeople(sess); }, 15000);
    // While the live channel is not connected, saved changes are fetched every few seconds instead
    sess.pollT = setInterval(function(){ if (!sess.closed && (!sess.ch || sess.ch.state !== 'joined') && document.visibilityState === 'visible') catchUp(sess); }, 4000);
    window.addEventListener('online', function(){ if (!sess.closed) { sess.online = true; catchUp(sess); scheduleFlush(sess); setStatus(sess); } });
    window.addEventListener('offline', function(){ if (!sess.closed) { sess.online = false; setStatus(sess); } });
  }
  function send(sess, ev, payload){ try { if (sess.ch) sess.ch.send({ type: 'broadcast', event: ev, payload: payload }); } catch (e) {} }
  async function catchUp(sess){
    if (sess.closed || sess.catching) return; sess.catching = true;
    try {
      var r = await sb().from('live_file_updates').select('id,upd').eq('file_id', sess.file.id).gt('id', sess.lastUpd).order('id').limit(1000);
      (r.data || []).forEach(function(u){ try { sess.Y.applyUpdate(sess.ydoc, b64d(u.upd), 'remote'); } catch (e) {} sess.lastUpd = Math.max(sess.lastUpd, u.id); });
    } catch (e) {}
    sess.catching = false;
  }
  function onLocalUpdate(sess, u, origin){
    if (origin === 'remote' || origin === 'load' || sess.closed) return;
    if (sess.role === 'view') return;
    if (u.length < 150000) send(sess, 'up', { u: b64e(u) }); else sess.needPoke = true;
    sess.pend.push(u);
    sess.dirtyAt = Date.now();
    scheduleFlush(sess);
    setStatus(sess);
    maybeAutoVersion(sess);
    touchFile(sess);
  }
  function scheduleFlush(sess){ if (sess.flushT) return; sess.flushT = setTimeout(function(){ sess.flushT = null; flush(sess); }, 900); }
  async function flush(sess){
    if (!sess.pend.length || sess.inflight) return;
    var Y = sess.Y, batch = sess.pend.slice(), merged = batch.length === 1 ? batch[0] : Y.mergeUpdates(batch);
    sess.inflight = true; setStatus(sess);
    try {
      var r = await sb().from('live_file_updates').insert({ file_id: sess.file.id, upd: b64e(merged), user_id: sess.me.uid }).select('id').single();
      if (r.error) throw r.error;
      sess.pend.splice(0, batch.length);
      sess.lastSaved = Date.now();
      try { if (sess.pend.length) localStorage.setItem('lw-pend-' + sess.file.id, b64e(Y.mergeUpdates(sess.pend))); else localStorage.removeItem('lw-pend-' + sess.file.id); } catch (e) {}
      if (sess.needPoke) { sess.needPoke = false; send(sess, 'poke', {}); }
      sess.retry = 0; sess.online = true;
    } catch (e) {
      sess.online = navigator.onLine && (sess.retry || 0) < 3 ? sess.online : false;
      sess.retry = (sess.retry || 0) + 1;
      try { localStorage.setItem('lw-pend-' + sess.file.id, b64e(Y.mergeUpdates(sess.pend))); } catch (e2) {}
      setTimeout(function(){ if (!sess.closed) scheduleFlush(sess); }, Math.min(30000, 1500 * sess.retry));
    }
    sess.inflight = false; setStatus(sess);
    if (sess.pend.length && !sess.flushT) scheduleFlush(sess);
  }
  // Folds the saved updates into one starting state now and then, so files open quickly.
  async function compact(sess){
    if (sess.closed || sess.compacting || sess.pend.length || sess.role === 'view') return;
    sess.compacting = true;
    try {
      var c = sb();
      var mx = await c.from('live_file_updates').select('id').eq('file_id', sess.file.id).order('id', { ascending: false }).limit(1);
      var maxId = mx.data && mx.data[0] && mx.data[0].id;
      if (maxId && maxId <= sess.lastUpd) {
        var cnt = await c.from('live_file_updates').select('id', { count: 'exact', head: true }).eq('file_id', sess.file.id).lte('id', maxId);
        if ((cnt.count || 0) > 40) {
          var st = b64e(sess.Y.encodeStateAsUpdate(sess.ydoc));
          var up = await c.from('live_files').update({ state: st, state_upto: maxId }).eq('id', sess.file.id).lt('state_upto', maxId).select('id');
          if (!up.error && up.data && up.data.length) await c.from('live_file_updates').delete().eq('file_id', sess.file.id).lte('id', maxId);
        }
      }
    } catch (e) {}
    sess.compacting = false;
  }
  function touchFile(sess){
    var now = Date.now(); if (sess.touchedAt && now - sess.touchedAt < 20000) return; sess.touchedAt = now;
    setTimeout(function(){ try { sb().from('live_files').update({ updated_at: new Date().toISOString(), updated_by: sess.me.uid, updated_by_name: sess.me.name }).eq('id', sess.file.id).then(function(){}); } catch (e) {} }, 1500);
  }

  /* ---------------- history: who did what ---------------- */
  // Editors call this as people work. Edits to the same place within a minute become one entry.
  LW.logChange = function(key, summary, detail, weight){
    var sess = S; if (!sess || sess.opening) return;
    var b = sess.changeBuf[key];
    if (!b) b = sess.changeBuf[key] = { summary: summary, detail: detail, weight: 0, first: Date.now() };
    b.summary = summary; if (detail != null) b.detail = detail; b.weight += Math.max(1, weight || 1); b.last = Date.now();
    clearTimeout(sess.changeT); sess.changeT = setTimeout(function(){ flushChanges(sess); }, 20000);
  };
  function flushChanges(sess, all){
    var rows = [];
    Object.keys(sess.changeBuf).forEach(function(k){ var b = sess.changeBuf[k]; if (all || Date.now() - b.last > 15000 || Date.now() - b.first > 90000) { rows.push({ file_id: sess.file.id, user_id: sess.me.uid, user_name: sess.me.name, summary: String(b.summary).slice(0, 200), detail: b.detail == null ? null : String(b.detail).slice(0, 600), weight: Math.min(100000, Math.round(b.weight)) }); delete sess.changeBuf[k]; } });
    if (rows.length) { try { sb().from('live_file_changes').insert(rows).then(function(){}); } catch (e) {} }
    if (!all && Object.keys(sess.changeBuf).length) { clearTimeout(sess.changeT); sess.changeT = setTimeout(function(){ flushChanges(sess); }, 16000); }
  }

  /* ---------------- versions ---------------- */
  async function saveVersion(sess, label){
    try {
      var body = sess.mod.toJSON();
      var r = await sb().from('live_file_versions').insert({ file_id: sess.file.id, body: body, label: label || null, created_by_name: sess.me.name });
      return !r.error;
    } catch (e) { return false; }
  }
  LW.saveVersion = function(label){ return S ? saveVersion(S, label) : Promise.resolve(false); };
  function maybeAutoVersion(sess){
    if (sess.verChecked && Date.now() - sess.verChecked < 15 * 60000) return;
    sess.verChecked = Date.now();
    (async function(){
      try {
        var r = await sb().from('live_file_versions').select('created_at').eq('file_id', sess.file.id).order('created_at', { ascending: false }).limit(1);
        var last = r.data && r.data[0] ? Date.parse(r.data[0].created_at) : 0;
        if (Date.now() - last > 20 * 60000) saveVersion(sess, null);
      } catch (e) {}
    })();
  }

  /* ---------------- the editor frame ---------------- */
  function ctxFor(sess){
    return {
      S: sess, Y: sess.Y, ydoc: sess.ydoc, aw: sess.aw, file: sess.file, me: sess.me, root: sess.root,
      body: sess.root.querySelector('#lw-body'), side: sess.root.querySelector('#lw-side'), rp: sess.root.querySelector('#lw-rp'),
      refresh: function(){ refreshToolbar(sess); }, rebuild: function(){ renderToolbar(sess); }, status: function(){ setStatus(sess); },
      people: function(){ return sess.people; }
    };
  }

  function buildShell(sess){
    var root = sess.root, k = KIND[sess.file.kind], mod = sess.mod;
    root.innerHTML =
      '<div class="lw-top"><button class="lw-x" data-close aria-label="Close">' + I('x', 24, 2.1) + '</button><span class="lw-kind">' + k.label + '</span>' +
        '<div class="lw-r">' +
          '<span class="lw-avs lw-desk" data-people></span>' +
          (mod.present ? '<button class="lw-btn p lw-desk" data-present>' + I('play', 15) + ' Present</button><button class="lw-ib lw-mob" data-present aria-label="Present">' + I('play', 21) + '</button>' : '') +
          '<button class="lw-btn o lw-desk" data-share>' + I('share', 16) + ' Share in chat</button>' +
          '<button class="lw-btn g lw-desk" data-export>' + I('pdf', 16) + ' Export</button>' +
          '<button class="lw-ib lw-mob" data-share aria-label="Share">' + I('share', 21) + '</button>' +
          '<button class="lw-ib lw-mob" data-more aria-label="More">' + I('more', 22) + '</button>' +
        '</div></div>' +
      '<div class="lw-topic"><div class="lw-tt"><span class="lw-title' + (unnamed(sess.file) ? ' un' : '') + '" data-title spellcheck="false" enterkeyhint="done">' + esc(sess.file.title) + '</span><span class="lw-st" data-status></span><span class="lw-role" data-role style="display:none"></span><span class="lw-due" data-due style="display:none"></span></div><span class="lw-avs lw-mob" data-people></span></div>' +
      '<div class="lw-tabs lw-desk" data-tabs></div><div class="lw-rib lw-desk" data-rib></div>' +
      '<div class="lw-qt lw-mob" data-quick></div>' +
      '<div class="lw-main">' + (mod.side ? '<div class="lw-side lw-desk" id="lw-side"></div>' : '') + '<div class="lw-body" id="lw-body"></div>' + (mod.right ? '<div class="lw-rp lw-desk" id="lw-rp"></div>' : '') + '</div>' +
      '<div class="lw-status lw-desk" data-sbar></div>';
    root.querySelector('[data-close]').onclick = function(){ LW.closeFile(); };
    root.querySelectorAll('[data-share]').forEach(function(b){ b.onclick = function(){ shareMenu(sess, b); }; });
    root.querySelectorAll('[data-present]').forEach(function(b){ b.onclick = function(){ mod.present(); }; });
    root.querySelector('[data-export]').onclick = function(e){ exportMenu(sess, e.currentTarget); };
    root.querySelector('[data-more]').onclick = function(e){ moreMenu(sess, e.currentTarget); };
    var t = root.querySelector('[data-title]');
    t.onclick = function(){ if (!LW.can('edit')) { LW.noEdit(); return; } if (t.contentEditable === 'true') return; t.contentEditable = 'true'; t.focus(); document.execCommand && document.execCommand('selectAll', false, null); };
    t.onkeydown = function(e){ if (e.key === 'Enter') { e.preventDefault(); t.blur(); } if (e.key === 'Escape') { t.textContent = sess.file.title; t.blur(); } };
    t.onblur = function(){ if (t.contentEditable !== 'true') return; t.contentEditable = 'false'; t.scrollLeft = 0; var v = t.textContent.replace(/\s+/g, ' ').trim(); if (v && v !== sess.file.title) setTitle(sess, v); else t.textContent = sess.file.title; };
    // generic clicks on tool buttons
    root.addEventListener('click', function(e){
      var b = e.target.closest('[data-lw-run]'); if (!b || !root.contains(b)) return;
      var it = sess.items[b.dataset.lwRun]; if (!it) return;
      e.preventDefault();
      try { it.run(b, e); } catch (err) { console.warn(err); }
      setTimeout(function(){ refreshToolbar(sess); }, 30);
    });
    root.addEventListener('mousedown', function(e){ if (e.target.closest('[data-lw-run]') && !e.target.closest('select')) e.preventDefault(); });
    root.addEventListener('change', function(e){
      var s = e.target.closest('[data-lw-set]'); if (!s) return;
      var it = sess.items[s.dataset.lwSet]; if (it && it.set) it.set(s.value);
      setTimeout(function(){ refreshToolbar(sess); }, 30);
    });
    sess.onResize = function(){ if (sess.mod && sess.mod.resize) sess.mod.resize(); };
    window.addEventListener('resize', sess.onResize);
    setStatus(sess);
  }

  // File tab tools, shared by all three kinds
  function fileTab(sess){
    var del = sess.file.created_by === sess.me.uid;
    return { name: 'File', groups: [
      { name: 'File', items: [
        { id: 'f-rename', icon: 'pen', label: 'Rename', run: function(){ renameFile(sess); } },
        { id: 'f-copy', icon: 'copy', label: 'Make a copy', run: function(){ copyFile(sess); } },
        { id: 'f-ver', icon: 'save', label: 'Save a version', run: async function(){ var v = await LW.form('Save a version', [{ name: 'l', label: 'Name this version', placeholder: 'First draft' }], 'Save'); if (!v) return; var ok = await saveVersion(sess, v.l.trim() || 'Saved version'); toast(ok ? 'Version saved' : "That didn't save. Try again."); } },
        { id: 'f-hist', icon: 'hist', label: 'Changes', run: function(){ openChanges(sess); } },
        { id: 'f-due', icon: 'timer', label: 'Due date', run: function(){ LW.more().then(function(){ LW.dueSheet(sess); }); } },
        { id: 'f-report', icon: 'stats', label: 'Contribution report', run: function(){ LW.more().then(function(){ LW.openReport(sess); }); } }
      ] },
      { name: 'Export', items: (sess.mod.exports ? sess.mod.exports() : []).map(function(x){ return { id: 'f-x-' + x.id, icon: x.icon || 'download', label: x.label, run: function(){ runExport(sess, x); } }; }).concat([{ id: 'f-send', icon: 'send', label: 'Send a copy to the chat', run: function(){ sendCopyToChat(sess); } }]) },
      { name: 'Share', items: [
        { id: 'f-share', icon: 'share', label: 'Share in chat', run: function(){ LW.postCard(sess.file.convo_id, sess.file).then(function(ok){ toast(ok ? 'Shared in the chat' : 'Saved. It will send when you are back online'); }); } },
        { id: 'f-share2', icon: 'users', label: 'Share to another chat', run: function(){ shareElsewhere(sess); } },
        { id: 'f-access', icon: 'lock', label: 'Who has access', run: function(){ LW.openAccess(sess.file); } }
      ].concat(del ? [{ id: 'f-del', icon: 'trash', label: 'Delete', run: function(){ deleteFile(sess); } }] : []) }
    ] };
  }

  function allTabs(sess){
    var tabs = [fileTab(sess)].concat(sess.mod.tabs());
    return tabs;
  }

  function itemHTML(it, sess, mode){
    sess.items[it.id] = it;
    if (it.children) it.children().forEach(function(c){ sess.items[c.id] = c; });
    var on = it.on && safeOn(it) ? ' on' : '';
    var title = esc(it.title || it.label || '');
    if (it.kind === 'select' && it.font) return fontBtnHTML(it);
    if (it.kind === 'select') {
      var cur = it.value ? it.value() : '';
      return '<select class="lw-dd" data-lw-set="' + it.id + '" title="' + title + '" style="' + (it.w ? 'width:' + it.w + 'px;' : '') + '">' + it.options.map(function(o){ var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>';
    }
    if (it.kind === 'html') return it.html(mode);
    if (mode === 'small' || it.small) return '<button class="lw-s' + on + '" data-lw-run="' + it.id + '" title="' + title + '" aria-label="' + title + '">' + (it.glyph || I(it.icon, 18)) + '</button>';
    if (mode === 'tile') return '<button class="lw-t' + on + '" data-lw-run="' + it.id + '">' + (it.glyph || I(it.icon, 22)) + '<span>' + esc(it.label) + '</span></button>';
    return '<button class="lw-bb' + on + '" data-lw-run="' + it.id + '" title="' + title + '">' + (it.glyph || I(it.icon, 24)) + '<span>' + esc(it.label) + '</span></button>';
  }
  function safeOn(it){ try { return !!it.on(); } catch (e) { return false; } }

  function renderToolbar(sess){
    if (!sess.mod || sess.closed) return;
    var root = sess.root, tabs = allTabs(sess);
    sess.items = {};
    if (!sess.tab || !tabs.some(function(t){ return t.name === sess.tab; })) sess.tab = sess.mod.defaultTab || tabs[1].name;
    var tabsEl = root.querySelector('[data-tabs]');
    tabsEl.innerHTML = tabs.map(function(t){ return '<button class="lw-tab' + (t.name === sess.tab ? ' on' : '') + '" data-tab="' + esc(t.name) + '">' + esc(t.name) + '</button>'; }).join('') +
      '<span class="lw-sp"></span>' + (typeof callClaudeChat === 'function' ? '<button class="lw-tabx ai" data-ai>' + I('ai', 17) + ' Ask Festus</button>' : '') + '<button class="lw-tabx" data-search>' + I('find', 17) + ' Search tools</button>';
    tabsEl.querySelectorAll('[data-tab]').forEach(function(b){ b.onclick = function(){ sess.tab = b.dataset.tab; renderToolbar(sess); }; });
    var ai = tabsEl.querySelector('[data-ai]'); if (ai) ai.onclick = function(){ openAI(sess); };
    tabsEl.querySelector('[data-search]').onclick = function(e){ searchTools(sess, e.currentTarget); };
    var tab = tabs.find(function(t){ return t.name === sess.tab; });
    root.querySelector('[data-rib]').innerHTML = tab.groups.map(function(g){
      var inner;
      if (g.rows) inner = '<div class="lw-row2">' + g.rows.map(function(r){ return '<div>' + r.map(function(it){ return itemHTML(it, sess, 'small'); }).join('') + '</div>'; }).join('') + '</div>';
      else if (g.small) inner = '<div class="lw-sm">' + g.items.map(function(it){ return itemHTML(it, sess, 'small'); }).join('') + '</div>';
      else inner = g.items.map(function(it){ return itemHTML(it, sess, it.small ? 'small' : 'big'); }).join('');
      return '<div class="lw-grp"><div class="lw-gb">' + inner + '</div><div class="lw-gn">' + esc(g.name) + '</div></div>';
    }).join('');
    // register every tool in every tab, so search and the phone sheet can run them
    tabs.forEach(function(t){ t.groups.forEach(function(g){ (g.items || []).concat.apply(g.items || [], g.rows || []).forEach(function(it){ sess.items[it.id] = sess.items[it.id] || it; if (it.children) it.children().forEach(function(c){ sess.items[c.id] = c; }); }); }); });
    var q = root.querySelector('[data-quick]');
    var quick = sess.mod.quick ? sess.mod.quick() : [];
    q.innerHTML = '<div class="lw-qs">' + quick.map(function(it){ return itemHTML(it, sess, 'small'); }).join('') + '</div><button class="lw-more" data-tools>' + I('plus', 16, 2.2) + ' Tools</button>';
    q.querySelector('[data-tools]').onclick = function(){ openToolsSheet(sess); };
    setStatus(sess);
  }
  LW.rebuildToolbar = function(){ if (S) renderToolbar(S); };

  function refreshToolbar(sess){
    if (!sess || sess.closed) return;
    document.querySelectorAll('[data-lw-run]').forEach(function(b){ var it = sess.items[b.dataset.lwRun]; if (it && it.on) b.classList.toggle('on', safeOn(it)); });
    document.querySelectorAll('[data-lw-set]').forEach(function(s){ var it = sess.items[s.dataset.lwSet]; if (it && it.value && document.activeElement !== s) { var v = it.value(); if (v != null && s.value !== String(v)) s.value = String(v); } });
    document.querySelectorAll('[data-lw-font]').forEach(function(b){ var it = sess.items[b.dataset.lwFont]; if (!it) return; var v = it.value ? it.value() : '', e = fontEntry(v); var nm = v ? (e ? e.n : fontFirst(v)) : (it.themeLabel || 'Default'); var sp = b.querySelector('span'); if (sp && sp.textContent !== nm) sp.textContent = nm; b.style.fontFamily = v || ''; if (v) LW.loadFont(v); });
    if (sess.mod.refreshExtra) sess.mod.refreshExtra();
  }
  LW.refresh = function(){ if (S) refreshToolbar(S); };

  // Phone: every tool in a pull-up sheet with the same tabs as the desktop ribbon
  function openToolsSheet(sess, tabName){
    var tabs = allTabs(sess);
    var cur = tabName || (sess.sheetTab && tabs.some(function(t){ return t.name === sess.sheetTab; }) ? sess.sheetTab : tabs[1].name);
    sess.sheetTab = cur;
    var s = sheet({ title: 'Tools', html: '' });
    var draw = function(){
      var tab = tabs.find(function(t){ return t.name === cur; });
      s.body.innerHTML = '<div class="lw-seg">' + tabs.map(function(t){ return '<button class="' + (t.name === cur ? 'on' : '') + '" data-t="' + esc(t.name) + '">' + esc(t.name) + '</button>'; }).join('') + '</div>' +
        tab.groups.map(function(g){
          var all = g.rows ? [].concat.apply([], g.rows) : g.items;
          var selects = all.filter(function(it){ return it.kind === 'select'; });
          var htmls = all.filter(function(it){ return it.kind === 'html' && it.mobileHtml; });
          var plain = all.filter(function(it){ return it.kind !== 'select' && it.kind !== 'html'; });
          var mixed = plain.some(function(it){ return it.small; });
          var smalls = plain.filter(function(it){ return (g.small || g.rows || mixed) && !it.tile; });
          var bigs = plain.filter(function(it){ return smalls.indexOf(it) < 0; });
          return '<div class="lw-sec">' + esc(g.name) + '</div>' +
            (selects.length ? '<div class="lw-chips sel" style="margin-bottom:6px">' + selects.map(function(it){ return itemHTML(it, sess); }).join('') + '</div>' : '') +
            htmls.map(function(it){ sess.items[it.id] = it; return it.mobileHtml(); }).join('') +
            (smalls.length ? '<div class="lw-chips" style="margin-bottom:6px">' + smalls.map(function(it){ return itemHTML(it, sess, 'small'); }).join('') + '</div>' : '') +
            (bigs.length ? '<div class="lw-g4">' + bigs.map(function(it){ return itemHTML(it, sess, 'tile'); }).join('') + '</div>' : '');
        }).join('');
      s.body.querySelectorAll('[data-t]').forEach(function(b){ b.onclick = function(){ cur = sess.sheetTab = b.dataset.t; draw(); }; });
    };
    draw();
    s.el.addEventListener('click', function(e){
      var b = e.target.closest('[data-lw-run]'); if (!b) return;
      var it = sess.items[b.dataset.lwRun]; if (!it) return;
      var keep = it.keepOpen;
      if (!keep) s.close();
      setTimeout(function(){ try { it.run(b, e); } catch (err) { console.warn(err); } refreshToolbar(sess); if (keep) b.classList.toggle('on', it.on ? safeOn(it) : false); }, keep ? 0 : 40);
    });
    s.el.addEventListener('change', function(e){ var x = e.target.closest('[data-lw-set]'); if (!x) return; var it = sess.items[x.dataset.lwSet]; if (it && it.set) it.set(x.value); });
    s.el.addEventListener('mousedown', function(e){ if (e.target.closest('[data-lw-run]')) e.preventDefault(); });
  }
  LW.openTools = function(tab){ if (S) openToolsSheet(S, tab); };

  function searchTools(sess, anchor){
    var all = [];
    allTabs(sess).forEach(function(t){ t.groups.forEach(function(g){ var its = g.rows ? [].concat.apply([], g.rows) : g.items; its.forEach(function(it){ if (it.kind !== 'select' && it.kind !== 'html' && it.label) all.push({ it: it, tab: t.name }); }); }); });
    var s = sheet({ title: 'Search tools', html: '<label class="lw-field"><input data-q placeholder="Try chart, footnote or merge"></label><div class="lw-list" data-r></div>' });
    var inp = s.body.querySelector('[data-q]'), box = s.body.querySelector('[data-r]');
    var draw = function(){
      var q = inp.value.trim().toLowerCase();
      var hits = all.filter(function(x){ return !q || (x.it.label + ' ' + (x.it.title || '') + ' ' + x.tab).toLowerCase().indexOf(q) >= 0; }).slice(0, 30);
      box.innerHTML = hits.map(function(x, i){ return '<button class="lw-li" data-i="' + i + '"><span class="lw-li-ic">' + (x.it.glyph || I(x.it.icon, 20)) + '</span><span style="flex:1">' + esc(x.it.label) + '<small>' + esc(x.tab) + '</small></span></button>'; }).join('') || '<div class="lw-empty">No tools match that</div>';
      box.querySelectorAll('[data-i]').forEach(function(b){ b.onclick = function(){ var it = hits[+b.dataset.i].it; s.close(); setTimeout(function(){ it.run(b); refreshToolbar(sess); }, 30); }; });
    };
    inp.oninput = draw; draw(); setTimeout(function(){ inp.focus(); }, 80);
  }

  /* ---------------- people and status ---------------- */
  function renderPeople(sess){
    if (sess.closed) return;
    var seen = {}, list = [];
    sess.aw.getStates().forEach(function(st, cid){ var u = st && st.user; if (!u || !u.uid) return; if (seen[u.uid]) return; seen[u.uid] = 1; list.push({ uid: u.uid, name: u.name, color: u.color, photo: u.photo, me: u.uid === sess.me.uid, clientId: cid }); });
    list.sort(function(a, b){ return (a.me ? 1 : 0) - (b.me ? 1 : 0); });
    sess.people = list;
    var html = list.slice(0, 6).map(function(p){ return avHTML(p); }).join('');
    sess.root.querySelectorAll('[data-people]').forEach(function(el){ el.innerHTML = html; });
    setStatus(sess);
    if (sess.mod && sess.mod.peopleChanged) sess.mod.peopleChanged(list);
  }
  function setStatus(sess){
    if (!sess || sess.closed || !sess.root) return;
    var el = sess.root.querySelector('[data-status]'); if (!el) return;
    var n = Math.max(1, sess.people.length);
    var who = n === 1 ? 'Just you here' : n + ' people here';
    var saved;
    if (!sess.online && sess.pend.length) saved = "you're offline, your changes will save when you're back";
    else if (sess.pend.length || sess.inflight) saved = 'saving';
    else saved = 'all changes saved';
    el.textContent = who + ', ' + saved;
    el.classList.toggle('lw-off', !sess.online && !!sess.pend.length);
    var sb2 = sess.root.querySelector('[data-sbar]');
    if (sb2) { var left = '', right = ''; try { if (!sess.opening && sess.mod) { left = sess.mod.statusbar ? sess.mod.statusbar() : ''; right = sess.mod.statusRight ? sess.mod.statusRight() : ''; } } catch (e) {} sb2.innerHTML = left + '<span style="color:' + (sess.pend.length ? 'var(--lw-sub)' : '#16a34a') + '">' + (sess.pend.length ? 'Saving' : 'Saved') + '</span>' + (right ? '<span class="lw-push">' + right + '</span>' : ''); }
  }
  LW.setStatus = function(){ if (S) setStatus(S); };

  /* ---------------- file actions ---------------- */
  // Not named yet: it still has the name it was made with
  function unnamed(f){ return !!f && (f.title === 'Untitled ' + KIND[f.kind].noun || f.fresh === f.title); }
  // A template puts its name on the cover or the first slide. Naming the file fills that in too, unless somebody has already changed it.
  function retitle(sess, old, v){
    if (!old || !sess.ydoc) return;
    if (sess.file.kind === 'doc') { var tx = sess.ydoc.getText('quill'), s = tx.toString(); var at = ('\n' + s.slice(0, 600)).indexOf('\n' + old + '\n'); if (at >= 0) sess.ydoc.transact(function(){ tx.insert(at + old.length, v); tx.delete(at, old.length); }); }
    else if (sess.file.kind === 'slides') { var id = sess.ydoc.getArray('slides').get(0), em = id && sess.ydoc.getMap('el:' + id); if (em) em.forEach(function(e, k){ if (e && e.role === 'title' && e.html === esc(old)) em.set(k, Object.assign({}, e, { html: esc(v) })); }); }
  }
  async function setTitle(sess, v){
    v = String(v).trim().slice(0, 120); if (!v) return;
    var old = sess.file.title; sess.file.title = v;
    sess.root.querySelectorAll('[data-title]').forEach(function(t){ t.textContent = v; t.classList.remove('un'); });
    try { retitle(sess, old, v); } catch (e) { console.warn('retitle', e); }
    send(sess, 'meta', { title: v });
    var r = await sb().from('live_files').update({ title: v }).eq('id', sess.file.id);
    if (r.error) toast("The new name didn't save");
    LW.logChange('rename', 'renamed it to "' + v + '"', null, 1);
    if (!r.error) LW.forgetCard(sess.file.id);
    delete listCache[sess.file.convo_id];
  }
  async function renameFile(sess){ if (!LW.can('edit')) { LW.noEdit(); return; } var v = await LW.form('Rename', [{ name: 't', label: 'Name', value: sess.file.title }], 'Save'); if (v && v.t.trim()) setTitle(sess, v.t); }
  async function copyFile(sess){
    var f = await LW.create(sess.file.convo_id, sess.file.kind, ('Copy of ' + sess.file.title).slice(0, 120), sess.Y.encodeStateAsUpdate(sess.ydoc));
    if (f) { toast('Copy made'); LW.openFile(f.id, f); }
  }
  async function deleteFile(sess){
    var ok = await LW.confirm('Delete this ' + KIND[sess.file.kind].noun + '?', 'It will be removed for everyone in the chat. This can\'t be undone.', 'Delete', true);
    if (!ok) return;
    var r = await sb().from('live_files').update({ trashed: true }).eq('id', sess.file.id);
    if (r.error) { toast("It couldn't be deleted"); return; }
    toast('Deleted'); LW.closeFile();
  }
  function chatList(skip){
    var list = [];
    try { Object.keys(convoMeta).forEach(function(id){ var m = convoMeta[id]; if (!m || (skip && skip.indexOf(id) >= 0) || m.isMeeting) return; list.push({ id: id, name: (typeof convoDisplayName === 'function' ? convoDisplayName(m) : m.name) || 'Chat', group: m.icon === 'users', t: m.lastTime || m.time || 0 }); }); } catch (e) {}
    list.sort(function(a, b){ return (b.t || 0) - (a.t || 0); });
    return list;
  }
  LW.chatName = function(id){ try { var m = convoMeta[id]; return m ? ((typeof convoDisplayName === 'function' ? convoDisplayName(m) : m.name) || 'Chat') : 'Another chat'; } catch (e) { return 'Another chat'; } };
  // Gives another chat access to the same live file (not a copy). Quiet when it is already shared there.
  LW.shareTo = async function(fileId, convoId, role){
    var me = await ensureMe(); if (!me || !fileId || !convoId) return false;
    var c = sb();
    var f = await c.from('live_files').select('convo_id').eq('id', fileId).maybeSingle();
    if (f.data && f.data.convo_id === convoId) return true;
    var r = await c.from('live_file_shares').upsert({ file_id: fileId, convo_id: convoId, shared_by: me, role: role || 'edit' }, { onConflict: 'file_id,convo_id', ignoreDuplicates: !role });
    if (r.error && !/duplicate/i.test(r.error.message || '')) { console.warn('share', r.error); return false; }
    delete listCache[convoId];
    return true;
  };
  // Pick a chat and an access level, then the card goes into that chat
  LW.shareSheet = async function(file){
    var list = chatList([file.convo_id]);
    if (!list.length) { toast('No other chats yet'); return; }
    var role = 'edit';
    var s = sheet({ title: 'Share to another chat', html:
      '<div style="font-size:12.5px;color:var(--lw-sub);margin:0 4px 10px">They get the same live file, not a copy. Changes show for everyone.</div>' +
      '<div class="lw-sec" style="margin-top:0">People in that chat can</div><div class="lw-rolepick">' + ['edit', 'comment', 'view'].map(function(r){ return '<button type="button" data-r="' + r + '"' + (r === role ? ' class="on"' : '') + '>' + ({ edit: 'Edit', comment: 'Comment', view: 'View' }[r]) + '</button>'; }).join('') + '</div>' +
      '<label class="cw-sic-search" style="margin-top:12px">' + I('find', 18) + '<input data-q class="bg-transparent" placeholder="Search chats" autocomplete="off"></label>' +
      '<div class="cw-sic-list" data-l></div>' });
    // the same picture or initials as "Send in a chat"
    var av = function(c){
      var cm = (typeof convoMeta !== 'undefined' && convoMeta[c.id]) || {};
      if (cm.photo) return '<span class="cw-sic-av"><img src="' + esc(cm.photo) + '" alt=""></span>';
      if (c.group || cm.icon === 'users') return '<span class="cw-sic-av">' + (typeof membersOutlineIcon === 'function' ? String(membersOutlineIcon('')).replace('<svg', '<svg width="22" height="22"') : I('users', 20)) + '</span>';
      var parts = String(c.name || '?').trim().split(/\s+/);
      return '<span class="cw-sic-av cw-sic-in">' + esc(((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()) + '</span>';
    };
    var paint = function(q){
      q = (q || '').toLowerCase();
      var rows = list.filter(function(c){ return !q || c.name.toLowerCase().indexOf(q) >= 0; }).slice(0, 80);
      s.body.querySelector('[data-l]').innerHTML = rows.map(function(c){ return '<button class="cw-sic-row" data-id="' + esc(c.id) + '">' + av(c) + '<span class="cw-sic-nm">' + esc(c.name) + '</span></button>'; }).join('') || '<div style="padding:18px 6px;color:var(--lw-sub);font-size:14px">No chats found</div>';
      s.body.querySelectorAll('[data-id]').forEach(function(b){ b.onclick = async function(){
        var c = list.find(function(x){ return x.id === b.dataset.id; }); s.close();
        var ok = await LW.shareTo(file.id, c.id, role);
        if (!ok) { toast("It couldn't be shared to that chat"); return; }
        var sent = await LW.postCard(c.id, file);
        toast(sent ? 'Shared to ' + c.name : 'Shared. The message will send when you are back online');
      }; });
    };
    s.body.querySelectorAll('[data-r]').forEach(function(b){ b.onclick = function(){ role = b.dataset.r; s.body.querySelectorAll('[data-r]').forEach(function(x){ x.classList.toggle('on', x === b); }); }; });
    s.body.querySelector('[data-q]').oninput = function(e){ paint(e.target.value); };
    paint('');
    s.el && s.el.classList.add('cw-sic-sheet');
  };
  async function shareElsewhere(sess){ if (!LW.can('edit')) { toast('Only people who can edit can share this file'); return; } LW.shareSheet(sess.file); }
  // Share straight from the card in a chat, without opening the file
  LW.shareFromCard = async function(fileId){
    var c = sb(); if (!c) return;
    var r = await c.from('live_files').select('id,convo_id,kind,title').eq('id', fileId).maybeSingle();
    if (!r.data) { toast("This file can't be shared"); return; }
    var role = await c.rpc('live_file_role', { fid: fileId });
    if (role && role.data && role.data !== 'edit') { toast('Only people who can edit can share this file'); return; }
    LW.shareSheet(r.data);
  };
  // Who has access: the chat it was made in, plus every chat it was shared to
  LW.openAccess = async function(file){
    var c = sb(); var me = await ensureMe();
    var s = sheet({ title: 'Who has access', html: '<div class="lw-load" style="padding:20px"><span class="lw-spin"></span></div>' });
    var paint = async function(){
      var f = await c.from('live_files').select('id,convo_id,base_role,created_by').eq('id', file.id).maybeSingle();
      var sh = await c.from('live_file_shares').select('convo_id,role,shared_by').eq('file_id', file.id);
      if (!f.data) { s.body.innerHTML = '<div class="lw-empty">This file is gone</div>'; return; }
      var owner = f.data.created_by === me;
      var row = function(name, sub, role, key, canChange, canRemove){
        return '<div class="lw-acc"><span class="lw-li-ic">' + I('users', 20) + '</span><span style="flex:1;min-width:0"><b>' + esc(name) + '</b><small>' + esc(sub) + '</small></span>' +
          (canChange ? '<select data-k="' + esc(key) + '">' + ['edit', 'comment', 'view'].map(function(r){ return '<option value="' + r + '"' + (r === role ? ' selected' : '') + '>' + LW.ROLE_LABEL[r] + '</option>'; }).join('') + '</select>' : '<span class="lw-acc-r">' + LW.ROLE_LABEL[role] + '</span>') +
          (canRemove ? '<button class="lw-acc-x" data-x="' + esc(key) + '" aria-label="Remove access">' + I('x', 18) + '</button>' : '') + '</div>';
      };
      s.body.innerHTML = '<div style="font-size:12.5px;color:var(--lw-sub);margin:0 4px 10px">Whoever made the file can always edit it.</div>' +
        row(LW.chatName(f.data.convo_id), 'Where it was made', f.data.base_role, 'base', owner, false) +
        (sh.data || []).map(function(x){ var mine = owner || x.shared_by === me; return row(LW.chatName(x.convo_id), 'Shared to this chat', x.role, x.convo_id, mine, mine); }).join('');
      s.body.querySelectorAll('select[data-k]').forEach(function(sel){ sel.onchange = async function(){
        var k = sel.dataset.k, r;
        if (k === 'base') r = await c.from('live_files').update({ base_role: sel.value }).eq('id', file.id);
        else r = await c.from('live_file_shares').update({ role: sel.value }).eq('file_id', file.id).eq('convo_id', k);
        toast(r.error ? "That couldn't be changed" : 'Updated');
      }; });
      s.body.querySelectorAll('[data-x]').forEach(function(b){ b.onclick = async function(){
        if (!(await LW.confirm('Remove access?', 'People in ' + LW.chatName(b.dataset.x) + ' will no longer be able to open this file.', 'Remove'))) return;
        var r = await c.from('live_file_shares').delete().eq('file_id', file.id).eq('convo_id', b.dataset.x);
        if (r.error) toast("That couldn't be removed"); else { delete listCache[b.dataset.x]; paint(); }
      }; });
    };
    paint();
  };
  function shareMenu(sess, anchor){
    LW.menu(Object.assign(anchor, { title: 'Share' }), [
      { icon: 'share', label: 'Share in this chat', run: function(){ LW.postCard(sess.file.convo_id, sess.file).then(function(ok){ toast(ok ? 'Shared in the chat' : 'It will send when you are back online'); }); } },
      { icon: 'users', label: 'Share to another chat', run: function(){ shareElsewhere(sess); } },
      { icon: 'lock', label: 'Who has access', run: function(){ LW.openAccess(sess.file); } },
      { icon: 'send', label: 'Send a copy to the chat as a file', run: function(){ sendCopyToChat(sess); } },
      { icon: 'download', label: 'Download', run: function(){ exportMenu(sess, anchor); } }
    ].concat(navigator.share ? [{ icon: 'share', label: 'Share to another app', run: function(){ shareOut(sess); } }] : []));
  }
  function exportMenu(sess, anchor){
    var xs = sess.mod.exports ? sess.mod.exports() : [];
    LW.menu(Object.assign(anchor, { title: 'Export and download' }), xs.map(function(x){ return { icon: x.icon || 'download', label: x.label, sub: x.sub, run: function(){ runExport(sess, x); } }; }).concat(['-', { icon: 'send', label: 'Send a copy to the chat', run: function(){ sendCopyToChat(sess); } }]));
  }
  function moreMenu(sess, anchor){
    var del = sess.file.created_by === sess.me.uid;
    var items = [
      { icon: 'download', label: 'Export and download', run: function(){ exportMenu(sess, anchor); } },
      { icon: 'hist', label: 'Changes and who did what', run: function(){ openChanges(sess); } },
      { icon: 'stats', label: 'Contribution report', run: function(){ LW.more().then(function(){ LW.openReport(sess); }); } },
      { icon: 'timer', label: 'Due date and reminders', run: function(){ LW.more().then(function(){ LW.dueSheet(sess); }); } },
      { icon: 'lock', label: 'Who has access', run: function(){ LW.openAccess(sess.file); } },
      { icon: 'restore', label: 'Earlier versions', run: function(){ openVersions(sess); } },
      { icon: 'save', label: 'Save a version', run: function(){ sess.items['f-ver'] && sess.items['f-ver'].run(); } }
    ];
    if (typeof callClaudeChat === 'function') items.push({ icon: 'ai', label: 'Ask Festus', run: function(){ openAI(sess); } });
    items.push({ icon: 'pen', label: 'Rename', run: function(){ renameFile(sess); } }, { icon: 'copy', label: 'Make a copy', run: function(){ copyFile(sess); } }, { icon: 'find', label: 'Search tools', run: function(){ searchTools(sess); } });
    if (del) items.push({ icon: 'trash', label: 'Delete', danger: true, run: function(){ deleteFile(sess); } });
    LW.menu(Object.assign(anchor, { title: sess.file.title }), items);
  }
  async function runExport(sess, x){
    try {
      toast(x.busy || 'Preparing your file');
      var out = await x.run();
      if (out && out.blob) LW.download(out.blob, out.name);
    } catch (e) { console.warn('export', e); toast("The export didn't work. Try again."); }
  }
  async function pickExport(sess, title){
    var xs = (sess.mod.exports ? sess.mod.exports() : []).filter(function(x){ return !x.printOnly; });
    if (xs.length === 1) return xs[0];
    return new Promise(function(res){
      var done = false;
      var s = sheet({ title: title, html: '<div class="lw-list">' + xs.map(function(x, i){ return '<button class="lw-li" data-i="' + i + '"><span class="lw-li-ic">' + I(x.icon || 'download', 20) + '</span><span style="flex:1">' + esc(x.label) + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</span></button>'; }).join('') + '</div>', onClose: function(){ if (!done) res(null); } });
      s.body.querySelectorAll('[data-i]').forEach(function(b){ b.onclick = function(){ done = true; s.close(); res(xs[+b.dataset.i]); }; });
    });
  }
  async function sendCopyToChat(sess){
    var x = await pickExport(sess, 'Send a copy as'); if (!x) return;
    try {
      toast('Preparing your file');
      var out = await x.run(); if (!out || !out.blob) return;
      var meta = convoMeta[sess.file.convo_id];
      var url = await LW.upload(new File([out.blob], out.name, { type: out.blob.type }), sess.file.convo_id);
      var att = [{ url: url, name: out.name, type: out.blob.type || 'application/octet-stream', size: out.blob.size }];
      var localId = 'lm_' + Date.now().toString(36) + uid8();
      var msg = { from: 'me', text: '', attachments: att, time: Date.now(), read: false, localId: localId };
      (conversationMessages[sess.file.convo_id] = conversationMessages[sess.file.convo_id] || []).push(msg);
      try { queueSaveUserState(); refreshConvoLogIfOpen(sess.file.convo_id); updateConvoPreview(sess.file.convo_id, out.name); } catch (e) {}
      if (meta && meta.otherUserId) await sendMessageRemote(sess.file.convo_id, meta.otherUserId, '', null, null, att, localId);
      else if (meta && Array.isArray(meta.members)) await Promise.all(meta.members.filter(function(m){ return !m.mine && m.otherUserId; }).map(function(m){ return sendMessageRemote(sess.file.convo_id, m.otherUserId, '', null, null, att, localId); }));
      toast('Sent to the chat');
    } catch (e) { console.warn(e); toast("It couldn't be sent. Try again."); }
  }
  async function shareOut(sess){
    var x = await pickExport(sess, 'Share as'); if (!x) return;
    try {
      var out = await x.run(); if (!out || !out.blob) return;
      var f = new File([out.blob], out.name, { type: out.blob.type });
      if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: sess.file.title });
      else LW.download(out.blob, out.name);
    } catch (e) { if (e && e.name !== 'AbortError') toast("Sharing didn't work here, so it was downloaded instead"); }
  }

  /* ---------------- changes, contribution and versions ---------------- */
  async function openChanges(sess){
    var s = sheet({ title: 'Changes', wide: 620, html: '<div class="lw-load" style="padding:30px"><span class="lw-spin"></span></div>' });
    var c = sb();
    var r = await c.from('live_file_changes').select('user_id,user_name,summary,detail,weight,created_at').eq('file_id', sess.file.id).order('created_at', { ascending: false }).limit(300);
    var rows = r.data || [];
    var tot = {}, names = {};
    rows.forEach(function(x){ tot[x.user_id] = (tot[x.user_id] || 0) + (x.weight || 1); names[x.user_id] = x.user_name || 'Someone'; });
    Object.keys(sess.changeBuf || {}).forEach(function(k){ tot[sess.me.uid] = (tot[sess.me.uid] || 0) + sess.changeBuf[k].weight; names[sess.me.uid] = sess.me.name; });
    var people = Object.keys(tot).sort(function(a, b){ return tot[b] - tot[a]; });
    var sum = people.reduce(function(a, k){ return a + tot[k]; }, 0) || 1;
    var filter = null;
    var nm = function(id){ return id === sess.me.uid ? 'You' : (names[id] || 'Someone').split(' ')[0]; };
    var draw = function(){
      var list = rows.filter(function(x){ return !filter || x.user_id === filter; });
      s.body.innerHTML =
        '<div style="margin:0 4px 10px"><div class="lw-g" style="font-size:16px;color:var(--lw-ink)">' + esc(sess.file.title) + '</div><div style="font-size:12px;color:var(--lw-sub)">' + rows.length + (rows.length === 1 ? ' change' : ' changes') + ' by ' + people.length + (people.length === 1 ? ' person' : ' people') + '</div></div>' +
        '<div class="lw-pills" style="margin-bottom:6px"><button class="lw-pill' + (!filter ? ' on' : '') + '" data-f="">Everyone</button>' + people.map(function(id){ return '<button class="lw-pill' + (filter === id ? ' on' : '') + '" data-f="' + id + '">' + esc(nm(id)) + '</button>'; }).join('') + '</div>' +
        (list.length ? list.map(function(x){ return '<div class="lw-act">' + avHTML({ uid: x.user_id, name: x.user_name }) + '<div style="flex:1;min-width:0"><b>' + esc(x.user_id === sess.me.uid ? 'You' : (x.user_name || 'Someone')) + '</b> ' + esc(x.summary) + '<small>' + esc(ago(x.created_at)) + '</small>' + (x.detail ? '<div class="lw-bx">' + esc(x.detail) + '</div>' : '') + '</div></div>'; }).join('') : '<div class="lw-empty">No changes yet</div>') +
        (people.length ? '<div class="lw-card" style="margin-top:14px"><div class="lw-g" style="font-size:15px;color:var(--lw-ink)">Contribution</div><div class="lw-contrib">' + people.map(function(id){ return '<i style="width:' + (tot[id] / sum * 100).toFixed(1) + '%;background:' + colorFor(id) + '"></i>'; }).join('') + '</div><div style="display:flex;flex-wrap:wrap;gap:6px 16px;font-size:11.5px;color:var(--lw-sub)">' + people.map(function(id){ return '<span>' + esc(nm(id)) + ' ' + Math.round(tot[id] / sum * 100) + '%</span>'; }).join('') + '</div><div style="font-size:11px;color:var(--lw-mute);margin-top:8px">Useful for lecturers who want to see who did the work</div></div>' : '') +
        '<div class="lw-actions" style="justify-content:flex-start"><button class="lw-btn o" data-ver>' + I('restore', 16) + ' Restore an earlier version</button></div>';
      s.body.querySelectorAll('[data-f]').forEach(function(b){ b.onclick = function(){ filter = b.dataset.f || null; draw(); }; });
      s.body.querySelector('[data-ver]').onclick = function(){ s.close(); openVersions(sess); };
    };
    draw();
  }
  LW.openChanges = function(){ if (S) openChanges(S); };

  async function openVersions(sess){
    var s = sheet({ title: 'Earlier versions', html: '<div class="lw-load" style="padding:30px"><span class="lw-spin"></span></div>' });
    var r = await sb().from('live_file_versions').select('id,label,created_by_name,created_at').eq('file_id', sess.file.id).order('created_at', { ascending: false }).limit(60);
    var rows = r.data || [];
    s.body.innerHTML = '<div style="font-size:12.5px;color:var(--lw-sub);margin:0 4px 8px">Versions save on their own while people work. Restoring one changes the file for everyone, and the current one is kept as a version first.</div>' +
      (rows.length ? '<div class="lw-list">' + rows.map(function(v, i){ return '<button class="lw-li" data-i="' + i + '"><span class="lw-li-ic">' + I('hist', 20) + '</span><span style="flex:1">' + esc(v.label || when(v.created_at)) + '<small>' + esc((v.label ? when(v.created_at) + ', ' : '') + 'saved by ' + (v.created_by_name || 'someone')) + '</small></span><span class="lw-pill">Restore</span></button>'; }).join('') + '</div>' : '<div class="lw-empty">No versions yet. One saves on its own once people start editing.</div>');
    s.body.querySelectorAll('[data-i]').forEach(function(b){ b.onclick = async function(){
      var v = rows[+b.dataset.i];
      var ok = await LW.confirm('Restore this version?', 'The file will go back to how it was ' + (v.label ? '(' + v.label + ') ' : '') + 'on ' + when(v.created_at) + ' for everyone.', 'Restore');
      if (!ok) return;
      s.close();
      var full = await sb().from('live_file_versions').select('body').eq('id', v.id).single();
      if (full.error) { toast("That version couldn't be loaded"); return; }
      await saveVersion(sess, 'Before restoring');
      try { sess.mod.fromJSON(full.data.body); } catch (e) { console.warn(e); toast("That version couldn't be restored"); return; }
      LW.logChange('restore', 'restored the version from ' + when(v.created_at), v.label || null, 5);
      toast('Version restored');
    }; });
  }
  LW.openVersions = function(){ if (S) openVersions(S); };

  /* ---------------- Ask Festus ---------------- */
  function openAI(sess){
    if (typeof callClaudeChat !== 'function') return;
    var acts = sess.mod.aiActions ? sess.mod.aiActions() : [];
    var s = sheet({ title: 'Ask Festus', html:
      '<div style="font-size:12.5px;color:var(--lw-sub);margin:0 4px 10px">It reads this ' + KIND[sess.file.kind].noun + (sess.mod.hasSelection && sess.mod.hasSelection() ? ' and the part you selected' : '') + '. Each answer counts as one question.</div>' +
      '<div class="lw-pills" style="flex-wrap:wrap;margin-bottom:10px">' + acts.map(function(a, i){ return '<button class="lw-pill" data-a="' + i + '">' + esc(a.label) + '</button>'; }).join('') + '</div>' +
      '<label class="lw-field"><textarea data-q placeholder="Ask anything about it" style="min-height:64px"></textarea></label>' +
      '<div class="lw-actions" style="margin-top:0"><button class="lw-btn p" data-go>' + I('send', 15) + ' Ask</button></div>' +
      '<div data-out style="display:none;margin-top:12px"><div class="lw-ai-out" data-txt></div><div class="lw-actions"><button class="lw-btn g" data-copy>' + I('copy', 15) + ' Copy</button>' + (sess.mod.aiInsert ? '<button class="lw-btn o" data-ins>' + I('plus', 15) + ' Add to the ' + KIND[sess.file.kind].noun + '</button>' : '') + '</div></div>' });
    var out = s.body.querySelector('[data-out]'), txt = s.body.querySelector('[data-txt]'), go = s.body.querySelector('[data-go]'), last = '', busy = false;
    var ask = async function(prompt, insertHint){
      if (busy || !prompt) return; busy = true; go.disabled = true;
      out.style.display = ''; txt.textContent = 'Thinking';
      var ctx = sess.mod.aiContext ? sess.mod.aiContext() : '';
      var sys = 'You are Festus helping university students work on a shared ' + KIND[sess.file.kind].noun + ' called "' + sess.file.title + '". Be clear and practical. Use plain text without markdown symbols such as #, * or **. ' + (insertHint || '');
      try {
        last = '';
        var full = await callClaudeChat(sys, 'Here is the ' + KIND[sess.file.kind].noun + ':\n\n' + String(ctx).slice(0, 24000) + '\n\nRequest: ' + prompt, { onDelta: function(d){ last += d; txt.textContent = last; } });
        last = full || last; txt.textContent = last;
      } catch (e) { txt.textContent = (e && e.message) || 'Festus is busy right now. Try again in a moment.'; last = ''; }
      busy = false; go.disabled = false;
    };
    s.body.querySelectorAll('[data-a]').forEach(function(b){ b.onclick = function(){ var a = acts[+b.dataset.a]; ask(a.prompt, a.hint); }; });
    go.onclick = function(){ ask(s.body.querySelector('[data-q]').value.trim()); };
    s.body.querySelector('[data-copy]').onclick = function(){ try { navigator.clipboard.writeText(last); toast('Copied'); } catch (e) {} };
    var ins = s.body.querySelector('[data-ins]'); if (ins) ins.onclick = function(){ if (!last) return; sess.mod.aiInsert(last); s.close(); toast('Added'); };
  }
  LW.openAI = function(){ if (S) openAI(S); };

  /* ---------------- shared chart drawing (SVG) for all three editors ---------------- */
  LW.chartSVG = function(spec, w, h, dark){
    // spec: { type: bar|line|pie|scatter|column, labels: [], series: [{name, values:[]}], title }
    w = w || 480; h = h || 280;
    var ink = dark ? '#e6e6e6' : '#374151', grid = dark ? '#333' : '#e5e7eb', sub = dark ? '#9aa3b2' : '#6b7280';
    var cols = ['#1e90ff','#f59e0b','#10b981','#8b5cf6','#ef4444','#14b8a6','#ec4899','#6366f1'];
    var L = spec.labels || [], SR = (spec.series || []).filter(function(s){ return s && s.values && s.values.length; });
    var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style="font-family:Inter,Arial,sans-serif">';
    var top = spec.title ? 30 : 12;
    if (spec.title) out += '<text x="' + (w / 2) + '" y="19" text-anchor="middle" font-size="14" fill="' + ink + '">' + esc(spec.title) + '</text>';
    if (!SR.length) return out + '<text x="' + w / 2 + '" y="' + h / 2 + '" text-anchor="middle" font-size="12" fill="' + sub + '">Add numbers to see the chart</text></svg>';
    var legendH = SR.length > 1 || spec.type === 'pie' ? 22 : 0;
    if (spec.type === 'pie') {
      var vals = SR[0].values.map(function(v){ return Math.max(0, +v || 0); }), tot = vals.reduce(function(a, b){ return a + b; }, 0) || 1;
      var cx = w / 2, cy = top + (h - top - legendH) / 2, r = Math.min(w, h - top - legendH) / 2 - 8, a0 = -Math.PI / 2;
      vals.forEach(function(v, i){
        var a1 = a0 + v / tot * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0;
        if (v / tot >= 0.9999) out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + cols[i % cols.length] + '"/>';
        else out += '<path d="M' + cx + ',' + cy + ' L' + (cx + r * Math.cos(a0)).toFixed(1) + ',' + (cy + r * Math.sin(a0)).toFixed(1) + ' A' + r + ',' + r + ' 0 ' + big + ' 1 ' + (cx + r * Math.cos(a1)).toFixed(1) + ',' + (cy + r * Math.sin(a1)).toFixed(1) + ' Z" fill="' + cols[i % cols.length] + '" stroke="' + (dark ? '#1e1e1e' : '#fff') + '" stroke-width="1.5"/>';
        a0 = a1;
      });
      out += legend(L.map(function(l, i){ return { n: l, c: cols[i % cols.length] }; }));
      return out + '</svg>';
    }
    var all = [].concat.apply([], SR.map(function(s){ return s.values.map(function(v){ return +v || 0; }); }));
    var mn = Math.min(0, Math.min.apply(null, all)), mx = Math.max(0, Math.max.apply(null, all)); if (mx === mn) mx = mn + 1;
    var step = niceStep((mx - mn) / 4); mx = Math.ceil(mx / step) * step; mn = Math.floor(mn / step) * step;
    var lft = 44, rgt = 12, bot = 26 + legendH, pw = w - lft - rgt, ph = h - top - bot;
    var yv = function(v){ return top + ph - (v - mn) / (mx - mn) * ph; };
    for (var g = mn; g <= mx + 1e-9; g += step) { var gy = yv(g); out += '<line x1="' + lft + '" x2="' + (w - rgt) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '" stroke="' + grid + '"/><text x="' + (lft - 6) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="10" fill="' + sub + '">' + fmtTick(g) + '</text>'; }
    var n = Math.max(1, Math.max.apply(null, SR.map(function(s){ return s.values.length; })));
    if (spec.type === 'scatter') {
      var xs = (spec.xvalues || L).map(function(v){ return +v || 0; }), xmn = Math.min.apply(null, xs), xmx = Math.max.apply(null, xs); if (xmx === xmn) xmx = xmn + 1;
      SR.forEach(function(s, si){ s.values.forEach(function(v, i){ var x = lft + (xs[i] - xmn) / (xmx - xmn) * pw; out += '<circle cx="' + x.toFixed(1) + '" cy="' + yv(+v || 0).toFixed(1) + '" r="3.5" fill="' + cols[si % cols.length] + '"/>'; }); });
      if (spec.trend) { var t = spec.trend; out += '<line x1="' + lft + '" y1="' + yv(t.a + t.b * xmn).toFixed(1) + '" x2="' + (lft + pw) + '" y2="' + yv(t.a + t.b * xmx).toFixed(1) + '" stroke="#f59e0b" stroke-width="2"/>'; }
      out += '<text x="' + lft + '" y="' + (h - legendH - 6) + '" font-size="10" fill="' + sub + '">' + fmtTick(xmn) + '</text><text x="' + (w - rgt) + '" y="' + (h - legendH - 6) + '" text-anchor="end" font-size="10" fill="' + sub + '">' + fmtTick(xmx) + '</text>';
    } else {
      var bw = pw / n, z = yv(0);
      var lineMode = spec.type === 'line';
      SR.forEach(function(s, si){
        if (lineMode) {
          out += '<path d="' + s.values.map(function(v, i){ return (i ? 'L' : 'M') + (lft + bw * i + bw / 2).toFixed(1) + ',' + yv(+v || 0).toFixed(1); }).join(' ') + '" fill="none" stroke="' + cols[si % cols.length] + '" stroke-width="2.4" stroke-linejoin="round"/>';
          s.values.forEach(function(v, i){ out += '<circle cx="' + (lft + bw * i + bw / 2).toFixed(1) + '" cy="' + yv(+v || 0).toFixed(1) + '" r="2.8" fill="' + cols[si % cols.length] + '"/>'; });
        } else {
          var gw = bw * 0.72, one = gw / SR.length;
          s.values.forEach(function(v, i){ var y = yv(+v || 0), x = lft + bw * i + (bw - gw) / 2 + one * si; out += '<rect x="' + x.toFixed(1) + '" y="' + Math.min(y, z).toFixed(1) + '" width="' + Math.max(1, one - 2).toFixed(1) + '" height="' + Math.abs(z - y).toFixed(1) + '" rx="3" fill="' + cols[si % cols.length] + '"/>'; });
        }
      });
      var every = Math.ceil(n / Math.max(1, Math.floor(pw / 42)));
      L.forEach(function(l, i){ if (i % every) return; out += '<text x="' + (lft + bw * i + bw / 2).toFixed(1) + '" y="' + (top + ph + 15) + '" text-anchor="middle" font-size="10" fill="' + sub + '">' + esc(String(l).slice(0, 10)) + '</text>'; });
    }
    if (legendH) out += legend(SR.map(function(s, i){ return { n: s.name || ('Series ' + (i + 1)), c: cols[i % cols.length] }; }));
    return out + '</svg>';
    function legend(items){ var x = 10, s2 = ''; items.slice(0, 8).forEach(function(it){ s2 += '<rect x="' + x + '" y="' + (h - 14) + '" width="9" height="9" rx="2" fill="' + it.c + '"/><text x="' + (x + 13) + '" y="' + (h - 6) + '" font-size="10.5" fill="' + sub + '">' + esc(String(it.n).slice(0, 16)) + '</text>'; x += 24 + String(it.n).slice(0, 16).length * 6; }); return s2; }
  };
  function niceStep(x){ if (!(x > 0)) return 1; var p = Math.pow(10, Math.floor(Math.log10(x))), f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  function fmtTick(v){ var a = Math.abs(v); return a >= 1e6 ? (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'm' : a >= 1e4 ? (v / 1e3).toFixed(0) + 'k' : (Math.round(v * 100) / 100).toString(); }
  LW.svgToPng = function(svg, w, h){
    return new Promise(function(res){
      var img = new Image(), url = URL.createObjectURL(new Blob([svg.replace('width="100%" height="100%"', 'width="' + w + '" height="' + h + '"')], { type: 'image/svg+xml' }));
      img.onload = function(){ var c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/png')); };
      img.onerror = function(){ URL.revokeObjectURL(url); res(null); };
      img.src = url;
    });
  };
  // A small editor for chart data, used by the document and slides
  LW.chartDialog = async function(init){
    init = init || {};
    var labels = (init.labels || ['2021','2022','2023','2024']).join(', ');
    var series = (init.series || [{ name: 'Series 1', values: [3, 5, 4, 6] }]).map(function(s){ return s.name + ': ' + s.values.join(', '); }).join('\n');
    var v = await LW.form(init.labels ? 'Edit chart' : 'Insert chart', [
      { name: 'type', label: 'Type', type: 'select', value: init.type || 'bar', options: [['bar','Bars'],['line','Line'],['pie','Pie'],['scatter','Scatter']] },
      { name: 'title', label: 'Title', value: init.title || '' },
      { name: 'labels', label: 'Labels along the bottom, separated by commas', value: labels },
      { name: 'series', label: 'One line per series, as Name: 1, 2, 3', type: 'textarea', value: series }
    ], init.labels ? 'Save' : 'Insert');
    if (!v) return null;
    return { type: v.type, title: v.title.trim(), labels: v.labels.split(',').map(function(x){ return x.trim(); }).filter(Boolean),
      series: v.series.split('\n').map(function(l){ var m = l.split(':'); var name = m.length > 1 ? m.shift().trim() : 'Series'; return { name: name, values: m.join(':').split(',').map(function(x){ return parseFloat(x); }).filter(function(x){ return !isNaN(x); }) }; }).filter(function(s){ return s.values.length; }) };
  };

  // Simple maths typing: x^2, x_1, \alpha, \frac{a}{b}, \sqrt{x}, \sum. Shown as HTML, kept as text.
  var GREEK = { alpha:'α', beta:'β', gamma:'γ', delta:'δ', epsilon:'ε', theta:'θ', lambda:'λ', mu:'μ', pi:'π', rho:'ρ', sigma:'σ', tau:'τ', phi:'φ', chi:'χ', psi:'ψ', omega:'ω', Delta:'Δ', Sigma:'Σ', Pi:'Π', Omega:'Ω', Gamma:'Γ', Theta:'Θ', Lambda:'Λ', Phi:'Φ', infty:'∞', pm:'±', times:'×', div:'÷', cdot:'·', leq:'≤', geq:'≥', neq:'≠', approx:'≈', sum:'∑', prod:'∏', int:'∫', partial:'∂', sqrt:'√', to:'→', rightarrow:'→', leftarrow:'←', in:'∈', hat:'^', bar:'¯', beta0:'β₀', epsilonhat:'ε̂' };
  LW.mathHTML = function(src){
    var s = esc(String(src || ''));
    for (var i = 0; i < 4; i++) {
      s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '<span style="display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;font-size:.9em;line-height:1.1"><span style="border-bottom:1px solid currentColor;padding:0 2px">$1</span><span style="padding:0 2px">$2</span></span>');
      s = s.replace(/\\sqrt\{([^{}]*)\}/g, '√<span style="border-top:1px solid currentColor;padding:0 1px">$1</span>');
      s = s.replace(/\\hat\{([^{}]*)\}/g, '<span style="position:relative">$1<span style="position:absolute;left:0;right:0;top:-.55em;text-align:center;font-size:.8em">^</span></span>');
      s = s.replace(/\\bar\{([^{}]*)\}/g, '<span style="text-decoration:overline">$1</span>');
    }
    s = s.replace(/\\([A-Za-z]+)/g, function(m, w){ return GREEK[w] || m; });
    s = s.replace(/\^\{([^{}]*)\}/g, '<sup>$1</sup>').replace(/_\{([^{}]*)\}/g, '<sub>$1</sub>').replace(/\^([A-Za-z0-9α-ωΑ-Ω+\-*]+)/g, '<sup>$1</sup>').replace(/_([A-Za-z0-9α-ωΑ-Ω]+)/g, '<sub>$1</sub>');
    return '<span style="font-family:\'Cambria Math\',\'Times New Roman\',serif;font-style:italic">' + s + '</span>';
  };
  LW.mathText = function(src){ return String(src || '').replace(/\\([A-Za-z]+)/g, function(m, w){ return GREEK[w] || m; }).replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)').replace(/[{}]/g, ''); };
  LW.equationDialog = async function(init){
    var prev = '<div data-prev style="min-height:46px;border-radius:14px;background:var(--lw-surf);display:flex;align-items:center;justify-content:center;font-size:20px;margin:0 0 12px;padding:8px"></div>';
    var p = LW.form(init ? 'Edit equation' : 'Insert equation', [
      { type: 'note', html: 'Type maths like <b>y = \\beta_0 + \\beta_1x + u</b>, <b>x^2</b>, <b>\\frac{a}{b}</b>, <b>\\sqrt{x}</b> or <b>\\sum</b>.' },
      { name: 'e', label: 'Equation', value: init || '' }
    ], init ? 'Save' : 'Insert', prev);
    setTimeout(function(){
      var sh = document.querySelectorAll('.lw-sheet'); var last = sh[sh.length - 1]; if (!last) return;
      var inp = last.querySelector('input[name=e]'), pv = last.querySelector('[data-prev]');
      var up = function(){ pv.innerHTML = LW.mathHTML(inp.value) || '&nbsp;'; };
      inp.addEventListener('input', up); up();
    }, 30);
    var v = await p; return v && v.e.trim() ? v.e.trim() : null;
  };
})();
