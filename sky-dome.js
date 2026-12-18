/* Sky dome: a draggable 360° sky that sits behind the sign-up / log-in screens (#auth-gate), on phones and desktop.
   - three.js is loaded on demand, only while the auth gate is on screen.
   - If WebGL or the script is unavailable, nothing changes: the original white/swirl screens stay as they were.
   - Rendering stops (and the WebGL context is released) as soon as the gate is hidden, i.e. once the person is in the app. */
(function () {
  'use strict';
  var THREE_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  var IMG_SRC = 'assets/sky-dome.jpg';

  var gate, host;
  var SNAP_KEY = 'stx-sky-snap-' + (window.innerWidth < 700 ? 'p' : 'd');
  // Keep a small copy of the first sky frame so the next visit can show it instantly
  function saveSnap(canvas) {
    try {
      var w = Math.min(canvas.width, 720), h = Math.max(1, Math.round(canvas.height * w / canvas.width));
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(canvas, 0, 0, w, h);
      localStorage.setItem(SNAP_KEY, c.toDataURL('image/jpeg', 0.72));
    } catch (e) {}
  }
  var threeLoading = null;
  var live = null; // { renderer, scene, camera, tex, raf, ro, cleanup }

  function reducedMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }

  function gateVisible() {
    if (!gate || !document.body.contains(gate)) return false;
    var c = gate.classList;
    if (c.contains('auth-hidden') || c.contains('auth-gone')) return false;
    if (document.documentElement.classList.contains('installed-boot')) return false;
    if (document.documentElement.classList.contains('oauth-returning') &&
        !document.documentElement.classList.contains('oauth-onboarding')) return false;
    return true;
  }

  function loadThree() {
    if (window.THREE) return Promise.resolve();
    if (threeLoading) return threeLoading;
    threeLoading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = THREE_SRC;
      s.async = true;
      s.onload = resolve;
      s.onerror = function () { threeLoading = null; reject(new Error('three.js failed to load')); };
      document.head.appendChild(s);
    });
    return threeLoading;
  }

  function webglOK() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }

  function start() {
    if (live || !gateVisible() || !webglOK()) return;
    var token = {}; live = token; // guards against stop() being called while three.js is still loading
    loadThree().then(function () {
      if (live !== token || !gateVisible()) { if (live === token) live = null; return; }
      build(token);
    }).catch(function () { if (live === token) live = null; });
  }

  function build(token) {
    var THREE = window.THREE;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch (e) { live = null; return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.5 : 2));
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);

    var geo = new THREE.SphereGeometry(500, 64, 48);
    geo.scale(-1, 1, 1); // view the sphere from the inside
    var mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    // Texture mirrors horizontally so there is no seam
    var tex = new THREE.TextureLoader().load(IMG_SRC, function () {
      if (live !== token) return;
      mat.map = tex; mat.needsUpdate = true;
      host.classList.add('on');
      gate.classList.add('has-sky');
      dirty = true;
      token.texReady = true;
    }, undefined, function () { /* image missing: leave the original screens untouched */ });
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.repeat.set(2, 1);

    // Phones: the sky is static (no drift, no dragging). Desktop: slow drift + drag.
    function isPhone() { return window.innerWidth < 700; }
    var lon = 0, lat = isPhone() ? -14 : 3, dragging = false, px = 0, py = 0, userTouched = false, dirty = true;
    var idle = !reducedMotion();
    var last = performance.now();

    function resize() {
      var w = host.clientWidth || window.innerWidth, h = host.clientHeight || window.innerHeight;
      renderer.setSize(w, h, true);
      camera.aspect = w / h;
      camera.fov = w / h < 0.8 ? 95 : 75; // portrait phones get a wider view
      camera.updateProjectionMatrix();
      dirty = true;
    }
    resize();
    var ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(host); }
    else window.addEventListener('resize', resize);

    // Drag the sky from the empty space around the card (never from the form itself, so typing and scrolling are untouched)
    function noSelect(e) { e.preventDefault(); }
    function onDown(e) {
      if (isPhone()) return;
      var t = e.target;
      if (t !== gate && !(t.classList && t.classList.contains('auth-scroll-inner'))) return;
      dragging = true; userTouched = true; px = e.clientX; py = e.clientY;
      try { gate.setPointerCapture(e.pointerId); } catch (err) {}
      // Don't let the drag highlight the text on the card
      gate.classList.add('sky-grabbing');
      document.addEventListener('selectstart', noSelect);
      try { var sel = window.getSelection(); if (sel) sel.removeAllRanges(); } catch (err) {}
    }
    function onMove(e) {
      if (!dragging) return;
      var k = camera.fov / (window.innerHeight || 800);
      lon -= (e.clientX - px) * k;
      lat += (e.clientY - py) * k;
      lat = Math.max(-85, Math.min(85, lat));
      px = e.clientX; py = e.clientY;
      dirty = true;
    }
    function onUp() {
      dragging = false; if (gate.classList.contains('sky-grabbing')) gate.classList.remove('sky-grabbing');
      document.removeEventListener('selectstart', noSelect);
    }
    function onWheel(e) {
      if (isPhone()) return;
      var t = e.target;
      if (t !== gate && !(t.classList && t.classList.contains('auth-scroll-inner'))) return;
      camera.fov = Math.max(30, Math.min(100, camera.fov + e.deltaY * 0.05));
      camera.updateProjectionMatrix();
      dirty = true;
    }
    gate.addEventListener('pointerdown', onDown);
    gate.addEventListener('pointermove', onMove);
    gate.addEventListener('pointerup', onUp);
    gate.addEventListener('pointercancel', onUp);
    gate.addEventListener('wheel', onWheel, { passive: true });

    function frame(now) {
      if (live !== token) return;
      token.raf = requestAnimationFrame(frame);
      var dt = Math.min(0.1, (now - last) / 1000); last = now;
      var drifting = idle && !dragging && !isPhone();
      if (drifting) lon += dt * (userTouched ? 1.5 : 4); // slow drift so the page feels alive (desktop only)
      if (!drifting && !dirty) return; // phones: draw only when something changed
      dirty = false;
      var phi = THREE.MathUtils.degToRad(90 - lat);
      var theta = THREE.MathUtils.degToRad(lon);
      camera.lookAt(
        500 * Math.sin(phi) * Math.cos(theta),
        500 * Math.cos(phi),
        500 * Math.sin(phi) * Math.sin(theta)
      );
      renderer.render(scene, camera);
      if (token.texReady && !token.shown) {   // first real frame: remember it, then fade the 3D sky in over the still picture
        token.shown = true;
        if (!userTouched) saveSnap(renderer.domElement);
        renderer.domElement.classList.add('ready');
      }
    }
    token.raf = requestAnimationFrame(frame);

    token.cleanup = function () {
      cancelAnimationFrame(token.raf);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
      gate.removeEventListener('pointerdown', onDown);
      gate.removeEventListener('pointermove', onMove);
      gate.removeEventListener('pointerup', onUp);
      gate.removeEventListener('pointercancel', onUp);
      gate.removeEventListener('wheel', onWheel);
      if (gate.classList.contains('sky-grabbing')) gate.classList.remove('sky-grabbing');
      document.removeEventListener('selectstart', noSelect);
      try { tex.dispose(); mat.dispose(); geo.dispose(); renderer.dispose(); } catch (e) {}
      try { var lose = renderer.getContext().getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); } catch (e) {}
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    };
  }

  function stop(keepLook) {
    var l = live; live = null;
    if (l && l.cleanup) l.cleanup();
    if (keepLook) return;   // tab hidden only: the still sky stays, so coming back is never blank
    if (host && host.classList.contains('on')) host.classList.remove('on');
    // Only touch the class when it is really there: even a no-op classList.remove() re-fires the
    // MutationObserver on #auth-gate below, which calls stop() again, forever (froze the whole page).
    if (gate && gate.classList.contains('has-sky')) gate.classList.remove('has-sky');
  }

  function sync() { if (gateVisible()) start(); else if (live || (gate && gate.classList.contains('has-sky')) || (host && host.classList.contains('on'))) stop(); }

  function init() {
    gate = document.getElementById('auth-gate');
    host = document.getElementById('auth-sky');
    if (!gate || !host) return;
    sync();
    // The gate shows/hides itself by toggling classes (sign in, sign out, delete account…)
    new MutationObserver(sync).observe(gate, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', function () {
      if (!live) return;
      if (document.hidden) { stop(true); } else { sync(); }
    });
  }

  var inited = false;
  function initOnce() { if (inited) return; inited = true; init(); }
  function gateInPage() { return !!(document.getElementById('auth-gate') && document.getElementById('auth-sky')); }
  if (gateInPage()) initOnce();
  else {
    // This file loads early (async): wait only until the sign-up screen has been parsed, not for every script
    var mo = new MutationObserver(function () { if (gateInPage()) { mo.disconnect(); initOnce(); } });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', function () { mo.disconnect(); initOnce(); });
  }
})();
