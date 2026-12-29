(function () {
  var root = document.documentElement, $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) root.classList.add('static');

  // Theme: follows the system until the visitor picks one.
  function paint() {
    var light = root.dataset.theme === 'light';
    $('meta[name=theme-color]').content = light ? '#fcfcfd' : '#0a0a0b';
    draw();
  }
  $('#theme').addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('kn-theme', root.dataset.theme); } catch (e) {}
    paint();
  });

  var nav = $('.nav');
  function onNav() { nav.classList.toggle('on', scrollY > 12); }

  // Headline numbers count up once, then keep their final formatting.
  function countUp(el) {
    var node = Array.prototype.filter.call(el.childNodes, function (c) { return c.nodeType === 3 && /\d/.test(c.data); })[0];
    var m = node && node.data.match(/^(\D*)([\d,]*\.?\d+)([\s\S]*)$/);
    if (!m) return;
    var full = node.data, to = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, t0 = performance.now();
    el.style.minWidth = el.offsetWidth + 'px';
    (function tick(t) {
      var p = Math.min(Math.max((t - t0) / 1100, 0), 1), v = to * (1 - Math.pow(1 - p, 3));
      node.data = p < 1 ? m[1] + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3] : full;
      if (p < 1) requestAnimationFrame(tick); else el.style.minWidth = '';
    })(t0);
  }

  var items = all('.rv');
  if (!calm && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.add('in');
        Array.prototype.forEach.call(e.target.querySelectorAll('.up-count'), countUp);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else items.forEach(function (el) { el.classList.add('in'); });

  // "How long do you have?" swaps the page between a 30-second and a full read.
  var seg = all('[data-view]'), brief = $('#brief'), story = $('#story');
  function view(name, move) {
    if (!brief) return;
    brief.hidden = name !== 'brief';
    story.hidden = name === 'brief';
    seg.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === name)); });
    if (move) {
      history.replaceState(null, '', name === 'brief' ? '#brief' : location.pathname);
      $('.time').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    }
    onScroll();
  }
  seg.forEach(function (b) { b.addEventListener('click', function () { view(b.dataset.view, true); }); });
  // Links into the story (nav, hero) must work from the 30-second view too.
  all('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function () {
      var t = a.hash.length > 1 && $(a.hash);
      if (t && story && story.contains(t)) view('story');
    });
  });

  // Dot field: 1,004 dots, one per active store; scrolling lights them up.
  var cv = $('#field'), sec = $('.dots'), num = $('#stores'), FROM = 73, TO = 1004, lit = -1, order = [], geo = null;
  if (cv) {
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (var i = 0; i < TO; i++) order.push(i);
    for (i = TO - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = order[i]; order[i] = order[j]; order[j] = x; }
  }
  function layout() {
    if (!cv) return;
    var r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!r.width || !r.height) { geo = null; return; }
    cv.width = r.width * d; cv.height = r.height * d;
    var step = Math.sqrt(r.width * r.height / TO), cols, rows;
    do { cols = Math.floor(r.width / step); rows = Math.ceil(TO / cols); step *= .995; } while (rows * step > r.height);
    geo = { d: d, cols: cols, step: r.width / cols, vstep: Math.min(r.height / rows, r.width / cols), w: r.width, h: r.height };
    draw();
  }
  function draw() {
    if (!cv || !geo) return;
    var c = cv.getContext('2d'), s = getComputedStyle(root), n = Math.max(lit, FROM);
    var off = s.getPropertyValue('--dot-off'), fresh = s.getPropertyValue('--dot-new'), first = s.getPropertyValue('--dot-first');
    c.setTransform(geo.d, 0, 0, geo.d, 0, 0);
    c.clearRect(0, 0, geo.w, geo.h);
    for (var k = 0; k < TO; k++) {
      var p = order[k], on = k < n, rad = geo.vstep * (on ? .33 : .2);
      c.fillStyle = k < FROM ? first : on ? fresh : off;
      c.beginPath();
      c.arc((p % geo.cols + .5) * geo.step, (Math.floor(p / geo.cols) + .5) * geo.vstep, rad, 0, 6.283);
      c.fill();
    }
  }
  function onScroll() {
    onNav();
    if (!cv) return;
    if (!geo) layout();
    if (!geo) return;
    var r = sec.getBoundingClientRect(), p = calm ? 1 : (-r.top) / (r.height - innerHeight);
    p = Math.min(Math.max((p - .06) / .74, 0), 1);
    var n = Math.round(FROM + (TO - FROM) * p * p * (3 - 2 * p));
    if (n === lit) return;
    lit = n;
    num.textContent = n.toLocaleString('en-US');
    draw();
  }
  var queued = false;
  addEventListener('scroll', function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; onScroll(); });
  }, { passive: true });
  if (cv && 'ResizeObserver' in window) new ResizeObserver(layout).observe(cv);
  else addEventListener('resize', layout);
  if (location.hash === '#brief') view('brief');
  addEventListener('hashchange', function () { if (location.hash === '#brief') view('brief'); });
  paint();
  onScroll();

  // Copy email
  var copy = $('#copy');
  if (copy) copy.addEventListener('click', function () {
    var label = copy.querySelector('span'), was = label.textContent;
    navigator.clipboard.writeText(copy.dataset.email).then(function () {
      label.textContent = copy.dataset.done;
      setTimeout(function () { label.textContent = was; }, 1800);
    }, function () { location.href = 'mailto:' + copy.dataset.email; });
  });
  var print = $('#print');
  if (print) print.addEventListener('click', function () { window.print(); });
})();
