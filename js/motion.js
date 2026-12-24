// RAPT — движение при прокрутке. Подключается последним; без него сайт работает так же, просто без анимации.
// Если в системе включено «уменьшить движение», файл ничего не делает.
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- поле «Ваш вопрос»: в пустом поле печатаются примеры ---------- */
  $$('[data-hints]').forEach((inp) => {
    const hints = inp.dataset.hints.split('|');
    if (calm || !('IntersectionObserver' in window)) { inp.placeholder = hints[0]; return; }
    let h = 0, n = 0, back = false, seen = false, timer = 0;
    const rest = inp.placeholder;
    const tick = () => {
      timer = 0;
      if (!seen || document.activeElement === inp || inp.value) return;
      const t = hints[h]; n += back ? -2 : 1;
      if (n <= 0) { n = 0; back = false; h = (h + 1) % hints.length; }
      inp.placeholder = t.slice(0, n) || '\u00A0';
      const full = n >= t.length && !back; if (full) back = true;
      timer = setTimeout(tick, full ? 2200 : back ? 22 : 48);
    };
    const go = () => { if (!timer) tick(); };
    inp.addEventListener('focus', () => { clearTimeout(timer); timer = 0; inp.placeholder = rest; });
    inp.addEventListener('blur', () => { n = 0; back = false; go(); });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }).observe(inp);
  });

  if (calm || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('mo-on');

  /* ---------- заголовки: слова поднимаются по одному из-за края строки ---------- */
  const TITLES = '.h2, .crew__title, .gift__title, .faq-sec__title, .apply__title, .plaque__title, .ask__title';
  $$(TITLES).filter((t) => !t.closest('.spb, .modal, #cal') && !t.classList.contains('sr')).forEach((t) => {
    let i = 0;
    const word = (node) => { const w = document.createElement('span'), s = document.createElement('span'); w.className = 'wd'; s.style.setProperty('--w', i++); s.append(node); w.append(s); return w; };
    [...t.childNodes].forEach((n) => {
      if (n.nodeType !== 3) { if (n.classList) { n.classList.add('wd-in'); n.style.setProperty('--w', i++); } return; }
      const f = document.createDocumentFragment();
      n.textContent.split(/([ \n\t]+)/).forEach((p) => f.append(!p ? '' : /^[ \n\t]+$/.test(p) ? ' ' : word(p)));
      n.replaceWith(f);
    });
    t.classList.add('split', 'rv');
  });

  /* ---------- разовое появление того, что раньше просто стояло на месте ---------- */
  $$('.ptabs, .pl, .calc__card, .calc__info, .city__board, .city__ph li, .life__text p, .xlink__p, .story__lead, .book__sub').forEach((el) => {
    el.classList.add('rv'); el.style.setProperty('--d', Math.min(3, [...el.parentElement.children].indexOf(el)));
  });
  let wait = $$('.split, .ptabs, .pl, .calc__card, .calc__info, .city__board, .city__ph li, .life__text p, .xlink__p, .story__lead, .ask');
  const reveal = () => { const line = innerHeight * 0.94; wait = wait.filter((el) => { const r = el.getBoundingClientRect(); if (!r.height || r.top > line) return true; el.classList.add('in'); return false; }); };

  /* ---------- части блоков один раз мягко появляются и дальше стоят на месте ---------- */
  // К самой прокрутке ничего не привязано: блоки не наезжают друг на друга и ничего не закрывают
  const up = (el, i, big) => { el.classList.add('up'); if (big) el.classList.add('up--big'); el.style.setProperty('--u', Math.min(i, 4)); wait.push(el); };
  const BIG = '.spb__card, .gift__card, .ask, .plaque';
  $$(BIG).forEach((el) => up(el, 0, true));
  $$('.tours__foot, .story__in > *, .story__nums > *, .reviews__in > *, .apply__in > *, .hello__in > *, .xlink__in > *, .places > .wrap > *, .people > .wrap > *, .faq-sec > .wrap > *, .crew > .wrap > *, .book > .wrap > *, .life > .wrap > *, .city > .wrap > *, .way__grid > *, .sl > *, #gal-tiles > *, .pdays > *')
    .filter((el) => !el.matches(BIG + ', .rv') && !el.querySelector('.rv') && !el.closest('#cal'))
    .forEach((el) => up(el, [...el.parentElement.children].indexOf(el), false));

  let raf = 0;
  const kick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; reveal(); }); };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  addEventListener('load', kick);
  kick();
})();
