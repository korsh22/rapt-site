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
  const small = () => window.innerWidth <= 760;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (p) => 1 - Math.pow(1 - p, 3);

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
  const reveal = () => { const line = innerHeight * 0.86; wait = wait.filter((el) => { const r = el.getBoundingClientRect(); if (!r.height || r.top > line) return true; el.classList.add('in'); return false; }); };

  /* ---------- движение, привязанное к прокрутке ---------- */
  // Каждый элемент: at() — где он сейчас (0…1 или −1…1), set(p) — как выглядит в этой точке
  const items = [];
  const add = (ref, at, set, now) => items.push({ ref, at, set, now, cur: null }); // now — без сглаживания
  const enter = (r, from, to) => clamp((innerHeight * from - r.top) / (innerHeight * (from - to)));

  // первый экран отстаёт от прокрутки, и следующий блок наезжает на него сразу во всю ширину
  $$('.hero, .t-hero').forEach((h) => {
    const tx = $('.hero__in, .t-hero__in', h);
    h.classList.add('is-under');
    add(h, () => clamp(scrollY / h.offsetHeight), (p) => {
      h.style.translate = p ? `0 ${(p * h.offsetHeight * (small() ? 0.2 : 0.38)).toFixed(1)}px` : '';
      if (tx) tx.style.opacity = small() ? '' : clamp(1.25 - p * 1.7).toFixed(3);
    });
  });

  // блоки лежат листами: уходящий отстаёт от прокрутки, следующий накрывает его ровным краем во всю ширину.
  // Два белых подряд не накрывают друг друга: края не видно, и текст выглядел бы срезанным
  const sheets = $$('main > section:not([hidden])');
  const tone = (el) => getComputedStyle(el).backgroundColor;
  sheets.forEach((el, i) => {
    el.classList.add('is-sheet');
    const next = sheets[i + 1];
    if (!next || el.matches('.is-under') || tone(el) === tone(next)) return;
    add(el, () => { const left = el.offsetTop + el.offsetHeight - scrollY; return left <= 0 ? 0 : clamp(1 - left / innerHeight); },
      (p) => { el.style.translate = p ? `0 ${(p * innerHeight * (small() ? 0.25 : 0.42)).toFixed(1)}px` : ''; }, true);
  });
  // переход по ссылке считает место блока без сдвига
  document.addEventListener('click', (e) => {
    const l = e.target.closest('a[href*="#"]'), id = l && l.hash.slice(1), t = id && document.getElementById(id);
    if (t && t.classList.contains('is-sheet')) t.style.translate = '';
  }, true);

  // каждая часть блока поднимается, когда сама доходит до экрана: заголовок, карточка, кнопка внизу
  let last = 0; // на сколько страница прокручивается всего
  const rise = (el, dist) => {
    let y = 0;
    add(el, (r) => {
      const top = r.top - y, to = Math.max(innerHeight * 0.55, Math.min(innerHeight - 40, top + scrollY - last + 30));
      return clamp((innerHeight - top) / (innerHeight - to));
    }, (p) => { const k = 1 - ease(p); y = k < 0.002 ? 0 : k * dist * (small() ? 0.42 : 1); el.style.translate = y ? `0 ${y.toFixed(1)}px` : ''; });
  };
  const BIG = '.spb__card, .gift__card, .ask, .plaque';
  $$(BIG).forEach((el) => rise(el, 190));
  $$('.tours__head, .tours__foot, .sl-head, .story__in > *, .story__nums > *, .reviews__in > *, .apply__in > *, .hello__in > *, .xlink__in > *, .places > .wrap > *, .people > .wrap > *, .faq-sec > .wrap > *, .crew > .wrap > *, .book > .wrap > *, .life > .wrap > *, .gal > .wrap > *, .city > .wrap > *')
    .filter((el) => !el.matches(BIG + ', #gal-tiles, .sl, .track') && !el.closest('#cal'))
    .forEach((el) => rise(el, 100 + ([...el.parentElement.children].indexOf(el) % 4) * 45));
  $$('.footer__in').forEach((el) => add(el.parentElement, (r) => clamp((innerHeight - r.top) / Math.min(r.height, innerHeight * 0.6)), (p) => { const k = 1 - ease(p); el.style.translate = k < 0.002 ? '' : `0 ${(k * 36).toFixed(1)}px`; }));

  // фото «плывут» внутри своих рамок
  $$('.story__ph img, .life__ph img, .city__ph img, .ask__ph img, .plaque__bg').forEach((img) => {
    img.parentElement.classList.add('px'); img.classList.add('px__i');
    add(img.parentElement, (r) => clamp((innerHeight - r.top) / (innerHeight + r.height)) * 2 - 1, (p) => { img.style.translate = `0 ${(p * -6).toFixed(2)}%`; });
  });
  // фото в карточках туров и моментов тоже чуть сдвигаются
  $$('.card__ph, .mo').forEach((box) => {
    const pics = $$('img', box); if (!pics.length || box.closest('#cal')) return;
    pics.forEach((i) => i.classList.add('px__i'));
    add(box, (r) => clamp((innerHeight - r.top) / (innerHeight + r.height)) * 2 - 1, (p) => pics.forEach((i) => { i.style.translate = `0 ${(p * -6).toFixed(2)}%`; }));
  });
  $$('.xlink__b').forEach((img) => add(img.parentElement, (r) => clamp((innerHeight - r.top) / (innerHeight + r.height)) * 2 - 1, (p) => { img.style.translate = `0 ${(p * (small() ? -14 : -46)).toFixed(1)}px`; }));

  // ленты карточек: съезжаются справа. Первая карточка стоит на месте, чтобы лента не сбивалась
  $$('.track:not(#cal-cards), .sl').forEach((t) => {
    if (t.closest('#cal')) return;
    const kids = [...t.children];
    add(t, (r) => enter(r, 1, 0.45), (p) => { const k = 1 - ease(p); kids.forEach((c, i) => { c.style.translate = k < 0.002 || !i ? '' : `${(k * Math.min(i, 4) * (small() ? 40 : 90)).toFixed(1)}px 0`; }); });
  });

  // шаги 01–04 поднимаются лесенкой; на телефоне складываются стопкой (motion.css)
  $$('.way__grid').forEach((g) => {
    const kids = [...g.children];
    add(g, (r) => enter(r, 1, 0.4), (p) => { const k = 1 - ease(p), off = innerWidth <= 560; kids.forEach((c, i) => { c.style.translate = off || k < 0.002 ? '' : `0 ${(k * (50 + (i % 4) * 70)).toFixed(1)}px`; }); });
  });

  // галерея «Как это было»: плитки подрастают по очереди
  $$('#gal-tiles').forEach((g) => {
    add(g, (r) => enter(r, 1, 0.35), (p) => { [...g.children].forEach((c, i) => { const q = ease(clamp(p * 1.6 - i * 0.12)); c.style.scale = q > 0.998 ? '' : (0.82 + 0.18 * q).toFixed(3); c.style.opacity = q > 0.998 ? '' : clamp(q * 1.4).toFixed(3); }); });
  });

  // программа по дням: следующий день наезжает на предыдущий
  $$('.pdays').forEach((list) => {
    const days = [...list.children];
    const fit = () => days.forEach((d, i) => {
      const top = (small() ? 12 : 24) + i * (small() ? 8 : 14);
      // раскрытый день выше экрана не «прилипает», иначе его нельзя дочитать
      d.classList.toggle('is-pin', i < days.length - 1 && d.offsetHeight + top < innerHeight - 90);
      d.style.setProperty('--top', top + 'px');
    });
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => { fit(); kick(); }); days.forEach((d) => ro.observe(d)); }
    addEventListener('resize', fit); fit();
    days.slice(0, -1).forEach((d, i) => add(d, (r) => (d.classList.contains('is-pin') ? clamp(1 - (days[i + 1].getBoundingClientRect().top - r.top) / d.offsetHeight) : 0), (p) => { d.style.scale = p < 0.002 ? '' : (1 - p * 0.05).toFixed(4); }));
  });

  /* ---------- общий цикл: работает только пока что-то движется ---------- */
  let raf = 0;
  function frame() {
    raf = 0;
    const vh = innerHeight; let busy = false;
    last = document.documentElement.scrollHeight - vh;
    const jobs = [];
    items.forEach((it) => {
      const r = it.ref.getBoundingClientRect();
      if (!r.height || (it.cur !== null && (r.top > vh * 1.4 || r.bottom < -vh * 0.4))) { if (r.height) { const e = it.at(r); if (e !== it.cur) { it.cur = e; jobs.push(it); } } return; }
      const goal = it.at(r), d = it.cur === null ? 0 : goal - it.cur;
      const v = it.now || it.cur === null || Math.abs(d) < 0.0015 ? goal : it.cur + d * 0.16;
      if (v !== goal) busy = true;
      if (v !== it.cur) { it.cur = v; jobs.push(it); }
    });
    reveal();
    jobs.forEach((it) => it.set(it.cur));
    if (busy) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  addEventListener('load', kick);
  kick();
})();
