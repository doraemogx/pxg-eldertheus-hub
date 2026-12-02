/* Profession journey: exact recipes, per-level planning, collection routes. */
(()=>{'use strict';
const names={professor:'Professor',engineer:'Engenheiro',adventurer:'Aventureiro',stylist:'Estilista'}, routes={professor:'professor',engenheiro:'engineer',aventureiro:'adventurer',estilista:'stylist'}, specs={professor:[['alchemist','Alquimista'],['academic','Acadêmico']],engineer:[['hacker','Hacker'],['mechanic','Mecânico']],adventurer:[['archeologist','Arqueólogo'],['cook','Cozinheiro']],stylist:[['designer','Designer'],['decorator','Decorador']]};
const escp=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=n=>Number(n).toLocaleString('pt-BR'),norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,''),rank=l=>['E','D','C','B','A','S'][Math.min(5,Math.floor(l/20))];
const sources={
puregrass:['Kanto · arbustos nas florestas · Toolbag',[[1,3],[3,7],[8,15],[20,26],[22,29],[22,29]],'Arbusto comum; plantas grandes rendem muito mais.'],
purestronggrass:['Outland e Orre · arbustos · Toolbag',[null,null,null,[1,1],[1,2],[1,2]],'Rank B em diante.'],
ironore:['Kanto · jazidas de minério · Toolbag',[[2,3],[4,10],[15,25],[32,40],[35,45],[35,45]],'Jazidas grandes rendem o dobro.'],
platinumore:['Outland e Orre · jazidas · Toolbag',[null,null,null,[6,10],[12,18],[12,18]],'Jazidas grandes rendem o dobro.'],
electronicscraps:['Zona de Proteção · desmanche de eletrônicos com Tool Box (Rank D).',null,''],
log:['Kanto · árvores específicas · Toolbag',[[2,6],[6,12],[14,26],[34,46],[40,48],[40,48]],''],
stylepoint:['Kanto · desenhar Pokémon derrotados com Toolbag',[[1,3],[3,6],[8,15],[20,26],[23,28],[23,28]],''],
oaklog:['Outland e Orre · árvores específicas',[null,null,null,[1,2],[2,4],[2,4]],''],
fashionpoint:['Outland e Orre · desenhar Pokémon derrotados',[null,null,null,[1,1],[1,2],[1,2]],''],
goldcoin:['Kanto · baús de madeira / Item Finder',[[1,1],[1,3],[3,10],[5,14],[10,22],[10,22]],'Faixa de baús de madeira; Finder E 1–5, D 5–18, C 20–60, B 50–100.'],
goldbar:['Item Finder A/S',[null,null,null,null,[3,10],[3,10]],''],
cookingtoken:['Aventureiro · atendimento a clientes da profissão.',null,''],
darkraiessence:['Nightmare World · Darkrai Minions · Tablet',[null,null,null,null,null,[2,2]],'2 por criatura.'],
dewbecker:['Nightmare World · Wet Strange Plant · Toolbag',[null,null,null,null,null,[22,22]],'Bônus nas primeiras 50 plantas do dia.'],
studynotes:['Nightmare World · missões Acadêmicas no Student Monitor',[null,null,null,null,null,[20,20]],'Até 10 missões diárias; 20 por conclusão.'],
medicinalleaves:['Nightmare World · ervas medicinais ou NPC Darwin',[null,null,null,null,null,[2,3]],''],
corruptedironore:['Nightmare World · jazidas de minério',[null,null,null,null,null,[10,15]],'Minérios com fumaça: 20–30.'],
cryptodiamondtoken:['Nightmare World · computadores de Hacker',[null,null,null,null,null,[2,2]],'Primeiros 80 computadores: 3–4.'],
techdata:['Nightmare World · estudar criaturas robotizadas',[null,null,null,null,null,[2,2]],'Sentinel comum 2; Trooper/Advanced Sentinel 6; Mecha 5; Alpha Sentinel 50–55.'],
purpleheartlog:['Nightmare World · árvores específicas',[null,null,null,null,null,[1,2]],''],
nightmarestylepoint:['Nightmare World · desenhar Pokémon derrotados',[null,null,null,null,null,[2,3]],'Hunt forte 2–3; fraca 1; Angry 6; Shiny 50.'],
drawingclipboard:['Nightmare World · monumentos',[null,null,null,null,null,[2,2]],'Primeiros 50 monumentos: 3.'],
hiddenrelic:['Nightmare World · relíquias · Toolbag',[null,null,null,null,null,[6,6]],''],
foodbag:['Nightmare World · coletar de Pokémon derrotados',[null,null,null,null,null,[2,3]],'Hunt forte 2–3; fraca 1; Angry 6; Shiny 50.'],
corruptedgoldbar:['Nightmare World · Nightmare Chest',null,'Chance e quantidade variam.'],
strangegoldbar:['Nightmare World · Nightmare Chest',null,'Chance e quantidade variam.'],
diamond:['Diamond Shop / negociação com jogadores',null,'']
};
let data=null,loading=false,job='professor',spec='alchemist',lv=1;
const root=()=>document.getElementById('profession-journey');
const item=id=>data?.items?.[id]||{name:id==='medicinalleaves'?'Medicinal Leaves':id};
const image=id=>{let i=item(id);if(id==='medicinalleaves')return '<img loading="lazy" referrerpolicy="no-referrer" src="https://wiki.pokexgames.com/index.php/Special:Redirect/file/Medicinal_Herb.png" alt="Erva medicinal (origem de Medicinal Leaves)" title="Imagem da origem; sprite do item não publicado" width="36" height="36">';return i.image?'<img referrerpolicy="no-referrer" loading="lazy" src="'+escp(i.image)+'" alt="'+escp(i.name)+'" width="36" height="36">':'<img class="atlas-missing-image" src="./assets/image-unavailable.svg" alt="Imagem não catalogada: '+escp(i.name)+'" width="36" height="36">'};
function specialization(r){let v=r.specialization_id??r.specialization??r.specializations??'';return norm(Array.isArray(v)?v.join(' '):typeof v==='object'?JSON.stringify(v):v)}
function allRecipes(){let p=data?.professions||{};let extras=job==='stylist'?['designer_workshop','decorator_workshop']:job==='adventurer'?['kitchen_sink']:job==='engineer'?['mini_ammunition_factory']:[];return [...(p[job]?.recipes||[]),...extras.flatMap(k=>p[k]?.recipes||[])];}
function recipes(l){let rr=allRecipes();return rr.filter(r=>Number(r.skill_required)<=l&&r.rank===rank(l)&&(!specialization(r)||l>=100&&specialization(r).includes(norm(spec)))).sort((a,b)=>b.skill_required-a.skill_required||item(a.result_item_id).name.localeCompare(item(b.result_item_id).name))}
function origin(id,l,qty){let i=item(id),s=sources[norm(i.name)]||sources[norm(id)]||(id==='study_note'?sources.studynotes:id==='electronic_scrap'?sources.electronicscraps:null);let r=l==null?null:s?.[1]?.[Math.min(5,Math.floor(l/20))];let txt=s?escp(s[0])+(s[2]?'<small>'+escp(s[2])+'</small>':''):'Origem individual ainda não verificada.';if(!s){let producers=Object.entries(data?.professions||{}).flatMap(([p,v])=>v.recipes.filter(x=>x.result_item_id===id).map(x=>(names[p]||v.name)+' · skill '+x.skill_required));if(producers.length)txt='Fabricável: '+escp([...new Set(producers)].slice(0,4).join(' / '))+'<small>Ou negociação; insumos da sub-receita não somados automaticamente.</small>'}
if(r&&qty>0)txt+='<small class="pj-yield">Coletas estimadas: '+fmt(Math.ceil(qty/r[1]))+'–'+fmt(Math.ceil(qty/r[0]))+' (sem bônus; usando a faixa indicada)</small>';return txt}
const collectionScenes={"puregrass":"Matinho (Professor)1.gif","purestronggrass":"Matão (Professor)1.gif","ironore":"Minério pequeno (Engenheiro)1.gif","electronicscraps":"Electronic Scraps-Eng.gif","goldcoin":"Bau de Madeira-ADV.png","cookingtoken":"Clientes-ADV.png","stylepoint":"Coletando Style Point.gif","log":"Coletand Log.gif","darkraiessence":"Recurso Darkrai Minion.gif","studynotes":"Aluno.png","cryptodiamondtoken":"PC Hacker coleta1.gif","techdata":"Coletando Tech Data.gif","hiddenrelic":"Coletando Hidden Relic2.gif","foodbag":"ColetandoFood2.gif","nightmarestylepoint":"NW Style Point1.gif","drawingclipboard":"Estudando Monumento1.gif"};
function sourceArt(id){let k=norm(item(id).name),f=collectionScenes[k]||collectionScenes[norm(id)]||(id==='study_note'?collectionScenes.studynotes:id==='electronic_scrap'?collectionScenes.electronicscraps:null);return f?'<img class="pj-source-art" loading="lazy" referrerpolicy="no-referrer" alt="Referência visual da coleta" src="https://wiki.pokexgames.com/index.php/Special:Redirect/file/'+encodeURIComponent(f.replaceAll(' ','_'))+'">':''}
function materialRow(id,qty,l){return '<div class="pj-material">'+image(id)+'<div><b>'+escp(item(id).name)+'</b><small>'+origin(id,l,qty)+'</small>'+sourceArt(id)+'</div><strong>'+fmt(qty)+'×</strong></div>'}
function rankSources(){let keys=job==='professor'?['puregrass','purestronggrass','darkraiessence','medicinalleaves',spec==='academic'?'studynotes':'dewbecker']:job==='engineer'?['ironore','platinumore','electronicscraps','corruptedironore',spec==='hacker'?'cryptodiamondtoken':'techdata']:job==='stylist'?['log','stylepoint','oaklog','fashionpoint','purpleheartlog',spec==='designer'?'nightmarestylepoint':'drawingclipboard']:['goldcoin','goldbar','cookingtoken','corruptedgoldbar','strangegoldbar',spec==='cook'?'foodbag':'hiddenrelic'];return keys.map(k=>{let id=Object.keys(data?.items||{}).find(x=>norm(x)===k||norm(item(x).name)===k||(k==='studynotes'&&x==='study_note')||(k==='electronicscraps'&&x==='electronic_scrap'))||k;return '<div class="pj-material">'+image(id)+'<div><b>'+escp(item(id).name===id? k.replace(/([a-z])([A-Z])/g,'$1 $2'):item(id).name)+'</b><small>'+origin(id,lv,0)+'</small>'+sourceArt(id)+'</div></div>'}).join('')}
const visualIcons={"professor":"https://wiki.pokexgames.com/images/1/13/Professor_Workshop_S_-_Port.png","engineer":"https://wiki.pokexgames.com/images/4/43/Engineer_workshop_S.png","adventurer":"https://wiki.pokexgames.com/images/d/de/Adventurer_Workshop_S_-_Port.png","stylist":"https://wiki.pokexgames.com/images/2/26/Stylist_Workshop_S_-_Port.png","alchemist":"https://wiki.pokexgames.com/images/d/d7/Dew_Becker.png","academic":"https://wiki.pokexgames.com/images/e/e4/Study_Notes.png","hacker":"https://wiki.pokexgames.com/images/f/f8/Crypto_Diamond_Token.png","mechanic":"https://wiki.pokexgames.com/images/6/65/Tech_Data.png","archeologist":"https://wiki.pokexgames.com/images/3/3d/Hidden_Relic.png","cook":"https://wiki.pokexgames.com/images/2/24/Food_Bag.png","designer":"https://wiki.pokexgames.com/images/c/c4/Nightmare_Style_Point.gif","decorator":"https://wiki.pokexgames.com/images/3/36/Drawing_Clipboard.png"};
const portraitFiles={professor:'Banner Profissoes Professor.webp',engineer:'Banner Profissoes Engenheiro.webp',adventurer:'Banner Profissoes Aventureiro.webp',stylist:'Banner Profissoes Estilista.webp',alchemist:'Outfit Especializacao Alchemist Male.png',academic:'Outfit Especialização Academic Male.png',hacker:'Outfit Especializacao Hacker Male.png',mechanic:'Outfit Especializacao Mechanic Male.png',archeologist:'Outfit Especializacao Arqueólogo Male.png',cook:'Outfit Especializacao Cook Male.png',designer:'Outfit Especializacao Designer Male.png',decorator:'Outfit Especializacao Decorator Male.png'};
const portrait=(id,title)=>'<img class="pj-portrait" referrerpolicy="no-referrer" src="https://wiki.pokexgames.com/index.php/Special:Redirect/file/'+encodeURIComponent(portraitFiles[id].replaceAll(' ','_'))+'" data-atlas-fallback="'+escp(visualIcons[id])+'" alt="'+escp(title)+'" loading="lazy">';
const visualPick=(id,title,selected,kind)=>'<button type="button" class="pj-visual-pick '+(selected?'active':'')+'" data-pj-'+kind+'="'+escp(id)+'" aria-pressed="'+selected+'">'+portrait(id,title)+'<b>'+escp(title)+'</b></button>';
/* Community observations, not an official skill formula. Current recipe inputs come from the official catalog. */
const evidence={
 professor:{label:'Guia de Professor, 2020',url:'https://www.youtube.com/watch?v=qQ6BJp_ukzk',segments:[
 [0,7.5,[['professor:small_potion',15]],'Observação histórica'],
 [7.5,13.3,[['professor:small_potion',35]],'Observação histórica'],
 [13.3,16.4118,[['professor:small_potion',40]],'Observação histórica'],
 [16.4118,18.7917,[['professor:small_potion',50]],'Observação histórica'],
 [18.7917,20,[['professor:small_potion',30]],'Aproximação: relato inclui outros crafts'],
 [20,22.48,[['professor:great_potion',20]],'100 unidades convertidas em lotes atuais de 5'],
 [22.48,24.21,[['professor:great_potion',20]],'100 unidades convertidas em lotes atuais de 5'],
 [24.21,25.53,[['professor:medicine',20]],'100 unidades convertidas em lotes atuais de 5'],
 [25.53,26.6,[['professor:medicine',20]],'100 unidades convertidas em lotes atuais de 5'],
 [26.6,32.92,[['professor:medicine',20*6.32/.3]],'Extrapolação conservadora da medição 32,92–33,22'],
 [32.92,33.22,[['professor:medicine',20]],'100 unidades convertidas em lotes atuais de 5'],
 [33.22,34.31,[['professor:medicine',40],['professor:great_potion',40]],'Média de duas medições históricas'],
 [34.31,37.04,[['professor:medicine',20*2.73/.34],['professor:great_potion',20*2.73/.34]],'Extrapolação com ganho observado de 34% por combinação'],
 [37.04,40,[['professor:medicine',20*2.96/.2],['professor:great_potion',20*2.96/.2]],'Extrapolação conservadora de 20% por combinação no final do rank'],
 [40,48,[['professor:ultra_potion',30]],'Observação histórica'],
 [48,50,[['professor:pokedex_1st_gen',2]],'Relato de 2 Pokédex; geração 1 adotada como referência'],
 [60,61.72,[['professor:ultra_potion',10]],'Observação histórica; craft de rank C em uso no rank B'],
 [61.72,63.05,[['professor:ultra_potion',10]],'Observação histórica'],
 [63.05,64.11,[['professor:ultra_potion',10]],'Observação histórica'],
 [64.11,65.04,[['professor:ultra_potion',10]],'Aproximação; relato inclui dois documentos'],
 [65.04,65.8,[['professor:ultra_potion',10]],'Observação histórica']
 ]},
 adventurer:{label:'Haruyu, guia de Aventureiro, 17/11/2020',url:'https://www.youtube.com/watch?v=UP8o0quby7Q',segments:[
 [0,20,[['adventurer:lockpick',350*20/25],['adventurer:item_finder_e',10*20/25]],'Extrapolação proporcional do guia antigo de 0–25 para o rank atual 0–20'],
 [20,40,[['adventurer:item_finder_d',57*20/15]],'Extrapolação proporcional do guia antigo de 25–40 para o rank atual 20–40'],
 [40,60,[['adventurer:item_finder_c',65]],'Total histórico distribuído pela faixa'],
 [60,80,[['adventurer:item_finder_b',126]],'Total histórico distribuído pela faixa'],
 [80,100,[['adventurer:item_finder_a',235]],'Total histórico distribuído pela faixa']
 ]}
};
let goal=120, start=1;
const recipeById=id=>allRecipes().find(r=>r.id===id);
function routeFor(from,to){
 const ev=evidence[job], pieces=[], gaps=[], rows=new Map();
 for(let l=from;l<to;l++){
  let coverage=0, portion=new Map(), notes=new Set();
  for(const [lo,hi,crafts,note] of ev?.segments||[]){
   let overlap=Math.max(0,Math.min(l+1,hi)-Math.max(l,lo));if(!overlap)continue;
   if(crafts.some(([id])=>!recipeById(id)||recipeById(id).skill_required>l))continue;
   coverage+=overlap;notes.add(note);
   for(const [id,n] of crafts)portion.set(id,(portion.get(id)||0)+n*overlap/(hi-lo));
  }
  if(coverage<.99999){gaps.push(l);continue}
  pieces.push({level:l,portion,notes:[...notes]});
  for(const [id,n] of portion)rows.set(id,(rows.get(id)||0)+n);
 }
 return {pieces,gaps,rows,ev};
}
function shopping(rows){
 let agg=new Map(),crafts=0;
 for(const [id,n] of rows){const r=recipeById(id);if(!r)continue;let count=Math.ceil(n-1e-8);crafts+=count;
 for(const m of r.materials)agg.set(m.item_id,(agg.get(m.item_id)||0)+m.count*count)}
 return {agg,crafts};
}
function craftList(rows){
 return [...rows].map(([id,n])=>{let r=recipeById(id),qty=Math.ceil(n-1e-8);return '<div class="pj-recipe">'+image(r.result_item_id)+'<div><b>'+escp(item(r.result_item_id).name)+'</b><small>'+fmt(qty)+' fabricações estimadas'+(r.result_count?' · '+fmt(qty*r.result_count)+' produtos':'')+' · skill '+r.skill_required+'</small></div></div>'}).join('');
}
function materialsMarkup(agg,l){return [...agg].sort((a,b)=>b[1]-a[1]).map(([id,n])=>materialRow(id,n,l)).join('')}
function gapLabels(gaps){let ranges=[];for(let n of gaps){let last=ranges.at(-1);if(last&&last[1]===n)last[1]=n+1;else ranges.push([n,n+1])}return ranges.map(([a,b])=>a+'–'+b).join(', ')}
function availableFallback(l){let list=recipes(l).filter(r=>r.materials?.length&&r.time_seconds>0&&!/workshop|diamond_dust/i.test(r.result_item_id));return list.sort((a,b)=>{let sa=!!specialization(a),sb=!!specialization(b);return Number(sb)-Number(sa)||a.skill_required-b.skill_required||a.time_seconds-b.time_seconds})[0]}
function fallbackMarkup(l){let r=availableFallback(l);if(!r)return '<p>Não há receita elegível no catálogo.</p>';return '<div class="atlas-note">Ainda não há medição de XP confiável para esta etapa. Receita de referência disponível abaixo; os valores são de uma fabricação, não do nível completo.</div><div class="pj-recipe">'+image(r.result_item_id)+'<div><b>'+escp(item(r.result_item_id).name)+'</b><small>1 fabricação · skill '+r.skill_required+' · '+fmt(r.time_seconds)+' s</small></div></div><div id="pj-materials">'+r.materials.map(m=>materialRow(m.item_id,m.count,l)).join('')+'</div>'}
function levelMarkup(l){
 let p=routeFor(l,l+1);
 if(!p.pieces.length)return fallbackMarkup(l);
 const s=shopping(p.rows);return '<p class="pj-estimate-label">ESTIMATIVA HISTÓRICA · não é garantia de evolução</p>'+craftList(p.rows)+'<h4>Materiais para esta etapa</h4><div id="pj-materials">'+materialsMarkup(s.agg,l)+'</div><small class="atlas-status">'+escp(p.pieces.flatMap(x=>x.notes).join(' · '))+'</small>';
}
function routeMarkup(){
 const r=routeFor(start,goal),s=shopping(r.rows);
 return '<section class="pj-route-summary"><div class="atlas-kicker">LISTA DE COLETA AUTOMÁTICA</div><h3>Skill '+start+' → '+goal+'</h3><div class="pj-controls"><label>Minha skill<select id="pj-start">'+Array.from({length:120},(_,i)=>'<option value="'+i+'" '+(i===start?'selected':'')+'>'+i+'</option>').join('')+'</select></label><label>Skill desejada<select id="pj-goal">'+Array.from({length:120-start},(_,i)=>i+start+1).map(i=>'<option value="'+i+'" '+(i===goal?'selected':'')+'>'+i+'</option>').join('')+'</select></label></div><div class="atlas-results"><div><strong>'+r.pieces.length+'/'+(goal-start)+'</strong><small>Níveis com estimativa</small></div><div><strong>'+(r.pieces.length?fmt(s.crafts):'—')+'</strong><small>Crafts estimados</small></div><div><strong>'+fmt(s.agg.size)+'</strong><small>Materiais distintos</small></div></div>'+(r.gaps.length?'<p class="atlas-note">Sem estimativa confiável para skill '+gapLabels(r.gaps)+'. '+(r.pieces.length?'O total abaixo cobre apenas os níveis disponíveis; não é o total até a meta.':'Ainda não há total de evolução validado para esta profissão/faixa.')+'</p>':'<p class="pj-estimate-label">Estimativa histórica para toda a faixa; não é uma garantia de XP.</p>')+(r.pieces.length?'<details class="guide-fold" open><summary>O que fabricar ('+r.rows.size+' receitas)</summary>'+craftList(r.rows)+'</details><details class="guide-fold" open><summary>Lista acumulada de materiais ('+s.agg.size+')</summary>'+materialsMarkup(s.agg,null)+'</details><small class="atlas-status">Ingredientes oficiais atuais, quantidades de crafts históricas interpoladas. Arredondamento por receita no total; não some os arredondamentos de cada nível. Insumos diretos, sem descontar estoque e sem expandir sub-receitas.</small>':'')+(r.ev?'<details class="guide-fold"><summary>Fonte e metodologia da estimativa</summary><p class="atlas-status">'+escp(r.ev.label)+' · <a href="'+escp(r.ev.url)+'" target="_blank" rel="noopener">consultar relato original</a>. Valores de 2020 podem divergir do jogo atual. As quantidades por nível foram interpoladas; não constituem uma curva oficial de XP.</p></details>':'')+'</section>';
}
function draw(){let r=root();if(!r)return;let group=rank(lv);let levels=Array.from({length:20},(_,i)=>Math.floor(lv/20)*20+i).filter(x=>x>=1&&x<120);let officialCount=Object.values(data?.professions||{}).reduce((n,p)=>n+p.recipes.length,0);
r.innerHTML='<div class="pj-header"><div class="atlas-kicker">ROTA DE EVOLUÇÃO • 1–120</div><h2>O que fabricar para evoluir</h2><p>Escolha profissão e meta. O Atlas calcula os crafts e todos os ingredientes das etapas com dados disponíveis. Não é necessário informar XP nem quantidade de fabricação.</p><small>'+(data?fmt(officialCount)+' receitas oficiais no catálogo':'Carregando catálogo…')+'</small></div><div class="pj-body"><div class="pj-picker-label">1. Profissão</div><div class="pj-visual-grid">'+Object.entries(names).map(([k,n])=>visualPick(k,n,k===job,'job')).join('')+'</div><div class="pj-picker-label">2. Especialização de rank S</div><div class="pj-visual-grid two">'+specs[job].map(([k,n])=>visualPick(k,n,k===spec,'spec')).join('')+'</div>'+(!data?'<p>Carregando receitas oficiais…</p>':routeMarkup()+'<div class="pj-picker-label">3. Consulte um nível individual</div><div class="pj-ranks">'+['E','D','C','B','A','S'].map((x,i)=>'<button type="button" data-pj-level="'+Math.max(1,i*20)+'" class="'+(group===x?'active':'')+'"><b>'+x+'</b><small>'+Math.max(1,i*20)+'–'+(i+1)*20+'</small></button>').join('')+'</div><div class="pj-levels">'+levels.map(x=>'<button type="button" data-pj-level="'+x+'" class="'+(x===lv?'active':'')+(routeFor(x,x+1).pieces.length?' done':'')+'">'+x+'</button>').join('')+'</div><h3>Skill '+lv+' → '+(lv+1)+'</h3>'+levelMarkup(lv)+'<details class="guide-fold"><summary>Onde coletar os recursos da profissão</summary>'+rankSources()+'</details><details class="guide-fold"><summary>Catálogo de receitas elegíveis ('+recipes(lv).length+')</summary><div class="pj-gallery">'+recipes(lv).map(x=>'<article class="pj-visual-pick">'+image(x.result_item_id)+'<b>'+escp(item(x.result_item_id).name)+'</b><small>Skill '+x.skill_required+'</small></article>').join('')+'</div></details>')+'</div>';
}
function load(){if(data||loading)return;loading=true;atlasData('profession-recipes.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{data=d;draw()}).catch(()=>{if(root())root().innerHTML='<div class="atlas-note">Catálogo de receitas indisponível. A sincronização automática preserva a última versão válida.</div>'}).finally(()=>loading=false)}
function mount(){let r=root();if(!r)return;let hash=location.hash.slice(1);let j=routes[hash];if(j&&job!==j){job=j;spec=specs[job][0][0];lv=1;start=1;goal=120}draw();load()}
const orig=render;render=function(){orig();let hash=location.hash.slice(1);if(routes[hash]){let page=document.getElementById('page');page.insertAdjacentHTML('afterbegin','<section class="profession-journey" id="profession-journey"></section>');mount()}else if(hash==='professions'){document.getElementById('page').insertAdjacentHTML('afterbegin','<section class="atlas-section"><h2>Planeje do nível 1 ao 120</h2><p>Abra a profissão para consultar receitas, ingredientes e origem dos recursos por nível.</p></section>');for(let card of document.querySelectorAll('.job-grid a.job-card')){let j=routes[card.getAttribute('href').slice(1)];if(!j)continue;let banner=card.querySelector('.job-banner');if(banner){banner.dataset.atlasFallback=visualIcons[j];banner.referrerPolicy='no-referrer'} let body=card.querySelector('div:not(.profession-art)');if(body){let line=body.querySelector('span');let markup='<div class="profession-specs">'+specs[j].map(([k,n])=>'<span>'+portrait(k,n)+''+escp(n)+'</span>').join('')+'</div>';if(line)line.outerHTML=markup;else body.insertAdjacentHTML('beforeend',markup)}}}};
document.addEventListener('change',e=>{if(!root())return;let t=e.target;if(t.id==='pj-start'){start=Number(t.value);goal=Math.max(start+1,goal);lv=Math.max(1,start);draw()}else if(t.id==='pj-goal'){goal=Number(t.value);draw()}});
document.addEventListener('click',e=>{if(!root())return;let choice=e.target.closest('[data-pj-job],[data-pj-spec]');if(choice){if(choice.dataset.pjJob){job=choice.dataset.pjJob;spec=specs[job][0][0];lv=1;start=1;goal=120}else if(choice.dataset.pjSpec){spec=choice.dataset.pjSpec}draw();return}let b=e.target.closest('[data-pj-level]');if(b){lv=Number(b.dataset.pjLevel);draw()}});
render();
})();