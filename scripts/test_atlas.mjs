import { chromium } from 'playwright';
import fs from 'node:fs';
const browser=await chromium.launch({headless:true});const report=[];fs.mkdirSync('test-output',{recursive:true});
try{
for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
 const p=await browser.newPage({viewport,deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('http://localhost:8000/',{waitUntil:'domcontentloaded'});await p.waitForSelector('.atlas-cover',{timeout:15000});
 await p.waitForTimeout(1200);
 for(const route of ['home','professions','professor','engenheiro','aventureiro','estilista','hunts','team','catch','runes','stars','gauntlet','planner','guides','quests-atlas','nightmare-atlas','updates']){
  await p.evaluate(x=>location.hash=x,route);await p.waitForTimeout(400);
  const data=await p.evaluate(()=>({content:document.querySelector('#page')?.innerText.length||0,overflow:document.documentElement.scrollWidth>innerWidth+2,external:[...document.querySelectorAll('a[href]')].filter(a=>a.getClientRects().length&&!a.hidden&&new URL(a.href,location.href).origin!==location.origin).length}));
  report.push({viewport:viewport.width,route,...data});
  if(!data.content||data.external||data.overflow)throw Error(JSON.stringify(report.at(-1)));
  if(['home','professions','professor','planner'].includes(route))await p.screenshot({path:'test-output/'+viewport.width+'-'+route+'.png',fullPage:false});
 }
 await p.evaluate(()=>location.hash='professor');await p.waitForSelector('#pj-recipe',{timeout:30000});
 const pictures=await p.locator('.pj-visual-grid img,#pj-materials .pj-material>img,.pj-recipe>img').count();if(pictures<7)throw Error('Missing profession or material image markup');
 await p.locator('.pj-visual-grid').first().scrollIntoViewIfNeeded();await p.waitForFunction(()=>Array.from(document.querySelectorAll('.pj-visual-grid:not(.two) img')).length===4&&Array.from(document.querySelectorAll('.pj-visual-grid:not(.two) img')).every(i=>i.complete&&i.naturalWidth>0&&!i.classList.contains('atlas-missing-image')),{},{timeout:45000});
 await p.locator('.pj-recipe>img').scrollIntoViewIfNeeded();await p.waitForFunction(()=>{const i=document.querySelector('.pj-recipe>img');return i&&i.complete&&i.naturalWidth>0&&!i.classList.contains('atlas-missing-image')},{},{timeout:45000});
await p.selectOption('#pj-job','professor');await p.locator('[data-pj-level="100"]').first().click();await p.selectOption('#pj-spec','academic');await p.waitForSelector('#pj-recipe');await p.fill('#pj-count','3');if(await p.locator('#pj-materials .pj-material').count()<1)throw Error('No materials');await p.locator('#pj-save').click();if(!await p.locator('#pj-total').innerText().then(t=>t.includes('1 níveis registrados')))throw Error('No accumulated profession materials');await p.selectOption('#pj-spec','alchemist');if(!await p.locator('#pj-total').innerText().then(t=>t.includes('Registre os crafts')))throw Error('Specialization plans must be separate');await p.evaluate(()=>{localStorage.removeItem('pxg-profession-level-plan-v1')});
 await p.evaluate(()=>location.hash='planner');await p.waitForSelector('#ac-xp');
 await p.fill('#ac-xp','105');await p.fill('#ac-craft','20');await p.fill('#ac-qty','3');await p.fill('#ac-stock','4');
 if(await p.locator('#ac-count').innerText()!=='6'||await p.locator('#ac-missing').innerText()!=='14')throw Error('Material calculation mismatch');
 await p.locator('[data-goal="0"]').check();await p.reload();await p.waitForSelector('[data-goal="0"]');if(!await p.locator('[data-goal="0"]').isChecked())throw Error('Checklist persistence failed');
 if(errors.length)throw Error(errors.join('\n'));await p.close();
}
}finally{fs.writeFileSync('test-output/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));await browser.close();}
