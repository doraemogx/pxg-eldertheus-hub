#!/usr/bin/env python3
"""Cache original public wiki images; never publish a failed response as an image."""
import concurrent.futures, hashlib, json, pathlib, re, urllib.parse, urllib.request, time
ROOT=pathlib.Path(__file__).resolve().parents[1]
BASE="https://wiki.pokexgames.com"
OUT=ROOT/"data/wiki-images.json"
DIR=ROOT/"assets/wiki"
TYPES={"image/png":"png","image/gif":"gif","image/webp":"webp","image/jpeg":"jpg","image/svg+xml":"svg"}
def canonical(u):
    p=urllib.parse.urlsplit(u)
    if p.hostname!="wiki.pokexgames.com" or p.scheme!="https": return None
    return urllib.parse.urlunsplit((p.scheme,p.netloc,re.sub(r"%[0-9a-fA-F]{2}",lambda m:m[0].upper(),p.path),p.query,""))
def redirect(f): return BASE+"/index.php/Special:Redirect/file/"+urllib.parse.quote(f.replace(" ","_"),safe="")
def images(node):
    if isinstance(node,dict):
        for k,v in node.items():
            if k=="image" and isinstance(v,str):
                u=canonical(v)
                if u: yield u
            else: yield from images(v)
    elif isinstance(node,list):
        for v in node: yield from images(v)
def valid(b,ext):
    return (ext=="png" and b.startswith(b"\x89PNG\r\n\x1a\n") or ext=="gif" and b.startswith((b"GIF87a",b"GIF89a")) or ext=="jpg" and b.startswith(b"\xff\xd8\xff") or ext=="webp" and b[:4]==b"RIFF" and b[8:12]==b"WEBP" or ext=="svg" and b"<svg" in b[:1024])
def download(u):
    candidates=[u]
    marker="/Special:Redirect/file/"
    if marker in u:
        f=urllib.parse.unquote(u.split(marker,1)[1]).replace(" ","_")
        h=hashlib.md5(f.encode()).hexdigest()
        candidates.insert(0,BASE+"/images/"+h[0]+"/"+h[:2]+"/"+urllib.parse.quote(f,safe=""))
    for attempt in range(2):
        for candidate in candidates:
            try:
                parts=urllib.parse.urlsplit(candidate)
                encoded=urllib.parse.urlunsplit((parts.scheme,parts.netloc,urllib.parse.quote(parts.path,safe="/%"),parts.query,parts.fragment))
                req=urllib.request.Request(encoded,headers={"User-Agent":"PXGAtlas/1.0 (public wiki image cache)","Accept":"image/*"})
                with urllib.request.urlopen(req,timeout=15) as r:
                    ext=TYPES.get(r.headers.get_content_type())
                    b=r.read(8_000_001)
                if not ext or len(b)>8_000_000 or not valid(b,ext):continue
                name=hashlib.sha256(u.encode()).hexdigest()+"."+ext
                p=DIR/name
                tmp=p.with_suffix(".tmp");tmp.write_bytes(b);tmp.replace(p)
                return u,"assets/wiki/"+name
            except Exception: pass
        if attempt==0:time.sleep(1)
    return u,None
def main():
    DIR.mkdir(parents=True,exist_ok=True)
    prev=json.loads(OUT.read_text()) if OUT.exists() else {}
    mapping={u:p for u,p in prev.get("images",{}).items() if (ROOT/p).is_file()}
    urls=set()
    for f in ["profession-recipes.json","atlas-index.json"]:
        urls.update(images(json.loads((ROOT/"data"/f).read_text())))
    for f in ["index.html","profession-journey.js","atlas.js"]:
        s=(ROOT/f).read_text()
        for url in re.findall(r'https://wiki\.pokexgames\.com/images/[^"\'<>\s]+',s):
            u=canonical(url)
            if u: urls.add(u)
        # Profession filenames, portraits, sources and static student/guide art.
        if f=="index.html":
            lines=[l for l in s.splitlines() if "const jobData=" in l or "function visualProfessor()" in l or "function professions()" in l]
            for line in lines:
                for name in re.findall(r'["\']([^"\'<>]{1,150}\.(?:png|gif|webp|jpg))["\']',line,re.I):
                    if not name.startswith("http"):urls.add(redirect(name))
        if f=="profession-journey.js":
            for name in re.findall(r'["\']([^"\'<>]{1,150}\.(?:png|gif|webp|jpg))["\']',s,re.I):
                if not name.startswith(("http","./")):urls.add(redirect(name))
    for job in ["Professor","Engenheiro","Aventureiro","Estilista"]:urls.add(redirect("Banner Profissoes "+job+".webp"))
    for n in ["Alakazam Lair","Cerulean Swamp","Dark Manor","Dried Diving Spot","Fire Island","Green Island","Hurricane Island","Seafom Island","Shadow Crypt"]:urls.add(redirect("NPC Alquimista "+n+".png"))
    # Cache direct official images first, then legacy redirect references.
    pending=sorted(urls-set(mapping),key=lambda u:("/Special:Redirect/" in u,u))
    failed=[]
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        for u,p in pool.map(download,pending):
            if p:mapping[u]=p
            else:failed.append(u)
    OUT.write_text(json.dumps({"images":dict(sorted(mapping.items())),"requested":len(urls),"missing":sorted(failed)},ensure_ascii=False,separators=(",",":"))+"\n")
    print(f"Cached {sum(u in mapping for u in urls)}/{len(urls)} official references; missing {len(failed)}")
    if not mapping:raise SystemExit("No verified image downloads; refusing to publish empty cache")
if __name__=="__main__":main()
