// Small enhancements for the Koeble Effect site. The site works without them.
(function () {
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  if (toggle && header) {
    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  document.querySelectorAll('.sub-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.has-sub');
      var open = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  // Escape closes open menus (and dismisses a menu shown on hover) — WCAG 1.4.13
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.has-sub').forEach(function (item) {
      var btn = item.querySelector('.sub-toggle');
      if (item.classList.contains('is-open') && btn) { item.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); if (item.contains(document.activeElement)) btn.focus(); }
      if (item.matches(':hover')) item.classList.add('is-dismissed');
    });
    if (header && header.classList.contains('nav-open')) { header.classList.remove('nav-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
  });
  document.querySelectorAll('.has-sub').forEach(function (item) {
    item.addEventListener('mouseleave', function () { item.classList.remove('is-dismissed'); });
    item.addEventListener('focusin', function () { item.classList.remove('is-dismissed'); });
  });

  // Keep embedded videos and widgets in their own shape (e.g. square weather maps)
  document.querySelectorAll('.prose iframe[width][height]').forEach(function (f) {
    var w = parseFloat(f.getAttribute('width')), h = parseFloat(f.getAttribute('height'));
    if (w > 0 && h > 0) f.style.aspectRatio = w + ' / ' + h;
  });

  // Click-to-load embeds (see lib/privacy-embeds.js): nothing third-party loads until the visitor asks.
  document.querySelectorAll('.embed').forEach(function (box) {
    var btn = box.querySelector('.embed__load');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (box.dataset.embedSrc) {
        var f = document.createElement('iframe');
        f.src = box.dataset.embedSrc;
        f.title = box.dataset.embedTitle || 'Embedded content';
        f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
        f.setAttribute('allowfullscreen', '');
        f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        var w = parseFloat(box.dataset.embedW), h = parseFloat(box.dataset.embedH);
        if (w > 0 && h > 0) f.style.aspectRatio = w + ' / ' + h;
        box.replaceWith(f);
        f.focus();
      } else if (box.dataset.embedScript) {
        var tpl = box.querySelector('template');
        var holder = document.createElement('div');
        if (tpl) holder.appendChild(tpl.content.cloneNode(true));
        box.replaceWith(holder);
        var s = document.createElement('script');
        s.src = box.dataset.embedScript;
        s.async = true;
        document.body.appendChild(s);
      }
    });
  });

  // "Copy link" share button
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var label = btn.querySelector('span');
      var done = function () { if (label) { label.textContent = 'Copied!'; setTimeout(function () { label.textContent = 'Copy link'; }, 2000); } };
      if (navigator.clipboard) navigator.clipboard.writeText(btn.dataset.copy).then(done, function () {});
    });
  });
})();
