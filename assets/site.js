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
