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
  const add = (ref, at, set) => items.push({ ref, at, set, cur: null });
  const enter = (r, from, to) => clamp((innerHeight * from - r.top) / (innerHeight * (from - to)));

  // первый экран: фото уходит медленнее страницы, текст плавно гаснет
  $$('.hero, .t-hero').forEach((h) => {
    const bg = $('.slider__video, .t-hero__bg', h), tx = $('.hero__in, .t-hero__in', h);
    add(h, (r) => clamp(-r.top / r.height), (p) => {
      if (bg) bg.style.translate = `0 ${(p * 22).toFixed(2)}%`;
      if (tx) { tx.style.translate = `0 ${(p * (small() ? 40 : 110)).toFixed(1)}px`; tx.style.opacity = small() ? '' : clamp(1.25 - p * 1.7).toFixed(3); }
    });
  });

  // тёмные и цветные блоки раскрываются в стороны, пока выезжают на экран
  $$('main > .tours--dark:not(.cal), .story, .faq-sec--dark, .crew--dark, .people, .hist, .gift__card, .places, .book, .spb__card, .ask, .plaque, .footer').forEach((el) => {
    const foot = el.matches('.footer');
    const cs = getComputedStyle(el), end = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map((v) => parseFloat(v) || 0);
    add(el, (r) => (foot ? clamp((innerHeight - r.top) / Math.min(r.height, innerHeight * 0.6)) : enter(r, 1, 0.4)), (p) => {
      if (p >= 0.999) { el.style.clipPath = ''; return; }
      const k = 1 - ease(p), side = (small() ? 14 : Math.min(120, innerWidth * 0.07)) * k, r = end.map((v) => (v + (48 - v) * k).toFixed(1) + 'px').join(' ');
      el.style.clipPath = `inset(0 ${side.toFixed(1)}px round ${r})`;
    });
  });

  // фото «плывут» внутри своих рамок
  $$('.story__ph img, .life__ph img, .city__ph img, .ask__ph img, .plaque__bg').forEach((img) => {
    img.parentElement.classList.add('px'); img.classList.add('px__i');
    add(img.parentElement, (r) => clamp((innerHeight - r.top) / (innerHeight + r.height)) * 2 - 1, (p) => { img.style.translate = `0 ${(p * -6).toFixed(2)}%`; });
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

  // знак RAPT на верёвке у правого края: спускается вместе с прокруткой и качается от скорости (только широкий экран)
  const line = document.createElement('div');
  line.className = 'drop'; line.setAttribute('aria-hidden', 'true');
  line.innerHTML = '<i></i><img src="assets/logo/rapt-mark.svg" alt="">';
  document.body.appendChild(line);
  let ang = 0, vel = 0, lastY = scrollY;
  const drop = { cur: null };

  /* ---------- общий цикл: работает только пока что-то движется ---------- */
  let raf = 0;
  function frame() {
    raf = 0;
    const vh = innerHeight; let busy = false;
    const jobs = [];
    items.forEach((it) => {
      const r = it.ref.getBoundingClientRect();
      if (!r.height || (it.cur !== null && (r.top > vh * 1.4 || r.bottom < -vh * 0.4))) { if (r.height) { const e = it.at(r); if (e !== it.cur) { it.cur = e; jobs.push(it); } } return; }
      const goal = it.at(r), d = it.cur === null ? 0 : goal - it.cur;
      const v = it.cur === null || Math.abs(d) < 0.0015 ? goal : it.cur + d * 0.16;
      if (v !== goal) busy = true;
      if (v !== it.cur) { it.cur = v; jobs.push(it); }
    });
    const max = document.documentElement.scrollHeight - vh, gp = max > 0 ? clamp(scrollY / max) : 0;
    const dd = drop.cur === null ? 0 : gp - drop.cur; drop.cur = drop.cur === null || Math.abs(dd) < 0.0004 ? gp : drop.cur + dd * 0.14; if (drop.cur !== gp) busy = true;
    vel += Math.max(-2.2, Math.min(2.2, (scrollY - lastY) * 0.02)) - ang * 0.05; lastY = scrollY; vel *= 0.93; ang += vel;
    if (Math.abs(ang) + Math.abs(vel) > 0.05) busy = true; else { ang = 0; vel = 0; }
    reveal();
    jobs.forEach((it) => it.set(it.cur));
    line.style.setProperty('--y', (90 + drop.cur * (vh - 190)).toFixed(1) + 'px');
    line.style.setProperty('--a', Math.max(-24, Math.min(24, ang)).toFixed(2) + 'deg');
    line.classList.toggle('is-on', scrollY > vh * 0.5);
    if (busy) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  addEventListener('load', kick);
  kick();
})();
