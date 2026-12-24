// RAPT — всё, что строится из js/data.js: карточки поездок, расписание, конструктор цены, альбомы, блок площадок.
// Подключается после data.js и до main.js: main.js «оживляет» уже готовые карточки и кнопки.
(function () {
  const D = window.RAPT;
  if (!D) return;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- тексты и даты ---------- */
  const SHORT = /(^|[\s(«])(в|во|на|с|со|и|а|к|ко|о|об|у|по|за|из|от|до|не|ни|но|для|без|при|под|над|что|как|или|мы|вы) (?=\S)/gi;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nb = (s) => { let t = String(s); for (let i = 0; i < 2; i++) t = t.replace(SHORT, '$1$2\u00A0'); return esc(t.replace(/ — /g, '\u00A0— ').replace(/(\d) (?=(\d{3}|м|км|₽|минут|дн|прыж)(\W|$|\S))/g, '$1\u00A0')); };
  const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MONTH = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const WEEK = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  const ymd = (s) => s.split('-').map(Number);
  const day = (s) => { const [, m, d] = ymd(s); return d + '\u00A0' + MON[m - 1]; };
  const range = (d) => { const a = ymd(d[0]), b = ymd(d[1]); return a[1] === b[1] ? (a[2] === b[2] ? day(d[1]) : a[2] + '–' + day(d[1])) : day(d[0]) + '\u00A0– ' + day(d[1]); };
  const weekday = (s) => { const [y, m, d] = ymd(s); return WEEK[new Date(y, m - 1, d).getDay()]; };
  const plural = (n, a, b, c) => { const t = n % 100, o = n % 10; return t > 10 && t < 15 ? c : o === 1 ? a : o > 1 && o < 5 ? b : c; };
  const days = (d) => { const u = (s) => { const [y, m, k] = ymd(s); return Date.UTC(y, m - 1, k); }; const n = (u(d[1]) - u(d[0])) / 864e5 + 1; return n + '\u00A0' + plural(n, 'день', 'дня', 'дней'); };
  const money = (n) => n.toLocaleString('ru-RU').replace(/\s/g, '\u00A0') + '\u00A0₽';
  const now = new Date();
  const TODAY = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  const mon = (k) => MONTH[Number(k.slice(5, 7)) - 1];
  const live = (t) => t.dates.filter((d) => d[0] >= TODAY).sort((a, b) => a[0].localeCompare(b[0]));
  const trips = D.trips.filter((t) => live(t).length || !t.dates.length);
  const byId = (id) => D.trips.find((t) => t.id === id);

  /* ---------- карточка поездки: одна на весь сайт ---------- */
  // Страницы поездки ещё нет — кнопка открывает форму вопроса с названием поездки
  const href = (t, d) => t.url ? t.url + (d ? '?date=' + d[0] + '#book' : '') : '#';
  const action = (t, d) => t.url ? `href="${href(t, d)}"` : `href="https://t.me/raptteam_manager" data-form="${t.wait ? 'apply' : 'ask'}" data-topic="${esc(t.name + (d ? ', ' + range(d) : ''))}"`;
  const soonPh = (t) => `<div class="card__img card__img--soon" aria-hidden="true"><span>${esc(t.name)}</span><small>Фото с\u00A0разведки\u00A0— скоро</small></div>`;
  function dateChips(t, month) {
    const all = live(t).filter((d) => !month || d[0].startsWith(month));
    if (!all.length) return `<ul class="card__dates card__dates--wait" aria-label="Даты"><li>${t.month ? mon(t.month) + (t.wait ? '\u00A0— лист ожидания' : ', даты уточняются') : 'Даты уточняются'}</li></ul>`;
    const st = (d) => d[2] === 'full' ? ' class="is-full" title="Группа набрана"' : '';
    return `<ul class="card__dates" aria-label="Даты">${all.map((d) => `<li${st(d)}>${range(d)}${d[2] === 'full' ? '<span class="sr">, группа набрана</span>' : ''}</li>`).join('')}${all.length > 1 ? `<li class="card__more">ещё ${all.length - 1}</li>` : ''}</ul>`;
  }
  function card(t, i) {
    const all = live(t), full = all.length && all.every((d) => d[2] === 'full');
    const ph = t.photos.length
      ? `<div class="card__ph${t.photos.length > 1 ? ' card__ph--gallery' : ''}"><p class="card__price">${nb(t.price)}</p>${full ? '<p class="card__full">Группа набрана</p>' : ''}${t.photos.map((p) => `<img class="card__img" src="assets/img/${p[0]}" alt="${esc(p[1])}" loading="lazy">`).join('')}</div>`
      : `<div class="card__ph"><p class="card__price">${nb(t.price)}</p>${soonPh(t)}</div>`;
    return `<li class="card" style="--i:${i}" data-trip="${t.id}">${ph}<div class="card__body"><h3 class="card__title">${esc(t.name)}</h3><p class="card__text">${nb(t.text)}</p><div class="card__foot">${dateChips(t)}<p class="card__group">${nb(t.group)}</p></div><a class="btn btn--line" ${action(t)}>${t.wait ? 'В\u00A0лист ожидания' : 'Подробнее'}</a></div></li>`;
  }
  // <ul data-cards>                 — все поездки
  // <ul data-cards="caucasus,big">  — только выбранные, в этом порядке;  data-skip="camp" — все, кроме
  $$('[data-cards]').forEach((ul) => {
    const pick = ul.dataset.cards ? ul.dataset.cards.split(',').map((x) => trips.find((t) => t.id === x.trim())).filter(Boolean) : trips;
    ul.innerHTML = pick.filter((t) => t.id !== ul.dataset.skip).map(card).join('');
  });

  /* ---------- прыжки: ближайшие даты ---------- */
  const jd = (j) => j.dates.filter((d) => d[0] >= TODAY).sort((a, b) => a[0].localeCompare(b[0]));
  const jumps = [...D.jumps].sort((a, b) => ((jd(a)[0] || ['9'])[0]).localeCompare((jd(b)[0] || ['9'])[0]));
  const slots = D.jumps.flatMap((j) => jd(j).map((d) => ({ j, d }))).sort((a, b) => a.d[0].localeCompare(b.d[0]));

  // Главная: плашка на верёвке. Есть анонс — ближайший прыжок, нет — зимний текст
  (function () {
    const w = $('.spb__state--winter'), s = $('.spb__state--season');
    if (!w || !s) return;
    w.hidden = !!slots.length; s.hidden = !slots.length;
    if (!slots.length) return;
    const { j, d } = slots[0];
    $('.spb__date', s).textContent = `${j.name} · ${j.height}\u00A0метров`;
    $('.spb__meta', s).innerHTML = `${day(d[0])}, ${weekday(d[0])}<br>${d[1]} · ${money(j.price)}`;
  })();

  // Календарь: блок «Прыжки в Петербурге»
  (function () {
    const ph = $('#city-ph'), list = $('#city-slots');
    if (!ph || !list) return;
    ph.innerHTML = D.jumps.map((j) => `<li><a href="jumps.html#${j.id}"><img src="assets/img/${j.cover}" alt="" loading="lazy"><b>${j.name}</b><span>${j.height}\u00A0метров</span></a></li>`).join('');
    list.innerHTML = slots.length
      ? `<ul class="slots">${slots.map(({ j, d }) => `<li><a href="jumps.html#${j.id}"><span><b>${day(d[0])} · ${j.name}</b><small>${d[1]}</small></span><strong>${money(j.price)}</strong></a></li>`).join('')}</ul>`
      : `<p class="slots__none">${nb('Новые даты объявим в ближайшее время. Обычно мы публикуем расписание в начале недели.')}</p>`;
  })();

  /* ---------- видео: играет прямо в карточке, есть кнопка «на весь экран» ---------- */
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const vid = (v, alt) => `<div class="vid" data-vid><video src="${v.src}" poster="${v.poster}" playsinline loop preload="none" aria-label="${esc(alt)}"></video>${v.note ? `<span class="vid__note">${esc(v.note)}</span>` : ''}<button class="vid__play" type="button" aria-label="Включить видео">${PLAY}</button><button class="vid__full" type="button" aria-label="На весь экран"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>`;
  document.addEventListener('click', (e) => {
    const box = e.target.closest('[data-vid]');
    if (!box) return;
    const v = $('video', box);
    if (e.target.closest('.vid__full')) {
      if (v.requestFullscreen) v.requestFullscreen().catch(() => {}); else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
      v.play().catch(() => {});
    } else if (v.paused) v.play().catch(() => {}); else v.pause();
    box.classList.toggle('is-on', !v.paused);
  });
  // play/pause не всплывают — ловим на погружении, чтобы вид кнопки всегда совпадал с состоянием видео
  ['play', 'pause'].forEach((n) => document.addEventListener(n, (e) => { const b = e.target.closest && e.target.closest('[data-vid]'); if (b) b.classList.toggle('is-on', n === 'play'); }, true));
  const stopVideos = (root) => $$('video', root).forEach((v) => { if (!v.muted) v.pause(); });

  /* ---------- альбом и просмотр на весь экран ----------
     Кнопка «Назад» и жест на телефоне: просмотр → альбом → страница. Прокрутка страницы не сбивается. */
  const albums = {};
  const Album = (function () {
    let dlg, grid, view, stage, count, cur = null, idx = 0;
    const lock = (on) => document.documentElement.classList.toggle('is-locked', on);
    function build() {
      if (dlg) return;
      dlg = document.createElement('dialog'); dlg.className = 'album';
      dlg.innerHTML = '<div class="album__bar"><button class="btn btn--white album__back" type="button"></button><p class="album__name"></p></div><ul class="album__grid"></ul>';
      view = document.createElement('dialog'); view.className = 'view'; view.setAttribute('aria-label', 'Просмотр');
      view.innerHTML = '<div class="view__stage"></div><p class="view__count" aria-live="polite"></p><button class="lbox__x" type="button" aria-label="Закрыть">×</button><button class="lbox__nav lbox__nav--p" type="button" aria-label="Назад">←</button><button class="lbox__nav lbox__nav--n" type="button" aria-label="Вперёд">→</button>';
      document.body.append(dlg, view);
      grid = $('.album__grid', dlg); stage = $('.view__stage', view); count = $('.view__count', view);
      $('.album__back', dlg).addEventListener('click', () => history.back());
      $('.lbox__x', view).addEventListener('click', () => history.back());
      $('.lbox__nav--p', view).addEventListener('click', () => go(-1));
      $('.lbox__nav--n', view).addEventListener('click', () => go(1));
      [dlg, view].forEach((d) => {
        d.addEventListener('cancel', (e) => { e.preventDefault(); history.back(); });
        d.addEventListener('click', (e) => { if (e.target === d) e.stopPropagation(); }); // общий обработчик окон закрыл бы альбом мимо истории
      });
      grid.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) openView(cur, Number(b.dataset.i)); });
      view.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
      // свайп
      let x0 = null, y0 = 0;
      stage.addEventListener('touchstart', (e) => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
      stage.addEventListener('touchend', (e) => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
      }, { passive: true });
      stage.addEventListener('click', (e) => { if (e.target === stage) history.back(); });
      let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (dlg.open) layout(); }, 150); });
    }
    // «Умная» плитка: вертикальный кадр — 1 клетка, горизонтальный — 2 в ширину, некоторые вертикальные — крупные 2×2.
    // Перебираем, какие кадры сделать крупными, пока плитка не сложится ровно, без дыр
    function pack(items, cols, big) {
      const occ = []; const free = (r, c) => !(occ[r] && occ[r][c]);
      items.forEach((it, i) => {
        const w = big.has(i) || it.w > it.h ? 2 : 1, h = big.has(i) ? 2 : 1;
        for (let r = 0; ; r++) for (let c = 0; c + w <= cols; c++) {
          let ok = true;
          for (let y = 0; y < h && ok; y++) for (let x = 0; x < w; x++) if (!free(r + y, c + x)) { ok = false; break; }
          if (!ok) continue;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) (occ[r + y] = occ[r + y] || [])[c + x] = 1;
          return;
        }
      });
      let holes = 0; for (let r = 0; r < occ.length; r++) for (let c = 0; c < cols; c++) if (free(r, c)) holes++;
      return holes;
    }
    function choose(items, cols) {
      const vert = items.map((it, i) => i).filter((i) => items[i].h >= items[i].w).slice(0, 12);
      const min = cols > 2 && items.length > 5 ? Math.min(vert.length, Math.max(1, Math.round(items.length / 9))) : 0;
      let best = new Set(), bestHoles = Infinity;
      const tryIt = (list) => { const s = new Set(list), h = pack(items, cols, s); if (h < bestHoles) { best = s; bestHoles = h; } return h === 0; };
      const walk = (from, left, list) => { if (!left) return tryIt(list); for (let k = from; k <= vert.length - left; k++) if (walk(k + 1, left - 1, [...list, vert[k]])) return true; return false; };
      for (let n = min; n <= Math.min(min + 3, vert.length); n++) if (walk(0, n, [])) break;
      return best;
    }
    function layout() {
      const items = albums[cur].items, cols = window.innerWidth <= 760 ? 2 : window.innerWidth <= 1100 ? 3 : 4;
      const big = choose(items, cols);
      grid.style.setProperty('--cols', cols);
      const cs = getComputedStyle(grid), gap = parseFloat(cs.columnGap) || 0;
      const w = (grid.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - gap * (cols - 1)) / cols;
      grid.style.gridAutoRows = Math.round(w * 1.5) + 'px'; // клетка — вертикальный кадр 2:3
      [...grid.children].forEach((li, i) => { li.className = big.has(i) ? 'is-big' : items[i].w > items[i].h ? 'is-wide' : ''; });
    }
    function show(id) {
      build();
      if (cur !== id || !grid.children.length) {
        cur = id; const a = albums[id];
        $('.album__back', dlg).textContent = a.back; $('.album__name', dlg).textContent = a.title; dlg.setAttribute('aria-label', a.title);
        grid.innerHTML = a.items.map((it, i) => `<li><button type="button" data-i="${i}" aria-label="${it.video ? 'Видео' : 'Фото'} ${i + 1}: ${esc(it.alt)}"><img src="${it.src}" width="${it.w}" height="${it.h}" alt="" loading="lazy" decoding="async">${it.video ? `<i class="album__play">${PLAY}</i>` : ''}</button></li>`).join('');
        }
      if (!dlg.open) { dlg.showModal(); dlg.scrollTop = 0; }
      layout();
    }
    function draw(i) {
      const items = albums[cur].items; idx = (i + items.length) % items.length;
      const it = items[idx];
      stage.innerHTML = it.video ? `<video src="${it.video}" poster="${it.src}" controls autoplay loop playsinline></video>` : `<img src="${it.src}" alt="${esc(it.alt)}">`;
      count.textContent = `${idx + 1} / ${items.length}`;
      const next = items[(idx + 1) % items.length]; if (next && !next.video) new Image().src = next.src;
    }
    function go(k) { draw(idx + k); history.replaceState({ ...history.state, view: idx }, ''); }
    function openAlbum(id) { stopVideos(); history.pushState({ album: id }, ''); render(); }
    function openView(id, i) { stopVideos(); history.pushState({ album: id, view: i, direct: !(dlg && dlg.open) }, ''); render(); }
    function render() {
      const s = history.state || {}, ok = s.album && albums[s.album];
      if (!ok) { if (view && view.open) { view.close(); stage.innerHTML = ''; } if (dlg && dlg.open) dlg.close(); lock(false); return; }
      build(); lock(true);
      if (!s.direct) show(s.album); else { cur = cur === s.album ? cur : (grid.innerHTML = '', s.album); }
      if (s.view != null) { draw(s.view); if (!view.open) view.showModal(); }
      else if (view.open) { view.close(); stage.innerHTML = ''; const b = grid.children[idx] && $('button', grid.children[idx]); if (b) b.focus({ preventScroll: true }); }
    }
    window.addEventListener('popstate', render);
    return { openAlbum, openView, render };
  })();
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-album]');
    if (b) { if (b.dataset.view) Album.openView(b.dataset.album, Number(b.dataset.view)); else Album.openAlbum(b.dataset.album); }
  });

  // Страница тура: «Как это было». На компьютере 6 кадров, на телефоне 4; на последнем — сколько ещё в альбоме
  (function () {
    const box = $('#gal-tiles');
    if (!box) return;
    const t = byId(box.dataset.trip), a = t.album, id = 'trip-' + t.id;
    albums[id] = { items: a, title: 'Как это было', back: 'К странице тура' };
    const word = a.some((x) => x.video) ? 'фото и\u00A0видео' : 'фото';
    const more = (n, cls) => a.length > n ? `<button class="gt__more ${cls}" type="button" data-album="${id}"><b>+${a.length - n}</b> ${word}</button>` : '';
    box.innerHTML = a.slice(0, 6).map((it, i) => `<li class="gt gt--${i + 1}">${it.video
      ? vid({ src: it.video, poster: it.src }, it.alt)
      : `<button class="gt__ph" type="button" data-album="${id}" data-view="${i}" aria-label="Открыть фото: ${esc(it.alt)}"><img src="${it.src}" alt="${esc(it.alt)}" loading="lazy"></button>`}${i === 3 ? more(4, 'gt__more--m') : ''}${i === 5 ? more(6, 'gt__more--d') : ''}</li>`).join('');
  })();

  /* ---------- страница прыжков: выбор площадки ---------- */
  (function () {
    const root = $('#places');
    if (!root) return;
    if (!slots.length) $('#places-title').innerHTML = 'Где мы <span class="mark">прыгаем</span>';
    const tabs = $('#places-tabs'), panel = $('#places-panel');
    jumps.forEach((j) => {
      const items = j.photos.map((p) => ({ src: `assets/img/jumps/${j.id}-${p[0]}.jpg`, w: p[1], h: p[2], alt: `${j.name}, площадка для прыжков` }));
      if (j.video && j.video.own) items.splice(1, 0, { video: j.video.src, src: j.video.poster, w: 576, h: 1024, alt: `Прыжок: ${j.name}` });
      albums[j.id] = { items, title: `${j.name}, ${j.height}\u00A0м`, back: 'К прыжкам' };
    });
    tabs.innerHTML = jumps.map((j) => { const d = jd(j)[0]; return `<button class="ptab" type="button" role="tab" id="tab-${j.id}" aria-controls="places-panel" data-j="${j.id}"><img src="assets/img/jumps/${j.thumb}" alt=""><span class="ptab__t"><b>${j.name}</b><span>${j.height}\u00A0м · ${money(j.price)}</span><span>${d ? day(d[0]) : 'Дата уточняется'}</span></span></button>`; }).join('');
    const map = (u, t) => u ? `<a href="${u}" target="_blank" rel="noopener">${t || 'Открыть на карте'}</a>` : '';
    let how = false;
    function select(id, focus) {
      const j = D.jumps.find((x) => x.id === id); if (!j) return;
      $$('.ptab', tabs).forEach((b) => { const on = b.dataset.j === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
      const al = albums[id].items, extra = al.length - 1, ds = jd(j);
      panel.setAttribute('aria-labelledby', 'tab-' + id);
      panel.innerHTML = `<div class="pl__top"><div class="pl__media">
          <button class="pl__ph" type="button" data-album="${id}" aria-label="Открыть альбом: ${j.name}"><img src="${al[0].src}" alt="${esc(al[0].alt)}">${extra ? `<span class="pl__more">+${extra}\u00A0${al.some((x) => x.video) ? 'фото и\u00A0видео' : 'фото'}</span>` : ''}</button>
          ${j.video ? vid(j.video, 'Видео прыжка') : ''}</div>
        <div class="pl__info"><p class="pl__place">${esc(j.place)}</p><h3 class="pl__name">${j.name} <span>${j.height}\u00A0м</span></h3><p class="pl__text">${nb(j.text)}</p>
          <div class="pl__when"><ul>${ds.length ? ds.map((d) => `<li><b>${day(d[0])}, ${weekday(d[0])}</b><span>${d[1]}</span></li>`).join('') : '<li><b>Дата уточняется</b></li>'}</ul><p class="pl__price"><b>${money(j.price)}</b><span>за\u00A0прыжок</span></p></div></div></div>
        <details class="pl__how"${how ? ' open' : ''}><summary>Как добраться</summary><div class="pl__roads"><div><h4>На автомобиле</h4><p>${nb(j.car)}</p>${map(j.carMap)}</div><div><h4>Общественным транспортом</h4><p>${nb(j.bus)}</p>${map(j.busMap, j.busMapText)}</div><p class="pl__note">${nb(D.jumpsNote)}</p></div></details>`;
      $('.pl__how', panel).addEventListener('toggle', (e) => { how = e.target.open; });
    }
    tabs.addEventListener('click', (e) => { const b = e.target.closest('.ptab'); if (!b) return; stopVideos(panel); select(b.dataset.j); history.replaceState(history.state, '', '#' + b.dataset.j); });
    tabs.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; e.preventDefault();
      const i = jumps.findIndex((j) => j.id === e.target.closest('.ptab').dataset.j); select(jumps[(i + k + jumps.length) % jumps.length].id, true);
    });
    // прямая ссылка jumps.html#morkovka: открывает площадку и прокручивает к блоку
    const fromHash = (instant) => {
      const id = location.hash.slice(1); if (!D.jumps.some((j) => j.id === id)) return false;
      select(id); root.scrollIntoView({ behavior: instant || calm ? 'auto' : 'smooth' }); return true;
    };
    select(jumps[0].id);
    if (fromHash(true)) window.addEventListener('load', () => { if (!(history.state || {}).album) root.scrollIntoView({ behavior: 'auto' }); }, { once: true });
    window.addEventListener('hashchange', () => fromHash());
  })();

  /* ---------- календарь: карточки / по датам, фильтр по месяцам ---------- */
  (function () {
    const root = $('#cal');
    if (!root) return;
    const grid = $('#cal-cards'), list = $('#cal-dates'), months = $('#cal-months'), modes = $$('[data-mode]', root), pager = $('#cal-pager');
    const first = (t) => { const d = live(t)[0]; return (t.top ? '0' : '') + (d ? d[0] : t.month ? t.month + '-99' : '9999'); };
    const sorted = [...trips].sort((a, b) => first(a).localeCompare(first(b)));
    const events = trips.flatMap((t) => live(t).map((d) => ({ t, d, m: d[0].slice(0, 7) }))).sort((a, b) => a.d[0].localeCompare(b.d[0]) || a.d[1].localeCompare(b.d[1]));
    const waits = trips.filter((t) => !live(t).length);
    const keys = [...new Set([...events.map((e) => e.m), ...waits.map((t) => t.month).filter(Boolean)])].sort();
    const people = '<svg class="row__ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="7" r="3.3"/><path d="M2 20v-2a7 5 0 0 1 14 0v2M15 4q6 3 0 6m2 3q5 1 5 6"/></svg>';

    grid.innerHTML = sorted.map(card).join('');
    months.innerHTML = ['', ...keys].map((k) => `<button type="button" data-m="${k}" aria-pressed="false">${k ? mon(k) : 'Все даты'}</button>`).join('');
    const row = (t, d) => {
      const s = d && { full: 'Группа набрана', wait: 'Лист ожидания' }[d[2]];
      const img = t.photos.length ? `<img src="assets/img/${t.photos[0][0]}" alt="" loading="lazy">` : `<span class="row__soon">Фото скоро</span>`;
      return `<li><a class="row${d && d[2] === 'full' ? ' is-full' : ''}" ${action(t, d)}><span class="row__ph">${img}</span><span class="row__date"><b>${d ? range(d) : t.month ? mon(t.month) : 'Даты'}</b><small>${d ? days(d) : t.wait ? 'Лист ожидания' : 'Даты уточняются'}</small></span><span class="row__main"><b class="row__name">${esc(t.name)}</b><span class="row__text">${nb(t.text)}</span><span class="row__group">${people}${nb(t.group)}</span></span><span class="row__price"><b>${nb(t.price)}</b>${s ? `<small>${s}</small>` : ''}</span></a></li>`;
    };
    const group = (k, rows) => `<section class="mgroup" data-m="${k}"><h2 class="mgroup__t">${k ? mon(k) : 'Даты уточняются'}</h2><ul class="rows">${rows}</ul></section>`;
    list.innerHTML = keys.map((k) => group(k, events.filter((e) => e.m === k).map((e) => row(e.t, e.d)).join('') + waits.filter((t) => t.month === k).map((t) => row(t)).join(''))).join('')
      + (waits.some((t) => !t.month) ? group('', waits.filter((t) => !t.month).map((t) => row(t)).join('')) : '');

    const q = new URLSearchParams(location.search);
    let mode = q.get('view') === 'dates' ? 'dates' : 'cards', month = keys.includes(q.get('month')) ? q.get('month') : '';
    const visible = () => [...grid.children].filter((c) => !c.hidden);
    const cnt = $('b', pager), total = $('span', pager), [prev, next] = $$('button', pager);
    const step = () => { const v = visible(); return v[1] ? v[1].offsetLeft - v[0].offsetLeft : 0; };
    const sync = () => { const v = visible(), s = step(), i = s ? Math.max(0, Math.min(v.length - 1, Math.round(grid.scrollLeft / s))) : 0; cnt.textContent = String(i + 1).padStart(2, '0'); total.textContent = String(v.length).padStart(2, '0'); prev.disabled = i === 0; next.disabled = i >= v.length - 1; pager.classList.toggle('is-off', v.length < 2); return i; };
    [prev, next].forEach((b, k) => b.addEventListener('click', () => grid.scrollTo({ left: (sync() + (k ? 1 : -1)) * step(), behavior: calm ? 'auto' : 'smooth' })));
    grid.addEventListener('scroll', sync, { passive: true }); window.addEventListener('resize', sync);
    function paint(save) {
      modes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      $$('button', months).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === month)));
      root.dataset.view = mode; grid.hidden = pager.hidden = mode !== 'cards'; list.hidden = mode !== 'dates';
      [...grid.children].forEach((c) => {
        const t = byId(c.dataset.trip); c.hidden = !!month && !(live(t).some((d) => d[0].startsWith(month)) || (!live(t).length && t.month === month));
        const ul = $('.card__dates', c); if (!c.hidden && ul) ul.outerHTML = dateChips(t, month);
      });
      // порядок — по ближайшей дате, а с выбранным месяцем — по дате внутри него
      const key = (t) => { const d = month && live(t).find((x) => x[0].startsWith(month)); return d ? d[0] : first(t); };
      [...grid.children].sort((a, b) => key(byId(a.dataset.trip)).localeCompare(key(byId(b.dataset.trip)))).forEach((c) => grid.append(c));
      $$('.mgroup', list).forEach((g) => { g.hidden = !!month && g.dataset.m !== month; });
      grid.scrollLeft = 0; sync();
      if (save) { const u = new URLSearchParams(); if (mode === 'dates') u.set('view', 'dates'); if (month) u.set('month', month); const s = u.toString(); history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '')); }
    }
    modes.forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; paint(true); }));
    months.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; month = b.dataset.m; paint(true); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    paint();
  })();

  /* ---------- конструктор «Даты и стоимость» ---------- */
  // Что гость выбрал сам. Значения по умолчанию за пожелания не считаем
  let choice = null;
  (function () {
    const box = $('#calc');
    if (!box) return;
    const t = byId(box.dataset.trip), b = t.book, dates = live(t), T = b.tariffs, one = T.length === 1;
    const seat = (s) => s === 'full' ? 'Мест нет' : s === 'wait' ? 'Лист ожидания' : typeof s === 'number' ? s + '\u00A0' + plural(s, 'место', 'места', 'мест') : 'Есть места';
    const asked = new URLSearchParams(location.search).get('date');
    const st = { d: dates.findIndex((d) => d[2] !== 'full'), t: 0, pd: false, pt: false };
    const k = dates.findIndex((d) => d[0] === asked);
    if (k > -1 && dates[k][2] !== 'full') { st.d = k; st.pd = true; }
    box.innerHTML = `<div class="calc__card">
        <fieldset class="calc__dates"><legend class="sr">Дата</legend>${dates.map((d, i) => `<label><input type="radio" name="calc-date" value="${i}"${i === st.d ? ' checked' : ''}${d[2] === 'full' ? ' disabled' : ''}><span><b>${range(d)}</b><small>${seat(d[2])}</small></span></label>`).join('') || '<p class="calc__nodates">Даты уточняются</p>'}</fieldset>
        <div class="calc__sum" aria-live="polite"></div>
        ${one ? '' : `<fieldset class="calc__tariffs"><legend class="sr">Вариант участия</legend>${T.map((x, i) => `<label><input type="radio" name="calc-tariff" value="${i}"${i ? '' : ' checked'}><span>${nb(x.name)}</span><b>${money(x.price)}</b></label>`).join('')}</fieldset>`}
        <button class="btn btn--red btn--lg calc__go" type="button" data-form="apply">Оставить заявку</button>
        <p class="calc__note">Оплачивать при подаче заявки не\u00A0нужно</p>
        <button class="calc__ask" type="button" data-form="ask"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 0 1-13 8l-5 1 1-5a9 9 0 1 1 17-4Z"/><path d="M8 10h8m-8 4h5"/></svg>Задать вопрос</button>
      </div><div class="calc__info">
        <h3>Что входит в\u00A0стоимость</h3><ul class="calc__inc"></ul>
        <h3>Оплачивается отдельно</h3><ul class="calc__ext"></ul><div class="calc__guide" hidden></div>
        ${b.jumps ? `<h3>Стоимость прыжков</h3><ul class="calc__jumps">${b.jumps.map((j) => `<li><span>${nb(j[0])}</span><b>${money(j[1])}</b></li>`).join('')}</ul>` : ''}</div>`;
    const li = (a) => a.map((x) => `<li${x.need ? ' class="is-main"' : ''}>${nb(x.text || x)}</li>`).join('');
    function paint() {
      const x = T[st.t];
      $('.calc__sum', box).innerHTML = `${one ? '' : `<h3>${nb(x.name)}</h3>`}<p class="calc__price">${money(x.price)} <small>/ ${esc(b.unit)}</small></p>${x.text ? `<p>${nb(x.text)}</p>` : ''}`;
      $('.calc__inc', box).innerHTML = li(x.included || b.included.filter((i) => !i.need || (x.has || []).includes(i.need)));
      $('.calc__ext', box).innerHTML = li(x.extra || b.extra);
      const g = $('.calc__guide', box); g.hidden = !x.guide; if (x.guide) g.innerHTML = `<b>${nb(x.guide[0])}</b><p>${nb(x.guide[1])}</p>`;
      const d = dates[st.d], full = [d && range(d), one ? '' : x.name, money(x.price)].filter(Boolean);
      choice = { trip: t.name, jump: x.id === 'one-jump', all: full, picked: [st.pd && d ? range(d) : '', st.pt ? x.name : ''].filter(Boolean) };
    }
    box.addEventListener('change', (e) => {
      if (e.target.name === 'calc-date') { st.d = Number(e.target.value); st.pd = true; }
      if (e.target.name === 'calc-tariff') { st.t = Number(e.target.value); st.pt = true; }
      paint();
    });
    paint();
    // пришли по ссылке с датой: когда всё загрузится, поправить прокрутку к блоку
    if (asked && location.hash === '#book' && !history.state) window.addEventListener('load', () => $('#book').scrollIntoView({ behavior: 'auto' }), { once: true });
  })();

  /* ---------- «Не знаете, что выбрать?»: примеры ответов из расписания, прошедшие даты не попадут ---------- */
  $$('[data-advice]').forEach((box) => {
    let t = 0.3;
    box.innerHTML = box.dataset.advice.split('|').map((x) => {
      const i = x.indexOf(':'), trip = byId(x.slice(0, i)), d = trip && live(trip).find((k) => k[2] !== 'full');
      if (!d) return '';
      const out = `<p class="ask__b" style="--t:${t.toFixed(1)}">${nb(x.slice(i + 1))}</p><p class="ask__b ask__b--re" style="--t:${(t + 0.7).toFixed(1)}"><img src="assets/img/team/anton.jpg" alt=""><span><b>${nb(trip.name)}</b><br>${range(d)}</span><span class="ask__dots"><i></i><i></i><i></i></span></p>`;
      t += 2.3; return out;
    }).join('');
  });

  /* ---------- всплывающие формы: «Оставить заявку» и «Задать вопрос» ----------
     Открываются любой кнопкой с data-form="apply" / data-form="ask"; data-topic — о чём речь.
     Пока без отправки: сюда подключается Telegram-бот, почта или CRM */
  (function () {
    if (!$('[data-form], [data-ask]')) return;
    const dlg = document.createElement('dialog');
    dlg.className = 'modal fmodal'; dlg.setAttribute('aria-labelledby', 'fm-title');
    document.body.appendChild(dlg);
    const agree = 'Даю согласие на\u00A0обработку персональных данных в\u00A0соответствии с\u00A0<a href="consent.html" target="_blank">Согласием на\u00A0обработку персональных данных</a> и\u00A0подтверждаю, что\u00A0ознакомлен(а) с\u00A0<a href="privacy.html" target="_blank">Политикой в\u00A0отношении обработки персональных данных</a>.';
    function open(kind, topic, text) {
      const ask = kind === 'ask', c = topic ? null : choice;
      const lines = topic ? [topic] : c ? (ask ? (c.picked.length ? [c.trip, ...c.picked] : []) : [c.trip, ...c.all]) : [];
      const title = ask ? 'Задать вопрос' : c && c.jump ? 'Заявка на\u00A0прыжок' : 'Оставить заявку';
      dlg.innerHTML = `<button class="modal__x" type="button" data-close aria-label="Закрыть">×</button>
        <form class="fm" novalidate><h2 class="modal__title" id="fm-title">${title}</h2>
          ${lines.length ? `<p class="fm__pick">${lines.map(esc).join(' · ')}</p>` : ''}
          <label class="field"><span>Имя</span><input type="text" name="name" autocomplete="given-name" required></label>
          <label class="field"><span>Телефон или Telegram</span><input type="text" name="contact" autocomplete="tel" required></label>
          ${ask ? '<label class="field"><span>Ваш вопрос <i>(необязательно)</i></span><textarea name="question" rows="3"></textarea></label>' : ''}
          <label class="check"><input type="checkbox" name="agree" required><span>${agree}</span></label>
          <input type="hidden" name="topic" value="${esc(lines.join(' · '))}"><input type="hidden" name="page" value="${esc(document.title)}">
          <input type="hidden" name="consent_at"><input type="hidden" name="consent_version" value="2026-12-02">
          <p class="form__error" role="alert" hidden></p>
          <button class="btn btn--red form__btn" type="submit">${ask ? 'Отправить' : 'Оставить заявку'}</button></form>`;
      const f = $('form', dlg), err = $('.form__error', f);
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const need = [f.elements.name, f.elements.contact];
        need.forEach((x) => x.setAttribute('aria-invalid', String(!x.value.trim())));
        const empty = need.find((x) => !x.value.trim());
        const msg = empty ? 'Заполните имя и\u00A0телефон или Telegram, чтобы мы\u00A0могли ответить.' : !f.elements.agree.checked ? 'Поставьте галочку согласия на\u00A0обработку данных, иначе отправить не\u00A0получится.' : '';
        err.textContent = msg; err.hidden = !msg;
        if (msg) { (empty || f.elements.agree).focus(); return; }
        f.elements.consent_at.value = new Date().toISOString();
        // TODO: отправка new FormData(f) + цель Метрики
        f.outerHTML = `<div class="form__done" tabindex="-1"><svg class="form__ok" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" pathLength="1"/><path d="M15 27l7 7 15-16" pathLength="1"/></svg><h2 class="modal__title" id="fm-title">${ask ? 'Вопрос отправлен' : 'Заявка отправлена'}</h2><p>Скоро свяжемся с\u00A0вами. А\u00A0пока можно написать нам в\u00A0<a href="https://t.me/raptteam_manager" target="_blank" rel="noopener">Telegram</a>.</p></div>`;
        $('.form__done', dlg).focus();
      });
      if (text && f.elements.question) f.elements.question.value = text;
      dlg.showModal(); f.elements.name.focus({ preventScroll: true });
    }
    // блок «Остались вопросы?»: написанное в поле переносится в форму
    $$('[data-ask]').forEach((a) => a.addEventListener('submit', (e) => { e.preventDefault(); open('ask', '', a.elements.q.value.trim()); }));
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-form]'); if (b) { e.preventDefault(); open(b.dataset.form, b.dataset.topic); } });
  })();

  if ((history.state || {}).album) Album.render(); // страницу обновили с открытым альбомом
})();
