(function () {
  var root = document.documentElement, $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Theme: follows the system until the visitor picks one.
  function paint() { $('meta[name=theme-color]').content = root.dataset.theme === 'light' ? '#fcfcfd' : '#0a0a0b'; }
  $('#theme').addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('kn-theme', root.dataset.theme); } catch (e) {}
    paint();
  });
  paint();

  // Opening: the four job titles pass by, then settle into "product builder".
  var hero = $('#hero'), swap = $('.swap');
  if (!calm && scrollY < 200) {
    var big = Array.prototype.slice.call(swap.children), small = all('.was span'), k = -1;
    hero.classList.add('playing'); swap.hidden = false;
    (function next() {
      if (k >= 0) { big[k].className = 'gone'; small[k].classList.add('in'); }
      k++;
      if (k === big.length) { hero.classList.remove('playing'); setTimeout(function () { swap.remove(); }, 400); return; }
      big[k].className = 'show';
      setTimeout(next, k === 0 ? 1100 : 850);
    })();
  } else swap.remove();

  // Two paths: scrolling fills the left, dims it, then builds the right.
  var sec = $('.two-paths'), jobs = all('.jobs li'), steps = all('.steps li'), year = $('.year');
  var YEARS = [2007, 2015, 2017, 2020, 2022, 2025], A = .4, B = .53, END = .97;
  function mark(list, i) { list.forEach(function (el, n) { el.classList.toggle('on', n <= i); el.classList.toggle('now', n === i); }); }
  function fit() {
    sec.classList.remove('pinned');
    if (calm || !sec.offsetParent) return;
    // Measure with the tallest step open; if either side would be cut off, use the plain layout.
    sec.classList.add('pinned');
    var box = getComputedStyle($('.old')), room = innerHeight - parseFloat(box.paddingTop) - parseFloat(box.paddingBottom), tall = 0, now = steps.findIndex(function (s) { return s.classList.contains('now'); });
    steps.forEach(function (s) { tall = Math.max(tall, s.querySelector('p').scrollHeight); });
    mark(steps, -1);
    var kids = $('.era'), need = kids.offsetHeight + tall;
    all('.steps div').forEach(function (d) { need -= d.offsetHeight; });
    mark(steps, now);
    if (Math.max($('.old .fade').offsetHeight, need) > room) sec.classList.remove('pinned');
  }
  function onScroll() {
    $('.nav').classList.toggle('on', scrollY > 12);
    if (!sec.classList.contains('pinned')) return;
    var r = sec.getBoundingClientRect(), p = Math.min(Math.max(-r.top / (r.height - innerHeight), 0), 1);
    var a = Math.min(p / A, .9999) * jobs.length, i = Math.floor(a), to = YEARS[i + 1] || YEARS[i];
    mark(jobs, i);
    year.textContent = p >= A ? 'Now' : Math.round(YEARS[i] + (to - YEARS[i]) * Math.max(0, (a - i - .4) / .6));
    sec.classList.toggle('said', p >= A);
    sec.classList.toggle('ai', p >= B);
    mark(steps, p < B ? 0 : Math.min(Math.floor((p - B) / (END - B) * steps.length), steps.length - 1));
    sec.classList.toggle('done', p >= END - .02);
  }
  var queued = false;
  addEventListener('scroll', function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; onScroll(); });
  }, { passive: true });
  var w = innerWidth, h = innerHeight;
  addEventListener('resize', function () {
    if (innerWidth === w && Math.abs(innerHeight - h) < 120) return; // phone address bar
    w = innerWidth; h = innerHeight; fit(); onScroll();
  });

  // "How long do you have?"
  var seg = all('[data-view]'), brief = $('#brief'), story = $('#story');
  function view(name, move) {
    brief.hidden = name !== 'brief'; story.hidden = name === 'brief';
    seg.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === name)); });
    fit(); onScroll();
    if (move) {
      history.replaceState(null, '', name === 'brief' ? '#brief' : location.pathname);
      $('.time').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    }
  }
  seg.forEach(function (b) { b.addEventListener('click', function () { view(b.dataset.view, true); }); });
  all('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function () { var t = $(a.hash); if (t && story.contains(t) && story.hidden) view('story'); });
  });
  view(location.hash === '#brief' ? 'brief' : 'story');
  document.fonts.ready.then(function () { fit(); onScroll(); });

  var items = all('.rv');
  if (!calm && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('in'); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else items.forEach(function (el) { el.classList.add('in'); });

  var copy = $('#copy');
  copy.addEventListener('click', function () {
    var label = copy.querySelector('span');
    navigator.clipboard.writeText(copy.dataset.email).then(function () {
      label.textContent = 'Copied'; setTimeout(function () { label.textContent = 'Copy email'; }, 1800);
    }, function () { location.href = 'mailto:' + copy.dataset.email; });
  });
})();
