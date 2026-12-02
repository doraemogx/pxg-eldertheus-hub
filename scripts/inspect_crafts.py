import urllib.request, re
from bs4 import BeautifulSoup
u="https://wiki.pokexgames.com/index.php/Craft_Profiss%C3%B5es"
d=BeautifulSoup(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"PXGAtlas/1.0"}),timeout=30).read(),"html.parser")
for s in d.find_all("script"):
 t=s.get_text()
 print("SCRIPT",s.get("src"),len(t),t[:800])
for x in d.select("iframe"):print("IFRAME",x)
for x in d.select("[data-src],[data-url]"):print("DATA",str(x)[:400])
print("CONTENT",str(d.select_one(".mw-parser-output"))[:10000])
