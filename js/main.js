/* Impactus Learning — Main JS */

/* ── Chatbase Widget Loader ──
   Reads 'chatbot_enabled' from browser storage. Default = on.
   Toggle via admin.html ──────────────────────────────────── */
(function () {
  var chatbotId = 'yMSJ567-Ctz7BJ9LIQevS';

  // Safe storage getter (fails gracefully in restricted iframes)
  function getStore(key) {
    try { return window.localStorage.getItem(key); } catch(e) { return null; }
  }
  function setStore(key, val) {
    try { window.localStorage.setItem(key, val); } catch(e) {}
  }

  var enabled = getStore('chatbot_enabled');
  if (enabled === null) { setStore('chatbot_enabled', 'true'); enabled = 'true'; }
  if (enabled !== 'true') return;

  // Initialise chatbase queue
  if (!window.chatbase || window.chatbase('getState') !== 'initialized') {
    window.chatbase = function () {
      if (!window.chatbase.q) { window.chatbase.q = []; }
      window.chatbase.q.push(arguments);
    };
    window.chatbase = new Proxy(window.chatbase, {
      get: function (target, prop) {
        if (prop === 'q') return target.q;
        return function () {
          var args = Array.prototype.slice.call(arguments);
          args.unshift(prop);
          return target.apply(target, args);
        };
      }
    });
  }

  // Inject the Chatbase script
  function loadChatbase() {
    var s = document.createElement('script');
    s.src = 'https://www.chatbase.co/embed.min.js';
    s.id = chatbotId;
    s.domain = 'www.chatbase.co';
    document.body.appendChild(s);
  }

  if (document.readyState === 'complete') {
    loadChatbase();
  } else {
    window.addEventListener('load', loadChatbase);
  }
})();

document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;

  // Theme toggle — persists within session via localStorage
  let theme = (sessionStorage.getItem('il_theme') || 'light');
  root.setAttribute('data-theme', theme);

  document.querySelectorAll('[data-theme-toggle]').forEach(toggle => {
    toggle.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', theme);
      sessionStorage.setItem('il_theme', theme);
    });
  });

  // Header scroll effect
  const header = document.querySelector('.header');
  if (header) {
    window.addEventListener('scroll', () => {
      header.classList.toggle('header--scrolled', window.scrollY > 40);
    }, { passive: true });
  }

  // Mobile nav drawer (hamburger button to open, X button to close)
  const navToggle = document.querySelector('.nav__toggle');
  const navLinks  = document.querySelector('.nav__links');
  const navOverlay = document.querySelector('.nav__overlay');
  const navClose  = document.querySelector('.nav__close');

  if (navToggle && navLinks) {
    let isOpen = false;

    // The .header has backdrop-filter, which makes it a containing block for
    // position:fixed children. That traps the mobile drawer at the header's
    // original top-of-page location, so it scrolls out of view when you're
    // lower down the page. Fix: on mobile, move the drawer + overlay to <body>
    // so position:fixed anchors to the viewport (and the drawer follows you).
    // On desktop the same <ul> is the horizontal nav, so restore it to the nav.
    const navEl = navLinks.closest('.nav');
    const navActions = navEl ? navEl.querySelector('.nav__actions') : null;
    const mqMobile = window.matchMedia('(max-width: 768px)');

    function syncDrawerLocation(mq) {
      if (mq.matches) {
        // Mobile: detach to <body>
        if (navOverlay && navOverlay.parentNode !== document.body) {
          document.body.appendChild(navOverlay);
        }
        if (navLinks.parentNode !== document.body) {
          document.body.appendChild(navLinks);
        }
      } else if (navEl && navActions) {
        // Desktop: restore order -> ...logo, overlay, links, actions
        if (navOverlay && navOverlay.parentNode !== navEl) {
          navEl.insertBefore(navOverlay, navActions);
        }
        if (navLinks.parentNode !== navEl) {
          navEl.insertBefore(navLinks, navActions);
        }
      }
    }

    syncDrawerLocation(mqMobile);

    // Guard: ignore hamburger triggers that are part of a multi-touch gesture (pinch-zoom)
    let touchCount = 0;
    document.addEventListener('touchstart', (e) => { touchCount = e.touches.length; }, { passive: true });
    document.addEventListener('touchend',   (e) => { if (e.touches.length === 0) touchCount = 0; }, { passive: true });

    function openNav() {
      isOpen = true;
      navLinks.classList.add('nav-is-open');
      navLinks.classList.remove('dragging');
      navLinks.style.transform = '';
      if (navOverlay) {
        navOverlay.classList.add('nav-is-open');
        navOverlay.classList.remove('dragging');
        navOverlay.style.opacity = '';
      }
      document.body.style.overflow = 'hidden';
    }

    function closeNav() {
      isOpen = false;
      navLinks.classList.remove('nav-is-open');
      navLinks.classList.remove('dragging');
      navLinks.style.transform = '';
      if (navOverlay) {
        navOverlay.classList.remove('nav-is-open');
        navOverlay.classList.remove('dragging');
        navOverlay.style.opacity = '';
      }
      document.body.style.overflow = '';
    }

    // Only open/close on single-touch clicks — not on pinch gestures
    navToggle.addEventListener('click', () => {
      if (touchCount > 1) return;
      if (!isOpen) openNav(); else closeNav();
    });
    if (navClose)   navClose.addEventListener('click', closeNav);
    if (navOverlay) {
      navOverlay.addEventListener('click', closeNav);
      // Fallback for touch devices where click on overlay may not fire
      navOverlay.addEventListener('touchend', (e) => { e.preventDefault(); closeNav(); }, { passive: false });
    }
    navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', closeNav));

    // Re-home the drawer when crossing the mobile/desktop breakpoint.
    mqMobile.addEventListener('change', (mq) => {
      if (isOpen) closeNav();
      syncDrawerLocation(mq);
    });

  }

  // Scroll-triggered animations
  const animateEls = document.querySelectorAll('[data-animate]');
  if (animateEls.length && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    animateEls.forEach(el => obs.observe(el));
  }

  // Stat counter animation
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = parseInt(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    const divide = parseFloat(el.dataset.divide) || 1;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        obs.unobserve(el);
        let current = 0;
        const step = Math.max(1, Math.floor(target / 50));
        const interval = setInterval(() => {
          current += step;
          if (current >= target) { current = target; clearInterval(interval); }
          const display = divide > 1 ? (current / divide).toFixed(2) : current.toLocaleString();
          el.textContent = prefix + display + suffix;
        }, 30);
      }
    }, { threshold: 0.5 });
    obs.observe(el);
  });
});


/* ── Referral capture ──
   Students' share links point at https://impactuslearning.com/?ref=CODE (not at the
   Reserve Seat portal — a stranger shouldn't be asked to sign in before seeing anything).
   Store the code in a cookie on `.impactuslearning.com`, readable on BOTH this site and
   events.impactuslearning.com, so the visitor can browse every course page freely and the
   Reserve Seat portal still attaches the referral when they eventually sign up. 60 days. */
(function () {
  try {
    var ref = new URLSearchParams(window.location.search).get('ref');
    if (!ref) return;
    ref = ref.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9_-]{1,23}$/.test(ref)) return;   // codes look like ABCD123
    document.cookie = 'il_ref=' + encodeURIComponent(ref) +
      '; domain=.impactuslearning.com; path=/; max-age=5184000; SameSite=Lax; Secure';
  } catch (e) { /* never let this break the page */ }
})();


/* ── Reserve Seat click tracking ──
   The Reserve Seat portal lives on events.impactuslearning.com, which is configured as a
   linked domain for cross-domain measurement (see the ?_gl= param it gets on click). GA4's
   automatic outbound-click detection deliberately skips linked domains — they're treated as
   internal navigation, not an outbound click — so no event was ever firing here. Send an
   explicit event instead, named to match the reserve_seat_click Key Event already configured
   in GA4 Admin. Capture phase + no preventDefault, so this can never block the navigation. */
(function () {
  try {
    if (typeof gtag !== 'function') return;
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="events.impactuslearning.com/portal"]');
      if (!a) return;
      gtag('event', 'reserve_seat_click', {
        link_url: a.href,
        link_text: (a.textContent || '').trim().slice(0, 100)
      });
    }, true);
  } catch (e) { /* never let this break the page */ }
})();


/* ── MOTION (house theme, 9 Dec 2026) ──
   Andrew: "the fancy animations are all gone. where are the cool effects of a 10000$ website?"
   This block only adds the class `fx` to <html> and a few helpers; every moving part is CSS under `.fx` in
   css/style.css. It does nothing for a visitor who has asked for reduced motion, and the pages read the same without it.
   It never touches the Google reviews block. */
(function () {
  var root = document.documentElement;
  if (!window.matchMedia || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.add('fx');

  function all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    /* 1. reading progress */
    var bar = document.createElement('div'); bar.className = 'fx-bar'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
    var dayx = document.getElementById('dayx'), dayline = dayx && dayx.querySelector('.dayx__line');
    var ticking = false, dayP = 0;
    function onScroll() {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        var max = root.scrollHeight - window.innerHeight;
        bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
        if (dayline) {                                   /* the day's line draws itself as it comes up the screen */
          var r = dayline.getBoundingClientRect(), vh = window.innerHeight;
          dayP = Math.max(dayP, Math.max(0, Math.min(1, (vh * 0.86 - r.top) / (vh * 0.5))));   /* once drawn, it stays drawn */
          dayline.style.setProperty('--p', dayP.toFixed(3));
        }
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    /* 2. headlines: each word in its own sleeve, so it can rise into place */
    function split(el) {
      var n = 0;
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 3) {
            var parts = c.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
            parts.forEach(function (p) {
              if (!p) return;
              if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
              var o = document.createElement('span'); o.className = 'fx-w';
              var i = document.createElement('span'); i.textContent = p;
              i.style.transitionDelay = (n * 55) + 'ms'; i.style.animationDelay = (n * 90) + 'ms'; n++;
              o.appendChild(i); frag.appendChild(o);
            });
            node.replaceChild(frag, c);
          } else if (c.nodeType === 1 && c.tagName !== 'BR') { walk(c); }
        });
      }(el));
      el.classList.add('fx-split');
    }
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; seen.unobserve(el);
        el.classList.add('fx-in');
        /* a stagger delay must not linger: it would slow the card's lean toward the pointer later */
        setTimeout(function () { el.style.removeProperty('--d'); el.style.transitionDelay = ''; }, 2200);
      });
    }, { threshold: 0.18 });
    all('.hx__title, .page-hero__title, .section__title, .cta-section__title').forEach(function (h) {
      if (h.closest('.rvws')) return;
      try { split(h); } catch (e) { return; }
      if (h.classList.contains('hx__title') || h.classList.contains('page-hero__title')) {
        requestAnimationFrame(function () { requestAnimationFrame(function () { h.classList.add('fx-in'); }); });
      } else seen.observe(h);
    });

    /* 3. cards and rows arrive one after another */
    all('.crs, .card-grid, .format-grid, .skill-list, .tfaq, .testimonial-grid, .results-grid, .whyrow__grid, .dayx__cols, .incl, .trained__grid').forEach(function (group) {
      Array.prototype.slice.call(group.children).forEach(function (child, i) {
        var d = Math.min(i, 6) * 90;
        if (child.hasAttribute('data-animate')) { child.style.transitionDelay = d + 'ms'; }
        else { child.classList.add('fx-rise'); child.style.setProperty('--d', d + 'ms'); }
        seen.observe(child);
      });
    });
    all('.crs__band, .spec, .dayx__line, .cs-teaser').forEach(function (el) {
      if (!el.classList.contains('fx-rise') && !el.hasAttribute('data-animate')) { el.classList.add('fx-rise'); seen.observe(el); }
    });

    /* 4. the hero starts its entrance once the first frame is up */
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('fx-go'); }); });

    /* 5. "Trusted By": the names pass by */
    all('.logo-strip').forEach(function (strip) {
      var items = Array.prototype.slice.call(strip.children);
      if (items.length < 3) return;
      var track = document.createElement('div'); track.className = 'fx-mq__t';
      items.forEach(function (it) { track.appendChild(it); });
      items.forEach(function (it) { var c = it.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
      strip.appendChild(track); strip.classList.add('fx-mq');
    });

    /* 6. Custom AI Training: the tool lights up in turn (stops on whichever one the visitor points at) */
    var pick = document.getElementById('toolPick');
    if (pick) {
      var tools = Array.prototype.slice.call(pick.children), at = 0, timer = null;
      function show(i) { tools.forEach(function (t, k) { t.classList.toggle('on', k === i); }); at = i; }
      function start() { stop(); timer = setInterval(function () { show((at + 1) % tools.length); }, 1900); }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      tools.forEach(function (t, i) { t.addEventListener('pointerenter', function () { stop(); show(i); }); });
      pick.addEventListener('pointerleave', start);
      start();
    }

    if (!fine) return;   /* what follows answers a mouse or trackpad */

    /* 7. a warm light follows the pointer across the dark bands */
    all('.hx, .page-hero--custom, .cta-section, .footer').forEach(function (el) {
      var light = document.createElement('span'); light.className = 'fx-light'; light.setAttribute('aria-hidden', 'true');
      el.insertBefore(light, el.firstChild);
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        light.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        light.style.setProperty('--my', (e.clientY - r.top) + 'px');
        light.style.setProperty('--go', '1');
      });
      el.addEventListener('pointerleave', function () { light.style.setProperty('--go', '0'); });
    });

    /* 8. the portrait and its rings lean a little toward the pointer */
    all('.hx').forEach(function (hx) {
      var art = hx.querySelector('.hx__art'); if (!art) return;
      hx.addEventListener('pointermove', function (e) {
        var r = hx.getBoundingClientRect();
        art.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
        art.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
      });
      hx.addEventListener('pointerleave', function () { art.style.setProperty('--px', '0'); art.style.setProperty('--py', '0'); });
    });

    /* 9. cards lean toward the pointer and carry a spot of light under it */
    all('a.crs__c, a.crs__band, .card, .format-card, .spec').forEach(function (card) {
      var strong = card.classList.contains('crs__c') || card.classList.contains('spec');
      var max = strong ? 5 : 3;
      var spot = document.createElement('span'); spot.className = 'fx-spot'; spot.setAttribute('aria-hidden', 'true');
      card.insertBefore(spot, card.firstChild);
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--rx', ((0.5 - y) * max).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((x - 0.5) * max * 1.2).toFixed(2) + 'deg');
        card.style.setProperty('--ty', strong ? '-6px' : '-3px');
        spot.style.setProperty('--sx', (x * 100).toFixed(1) + '%');
        spot.style.setProperty('--sy', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); card.style.setProperty('--ty', '0px');
      });
    });

    /* 10. the large buttons are drawn a few pixels toward the pointer */
    all('.btn--lg, .btn--two').forEach(function (b) {
      b.classList.add('fx-mag');
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.translate = (((e.clientX - r.left) / r.width - 0.5) * 10).toFixed(1) + 'px ' + (((e.clientY - r.top) / r.height - 0.5) * 8).toFixed(1) + 'px';
      });
      b.addEventListener('pointerleave', function () { b.style.translate = '0px 0px'; });
    });
  });
}());
