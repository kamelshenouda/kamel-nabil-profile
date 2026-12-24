(function () {
  var root = document.documentElement, hero = document.getElementById('hero');
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var all = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };

  /* ── Scroll: nav and the stacking deck ── */
  var nav = $('.nav'), cards = all('.card'), last = scrollY, queued = false;
  function onScroll() {
    queued = false;
    var y = scrollY, past = hero ? hero.offsetHeight - 180 : 8;
    nav.classList.toggle('on', y > past);
    if (Math.abs(y - last) > 6) { nav.classList.toggle('away', y > last && y > 240 && !nav.classList.contains('menu-on')); last = y; }
    if (calm || !cards.length || innerWidth < 901 || innerHeight < 720) return;
    var tops = cards.map(function (c) { return c.getBoundingClientRect().top; });
    cards.forEach(function (c, i) {
      var depth = 0;
      for (var j = i + 1; j < cards.length; j++) depth += Math.min(Math.max(1 - (tops[j] - tops[i] - 9 * (j - i)) / c.offsetHeight, 0), 1);
      c.firstElementChild.style.transform = depth > .001 ? 'scale(' + (1 - Math.min(depth, 5) * .022) + ')' : '';
    });
  }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', function () { cards.forEach(function (c) { c.firstElementChild.style.transform = ''; }); onScroll(); });

  /* Keyboard focus landing in a covered card brings that card to the front. */
  var deckEl = $('#deck');
  if (deckEl) deckEl.addEventListener('focusin', function (e) {
    if (innerWidth < 901 || !e.target.matches(':focus-visible')) return;
    var i = cards.indexOf(e.target.closest('.card')), y = deckEl.getBoundingClientRect().top + scrollY - 84;
    for (var k = 0; k < i; k++) y += cards[k].offsetHeight + 9;
    scrollTo({ top: y, behavior: 'instant' });
  });
  var dts = all('.dt');
  function goCard(i) {
    if (innerWidth < 901) { var r = cards[i].getBoundingClientRect(), d = deckEl.getBoundingClientRect(), pad = parseFloat(getComputedStyle(deckEl).paddingInlineStart); deckEl.scrollBy({ left: root.dir === 'rtl' ? r.right - d.right + pad : r.left - d.left - pad, behavior: calm ? 'auto' : 'smooth' }); }
    else { var y = deckEl.getBoundingClientRect().top + scrollY - 84; for (var k = 0; k < i; k++) y += cards[k].offsetHeight + 9; scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' }); }
  }
  dts.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); goCard(i); }); });
  function mark() {
    var mid = innerWidth / 2, best = 0, far = 1e9;
    cards.forEach(function (c, i) { var r = c.getBoundingClientRect(), d = Math.abs((r.left + r.right) / 2 - mid); if (d < far) { far = d; best = i; } });
    dts.forEach(function (a, i) { a.setAttribute('aria-current', String(i === best)); });
  }
  if (dts.length) { deckEl.addEventListener('scroll', function () { requestAnimationFrame(mark); }, { passive: true }); mark(); }

  var menu = $('.menu'), menuName = menu.textContent;
  function shut() { nav.classList.remove('menu-on'); menu.setAttribute('aria-expanded', 'false'); menu.textContent = menuName; }
  menu.addEventListener('click', function () { var o = nav.classList.toggle('menu-on'); menu.setAttribute('aria-expanded', String(o)); menu.textContent = o ? menu.dataset.close : menuName; });
  all('#links a').forEach(function (a) { a.addEventListener('click', shut); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });

  var rv = all('.rv');
  if (!calm && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* ── "How long do you have?" ── */
  var brief = $('#brief'), story = $('#story'), seg = all('[data-view]');
  function view(name, move) {
    if (!brief) return;
    brief.hidden = name !== 'brief';
    story.hidden = name === 'brief';
    seg.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === name)); });
    if (move) {
      history.replaceState(null, '', name === 'brief' ? '#brief' : location.pathname);
      (name === 'brief' ? brief : $('#strengths')).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    }
  }
  seg.forEach(function (b) { b.addEventListener('click', function () { view(b.dataset.view, true); }); });
  all('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function () { var t = $(a.hash); if (t && story && story.contains(t)) view('story'); });
  });
  all('.bt').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); view('story'); goCard(Number(a.dataset.i)); if (innerWidth < 901) $('#products').scrollIntoView(); }); });
  function fromHash() { if (location.hash === '#brief') view('brief'); }
  addEventListener('hashchange', fromHash);
  fromHash();
  onScroll();

  /* ── Small helpers ── */
  function pop(el) { el.classList.remove('pop'); el.offsetWidth; el.classList.add('pop'); }
  function roll(el, from, to) {
    if (calm) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), id = el._roll = {};
    (function step(t) {
      if (el._roll !== id) return;
      var p = Math.min(Math.max((t - t0) / 600, 0), 1);
      el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  function on(b) { return b.getAttribute('aria-pressed') === 'true'; }
  function press(b, v) { b.setAttribute('aria-pressed', String(v)); }
  function pick(btns, b) { btns.forEach(function (x) { press(x, x === b); }); }
  /* Move list items to a new order and let them travel there. */
  function travel(items, change) {
    var was = items.map(function (li) { var r = li.getBoundingClientRect(); return [r.left, r.top]; });
    change();
    if (!calm) items.forEach(function (li, k) {
      var r = li.getBoundingClientRect(), x = was[k][0] - r.left, y = was[k][1] - r.top;
      if (x || y) li.animate([{ transform: 'translate(' + x + 'px,' + y + 'px)' }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' });
    });
  }

  /* ── Strengths: one open at a time, each with something to try ── */
  var sts = all('.st');
  sts.forEach(function (li) {
    $('.st-h', li).addEventListener('click', function () {
      sts.forEach(function (x) { x.classList.toggle('on', x === li); $('.st-h', x).setAttribute('aria-expanded', String(x === li)); });
      if (innerWidth < 901) setTimeout(function () { if (li.getBoundingClientRect().top < 70) li.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }, 60);
    });
  });
  function toggle(d, run) {
    var b = $('.act', d), label = b.textContent;
    b.addEventListener('click', function () { var v = !on(b); press(b, v); b.textContent = v ? b.dataset.on : label; run(v); });
  }
  var demos = {
    build: function (d) {
      var r = $('input', d), names = all('.ticks b', d);
      function set() { $('.stages', d).dataset.s = r.value; names.forEach(function (n, i) { n.classList.toggle('on', i === Number(r.value)); }); r.setAttribute('aria-valuetext', names[r.value].textContent); }
      r.addEventListener('input', function () { r._hand = true; set(); }); set();
      if (!calm && 'IntersectionObserver' in window) new IntersectionObserver(function (e, io) {
        if (!e[0].isIntersecting) return;
        io.disconnect();
        [1, 2].forEach(function (v) { setTimeout(function () { if (!r._hand) { r.value = v; set(); } }, v * 1300); });
      }, { threshold: .6 }).observe(d);
    },
    craft: function (d) { toggle(d, function (v) { d.classList.toggle('done-x', v); }); },
    chain: function (d) { var bs = all('button', d); bs.forEach(function (b, i) { b.addEventListener('click', function () { bs.forEach(function (x, k) { press(x, k <= i); }); }); }); },
    group: function (d) {
      var ul = $('.says', d), items = all('li', ul), heads = all('.gh', $('template', d).content.cloneNode(true));
      toggle(d, function (v) {
        travel(items, function () {
          ul.classList.toggle('g', v);
          if (v) heads.forEach(function (h, g) { ul.appendChild(h); items.forEach(function (li) { if (Number(li.dataset.g) === g) ul.appendChild(li); }); });
          else { heads.forEach(function (h) { h.remove(); }); items.forEach(function (li) { ul.appendChild(li); }); }
        });
      });
    },
    ask: function (d) { var bs = all('.chips button', d), as = all('.ask ul', d); bs.forEach(function (b, i) { b.addEventListener('click', function () { pick(bs, b); as.forEach(function (u, k) { u.hidden = k !== i; }); }); }); },
    rings: function (d) { var bs = all('.rings button', d), say = $('.ringsay', d); bs.forEach(function (b) { b.addEventListener('click', function () { pick(bs, b); say.textContent = b.dataset.say; pop(say); }); }); }
  };
  all('[data-demo-kind]').forEach(function (d) { demos[d.dataset.demoKind](d); });

  /* ── Miniature products ── */
  var minis = {
    ipo: function (ui, card) {
      var n = 20, out = $('output', ui), total = $('[data-total]', ui), cta = $('.cta', ui), label = cta.textContent, steps = all('.step button', ui), bars = card ? all('.bars i', card) : [];
      steps.forEach(function (b) {
        b.addEventListener('click', function () {
          var was = n; n = Math.min(Math.max(n + Number(b.dataset.d), 10), 200);
          out.textContent = n; pop(out); roll(total, was * 25, n * 25);
          bars.forEach(function (x, i) { x.classList.toggle('on', i < n / 10); });
          steps[0].disabled = n === 10; steps[1].disabled = n === 200;
          cta.textContent = label; cta.classList.remove('ok');
        });
      });
      cta.addEventListener('click', function () { cta.textContent = cta.dataset.done; cta.classList.add('ok'); });
    },
    ship: function (ui, card) {
      var i = 0, lis = all('li', ui), track = $('.track', ui), cta = $('.cta', ui), label = cta.textContent;
      var route = card && $('.route', card), line = route && $('.r1', route), box = route && $('g', route), at = 0, stops = [.1, .42, .66, .84], run;
      function put(p) { at = p; var q = line.getPointAtLength(p * line.getTotalLength()); box.setAttribute('transform', 'translate(' + q.x + ' ' + q.y + ')'); route.style.setProperty('--p', p); }
      function set(first) {
        lis.forEach(function (li, k) { li.classList.toggle('on', k <= i); li.classList.toggle('now', k === i); if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
        track.style.setProperty('--p', i / (lis.length - 1));
        cta.textContent = i === lis.length - 1 ? cta.dataset.again : label;
        if (!route) return;
        if (first || calm) return put(stops[i]);
        var from = at, to = stops[i], t0 = performance.now(), id = run = {};
        line.style.transition = 'none';
        requestAnimationFrame(function step(t) { if (run !== id) return; var p = Math.min(Math.max((t - t0) / 1100, 0), 1); put(from + (to - from) * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(step); });
      }
      cta.addEventListener('click', function () { i = (i + 1) % lis.length; set(); });
      set(true);
    },
    vote: function (ui) {
      var ul = $('.votes', ui);
      all('button', ul).forEach(function (b) {
        b.addEventListener('click', function () {
          var v = !on(b), num = $('b', b), me = b.closest('li'), items = all('li', ul);
          press(b, v); num.textContent = Number(num.textContent) + (v ? 1 : -1); pop(num);
          function score(li) { return Number($('b', li).textContent) + (li === me && v ? .5 : 0); }
          travel(items, function () { items.slice().sort(function (x, y) { return score(y) - score(x); }).forEach(function (li) { ul.appendChild(li); }); });
          if (b.matches(':focus-visible') || document.activeElement === document.body) b.focus({ preventScroll: true });
        });
      });
    },
    fit: function (ui) {
      var qs = all('.q', ui), says = ui.dataset.verdicts.split('|'), v = $('.verdict', ui), ul = $('.why', ui);
      all('.q button', ui).forEach(function (b) { b.addEventListener('click', function () {
        pick(all('button', b.parentNode), b);
        var picked = qs.map(function (q) { return $('[aria-pressed=true]', q); }), n = 0;
        ul.textContent = '';
        picked.forEach(function (x) { var li = document.createElement('li'); li.textContent = x.dataset.why; if (x.dataset.ok === '1') { li.className = 'ok'; n++; } if (x === b) pop(li); ul.appendChild(li); });
        v.textContent = says[n ? 3 - (picked.length - n) : 0]; pop(v);
      }); });
    },
    cash: function (ui) {
      var bal = 4850, out = $('output', ui), list = $('.moves', ui), first = list.innerHTML, cta = $('.cta', ui), label = cta.textContent;
      cta.addEventListener('click', function () {
        var was = bal;
        if (bal < 1000) { bal = 4850; list.innerHTML = first; cta.textContent = label; }
        else {
          bal -= 1000;
          var li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span');
          a.textContent = cta.dataset.label; b.className = 'num'; b.textContent = '▼ 1,000';
          li.append(a, b); list.prepend(li);
          if (bal < 1000) cta.textContent = cta.dataset.reset;
        }
        roll(out, was, bal);
      });
    },
    seats: function (ui) {
      var bs = all('.seats button', ui);
      function count() { var seen = bs.filter(function (b) { return getComputedStyle(b).display !== 'none'; }); $('[data-n]', ui).textContent = seen.filter(on).length; $('[data-t]', ui).textContent = seen.length; }
      bs.forEach(function (b) { b.addEventListener('click', function () { press(b, !on(b)); pop(b); count(); }); });
      addEventListener('resize', count); count();
    },
    shop: function (ui, card) {
      var bs = all('.sw button', ui), cta = $('.cta', ui), label = cta.textContent;
      bs.forEach(function (b) { b.addEventListener('click', function () {
        pick(bs, b); ui.style.setProperty('--c', b.dataset.c); ui.style.setProperty('--ci', b.dataset.ink);
        if (card) { card.style.setProperty('--k', b.dataset.c); card.style.setProperty('--on', b.dataset.ink); }
        cta.textContent = label; cta.classList.remove('ok');
      }); });
      cta.addEventListener('click', function () { cta.textContent = cta.dataset.done; cta.classList.add('ok'); });
    },
    chat: function (ui) {
      var done = $('.done', ui), chips = $('.chips', ui);
      all('button', chips).forEach(function (b) { b.addEventListener('click', function () {
        $('[data-said]', ui).textContent = b.dataset.say; $('[data-size]', ui).textContent = b.textContent.toLowerCase();
        chips.hidden = true; done.hidden = false;
        if (b.matches(':focus-visible')) $('.again', ui).focus();
      }); });
      $('.again', ui).addEventListener('click', function () { done.hidden = true; chips.hidden = false; });
    }
  };

  var originals = all('.card .ui').map(function (u) { return u.cloneNode(true); });
  all('.card .ui').forEach(function (u) { minis[u.dataset.ui](u, u.closest('.card')); });

  /* ── Hero: tap a product and the headline, colour and product all change to it ── */
  var stage = $('#stage'), toks = all('.tok'), who = $('#who'), show = $('#show'), theme = $('meta[name=theme-color]');
  if (stage) (function () {
    var rest = who.textContent, now = -1, auto = [], play = true, busy = false, later = null;
    function fit() {
      if (now < 0) return;
      var h = show.offsetHeight, W = stage.clientWidth, H = stage.clientHeight, phone = innerWidth < 901;
      var D = phone ? Math.min(W * .68, 300) : Math.min(W * .66, H * .57), room = H - (phone ? 58 + 46 : 64 + 100) - h - 8;
      stage.style.setProperty('--ch', h + 'px');
      var ms = room / (D * .84);
      stage.style.setProperty('--ms', Math.max(Math.min(ms, .86), .3).toFixed(3));
      stage.classList.toggle('tight', ms < .28);
    }
    function apply(i) {
      now = i;
      var tk = toks[i];
      who.textContent = tk ? tk.dataset.who : rest;
      root.style.setProperty('--hb', tk ? tk.style.getPropertyValue('--k') : '#0e5c46');
      root.style.setProperty('--hi', tk ? tk.style.getPropertyValue('--on') : '#fff');
      hero.toggleAttribute('data-dark', i === 3);
      theme.content = tk ? tk.style.getPropertyValue('--k') : '#0e5c46';
      toks.forEach(function (x, k) { press(x, k === i); });
      hero.classList.toggle('trying', !!tk);
      if (tk && innerWidth < 901 && scrollY) scrollTo({ top: 0, behavior: 'instant' });
      stage.classList.toggle('open', !!tk); stage.classList.remove('tight');
      show.textContent = '';
      if (tk) {
        var ui = originals[i].cloneNode(true);
        all('.seats button', ui).slice(8).forEach(function (b) { b.remove(); });
        all('.q', ui).slice(2).forEach(function (q) { q.remove(); }); all('.why li', ui).slice(2).forEach(function (q) { q.remove(); });
        $('#dom').textContent = tk.dataset.name;
        show.appendChild(ui); minis[ui.dataset.ui](ui); fit();
      }
    }
    function go(i, from) {
      if (i === now) return;
      if (busy) { later = [i, from]; return; }
      var r = (from || stage).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + Math.min(r.height, 76) / 2;
      if (calm || !document.startViewTransition) return apply(i);
      root.style.setProperty('--x', x + 'px'); root.style.setProperty('--y', y + 'px');
      root.style.setProperty('--r', Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 'px');
      root.classList.add('wipe'); busy = true;
      var vt = document.startViewTransition(function () { apply(i); });
      vt.ready.catch(function () {});
      vt.finished.finally(function () { root.classList.remove('wipe'); busy = false; if (later) { var n = later; later = null; go(n[0], n[1]); } });
    }
    function stop() { play = false; auto.forEach(clearTimeout); auto = []; }
    toks.forEach(function (a, i) {
      a.setAttribute('role', 'button'); press(a, false);
      a.setAttribute('aria-label', a.dataset.name);
      a.addEventListener('click', function (e) { e.preventDefault(); stop(); go(i, a); });
      a.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); a.click(); } });
    });
    $('#rest').addEventListener('click', function () { stop(); go(-1, stage); if (this.matches(':focus-visible')) toks[0].focus(); });
    addEventListener('resize', fit);
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(show);
    /* It shows itself once, then the page is the visitor's. Any touch, key or scroll ends it. */
    if (!calm && document.startViewTransition) {
      ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (e) { addEventListener(e, stop, { passive: true, once: true }); });
      [[2600, 5], [4000, 'tap'], [6300, 1], [7600, 'tap'], [9800, 6], [11100, 'tap'], [13400, -1]].forEach(function (s) {
        auto.push(setTimeout(function () {
          if (!play || document.hidden || location.hash) return stop();
          if (s[1] === 'tap') { var b = $('[data-demo]', show); if (b) b.click(); } else go(s[1], toks[s[1]]);
        }, s[0]));
      });
    }
  })();
  /* ── Copy email, print ── */
  var copy = $('#copy'), print = $('#print');
  if (copy) copy.addEventListener('click', function () {
    var label = $('span', copy), was = copy.dataset.label || (copy.dataset.label = label.textContent);
    navigator.clipboard.writeText(copy.dataset.email).then(function () {
      label.textContent = copy.dataset.done;
      setTimeout(function () { label.textContent = was; }, 1800);
    }, function () { location.href = 'mailto:' + copy.dataset.email; });
  });
  if (print) print.addEventListener('click', function () { window.print(); });
})();
