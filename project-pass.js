/* The Project Pass: one payment, one project, 30 days for everyone in it. Hidden while PASS_ON is false (study.js).
   The server decides: project_pass_config, project_passes, pass-verify, paystack-webhook, project-ai. This file only shows it and opens Paystack */
(function(){
  var PJ = window.PJ; if (!PJ || PJ.getPass) return;
  var S = PJ.S, E = PJ.E, toast = PJ.toast, sb = PJ.sb, myId = PJ.myId, DAY = 864e5, CEDI = 'GH\u20b5';
  var on = PJ.passShown = function(){ return !!window.PASS_ON; }, price = function(){ return CEDI + window.PASS_PRICE; };
  var ends = function(){ return S.pass ? Date.parse(S.pass.ends_at) : 0; };
  var active = PJ.passActive = function(){ return ends() > Date.now(); };
  var day = function(t, long){ return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: long ? 'long' : 'short' }).replace('Sept', 'Sep'); };
  var mine = function(){ return !!S.pass && S.pass.paid_by === myId(); };
  var S1 = function(d, s, w){ return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.6) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var TICKET = '<path d="M4 7.500h16a1 1 0 011 1v2.200a1.800 1.800 0 000 3.600v2.200a1 1 0 01-1 1H4a1 1 0 01-1-1v-2.200a1.800 1.800 0 000-3.600V8.500a1 1 0 011-1zM14.500 8v1.500M14.500 11.300v1.500M14.500 14.600v1.500"/>';
  var LOCK = '<rect x="5" y="11" width="14" height="9.500" rx="2.500"/><path d="M8 11V8a4 4 0 018 0v3"/>', TICK = '<path d="M5 12.500l4.500 4.500L19 7.500"/>';

  /* what is still closed: one check and one result are free */
  var locked = PJ.locked = function(k){
    if (!on() || !S.p || active()) return false;
    if (k === 'check') return !!(S.use && S.use.checks > 0);
    if (k === 'data') return PJ.arr(S.data && S.data.result && S.data.result.list).length > 0;
    return true;
  };
  PJ.need = function(k){ if (!locked(k)) return true; PJ.getPass(); return false; };
  PJ.passTag = function(k){ return locked(k) ? '<span class="pj-pl">' + S1(LOCK, 13, 2) + 'Pass</span>' : ''; };

  PJ.loadPass = async function(id){
    if (!on()) return; var c = sb();
    try {
      var o = await Promise.all([c.from('project_passes').select('ends_at,paid_by').eq('project_id', id).limit(1), c.from('project_pass_use').select('checks,free_result').eq('project_id', id).limit(1)]);
      if (o[0].error) throw o[0].error; if (S.p && S.p.id !== id) return;
      S.pass = o[0].data[0] || null; S.use = (o[1].data || [])[0] || null; S.passFor = id;
    } catch (e) { console.warn('pass', e); if (S.passFor !== id) { S.pass = S.use = null; } }
  };

  /* ---------------- the box on the project ---------------- */
  PJ.passBox = function(){
    if (!on() || !S.p) return ''; css(); var n = PJ.team().length, a = active(), left = Math.ceil((ends() - Date.now()) / DAY), sub = !!S.p.submitted_at;
    var box = function(t, s, b, act, soft){ var x = S1(TICKET, 25) + '<span class="tx"><b>' + t + '</b><small>' + s + '</small></span>' + (b ? '<em>' + b + '</em>' : ''); return act ? '<button type="button" class="pj-pq' + (soft ? ' on' : '') + '" data-a="' + act + '">' + x + '</button>' : '<div class="pj-pq on">' + x + '</div>'; };
    if (a && (left > 3 || sub)) { var by = !S.pass.paid_by ? 'Until ' : 'Paid by ' + (mine() ? 'you' : E(PJ.nameOf(S.pass.paid_by)).replace('Someone who left', 'someone who left')) + ', until '; return box('Project Pass is on', by + day(ends()), mine() ? 'Receipt' : '', mine() ? 'passReceipt' : '', true); }
    if (sub) return '';
    if (a) return box(left < 2 ? 'Last day' : left + ' days left', 'Add another month', 'Renew', 'pass');
    if (S.pass) return box('Your pass has ended', 'Your work is still here', 'Renew', 'pass');
    return box('Project Pass', price() + ' a month' + (n > 1 ? ', all ' + n + ' of you' : ''), 'Get it', 'pass');
  };

  /* ---------------- the pull-up sheet (a panel on the computer) ---------------- */
  var sheet = null, busy = false;
  PJ.getPass = function(){
    if (!on() || !S.p || (sheet && !sheet.closed)) return; css(); var n = PJ.team().length, F = PJ.finalYear();
    var G = [['All the results you need', 'Regression, t-test, ANOVA and more'], ['Check your work any time', 'Before your lecturer does'], [F ? 'Defence practice' : 'Practise presenting', 'The questions you are likely to be asked']].concat(F ? [['Your school\u2019s guide', 'Followed in every chapter']] : [], [[F ? 'Supervisor\u2019s corrections' : 'Lecturer\u2019s corrections', 'Turned into a list you can tick off']]);
    sheet = LW.sheet({ title: 'Project Pass', html: '<div class="pj-ps2"><p class="l">' + (n > 1 ? 'One person pays and your whole group gets all of this for a month.' : 'Pay once and use all of this for a month.') + '</p>' + G.map(function(g){ return '<div class="g">' + S1(TICK, 20, 1.8) + '<div><b>' + g[0] + '</b><small>' + g[1] + '</small></div></div>'; }).join('') +
      '<div class="p"><div><b>' + E(S.p.title) + '</b><small>' + (n > 1 ? (n === 2 ? 'For both of you' : 'For all ' + n + ' of you') + ', 30 days' : '30 days') + '</small></div><strong>' + price() + '<small> a month</small></strong></div><button type="button" class="y">Pay ' + price() + '</button><p class="f">Mobile money or card. It never renews by itself.' + (mine() ? '<br><button type="button" class="r">See your last receipt</button>' : '') + '</p></div>' });
    sheet.body.querySelector('.y').onclick = function(){ pay(this); }; var r = sheet.body.querySelector('.r'); if (r) r.onclick = function(){ sheet.close(); receipt(); };
  };
  var shut = function(){ if (sheet && !sheet.closed) sheet.close(); };

  async function pay(b){
    if (busy) return; var p = S.p, email = String((typeof currentUserEmail !== 'undefined' && currentUserEmail) || '').trim(), uid = myId(), label = b.textContent;
    if (!email || !uid) { toast('Please sign in again to pay.'); return; }
    if (navigator.onLine === false) { toast('You are offline. Connect and try again.'); return; }
    var set = function(t){ if (b.isConnected) { b.textContent = t || label; b.disabled = !!t; } }; busy = true; set('Opening');
    /* someone else in the group may have paid a minute ago */
    var had = ends(); await PJ.loadPass(p.id);
    if (ends() > had && active()) { busy = false; shut(); PJ.paint(); toast((mine() ? 'You have' : PJ.nameOf(S.pass.paid_by) + ' has') + ' just paid for it. Everyone can use it.'); return; }
    try { await loadPaystackScript(); } catch (e) { busy = false; set(); toast('The payment page did not open. Check your connection and try again.'); return; }
    var paid = false, ref = 'stitchpass_' + Array.from(crypto.getRandomValues(new Uint8Array(5))).map(function(x){ return x.toString(16).padStart(2, '0'); }).join('');
    var closed = function(pop){
      if (paid) { document.querySelectorAll('iframe[src*="paystack"], iframe[name*="paystack"]').forEach(function(f){ var w = f.parentElement; (w && w !== document.body ? w : f).remove(); }); return; }
      teardownPaystackPopup(pop); busy = false; set();
    };
    try {
      var h = window.PaystackPop.setup({ key: PAYSTACK_PUBLIC_KEY, email: email, amount: window.PASS_PRICE * 100, currency: 'GHS', ref: ref, metadata: { type: 'project_pass', project_id: p.id, user_id: uid },
        callback: function(r){ if (paid) return; paid = true; popModalBackHandler(false); shut(); if (window.payPending) payPending(); verify(p, (r && r.reference) || ref); },
        onClose: function(){ closed(false); } });
      pushModalBackHandler(closed); h.openIframe();
    } catch (e) { console.warn('paystack', e); busy = false; set(); toast('The payment page did not open. Please try again.'); }
  }
  async function verify(p, ref){
    var ok = false, why = '';
    for (var i = 0; i < 4 && !ok; i++) {
      if (i) await new Promise(function(r){ setTimeout(r, 1500 * i); });
      try {
        var r = await fetch(SUPABASE_URL + '/functions/v1/pass-verify', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await getAuthAccessToken(), apikey: SUPABASE_ANON_KEY }, body: JSON.stringify({ reference: ref }) }), j = await r.json();
        if (j.verified) ok = true; else { why = j.error || ''; if (!j.retry) break; }
      } catch (e) { why = 'no connection'; }
    }
    busy = false;
    if (!ok) { console.warn('pass not confirmed', why); if (window.payCloseReceipt) payCloseReceipt(); openAppAlertModal('If the money has left your account, do not pay again. The pass comes on by itself in a few minutes. If it does not, send us this reference: ' + ref, 'Not confirmed yet'); return; }
    if (S.p && S.p.id === p.id) { await PJ.loadPass(p.id); PJ.paint(); }
    await receipt(ref, p.id); announce(p.id);
  }
  async function receipt(ref, id){
    id = id || (S.p && S.p.id); if (!id) return;
    try {
      var q = sb().from('project_pass_payments').select('*').eq('user_id', myId()); q = ref ? q.eq('reference', ref) : q.eq('project_id', id).order('created_at', { ascending: false });
      var r = await q.limit(1); if (r.error || !r.data[0]) throw r.error || new Error('none'); var x = r.data[0];
      payShowPassReceipt({ title: x.project_title, people: PJ.team().length, amount: Number(x.amount) / 100, reference: x.reference, method: x.method, at: Date.parse(x.created_at), until: Date.parse(x.ends_at) });
    } catch (e) { console.warn('pass receipt', e); if (ref) { payCloseReceipt(); toast('Paid. The Project Pass is on.'); } else toast('The receipt did not load. Check your connection.'); }
  }
  /* one line in the group chat, written once by the person who paid, even if they closed the app after paying */
  var told = {};
  async function announce(id){
    if (!S.p || S.p.id !== id) return; var cid = S.p.collab_id, alone = PJ.solo();
    try { var r = await sb().rpc('project_pass_announce', { p_project: id }); if (r.error || !r.data || alone) return; var m = PJ.who(myId()), n = String((m && m.name) || 'Someone').trim().split(/\s+/)[0]; sendGroupSystemEvent(cid, n + ' got the Project Pass. Everyone can use it until ' + day(Date.parse(r.data), true) + '.'); } catch (e) { console.warn('pass line', e); }
  }
  PJ.passOpened = function(){ var id = S.p && S.p.id; if (!on() || !id || !active() || !mine() || told[id]) return; told[id] = 1; announce(id); };
  PJ.on({ pass: function(){ PJ.getPass(); }, passReceipt: function(){ receipt(); } });

  function css(){
    if (document.getElementById('pj-pass-css')) return; var st = document.createElement('style'); st.id = 'pj-pass-css'; var G = 'Gendy,Montserrat,sans-serif';
    st.textContent = '.pj-pq{display:flex;align-items:center;gap:13px;width:100%;box-sizing:border-box;text-align:left;border:1px solid #a9d1fb;background:#f3f9ff;border-radius:20px;corner-shape:squircle;padding:13px 14px;margin:14px 0 12px;font:inherit}.pj-pq>svg{color:#1e90ff;flex:none}.pj-pq .tx{flex:1;min-width:0}.pj-pq b{display:block;font-size:14.5px;font-weight:600;color:#111}.pj-pq small{display:block;font-size:12.5px;color:#55688a;margin-top:2px;line-height:1.35;overflow-wrap:anywhere}.pj-pq em{font:400 14px/1 ' + G + ';background:#1e90ff;color:#fff;padding:10px 14px;border-radius:13px;corner-shape:squircle;flex:none}.pj-pq.on{border-color:rgba(128,140,160,.28);background:none}.pj-pq.on em{background:#f1f2f4;color:#111}' +
      'body.dark-mode .pj-pq{background:#1c1c1e;border-color:#48484c}body.dark-mode .pj-pq.on{background:none}body.dark-mode .pj-pq b{color:#f2f2f2}body.dark-mode .pj-pq small{color:#a9adb5}body.dark-mode .pj-pq>svg{color:#fff}body.dark-mode .pj-pq em{background:#3a3a3d;color:#fff}' +
      '.pj-pl{display:inline-flex;align-items:center;gap:5px;color:#1273d6;border:1px solid #a9d1fb;background:#f3f9ff;border-radius:11px;corner-shape:squircle;padding:6px 10px;font:400 13px/1 ' + G + '}body.dark-mode .pj-pl{color:#fff;background:#1c1c1e;border-color:#48484c}' +
      '.pj-ps2{padding:0 2px}.pj-ps2 .l{font-size:14.5px;line-height:1.5;color:#55688a;margin:0 0 8px}.pj-ps2 .g{display:flex;gap:13px;padding:8px 0;border-top:1px solid rgba(128,140,160,.18)}.pj-ps2 .g svg{color:#1e90ff;flex:none;margin-top:1px}.pj-ps2 .g b{display:block;font-weight:600;font-size:14.5px;color:#111}.pj-ps2 .g small{display:block;font-size:12.5px;color:#64748b;margin-top:1px}.pj-ps2 .p{display:flex;justify-content:space-between;align-items:center;gap:14px;border-top:1px solid rgba(128,140,160,.18);padding:10px 0 9px}.pj-ps2 .p>div{min-width:0}.pj-ps2 .p b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14.5px;font-weight:600;color:#111}.pj-ps2 .p small{font-size:12.5px;color:#64748b}.pj-ps2 .p strong{font-size:23px;font-weight:600;color:#111;white-space:nowrap}.pj-ps2 .p strong small{font-weight:400}' +
      '.pj-ps2 .y{display:block;width:100%;height:50px;border:0;border-radius:17px;corner-shape:squircle;background:#1e90ff;color:#fff;font:400 16px/1 ' + G + '}.pj-ps2 .y:disabled{opacity:.7}.pj-ps2 .f{text-align:center;font-size:12px;color:#64748b;line-height:1.5;margin:8px 0 0}.pj-ps2 .r{padding:10px 16px;margin:-6px 0 -10px;border:0;background:none;color:#1e90ff;font:400 13.5px/1 ' + G + '}' +
      'body.dark-mode .pj-ps2 :is(b,strong,.r){color:#f2f2f2}body.dark-mode .pj-ps2 .g svg{color:#fff}body.dark-mode .pj-ps2 :is(.l,small,.f){color:#a9adb5}body.dark-mode .pj-ps2 .y{background:#3a3a3d}';
    document.head.appendChild(st);
  }
  PJ.passCss = css;
})();
