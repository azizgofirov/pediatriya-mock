/* Read-only Russian APIs shared with the Nuxt project. */
(function () {
  'use strict';
  const host = document.querySelector('[data-page-api]');
  if (!host) return;
  const kind = host.dataset.pageApi;
  const paths = { prices:'price/list/ru', beds:'cabinet/search', medicines:'medicament/list', vacancies:'vacancy/search?page=0&size=20' };
  const snapshot = window.PAGE_API_SNAPSHOT || { resources:{} };
  const cached = snapshot.resources[kind];
  const status = host.querySelector('[data-api-status]');
  const content = host.querySelector('[data-api-content]');
  const input = host.querySelector('input');
  let rows = [], offline = false, failure = '', controller;
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number = v => v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? '—' : new Intl.NumberFormat('ru-RU',{maximumFractionDigits:5}).format(Number(v));
  const money = v => number(v) === '—' ? '—' : number(v)+' сум';
  function table(headers, data, caption) {
    return `<div class="api-table-scroll" role="region" aria-label="${esc(caption)}" tabindex="0"><table><caption>${esc(caption)}</caption><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${data.map(row=>`<tr>${row.map((cell,i)=>`<${i===1?'th scope="row"':'td'}>${esc(cell)}</${i===1?'th':'td'}>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function render() {
    const query=input.value.trim().toLocaleLowerCase('ru');
    const matches = row => String(row.name || row.title || row.positionTitle || '').toLocaleLowerCase('ru').includes(query);
    let count=0;
    if(kind==='prices') {
      const groups=rows.map(g=>({...g,prices:(g.prices||[]).filter(p=>!query||matches(p)||String(g.category?.name||'').toLocaleLowerCase('ru').includes(query))})).filter(g=>g.prices.length);
      count=groups.reduce((n,g)=>n+g.prices.length,0);
      content.innerHTML=groups.map((g,i)=>`<details class="api-price-group" ${i===0||query?'open':''}><summary>${esc(g.category?.name)} <span>${g.prices.length} услуг</span></summary>${table(['№','Услуга','По направлению','Без направления','Для иностранных граждан'],g.prices.map((p,i)=>[i+1,p.name,money(p.local_order_sum),money(p.local_without_order_sum),money(p.foreign_sum)]),g.category?.created?'Обновлено: '+g.category.created:'Стоимость услуг')}</details>`).join('');
    } else if(kind==='beds'||kind==='medicines') {
      const filtered=rows.filter(matches);count=filtered.length;
      content.innerHTML=table(kind==='beds'?['№','Отделение','Всего коек','Занято','Свободно']:['№','Наименование','Единица','Количество','Цена, сум','Сумма, сум'],filtered.map((r,i)=>kind==='beds'?[i+1,r.name,number(r.bed_count),number(r.busy_bed_count),number(r.free_bed_count)]:[i+1,r.name,r.unit_of_measurement,number(r.count),number(r.sum),number(r.over_all_sum)]),rows[0]?.created?'Данные на '+rows[0].created:kind==='beds'?'Занятость коек':'Лекарственные средства');
    } else {
      const filtered=rows.filter(matches);count=filtered.length;
      content.innerHTML=filtered.map(v=>`<article class="api-vacancy"><h2>${esc(v.title||v.positionTitle)}</h2>${v.department?`<p>${esc(v.department)}</p>`:''}<p class="api-vacancy-copy">${esc(v.description)}</p>${v.minExperienceYears!=null?`<p>Опыт работы: ${esc(v.minExperienceYears)} лет</p>`:''}${v.salaryFrom!=null||v.salaryTo!=null?`<p>Зарплата: ${money(v.salaryFrom)} — ${money(v.salaryTo)}</p>`:''}${v.phone?`<p>Телефон: ${esc(v.phone)}</p>`:''}${v.mail?`<p>Email: ${esc(v.mail)}</p>`:''}</article>`).join('');
    }
    status.textContent=failure || (count?`Найдено ${kind==='prices'?'услуг':'записей'}: ${count}.`:query?'По вашему запросу ничего не найдено.':kind==='vacancies'?'Открытых вакансий пока нет.':'Данные пока отсутствуют.');
    const note=host.querySelector('[data-api-note]');
    note.textContent=offline ? 'Сохранённые данные от '+new Date(snapshot.updatedAt).toLocaleString('ru-RU')+'. Не удалось обновить данные с сервера.' : '';
  }
  async function load() {
    if(controller)controller.abort();controller=new AbortController();
    const current=controller;
    const timer=setTimeout(()=>current.abort(),12000);
    host.setAttribute('aria-busy','true');failure='';
    if(!rows.length)status.textContent='Загрузка данных…';
    try {
      const response=await fetch('https://site.nii-pediatriya.uz/app/api/v1/'+paths[kind],{headers:{Accept:'application/json','Accept-Language':'ru'},signal:current.signal});
      if(!response.ok)throw new Error(String(response.status));
      const json=await response.json();const payload=json.object??json.content;
      const data=Array.isArray(payload)?payload:payload?.content;
      if(!Array.isArray(data))throw new Error('Invalid API response');
      if(current!==controller)return;
      rows=data;offline=false;render();
    } catch(error) {
      if(current!==controller)return;
      if(cached && Array.isArray(cached.rows)){rows=cached.rows;offline=true;}
      else failure=['401','403'].includes(error.message)?'Сервер требует авторизацию для этого раздела.':'Не удалось загрузить данные. Нажмите «Обновить» для повторной попытки.';
      render();
    } finally {clearTimeout(timer);if(current===controller)host.setAttribute('aria-busy','false');}
  }
  input.addEventListener('input',render);
  host.querySelector('[data-api-retry]').addEventListener('click',load);
  if(cached && Array.isArray(cached.rows)){rows=cached.rows;offline=true;render();}
  load();
})();
