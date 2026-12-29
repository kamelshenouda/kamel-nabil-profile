(function () {
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var all = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };

  /* ── Hero: who the products are for. Runs once through, then rests on "people". ── */
  var hero = $('#hero'), words = all('#cyc .w'), at = 0, timer = 0, theme = $('meta[name=theme-color]');
  function show(i) {
    var prev = words[at], next = words[i];
    if (prev === next) return;
    words.forEach(function (w) { if (w !== prev && w !== next && w.classList.contains('off')) { w.style.transition = 'none'; w.classList.remove('off'); w.offsetWidth; w.style.transition = ''; } });
    next.classList.remove('off');
    prev.classList.remove('on'); prev.classList.add('off');
    next.classList.add('on');
    at = i;
    root.style.setProperty('--hb', next.dataset.bg);
    root.style.setProperty('--hi', next.dataset.ink);
    theme.content = next.dataset.bg;
  }
  if (words.length) {
    if (calm) show(words.length - 1);
    else timer = setInterval(function () {
      if (document.hidden || scrollY > innerHeight) return;
      show(at + 1);
      if (at === words.length - 1) clearInterval(timer);
    }, 2300);
  }

  /* ── Scroll: nav and the stacking deck ── */
  var nav = $('.nav'), cards = all('.card'), last = scrollY, queued = false;
  function onScroll() {
    queued = false;
    var y = scrollY, past = hero ? hero.offsetHeight - 180 : 8;
    nav.classList.toggle('on', y > past);
    if (Math.abs(y - last) > 6) { nav.classList.toggle('away', y > last && y > 240); last = y; }
    if (calm || !cards.length || innerWidth < 901 || innerHeight < 640) return;
    var tops = cards.map(function (c) { return c.getBoundingClientRect().top; });
    cards.forEach(function (c, i) {
      var depth = 0;
      for (var j = i + 1; j < cards.length; j++) depth += Math.min(Math.max(1 - (tops[j] - tops[i] - 9 * (j - i)) / c.offsetHeight, 0), 1);
      c.firstElementChild.style.transform = depth > .001 ? 'scale(' + (1 - Math.min(depth, 5) * .022) + ')' : '';
    });
  }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', function () { cards.forEach(function (c) { c.firstElementChild.style.transform = ''; }); onScroll(); });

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
  function fromHash() { if (location.hash === '#brief') view('brief'); }
  addEventListener('hashchange', fromHash);
  fromHash();
  onScroll();

  /* ── Strengths: one open at a time ── */
  var sts = all('.st');
  sts.forEach(function (li) {
    $('button', li).addEventListener('click', function () {
      var open = !li.classList.contains('on');
      sts.forEach(function (x) { var on = x === li && open; x.classList.toggle('on', on); $('button', x).setAttribute('aria-expanded', String(on)); });
    });
  });

  /* ── Miniature products ── */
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
  function pick(btns, b) { btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }
  var minis = {
    ipo: function (ui) {
      var n = 20, out = $('output', ui), total = $('[data-total]', ui), cta = $('.cta', ui), label = cta.textContent, steps = all('.step button', ui);
      steps.forEach(function (b) {
        b.addEventListener('click', function () {
          var was = n; n = Math.min(Math.max(n + Number(b.dataset.d), 10), 200);
          out.textContent = n; pop(out); roll(total, was * 25, n * 25);
          steps[0].disabled = n === 10; steps[1].disabled = n === 200;
          cta.textContent = label; cta.classList.remove('ok');
        });
      });
      cta.addEventListener('click', function () { cta.textContent = cta.dataset.done; cta.classList.add('ok'); });
    },
    ship: function (ui) {
      var i = 0, lis = all('li', ui), track = $('.track', ui), cta = $('.cta', ui), label = cta.textContent;
      function set() {
        lis.forEach(function (li, k) { li.classList.toggle('on', k <= i); li.classList.toggle('now', k === i); if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
        track.style.setProperty('--p', i / (lis.length - 1));
        cta.textContent = i === lis.length - 1 ? cta.dataset.again : label;
      }
      cta.addEventListener('click', function () { i = (i + 1) % lis.length; set(); });
      set();
    },
    vote: function (ui) {
      var ul = $('.votes', ui);
      all('button', ul).forEach(function (b) {
        b.addEventListener('click', function () {
          var on = b.getAttribute('aria-pressed') !== 'true', num = $('b', b);
          b.setAttribute('aria-pressed', String(on));
          num.textContent = Number(num.textContent) + (on ? 1 : -1);
          // A vote is worth a nudge, so ties go to the item just voted for.
          var items = all('li', ul), old = items.map(function (li) { return li.getBoundingClientRect().top; });
          var me = b.closest('li'), score = function (li) { return Number($('b', li).textContent) + (li === me && on ? .5 : 0); };
          items.slice().sort(function (x, y) { return score(y) - score(x); }).forEach(function (li) { ul.appendChild(li); });
          b.focus({ preventScroll: true });
          if (!calm) items.forEach(function (li, k) {
            var d = old[k] - li.getBoundingClientRect().top;
            if (d) li.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.16,1,.3,1)' });
          });
        });
      });
    },
    fit: function (ui) {
      var bs = all('.chips button', ui);
      bs.forEach(function (b) { b.addEventListener('click', function () { pick(bs, b); $('.fit i', ui).style.width = b.dataset.fit + '%'; $('.say', ui).textContent = b.dataset.say; }); });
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
      bs.forEach(function (b) { b.addEventListener('click', function () {
        b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
        $('[data-n]', ui).textContent = bs.filter(function (x) { return x.getAttribute('aria-pressed') === 'true'; }).length;
      }); });
    },
    shop: function (ui) {
      var bs = all('.sw button', ui), cta = $('.cta', ui);
      bs.forEach(function (b) { b.addEventListener('click', function () { pick(bs, b); ui.style.setProperty('--c', b.style.getPropertyValue('--c')); }); });
      cta.addEventListener('click', function () { cta.textContent = cta.dataset.done; cta.classList.add('ok'); });
    },
    chat: function (ui) {
      var order = $('.order', ui), cta = $('.cta', ui), label = cta.textContent;
      cta.addEventListener('click', function () { order.hidden = !order.hidden; cta.textContent = order.hidden ? label : cta.dataset.again; });
    }
  };
  all('[data-ui]').forEach(function (ui) { minis[ui.dataset.ui](ui); });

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
