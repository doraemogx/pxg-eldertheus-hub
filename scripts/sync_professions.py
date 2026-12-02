#!/usr/bin/env python3
"""Import factual official recipe records, not the Wiki application code."""
import urllib.request,json,datetime,pathlib,time
from bs4 import BeautifulSoup
URL="https://wiki.pokexgames.com/index.php/Craft_Profiss%C3%B5es"
OUT=pathlib.Path("data/profession-recipes.json")
def main():
 req=urllib.request.Request(URL,headers={"User-Agent":"PXGAtlas/1.0 (daily profession data)"})
 for attempt in range(5):
  try:
   with urllib.request.urlopen(req,timeout=60) as r: doc=BeautifulSoup(r.read(),"html.parser")
   break
  except Exception:
   if attempt==4:raise
   time.sleep(4*(attempt+1))
 t=next(s.get_text() for s in doc.find_all("script") if "window.CraftProfData = /* CMS_DATA_START */" in s.get_text())
 d=json.JSONDecoder().raw_decode(t.split("/* CMS_DATA_START */",1)[1].lstrip())[0]
 items={k:{f:v[f] for f in ("name","image","category","wiki_page") if f in v} for k,v in d["items"].items()}
 pro={}
 fields=set()
 for k,p in d["professions"].items():
  recipes=[]
  for r in p.get("recipes",[]):
   fields.update(r.keys())
   if r.get("result_item_id") not in items or not isinstance(r.get("skill_required"),(int,float)):continue
   ms=r.get("materials",[])
   if not ms or any(m.get("item_id") not in items or not isinstance(m.get("count"),(int,float)) or m["count"]<=0 for m in ms):continue
   recipes.append({f:r[f] for f in ("id","result_item_id","result_count","skill_required","rank","time_seconds","materials","specialization","specialization_id","specializations","unique","workshop_item_ids","xp","skill_xp","experience","skill_experience") if f in r})
  pro["stylist" if k=="estilista" else k]={"name":p.get("name",k),"recipes":recipes}
  print(k,len(recipes),"specialization examples",[(r["id"],{f:r[f] for f in r if "special" in f}) for r in recipes if any("special" in f for f in r)][:5])
 print("recipe fields",sorted(fields))
 if sum(len(p["recipes"]) for p in pro.values())<400 or not all(k in pro for k in ("professor","engineer","adventurer","stylist")):raise ValueError("Incomplete recipe data")
 out={"checked":datetime.datetime.now(datetime.timezone.utc).isoformat(),"source":URL,"items":items,"professions":pro,"recipe_fields":sorted(fields)}
 OUT.parent.mkdir(exist_ok=True)
 tmp=OUT.with_suffix(".tmp");tmp.write_text(json.dumps(out,ensure_ascii=False,separators=(",",":")),encoding="utf8");tmp.replace(OUT)
if __name__=="__main__":main()
