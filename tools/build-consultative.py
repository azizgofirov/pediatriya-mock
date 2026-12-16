"""Apply the approved-content department-page concept without changing other pages."""
from pathlib import Path
import re, json
ROOT=Path(__file__).resolve().parents[1]
p=ROOT/'pages/directions--consultative.html'
text=p.read_text()
main=(ROOT/'tools/templates/consultative-main.html').read_text().strip()
text=re.sub(r'<main\b[^>]*>[\s\S]*?</main>',lambda _:main,text,count=1)
text=re.sub(r'<title>.*?</title>','<title>Консультативно-диагностическая поликлиника — РСНПМЦ Педиатрии</title>',text,count=1)
text=re.sub(r'<meta name="description" content="[^"]*">','<meta name="description" content="Специализированные консультации, современная диагностика и согласованное наблюдение детей. Более 15 направлений приёма в консультативно-диагностической поликлинике РСНПМЦ Педиатрии.">',text,count=1)
text=re.sub(r'\s*<link rel="stylesheet" href="../assets/css/source-pages.css">','',text)
if 'assets/css/consultative.css' not in text:text=text.replace('</head>','<link rel="stylesheet" href="../assets/css/consultative.css">\n</head>')
p.write_text(text)
# Keep the department listing and the existing doctor listing consistent with the new copy.
data_path=ROOT/'data/mock.js'
data=json.loads(data_path.read_text().split('=',1)[1].strip().rstrip(';'))
for department in data['departments']:
 if department['slug']=='consultative':
  department.update(title='Консультативно-диагностическая поликлиника и приёмное отделение',text='Специализированные консультации, современная диагностика и согласованное наблюдение детей.',img='consultative/reception.jpg')
for doctor in data['doctors']:
 if doctor.get('id')=='consultative-narxojayeva':
  doctor.update(name='Нарходжаева Умида Файзуллаевна',role='Заведующая поликлиникой',meta='Врач высшей квалификационной категории',q='Врач высшей квалификационной категории',dep='Консультативно-диагностическая поликлиника',img='consultative/umida-narkhodjaeva.png')
data_path.write_text('/* Русские данные из new-pediatriya с обновлениями заказчика. */\nwindow.MOCK = '+json.dumps(data,ensure_ascii=False,indent=2)+';\n')

print('Built the consultative clinic page using the new Russian copy and six supplied photos.')
