/* Public news API contract from new-pediatriya; credentials never enter the browser. */
(function () {
  'use strict';
  const root = document.documentElement.dataset.root || '';
  const api = 'https://site.nii-pediatriya.uz/app/api/v1';
  const imageBase = 'https://site.nii-pediatriya.uz/storage/info/';
  const snapshot = window.NEWS_SNAPSHOT || { pages: {}, details: {} };
  const categories = {1000: 'Новости', 1001: 'Тендеры', 1002: 'Медицинский туризм', 1003: 'Объявления'};
  const escape = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const image = file => {
    if (!file) return root + 'assets/img/logo.png';
    try { const url = new URL(file, imageBase); return ['https:', 'http:'].includes(url.protocol) ? url.href : root + 'assets/img/logo.png'; }
    catch { return root + 'assets/img/logo.png'; }
  };
  const plain = value => {
    const doc = new DOMParser().parseFromString(String(value || ''), 'text/html');
    return doc.body.textContent || '';
  };
  const link = id => snapshot.details[String(id)] ? root + 'news/' + encodeURIComponent(id) + '/' : root + 'pages/news-detail.html?id=' + encodeURIComponent(id);
  function attachFallbacks(container) {
    container.querySelectorAll('img').forEach(img => img.addEventListener('error', () => {
      img.src = root + 'assets/img/logo.png'; img.classList.add('news-image-fallback');
    }, {once:true}));
  }
  async function request(path, body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(api + path, {
        method: body ? 'POST' : 'GET', signal: controller.signal,
        headers: body ? {Accept:'application/json', 'Content-Type':'application/json'} : {Accept:'application/json'},
        ...(body ? {body:JSON.stringify(body)} : {})
      });
      if (!response.ok) throw new Error('News API unavailable');
      const json = await response.json();
      if (!json.object || typeof json.object !== 'object') throw new Error('Invalid news response');
      return json.object;
    } finally { clearTimeout(timer); }
  }
  function card(item, category) {
    return `<a class="news-card" href="${link(item.id)}"><img src="${escape(image(item.title_photo))}" alt="" loading="lazy"><span class="body"><time>${escape(item.created)}</time><b>${escape(item.name)}</b><span class="news-excerpt">${escape(plain(item.short_text || item.short_name).replace(/\s+/g,' ').slice(0,210))}</span><span class="chip chip-blue">${escape(categories[category] || 'Новости')}</span><span class="link-arrow">Подробнее →</span></span></a>`;
  }
  const listing = document.querySelector('[data-news-list]');
  if (listing) {
    let category = 1000, page = 1, generation = 0;
    const items = listing.querySelector('[data-news-items]');
    const status = listing.querySelector('[data-news-status]');
    const pagination = listing.querySelector('[data-news-pagination]');
    function render(payload, offline) {
      const content = Array.isArray(payload.content) ? payload.content : [];
      items.innerHTML = content.map(item => card(item,category)).join('');
      attachFallbacks(items);
      status.textContent = content.length ? (offline ? 'Показана сохранённая версия новостей.' : '') : 'В этом разделе пока нет публикаций.';
      const total = Math.max(1, Number(payload.totalPages) || 1);
      const visible = new Set([1,total,page-1,page,page+1]);
      if (page < 4) [2,3,4].forEach(p => visible.add(p));
      const pages = [...visible].filter(p => p > 0 && p <= total).sort((a,b)=>a-b);
      pagination.innerHTML = total > 1 ? `<button class="btn btn-line" data-news-page="${page-1}" ${page===1?'disabled':''} aria-label="Предыдущая страница">←</button>` + pages.map((p,i) => `${i && p > pages[i-1]+1 ? '<span>…</span>' : ''}<button class="btn ${p===page?'btn-blue':'btn-line'}" data-news-page="${p}" ${p===page?'aria-current="page"':''}>${p}</button>`).join('') + `<button class="btn btn-line" data-news-page="${page+1}" ${page===total?'disabled':''} aria-label="Следующая страница">→</button>` : '';
    }
    async function load() {
      const current = ++generation;
      const cached = snapshot.pages[category+':'+page];
      if (cached) render(cached, false);
      else { items.innerHTML='';pagination.innerHTML='';status.textContent='Загрузка новостей…'; }
      listing.setAttribute('aria-busy','true');
      try {
        const payload = await request(`/info/search?page=${page-1}&count=13`, {category_id:category,language:'ru'});
        if (current === generation) render(payload, false);
      } catch {
        if (current !== generation) return;
        if (cached) render(cached, true);
        else { status.innerHTML='Не удалось загрузить новости. <button class="btn btn-line" data-news-retry>Повторить</button>'; }
      } finally { if (current===generation) listing.setAttribute('aria-busy','false'); }
    }
    listing.addEventListener('click', event => {
      const tab=event.target.closest('[data-news-category]');
      if (tab) {
        category=Number(tab.dataset.newsCategory);page=1;
        listing.querySelectorAll('[data-news-category]').forEach(b=>b.setAttribute('aria-pressed',String(b===tab)));
        load();
      }
      const next=event.target.closest('[data-news-page]');
      if (next && !next.disabled) {page=Number(next.dataset.newsPage);load();listing.scrollIntoView({behavior:'smooth',block:'start'});}
      if (event.target.closest('[data-news-retry]')) load();
    });
    load();
  }
  const detail = document.querySelector('[data-news-detail]');
  if (detail) {
    const id = document.documentElement.dataset.newsId || new URLSearchParams(location.search).get('id');
    function render(item) {
      if (!item || !item.name) throw new Error('Article not found');
      document.title = item.name + ' — РСНПМЦ Педиатрии';
      const heading = document.querySelector('.news-hero h1, .source-hero h1');
      if (heading) heading.textContent = item.name;
      const categoryId = item.category && typeof item.category === 'object' ? item.category.id : 1000;
      const categoryLabel = categories[categoryId] || 'Новости';
      const meta = document.querySelector('[data-news-meta]');
      if (meta) meta.textContent = [categoryLabel, item.created].filter(Boolean).join(' · ');
      const description = document.querySelector('meta[name="description"]');
      if (description) description.content = plain(item.short_name || item.short_text).slice(0,160);
      const resources=Array.isArray(item.resources)?item.resources:[];
      detail.innerHTML = `<a class="news-back" href="${root}pages/news.html">← Все новости</a><img class="news-detail-cover" src="${escape(image(item.title_photo))}" alt="${escape(item.name)}"><div class="news-article-copy">${escape(plain(item.short_name || item.short_text))}</div><div class="news-photo-gallery">${resources.filter(r=>String(r.type).toUpperCase()==='PHOTO'&&r.file).map(r=>`<img src="${escape(image(r.file))}" alt="${escape(item.name)}" loading="lazy">`).join('')}</div>${resources.filter(r=>String(r.type).toUpperCase()==='VIDEO'&&(r.name||r.file)).map(r=>`<video controls preload="none" playsinline src="${escape(image(r.name||r.file))}"></video>`).join('')}`;
      const related = (snapshot.pages['1000:1']?.content || []).filter(other => String(other.id) !== String(id)).slice(0,3);
      if (related.length) detail.insertAdjacentHTML('afterend', `<section class="news-related"><div class="sec-head"><h2>Другие новости</h2><a href="${root}pages/news.html">Все новости →</a></div><div class="news-api-grid">${related.map(other=>card(other,1000)).join('')}</div></section>`);
      const siblings = detail.parentElement.querySelectorAll('.news-related');
      for (let i=0;i<siblings.length-1;i++) siblings[i].remove();
      attachFallbacks(detail.parentElement);
    }
    async function load() {
      if (!id || !/^[\w-]+$/.test(id)) {detail.innerHTML='<p>Новость не найдена.</p><a href="'+root+'pages/news.html">Все новости</a>';return;}
      const cached=snapshot.details[id];
      if (cached) render(cached);else detail.textContent='Загрузка новости…';
      try {render(await request('/info/detail/'+encodeURIComponent(id)));}
      catch {if (!cached) detail.innerHTML='<p>Не удалось загрузить новость.</p><button class="btn btn-line" data-news-retry>Повторить</button>';}
    }
    detail.addEventListener('click',event=>{if(event.target.closest('[data-news-retry]'))load();});
    load();
  }
  const home=document.querySelector('[data-home-news]');
  if(home) {
    const render=payload=>{home.innerHTML=(payload.content||[]).slice(0,3).map(item=>card(item,1000)).join('');attachFallbacks(home);};
    if(snapshot.pages['1000:1'])render(snapshot.pages['1000:1']);
    request('/info/search?page=0&count=3',{category_id:1000,language:'ru'}).then(render).catch(()=>{});
  }
})();
