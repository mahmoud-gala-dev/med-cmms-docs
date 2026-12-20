(function () {
  var KEY = 'medcmms-theme';
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { saved = null; }
  if (saved === 'dark' || saved === 'light') { root.setAttribute('data-theme', saved); }

  var btn = document.getElementById('theme');
  if (btn) {
    var label = function () {
      var dark = root.getAttribute('data-theme') === 'dark' ||
        (!root.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
      btn.textContent = dark ? 'فاتح' : 'داكن';
      btn.setAttribute('aria-label', dark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن');
    };
    label();
    btn.addEventListener('click', function () {
      var dark = root.getAttribute('data-theme') === 'dark' ||
        (!root.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
      var next = dark ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      label();
    });
  }

  // Load the Drive preview only when the reader asks for it: the iframe is heavy and a
  // restricted file shows a black frame, so the button explains itself first.
  document.querySelectorAll('.player[data-drive]').forEach(function (box) {
    var button = box.querySelector('.play');
    if (!button) { return; }
    button.addEventListener('click', function () {
      var id = box.getAttribute('data-drive');
      var frame = document.createElement('iframe');
      frame.src = 'https://drive.google.com/file/d/' + id + '/preview';
      frame.title = button.getAttribute('aria-label') || 'مشغّل الفيديو';
      frame.allow = 'autoplay; fullscreen';
      frame.setAttribute('allowfullscreen', '');
      frame.loading = 'lazy';
      button.replaceWith(frame);
    });
  });
})();

// A play action on the gallery card itself: open the Drive preview in an overlay,
// so the reader can watch without leaving the list.
(function () {
  var overlay = null;
  function close() {
    if (!overlay) { return; }
    overlay.remove();
    overlay = null;
    document.body.style.overflow = '';
  }
  function open(id, title) {
    close();
    overlay = document.createElement('div');
    overlay.className = 'overlay';
    var box = document.createElement('div');
    box.className = 'overlay-box';
    var head = document.createElement('div');
    head.className = 'overlay-head';
    var h = document.createElement('h2');
    h.textContent = title || 'الفيديو';
    var btn = document.createElement('button');
    btn.className = 'overlay-close';
    btn.type = 'button';
    btn.textContent = 'إغلاق';
    btn.addEventListener('click', close);
    head.appendChild(h);
    head.appendChild(btn);
    var frame = document.createElement('iframe');
    frame.src = 'https://drive.google.com/file/d/' + id + '/preview';
    frame.title = title || 'مشغّل الفيديو';
    frame.allow = 'autoplay; fullscreen';
    frame.setAttribute('allowfullscreen', '');
    box.appendChild(head);
    box.appendChild(frame);
    overlay.appendChild(box);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) { close(); } });
    document.body.style.overflow = 'hidden';
    document.body.appendChild(overlay);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); } });
  document.querySelectorAll('[data-play]').forEach(function (b) {
    b.addEventListener('click', function () { open(b.getAttribute('data-play'), b.getAttribute('data-title')); });
  });
})();
