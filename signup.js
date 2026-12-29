/* Stittch sign-up and sign-in pages (phone and computer).
   This file only draws the pages. The real work (Google, sending and checking codes, usernames, creating the account) stays in
   games.js: what is typed here is handed to the old form underneath and its answers are shown here.
   If this file cannot start, the old pages are simply shown (html.su-on is taken off). */
(function(){
  'use strict';
  var H = document.documentElement, gate = document.getElementById('auth-gate');
  var $ = function(i){ return document.getElementById(i); };
  if (!gate || !window.MutationObserver || !(window.CSS && CSS.supports && CSS.supports('width', 'min(1px,2px)'))) { H.classList.remove('su-on'); return; }
  H.classList.add('su-on');
  var root = document.createElement('div'); root.id = 'su'; gate.appendChild(root);
  var S = { fn: '', ln: '', un: '', dd: '', mm: '', yy: '', goal: '', step: 0, blob: null, pic: '', free: null, unFor: '', auto: '' };
  var page = '', wide = null, sceneNow = '', artAsked = false, sending = false, otpBad = false, booted = false;
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var has = function(n){ return typeof window[n] === 'function'; };
  function E(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- pictures ---------- */
  var GO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var BK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var TK = '<svg class="su-tk" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var CAM = function(s){ return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.500-2.500h7L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.400"/></svg>'; };
  var GG = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.600 20.500H42V20H24v8h11.300C33.700 32.900 29.300 36 24 36c-6.600 0-12-5.400-12-12s5.400-12 12-12c3.100 0 5.900 1.200 8 3.100l5.700-5.700C34.600 6.500 29.600 4 24 4 12.900 4 4 12.900 4 24s8.900 20 20 20 20-8.900 20-20c0-1.300-.1-2.700-.4-3.500z"/><path fill="#FF3D00" d="M6.300 14.700l6.600 4.800C14.600 16 19 13 24 13c3.100 0 5.900 1.200 8 3.100l5.700-5.700C34.600 6.500 29.600 4 24 4c-7.700 0-14.300 4.400-17.700 10.700z"/><path fill="#4CAF50" d="M24 44c5.500 0 10.400-1.900 14.200-5.100l-6.600-5.400C29.600 35.400 27 36 24 36c-5.300 0-9.600-3.100-11.300-7.600l-6.500 5C9.600 39.400 16.200 44 24 44z"/><path fill="#1976D2" d="M43.600 20.500H42V20H24v8h11.300c-.8 2.300-2.300 4.200-4.300 5.500l6.600 5.400C40.900 36.600 44 31 44 24c0-1.300-.1-2.700-.4-3.500z"/></svg>';
  /* where his eyes are in each drawing (left eye, right eye, height, size: % of the picture), so that he can blink */
  var EYE = { hello: [29.4, 58.43, 12.57, 28.4], mail: [31.85, 68.51, 12.57, 35.9], front: [33.64, 66.87, 12.57, 32.5], tall: [33.64, 66.87, 11.18, 32.5], lift: [37.06, 62.77, 24.69, 25.2] };
  function festus(n, css){
    var A = window.SU_ART || {}; if (!A[n]) return '';
    var e = EYE[n], im = function(k, c){ return '<img ' + (c || '') + ' src="data:image/webp;base64,' + A[k] + '" alt="" draggable="false">'; };
    return '<div class="su-m" style="' + css + '"><div class="su-b">' + (n === 'hello' ? im('arm', 'class="su-arm" style="position:absolute;width:36.06%"') : '') + im(n) +
      (e ? [e[0], e[1]].map(function(x){ return '<span class="su-l" style="left:' + x + '%;top:' + e[2] + '%;width:' + e[3] + '%"></span>'; }).join('') : '') + '</div></div>';
  }
  function askArt(){
    if (artAsked) return; artAsked = true;
    var get = function(f, then){ var t = 0; (function go(){ var s = document.createElement('script'); s.src = f; s.async = true; s.onload = then || null; s.onerror = function(){ s.remove(); if (window.__festusWave) window.__festusWave.complete = true; if (++t < 5) setTimeout(go, t * 2500); }; document.head.appendChild(s); })(); };
    get('signup-art.js?v=20261229a1', function(){ get('signup-art2.js?v=20261229a1'); });
  }
  window.suArt = function(){ if (shown()) { sceneNow = ''; scene(); } };

  /* ---------- which page ---------- */
  function shown(){ return !gate.classList.contains('auth-hidden') && !gate.classList.contains('auth-gone') && !gate.classList.contains('hidden'); }
  function active(){ var p = gate.querySelector('.auth-panel.active'); return p ? p.id.replace('auth-panel-', '') : 'login'; }
  function isWide(){ return window.innerWidth >= 1000 && window.innerWidth > window.innerHeight; }
  var PH = ['name', 'user', 'birth', 'goal', 'photo'], DK = ['about', 'goal'];
  function steps(){ return wide ? DK : PH; }
  function pageName(){ var a = active(); return a === 'verify' ? 'code' : a === 'complete-profile' ? steps()[Math.min(S.step, steps().length - 1)] : 'welcome'; }

  /* ---------- the scene and Festus ----------
     Phone: [drawing, width, left, top, turn] on a 360-wide page; box = height of the page the drawing was placed on. */
  var FP = {
    welcome: { b: 478, m: ['hello', 306, -14, 176, 0], y: 180 }, code: { b: 470, m: ['mail', 300, 28, 128, 0], y: 132 }, wrong: { b: 470, m: ['sad', 288, 36, 142, 0], y: 146 },
    name: { b: 780, m: ['hello', 318, 24, 466, 0], y: 466 }, user: { b: 780, m: ['tall', 312, 28, 446, -10], y: 440 }, birth: { b: 780, m: ['yay', 336, 12, 452, 0], y: 460 },
    goal: { b: 388, m: ['front', 250, 242, 86, -90], y: 150 }, photo: { b: 578, m: ['lift', 318, 21, 226, 0], y: 92 }
  };
  function sceneKey(){ return page === 'code' && otpBad ? 'wrong' : page; }
  function scene(){
    var k = sceneKey(), bg = root.querySelector('.su-bg'); if (!bg) return;
    if (sceneNow === k + wide) return;
    var C = window.SU_SC || {}, key = wide ? 'D' + (k === 'wrong' ? 'code' : k) : k;
    if (!C[key]) { askArt(); return; }
    sceneNow = k + wide;
    var h;
    if (wide) {
      h = '<div class="su-in">' + C[key] + '</div><div class="su-d su-dw">' + (
        k === 'welcome' ? festus('hello', 'width:545px;left:calc((100% - 672px) / 2);margin-left:-262px;bottom:60px') :
        k === 'code' ? festus('mail', 'width:462px;left:calc((100% - 672px) / 2);margin-left:-242px;bottom:44px') :
        k === 'wrong' ? festus('sad', 'width:462px;left:calc((100% - 672px) / 2);margin-left:-242px;bottom:44px') :
        k === 'about' ? '<div style="position:absolute;inset:0;transform:scaleX(-1)">' + festus('hello', 'width:500px;left:calc((100% - 780px) / 2);margin-left:-270px;bottom:33px') + '</div>' :
        festus('yay', 'height:min(462px,calc(100% - 400px));aspect-ratio:.9;left:50%;translate:-50% 0;bottom:46px')) + '</div>';
    } else {
      var f = FP[k], m = f.m;
      h = '<div class="su-in" style="position:absolute;left:0;right:0;top:0;height:100%">' + C[key] + '</div><div class="su-f" style="height:' + f.b + 'px">' +
        festus(m[0], 'width:' + m[1] + 'px;left:' + m[2] + 'px;top:' + m[3] + 'px' + (m[4] ? ';rotate:' + m[4] + 'deg' : '')) + (k === 'photo' ? photoRing() : '') + '</div>';
    }
    bg.innerHTML = h; fit();
  }
  function photoRing(){ return '<button type="button" class="su-ph" data-a="pick" aria-label="Add a photo">' + (S.pic ? '<img src="' + S.pic + '" alt="Your photo">' : CAM(46) + '<b>Add a photo</b>') + '</button>'; }

  /* ---------- words and boxes ---------- */
  function btn(a, t, c, x){ return '<button type="button" class="su-btn ' + (c || '') + '" data-a="' + a + '"' + (x || '') + '>' + t + '</button>'; }
  function inp(id, ph, o){
    o = o || {}; return '<div class="su-i ' + (o.c || '') + '"><input id="su-' + id + '" type="' + (o.t || 'text') + '" placeholder="' + ph + '" aria-label="' + (o.l || ph) + '" value="' + E(o.v || '') + '" ' + (o.x || '') + ' spellcheck="false">' + (o.after || '') + '</div>';
  }
  var ER = function(){ return '<div class="su-e" id="su-err" role="alert"></div>'; };
  var NAMEX = 'autocapitalize="words" autocorrect="off" enterkeyhint="next" maxlength="40"';
  var top = function(back, pct){ return (back ? '<button type="button" class="su-bk" data-a="back" aria-label="Back">' + BK + '<span>Back</span></button>' : '') + (pct ? '<div class="su-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '"><i style="width:' + pct + '%"></i></div>' : ''); };
  function welcomeHTML(){
    var li = $('auth-li-email'), v = S.email || (li && li.value) || '';
    return '<h2 class="su-big">Welcome</h2><p class="su-p">Sign in or register here</p>' +
      btn('google', GG + 'Continue with Google', 'g su-hk') + (wide ? '<div class="su-or">or</div>' : '<div class="su-hk" style="height:12px"></div>') +
      inp('email', 'Enter your email', { t: 'email', c: 's', v: v, l: 'Email', x: 'name="email" autocomplete="email" inputmode="email" autocapitalize="none" autocorrect="off" enterkeyhint="go"', after: wide ? '' : '<button type="button" class="su-go" data-a="email" aria-label="Continue">' + GO + '</button>' }) + ER() +
      (wide ? '<div style="height:12px"></div>' + btn('email', 'Continue') : '') +
      '<p class="su-leg su-hk">By continuing you agree to our <button type="button" class="su-lk" data-a="terms">Terms of service</button> and <button type="button" class="su-lk" data-a="privacy">Privacy policy</button>.</p>';
  }
  function codeHTML(){
    return '<h2 id="su-ct">Check your email</h2><p class="su-p" id="su-cs"></p><div class="su-otp" id="su-otp">' + '<i></i><i></i><i></i><i></i><i></i><i></i>' +
      '<input id="su-code" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" name="one-time-code" maxlength="6" aria-label="6-digit code" enterkeyhint="go"></div>' +
      '<div class="su-e" id="su-err" role="status"></div><div style="height:18px"></div>' + btn('code', 'Continue') + '<p class="su-n">Didn’t get it? <span id="su-rs"></span></p>';
  }
  function goalRows(){
    return [['people', 'Study with people', 'Groups, chats and calls'], ['courses', 'Take short courses', 'Lessons with quizzes'], ['work', 'Find opportunities', 'Scholarships, internships, jobs']].map(function(x){
      return '<button type="button" class="su-r" role="radio" aria-checked="' + (S.goal === x[0]) + '" data-a="goal" data-g="' + x[0] + '"><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span>' + TK + '</button>'; }).join('');
  }
  var first = function(){ return S.fn.trim().split(/\s+/)[0] || ''; };
  function draw(){
    var pct = (S.step + 1) / steps().length * 100, k = page, h;
    if (wide) {
      if (k === 'welcome' || k === 'code') h = '<div class="su-d su-dw">' + top(k === 'code' || canLeave()) + '<div class="su-card" style="right:40px;width:632px"><div>' + (k === 'code' ? codeHTML() : welcomeHTML()) + '</div></div></div>';
      else if (k === 'about') h = '<div class="su-d su-dw"><div class="su-card su-ab" style="left:40px;width:740px">' + '<button type="button" class="su-bk" data-a="back" aria-label="Back" style="left:26px;top:20px">' + BK + '<span>Back</span></button><div class="su-bar" style="left:130px;right:60px;top:39px"><i style="width:50%"></i></div><div style="padding-top:36px">' +
        '<h2>Hi, I’m Festus.<br>And you are?</h2><button type="button" class="su-pr" data-a="pick"><span class="su-ph2">' + (S.pic ? '<img src="' + S.pic + '" alt="">' : CAM(32)) + '</span><span><b>' + (S.pic ? 'Change photo' : 'Add a photo') + '</b><small>So people know it’s you. You can do it later.</small></span></button>' +
        '<div class="su-fg"><label><span class="su-lab">First name</span>' + inp('fn', 'Ama', { c: 's', v: S.fn, l: 'First name', x: 'autocomplete="given-name" ' + NAMEX }) + '</label><label><span class="su-lab">Last name</span>' + inp('ln', 'Owusu', { c: 's', v: S.ln, l: 'Last name', x: 'autocomplete="family-name" ' + NAMEX }) + '</label>' +
        '<label><span class="su-lab">Username <em id="su-uok"></em></span>' + inp('un', 'ama_owusu', { c: 's', v: S.un, l: 'Username', x: 'autocomplete="username" autocapitalize="none" autocorrect="off" maxlength="30"', after: TK }) + '</label><label><span class="su-lab">Date of birth</span>' + inp('dob', 'DD/MM/YYYY', { c: 's', v: [S.dd, S.mm, S.yy].filter(Boolean).join('/'), l: 'Date of birth, day month year', x: 'autocomplete="bday" inputmode="numeric" maxlength="10"' }) + '</label></div>' + ER() +
        '<p class="su-nt">Only you can see your date of birth. It never shows on your profile.</p>' + btn('next', 'Continue') + '</div></div></div>';
      else h = '<div class="su-d su-dw">' + top(1, 100).replace('class="su-bar"', 'class="su-bar" style="left:calc(50% - 210px);right:calc(50% - 210px)"') + '<div class="su-ts"><h2>What brings you here?</h2><div class="su-tl" role="radiogroup" aria-label="What brings you here?">' + goalRows() + '</div></div><div class="su-e su-de" id="su-err" role="alert"></div><div class="su-fin">' + btn('next', 'Finish') + '</div></div>';
    } else if (k === 'welcome') h = top(canLeave()) + '<div class="su-sh"><div class="su-in2">' + welcomeHTML() + '</div></div>';
    else if (k === 'code') h = top(1) + '<div class="su-sh"><div class="su-in2">' + codeHTML() + '</div></div>';
    else if (k === 'goal') h = top(1, pct) + '<div class="su-q"><div class="su-in2"><h2 style="max-width:190px">What brings you here?</h2></div></div><div class="su-sh"><div class="su-in2"><div role="radiogroup" aria-label="What brings you here?">' + goalRows() + '</div>' + ER() + '<div style="height:16px"></div>' + btn('next', 'Continue') + '</div></div>';
    else if (k === 'photo') h = top(1, pct) + '<div class="su-sh"><div class="su-in2"><h2>Now, your photo</h2><p class="su-p">So people know it’s really you.</p>' + btn('next', 'Finish') + ER() + '<button type="button" class="su-lk su-c1" data-a="' + (S.pic ? 'pick' : 'next') + '" id="su-later">' + (S.pic ? 'Change photo' : 'Add it later') + '</button></div></div>';
    else {
      var q = k === 'name' ? ['Hi, I’m Festus.<br>What’s your name?', 'People will see this on your profile.', '<div class="su-g2">' + inp('fn', 'First name', { v: S.fn, x: 'autocomplete="given-name" ' + NAMEX }) + inp('ln', 'Last name', { v: S.ln, x: 'autocomplete="family-name" ' + NAMEX }) + '</div>'] :
        k === 'user' ? ['Nice to meet you, ' + E(first()), 'Pick a username, so people can find you.', inp('un', 'Username', { v: S.un, x: 'autocomplete="username" autocapitalize="none" autocorrect="off" enterkeyhint="next" maxlength="30"', after: TK }) + '<div class="su-ok" id="su-uok" role="status"></div>'] :
        ['When’s your birthday?', 'Only you can see this. It never shows on your profile.', '<div class="su-dob">' + inp('dd', 'Day', { v: S.dd, x: 'inputmode="numeric" maxlength="2" autocomplete="bday-day"' }) + inp('mm', 'Month', { v: S.mm, x: 'inputmode="numeric" maxlength="2" autocomplete="bday-month"' }) + inp('yy', 'Year', { v: S.yy, x: 'inputmode="numeric" maxlength="4" autocomplete="bday-year" enterkeyhint="next"' }) + '</div>'];
      h = top(1, pct) + '<div class="su-q"><div class="su-in2"><h2>' + q[0] + '</h2><p class="su-p">' + q[1] + '</p>' + q[2] + ER() + '</div></div><div class="su-ft"><div class="su-in2">' + btn('next', 'Continue', 'w') + '</div></div>';
    }
    root.innerHTML = '<div class="su-bg"></div>' + h + '<input type="file" id="su-file" accept="image/*" hidden style="display:none">';
    root.setAttribute('data-p', k); sceneNow = ''; scene(); fit();
    if (k === 'code') { syncCode(); } if (k === 'welcome') syncGoogle(); if (k === 'user' || k === 'about') uname(true);
    var fc = { code: 'su-code', name: 'su-fn', user: 'su-un', birth: 'su-dd', about: 'su-fn' }[k], el = fc && $(fc);
    if (el && booted) setTimeout(function(){ if (el.isConnected && !(k === 'name' && S.fn)) try { el.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function render(force){
    if (!shown()) { if (root.innerHTML) { root.innerHTML = ''; page = ''; sceneNow = ''; } return; }
    var w = isWide(), n;
    if (w !== wide) { if (wide !== null && S.step) S.step = w ? (S.step >= 3 ? 1 : 0) : (S.step ? 3 : 0); wide = w; force = true; }
    n = pageName(); askArt();
    if (n === page && !force) return;
    if (n !== 'code') otpBad = false;
    if (n === 'welcome' && page && page !== 'code') S = { fn: '', ln: '', un: '', dd: '', mm: '', yy: '', goal: '', step: 0, blob: null, pic: '', free: null, unFor: '', auto: '' };
    page = n; draw();
  }
  function canLeave(){ var l = $('landing-page'); return !!(l && getComputedStyle(l).display !== 'none' && l.classList.contains('landing-hidden') && !H.classList.contains('no-landing')); }

  /* ---------- fitting the screen and the keyboard ---------- */
  function kb(){ var v = window.visualViewport, h = v ? Math.max(0, window.innerHeight - v.height - v.offsetTop) : 0, k = navigator.virtualKeyboard; if (k && k.boundingRect) h = Math.max(h, k.boundingRect.height || 0); return h < 80 ? 0 : h; }
  function fit(){
    if (!page) return; root.classList.toggle('kb', !wide && kb() > 0);
    var v = window.visualViewport, vw = window.innerWidth, vh = window.innerHeight - kb();
    root.style.height = vh + 'px'; root.style.top = (v && kb() ? Math.max(0, v.offsetTop) : 0) + 'px';
    if (wide) {
      vh = window.innerHeight; root.style.height = vh + 'px'; root.style.top = '0px';
      var k = Math.max(.62, Math.min(1.5, Math.min(vw / 1440, vh / 780)));
      root.style.setProperty('--k', k); root.querySelectorAll('.su-dw').forEach(function(d){ d.style.width = vw / k + 'px'; d.style.height = vh / k + 'px'; d.style.setProperty('transform', 'scale(' + k + ')', 'important'); });   /* an older rule for the profile page switches transforms off */
      return;
    }
    var sf = root.querySelector('.su-sh'); if (sf) sf.classList.toggle('su-typing', kb() > 0);   /* typing: only the box and its button stay, so the keyboard never covers them */
    var z = Math.max(.86, Math.min(1.5, Math.min(vw / 360, (window.innerHeight + 60) / 700))), f = FP[sceneKey()], bg = root.querySelector('.su-bg'), sh = root.querySelector('.su-sh'), q = root.querySelector('.su-q .su-in2');
    root.style.setProperty('--k', z);
    /* short phones with the keyboard open: the question moves up and loses its small line; if the button still has no room, the keyboard's own Go does its job */
    var qq = root.querySelector('.su-q'), f0 = root.querySelector('.su-ft');
    if (qq && f0) { qq.classList.remove('su-tight'); f0.style.display = ''; f0.style.bottom = kb() ? '12px' : '';
      if (kb()) { var over = function(){ return q.getBoundingClientRect().bottom + 8 > f0.getBoundingClientRect().top; }; if (over()) qq.classList.add('su-tight'); if (over()) f0.style.display = 'none'; } }
    var bot = sh ? Math.max(0, sh.offsetHeight - 38) : 0; if (!bg) return;
    bg.style.bottom = bot + 'px';
    var art = root.querySelector('.su-in'); if (art) art.style.height = !sh && kb() ? window.innerHeight + 'px' : '100%';   /* behind a question the scenery stays put when the keyboard opens */
    var room = vh - bot, topY = room - (f.b - f.y) * z, need = page === 'goal' ? 70 : page === 'photo' ? 84 : sh ? 18 : 0;
    if (!sh && q) need = q.getBoundingClientRect().bottom - root.getBoundingClientRect().top + 14;
    var box = root.querySelector('.su-f'); if (box) box.style.setProperty('--dn', Math.max(0, Math.round(need - topY)) + 'px');
  }
  ['resize', 'orientationchange'].forEach(function(e){ window.addEventListener(e, function(){ if (page) { render(); fit(); } }); });
  if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
  if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', fit);
  root.addEventListener('focusin', function(){ setTimeout(fit, 80); setTimeout(fit, 350); }); root.addEventListener('focusout', function(){ setTimeout(fit, 80); setTimeout(fit, 350); });

  root.addEventListener('scroll', function(e){ if (e.target === root || (e.target.classList && e.target.classList.contains('su-d'))) { e.target.scrollTop = 0; e.target.scrollLeft = 0; } }, true);

  /* ---------- answers ---------- */
  function err(t, el){
    var e = $('su-err'); if (!e) return; e.textContent = t || ''; e.style.color = ''; e.classList.toggle('on', !!t);
    root.querySelectorAll('.su-i.bad').forEach(function(x){ x.classList.remove('bad'); });
    if (t && el) { var b = el.closest('.su-i'); if (b) b.classList.add('bad'); try { el.focus({ preventScroll: true }); } catch (x) {} }
    fit();
  }
  function busy(on, t){
    sending = on; var b = root.querySelector('.su-btn[data-a="next"]'); if (!b) return;
    if (on) { b.dataset.t = b.innerHTML; b.innerHTML = '<span class="su-sp"></span>' + t; b.disabled = true; } else { if (b.dataset.t) b.innerHTML = b.dataset.t; b.disabled = false; }
    root.querySelectorAll('.su-bk,.su-lk,.su-r').forEach(function(x){ x.disabled = on; });
  }
  var ready = function(f){ if (has('authShowVerify')) return f(); setTimeout(function(){ ready(f); }, 120); };
  function sendEmail(){
    var el = $('su-email'), v = el.value.trim();
    if (!v) return err('Enter your email to continue.', el);
    if (!isValidEmail(v)) return err('Enter a valid email address, like name@example.com.', el);
    if (!getSupabaseClient()) return err('Sign-in is not available right now. Please try again in a moment.');
    err(''); S.email = v; el.blur(); ['auth-li-email', 'auth-m-entry-email'].forEach(function(i){ var x = $(i); if (x) x.value = v; });
    booted = true; authShowVerify(v);
  }
  function paintCode(){
    var i = $('su-code'), b = root.querySelectorAll('#su-otp i'); if (!i) return;
    var v = i.value, on = document.activeElement === i ? Math.min(v.length, 5) : -1;
    b.forEach(function(x, n){ x.textContent = v[n] || ''; x.classList.toggle('on', n === on); });
  }
  function sendCode(){
    var i = $('su-code'); if (!i) return;
    if (i.value.length < 6) { err('Enter all 6 numbers.'); i.focus(); return; }
    authOtpSet(i.value); authSubmitVerify();
  }
  function bad(on){
    if (otpBad === on) return; otpBad = on;
    var t = $('su-ct'); if (t) t.textContent = on ? 'That’s not the code' : 'Check your email';
    var o = $('su-otp'); if (o) o.classList.toggle('bad', on);
    scene();
  }
  /* what the engine says on its (hidden) code page is shown here */
  function syncCode(){
    if (page !== 'code') return;
    var e = $('auth-verify-error'), me = $('su-err'), i = $('su-code'), b = root.querySelector('.su-btn[data-a="code"]'), o = document.querySelector('#auth-panel-verify .auth-cta');
    var to = typeof authPendingEmail !== 'undefined' ? authPendingEmail : '', cs = $('su-cs'), t = 'I sent a 6-digit code to <b>' + E(to || 'your email') + '</b>';
    if (cs && cs.dataset.t !== t) { cs.dataset.t = t; cs.innerHTML = t; }
    var on = e && e.classList.contains('show'), txt = on ? e.textContent : '';
    if (me && me.textContent !== txt) { me.textContent = txt; me.classList.toggle('on', !!txt); me.style.color = (e && e.style.color) || ''; fit(); }
    if (on && !e.style.color && /wrong|incorrect|expired|no longer works/i.test(txt)) {
      if (!otpBad) { bad(true); var s = $('su-otp'); if (s) { s.classList.add('shake'); setTimeout(function(){ s.classList.remove('shake'); }, 500); } if (i) { i.value = ''; i.focus({ preventScroll: true }); paintCode(); } }
    } else if (on && /new code sent/i.test(txt)) bad(false);
    var work = !!(o && o.disabled);
    if (b && b.disabled !== work) { b.disabled = work; b.innerHTML = work ? '<span class="su-sp"></span>Checking' : 'Continue'; if (i) i.readOnly = work; }
    var rb = $('auth-resend-btn'), cd = $('auth-resend-countdown'), rs = $('su-rs'), wait = rb && rb.classList.contains('hidden') && cd ? cd.textContent.trim() : '';
    var sb = $('auth-kp-sug'), pb = $('auth-paste-btn'), sug = sb && sb.classList.contains('on') && pb ? pb.textContent.trim() : '';
    var h = (wait ? '<b style="font-weight:600">' + E(wait) + '</b>' : '<button type="button" class="su-lk" data-a="resend">Resend code</button>') + (sug ? ' &nbsp;<button type="button" class="su-lk" data-a="paste">' + (/^\d+$/.test(sug) ? 'Use ' + E(sug) : E(sug)) + '</button>' : '');
    if (rs && rs.dataset.h !== h) { rs.dataset.h = h; rs.innerHTML = h; }
    var old = $('auth-otp'); if (old && i && old.value.length === 6 && i.value !== old.value && !otpBad && !work) { i.value = old.value; paintCode(); }
  }
  function syncGoogle(){
    var g = gate.querySelector('.auth-google-cta'), b = root.querySelector('[data-a="google"]'); if (!g || !b) return;
    var on = g.classList.contains('is-loading'); if (b.disabled === on) return;
    b.disabled = on; b.innerHTML = on ? '<span class="su-sp"></span>Opening Google' : GG + 'Continue with Google';
  }

  /* username: free or taken, checked while typing */
  var unT = 0, unN = 0;
  function uname(quiet){
    var i = $('su-un'), ok = $('su-uok'); if (!i || !ok) return;
    var v = i.value.trim(), box = i.closest('.su-i'); S.un = v; clearTimeout(unT); var me = ++unN;
    var say = function(t, badOne, free){ ok.textContent = t; ok.classList.toggle('bad', !!badOne); box.classList.toggle('free', !!free); box.classList.toggle('bad', !!badOne && !quiet); fit(); };
    S.free = null; say('');
    if (!v || !has('isUsernameTaken')) return;
    if (USERNAME_INVALID_RE.test(v)) return say(wide ? 'Not allowed' : 'Only letters, numbers, dots and underscores.', true);
    if (v.length < 3) return;
    if (isReservedStitchIdentity(v)) return say(wide ? 'Not allowed' : 'That one is kept for Stittch.', true);
    unT = setTimeout(function(){
      isUsernameTaken(v).then(function(t){
        if (me !== unN || !ok.isConnected) return;
        S.free = !t; S.unFor = v; quiet = false; say(t ? (wide ? 'Taken' : 'Someone has that one.') : (wide ? 'Free' : 'Nobody has taken it'), t, !t);
        if (t && !wide) offer(v, me, ok);
      }).catch(function(){});
    }, 500);
  }
  function base(){ var c = function(s){ s = String(s).toLowerCase(); try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {} return s.replace(/[^a-z0-9]/g, ''); }; return [c(first()), c(S.ln.trim().split(/\s+/).pop() || '')]; }
  function offer(v, me, ok){
    var b = base(), n = String(10 + Math.floor(Math.random() * 89)), l = [b[0] + '.' + b[1], b[1] + '_' + b[0], v + n].filter(function(x, i, a){ return x !== v && x.length > 3 && x.length <= 30 && !USERNAME_INVALID_RE.test(x) && a.indexOf(x) === i; });
    Promise.all(l.map(function(x){ return isUsernameTaken(x).then(function(t){ return t ? '' : x; }, function(){ return ''; }); })).then(function(r){
      r = r.filter(Boolean).slice(0, 2); if (me !== unN || !ok.isConnected || !r.length) return;
      ok.innerHTML = 'Someone has that one. Try:<div class="su-try">' + r.map(function(x){ return '<button type="button" data-a="try" data-u="' + E(x) + '">' + E(x) + '</button>'; }).join('') + '</div>'; fit();
    });
  }

  /* checks, one question at a time. The engine checks everything again at the end */
  function chkName(){
    var a = $('su-fn'), b = $('su-ln'); if (a) S.fn = a.value.trim(); if (b) S.ln = b.value.trim();
    if (!S.fn) return ['Enter your first name.', a]; if (!S.ln) return ['Enter your last name.', b];
    var t = 'Names can only have letters, spaces, hyphens and apostrophes.'; if (!isValidName(S.fn)) return [t, a]; if (!isValidName(S.ln)) return [t, b];
    if (isReservedStitchIdentity(S.fn)) return ['“Stittch” can’t be used as a name.', a]; if (isReservedStitchIdentity(S.ln)) return ['“Stittch” can’t be used as a name.', b];
  }
  function chkUser(){
    var i = $('su-un'); if (i) S.un = i.value.trim();
    if (!S.un) return ['Pick a username.', i]; if (USERNAME_INVALID_RE.test(S.un)) return ['Usernames can only have letters, numbers, dots and underscores.', i];
    if (isReservedStitchIdentity(S.un)) return ['That username is kept for Stittch.', i]; if (S.free === false && S.unFor === S.un) return [wide ? 'Someone has that username. Try another one.' : '', i];
  }
  function chkDob(){
    var d = $('su-dob'), a = $('su-dd');
    if (d) { var p = d.value.split('/'); S.dd = p[0] || ''; S.mm = p[1] || ''; S.yy = p[2] || ''; } else if (a) { S.dd = a.value; S.mm = $('su-mm').value; S.yy = $('su-yy').value; }
    if (S.dd.length === 1) S.dd = '0' + S.dd; if (S.mm.length === 1) S.mm = '0' + S.mm;
    var y = +S.yy, m = +S.mm, n = +S.dd, t = new Date(y, m - 1, n), now = new Date(), el = d || (!n || n > 31 ? a : !m || m > 12 ? $('su-mm') : S.yy.length < 4 ? $('su-yy') : a);
    if (!S.dd && !S.mm && !S.yy) return ['Enter your date of birth.', d || a];
    if (S.yy.length !== 4 || t.getFullYear() !== y || t.getMonth() !== m - 1 || t.getDate() !== n) return ['That date doesn’t look right. Write it as day, month, year.', el];
    if (t > now) return ['Your date of birth can’t be in the future.', d || $('su-yy')];
    var age = now.getFullYear() - y - (now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < n) ? 1 : 0);
    if (age < 13) return ['You need to be at least 13 to use Stittch.', d || $('su-yy')]; if (age > 100) return ['Enter your real date of birth.', d || $('su-yy')];
  }
  function next(){
    if (sending) return; booted = true;
    var k = page, bads = k === 'name' ? chkName() : k === 'user' ? chkUser() : k === 'birth' ? chkDob() : k === 'about' ? (chkName() || chkUser() || chkDob()) : k === 'goal' && !S.goal ? ['Pick one to continue.'] : null;
    if (bads) return err(bads[0], bads[1]);
    err('');
    if (k === 'name') { var b = base(), sug = b[0] && b[1] ? (b[0] + '_' + b[1]).slice(0, 30) : ''; if (!S.un || S.un === S.auto) S.un = S.auto = sug; }
    if (S.step < steps().length - 1) { S.step++; render(); } else finish();
  }
  function goto(k){ var i = steps().indexOf(k); if (i < 0) i = 0; S.step = i; render(true); }
  /* the photo is saved once the account exists (the old page never saved it) */
  var wrapped = false;
  function savePhoto(){
    if (wrapped || !has('authCommitNewAccount')) return; wrapped = true;
    var old = window.authCommitNewAccount;
    window.authCommitNewAccount = async function(){
      var ok = await old.apply(this, arguments), b = S.blob;
      if (ok && b && has('uploadProfilePhotoToStorage')) {
        S.blob = null;
        var job = (async function(){
          try {
            var u = await uploadProfilePhotoToStorage(b); if (!u) u = await uploadProfilePhotoToStorage(b); if (!u) return;
            profileData.photo = u; profileData.photoCleared = false;
            if (has('saveUserStateNow')) try { await saveUserStateNow(); } catch (e) {}
            if (has('syncPublicProfile')) try { await syncPublicProfile(); } catch (e) {}
            if (has('updateNavProfileIcon')) updateNavProfileIcon();
          } catch (e) {}
        })();
        await Promise.race([job, new Promise(function(r){ setTimeout(r, 12000); })]);   /* a slow network must not hold the door */
      }
      return ok;
    };
  }
  async function finish(){
    savePhoto();
    var put = function(i, v){ var x = $(i); if (x) x.value = v; };
    put('auth-cp-fname', S.fn); put('auth-cp-lname', S.ln); put('auth-cp-username', S.un); put('auth-cp-age', S.dd + '/' + S.mm + '/' + S.yy);
    var e = $('auth-complete-profile-error'); if (e) { e.textContent = ''; e.classList.remove('show'); }
    busy(true, 'Setting up'); openFirst(S.goal);
    var fail = '';
    try { await authSubmitCompleteProfile(); } catch (x) { fail = 'Something went wrong. Check your connection and try again.'; }
    if (!shown() || active() !== 'complete-profile') return;
    clearInterval(goT); busy(false);
    var t = (e && e.classList.contains('show') && e.textContent) || fail; if (!t) return;
    var to = /username/i.test(t) ? 'user' : /birth|at least 13/i.test(t) ? 'birth' : /name/i.test(t) ? 'name' : page;
    if (wide) to = to === page ? page : 'about';
    if (to !== page) goto(to);
    if (/already taken/i.test(t)) { S.free = false; S.unFor = S.un; uname(); if (!wide) return; }
    err(t);
  }
  /* "What brings you here?": that page opens first, as soon as the app is ready */
  var goT = 0;
  function openFirst(g){
    clearInterval(goT); if (!g) return; var t0 = Date.now();
    goT = setInterval(function(){
      if (Date.now() - t0 > 90000) return clearInterval(goT);
      var sh = $('app-shell'), tl = $('auth-transition-loading');
      if (shown() || !sh || sh.classList.contains('boot-locked') || (tl && !tl.classList.contains('hidden')) || typeof currentTab === 'undefined') return;
      clearInterval(goT);
      if (currentTab !== 0 || (typeof currentOverlayKind !== 'undefined' && currentOverlayKind)) return;   /* they already went somewhere */
      try { if (g === 'people') switchTab(3); else { switchTab(1); if (g === 'courses' && has('jobsSubTab')) jobsSubTab('courses'); } } catch (e) {}
    }, 250);
  }

  /* ---------- photo ---------- */
  function picked(file){
    if (!file) return; var u = URL.createObjectURL(file), im = new Image();
    im.onload = function(){
      var s = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 640;
      c.getContext('2d').drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, 640, 640); URL.revokeObjectURL(u);
      c.toBlob(function(b){ if (!b) return; S.blob = b; S.pic = c.toDataURL('image/jpeg', .85);
        if (page === 'photo') { var r = root.querySelector('.su-ph'); if (r) r.outerHTML = photoRing(); var l = $('su-later'); if (l) { l.textContent = 'Change photo'; l.dataset.a = 'pick'; } err(''); }
        else { var p = root.querySelector('.su-pr'); if (p) { p.querySelector('.su-ph2').innerHTML = '<img src="' + S.pic + '" alt="">'; p.querySelector('b').textContent = 'Change photo'; } }
      }, 'image/jpeg', .9);
    };
    im.onerror = function(){ URL.revokeObjectURL(u); err('That file is not a picture we can open. Try a JPG or PNG.'); };
    im.src = u;
  }

  /* ---------- taps and typing ---------- */
  function back(){
    if (sending) return; booted = false;
    if (page === 'welcome') return authBackToLanding();
    if (page === 'code') return authGoBackPlain();
    if (S.step > 0) { keep(); S.step--; render(); booted = true; return; }
    authExitOnboarding();
  }
  function authGoBackPlain(){ authForgetPendingVerify(); authShowLogin(); }
  function keep(){ var g = function(i, k){ var x = $(i); if (x) S[k] = x.value.trim(); }; g('su-fn', 'fn'); g('su-ln', 'ln'); g('su-un', 'un'); g('su-dd', 'dd'); g('su-mm', 'mm'); g('su-yy', 'yy'); }
  root.addEventListener('click', function(e){
    var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var a = b.dataset.a;
    if (a === 'google') return ready(function(){ authContinueWithGoogle(); });
    if (a === 'email') return ready(sendEmail);
    if (a === 'terms') return ready(function(){ authShowTerms(true); });
    if (a === 'privacy') return ready(function(){ openFooterInfo('privacy', true); });
    if (a === 'code') return sendCode();
    if (a === 'resend') { bad(false); var i = $('su-code'); if (i) i.value = ''; authResendCode(); paintCode(); syncCode(); if (i) i.focus({ preventScroll: true }); return; }
    if (a === 'paste') return authPasteCode();
    if (a === 'back') return ready(back);
    if (a === 'next') return next();
    if (a === 'pick') return $('su-file').click();
    if (a === 'try') { var u = $('su-un'); u.value = b.dataset.u; return uname(); }
    if (a === 'goal') { S.goal = b.dataset.g; root.querySelectorAll('.su-r').forEach(function(x){ x.setAttribute('aria-checked', x === b); }); err(''); try { if (window.haptic) haptic('light'); } catch (x) {} }
  });
  root.addEventListener('change', function(e){ if (e.target.id !== 'su-file') return; var x = e.target.files && e.target.files[0]; picked(x); e.target.value = ''; });
  root.addEventListener('input', function(e){
    var t = e.target, id = t.id;
    if (id === 'su-code') { t.value = t.value.replace(/\D/g, '').slice(0, 6); paintCode(); if (t.value) { bad(false); var x = $('auth-verify-error'); if (x) x.classList.remove('show'); syncCode(); } if (t.value.length === 6) setTimeout(sendCode, 150); return; }
    if (id === 'su-un') { var s = t.value.replace(/\s+/g, '_'); if (s !== t.value) t.value = s; err(''); uname(); return; }
    if (id === 'su-dob') { if (has('formatTypedDateDigits')) t.value = formatTypedDateDigits(t.value); err(''); return; }
    if (id === 'su-dd' || id === 'su-mm' || id === 'su-yy') { t.value = t.value.replace(/\D/g, ''); err('');
      if (id !== 'su-yy' && (t.value.length === 2 || +t.value > (id === 'su-dd' ? 3 : 1))) $(id === 'su-dd' ? 'su-mm' : 'su-yy').focus({ preventScroll: true }); return; }
    if (id !== 'su-file') err('');
  });
  root.addEventListener('keydown', function(e){
    var t = e.target; if (t.tagName !== 'INPUT') return;
    if (e.key === 'Backspace' && !t.value && (t.id === 'su-mm' || t.id === 'su-yy')) { e.preventDefault(); $(t.id === 'su-yy' ? 'su-mm' : 'su-dd').focus({ preventScroll: true }); return; }
    if (e.key !== 'Enter') return; e.preventDefault();
    if (t.id === 'su-email') return ready(sendEmail); if (t.id === 'su-code') return sendCode(); if (t.id === 'su-fn' && !wide) return $('su-ln').focus({ preventScroll: true }); next();
  });
  ['focusin', 'focusout'].forEach(function(n){ root.addEventListener(n, function(e){ if (e.target.id === 'su-code') setTimeout(paintCode, 0); }); });
  root.addEventListener('pointerdown', function(e){ if (page === 'code' && has('authSugRefresh')) authSugRefresh(); });

  /* ---------- follow the engine ---------- */
  var tick = 0;
  new MutationObserver(function(l){
    if (tick || l.every(function(m){ return root.contains(m.target); })) return;
    tick = 1; Promise.resolve().then(function(){ tick = 0; render(); if (page === 'code') syncCode(); else if (page === 'welcome') syncGoogle(); });
  }).observe(gate, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'disabled', 'style'] });
  render(); setTimeout(function(){ booted = true; }, 1200);
})();
