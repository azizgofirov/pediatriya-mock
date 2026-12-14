/* app.js — интерактив макета РСНПМЦ Педиатрии.
   Без фреймворков и без fetch: открывается и с сервера, и двойным кликом (file://). */
(function () {
  'use strict';
  const ROOT = document.documentElement.dataset.root || '';
  const IMG = ROOT + 'assets/img/';
  const MOCK = window.MOCK || { departments: [], doctors: [] };
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Иконки отделений (контурные SVG) ---------- */
  const P = {
    heart: '<path d="M12 20s-7-4.4-9.4-8.8A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 9.4 5.2C19 15.6 12 20 12 20z"/><path d="M3 12h5l2-3 3 6 2-3h6"/>',
    lungs: '<path d="M12 3v8M12 11c-2-2-6-1-7 3-1 5 0 7 3 7 2 0 4-2 4-5zM12 11c2-2 6-1 7 3 1 5 0 7-3 7-2 0-4-2-4-5z"/>',
    brain: '<path d="M9 4a4 4 0 0 0-4 4 3.5 3.5 0 0 0-1 6.5A4 4 0 0 0 9 20h1V4zM15 4a4 4 0 0 1 4 4 3.5 3.5 0 0 1 1 6.5A4 4 0 0 1 15 20h-1V4z"/>',
    stomach: '<path d="M7 3h10M8 3v5c0 3-3 4-3 8a7 7 0 0 0 14 0c0-4-3-5-3-8V3"/><path d="M6 14h12"/>',
    liver: '<path d="M3 10c0-4 5-6 10-6 5 0 8 2 8 5 0 6-7 11-12 11-3 0-6-3-6-10z"/><path d="M13 4v8"/>',
    leaf: '<path d="M12 22V12M12 12c0-4 3-7 7-7 0 4-3 7-7 7zM12 12C12 8 9 5 5 5c0 4 3 7 7 7z"/>',
    child: '<circle cx="12" cy="6" r="3"/><path d="M8 22v-6l-2-1 2-5h8l2 5-2 1v6"/>',
    steth: '<path d="M6 3v6a5 5 0 0 0 10 0V3"/><path d="M11 14v2a4 4 0 0 0 8 0v-2"/><circle cx="19" cy="12" r="2"/>',
    baby: '<circle cx="12" cy="9" r="5"/><path d="M10 9h.01M14 9h.01M10.5 11.5c.8.6 2.2.6 3 0"/><path d="M5 22c1-4 4-6 7-6s6 2 7 6"/>',
    pulse: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 12h8"/>',
    mask: '<path d="M4 9c3-2 13-2 16 0v4a8 8 0 0 1-16 0z"/><path d="M8 13h8"/>',
    ear: '<path d="M7 10a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0"/><path d="M10 10a2 2 0 0 1 4 0"/>',
    scalpel: '<path d="M6 4l4 4M4 6l4-4M8 8l9 9a2.8 2.8 0 0 1-4 4L4 12"/>',
    flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>',
    wave: '<path d="M2 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/><path d="M2 17c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/><path d="M2 7c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/>',
    kidney: '<path d="M10 4C6 4 4 8 4 12s2 8 6 8c2 0 3-2 2-4s-2-3 0-5 2-4 0-5-1-2-2-2z"/><path d="M17 6c2 2 3 4 3 6s-1 4-3 6"/>'
  };
  const ICON = { allergology: 'leaf', cardiorheumatology: 'heart', pulmonology: 'lungs', gastroenterology: 'stomach', neurology: 'brain', hepatology: 'liver',
    'general-pediatrics': 'child', consultative: 'steth', neonatology: 'baby', 'intensive-care': 'pulse', 'neonatal-pathology': 'baby', radiology: 'scan',
    'surgical-anesthesiology': 'mask', pathology: 'child', ent: 'ear', surgery: 'scalpel', laboratory: 'flask', physiotherapy: 'wave', nephrology: 'kidney' };
  const svg = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[ICON[name] || name] || P.steth}</svg>`;
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const AGE = { new: 'Новорождённые', inf: 'До 1 года', pre: '1–6 лет', sch: '7–18 лет', all: 'Любой возраст' };
  const TINT = [['ib-blue', '#EAF1FC', '#2957A4'], ['ib-sun', '#FFF1D2', '#E07612'], ['ib-peach', '#FFE5D4', '#D9541A']];
  // Поиск без учёта падежа: «почки» найдёт «почек», «хирургия» — «хирургическая»
  const match = (hay, q) => q.split(/\s+/).filter(Boolean).every(w => hay.includes(w.length > 4 ? w.slice(0, w.length - 2) : w));
  const depHref = d => d.href ? ROOT + 'pages/' + d.href : ROOT + 'pages/departments.html#' + d.slug;

  /* ---------- Тосты ---------- */
  window.toast = function (text) {
    let box = $('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.append(box); }
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = text;
    box.append(t); setTimeout(() => t.remove(), 3200);
  };

  /* ---------- Шапка, меню, язык, версия для слабовидящих ---------- */
  function initHeader() {
    const header = $('.header');
    if (header) {
      const onScroll = () => header.classList.toggle('is-stuck', scrollY > 10);
      addEventListener('scroll', onScroll, { passive: true }); onScroll();
    }
    const btn = $('.menu-btn'), nav = $('.nav');
    if (btn && nav) {
      btn.addEventListener('click', () => {
        const open = nav.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', String(open));
        btn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      });
      $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); }));
    }
    $$('.langs button').forEach(b => b.addEventListener('click', () => {
      $$('.langs button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      if (b.dataset.lang !== 'ru') toast(b.dataset.lang === 'uz' ? 'Oʻzbekcha versiya dizayn tasdiqlangandan keyin ulanadi' : 'English version will be connected after design approval');
    }));
    initAccessibility();
  }

  /* Accessibility settings mirror the Russian Nuxt project. */
  function initAccessibility() {
    const button = $('.a11y-btn');
    if (!button) return;
    const root = document.documentElement;
    const key = 'pediatriya-accessibility';
    const defaults = { enabled: false, size: 'normal', theme: 'whiteBlack', images: 'show' };
    let settings = { ...defaults };
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (saved && typeof saved === 'object') {
        settings.enabled = saved.enabled === true;
        if (['normal', 'large', 'xlarge'].includes(saved.size)) settings.size = saved.size;
        if (['whiteBlack', 'blackWhite', 'blackYellow', 'blueLight'].includes(saved.theme)) settings.theme = saved.theme;
        if (['show', 'hide'].includes(saved.images)) settings.images = saved.images;
      }
      localStorage.removeItem('a11y');
    } catch (e) { /* Settings work even when storage is unavailable. */ }
    root.classList.remove('a11y');
    const panel = document.createElement('section');
    panel.id = 'accessibility-panel';
    panel.className = 'a11y-panel';
    panel.hidden = true;
    panel.setAttribute('aria-label', 'Панель версии для слабовидящих');
    const options = (field, label, items) => `<div class="a11y-group"><span>${label}</span><div class="a11y-opts" role="group" aria-label="${label}">${items.map(([value, text, name], i) => `<button type="button" data-a11y-field="${field}" data-a11y-value="${value}" aria-label="${name || text}" aria-pressed="false"${field === 'size' ? ` style="font-size:${16 + i * 3}px"` : ''}>${text}</button>`).join('')}</div></div>`;
    panel.innerHTML = `<div class="container a11y-panel-row">${options('size', 'Размер шрифта', [['normal', 'A', 'Обычный размер текста'], ['large', 'A', 'Крупный размер текста'], ['xlarge', 'A', 'Очень крупный размер текста']])}${options('theme', 'Цветовая схема', [['whiteBlack', 'Ч/Б', 'Чёрный на белом'], ['blackWhite', 'Б/Ч', 'Белый на чёрном'], ['blackYellow', 'Ж/Ч', 'Жёлтый на чёрном'], ['blueLight', 'С/Г', 'Синий на голубом']])}${options('images', 'Изображения', [['show', 'Показать'], ['hide', 'Скрыть']])}<button type="button" class="btn btn-line" data-a11y-reset>Обычная версия</button><button type="button" class="a11y-close" data-a11y-close aria-label="Закрыть панель">×</button></div>`;
    const topbar = $('.topbar');
    (topbar || button).insertAdjacentElement('afterend', panel);
    button.removeAttribute('aria-pressed');
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Версия для слабовидящих');
    function setOpen(open) {
      panel.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
    }
    function apply() {
      root.classList.toggle('a11y-on', settings.enabled);
      for (const size of ['large', 'xlarge']) root.classList.toggle('a11y-size-' + size, settings.enabled && settings.size === size);
      root.classList.toggle('a11y-no-images', settings.enabled && settings.images === 'hide');
      if (settings.enabled) root.dataset.a11yTheme = { whiteBlack: 'wb', blackWhite: 'bw', blackYellow: 'by', blueLight: 'bl' }[settings.theme];
      else delete root.dataset.a11yTheme;
      $$('[data-a11y-field]', panel).forEach(b => b.setAttribute('aria-pressed', String(settings.enabled && settings[b.dataset.a11yField] === b.dataset.a11yValue)));
    }
    button.addEventListener('click', () => setOpen(panel.hidden));
    panel.addEventListener('click', e => {
      const option = e.target.closest('[data-a11y-field]');
      if (option) {
        settings[option.dataset.a11yField] = option.dataset.a11yValue;
        settings.enabled = true;
        apply();
        try { localStorage.setItem(key, JSON.stringify(settings)); } catch (e) { /* No storage. */ }
      }
      if (e.target.closest('[data-a11y-reset]')) {
        settings = { ...defaults }; apply(); setOpen(false); button.focus();
        try { localStorage.removeItem(key); } catch (e) { /* No storage. */ }
      }
      if (e.target.closest('[data-a11y-close]')) { setOpen(false); button.focus(); }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !panel.hidden) { setOpen(false); button.focus(); }
    });
    apply();
  }

  /* ---------- Модалка записи ---------- */
  function initDialogs() {
    document.addEventListener('click', e => {
      const open = e.target.closest('[data-open]');
      if (open) {
        const dlg = document.getElementById(open.dataset.open);
        if (dlg) {
          resetForm(dlg);
          const pre = open.dataset.dep;
          if (pre) { const sel = $('#f-dep', dlg); if (sel) sel.value = pre; }
          dlg.showModal();
        }
      }
      const close = e.target.closest('[data-close]');
      if (close) close.closest('dialog')?.close();
      const act = e.target.closest('[data-toast]');
      if (act) toast(act.dataset.toast);
    });
    $$('dialog.modal').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

    const sel = $('#f-dep');
    if (sel) sel.insertAdjacentHTML('beforeend', MOCK.departments.map(d => `<option value="${esc(d.slug)}">${esc(d.title)}</option>`).join(''));
    const date = $('#f-date');
    if (date) {
      const t = new Date(); t.setDate(t.getDate() + 1);
      const iso = t.toISOString().slice(0, 10);
      date.min = iso; date.value = iso;
    }
    const phone = $('#f-phone');
    if (phone) phone.addEventListener('input', () => {
      let d = phone.value.replace(/\D/g, '');
      if (d.startsWith('998')) d = d.slice(3);
      d = d.slice(0, 9);
      const p = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)];
      phone.value = '+998' + (p[0] ? ' ' + p[0] : '') + (p[1] ? ' ' + p[1] : '') + (p[2] ? '-' + p[2] : '') + (p[3] ? '-' + p[3] : '');
    });

    const form = $('#appt-form');
    if (form) form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      const check = (id, valid) => { const f = $('#' + id, form).closest('.field'); f.classList.toggle('has-error', !valid); if (!valid) ok = false; };
      check('f-name', $('#f-name').value.trim().length >= 3);
      check('f-phone', $('#f-phone').value.replace(/\D/g, '').length === 12);
      check('f-age', !!$('#f-age').value);
      check('f-dep', !!$('#f-dep').value);
      if (!ok) { form.querySelector('.has-error input, .has-error select')?.focus(); return; }
      const btn = $('button[type=submit]', form);
      btn.setAttribute('aria-busy', 'true'); btn.textContent = 'Отправляем…';
      setTimeout(() => {
        const dlg = form.closest('dialog');
        form.hidden = true;
        const dep = MOCK.departments.find(d => d.slug === $('#f-dep').value);
        $('.success-dep', dlg).textContent = dep ? dep.title : '';
        $('.success', dlg).classList.add('is-on');
        btn.removeAttribute('aria-busy'); btn.textContent = 'Отправить заявку';
      }, 900);
    });
  }
  function resetForm(dlg) {
    const form = $('form', dlg); if (!form) return;
    form.hidden = false; form.reset();
    $$('.has-error', form).forEach(f => f.classList.remove('has-error'));
    $('.success', dlg)?.classList.remove('is-on');
    const date = $('#f-date', dlg);
    if (date && date.min) date.value = date.min;
  }

  /* ---------- Подбор по возрасту (главная) ---------- */
  function initAge() {
    const root = $('[data-age]'); if (!root) return;
    const groups = {
      new: { label: '0 – 2 месяца', img: 'neonatal.jpg', alt: 'Неонатологи осматривают новорождённого' },
      inf: { label: '2 месяца – 1 год', img: 'mother.jpg', alt: 'Врач осматривает малыша вместе с мамой' },
      pre: { label: '1 – 6 лет', img: 'laboratory.jpg', alt: 'Лаборатория центра' },
      sch: { label: '7 – 18 лет', img: 'radiology.jpg', alt: 'Рентгенологическое обследование школьника' }
    };
    const PICK = {
      new: ['neonatal-pathology', 'neonatal-care', 'neonatal-intensive-care'],
      inf: ['early-childhood-pathology', 'allergology', 'neurology'],
      pre: ['general-pediatrics-1', 'general-pediatrics-2', 'pulmonology', 'ent'],
      sch: ['cardiorheumatology', 'gastroenterology', 'nephrology', 'surgery-1']
    };
    const list = $('.age-list-items', root), img = $('.age-photo img', root), badge = $('.age-photo .badge', root);
    const tabs = $$('[role=tab]', root);
    function show(key) {
      tabs.forEach(t => { t.setAttribute('aria-selected', String(t.dataset.key === key)); t.tabIndex = t.dataset.key === key ? 0 : -1; });
      const g = groups[key];
      img.style.opacity = 0;
      setTimeout(() => { img.src = IMG + g.img; img.alt = g.alt; img.style.opacity = 1; }, 160);
      badge.textContent = g.label;
      const deps = PICK[key].map(slug => MOCK.departments.find(d => d.slug === slug)).filter(Boolean);
      list.innerHTML = deps.map(d => `<a class="row-card" href="${depHref(d)}"><span><b>${esc(d.title)}</b><span class="d">${esc(d.text)}</span></span><span class="icon-box sm ib-sun">${ARROW}</span></a>`).join('');
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(t.dataset.key));
      t.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        n.focus(); show(n.dataset.key);
      });
    });
    show('new');
  }

  /* ---------- Каталог отделений ---------- */
  function initDepartments() {
    const grid = $('[data-departments]'); if (!grid) return;
    const input = $('#dep-search'), empty = $('.empty'), count = $('.count');
    let age = 'any';
    grid.innerHTML = MOCK.departments.map((d, i) => {
      const t = TINT[i % 3];
      const cover = d.img ? `<img src="${IMG + d.img}" alt="" loading="lazy">` : `<span style="color:${t[2]}">${svg(d.icon)}</span>`;
      return `<a class="dep-card reveal" id="${d.slug}" href="${d.href ? ROOT + 'pages/' + d.href : '#' + d.slug}" data-slug="${d.slug}" data-age="${d.age.join(' ')}" data-q="${esc((d.title + ' ' + d.text).toLowerCase())}">
        <span class="cover" style="background:${t[1]}">${cover}</span>
        <span class="body"><b>${esc(d.title)}</b><p>${esc(d.text)}</p><span class="dep-more">Подробнее… <span aria-hidden="true">→</span></span></span></a>`;
    }).join('');
    $$('.dep-card', grid).forEach(card => {
      if (!card.getAttribute('href').startsWith('#')) return;
      card.addEventListener('click', e => { e.preventDefault(); toast('Страница отделения будет свёрстана по образцу «Неонатальной реанимации»'); });
    });
    function apply() {
      const q = (input.value || '').trim().toLowerCase();
      let n = 0;
      $$('.dep-card', grid).forEach(c => {
        const ok = (!q || match(c.dataset.q, q)) && (age === 'any' || c.dataset.age.split(' ').includes(age) || c.dataset.age === 'all');
        c.hidden = !ok; if (ok) n++;
      });
      empty.classList.toggle('is-on', n === 0);
      count.textContent = `Показано отделений: ${n} из ${MOCK.departments.length}`;
    }
    input.addEventListener('input', apply);
    $$('[data-age-filter]').forEach(b => b.addEventListener('click', () => {
      age = b.dataset.ageFilter;
      $$('[data-age-filter]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      apply();
    }));
    $('[data-reset]')?.addEventListener('click', () => { input.value = ''; $('[data-age-filter="any"]').click(); });
    apply();
    if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) setTimeout(() => el.scrollIntoView({ block: 'center' }), 200); }
  }

  /* ---------- Врачи ---------- */
  function initDoctors() {
    const grid = $('[data-doctors]'); if (!grid) return;
    const input = $('#doc-search'), empty = $('.empty'), count = $('.count');
    let grp = 'any';
    grid.innerHTML = MOCK.doctors.map(d => `<article class="person reveal" data-grp="${d.grp}" data-q="${esc((d.name + ' ' + d.dep + ' ' + d.role).toLowerCase())}">
      <img src="${IMG + d.img}" alt="${esc(d.name)}" loading="lazy">
      <div class="body"><h3>${esc(d.name)}</h3><p class="role">${esc(d.role)}</p><p class="meta">${esc(d.dep)}</p><p class="meta">${esc(d.q)}</p>
      <button type="button" class="btn btn-blue" data-open="appt">Записаться</button></div></article>`).join('');
    function apply() {
      const q = input.value.trim().toLowerCase();
      let n = 0;
      $$('.person', grid).forEach(c => { const ok = (!q || match(c.dataset.q, q)) && (grp === 'any' || c.dataset.grp === grp); c.hidden = !ok; if (ok) n++; });
      empty.classList.toggle('is-on', n === 0);
      count.textContent = `Найдено специалистов: ${n}`;
    }
    input.addEventListener('input', apply);
    $$('[data-grp-filter]').forEach(b => b.addEventListener('click', () => {
      grp = b.dataset.grpFilter;
      $$('[data-grp-filter]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      apply();
    }));
    $('[data-reset]')?.addEventListener('click', () => { input.value = ''; $('[data-grp-filter="any"]').click(); });
    apply();
  }

  /* ---------- Появление при прокрутке ---------- */
  function initReveal() {
    // Блок проявляется, как только его верх оказался выше нижнего края экрана
    // (и всё, что выше, тоже) — надёжно при быстрой прокрутке и переходе по якорю.
    let pending = $$('.reveal');
    let ticking = false;
    const check = () => {
      ticking = false;
      const limit = innerHeight * 0.95;
      pending = pending.filter(el => {
        if (el.getBoundingClientRect().top < limit) { el.classList.add('is-in'); return false; }
        return true;
      });
      if (!pending.length) { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); }
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    check();
  }

  /* Плавный переход по якорям на этой же странице */
  function initAnchors() {
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href*="#"]'); if (!a) return;
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || !url.hash) return;
      const el = document.getElementById(decodeURIComponent(url.hash.slice(1))); if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
      history.replaceState(null, '', url.hash);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initAnchors();
    initHeader(); initDialogs(); initAge(); initDepartments(); initDoctors(); initReveal();
  });
})();
