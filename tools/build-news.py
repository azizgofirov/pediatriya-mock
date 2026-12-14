"""Attach the Russian news UI to the static mock; run after import-source.py."""
from pathlib import Path
import re, json, html
ROOT=Path(__file__).resolve().parents[1]
p=ROOT/'pages/news.html';text=p.read_text()
body='''<div data-news-list><div class="news-filters" role="group" aria-label="Категории новостей">'''+''.join(f'<button type="button" class="btn btn-line" data-news-category="{id}" aria-pressed="{str(id==1000).lower()}">{label}</button>' for id,label in [(1000,'Новости'),(1001,'Тендеры'),(1002,'Медицинский туризм'),(1003,'Объявления')])+'''</div><p class="news-api-status" data-news-status role="status" aria-live="polite"></p><div class="news-api-grid" data-news-items></div><nav class="news-pagination" data-news-pagination aria-label="Страницы новостей"></nav></div>'''
# Reuse the existing doctors-page hero so its wave and spacing stay consistent.
doctors=(ROOT/'pages/doctors.html').read_text()
hero=doctors[doctors.index('<section class="container-wide page-hero'):doctors.index('</section>',doctors.index('<section class="container-wide page-hero'))+len('</section>')]
hero=hero.replace('page-hero short','page-hero short news-hero').replace('>Врачи</span>','>Новости</span>').replace('Врачи и заведующие отделениями','Новости центра').replace('Доктора и кандидаты медицинских наук, врачи высшей категории. Выберите специалиста и запишитесь на консультацию.','События центра, объявления, тендеры и медицинский туризм. Следите за последними новостями и важной информацией.').replace('id="w4"','id="news-wave"').replace('url(#w4)','url(#news-wave)')
prefix=text.split('<main id="main">',1)[0]
suffix=text.split('</main>',1)[1]
text=prefix+'<main id="main">'+hero+'<section class="section container news-list-section">'+body+'</section></main>'+suffix
def scripts(text,prefix='../'):
 if 'assets/css/news.css' not in text:text=text.replace('</head>',f'<link rel="stylesheet" href="{prefix}assets/css/news.css">\n</head>')
 if 'assets/js/news.js' not in text:text=text.replace('</body>',f'<script src="{prefix}data/news.js"></script>\n<script src="{prefix}assets/js/news.js"></script>\n</body>')
 return text
p.write_text(scripts(text))
detail=text.replace(body,'<article class="news-detail-content" data-news-detail aria-live="polite"></article>').replace('<h1>Новости центра</h1>','<h1>Новость центра</h1>')
# Article pages use the same hero with article-specific breadcrumbs and metadata.
detail=detail.replace('news-hero','news-hero news-article-hero')
detail=re.sub(r'<p class="lead">.*?</p>', '<p class="lead news-hero-meta" data-news-meta></p>', detail, count=1)
detail=detail.replace('<span aria-current="page">Новости</span>', '<a href="../pages/news.html">Новости</a><span aria-hidden="true">/</span><span aria-current="page">Публикация</span>')
(ROOT/'pages/news-detail.html').write_text(detail)
# Directory routes work on an ordinary static server without rewrite rules.
snapshot=json.loads((ROOT/'data/news.js').read_text().split(' = ',1)[1].strip().rstrip(';'))
for id, item in snapshot['details'].items():
 if not re.fullmatch(r'[\w-]+', id): continue
 route=ROOT/'news'/id/'index.html'
 route.parent.mkdir(parents=True,exist_ok=True)
 page=detail.replace('../','../../').replace('data-root="../../"','data-root="../../" data-news-id="'+html.escape(id,quote=True)+'"')
 title=html.escape(item.get('name','Новость центра'))
 page=page.replace('<h1>Новость центра</h1>', '<h1>'+title+'</h1>')
 page=re.sub(r'<title>.*?</title>',lambda m:'<title>'+title+' — РСНПМЦ Педиатрии</title>',page)
 route.write_text(page)

p=ROOT/'index.html';text=p.read_text()
# Keep the existing homepage section and replace its placeholder cards.
first=text.find('<button type="button" class="news-card')
if first>=0:
 parent=text.rfind('<div',0,first);opening_end=text.index('>',parent)
 text=text[:opening_end]+ ' data-home-news'+text[opening_end:]
 text=re.sub(r'<button type="button" class="news-card[\s\S]*?</button>','',text)
text=re.sub(r'<button type="button" class="link-arrow"[^>]*data-toast="Раздел новостей[^>]*>([\s\S]*?)</button>',r'<a class="link-arrow" href="pages/news.html">\1</a>',text)
p.write_text('\n'.join(line.rstrip() for line in scripts(text,'').splitlines())+'\n')
print('Built news listing, article detail and homepage feed.')

# Apply page API enhancements and header states after generating article routes.
import subprocess, sys
subprocess.run([sys.executable,str(ROOT/"tools/connect-page-apis.py")],check=True)
