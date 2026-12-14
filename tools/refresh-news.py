"""Refresh the Russian news snapshot using the same endpoints as new-pediatriya."""
import concurrent.futures, json, os, urllib.request
from pathlib import Path
from datetime import datetime, timezone
BASE=os.environ.get('NUXT_NEWS_API_BASE','https://site.nii-pediatriya.uz/app/api/v1').rstrip('/')
TOKEN=os.environ.get('NUXT_NEWS_API_TOKEN','')
ROOT=Path(__file__).resolve().parents[1]
def request(path,body=None):
 headers={'Accept':'application/json'}
 if TOKEN:headers['Token']=TOKEN
 if body is not None:headers['Content-Type']='application/json'
 req=urllib.request.Request(BASE+path,data=json.dumps(body).encode() if body is not None else None,headers=headers)
 with urllib.request.urlopen(req,timeout=25) as response:return json.load(response)['object']
snapshot={'updatedAt':datetime.now(timezone.utc).isoformat(),'pages':{},'details':{}}
for category in [1000,1001,1002,1003]:
 first=request('/info/search?page=0&count=13',{'category_id':category,'language':'ru'})
 snapshot['pages'][str(category)+':1']=first
 for page in range(1,max(1,first.get('totalPages',1))):snapshot['pages'][f'{category}:{page+1}']=request(f'/info/search?page={page}&count=13',{'category_id':category,'language':'ru'})
items={str(item['id']):item for page in snapshot['pages'].values() for item in page.get('content',[])}
def detail(item):
 key,item=item
 try:return key,request('/info/detail/'+key)
 except Exception:return key,item
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
 snapshot['details']=dict(pool.map(detail,items.items()))
(ROOT/'data/news.js').write_text('/* Russian API snapshot; no credentials. */\nwindow.NEWS_SNAPSHOT = '+json.dumps(snapshot,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n')
print(f'Saved {len(items)} Russian articles across {len(snapshot["pages"])} category pages. No credentials stored.')
