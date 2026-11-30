/* Gorila Suple – motion fallback + LGPD cookie consent */
(function () {
  var html = document.documentElement;
  html.classList.remove('nojs'); html.classList.add('js');

  // Scroll reveal for browsers without CSS scroll timelines
  var supports = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
  if (!supports && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    var watch = function () { document.querySelectorAll('.rv:not(.on),.rvs:not(.on),.rvx:not(.on)').forEach(function (el) { io.observe(el); }); };
    watch();
    new MutationObserver(watch).observe(document.getElementById('app'), { childList: true, subtree: true });
  } else if (!supports) {
    document.querySelectorAll('.rv,.rvs,.rvx').forEach(function (el) { el.classList.add('on'); });
  }


  // Mobile menu
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-menu]');
    if (b) {
      var h = b.closest('header'); var open = h.classList.toggle('open');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      return;
    }
    var link = e.target.closest && e.target.closest('header.open .nav a');
    if (link) { var hh = link.closest('header'); hh.classList.remove('open'); var bb = hh.querySelector('[data-menu]'); if (bb) bb.setAttribute('aria-expanded', 'false'); }
  });

  // LGPD consent: only essential storage until the visitor opts in
  var KEY = 'gorila-consent-v1';
  function read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function save(analytics) {
    var c = { essential: true, analytics: !!analytics, date: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
    window.gorilaConsent = c;
    document.dispatchEvent(new CustomEvent('gorila:consent', { detail: c }));
  }
  function banner() {
    if (document.querySelector('.ck')) return;
    var box = document.createElement('section');
    box.className = 'ck'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Aviso de cookies');
    var p = document.createElement('p');
    p.textContent = 'Usamos cookies essenciais para o site funcionar. Com a sua permissão, também usamos cookies de medição e anúncios para melhorar a sua experiência. ';
    var a = document.createElement('a'); a.href = 'privacidade.html#cookies'; a.textContent = 'Saiba mais';
    p.appendChild(a);
    var row = document.createElement('div');
    var yes = document.createElement('button'); yes.className = 'pri'; yes.textContent = 'Aceitar todos';
    var no = document.createElement('button'); no.textContent = 'Só essenciais';
    yes.addEventListener('click', function () { save(true); box.remove(); });
    no.addEventListener('click', function () { save(false); box.remove(); });
    row.appendChild(yes); row.appendChild(no);
    box.appendChild(p); box.appendChild(row);
    document.body.appendChild(box);
  }
  window.gorilaConsent = read();
  if (!window.gorilaConsent) banner();
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-cookie-prefs]');
    if (t) { e.preventDefault(); banner(); }
  });
  // Tracking scripts (e.g. Meta Pixel) must only load when window.gorilaConsent.analytics === true.
})();
