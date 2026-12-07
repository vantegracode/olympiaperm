/* Демо «Олимпии»: доска дорожек, прогноз посещаемости, подбор, вкладки цен, покупка */
(function () {
  var D = window.DATA, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var rub = function (n) { return n === 0 ? 'Бесплатно' : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽'; };
  var hm = function (m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  var plural = function (k, f) { return k % 10 === 1 && k % 100 !== 11 ? f[0] : k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 10 || k % 100 > 19) ? f[1] : f[2]; };
  var perm = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Yekaterinburg' }));
  var START = 420, END = 1350, nowM = perm.getHours() * 60 + perm.getMinutes(), dayI = (perm.getDay() + 6) % 7;

  /* Открыто сейчас */
  var open = dayI < 5 ? 420 : 480;
  $$('[data-open]').forEach(function (e) { e.textContent = nowM >= open && nowM < 1275 ? 'Открыто, вход до 21:15' : nowM >= 1275 && nowM < 1350 ? 'Вход закрыт, откроемся завтра' : 'Закрыто, откроемся в ' + hm(nowM < open ? open : dayI === 4 || dayI === 5 ? 480 : 420); });

  /* Доска дорожек: вид бассейна сверху, занятые отрезки — группы */
  $$('.board').forEach(function (b) {
    var r = $('input[type=range]', b), cur = $('.board__now', b), head = $('[data-free]', b), lab = $('[data-at]', b), sub = $('[data-sub]', b);
    function draw() {
      var m = +r.value, busy = {}, p = (m - START) / (END - START) * 100;
      D.lanes.forEach(function (l) { if (l[0] !== 's' && l[1] <= m && m < l[2] && !l[3]) busy[l[0]] = l[2]; });
      var free = 10 - Object.keys(busy).length;
      $$('.lane', b).forEach(function (x) { x.classList.toggle('is-busy', x.dataset.l in busy); });
      cur.style.left = p + '%'; lab.textContent = hm(m);
      head.textContent = free + ' ' + plural(free, ['дорожка', 'дорожки', 'дорожек']) + ' без групп';
      var v = D.visits[0][Math.min(15, Math.floor(m / 60) - 7)];
      sub.textContent = 'из десяти. Прогноз посещений за этот час: ' + v;
      r.setAttribute('aria-valuetext', hm(m) + ', ' + head.textContent);
    }
    r.value = nowM >= START && nowM <= END - 15 ? Math.floor(nowM / 15) * 15 : 720;
    r.addEventListener('input', draw); draw();
  });

  /* Когда спокойнее: столбики по часам */
  $$('.crowd').forEach(function (c) {
    var max = Math.max.apply(null, [].concat.apply([], D.visits)), bars = $$('.crowd__bar', c), out = $('.crowd__out', c), tabs = $$('[data-day]', c);
    function draw(i) {
      var v = D.visits[i], list = v.map(function (n, k) { return [n, k + 7]; }).filter(function (x) { return x[0] > 0 && x[1] >= 8 && x[1] <= 20; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 3);
      var q = list.map(function (x) { return x[1]; }).sort(function (a, b) { return a - b; });
      bars.forEach(function (b, k) { b.style.setProperty('--h', v[k] / max); b.classList.toggle('is-quiet', q.indexOf(k + 7) > -1); b.setAttribute('aria-label', (k + 7) + ':00, ' + v[k] + ' человек'); $('b', b).textContent = v[k] || ''; });
      out.textContent = 'Спокойнее всего в ' + q.map(function (h) { return h + ':00'; }).join(', ').replace(/, ([^,]*)$/, ' и $1');
      tabs.forEach(function (t) { t.setAttribute('aria-pressed', +t.dataset.day === i); });
    }
    tabs.forEach(function (t) { t.onclick = function () { draw(+t.dataset.day); }; });
    draw(dayI);
  });

  /* Подбор абонемента */
  $$('.pick').forEach(function (p) {
    var who = 'adult', what = 'pool', P = D.pick;
    function chips(box, list, val, set) { box.innerHTML = ''; list.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = x[1]; b.setAttribute('aria-pressed', x[0] === val); b.onclick = function () { set(x[0]); }; box.appendChild(b); }); }
    function draw() {
      if (!P.what[who].some(function (x) { return x[0] === what; })) what = P.what[who][0][0];
      chips($('[data-who]', p), P.who, who, function (v) { who = v; draw(); });
      chips($('[data-what]', p), P.what[who], what, function (v) { what = v; draw(); });
      $('.pick__res', p).innerHTML = P.res[who + '-' + what].map(function (r) {
        return '<div class="opt"><h3>' + r[0] + '</h3><p>' + r[1] + '</p><strong>' + rub(r[2]) + '</strong><small>' + (r[2] ? r[3] : 'нужна запись') + '</small><a class="btn" href="kupit.html?n=' + encodeURIComponent(r[0] + ': ' + r[1]) + '&p=' + r[2] + '">' + (r[2] ? 'Купить' : 'Записаться') + '</a></div>';
      }).join('');
    }
    draw();
  });

  /* Цены: категория и вкладка */
  $$('.prices').forEach(function (p) {
    p.classList.add('js');
    function cat(id) { $$('.pcat', p).forEach(function (x) { x.hidden = x.dataset.c !== id; }); $$('[data-cat]', p).forEach(function (b) { var on = b.dataset.cat === id; b.setAttribute('aria-pressed', on); }); }
    $$('[data-cat]', p).forEach(function (b) { b.onclick = function () { cat(b.dataset.cat); }; });
    $$('.pcat', p).forEach(function (c) {
      var t = $$('[data-tab]', c), s = $$('.ptab', c);
      function tab(id) { s.forEach(function (x) { x.hidden = x.dataset.t !== id; }); t.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.tab === id); }); }
      t.forEach(function (b) { b.onclick = function () { tab(b.dataset.tab); }; });
      if (s[0]) tab(s[0].dataset.t);
    });
    p.openCat = cat; cat('bassejn');
  });

  /* Покупка */
  var kup = $('.kupit');
  function cart(q) {
    var n = q.get('n'), pr = q.get('p'); if (!n) return;
    $('[data-name]', kup).textContent = n; $('[data-sum]', kup).textContent = rub(+pr); $('[data-pay]', kup).textContent = +pr ? 'Оплатить ' + rub(+pr) : 'Записаться';
    $('.kupit__empty', kup).hidden = true; $('.kupit__form', kup).hidden = false; $('.kupit__done', kup).hidden = true;
  }
  if (kup) {
    $$('[data-k]', kup).forEach(function (b) { b.onclick = function () { cart(new URLSearchParams({ n: b.dataset.k, p: b.dataset.p })); }; });
    $('[data-change]', kup).onclick = function () { $('.kupit__empty', kup).hidden = false; $('.kupit__form', kup).hidden = true; };
    $('form', kup).addEventListener('submit', function (e) { e.preventDefault(); $('.kupit__form', kup).hidden = true; var d = $('.kupit__done', kup); d.hidden = false; d.focus(); });
  }

  /* Меню, заметки «что изменилось» */
  var menu = $('.menu');
  function toggleMenu(v) { menu.hidden = !v; $$('[data-menu]').forEach(function (b) { b.setAttribute('aria-expanded', v); }); document.body.classList.toggle('lock', v); }
  $$('[data-menu]').forEach(function (b) { b.onclick = function () { toggleMenu(menu.hidden); }; });
  $$('[data-fix]').forEach(function (b) { b.onclick = function () { var on = document.body.classList.toggle('show-fix'); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Скрыть заметки' : 'Показать, что исправлено'; }; });
  var top = $('.top'), compact = function () { top.classList.toggle('is-scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', compact, { passive: true }); compact();
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggleMenu(false); });

  /* Переходы. В однофайловой версии страницы лежат рядом и переключаются мгновенно */
  function enter(page, q) {
    if (page === 'ceny' && q.get('c')) { var pr = $('.prices'); if (pr) pr.openCat(q.get('c')); }
    if (page === 'kupit' && kup) cart(q);
  }
  if (window.PACK) {
    var imgs = function (root) { $$('img[data-k]', root).forEach(function (i) { if (!i.src) i.src = window.PACK[i.dataset.k]; }); };
    var show = function () {
      var h = location.hash.replace(/^#\/?/, '') || 'index', a = h.split('?'), page = $('[data-page="' + a[0] + '"]') ? a[0] : 'index';
      $$('[data-page]').forEach(function (m) { m.hidden = m.dataset.page !== page; });
      $$('.top nav a').forEach(function (x) { if (x.getAttribute('href').split('?')[0] === page + '.html') x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
      if (page === 'fitnes') document.body.dataset.theme = 'fitness'; else delete document.body.dataset.theme; imgs(document); window.scrollTo({ top: 0, behavior: 'instant' }); toggleMenu(false); enter(page, new URLSearchParams(a[1] || ''));
    };
    document.addEventListener('click', function (e) { var a = e.target.closest('a[href]'); if (!a) return; var m = a.getAttribute('href').match(/^([a-z]+)\.html(\?.*)?$/); if (m) { e.preventDefault(); var h = '#/' + m[1] + (m[2] || ''); if (location.hash === h) show(); else location.hash = h; } });
    window.addEventListener('hashchange', show); show();
  } else enter((location.pathname.match(/([a-z]+)\.html$/) || [, 'index'])[1], new URLSearchParams(location.search));
})();
