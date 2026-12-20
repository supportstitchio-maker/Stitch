// =====================================================================
// Subscriptions & Payments: pay once, spend tokens.
// Tabs: Buy tokens, Rewards (tasks, token codes and coupons), History. Receipts open from History and after every payment.
// The balance, coupons and history live on the server (see supabase-tokens.sql):
//   token_overview(), redeem_coupon(p_coupon_id), claim_task(p_task_id), redeem_code(p_code)
// Tokens are added by the paystack-verify function after a successful token_pack payment.
// =====================================================================
(function(){
  // Starts at GH₵20 for 100 tokens (GH₵0.20 per token, Spark). Bigger packs cost less per token.
  // Keep in sync with the token pack list in the paystack-verify function.
  var BASE_RATE = 0.20;
  var PACKS = [
    { id: 'mini',    name: 'Spark',       tokens: 100,  price: 20  },   // 0.20 / token
    { id: 'starter', name: 'Focus',       tokens: 200,  price: 38  },   // 0.19
    { id: 'popular', name: 'Boost',       tokens: 500,  price: 90  },   // 0.18
    { id: 'value',   name: 'Term',        tokens: 1000, price: 170 },   // 0.17
    { id: 'pro',     name: 'Honours',     tokens: 2000, price: 320 },   // 0.16
    { id: 'mega',    name: 'Distinction', tokens: 4000, price: 600 }    // 0.15
  ];
  var CEDI = '\u20b5';
  var S = {
    tab: 'buy', pack: 'starter', busy: false,
    loaded: false, loading: false, missing: false,
    balance: 0, usedWeek: 0, redeemed: 0,
    earned: 0, rw: null, tasks: [], codeInput: '', coupons: [], history: []
  };
  window.payState = S;
  window.PAY_PACKS = PACKS;

  function esc(s){ return (typeof escapeHtml === 'function') ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function num(n){ return Number(n || 0).toLocaleString('en-US'); }
  function money(n){ return 'GH' + CEDI + Number(n || 0).toFixed(2); }
  function packById(id){ for (var i = 0; i < PACKS.length; i++) if (PACKS[i].id === id) return PACKS[i]; return PACKS[1]; }

  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var MONTHS_LONG = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
  function p2(n){ return (n < 10 ? '0' : '') + n; }
  function timeOf(d){ var h = d.getHours(), m = d.getMinutes(); return p2(h % 12 || 12) + ':' + p2(m) + ' ' + (h >= 12 ? 'PM' : 'AM'); }
  function dayShort(d){ return p2(d.getDate()) + ' ' + MONTHS[d.getMonth()]; }
  function dayLong(d){ return p2(d.getDate()) + ' ' + MONTHS[d.getMonth()].toUpperCase() + ' ' + d.getFullYear(); }
  function dateLabel(ms){ var d = new Date(ms); return isNaN(d) ? '' : dayShort(d) + ' \u00b7 ' + timeOf(d); }
  function expiryLabel(ms){ var d = new Date(ms); return isNaN(d) ? '' : d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }

  // ---- Icons (thin outline, same family as Settings) ----
  var IC = {
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>'
  };
  if (typeof STG_PATHS !== 'undefined') { STG_PATHS.bolt = IC.bolt; }
  function ico(name, size, sw){ return '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[name] + '</svg>'; }

  // ---- Barcode (decorative, drawn from a code so each ticket and receipt looks its own) ----
  function bars(seed, count){
    var h = 2166136261, out = [];
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    for (var j = 0; j < count; j++) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; out.push(1 + ((h >>> 16) % 4)); }
    return out;
  }
  function barcodeSVG(seed, count, height, color){
    var w = bars(String(seed), count || 40), x = 0, rects = '';
    w.forEach(function(b, i){ if (i % 2 === 0) rects += '<rect x="' + x + '" y="0" width="' + b + '" height="100"/>'; x += b; });
    return '<svg viewBox="0 0 ' + x + ' 100" preserveAspectRatio="none" width="100%" height="' + (height || 28) + '" fill="' + (color || 'currentColor') + '" aria-hidden="true">' + rects + '</svg>';
  }

  // ---- Data ----
  function payLoad(force){
    if (S.loading) return S.inflight;
    if (S.loaded && !force && !(S.missing && Date.now() - (S.at || 0) > 30000)) return Promise.resolve(S);
    S.loading = true;
    S.inflight = (async function(){
      try {
        var sb = getSupabaseClient();
        if (!sb) throw new Error('no client');
        var __ses = await sb.auth.getSession();
        if (!(__ses && __ses.data && __ses.data.session)) throw new Error('not signed in');
        var r = await sb.rpc('token_overview');
        if (r.error || !r.data) throw new Error((r.error && r.error.message) || 'empty');
        var d = r.data;
        S.balance = Number(d.balance || 0);
        S.usedWeek = Number(d.usedWeek || 0);
        S.redeemed = Number(d.redeemed || 0);
        S.earned = Number(d.tokensEarned || 0);
        S.rw = d.rewards ? { unlocked: !!d.rewards.unlocked, rate: Number(d.rewards.ratePct || 20), allowance: Number(d.rewards.allowance || 0), earned: Number(d.rewards.earned || 0), remaining: Number(d.rewards.remaining || 0) } : null;
        S.tasks = (d.tasks || []).map(function(t){ return { id: t.id, title: t.title || '', detail: t.detail || '', tokens: Number(t.tokens || 0), progress: Number(t.progress || 0), goal: Math.max(1, Number(t.goal || 1)), status: t.status === 'claimed' ? 'claimed' : (t.status === 'ready' ? 'ready' : 'open'), special: !!t.special, endsAt: t.endsAt ? new Date(t.endsAt).getTime() : null }; });
        S.coupons = (d.coupons || []).map(function(c){ return { id: c.id, code: c.code, tokens: Number(c.tokens || 0), note: c.note || '', expiresAt: c.expiresAt ? new Date(c.expiresAt).getTime() : null }; });
        S.history = (d.history || []).map(function(h){ return { id: h.id, kind: h.kind, title: h.title || '', detail: h.detail || '', tokens: Number(h.tokens || 0), amount: h.amount == null ? null : Number(h.amount), method: h.method || '', reference: h.reference || '', couponCode: h.couponCode || '', at: h.at ? new Date(h.at).getTime() : Date.now(), balanceAfter: h.balanceAfter == null ? null : Number(h.balanceAfter) }; });
        S.missing = false; S.loaded = true; window.__tokensLive = true;
      } catch (e) {
        S.missing = true; S.loaded = true; window.__tokensLive = false;
      }
      S.loading = false; S.inflight = null; S.at = Date.now();
      try { if (typeof wsCredits === 'function') wsCredits(); } catch (e) {}
      payNotifyRewards();
      return S;
    })();
    return S.inflight;
  }
  window.payLoad = payLoad;

  // Referral links are retired: drop any code an old link left behind
  try { localStorage.removeItem('stitchRef'); } catch (e) {}

  // ---- Screen ----
  /* A re-render goes through openOverlay(), which calls paymentsOnOpen(). That used to start a fresh
     payLoad(true) whose .then(payRerender) re-rendered again: an endless fetch -> re-render loop that rebuilt
     the whole page (header included) after every server round trip, so the header jumped and the scroll
     position fought the finger. paymentsOnOpen() now ignores opens that come from our own re-render. */
  var payRendering = false;
  function payRerender(){
    if (payDown) { setTimeout(payRerender, 120); return; }
    if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'payments' && typeof rerenderOverlayKeepScroll === 'function') {
      payRendering = true;
      try { rerenderOverlayKeepScroll('payments'); } finally { payRendering = false; }
    }
    try { if (typeof stgRefreshProRow === 'function') stgRefreshProRow(); } catch (e) {}
  }
  window.openPayments = function(tab){
    if (tab === 'refer') tab = 'rewards';
    if (tab && /^(buy|rewards|history)$/.test(tab)) S.tab = tab;
    if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'profileMenu') openOverlayFrom('profileMenu', 'payments');
    else openOverlay('payments');
  };
  window.paymentsOnOpen = function(){
    if (payRendering) return;
    if (!S.loaded) payLoad().then(payRerender);
    else if (!S.loading) payLoad(true).then(payRerender);
  };
  window.paySetTab = function(t){ S.tab = t; payRerender(); var sc = document.querySelector('#overlay .overflow-y-auto'); if (sc) sc.scrollTop = 0; };
  /* Picking a pack updates the cards and the Buy button in place: no full re-render, so a click is never lost
     when the page refreshes in the background, and the cards do not flicker or jump. */
  window.paySetPack = function(id){
    if (S.busy) return;
    S.pack = id;
    var cards = document.querySelectorAll('#overlay .pay-pack');
    if (!cards.length) { payRerender(); return; }
    cards.forEach(function(c){
      var oc = c.getAttribute('onclick') || '', on = oc.indexOf("'" + id + "'") > -1;
      c.classList.toggle('on', on); c.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    var cur = packById(id), b = document.getElementById('pay-buy-btn');
    if (b && cur) b.textContent = 'Buy ' + num(cur.tokens) + ' tokens \u00b7 GH' + CEDI + cur.price;
  };
  /* A background refresh must never swap the page out while a button is held down (that drops the click) */
  var payDown = false;
  document.addEventListener('pointerdown', function(){ payDown = true; }, true);
  document.addEventListener('pointerup', function(){ setTimeout(function(){ payDown = false; }, 60); }, true);
  document.addEventListener('pointercancel', function(){ payDown = false; }, true);

  function tabsHTML(){
    var t = [['buy', 'Buy tokens'], ['rewards', 'Rewards'], ['history', 'History']];
    return '<div class="pay-tabs" role="tablist">' + t.map(function(x){ return '<button role="tab" aria-selected="' + (S.tab === x[0]) + '" class="pay-tab filter-pill flex-shrink-0' + (S.tab === x[0] ? ' on' : '') + '" onclick="paySetTab(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div>';
  }

  function notSetUpHTML(){
    return '<div class="pay-note">Tokens aren\'t on for your account yet.</div>';
  }

  function buyHTML(){
    var cur = packById(S.pack);
    var cards = PACKS.map(function(p){
      var on = p.id === S.pack;
      return '<div class="pay-pack' + (on ? ' on' : '') + '" onclick="paySetPack(\'' + p.id + '\')" role="radio" aria-checked="' + on + '" tabindex="0">' +
        '<span class="pay-radio"><i></i></span>' +
        '<div class="pay-pack-l"><div class="pay-pack-n">' + p.name + '</div><div class="pay-pack-t">' + num(p.tokens) + ' tokens</div></div>' +
        '<div class="pay-pack-r"><div class="pay-pack-p">GH' + CEDI + p.price + '</div><div class="pay-pack-u">' + CEDI + (p.price / p.tokens).toFixed(2) + ' / token</div></div>' +
        '<button class="pay-pack-buy" onclick="event.stopPropagation();paySetPack(\'' + p.id + '\');payStart(this)"' + (S.missing ? ' aria-disabled="true"' : '') + '>Buy tokens</button>' +
      '</div>';
    }).join('');
    var low = S.balance;
    return '<div class="pay-buy">' +
      '<div class="pay-buy-l">' +
        '<div class="pay-card pay-bal"><div class="pay-k">TOKEN BALANCE</div><div class="pay-big">' + num(S.balance) + '</div><div class="pay-sub">tokens available<span class="pay-desk-only"> \u00b7 never expire</span></div>' +
        '<div class="pay-chips"><span>Used this week \u00b7 ' + num(S.usedWeek) + '</span><span>Redeemed \u00b7 ' + num(S.redeemed) + '</span></div></div>' +
        '<div class="pay-info"><div class="pay-h">What you get with tokens</div><p>Use tokens for Stittch Tutor and Workspace AI.</p></div>' +
      '</div>' +
      '<div class="pay-buy-r"><div class="pay-h">Token packs</div><div class="pay-packs" role="radiogroup">' + cards + '</div></div>' +
      '<div class="pay-cta">' + (typeof stitchSlideHTML === 'function' ? stitchSlideHTML({ id: 'pay-buy-btn', cls: 'pay-go', label: 'Slide to buy ' + num(cur.tokens) + ' tokens \u00b7 GH' + CEDI + cur.price, go: 'payStart(this)', reveal: 'Keep going', ready: 'Let go to pay', why: S.missing ? 'Tokens aren\'t on for your account yet.' : '', whyTitle: 'Tokens unavailable' }) : '<button id="pay-buy-btn" class="pay-go" onclick="payStart(this)"' + (S.missing ? ' aria-disabled="true"' : '') + '>Buy ' + num(cur.tokens) + ' tokens \u00b7 GH' + CEDI + cur.price + '</button>') + '</div>' +
    '</div>';
  }

  var TIX = [['#c77dff','#7aa7ff'], ['#ffb347','#ff7a9c'], ['#34e0b8','#3fa9f5'], ['#ff9f6b','#ff7a8a'], ['#2fd4c0','#5aa8ff'], ['#b57cf0','#7fb2ff']];
  function ticketHTML(c, i){
    var g = TIX[i % TIX.length];
    return '<div class="pay-tix-w"><div class="pay-tix" role="button" tabindex="0" onclick="payRedeem(\'' + esc(c.id) + '\')" style="--ta:' + g[0] + ';--tb:' + g[1] + ';">' +
      '<div class="pay-tix-s"><span>TOKENS</span></div>' +
      '<div class="pay-tix-m"><div class="pay-tix-top"><div class="pay-tix-n">' + num(c.tokens) + '</div><div class="pay-tix-note">' + esc(c.note) + (c.expiresAt ? '<br>Expires ' + esc(expiryLabel(c.expiresAt)) : '') + '</div></div>' +
      '<div class="pay-tix-bar">' + barcodeSVG(c.code, 46, 36, '#1b1b1f') + '</div><div class="pay-tix-code">' + esc(c.code) + '</div></div></div></div>';
  }

  // Rewards are a thank-you on top of purchases: locked until the first purchase, then capped at a share of what was bought
  function rwLocked(){ return !!(S.rw && !S.rw.unlocked); }
  function rwShort(t){ return !!(S.rw && S.rw.unlocked && S.rw.remaining < t.tokens); }
  function rewardStatusHTML(){
    if (!S.rw) return '';
    if (!S.rw.unlocked) {
      return '<div class="pay-card"><div class="pay-k">REWARDS LOCKED</div>' +
        '<p class="pay-fine" style="margin-top:6px">Rewards are a thank-you for buying tokens. Buy your first pack to unlock them.</p>' +
        '<button class="pay-task-go" style="margin-top:10px" onclick="paySetTab(\'buy\')">Buy tokens</button></div>';
    }
    return '<div class="pay-card"><div class="pay-k">REWARD ALLOWANCE</div><div class="pay-big sm">' + num(S.rw.remaining) + '</div>' +
      '<div class="pay-sub">tokens left to earn \u00b7 ' + num(S.rw.earned) + ' of ' + num(S.rw.allowance) + ' used</div>' +
      '<p class="pay-fine" style="margin-top:8px">You can earn back up to ' + S.rw.rate + '% of the tokens you buy. Buy more to raise it.</p></div>';
  }
  function rwErrorMsg(r, what){
    var e = rpcMsg(r), d = (r && r.data) || {};
    if (e === 'buy_first') return ['Rewards unlock after you buy tokens. Buy your first pack, then come back to ' + what + '.', 'Buy tokens first'];
    if (e === 'cap') return [d.needTokens ? 'This reward is above your allowance. Buy about ' + num(d.needTokens) + ' more tokens to unlock it.' : 'You have used your reward allowance. Buy more tokens to earn more.', 'Allowance reached'];
    return null;
  }
  function taskHTML(t){
    var pct = Math.max(0, Math.min(100, Math.round(t.progress / t.goal * 100)));
    var claimed = t.status === 'claimed', ready = t.status === 'ready';
    var btn = claimed ? '<span class="pay-task-done">Claimed</span>'
      : (ready ? ((rwLocked() || rwShort(t)) ? '<button class="pay-task-go" aria-disabled="true" onclick="payWhy(this,\'' + (rwLocked() ? 'locked' : 'short') + '\')">' + (rwLocked() ? 'Locked' : 'Needs more tokens') + '</button>' : '<button class="pay-task-go" onclick="payClaimTask(\'' + esc(t.id) + '\',this)">Claim</button>') : '<span class="pay-task-lock">' + Math.min(t.progress, t.goal) + '/' + t.goal + '</span>');
    return '<div class="pay-task' + (claimed ? ' done' : '') + (t.special ? ' special' : '') + '">' +
      '<div class="pay-task-m"><div class="pay-task-t">' + esc(t.title) + '</div>' +
      (t.detail ? '<div class="pay-task-d">' + esc(t.detail) + '</div>' : '') +
      (t.goal > 1 && !claimed ? '<div class="pay-task-bar"><i style="width:' + pct + '%"></i></div>' : '') +
      '<div class="pay-task-r">Reward \u00b7 ' + num(t.tokens) + ' token coupon' + (t.endsAt && !claimed ? ' \u00b7 Ends ' + esc(expiryLabel(t.endsAt)) : '') + '</div></div>' +
      '<div class="pay-task-a">' + btn + '</div></div>';
  }

  // Only rewards that are ready show up; progress stays hidden until then
  function readyTasks(){ return S.tasks.filter(function(t){ return t.status === 'ready'; }); }
  // Each ready reward lands in the notification panel once (same id = never repeated or re-announced)
  function payNotifyRewards(){
    try {
      if (typeof addNotif !== 'function' || S.missing) return;
      readyTasks().forEach(function(t){
        addNotif({ id: 'reward-ready-' + t.id, type: 'reward', icon: 'gift', name: 'Reward ready',
          message: t.title + ': your ' + num(t.tokens) + ' token coupon is ready to claim.', route: 'payments', tab: 'rewards' });
      });
    } catch (e) {}
  }
  window.payNotifyRewards = payNotifyRewards;
  // Check in the background so the bell lights up without opening Subscriptions first
  function payBgCheck(){
    if (document.hidden || S.loading) return;
    payLoad(S.loaded && !S.missing && Date.now() - (S.at || 0) > 300000).then(payNotifyRewards).catch(function(){});
  }
  setTimeout(payBgCheck, 8000);
  setInterval(payBgCheck, 60000);

  function rewardsHTML(){
    return '<div class="pay-ref">' +
      '<div class="pay-ref-l">' +
        '<div class="pay-card pay-codebox"><div class="pay-k">HAVE A TOKEN CODE?</div>' +
        '<div class="pay-codein"><input id="pay-code-in" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="32" placeholder="Enter code" value="' + esc(S.codeInput) + '" oninput="payCodeInput(this.value)" onkeydown="if(event.key===\'Enter\')payRedeemCode()">' +
        '<button onclick="payRedeemCode(this)"' + (S.missing ? ' aria-disabled="true"' : '') + '>Redeem</button></div>' +
        '<p class="pay-fine" style="margin-top:10px">Codes come from giveaways and events. One use each.</p></div>' +
        '<div class="pay-stats" style="grid-template-columns:1fr"><div class="pay-card"><b>' + num(S.earned) + '</b><span>Tokens earned</span></div></div>' +
        rewardStatusHTML() +
      '</div>' +
      '<div class="pay-ref-r">' +
        '<div class="pay-h">Tasks</div>' +
        (readyTasks().length ? '<div class="pay-tasks">' + readyTasks().map(taskHTML).join('') + '</div>' : '<div class="pay-empty">No rewards to claim right now. Tasks here take real effort and show up when they are done.</div>') +
        '<div class="pay-h">Your token coupons</div>' +
        (S.coupons.length ? '<div class="pay-tixgrid">' + S.coupons.map(ticketHTML).join('') + '</div>' : '<div class="pay-empty">No coupons yet. Rewards come from finishing tasks, and only after you buy tokens.</div>') +
      '</div></div>';
  }

  function histSplit(){
    var rows = S.history.slice().sort(function(a, b){ return b.at - a.at; });
    return rows;
  }
  function histIcon(k){ return k === 'purchase' ? 'bag' : 'bolt'; }
  function historyHTML(){
    var all = S.history;
    var bought = all.filter(function(r){ return r.kind === 'purchase'; });
    var boughtTok = bought.reduce(function(a, r){ return a + r.tokens; }, 0);
    var spent = bought.reduce(function(a, r){ return a + (r.amount || 0); }, 0);
    var coup = all.filter(function(r){ return r.kind === 'coupon'; });
    var coupTok = coup.reduce(function(a, r){ return a + r.tokens; }, 0);
    var rows = histSplit(), out = '', lastMonth = '';
    rows.forEach(function(r){
      var d = new Date(r.at), mk = MONTHS_LONG[d.getMonth()] + ' ' + d.getFullYear();
      if (mk !== lastMonth) { out += '<div class="pay-month">' + mk + '</div>'; lastMonth = mk; }
      var plus = r.tokens > 0;
      var paid = r.kind === 'purchase' ? money(r.amount) : '';
      var methodLabel = r.kind === 'coupon' ? 'Coupon' : (r.kind === 'use' ? 'Tokens' : r.method);
      var hasReceipt = r.kind !== 'use';
      var subDesk = r.kind === 'purchase' ? (r.reference ? 'Ref ' + esc(r.reference) : '') : (r.kind === 'coupon' ? esc([r.couponCode, r.detail].filter(Boolean).join(' \u00b7 ')) : esc(r.detail));
      var subMob = esc([dateLabel(r.at), r.kind === 'use' ? r.detail : (r.kind === 'coupon' ? r.couponCode : r.method)].filter(Boolean).join(' \u00b7 '));
      out += '<div class="pay-row ' + r.kind + '">' +
        (r.kind === 'coupon' ? '' : '<span class="pay-ri">' + ico(histIcon(r.kind), 22, 1.6) + '</span>') +
        '<div class="pay-rd pay-date">' + esc(dateLabel(r.at).replace(' \u00b7 ', ' \u00b7 ')) + '</div>' +
        '<div class="pay-rm"><div class="pay-rt">' + esc(r.title) + '</div><div class="pay-rs pay-mob">' + subMob + '</div><div class="pay-rs pay-desk">' + subDesk + '</div></div>' +
        '<div class="pay-rmeth pay-desk">' + esc(methodLabel) + '</div>' +
        '<div class="pay-rtok ' + (plus ? 'up' : 'dn') + '">' + (plus ? '+' : '\u2212') + num(Math.abs(r.tokens)) + '</div>' +
        '<div class="pay-rpaid">' + (r.kind === 'coupon' ? '<div class="pay-rplus">+' + num(Math.abs(r.tokens)) + '</div>' : '') + (paid ? '<div>' + paid + '</div>' : '') + (hasReceipt ? '<button class="pay-rlink" onclick="payOpenReceipt(\'' + esc(r.id) + '\')">Receipt \u203a</button>' : '') + '</div>' +
      '</div>';
    });
    return '<div class="pay-hist">' +
      '<div class="pay-sum pay-desk-only"><div class="pay-card"><div class="pay-k">TOKENS BOUGHT</div><div class="pay-big sm">' + num(boughtTok) + '</div><div class="pay-sub">' + bought.length + ' purchase' + (bought.length === 1 ? '' : 's') + ' \u00b7 ' + money(spent) + '</div></div>' +
      '<div class="pay-card"><div class="pay-k">FROM COUPONS</div><div class="pay-big sm">' + num(coupTok) + '</div><div class="pay-sub">' + coup.length + ' redeemed</div></div>' +
      '<div class="pay-card"><div class="pay-k">USED THIS WEEK</div><div class="pay-big sm">' + num(S.usedWeek) + '</div><div class="pay-sub">across Tutor and Workspace</div></div></div>' +
      '<div class="pay-table"><div class="pay-th pay-desk"><span>DATE</span><span>DETAILS</span><span>METHOD</span><span>TOKENS</span><span>PAID</span></div>' +
      (out || '<div class="pay-empty">Nothing here yet.</div>') + '</div></div>';
  }

  /* Desktop header trail: from the Workspace it reads Home | Subscriptions & Payments, from Settings it reads Settings | ... */
  function payCrumb(){
    var sh = document.getElementById('app-shell');
    if (sh && sh.classList.contains('classroom-active')) {
      return [['Home', "if (typeof wsRailGo === 'function') wsRailGo('home'); else closeOverlay();"], ['Subscriptions &amp; Payments']];
    }
    return [['Settings', "openOverlay('profileMenu')"], ['Subscriptions &amp; Payments']];
  }
  window.paymentsHTML = function(){
    var body = S.tab === 'rewards' ? rewardsHTML() : (S.tab === 'history' ? historyHTML() : buyHTML());
    var loading = (!S.loaded) ? '<div class="pay-note">Loading\u2026</div>' : '';
    var head = (typeof overlayHeader === 'function') ? overlayHeader('Subscriptions &amp; Payments', '20px', null, null, { hideOnScroll: true, right: true, deskCrumb: payCrumb() }) : '';
    return '<div class="flex-1 overflow-y-auto pay-page">' + head +
      '<div class="pay-wrap px-5"><div class="pay-subtitle">' + (S.tab === 'rewards' ? 'Rewards are a thank-you for buying tokens.' : 'Pay once. Spend tokens anywhere.') + '</div>' +
      tabsHTML() + (S.missing && S.loaded ? notSetUpHTML() : '') + loading + (S.loaded || S.tab ? body : '') + '</div></div>';
  };

  // ---- Actions ----
  window.payCodeInput = function(v){ S.codeInput = String(v || '').toUpperCase().replace(/[^A-Z0-9_-]/g, ''); };
  function rpcMsg(r){ return (r && r.data && r.data.error) || (r && r.error && r.error.message) || ''; }
  window.payWhy = function(el, kind){
    var m = {
      locked:  ['Rewards locked', 'Rewards unlock after you buy your first token pack.'],
      short:   ['Needs more tokens', 'Above your allowance. Buy more tokens to unlock it.'],
      code:    ['Enter a code', 'Enter the token code you received.'],
      badcode: ['Code not valid', 'It may have expired or been used.'],
      slow:    ['Too many tries', 'Please wait a few minutes and try again.'],
      missing: ['Tokens unavailable', 'Tokens aren\'t on for your account yet.']
    }[kind] || ['Tokens unavailable', 'Tokens aren\'t on for your account yet.'];
    if (typeof stitchWhy === 'function') stitchWhy(el, m[1], m[0]);
  };
  window.payClaimTask = async function(id, el){
    if (S.busy) return;
    S.busy = true;
    if (typeof stitchBusy === 'function') stitchBusy(el, 'Claiming');
    try {
      var r = await getSupabaseClient().rpc('claim_task', { p_task_id: id });
      if (r.error || !r.data || !r.data.ok) { var er = new Error(rpcMsg(r) || 'failed'); er.__r = r; throw er; }
      await payLoad(true);
      S.busy = false; payRerender();
      if (typeof openAppAlertModal === 'function') openAppAlertModal('Task complete. A ' + num(r.data.tokens) + ' token coupon was added to Your token coupons.', 'Reward earned');
    } catch (e) {
      S.busy = false;
      if (typeof stitchBusy === 'function') stitchBusy(el, null);
      var tm = rwErrorMsg(e && e.__r, 'claim it');
      if (tm && typeof openAppAlertModal === 'function') { openAppAlertModal(tm[0], tm[1]); return; }
      if (typeof openAppAlertModal === 'function') openAppAlertModal('Couldn\'t claim this. Finish the task first.', 'Not claimed');
    }
  };
  window.payRedeemCode = async function(el){
    if (S.busy) return;
    if (S.missing) { payWhy(el, 'missing'); return; }
    var code = String(S.codeInput || '').trim();
    var inp = document.getElementById('pay-code-in');
    var shakeRow = (inp && inp.closest && inp.closest('.pay-codein')) || inp;
    if (code.length < 4) { if (typeof stitchShake === 'function') stitchShake(shakeRow); payWhy(inp || el, 'code'); return; }
    S.busy = true;
    if (typeof stitchBusy === 'function') stitchBusy(el, 'Redeeming');
    try {
      var r = await getSupabaseClient().rpc('redeem_code', { p_code: code });
      if (r.error || !r.data || !r.data.ok) throw new Error(rpcMsg(r) || 'failed');
      S.codeInput = '';
      await payLoad(true);
      S.busy = false; payRerender();
      var row = S.history.filter(function(h){ return h.kind === 'coupon' && (h.id === r.data.historyId || h.couponCode === r.data.code); })[0];
      if (row) payOpenReceipt(row.id);
      else if (typeof openAppAlertModal === 'function') openAppAlertModal('+' + num(r.data.tokens) + ' tokens added to your balance.', 'Code redeemed');
    } catch (e) {
      S.busy = false;
      if (typeof stitchBusy === 'function') stitchBusy(el, null);
      if (typeof stitchShake === 'function') stitchShake(shakeRow);
      payWhy(inp || el, /rate_limited/i.test(String((e && e.message) || '')) ? 'slow' : 'badcode');
    }
  };

  window.payRedeem = async function(id){
    if (S.busy) return;
    S.busy = true;
    try {
      var r = await getSupabaseClient().rpc('redeem_coupon', { p_coupon_id: id });
      if (r.error || !r.data || !r.data.ok) throw new Error((r.data && r.data.error) || (r.error && r.error.message) || 'failed');
      await payLoad(true);
      S.busy = false; payRerender();
      var row = S.history.filter(function(h){ return h.kind === 'coupon' && (h.id === r.data.historyId || h.couponCode === r.data.code); })[0];
      if (row) payOpenReceipt(row.id);
      else if (typeof openAppAlertModal === 'function') openAppAlertModal('+' + num(r.data.tokens) + ' tokens added to your balance.', 'Coupon redeemed');
    } catch (e) {
      S.busy = false;
      if (typeof openAppAlertModal === 'function') openAppAlertModal('Couldn\'t redeem this coupon. It may be expired or used.', 'Not redeemed');
    }
  };

  function payBuyBusy(label){
    if (typeof stitchBusy !== 'function') return;
    document.querySelectorAll('#pay-buy-btn, .pay-pack.on .pay-pack-buy').forEach(function(b){ stitchBusy(b, label); });
  }
  window.payStart = async function(el){
    if (S.busy) return;
    if (S.missing) { payWhy(el && el.isConnected ? el : document.getElementById('pay-buy-btn'), 'missing'); return; }
    var pack = packById(S.pack);
    var email = String((typeof currentUserEmail !== 'undefined' && currentUserEmail) || '').trim();
    if (!email) { openAppAlertModal('Please sign in again to pay.', 'Payment unavailable'); return; }
    S.busy = true;
    payBuyBusy('Opening checkout');
    try { await loadPaystackScript(); } catch (err) {
      S.busy = false; payBuyBusy(null);
      openAppAlertModal('Could not load the payment popup. Check your connection and try again.', 'Payment unavailable');
      return;
    }
    // Once a payment has gone through, the popup closing must not unlock the button while we are still confirming it
    function closePopup(fromPopState){ teardownPaystackPopup(fromPopState); if (S.verifying) return; S.busy = false; payBuyBusy(null); }
    var reference = 'stitchtok_' + pack.id + '_' + Date.now();
    var handler = window.PaystackPop.setup({
      key: PAYSTACK_PUBLIC_KEY, email: email, amount: pack.price * 100, currency: 'GHS', ref: reference,
      metadata: { type: 'token_pack', pack: pack.id, tokens: pack.tokens, user_id: (typeof currentUserId !== 'undefined' && currentUserId) || '' },
      callback: function(response){ S.verifying = true; payBuyBusy('Confirming payment'); popModalBackHandler(false); verify(pack, response.reference); },
      onClose: function(){ closePopup(false); }
    });
    pushModalBackHandler(closePopup);
    handler.openIframe();
  };
  async function verify(pack, reference){
    try {
      var accessToken = await getAuthAccessToken();
      if (!accessToken) throw new Error('You need to be signed in to complete payment: please log in again.');
      var res = await fetch('https://' + SUPABASE_PROJECT_REF + '.supabase.co/functions/v1/paystack-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + accessToken, 'apikey': SUPABASE_ANON_KEY },
        body: JSON.stringify({ reference: reference })
      });
      var data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Payment verification failed (' + res.status + ')');
      if (!data.verified) throw new Error('Payment not confirmed. If charged, contact support with ref ' + reference + '.');
      S.busy = false;
      await payLoad(true);
      payRerender();
      var row = S.history.filter(function(h){ return h.reference === reference; })[0];
      if (row) payOpenReceipt(row.id);
      else openAppAlertModal(num(pack.tokens) + ' tokens were added to your balance.', 'Payment confirmed');
    } catch (err) {
      S.busy = false;
      window.reportError && window.reportError(err, { call: 'payVerify', pack: pack.id });
      openAppAlertModal(err.message || 'Payment verification failed. Please try again.', 'Payment not confirmed');
    } finally {
      S.verifying = false; S.busy = false; payBuyBusy(null);
    }
  }

  // ---- Receipts ----
  // The real Stittch logo and wordmark (same artwork the PDFs use), shown in soft grey on the paper
  function logoSrc(){ return (typeof STITCH_PDF_LOGO_B64 !== 'undefined' && STITCH_PDF_LOGO_B64) ? 'data:image/png;base64,' + STITCH_PDF_LOGO_B64 : ''; }
  function logoImage(){
    return new Promise(function(res){
      var src = logoSrc(); if (!src) { res(null); return; }
      var im = new Image(); im.onload = function(){ res(im); }; im.onerror = function(){ res(null); }; im.src = src;
    });
  }
  // ---- Typewriter font (Special Elite, loaded on first receipt), same layout as before ----
  var TYPE_FONT = '"Special Elite","American Typewriter","Courier Prime","Courier New",ui-monospace,monospace';
  function loadTypeFont(){
    try {
      if (!document.getElementById('pay-type-font')) {
        var l = document.createElement('link'); l.id = 'pay-type-font'; l.rel = 'stylesheet';
        l.href = 'https://fonts.googleapis.com/css2?family=Special+Elite&display=swap'; document.head.appendChild(l);
      }
      if (document.fonts && document.fonts.load) return Promise.race([document.fonts.load('16px "Special Elite"'), new Promise(function(r){ setTimeout(r, 2500); })]).catch(function(){});
    } catch (e) {}
    return Promise.resolve();
  }
  function tw(str){ return esc(str); }
  function receiptNo(rec){
    var list = S.history.filter(function(h){ return h.kind !== 'use'; }).sort(function(a, b){ return a.at - b.at; });
    var i = list.findIndex(function(h){ return h.id === rec.id; });
    return String(i + 1).padStart(4, '0');
  }
  function receiptModel(rec){
    var d = new Date(rec.at), when = dayLong(d) + ' \u00b7 ' + timeOf(d);
    var bal = rec.balanceAfter == null ? '' : num(rec.balanceAfter) + ' tokens';
    var no = receiptNo(rec);
    if (rec.kind === 'coupon') {
      return { head: 'TOKEN COUPON RECEIPT', ok: 'Coupon redeemed', no: no,
        item: ['REWARD COUPON', num(rec.tokens)], lines: [rec.detail, rec.couponCode ? 'Code ' + rec.couponCode : ''].filter(Boolean),
        rows: [['TOKENS ADDED', num(rec.tokens)], ['COUPON NO.', rec.couponCode || '-'], ['PAYMENT', 'NONE \u00b7 FREE'], ['DATE', when]].concat(bal ? [['NEW BALANCE', bal]] : []),
        total: ['VALUE', num(rec.tokens) + ' TOKENS'], seed: rec.couponCode || rec.id, file: 'stitch-coupon-' + no };
    }
    var pk = PACKS.filter(function(p){ return p.tokens === rec.tokens; })[0];
    var name = (pk ? pk.name : rec.title).toUpperCase();
    return { head: 'PAYMENT RECEIPT', ok: 'Payment successful', no: no,
      item: [name, '\u00d71'], lines: [num(rec.tokens) + ' Stittch tokens', 'Stittch Tutor and Workspace'],
      rows: [['TOKENS ADDED', num(rec.tokens)], ['PAYMENT', String(rec.method || '').toUpperCase()], ['PLAN', 'NONE \u00b7 PAY ONCE'], ['DATE', when], ['REF', rec.reference || '-']].concat(bal ? [['NEW BALANCE', bal]] : []),
      total: ['TOTAL', 'GH' + CEDI + ' ' + Number(rec.amount || 0).toFixed(2)], seed: rec.reference || rec.id, file: 'stitch-receipt-' + no };
  }
  function receiptHTML(m){
    return '<div class="pay-rc-paper" id="pay-rc-paper">' +
      '<div class="pay-rc-logo">' + (logoSrc() ? '<span class="pay-rc-logo-img" role="img" aria-label="Stittch" style="-webkit-mask-image:url(' + logoSrc() + ');mask-image:url(' + logoSrc() + ')"></span>' : '') + '</div>' +
      '<div class="pay-rc-head">' + tw(m.head, m.no + 'h') + '</div><div class="pay-rc-ok">' + tw(m.ok, m.no + 'o') + '</div><hr>' +
      '<div class="pay-rc-item"><span>' + tw(m.item[0], m.no + 'i') + '</span><span>' + tw(m.item[1], m.no + 'q') + '</span></div>' +
      m.lines.map(function(l, li){ return '<div class="pay-rc-line">' + tw(l, m.no + 'l' + li) + '</div>'; }).join('') + '<hr>' +
      m.rows.map(function(r, ri){ return '<div class="pay-rc-row"><span>' + tw(r[0], m.no + 'a' + ri) + '</span><span>' + tw(r[1], m.no + 'b' + ri) + '</span></div>'; }).join('') + '<hr>' +
      '<div class="pay-rc-total"><span>' + tw(m.total[0], m.no + 't') + '</span><span>' + tw(m.total[1], m.no + 'u') + '</span></div><hr>' +
      '<div class="pay-rc-actions" data-nocapture="1"><button class="pay-rc-dl" onclick="payCloseReceipt()">' + ico('close', 14, 2) + ' Close receipt</button><button class="pay-rc-sh" onclick="payShareReceipt()">Share receipt</button></div>' +
      '<div class="pay-rc-bar">' + barcodeSVG(m.seed, 56, 44, '#2a2a2e') + '</div><div class="pay-rc-foot">' + tw('NO. ' + m.no + ' \u00b7 THANK YOU', m.no + 'f') + '</div></div>';
  }
  var currentModel = null;
  window.payOpenReceipt = function(id){
    loadTypeFont();
    var rec = S.history.filter(function(h){ return h.id === id; })[0];
    if (!rec) return;
    currentModel = receiptModel(rec);
    payCloseReceipt(true);
    var el = document.createElement('div');
    el.id = 'pay-receipt-modal'; el.className = 'pay-rc-modal';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="pay-rc-scrim" onclick="payCloseReceipt()"></div><div class="pay-rc-box">' + '<div class="pt" aria-hidden="true"><div class="pt-lcd"><span class="p">PRINTING<i>...</i></span><span class="d">PAYMENT OK</span></div><span class="pt-brand">STITTCH</span><div class="pt-keys"><b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b></div><div class="pt-slot"></div></div><div class="pay-rc-feed">' + receiptHTML(currentModel) + '</div></div>';
    document.body.appendChild(el);
    payPlayPrint();
    if (typeof pushModalBackHandler === 'function') { el.__back = true; pushModalBackHandler(function(fromPop){ payCloseReceipt(true, fromPop); }); }
  };
  window.payCloseReceipt = function(silent, fromPop){
    var el = document.getElementById('pay-receipt-modal');
    if (!el) return;
    var had = el.__back;
    el.remove();
    if (had && !silent && typeof popModalBackHandler === 'function') popModalBackHandler(false);
  };

  // The PNG is drawn on a canvas from the same lines as the on-screen receipt
  function receiptCanvas(m, logo){
    var W = 640, pad = 44, mono = TYPE_FONT;
    var c = document.createElement('canvas'), x = c.getContext('2d');
    var H = 524 + m.lines.length * 28 + m.rows.length * 38;
    c.width = W * 2; c.height = H * 2; x.scale(2, 2);
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fbfaf6'; x.fillRect(16, 0, W - 32, H);
    var y = 70;
    if (logo) { var lh = 64, lw = lh * logo.width / logo.height; var tc = document.createElement('canvas'); tc.width = Math.round(lw * 2); tc.height = lh * 2; var tx = tc.getContext('2d'); tx.drawImage(logo, 0, 0, tc.width, tc.height); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = '#1f2430'; tx.fillRect(0, 0, tc.width, tc.height); x.drawImage(tc, (W - lw) / 2, 28, lw, lh); }
    y = 128; x.textAlign = 'center'; x.fillStyle = '#1f2430';
    x.font = '16px ' + mono; x.fillText(m.head, W / 2, y); y += 36;
    x.fillStyle = '#1f2430'; x.font = '700 21px ' + mono; x.fillText(m.ok, W / 2, y); y += 30;
    function rule(){ x.strokeStyle = '#c9ccd3'; x.setLineDash([5, 5]); x.beginPath(); x.moveTo(pad, y); x.lineTo(W - pad, y); x.stroke(); x.setLineDash([]); y += 34; }
    function two(l, r, font, color){ x.font = font; x.fillStyle = color; x.textAlign = 'left'; x.fillText(l, pad, y); x.textAlign = 'right'; x.fillText(r, W - pad, y); }
    rule();
    two(m.item[0], m.item[1], '700 20px ' + mono, '#1f2430'); y += 30;
    m.lines.forEach(function(l){ x.textAlign = 'left'; x.font = '16px ' + mono; x.fillStyle = '#6b7280'; x.fillText(l, pad, y); y += 28; });
    y += 4; rule();
    m.rows.forEach(function(r){ two(r[0], r[1], '16px ' + mono, '#4b5563'); y += 38; });
    rule();
    two(m.total[0], m.total[1], '700 28px ' + mono, '#1f2430'); y += 30;
    rule();
    var w = bars(String(m.seed), 56), bx = pad, total = w.reduce(function(a, b){ return a + b; }, 0), k = (W - pad * 2) / total;
    x.fillStyle = '#2a2a2e';
    w.forEach(function(b, i){ if (i % 2 === 0) x.fillRect(bx, y, b * k, 60); bx += b * k; });
    y += 90; x.textAlign = 'center'; x.fillStyle = '#6b7280'; x.font = '14px ' + mono; x.fillText('NO. ' + m.no + ' \u00b7 THANK YOU', W / 2, y);
    return c;
  }
  async function receiptBlob(){ await loadTypeFont(); var logo = await logoImage(); return new Promise(function(res){ receiptCanvas(currentModel, logo).toBlob(res, 'image/png'); }); }
  // Plays the paper-feeding animation on the open receipt (also replayed when Print is tapped)
  var printTimer = 0;
  window.payPlayPrint = function(){
    var feed = document.querySelector('#pay-receipt-modal .pay-rc-feed');
    if (!feed) return;
    var box = feed.parentNode;
    feed.classList.remove('printing'); box.classList.remove('printing'); void feed.offsetWidth; feed.classList.add('printing'); box.classList.add('printing');
    clearTimeout(printTimer);
    printTimer = setTimeout(function(){ feed.classList.remove('printing'); box.classList.remove('printing'); }, 2300);
  };
  function savePng(blob, name){
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name + '.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
  }
  // Phones and the native app can't write straight to the gallery from a web page, so there the
  // share sheet ("Save Image") is the way to put the receipt in Photos. Desktop browsers just download.
  function isPhoneOrApp(){
    var native = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
    var ua = navigator.userAgent || '';
    return native || /iPhone|iPad|iPod|Android/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  }
  window.payDownloadReceipt = async function(){
    if (!currentModel) return;
    var blob = await receiptBlob();
    savePng(blob, currentModel.file);
  };
  var printing = false;
  window.payPrintReceipt = async function(){
    if (!currentModel || printing) return;
    printing = true;
    payPlayPrint();
    try {
      var blob = await receiptBlob();
      var file = new File([blob], currentModel.file + '.png', { type: 'image/png' });
      if (isPhoneOrApp() && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'Stittch receipt' }); } catch (e) { if (!e || e.name !== 'AbortError') savePng(blob, currentModel.file); }
      } else savePng(blob, currentModel.file);
    } catch (e) { /* ignore */ }
    printing = false;
  };
  window.payShareReceipt = async function(){
    if (!currentModel) return;
    try {
      var blob = await receiptBlob();
      var file = new File([blob], currentModel.file + '.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Stittch receipt' }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    window.payDownloadReceipt();
  };

  // Settings rows
  window.payTokensLabel = function(){ return S.loaded && !S.missing ? num(S.balance) + ' tokens' : ''; };
  window.payCouponsLabel = function(){ if (!(S.loaded && !S.missing)) return ''; var n = S.coupons.length; return n + ' coupon' + (n === 1 ? '' : 's'); };
})();
