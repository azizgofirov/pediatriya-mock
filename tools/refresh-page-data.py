"""Download read-only API data used by the Russian Nuxt pages."""
from pathlib import Path
import concurrent.futures,json,os,urllib.request,urllib.error
from datetime import datetime,timezone
BASE=os.environ.get('NUXT_PUBLIC_PATIENT_API_BASE','https://site.nii-pediatriya.uz/app/api/v1').rstrip('/')
resources={'prices':'price/list/ru','beds':'cabinet/search','medicines':'medicament/list','vacancies':'vacancy/search?page=0&size=20'}
def read(pair):
 key,path=pair;headers={'Accept':'application/json','Accept-Language':'ru'}
 if key=='vacancies' and os.environ.get('NUXT_VACANCY_API_TOKEN'):headers['Token']=os.environ['NUXT_VACANCY_API_TOKEN']
 try:
  with urllib.request.urlopen(urllib.request.Request(BASE+'/'+path,headers=headers),timeout=25) as response:
   data=json.load(response);payload=data.get('object',data.get('content'))
   if isinstance(payload,dict):payload=payload.get('content')
   if not isinstance(payload,list):raise ValueError('Unexpected response shape')
   print(key, 'OK',len(payload),'records')
   return key,{'rows':payload}
 except urllib.error.HTTPError as error:
  print(key,'HTTP',error.code);return key,{'error':error.code}
 except Exception as error:
  print(key,type(error).__name__);return key,{'error':'unavailable'}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:data=dict(pool.map(read,resources.items()))
result={'updatedAt':datetime.now(timezone.utc).isoformat(),'resources':data}
Path(__file__).resolve().parents[1].joinpath('data/pages-api.js').write_text('/* Public Russian page data; no credentials. */\nwindow.PAGE_API_SNAPSHOT = '+json.dumps(result,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n')
