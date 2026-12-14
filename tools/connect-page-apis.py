"""Attach read-only APIs and fix navigation across generated static pages."""
from pathlib import Path
import re
ROOT=Path(__file__).resolve().parents[1]
resources={'prices.html':('prices','Поиск услуги или категории'),'patients--seat-occupied.html':('beds','Поиск отделения'),'patients--drugs.html':('medicines','Поиск лекарственного средства'),'vacancies.html':('vacancies','Поиск вакансии')}
for file,(kind,placeholder) in resources.items():
 path=ROOT/'pages'/file;text=path.read_text()
 body=f'<div data-page-api="{kind}"><div class="api-toolbar"><label><span class="visually-hidden">{placeholder}</span><input type="search" placeholder="{placeholder}" aria-label="{placeholder}"></label><button type="button" class="btn btn-line" data-api-retry>Обновить</button></div><p class="api-status" data-api-status role="status" aria-live="polite"></p><p class="api-note" data-api-note></p><div data-api-content></div></div>'
 start=text.index('<section class="section">');end=text.index('</main>',start)
 text=text[:start]+'<section class="section"><div class="container">'+body+'</div></section>'+text[end:]
 if 'assets/css/page-apis.css' not in text:text=text.replace('</head>','<link rel="stylesheet" href="../assets/css/page-apis.css">\n</head>')
 if 'assets/js/page-apis.js' not in text:text=text.replace('</body>','<script src="../data/pages-api.js"></script>\n<script src="../assets/js/page-apis.js"></script>\n</body>')
 path.write_text(text)
def section(path):
 name=path.name
 if path.parts[-3:-2]==('news',) or 'news' in path.relative_to(ROOT).parts[:-1] or name.startswith('news'):return 'news.html'
 if name=='index.html':return 'index.html'
 if name=='contacts.html':return 'contacts.html'
 if name=='doctors.html':return 'doctors.html'
 if name in ['departments.html','department.html'] or name.startswith('directions--'):return 'departments.html'
 if name.startswith('patients') or name in ['prices.html','faq.html','reception-hours.html']:return 'patients.html'
 if name=='site-map.html':return None
 return 'about.html'
files=[ROOT/'index.html',*(ROOT/'pages').glob('*.html'),*(ROOT/'news').glob('*/index.html')]
for path in files:
 text=path.read_text();active=section(path)
 def nav(match):
  content=re.sub(r'\saria-current="page"','',match[0])
  about=re.search(r'<a\b[^>]*>О центре</a>',content)
  if about:
   content=content[:about.start()]+content[about.end():]
   content=re.sub(r'(<a\b[^>]*>Главная</a>)',lambda m:m[1]+'\n'+about[0],content,count=1)

  def mark(link):
   return link[0].replace('>', ' aria-current="page">',1) if active and link[1].split('/')[-1].split('#')[0]==active else link[0]
  return re.sub(r'<a\b[^>]*href="([^"]+)"[^>]*>',mark,content)
 text=re.sub(r'<nav class="nav"[^>]*>[\s\S]*?</nav>',nav,text,count=1)
 path.write_text(text)
print('Connected prices, beds, medicines and vacancies; corrected navigation on',len(files),'pages.')
