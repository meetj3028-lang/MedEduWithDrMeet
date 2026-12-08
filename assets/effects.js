/* MedEduWithDrMeet interactive effects. Original code, no libraries. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raf = window.requestAnimationFrame.bind(window);

  function onScreen(el, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, { rootMargin: '80px' }).observe(el);
  }

  /* ---------- Scroll reveals: genie cards (5) and clip-path reveals (8) ---------- */
  function reveals() {
    var items = [].slice.call(document.querySelectorAll('[data-fx="genie"],[data-fx="clip"],[data-fx="iris"]'));
    if (!items.length || reduce || !('IntersectionObserver' in window)) return;
    items.forEach(function (el) { el.classList.add('fx-' + el.dataset.fx, 'fx-pre'); });
    // An element fully hidden by its own clip-path never counts as intersecting,
    // so clip/iris reveals watch their parent instead.
    var map = new Map();
    items.forEach(function (el) {
      var watch = el.dataset.fx === 'genie' ? el : el.parentElement;
      if (!map.has(watch)) map.set(watch, []);
      map.get(watch).push(el);
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        (map.get(e.target) || []).forEach(function (el) {
          var delay = +(el.dataset.fxDelay || 0);
          setTimeout(function () { el.classList.remove('fx-pre'); el.classList.add('fx-in'); }, delay);
        });
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    map.forEach(function (_, watch) { io.observe(watch); });
  }

  /* ---------- Hero: liquid lens reveal (1) + flickable blood cells (3) ---------- */
  function hero() {
    var h = document.querySelector('.hero[data-fx-hero]');
    if (!h || reduce) return;
    var lens = document.createElement('div'); lens.className = 'fx-lens';
    var ring = document.createElement('div'); ring.className = 'fx-lens-ring';
    var cv = document.createElement('canvas'); cv.className = 'fx-cells'; cv.setAttribute('aria-hidden', 'true');
    var hint = document.createElement('div'); hint.className = 'fx-hint'; hint.setAttribute('aria-hidden', 'true');
    hint.textContent = (window.matchMedia('(hover:hover)').matches ? 'Move your cursor' : 'Drag your finger') + ' · flick the cells';
    h.insertBefore(cv, h.firstChild); h.insertBefore(lens, h.firstChild); h.appendChild(ring); h.appendChild(hint);

    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cells = [], visible = true;
    function size() {
      var r = h.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function makeCells() {
      var n = W < 600 ? 9 : 15; cells = [];
      for (var i = 0; i < n; i++) {
        var wbc = i % 7 === 3;
        cells.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4,
          r: wbc ? 20 + Math.random() * 6 : 13 + Math.random() * 13, a: Math.random() * 6.28, va: (Math.random() - .5) * .01,
          tilt: .55 + Math.random() * .45, wbc: wbc });
      }
    }
    size(); makeCells();
    window.addEventListener('resize', function () { size(); });

    // pointer state, smoothed for the "liquid" feel
    var p = { x: -999, y: -999, tx: -999, ty: -999, vx: 0, vy: 0, active: false, r: 130 };
    function local(e) { var r = h.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    h.addEventListener('pointermove', function (e) {
      var q = local(e); p.vx = q.x - p.tx; p.vy = q.y - p.ty; p.tx = q.x; p.ty = q.y;
      if (!p.active) { p.x = q.x; p.y = q.y; p.active = true; lens.classList.add('on'); ring.classList.add('on'); }
    }, { passive: true });
    h.addEventListener('pointerleave', function () { p.active = false; lens.classList.remove('on'); ring.classList.remove('on'); });
    h.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') { p.active = false; lens.classList.remove('on'); ring.classList.remove('on'); } });
    h.addEventListener('pointerdown', function (e) {
      var q = local(e);
      p.tx = p.x = q.x; p.ty = p.y = q.y; p.active = true; lens.classList.add('on'); ring.classList.add('on');
      cells.forEach(function (c) { // flick: radial impulse from the tap
        var dx = c.x - q.x, dy = c.y - q.y, d = Math.hypot(dx, dy) || 1;
        if (d < 220) { var f = (220 - d) / 220 * 9; c.vx += dx / d * f; c.vy += dy / d * f; c.va += (Math.random() - .5) * .15; }
      });
    }, { passive: true });
    onScreen(h, function (v) { visible = v; });

    function drawCell(c) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a); ctx.scale(1, c.tilt);
      if (c.wbc) {
        var g = ctx.createRadialGradient(0, 0, 2, 0, 0, c.r);
        g.addColorStop(0, 'rgba(196,181,253,.55)'); g.addColorStop(1, 'rgba(226,232,240,.18)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, c.r, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(139,92,246,.35)';
        ctx.beginPath(); ctx.arc(-c.r * .25, -c.r * .1, c.r * .32, 0, 6.283); ctx.arc(c.r * .28, c.r * .12, c.r * .28, 0, 6.283); ctx.fill();
      } else {
        var g2 = ctx.createRadialGradient(0, 0, c.r * .15, 0, 0, c.r);
        g2.addColorStop(0, 'rgba(251,113,133,.16)'); g2.addColorStop(.55, 'rgba(244,63,94,.42)'); g2.addColorStop(1, 'rgba(190,18,60,.5)');
        ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, 0, c.r, 0, 6.283); ctx.fill();
      }
      ctx.restore();
    }

    function tick() {
      if (visible && !document.hidden) {
        // liquid lens follow
        p.x += (p.tx - p.x) * .14; p.y += (p.ty - p.y) * .14;
        var speed = Math.min(Math.hypot(p.vx, p.vy), 60); p.vx *= .85; p.vy *= .85;
        p.r += ((W < 600 ? 95 : 130) + speed * 1.4 - p.r) * .1;
        lens.style.setProperty('--x', p.x + 'px'); lens.style.setProperty('--y', p.y + 'px'); lens.style.setProperty('--r', p.r + 'px');
        ring.style.left = p.x + 'px'; ring.style.top = p.y + 'px'; ring.style.setProperty('--r', p.r + 'px');

        ctx.clearRect(0, 0, W, H);
        for (var i = 0; i < cells.length; i++) {
          var c = cells[i];
          if (p.active) { // cursor pushes cells like a current
            var dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy);
            if (d < 110 && d > 0) { c.vx += dx / d * .35 + p.vx * .02; c.vy += dy / d * .35 + p.vy * .02; }
          }
          for (var j = i + 1; j < cells.length; j++) { // soft collisions
            var o = cells[j], ex = o.x - c.x, ey = o.y - c.y, dd = Math.hypot(ex, ey), min = c.r + o.r;
            if (dd < min && dd > 0) { var push = (min - dd) / dd * .05; c.vx -= ex * push; c.vy -= ey * push; o.vx += ex * push; o.vy += ey * push; }
          }
          c.vx = c.vx * .985 + (Math.random() - .5) * .02; c.vy = c.vy * .985 + (Math.random() - .5) * .02 - .003;
          c.x += c.vx; c.y += c.vy; c.a += c.va; c.va *= .995;
          if (c.x < c.r) { c.x = c.r; c.vx = Math.abs(c.vx) * .8; } if (c.x > W - c.r) { c.x = W - c.r; c.vx = -Math.abs(c.vx) * .8; }
          if (c.y < c.r) { c.y = c.r; c.vy = Math.abs(c.vy) * .8; } if (c.y > H - c.r) { c.y = H - c.r; c.vy = -Math.abs(c.vy) * .8; }
          drawCell(c);
        }
      }
      raf(tick);
    }
    raf(tick);
  }

  /* ---------- Cylinder carousel (9) ---------- */
  function cylinder() {
    var stage = document.querySelector('.fx-cyl-stage');
    if (!stage) return;
    var ring = stage.querySelector('.fx-cyl'), cards = [].slice.call(stage.querySelectorAll('.fx-cyl-card'));
    if (reduce || cards.length < 5) { stage.classList.add('static'); return; }
    var n = cards.length, step = 360 / n, rot = 0, vel = 0, drag = null, moved = 0, visible = true, idle = 0;
    function layout() {
      var w = cards[0].offsetWidth, R = Math.round((w + 18) / (2 * Math.tan(Math.PI / n)));
      ring.style.transform = 'translateZ(' + (-R) + 'px)';
      ring.dataset.r = R;
    }
    function render() {
      var R = +ring.dataset.r;
      for (var i = 0; i < n; i++) {
        var a = i * step + rot, rel = ((a % 360) + 540) % 360 - 180, front = Math.cos(rel * Math.PI / 180);
        cards[i].style.transform = 'rotateY(' + a + 'deg) translateZ(' + R + 'px)';
        cards[i].style.opacity = (0.35 + 0.65 * Math.max(front, 0)).toFixed(2);
        cards[i].style.pointerEvents = front > .7 ? 'auto' : 'none';
      }
    }
    layout(); render();
    window.addEventListener('resize', function () { layout(); render(); });
    stage.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, r: rot, t: performance.now() }; moved = 0; vel = 0; stage.classList.add('dragging'); });
    window.addEventListener('pointermove', function (e) {
      if (!drag) return; var dx = e.clientX - drag.x; moved = Math.max(moved, Math.abs(dx));
      var nr = drag.r + dx * .35; vel = nr - rot; rot = nr; idle = 0;
    });
    window.addEventListener('pointerup', function () { drag = null; stage.classList.remove('dragging'); });
    stage.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    stage.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { vel = 4; } if (e.key === 'ArrowRight') { vel = -4; } });
    onScreen(stage, function (v) { visible = v; });
    (function tick() {
      if (visible && !document.hidden) {
        if (!drag) { rot += vel; vel *= .94; idle++; if (idle > 90 && Math.abs(vel) < .05) rot -= .12; }
        render();
      }
      raf(tick);
    })();
  }

  /* ---------- 3D flip PDF books (6) ---------- */
  function books() {
    [].slice.call(document.querySelectorAll('.fx-book')).forEach(function (b) {
      b.addEventListener('click', function () { b.classList.toggle('flipped'); });
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.classList.toggle('flipped'); } });
    });
  }


  /* ---------- Blood-vessel tunnel (7) ---------- */
  function tunnel() {
    var sec = document.querySelector('.fx-tunnel');
    if (!sec || reduce) return;
    var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); sec.insertBefore(cv, sec.firstChild);
    var ctx = cv.getContext('2d'), W, H, dpr = Math.min(window.devicePixelRatio || 1, 2), visible = false, t = 0, boost = 0, lastY = window.scrollY;
    function size() { var r = sec.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); window.addEventListener('resize', size);
    var rings = [], cells = [], NR = 28, NC = W < 600 ? 26 : 42;
    for (var i = 0; i < NR; i++) rings.push(i / NR);
    function newCell(z) { var a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * .8; return { x: Math.cos(a) * d, y: Math.sin(a) * d, z: z == null ? Math.random() : z, rot: Math.random() * 6.283, vr: (Math.random() - .5) * .04, wbc: Math.random() < .08 }; }
    for (var j = 0; j < NC; j++) cells.push(newCell());
    window.addEventListener('scroll', function () { var y = window.scrollY; boost = Math.min(boost + Math.abs(y - lastY) * .00012, .03); lastY = y; }, { passive: true });
    onScreen(sec, function (v) { visible = v; });
    function centre(z) { return { x: W / 2 + Math.sin(t * .7 + z * 4) * W * .07 * z, y: H / 2 + Math.cos(t * .5 + z * 3) * H * .06 * z }; }
    (function tick() {
      if (visible && !document.hidden) {
        var speed = .0035 + boost; boost *= .96; t += .016;
        ctx.clearRect(0, 0, W, H);
        var base = Math.min(W, H) * .5;
        for (var i = 0; i < rings.length; i++) {
          rings[i] -= speed; if (rings[i] <= .02) rings[i] += 1;
        }
        rings.slice().sort(function (a, b) { return b - a; }).forEach(function (z) {
          var c = centre(z), r = base / (z * 3.2 + .12), a = Math.min(1, (1 - z) * 1.1) * .55;
          ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * .92, 0, 0, 6.283);
          ctx.strokeStyle = 'rgba(244,63,94,' + a.toFixed(3) + ')'; ctx.lineWidth = Math.max(1, 5 * (1 - z)); ctx.stroke();
        });
        cells.sort(function (a, b) { return b.z - a.z; });
        for (var k = 0; k < cells.length; k++) {
          var p = cells[k]; p.z -= speed * 1.6; p.rot += p.vr;
          if (p.z <= .03) { cells[k] = newCell(1); continue; }
          var c2 = centre(p.z), s = 1 / (p.z * 3.2 + .12), x = c2.x + p.x * base * s, y = c2.y + p.y * base * s, rad = 10 * s, al = Math.min(1, (1 - p.z) * 1.4);
          if (x < -rad || x > W + rad || y < -rad || y > H + rad) continue;
          ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.scale(1, .6); ctx.globalAlpha = al * .85;
          var g = ctx.createRadialGradient(0, 0, rad * .15, 0, 0, rad);
          if (p.wbc) { g.addColorStop(0, '#e9d5ff'); g.addColorStop(1, 'rgba(226,232,240,.4)'); }
          else { g.addColorStop(0, '#fb7185'); g.addColorStop(.6, '#e11d48'); g.addColorStop(1, '#9f1239'); }
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rad, 0, 6.283); ctx.fill(); ctx.restore();
        }
        var v = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * .6);
        v.addColorStop(0, 'rgba(11,27,48,.55)'); v.addColorStop(.35, 'rgba(11,27,48,0)'); v.addColorStop(1, 'rgba(11,27,48,.65)');
        ctx.globalAlpha = 1; ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
      }
      raf(tick);
    })();
  }

  function start() { reveals(); hero(); cylinder(); books(); tunnel(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
