import urllib.request, re,json
from bs4 import BeautifulSoup
u="https://wiki.pokexgames.com/index.php/Craft_Profiss%C3%B5es"
d=BeautifulSoup(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"PXGAtlas/1.0"}),timeout=30).read(),"html.parser")
t=next(s.get_text() for s in d.find_all("script") if "window.CraftProfData = /* CMS_DATA_START */" in s.get_text())
data=json.JSONDecoder().raw_decode(t.split("/* CMS_DATA_START */",1)[1].lstrip())[0]
for k,v in data.items():
 print("FIELD",k,type(v).__name__,len(v) if hasattr(v,"__len__") else "",json.dumps(next(iter(v.items())) if isinstance(v,dict) and v else v[:2] if isinstance(v,list) else v,ensure_ascii=False)[:4000])
for k,v in data.items():
 if isinstance(v,list) and v and isinstance(v[0],dict): print("KEYS",k,sorted(set().union(*(x.keys() for x in v if isinstance(x,dict)))))
 if isinstance(v,dict) and v and all(isinstance(x,dict) for x in v.values()): print("KEYS",k,sorted(set().union(*(x.keys() for x in v.values()))))
