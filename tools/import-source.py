"""Build Russian static pages from the extracted source project. No network needed."""
from pathlib import Path
import json, re, html, shutil, sys, subprocess
ROOT=Path(__file__).resolve().parents[1]
SOURCE=Path(sys.argv[1])
x=json.loads((ROOT/'data/source-ru.json').read_text())
c=x['configs']; legacy=c['legacy-pages']['legacyPages']; migrated=c['migrated-content']; pages=x['pages']; translations=x['translations']
esc=lambda s:html.escape(str(s),quote=True)
routes={k: ('index.html' if k=='index' else 'pages/'+k.removesuffix('/index').replace('/','--')+'.html') for k in pages if '[' not in k}
routes.update(contact='pages/contacts.html',departments='pages/departments.html',doctors='pages/doctors.html')
def href(route):return '../'+routes.get(route.strip('/'), 'pages/site-map.html')
def asset(value):
 if not value.startswith('/brand/'):return value
 src=SOURCE/'public'/value.lstrip('/'); dst=ROOT/'assets/source'/value.removeprefix('/brand/')
 if src.is_file():
  dst.parent.mkdir(parents=True,exist_ok=True)
  if not dst.exists():
   shutil.copy2(src,dst)
   if dst.suffix.lower() in ('.jpg','.jpeg','.png'):
    args=['sips','-Z','1600']
    if dst.suffix.lower() in ('.jpg','.jpeg'):args+=['-s','formatOptions','80']
    subprocess.run([*args,str(dst)],stdout=subprocess.DEVNULL,check=True)
 return '../'+str(dst.relative_to(ROOT))
def rich(text):
 text=str(text)
 text=re.sub(r'<script\b[^>]*>[\s\S]*?</script>', '',text,flags=re.I)
 return re.sub(r'/brand/[^\s"\'<>]+',lambda m:asset(m[0]),text)
def render(value):
 if isinstance(value,str):
  if not value.strip():return ''
  if value.startswith('/brand/'):return f'<img class="source-image" src="{asset(value)}" alt="" loading="lazy">'
  if value.startswith(('https://','mailto:','tel:')):return f'<p><a href="{esc(value)}">{esc(value)}</a></p>'
  return '<p>'+rich(value)+'</p>'
 if isinstance(value,list):return ''.join('<article class="source-item">'+render(v)+'</article>' if isinstance(v,dict) else render(v) for v in value)
 if not isinstance(value,dict):return ''
 out=''
 skip={'eyebrow','breadcrumb','imageAlt','cta','open','secondaryCta','sectionEyebrow','id','featured','initials','icon','image','href','to','route'}
 for k,v in value.items():
  if k in skip:continue
  if k in ('title','sectionTitle','name','year','role') or k.startswith('title-') or k.endswith('-title'):
   if isinstance(v,str):out+='<h2>'+rich(v)+'</h2>'
  elif isinstance(v,(dict,list)):
   out+='<div class="source-block">'+render(v)+'</div>'
  else:out+=render(v)
 if value.get('image'):out=f'<img class="source-image" src="{asset(value["image"])}" alt="{esc(value.get("imageAlt",value.get("name","")))}" loading="lazy">'+out
 if value.get('href'):out+='<p><a class="btn btn-line" href="'+esc(value['href'])+'">Открыть документ</a></p>'
 return out
shell=(ROOT/'pages/contacts.html').read_text(); before=shell.split('<main id="main">')[0]; after=shell.split('</main>',1)[1]
def titleof(value,fallback):
 if isinstance(value,dict):
  hero=value.get('hero',value)
  return hero.get('title',hero.get('research-title',fallback))
 return fallback
def lookup(key):
 v=migrated
 for part in key.split('.'):v=v.get(part,{}) if isinstance(v,dict) else {}
 return v if isinstance(v,str) else ''
def write(route,title,body,description=''):
 head=re.sub(r'<title>.*?</title>',f'<title>{esc(title)} — РСНПМЦ Педиатрии</title>',before)
 head=re.sub(r'<meta name="description" content="[^"]*">',f'<meta name="description" content="{esc(re.sub("<[^>]+>","",description or title))}">',head)
 head=head.replace('</head>','<link rel="stylesheet" href="../assets/css/source-pages.css">\n</head>')
 hero=f'<main id="main"><section class="container-wide page-hero"><div class="panel-blue source-hero"><nav class="crumbs" aria-label="Хлебные крошки"><a href="../index.html">Главная</a><span>/</span><a href="../pages/site-map.html">Все разделы</a></nav><h1>{esc(title)}</h1>'+(f'<p class="lead">{esc(description)}</p>' if description else '')+'</div></section>'
 (ROOT/routes[route]).write_text(head+hero+'<section class="section"><div class="container source-layout"><div class="source-copy">'+body+'</div><aside class="source-aside"><h2>Разделы центра</h2>'+''.join(f'<a href="{href(r)}">{label}</a>' for r,label in [('about','О центре'),('departments','Отделения'),('doctors','Врачи'),('patients/index','Пациентам'),('science','Наука'),('education','Образование'),('documents/index','Документы'),('news/index','Новости'),('contact','Контакты')])+'<a href="site-map.html">Все страницы →</a></aside></div></section></main>'+after)
labels={'education':'Образование','science':'Наука','faq':'Частые вопросы','prices':'Прайс-лист','reception-hours':'Приёмные часы врачей','anniversary':'60 лет заботы о детях · Международный конгресс','news/index':'Новости','leadership':'Руководство центра','science/research':'Научные исследования'}
for route,data in pages.items():
 if route in ('index','contact','departments','doctors') or '[' in route:continue
 content=data.get('content'); title=labels.get(route,route); body=''; description=''
 if route.startswith('directions/'):
  slug=route.split('/')[1]; direction=next(d for d in c['directions']['directions'] if d['slug']==slug)
  title=direction['title'];description=direction['description'];body=render(c['department-content']['departmentContent'].get(slug,{'description':direction['body']}))
  images=c['department-images']['departmentImages'].get(slug,[])
  body='<div class="source-gallery">'+''.join(f'<img src="{asset(im)}" alt="{esc(title)}" loading="lazy">' for im in images)+'</div>'+body
 elif content:
  title=titleof(content,title);description=content.get('hero',content).get('description','');body=render({k:v for k,v in content.items() if k!='hero'})
 elif route=='leadership':body=render(c['leadership']['leaders'])
 elif route=='education':body=render({k:v for k,v in legacy.items() if k in ['clinic-ordinate','candidates','pediatrics','jsst','educational-guide','ishonch-2030','ninth-congress-materials']})
 elif route=='science/research':body=render(legacy['scientific-research'])
 elif route=='faq':body=render(legacy['parents'])
 elif route=='science':body=render(data.get('directoryContent',{}))
 elif route=='reception-hours':
  # The source stores this roster only in Uzbek; keep the existing Russian mock schedule.
  body='<p>Расписание приёма специалистов доступно в разделе контактов.</p><a class="btn btn-blue" href="contacts.html">Часы приёма и контакты</a>'
 elif route=='prices':body='<p>Стоимость услуг уточняйте в регистратуре центра.</p><a class="btn btn-blue" href="contacts.html">Связаться с центром</a>'
 elif route=='news/index':body='<p>Новости в исходном проекте загружаются с сервера. В демонстрационном макете лента не подключена.</p>'
 else:
  keys=list(dict.fromkeys(data.get('legacyKeys',[])));title=lookup(keys[0]) if keys else title
  if route in ('patients/drugs','patients/seat-occupied'):
   body='<p>Этот раздел в исходном проекте получает данные с сервера. В демонстрационном макете данные не подключены.</p>'
  elif route=='patients/citizens-appeal':body='<p>Для обращения в центр воспользуйтесь контактным телефоном или электронной почтой.</p><a class="btn btn-blue" href="contacts.html">Контакты центра</a>'
  else:
   groups=list(dict.fromkeys(k.split('.')[0] for k in keys if not k.startswith(('nav-menu.','migration.','global.'))))
   body=render({g:migrated[g] for g in groups if g in migrated})
   if not body:body=''.join(render(lookup(k)) for k in keys[1:] if lookup(k))
 if route=='anniversary':body='<p>Международный конгресс «Во имя детства: 60 лет заботы, знаний и открытий».</p><p>23–24 октября 2026 года · Ташкент</p>'
 # Keep downloadable files and source illustrations available on their corresponding pages.
 source_text=(SOURCE/'pages'/(route+'.vue')).read_text()
 docs=list(dict.fromkeys(re.findall(r'https://nii-pediatriya\.uz/storage/[^\s\'"`<>]+',source_text)))
 body+=''.join(f'<p><a class="btn btn-line" href="{esc(d)}">Открыть документ</a></p>' for d in docs)
 for im in dict.fromkeys(re.findall(r'/brand/images/[^\s\'"`<>]+',source_text)):
  if (SOURCE/'public'/im.lstrip('/')).is_file():body+=f'<img class="source-image" src="{asset(im)}" alt="{esc(title)}" loading="lazy">'
 hub_routes={
 'patients/index':['prices','patients/privileged-persons','patients/free-services-diseases','patients/seat-occupied','patients/drugs','patients/citizens-appeal'],
 'documents/index':['documents/protocols','documents/normative-documents','documents/free-services','documents/politics','documents/gender-equality','documents/covid-19'],
 'science':['science/research','education','pages/basic-doctoral-studies','main/ordinate','pages/educational-guide','pages/ishonch-2030'],
 'about':['history','leadership','pages/structure','vacancies','main/eco-active-employee']}
 if route in hub_routes:
  items=(content or data.get('directoryContent',{})).get('items', data.get('directoryContent',{}).get('items',[]))
  links=hub_routes[route]
  body+='<div class="source-directory">'+''.join(f'<a class="source-item" href="{href(r)}">{esc(items[i]["title"] if i<len(items) else {"history":"История центра","leadership":"Руководство","pages/structure":"Структура центра","vacancies":"Вакансии","main/eco-active-employee":"Экоактивный сотрудник"}.get(r,r))} →</a>' for i,r in enumerate(links))+'</div>'
 data['staticTitle']=title
 write(route,title,body,description)
# All imported sections are accessible even when they were absent from the original mock navigation.
routes['site-map']='pages/site-map.html'
write('site-map','Все разделы центра','<div class="source-directory">'+''.join(f'<a class="source-item" href="{href(r)}">{esc(d.get("staticTitle",labels.get(r,{"index":"Главная","contact":"Контакты","departments":"Отделения","doctors":"Врачи"}.get(r,r))))}</a>' for r,d in pages.items() if r in routes)+'</div>')
# Refresh card data while preserving the age filters already used by this mock.
mock=json.loads((ROOT/'data/mock.js').read_text().split('=',1)[1].strip().rstrip(';'))
for d in mock['departments']:
 source=next(s for s in c['directions']['directions'] if s['slug']==d['slug']);d.update(title=source['title'],text=source['description'],href=routes['directions/'+d['slug']].removeprefix('pages/'))
old_doctors={d['name']:d for d in mock['doctors']}
mock['doctors']=[dict(id=d['id'],name=d['name'],role=d['role'],meta=d['qualification'],category=d['category'],direction=d['directionSlug'],img=asset(d['image']).removeprefix('../assets/')) for d in c['doctors']['doctors']]
for d in mock['doctors']:
 original=old_doctors.get(d['name'],{})
 d.update(grp=original.get('grp', d['category']),dep=next(v['title'] for v in c['directions']['directions'] if v['slug']==d['direction']),q=d['meta'])
# app.js resolves doctor images relative to assets/img.
for d in mock['doctors']:d['img']='../'+d['img']
(ROOT/'data/mock.js').write_text('/* Русские данные из new-pediatriya. */\nwindow.MOCK = '+json.dumps(mock,ensure_ascii=False,indent=2)+';\n')
# Import local font subsets and definitions directly from source.
css=(SOURCE/'assets/styles/main.css').read_text(); faces='\n'.join(re.findall(r'@font-face\{[^}]+\}',css))
for file in (SOURCE/'public/brand/fonts').glob('*.woff2'):shutil.copy2(file,ROOT/'assets/fonts'/file.name)
(ROOT/'assets/fonts/fonts.css').write_text(faces.replace('/brand/fonts/',''))
for file in [ROOT/'assets/css/tokens.css',ROOT/'assets/css/base.css',ROOT/'assets/css/components.css']:
 text=file.read_text().replace("'Nunito', 'Golos Text'","'Unbounded', 'Onest'").replace("'Golos Text', 'Nunito'","'Onest', 'Unbounded'")
 if file.name!='tokens.css':text=re.sub(r'font-weight: (800|900)', 'font-weight: 700',text)
 file.write_text(text)
# Hook Russian-only navigation into every page, including the four pre-existing pages.
for file in [ROOT/'index.html',*(ROOT/'pages').glob('*.html')]:
 text=file.read_text();prefix='' if file.name=='index.html' else '../'
 if file.name=='index.html':
  hero=translations['home']['hero']
  text=re.sub(r'(<p class="lead">).*?(</p>)',lambda m:m[1]+esc(hero['description'])+m[2],text,count=1)
  for slug in [d['slug'] for d in c['directions']['directions']]:text=text.replace('pages/departments.html#'+slug,routes['directions/'+slug])
 text=text.replace(prefix+'index.html#leaders',prefix+'pages/leadership.html')
 text=re.sub(r'<span class="langs"[\s\S]*?</span>', '<span class="langs" aria-label="Язык сайта">RU</span>',text)
 for old,new in [('index.html#path','pages/patients.html'),('index.html#about','pages/about.html'),('index.html#news','pages/news.html')]:text=text.replace('href="'+prefix+old+'"','href="'+prefix+new+'"')
 # Put the directory link in the footer, preserving the mobile menu width.
 if 'site-map.html' not in text:text=text.replace('</footer>','<div class="container" style="padding-bottom:24px"><a href="'+prefix+'pages/site-map.html">Все разделы центра</a></div></footer>')
 file.write_text(text)
print(f'Built {len(routes)} Russian static routes; imported 22 department pages and source fonts.')

# Retain the new consultative department design and supplied content.
subprocess.run([sys.executable,str(ROOT/"tools/build-consultative.py")],check=True)

# Reapply dynamic page enhancements after a source refresh.
if (ROOT/"data/news.js").exists():
 subprocess.run([sys.executable,str(ROOT/"tools/build-news.py")],check=True)
elif (ROOT/"data/pages-api.js").exists():
 subprocess.run([sys.executable,str(ROOT/"tools/connect-page-apis.py")],check=True)
