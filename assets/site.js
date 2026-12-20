(function () {
  'use strict';
  document.documentElement.classList.add('js');

  /* ---------- theme ---------- */
  var KEY = 'medcmms-theme';
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { saved = null; }
  if (saved === 'dark' || saved === 'light') { root.setAttribute('data-theme', saved); }

  var btn = document.getElementById('theme');
  function isDark() {
    var t = root.getAttribute('data-theme');
    if (t === 'dark') { return true; }
    if (t === 'light') { return false; }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  if (btn) {
    var paint = function () {
      var dark = isDark();
      btn.textContent = dark ? '☀ الوضع الفاتح' : '☾ الوضع الداكن';
      btn.setAttribute('aria-label', dark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن');
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    };
    paint();
    btn.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      paint();
    });
  }

  /* ---------- drive player: poster, availability, open-in-drive ---------- */
  var DRIVE = 'https://drive.google.com/file/d/';

  function setState(player, text) {
    var s = player.querySelector('.player-state');
    if (s) { s.textContent = text; }
  }

  function mountFrame(player, id, title) {
    var frame = document.createElement('iframe');
    frame.src = DRIVE + id + '/preview';
    frame.title = title || 'مشغّل الفيديو';
    frame.allow = 'autoplay; fullscreen; encrypted-media';
    frame.setAttribute('allowfullscreen', '');
    frame.loading = 'eager';
    var play = player.querySelector('.play');
    if (play) { play.replaceWith(frame); } else { player.insertBefore(frame, player.firstChild); }
    setState(player, 'يُشغَّل من درايف داخل الصفحة');
  }

  document.querySelectorAll('.player[data-drive]').forEach(function (player) {
    var id = player.getAttribute('data-drive');
    var name = player.getAttribute('data-title') || 'الفيديو';
    var play = player.querySelector('.play');
    var img = player.querySelector('.poster img');

    // Real poster frame when Drive allows the file to be read; otherwise the
    // designed poster stays and the footer says so plainly.
    if (img) {
      img.addEventListener('load', function () {
        player.classList.add('is-ready');
        setState(player, 'الفيديو متاح — اضغط للتشغيل');
      });
      img.addEventListener('error', function () {
        player.classList.add('is-unavailable');
        setState(player, 'الفيديو غير متاح بالرابط الآن — افتحه في درايف');
        img.remove();
      });
      img.src = 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1200';
    }

    if (play) {
      play.addEventListener('click', function () {
        mountFrame(player, id, 'تشغيل: ' + name);
      });
    }
  });

  /* ---------- overlay player on the timeline ---------- */
  var overlay = null;
  function closeOverlay() {
    if (!overlay) { return; }
    overlay.remove();
    overlay = null;
    document.body.style.overflow = '';
  }
  function openOverlay(id, title) {
    closeOverlay();
    overlay = document.createElement('div');
    overlay.className = 'overlay';

    var box = document.createElement('div');
    box.className = 'overlay-box';

    var head = document.createElement('div');
    head.className = 'overlay-head';
    var h = document.createElement('h2');
    h.textContent = title || 'الفيديو';

    var tools = document.createElement('div');
    tools.className = 'overlay-tools';
    var open = document.createElement('a');
    open.className = 'player-open';
    open.href = DRIVE + id + '/view';
    open.target = '_blank';
    open.rel = 'noopener';
    open.textContent = 'افتح في درايف ↗';
    var close = document.createElement('button');
    close.className = 'overlay-close';
    close.type = 'button';
    close.textContent = 'إغلاق';
    close.addEventListener('click', closeOverlay);

    tools.appendChild(open);
    tools.appendChild(close);
    head.appendChild(h);
    head.appendChild(tools);

    var frame = document.createElement('iframe');
    frame.src = DRIVE + id + '/preview';
    frame.title = title || 'مشغّل الفيديو';
    frame.allow = 'autoplay; fullscreen; encrypted-media';
    frame.setAttribute('allowfullscreen', '');

    var note = document.createElement('p');
    note.className = 'overlay-note';
    note.textContent = 'لو ظهر المشغّل أسود فالملف غير متاح بالرابط بعد — زر «افتح في درايف» يفتحه في تاب جديد.';

    box.appendChild(head);
    box.appendChild(frame);
    box.appendChild(note);
    overlay.appendChild(box);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) { closeOverlay(); } });
    document.body.style.overflow = 'hidden';
    document.body.appendChild(overlay);
  }

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeOverlay(); } });
  document.querySelectorAll('[data-play]').forEach(function (b) {
    b.addEventListener('click', function () {
      openOverlay(b.getAttribute('data-play'), b.getAttribute('data-title'));
    });
  });

  /* ---------- timeline: reveal, progress, active step ---------- */
  var items = Array.prototype.slice.call(document.querySelectorAll('.tl-item'));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.tl-nav a'));
  var fill = document.querySelector('.tl-fill');
  var tl = document.querySelector('.tl');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (items.length && !reduce) {
    items.forEach(function (el, i) { el.style.transitionDelay = Math.min(i, 4) * 45 + 'ms'; });
  }

  function revealPass() {
    var vh = window.innerHeight || 800;
    items.forEach(function (el) {
      if (el.getBoundingClientRect().top < vh * 0.94) { el.classList.add('is-in'); }
    });
  }

  function progressPass() {
    if (!tl || !fill) { return; }
    var vh = window.innerHeight || 800;
    var r = tl.getBoundingClientRect();
    var passed = vh * 0.55 - r.top;
    var pct = Math.max(0, Math.min(1, passed / Math.max(r.height, 1)));
    fill.style.setProperty('--p', (pct * 100).toFixed(2) + '%');
    if (navLinks.length) {
      var active = 0;
      items.forEach(function (el, i) {
        if (el.getBoundingClientRect().top < vh * 0.5) { active = i; }
      });
      navLinks.forEach(function (a, i) { a.setAttribute('aria-current', i === active ? 'true' : 'false'); });
    }
  }

  var raf = 0;
  function onScroll() {
    if (raf) { return; }
    raf = window.requestAnimationFrame(function () {
      raf = 0;
      revealPass();
      progressPass();
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  revealPass();
  progressPass();
  onScroll();
})();

/* ---------- flagship cycle: the work order travelling the loop ---------- */
(function () {
  var root = document.querySelector('.cycle');
  if (!root) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scroller = root.querySelector('.cycle-scroll');
  var svgs = Array.prototype.slice.call(root.querySelectorAll('.cyc-svg'));
  var cap = {
    badge: root.querySelector('[data-cc-badge]'),
    title: root.querySelector('[data-cc-title]'),
    step: root.querySelector('[data-cc-step]'),
    deliv: root.querySelector('[data-cc-deliv]'),
    act: root.querySelector('[data-cc-act]'),
    link: root.querySelector('[data-cc-link]'),
    dots: root.querySelector('[data-cc-dots]')
  };
  var data = svgs[0].querySelectorAll('.cyc-st');
  var N = data.length;
  var ctrls = [];
  var idx = 0, playing = false, timer = 0, raf = 0;

  function build(svg) {
    var path = svg.querySelector('.cyc-track');
    var prog = svg.querySelector('.cyc-progress');
    var token = svg.querySelector('.cyc-token');
    var nodes = Array.prototype.slice.call(svg.querySelectorAll('.cyc-st'));
    return { svg: svg, path: path, prog: prog, token: token, nodes: nodes, L: 0, lens: [] };
  }
  function measure(c) {
    var L = 0;
    try { L = c.path.getTotalLength(); } catch (e) { L = 0; }
    if (!L) return false;
    c.L = L;
    c.prog.style.strokeDasharray = L + ' ' + L;
    c.lens = c.nodes.map(function (n) {
      var x = +n.getAttribute('data-x'), y = +n.getAttribute('data-y');
      var best = 0, bd = Infinity;
      for (var s = 0; s <= 600; s++) {
        var p = c.path.getPointAtLength(L * s / 600);
        var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
        if (d < bd) { bd = d; best = s; }
      }
      return L * best / 600;
    });
    return true;
  }
  function draw(c, len) {
    if (!c.L) { if (!measure(c)) return; }
    var d = Math.min(c.L, len + 44);
    var p = c.path.getPointAtLength(d);
    var a = c.path.getPointAtLength(Math.max(0, d - 3));
    var b = c.path.getPointAtLength(Math.min(c.L, d + 3));
    var tx = b.x - a.x, ty = b.y - a.y, tl = Math.sqrt(tx * tx + ty * ty) || 1;
    var off = c.svg.classList.contains('cyc-v') ? 30 : -26;
    var nx = (ty / tl) * off, ny = (-tx / tl) * off;
    c.token.setAttribute('transform', 'translate(' + (p.x + nx).toFixed(1) + ',' + (p.y + ny).toFixed(1) + ')');
    c.prog.style.strokeDashoffset = (c.L - len).toFixed(1);
  }
  function paint(i) {
    ctrls.forEach(function (c) {
      c.nodes.forEach(function (n, k) { n.classList.toggle('active', k === i); });
    });
  }
  function caption(i) {
    var d = data[i];
    cap.badge.textContent = d.getAttribute('data-h');
    cap.title.textContent = d.getAttribute('data-from') + ' ← ' + d.getAttribute('data-to');
    cap.step.textContent = 'الخطوة ' + (i + 1) + ' من ' + N;
    cap.deliv.textContent = d.getAttribute('data-deliv');
    cap.act.textContent = d.getAttribute('data-act');
    cap.link.textContent = 'شاهد في فيديو ' + d.getAttribute('data-rname') + ' · ' + d.getAttribute('data-dur');
    cap.link.setAttribute('href', 'videos/' + d.getAttribute('data-slug') + '.html');
    Array.prototype.forEach.call(cap.dots.children, function (b, k) {
      b.setAttribute('aria-current', k === i ? 'true' : 'false');
    });

  }
  function scrollToActive(i) {
    if (!scroller || scroller.scrollHeight <= scroller.clientHeight + 4) return;
    var c = ctrls.filter(function (x) { return x.svg.offsetParent !== null; })[0] || ctrls[0];
    var n = c.nodes[i];
    var y = +n.getAttribute('data-y');
    var scale = c.svg.getBoundingClientRect().height / c.svg.viewBox.baseVal.height;
    var target = y * scale - scroller.clientHeight / 2;
    scroller.scrollTo({ top: Math.max(0, target), behavior: reduce ? 'auto' : 'smooth' });
  }
  function go(i, animate) {
    idx = (i + N) % N;
    paint(idx); caption(idx);
    var target = null;
    ctrls.forEach(function (c) {
      if (!c.L) measure(c);
      if (c.L) target = c.lens[idx];
    });
    if (target === null) return;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    var start = null;
    var from = ctrls.map(function (c) { return c.last === undefined ? c.lens[0] : c.last; });
    var dur = (animate && !reduce) ? 820 : 0;
    if (!dur) {
      ctrls.forEach(function (c) { c.last = c.lens[idx]; draw(c, c.last); });
      scrollToActive(idx);
      return;
    }
    function frame(ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / dur);
      var e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      ctrls.forEach(function (c, k) {
        if (!c.L) return;
        c.last = from[k] + (c.lens[idx] - from[k]) * e;
        draw(c, c.last);
      });
      if (t < 1) { raf = requestAnimationFrame(frame); }
      else { raf = 0; scrollToActive(idx); }
    }
    raf = requestAnimationFrame(frame);
  }
  function tick() {
    timer = setTimeout(function () {
      if (!playing) return;
      go(idx + 1, true);
      tick();
    }, 2600);
  }
  function setPlaying(on) {
    playing = on;
    var b = root.querySelector('[data-cycle="toggle"]');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    root.querySelector('[data-cycle-icon]').textContent = on ? '❚❚' : '▶';
    root.querySelector('[data-cycle-label]').textContent = on ? 'إيقاف مؤقت' : 'تشغيل الدورة';
    clearTimeout(timer);
    if (on) { if (idx === N - 1) go(0, true); tick(); }
  }

  ctrls = svgs.map(build);
  ctrls.forEach(function (c) { measure(c); });

  for (var k = 0; k < N; k++) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'الخطوة ' + (k + 1));
    b.setAttribute('data-go', k);
    cap.dots.appendChild(b);
  }
  cap.dots.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go]');
    if (!t) return;
    setPlaying(false);
    go(+t.getAttribute('data-go'), true);
  });
  root.querySelectorAll('.cyc-st').forEach(function (n) {
    n.addEventListener('click', function () {
      setPlaying(false);
      go(+n.getAttribute('data-i'), true);
    });
  });
  root.querySelector('[data-cycle="toggle"]').addEventListener('click', function () { setPlaying(!playing); });
  root.querySelector('[data-cycle="restart"]').addEventListener('click', function () { setPlaying(false); go(0, true); });
  root.querySelector('[data-cycle="prev"]').addEventListener('click', function () { setPlaying(false); go(idx - 1, true); });
  root.querySelector('[data-cycle="next"]').addEventListener('click', function () { setPlaying(false); go(idx + 1, true); });
  window.addEventListener('resize', function () { ctrls.forEach(function (c) { c.L = 0; }); go(idx, false); });

  go(0, false);
  if (!reduce) {
    var started = false;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting && !started && window.matchMedia('(min-width: 761px)').matches) {
          started = true; setPlaying(true);
        } else if (!en.isIntersecting && playing) {
          setPlaying(false);
        } else if (en.isIntersecting && started && !playing) {
          setPlaying(true);
        }
      });
    }, { threshold: 0.2 });
    io.observe(root);
  }
})();
