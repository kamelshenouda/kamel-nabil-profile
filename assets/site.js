(function () {
  var root = document.documentElement, $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Theme: follows the system until the visitor picks one.
  function paint() {
    var light = root.dataset.theme === 'light';
    $('meta[name=theme-color]').content = light ? '#fcfcfd' : '#0a0a0b';
  }
  $('#theme').addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('kn-theme', root.dataset.theme); } catch (e) {}
    paint();
  });

  var nav = $('.nav');
  function onNav() { nav.classList.toggle('on', scrollY > 12); }

  var items = all('.rv');
  if (!calm && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.add('in');
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else items.forEach(function (el) { el.classList.add('in'); });

  // "How long do you have?" swaps the page between a 30-second and a 3-minute read.
  var seg = all('[data-view]'), brief = $('#brief'), story = $('#story'), hero = $('.hero'), lang = $('#lang'), langUrl = lang.getAttribute('href');
  function view(name, move) {
    if (!brief) return;
    var short = name === 'brief', active = document.activeElement;
    brief.hidden = !short;
    story.hidden = hero.hidden = short;
    seg.forEach(function (b) { if (b.closest('.seg')) b.setAttribute('aria-pressed', String(b.dataset.view === name)); });
    lang.setAttribute('href', langUrl + (short ? '#brief' : ''));
    if (move) {
      history.replaceState(null, '', short ? '#brief' : location.pathname);
      scrollTo(0, 0);
      if (active && active.dataset.view) (short ? brief : hero).querySelector('[aria-pressed=true]').focus({ preventScroll: true });
      if (move === 'work') $('#work').scrollIntoView();
    }
    onNav();
  }
  seg.forEach(function (b) { b.addEventListener('click', function () { var again = b.dataset.view === 'story' && !story.hidden;
    view(b.dataset.view, b.closest('.seg') && !again ? true : 'work'); }); });
  var menu = $('.menu'), menuName = menu.textContent;
  function shut() { menu.setAttribute('aria-expanded', 'false'); menu.textContent = menuName; }
  menu.addEventListener('click', function () {
    var open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open)); menu.textContent = open ? menu.dataset.close : menuName;
  });
  all('#links a').forEach(function (a) { a.addEventListener('click', shut); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { shut(); menu.focus(); } });
  // Links into the story (nav, hero) must work from the 30-second view too.
  all('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function () {
      var t = a.hash.length > 1 && $(a.hash);
      if (t && story && story.contains(t)) view('story');
    });
  });

  var queued = false;
  addEventListener('scroll', function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; onNav(); });
  }, { passive: true });
  if (location.hash === '#brief') view('brief');
  addEventListener('hashchange', function () { if (location.hash === '#brief') view('brief'); });
  paint();
  onNav();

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
