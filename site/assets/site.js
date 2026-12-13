// Mobile menu, CAS photo carousel, same-page jump animation, "on this page"
// highlighting and section fade-in. The site works without this file.
document.documentElement.classList.add('js');

(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var btn = document.querySelector('.menu-toggle');
  var nav = document.querySelector('.tabs');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    });
  }

  // Tab dropdowns (desktop). A short pause before opening means sweeping the
  // cursor across the tab bar doesn't pop menus open, and a short pause before
  // closing lets the cursor cross the gap into the menu. Once one menu is open,
  // moving to the next tab switches straight away.
  var desktop = window.matchMedia('(min-width: 861px)');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  function setOpen(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('is-open', on);
      var a = t.querySelector(':scope > a');
      if (a) a.setAttribute('aria-expanded', String(on));
    });
    document.body.classList.toggle('menu-open', !!tab);
  }
  function openTab() { return tabs.filter(function (t) { return t.classList.contains('is-open'); })[0]; }
  tabs.forEach(function (tab) {
    var openTimer, closeTimer;
    var a = tab.querySelector(':scope > a');
    if (a) { a.setAttribute('aria-haspopup', 'true'); a.setAttribute('aria-expanded', 'false'); }
    tab.addEventListener('mouseenter', function () {
      if (!desktop.matches) return;
      clearTimeout(closeTimer);
      if (openTab()) setOpen(tab);
      else openTimer = setTimeout(function () { setOpen(tab); }, 140);
    });
    tab.addEventListener('mouseleave', function () {
      clearTimeout(openTimer);
      closeTimer = setTimeout(function () { if (tab.classList.contains('is-open')) setOpen(null); }, 220);
    });
    tab.addEventListener('focusin', function () { if (desktop.matches) setOpen(tab); });
    tab.addEventListener('focusout', function (e) {
      if (!tab.contains(e.relatedTarget) && tab.classList.contains('is-open')) setOpen(null);
    });
  });
  // Mobile menu: each section heading opens and closes its list of pages,
  // one section at a time, like the desktop dropdowns. The section you're in
  // starts open.
  function expand(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('is-expanded', on);
      var a = t.querySelector(':scope > a');
      if (a && !desktop.matches) a.setAttribute('aria-expanded', String(on));
    });
  }
  tabs.forEach(function (tab) {
    var a = tab.querySelector(':scope > a');
    if (!a) return;
    a.addEventListener('click', function (e) {
      if (desktop.matches) return;
      e.preventDefault();
      expand(tab.classList.contains('is-expanded') ? null : tab);
    });
  });
  expand(tabs.filter(function (t) { return t.classList.contains('is-current'); })[0] || null);
  if (desktop.addEventListener) desktop.addEventListener('change', function () { setOpen(null); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !desktop.matches && nav && nav.classList.contains('is-open')) {
      nav.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'Menu');
      btn.focus();
      return;
    }
    if (e.key === 'Escape' && openTab()) {
      var a = openTab().querySelector(':scope > a');
      setOpen(null);
      if (a) a.focus();
    }
  });

  // Accordions (FAQs, diploma routes, EE archive, subject groups, schedules…):
  // each item glides open and closed, and only one item per group is open at a
  // time — opening one closes whichever other one was open.
  function animateDetails(d, open) {
    var summary = d.querySelector('summary');
    var start = d.offsetHeight; // mid-animation height if one is running
    if (d._anim) { d._anim.cancel(); d._anim = null; }
    d._target = open;
    if (reduceMotion || !d.animate) { d.open = open; d._target = undefined; return; }
    d.classList.add('is-animating');
    d.classList.toggle('is-closing', !open);
    if (open) d.open = true;
    var end = open ? d.offsetHeight : summary.offsetHeight + (d.offsetHeight - d.clientHeight);
    d._anim = d.animate({ height: [start + 'px', end + 'px'] }, { duration: open ? 320 : 260, easing: 'cubic-bezier(.2,.7,.2,1)' });
    var body = d.querySelector('.acc-body');
    if (body && body.animate) body.animate({ opacity: open ? [0, 1] : [1, 0] }, { duration: open ? 320 : 200, easing: 'ease-out', fill: 'forwards' });
    d._anim.onfinish = function () {
      if (!open) d.open = false;
      d.classList.remove('is-animating', 'is-closing');
      d._anim = null;
      d._target = undefined;
      if (body && body.getAnimations) body.getAnimations().forEach(function (a) { a.cancel(); });
    };
  }
  function openDetails(d, animated) {
    var group = d.parentElement;
    Array.prototype.forEach.call(group.children, function (other) {
      if (other !== d && other.tagName === 'DETAILS' && other.open) {
        if (animated) animateDetails(other, false); else other.open = false;
      }
    });
    if (animated) animateDetails(d, true); else d.open = true;
  }
  document.querySelectorAll('.accordion > details').forEach(function (d) {
    var summary = d.querySelector('summary');
    if (!summary) return;
    summary.addEventListener('click', function (e) {
      e.preventDefault();
      // Clicking again mid-animation reverses it.
      var willOpen = d._target === undefined ? !d.open : !d._target;
      if (willOpen) openDetails(d, true); else animateDetails(d, false);
    });
  });
  // Start each group with at most one item open.
  document.querySelectorAll('.accordion').forEach(function (group) {
    var open = group.querySelectorAll(':scope > details[open]');
    for (var i = 1; i < open.length; i++) open[i].open = false;
  });

  // Cards inside a section come in one after another when it scrolls into view.
  document.querySelectorAll('.profile-grid, .rows, .people, .link-list, .accordion, .stat-row, .chips, .compare, .two-up, .split-7-5').forEach(function (group) {
    group.classList.add('stagger');
    Array.prototype.forEach.call(group.children, function (child, i) { child.style.setProperty('--i', Math.min(i, 10)); });
  });

  // Pinned masthead (desktop): a soft shadow appears once the page scrolls, and
  // its real height positions the floating section-link bar just below it.
  var masthead = document.querySelector('.masthead');
  if (masthead) {
    var setMast = function () {
      document.documentElement.style.setProperty('--mast-h', masthead.offsetHeight + 'px');
    };
    var onScroll = function () { masthead.classList.toggle('is-stuck', window.scrollY > 4); };
    setMast(); onScroll();
    window.addEventListener('resize', setMast);
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Homepage: the pillar panel overlaps the bottom of the hero photo by a
  // quarter of its own height (it wraps to more rows on smaller screens).
  var pillars = document.querySelector('.hero + .pillars');
  var heroInner = document.querySelector('.hero-inner');
  if (pillars && heroInner) {
    var overlap = function () {
      var q = Math.round(pillars.offsetHeight / 4);
      pillars.style.marginTop = -q + 'px';
      heroInner.style.paddingBottom = (q + (desktop.matches ? 56 : 32)) + 'px';
    };
    overlap();
    window.addEventListener('resize', overlap);
  }

  // Homepage feed: "Latest" items and Instagram posts come from
  // data/homepage.json, which the Google Sheet's Apps Script publishes to the
  // repo (see tools/README-homepage-feed.md). If it can't be read, the
  // defaults already in the page stay put.
  var feedSection = document.querySelector('[data-feed]');
  var feedUrl = feedSection && feedSection.getAttribute('data-feed');
  if (feedUrl && window.fetch) {
    // Repairs common typos (https;// https// no scheme) and allows only web
    // addresses or pages on this site; anything else comes back as null.
    var safeLink = function (href) {
      href = String(href || '').trim().replace(/\s+/g, '');
      if (!href) return null;
      href = href.replace(/^(https?)[;:]*\/+/i, '$1://');
      if (/^https?:\/\/[^\s\/]+\.[^\s]+/i.test(href)) return href;
      if (/^[a-z0-9][a-z0-9\-_.\/]*\.html(#[\w\-]+)?$/i.test(href) || /^#[\w\-]+$/.test(href)) return href;
      if (/^(www\.)?[a-z0-9\-]+(\.[a-z0-9\-]+)+(\/\S*)?$/i.test(href)) return 'https://' + href;
      return null;
    };
    var instagramLink = function (href) {
      var m = String(href || '').trim().match(/^https?:\/\/(?:www\.)?instagram\.com\/(p|reel|tv)\/([\w\-]+)/i);
      return m ? 'https://www.instagram.com/' + m[1].toLowerCase() + '/' + m[2] + '/' : null;
    };
    // Newsletters page: with nothing ticked in the sheet (or no data), say so.
    // Homepage Latest: with nothing ticked in the sheet (or no data), say so.
    var showNothingNew = function (list) {
      var empty = list.querySelector('.news-empty');
      if (empty) empty.hidden = false;
    };
    var showNoNewsletters = function (box) {
      var empty = box.querySelector('.newsletter-empty');
      if (empty) empty.hidden = false;
    };
    var controller = window.AbortController ? new AbortController() : null;
    var timeout = setTimeout(function () { if (controller) controller.abort(); }, 6000);
    fetch(feedUrl, controller ? { signal: controller.signal, cache: 'no-cache' } : { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('feed ' + r.status); return r.json(); })
      .then(function (data) {
        clearTimeout(timeout);
        var list = feedSection.querySelector('[data-feed-latest]');
        var items = (data.latest || []).map(function (it) {
          if (!it.title) return null;
          var href = safeLink(it.link);
          // An item whose link can't be used still shows, just not clickable.
          var a = document.createElement(href ? 'a' : 'div');
          a.className = 'news-item' + (href ? '' : ' no-link');
          if (href) a.href = href;
          if (href && /^https?:/i.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
          var d = document.createElement('span'); d.className = 'd'; d.textContent = it.label || '';
          var t = document.createElement('span'); t.className = 't'; t.textContent = it.title;
          a.appendChild(d); a.appendChild(t);
          return a;
        }).filter(Boolean).slice(0, 5);
        if (list && items.length) {
          list.textContent = '';
          items.forEach(function (a) { list.appendChild(a); });
          list.setAttribute('data-count', items.length); // lays out 1–5 cards evenly
        } else if (list) showNothingNew(list);
        var grid = feedSection.querySelector('[data-feed-instagram]');
        var posts = (data.instagram || []).map(instagramLink).filter(Boolean).slice(0, 3);
        if (grid && posts.length) {
          grid.textContent = '';
          grid.classList.add('has-posts');
          posts.forEach(function (url) {
            var cell = document.createElement('div');
            cell.className = 'insta-post';
            var q = document.createElement('blockquote');
            q.className = 'instagram-media';
            q.setAttribute('data-instgrm-permalink', url);
            q.setAttribute('data-instgrm-version', '14');
            var a = document.createElement('a');
            a.href = url; a.target = '_blank'; a.rel = 'noopener';
            a.textContent = 'View this post on Instagram';
            q.appendChild(a);
            cell.appendChild(q);
            grid.appendChild(cell);
          });
          // Instagram's embed script lets Meta see the visit, so it only loads
          // when the visitor asks. Until then each post is a plain link card.
          var consent = document.createElement('div');
          consent.className = 'insta-consent';
          var note = document.createElement('p');
          note.textContent = 'Showing the posts loads content from Instagram, which lets Instagram (Meta) see your visit.';
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = 'Show Instagram posts';
          btn.addEventListener('click', function () {
            consent.remove();
            if (window.instgrm && window.instgrm.Embeds) window.instgrm.Embeds.process();
            else {
              var s = document.createElement('script');
              s.async = true;
              s.src = 'https://www.instagram.com/embed.js';
              document.body.appendChild(s);
            }
          });
          consent.appendChild(note);
          consent.appendChild(btn);
          grid.insertBefore(consent, grid.firstChild);
        }

        // Newsletters page: every ticked newsletter, grouped by School year in
        // the order the years first appear in the sheet.
        var sourceName = function (href) {
          if (!/^https?:/i.test(href)) return 'Hoggard IB';
          var host = href.replace(/^https?:\/\//i, '').split(/[\/?#]/)[0].replace(/^www\./i, '').toLowerCase();
          if (/(^|\.)smore\.com$/.test(host)) return 'Smore';
          if (host === 'docs.google.com') return 'Google Docs';
          if (host === 'drive.google.com') return 'Google Drive';
          return host;
        };
        var nl = data.newsletters || {};
        document.querySelectorAll('[data-newsletters]').forEach(function (box) {
          var groups = [], byYear = {};
          (nl[box.getAttribute('data-newsletters')] || []).forEach(function (it) {
            var href = safeLink(it.link);
            if (!href || !it.title) return;
            var year = String(it.year || '').trim() || 'Other';
            if (!byYear[year]) { byYear[year] = []; groups.push(year); }
            byYear[year].push({ title: String(it.title), href: href });
          });
          if (!groups.length) { showNoNewsletters(box); return; }
          box.textContent = '';
          groups.forEach(function (year) {
            var h = document.createElement('h3');
            h.textContent = year;
            var list = document.createElement('div');
            list.className = 'link-list';
            byYear[year].forEach(function (it) {
              var a = document.createElement('a');
              a.href = it.href;
              if (/^https?:/i.test(it.href)) { a.target = '_blank'; a.rel = 'noopener'; }
              var outer = document.createElement('span');
              outer.textContent = it.title;
              var sub = document.createElement('span');
              sub.className = 'sub';
              sub.textContent = sourceName(it.href);
              outer.appendChild(sub);
              a.appendChild(outer);
              list.appendChild(a);
            });
            box.appendChild(h);
            box.appendChild(list);
          });
        });
      })
      .catch(function () {
        clearTimeout(timeout); // Instagram keeps its Follow card
        document.querySelectorAll('[data-feed-latest]').forEach(showNothingNew);
        document.querySelectorAll('[data-newsletters]').forEach(showNoNewsletters);
      });
  }

  // Photo slideshows ([data-slideshow]): one full-size photo at a time, slowly
  // cross-fading to the next. Small dots let visitors jump to a photo. Pauses
  // while hovered, off screen or in a background tab, and never auto-advances
  // for visitors who ask for reduced motion.
  // Wide tables scroll sideways on phones; let keyboard users focus and scroll
  // them too, named after the heading above them.
  var labelTables = function () {
    document.querySelectorAll('.table-wrap').forEach(function (wrap) {
      if (wrap.scrollWidth > wrap.clientWidth + 1) {
        if (wrap.hasAttribute('tabindex')) return;
        var h = wrap.closest('section') && wrap.closest('section').querySelector('h2, h3');
        wrap.setAttribute('tabindex', '0');
        wrap.setAttribute('role', 'region');
        wrap.setAttribute('aria-label', (h ? h.textContent.trim() : 'Table') + ' (scrolls sideways)');
      } else if (wrap.getAttribute('role') === 'region') {
        wrap.removeAttribute('tabindex'); wrap.removeAttribute('role'); wrap.removeAttribute('aria-label');
      }
    });
  };
  labelTables();
  window.addEventListener('resize', labelTables);

  // Pause/play button for anything that moves on its own (WCAG 2.2.2). Not
  // shown to visitors who ask for reduced motion, since nothing moves for them.
  function pauseButton(label, onChange) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'pause-button';
    var set = function (stopped) {
      b.setAttribute('aria-pressed', String(stopped));
      b.setAttribute('aria-label', (stopped ? 'Play ' : 'Pause ') + label);
      b.textContent = stopped ? '▶' : '❚❚';
    };
    set(false);
    b.addEventListener('click', function () {
      var stopped = b.getAttribute('aria-pressed') !== 'true';
      set(stopped);
      onChange(stopped);
    });
    return b;
  }

  document.querySelectorAll('[data-slideshow]').forEach(function (root) {
    var slides = Array.prototype.slice.call(root.querySelectorAll('.slide'));
    if (slides.length < 2) { if (slides[0]) slides[0].classList.add('is-active'); return; }
    var current = 0, paused = false, stopped = false, onScreen = true, timer;
    var interval = parseInt(root.getAttribute('data-interval'), 10) || 5000;
    var dots = document.createElement('div');
    dots.className = 'slideshow-dots';
    var buttons = slides.map(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Photo ' + (i + 1) + ' of ' + slides.length);
      b.addEventListener('click', function () { show(i); restart(); });
      dots.appendChild(b);
      return b;
    });
    if (!reduceMotion) dots.insertBefore(pauseButton('slideshow', function (v) { stopped = v; }), dots.firstChild);
    root.appendChild(dots);
    function show(i) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (s, j) { s.classList.toggle('is-active', j === current); s.setAttribute('aria-hidden', String(j !== current)); });
      buttons.forEach(function (b, j) { b.setAttribute('aria-current', String(j === current)); });
    }
    function restart() {
      clearInterval(timer);
      timer = setInterval(function () {
        if (!reduceMotion && !paused && !stopped && onScreen && !document.hidden) show(current + 1);
      }, interval);
    }
    root.addEventListener('mouseenter', function () { paused = true; });
    root.addEventListener('mouseleave', function () { paused = false; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { onScreen = entries[0].isIntersecting; }).observe(root);
    }
    root.classList.add('is-ready');
    show(0);
    restart();
  });

  // Rotating carousels ([data-rotator]): one item in the centre, its
  // neighbours smaller and fainter on each side, turning slowly on their own.
  // Pauses while hovered, focused, off screen or in a background tab; never
  // auto-rotates for visitors who ask for reduced motion. Click a side item,
  // the arrows or a dot to move; swipe on touch screens. Without JavaScript the
  // items simply show as a grid.
  document.querySelectorAll('[data-rotator]').forEach(function (root) {
    var track = root.querySelector('.rotator-track');
    var items = Array.prototype.slice.call(track.children);
    var n = items.length, current = 0, paused = false, stopped = false, onScreen = true, timer;
    var interval = parseInt(root.getAttribute('data-interval'), 10) || 4000;

    var controls = document.createElement('div');
    controls.className = 'rotator-controls';
    var prev = document.createElement('button');
    prev.type = 'button'; prev.className = 'rotator-arrow'; prev.setAttribute('aria-label', 'Previous'); prev.textContent = '←';
    var next = document.createElement('button');
    next.type = 'button'; next.className = 'rotator-arrow'; next.setAttribute('aria-label', 'Next'); next.textContent = '→';
    var dots = document.createElement('div');
    dots.className = 'rotator-dots';
    var dotButtons = items.map(function (item, i) {
      var d = document.createElement('button');
      d.type = 'button';
      d.setAttribute('aria-label', (item.textContent || 'Item').trim().replace(/\s+/g, ' ').replace(/^\d+ \/ \d+ /, '') + ' (' + (i + 1) + ' of ' + n + ')');
      d.addEventListener('click', function () { go(i); restart(); });
      dots.appendChild(d);
      return d;
    });
    controls.appendChild(prev); controls.appendChild(dots); controls.appendChild(next);
    if (!reduceMotion) controls.appendChild(pauseButton('carousel', function (v) { stopped = v; }));
    root.appendChild(controls);
    var live = document.createElement('div');
    live.className = 'visually-hidden'; live.setAttribute('aria-live', 'polite');
    root.appendChild(live);

    function layout() {
      var w = track.clientWidth;
      var itemW = items[0].offsetWidth;
      var step = Math.min(itemW * 0.96, (w - itemW) / 2 + itemW * 0.3);
      items.forEach(function (item, i) {
        var o = ((i - current) % n + n + Math.floor(n / 2)) % n - Math.floor(n / 2); // -n/2 … n/2
        var d = Math.abs(o);
        item.style.transform = 'translate(-50%, -50%) translateX(' + (o * step) + 'px) scale(' + (d === 0 ? 1 : d === 1 ? 0.8 : 0.64) + ')';
        item.style.opacity = d === 0 ? 1 : d === 1 ? 0.75 : d === 2 ? 0.18 : 0; // 0.75 keeps side text at 4.5:1 contrast
        item.style.zIndex = String(10 - d);
        item.style.visibility = d > 2 ? 'hidden' : 'visible';
        item.classList.toggle('is-center', d === 0);
        item.setAttribute('aria-hidden', String(d !== 0));
      });
      dotButtons.forEach(function (d, i) { d.setAttribute('aria-current', String(i === current)); });
    }
    function go(i) {
      current = (i + n) % n;
      layout();
      if (!autoplay()) live.textContent = (items[current].textContent || '').trim().replace(/\s+/g, ' ');
    }
    function autoplay() { return !reduceMotion && !paused && !stopped && onScreen && !document.hidden; }
    function restart() {
      clearInterval(timer);
      timer = setInterval(function () { if (autoplay()) go(current + 1); }, interval);
    }

    items.forEach(function (item, i) {
      item.addEventListener('click', function () { if (i !== current) { go(i); restart(); } });
    });
    prev.addEventListener('click', function () { go(current - 1); restart(); });
    next.addEventListener('click', function () { go(current + 1); restart(); });
    root.addEventListener('mouseenter', function () { paused = true; });
    root.addEventListener('mouseleave', function () { paused = false; });
    root.addEventListener('focusin', function () { paused = true; });
    root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) paused = false; });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { go(current - 1); restart(); }
      if (e.key === 'ArrowRight') { go(current + 1); restart(); }
    });
    var startX = null;
    track.addEventListener('pointerdown', function (e) { startX = e.clientX; });
    track.addEventListener('pointerup', function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX; startX = null;
      if (Math.abs(dx) > 40) { go(current + (dx < 0 ? 1 : -1)); restart(); }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { onScreen = entries[0].isIntersecting; }).observe(root);
    }
    window.addEventListener('resize', layout);
    root.classList.add('is-ready');
    layout();
    restart();
  });

  // Jump links: scroll smoothly, then flash the section once it's in place so
  // it's obvious where the link went.
  function arrive(target) {
    target.classList.remove('is-arrived');
    void target.offsetWidth; // restart the animation if clicked twice
    target.classList.add('is-arrived');
    setTimeout(function () { target.classList.remove('is-arrived'); }, 1700);
  }
  function whenScrollStops(cb) {
    var done = false, timer;
    function finish() { if (done) return; done = true; window.removeEventListener('scroll', onScroll); cb(); }
    function onScroll() { clearTimeout(timer); timer = setTimeout(finish, 120); }
    window.addEventListener('scroll', onScroll, { passive: true });
    timer = setTimeout(finish, 150); // fires if the page didn't need to move
    setTimeout(finish, 1500);        // safety net
  }
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link || link.getAttribute('href').length < 2) return;
    var target = document.getElementById(decodeURIComponent(link.getAttribute('href').slice(1)));
    if (!target) return;
    e.preventDefault();
    var section = target.closest('section') || target;
    section.classList.add('is-visible');
    var details = target.closest('details');
    if (details && !details.open) {
      if (details.parentElement.classList.contains('accordion')) openDetails(details, false);
      else details.open = true;
    }
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    history.pushState(null, '', '#' + target.id);
    whenScrollStops(function () { arrive(section); });
  });
  // Arriving from another page with a #section in the address.
  if (location.hash) {
    var initial = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (initial) window.addEventListener('load', function () { arrive(initial.closest('section') || initial); });
  }

  if (!('IntersectionObserver' in window)) return;

  // Highlight the "on this page" link for the section being read.
  var jumpLinks = document.querySelectorAll('.on-this-page a');
  if (jumpLinks.length) {
    var byId = {};
    jumpLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        jumpLinks.forEach(function (a) { a.classList.remove('is-active'); });
        var a = byId[en.target.id];
        if (a) {
          a.classList.add('is-active');
          // Keep the active link visible in the phone-width scrolling bar
          // without moving the page itself.
          var bar = a.parentNode;
          if (a.offsetLeft < bar.scrollLeft || a.offsetLeft + a.offsetWidth > bar.scrollLeft + bar.clientWidth) {
            bar.scrollLeft = a.offsetLeft - 16;
          }
        }
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) spy.observe(el);
    });
  }

  // Fade sections in as they scroll into view.
  if (!reduceMotion) {
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); reveal.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.section, .body-section').forEach(function (s) {
      s.classList.add('reveal');
      reveal.observe(s);
    });
  }

  // Slide decks ([data-deck]): the slides sit in a track that scrolls
  // sideways (and swipes on phones). Arrow buttons and a "3 / 32" counter
  // are added here; the left/right arrow keys work once the track has focus.
  document.querySelectorAll('[data-deck]').forEach(function (root) {
    var track = root.querySelector('.deck-track');
    var slides = Array.prototype.slice.call(root.querySelectorAll('.deck-slide'));
    var n = slides.length;
    if (!track || n < 2) return;
    var controls = document.createElement('div');
    controls.className = 'deck-controls';
    var prev = document.createElement('button');
    prev.type = 'button'; prev.className = 'rotator-arrow'; prev.setAttribute('aria-label', 'Previous slide'); prev.textContent = '←';
    var next = document.createElement('button');
    next.type = 'button'; next.className = 'rotator-arrow'; next.setAttribute('aria-label', 'Next slide'); next.textContent = '→';
    var count = document.createElement('span');
    count.className = 'deck-count';
    count.setAttribute('aria-live', 'polite');
    controls.appendChild(prev); controls.appendChild(count); controls.appendChild(next);
    track.parentNode.insertBefore(controls, track.nextSibling);

    var current = -1;
    function index() { return Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / track.clientWidth))); }
    function update() {
      var i = index();
      if (i === current) return;
      current = i;
      count.textContent = (i + 1) + ' / ' + n;
      prev.disabled = i === 0;
      next.disabled = i === n - 1;
      // Fetch the next two slides ahead of time so they're ready on arrival.
      for (var k = i + 1; k <= i + 2 && k < n; k++) slides[k].loading = 'eager';
    }
    function go(i) {
      i = Math.max(0, Math.min(n - 1, i));
      track.scrollTo({ left: i * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    prev.addEventListener('click', function () { go(index() - 1); });
    next.addEventListener('click', function () { go(index() + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(index() + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(index() - 1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(n - 1); }
    });
    var ticking = false;
    track.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; update(); });
    }, { passive: true });
    // Keep the same slide in view when the window changes size.
    window.addEventListener('resize', function () { track.scrollLeft = current * track.clientWidth; });
    update();
  });
})();
