#!/usr/bin/env python3
"""Index public PXG wiki facts. Never replace good data on failed requests."""
import json, re, urllib.request, urllib.parse, pathlib, datetime, time
from bs4 import BeautifulSoup
BASE = "https://wiki.pokexgames.com"
API = BASE + "/api.php"
OUT = pathlib.Path("data/atlas-index.json")
GUIDES = pathlib.Path("data/atlas-guides.json")
HEADERS = {"User-Agent":"PXGAtlasEldertheus/1.0 (independent guide, daily read-only index)"}
def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=35) as r:
        return r.read()
def api(params):
    return json.loads(fetch(API+"?"+urllib.parse.urlencode({"format":"json", **params})))
def soup(title):
    return BeautifulSoup(fetch(BASE+"/index.php/"+urllib.parse.quote(title.replace(" ","_"))), "html.parser")
def content(doc):
    return doc.select_one(".mw-parser-output") or doc
def clean(s):
    return " ".join(s.split())
def pic(img):
    if not img: return None
    url=urllib.parse.urljoin(BASE,img.get("src",""))
    if not url.startswith(BASE+"/"): return None
    return url
def label(img):
    a=img.find_parent("a")
    return clean((a.get("title","") if a else "") or img.get("alt","")).replace("Arquivo:","").replace("File:","")
def student_data():
    doc=content(soup("Estudantes"))
    clan_names=["Malefic","Gardestrike","Seavell","Volcanic","Raibolt","Naturia","Orebound","Wingeon","Psycraft","Ironhard"]
    out=[]
    for table in doc.find_all("table"):
        group=[]
        for tr in table.find_all("tr"):
            cells=tr.find_all("td",recursive=False)
            if len(cells)<3: continue
            card=clean(cells[0].get_text(" ",strip=True))
            if "Student Card" not in card: continue
            m=re.search(r"\b(\d{1,4})\b",cells[1].get_text(" ",strip=True))
            if not m: continue
            team=[]
            for img in cells[2].find_all("img"):
                name=label(img)
                if not name: continue
                team.append({"name":re.sub(r"\.(png|gif|webp)$","",name,flags=re.I),"image":pic(img)})
            group.append({"name":card.replace(" Student Card","").strip(),"level":int(m.group(1)),"image":pic(cells[0].find("img")),"team":team[:3]})
        if group: out.append(group)
    if len(out)!=10 or sum(map(len,out))<50:
        raise ValueError("Student clan tables unexpected; retain prior validated snapshot")
    # Verify the clan sequence using distinctive card names, not assumed HTML order.
    markers={"Rocket Member":"Malefic","Chun Li":"Gardestrike","Melody":"Seavell","Police Officer":"Volcanic","Ritchie":"Raibolt","Naturia Keeper":"Naturia","Brock":"Orebound","Clair":"Wingeon","Velma":"Psycraft","Jasmine":"Ironhard"}
    result=[]; seen=set()
    for group in out:
        names={r["name"] for r in group}
        matches={v for k,v in markers.items() if k in names}
        if len(matches)!=1: raise ValueError("Unknown student clan")
        clan=matches.pop()
        if clan in seen: raise ValueError("Duplicate clan")
        seen.add(clan)
        for r in group: result.append({**r,"clan":clan})
    return result
def quest_data():
    doc=content(soup("Quests"))
    out=[]
    for h in doc.select("h2"):
        title=clean(h.get_text(" ",strip=True)).replace("[editar]","").strip()
        if not title: continue
        chunks=[]
        anchor=h.parent if h.parent and "mw-heading" in " ".join(h.parent.get("class",[])) else h
        for sib in anchor.next_siblings:
            if getattr(sib,"name",None) in ("h1","h2"): break
            if hasattr(sib,"get_text"): chunks.append(clean(sib.get_text(" ",strip=True)))
        joined=" ".join(chunks)
        level=re.search(r"Nível\s*:\s*(\d+)",joined,re.I)
        if not level: continue
        # Only extract factual numeric level. Other fields require a reviewed structured source.
        out.append({"name":title,"level":int(level.group(1))})
    if len(out)<10: raise ValueError("Quest markup changed; retained previous dataset")
    return out
def pages_data(previous=None):
    # Index PT-language titles and revision metadata, not bulk copying article text.
    previous=previous or {}
    cont=previous.get('indexContinuation',{}) if not previous.get('indexComplete') else {}
    rows=list(previous.get('pages',[])) if cont else []
    for _ in range(30):
        d=api({"action":"query","generator":"allpages","gapnamespace":0,"gaplimit":500,"prop":"revisions","rvprop":"ids|timestamp",**cont})
        if "error" in d: raise ValueError(str(d["error"]))
        for p in d.get("query",{}).get("pages",{}).values():
            title=p.get("title",""); rev=(p.get("revisions") or [{}])[0]
            if re.search(r"\((EN|ES|ESP|PL|FR|DE|RU)\)$",title,re.I): continue
            rows.append({"title":title,"revision":rev.get("revid"),"modified":rev.get("timestamp")})
        cont=d.get("continue",{})
        if not cont: break
        time.sleep(.25)
    if not rows: raise ValueError("Empty index")
    return {"pages":list({r["title"]:r for r in rows}.values()),"indexComplete":not bool(cont),"indexContinuation":cont}
def main():
    old=json.loads(OUT.read_text()) if OUT.exists() else {}
    result=dict(old); errors={}
    for key,func in [("pages",lambda: pages_data(old)),("students",student_data),("quests",quest_data)]:
        try:
            value=func()
            if key=="pages": result.update(value)
            else: result[key]=value
        except Exception as e:
            errors[key]=str(e)[:180]
    if len(errors)==3: raise RuntimeError("All official sources unavailable; prior data preserved: "+str(errors))
    result["checked"]=datetime.datetime.now(datetime.timezone.utc).isoformat()
    result["errors"]=errors
    result["source"]="PokeXGames official Wiki"
    OUT.parent.mkdir(exist_ok=True)
    temp=OUT.with_suffix(".tmp")
    temp.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
    temp.replace(OUT)
if __name__=="__main__": main()
