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
 await p.evaluate(()=>location.hash='professor');await p.waitForSelector('#pj-start',{timeout:30000});
 if(await p.locator('#pj-count,#pj-gain,#pj-save,#ac-xp').count())throw Error('Manual XP inputs still present');
 await p.selectOption('#pj-start','1');await p.selectOption('#pj-goal','20');
 const total=await p.locator('.pj-route-summary').innerText();if(!total.includes('Pure Grass')||!total.includes('19/19'))throw Error('Automatic route missing: '+total);
 await p.locator('[data-pj-level="20"]').first().click();if(await p.locator('#pj-materials .pj-material').count()<1)throw Error('No level materials');
 await p.locator('.pj-visual-grid').first().scrollIntoViewIfNeeded();await p.waitForFunction(()=>Array.from(document.querySelectorAll('.pj-visual-grid:not(.two) img')).length===4&&Array.from(document.querySelectorAll('.pj-visual-grid:not(.two) img')).every(i=>i.complete&&i.naturalWidth>0&&!i.classList.contains('atlas-missing-image')),{},{timeout:45000});
 await p.evaluate(()=>location.hash='aventureiro');await p.waitForSelector('#pj-start');await p.selectOption('#pj-start','80');await p.selectOption('#pj-goal','100');if(!(await p.locator('.pj-route-summary').innerText()).includes('235'))throw Error('Historical adventurer route mismatch');
 await p.evaluate(()=>location.hash='engenheiro');await p.waitForSelector('#pj-start');if(!(await p.locator('.pj-route-summary').innerText()).includes('Sem estimativa confiável'))throw Error('Missing honest uncertainty');
 await p.evaluate(()=>location.hash='planner');await p.waitForSelector('[data-goal="0"]');
 await p.locator('[data-goal="0"]').check();await p.reload();await p.waitForSelector('[data-goal="0"]');if(!await p.locator('[data-goal="0"]').isChecked())throw Error('Checklist persistence failed');
 if(errors.length)throw Error(errors.join('\n'));await p.close();
}
}finally{fs.writeFileSync('test-output/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));await browser.close();}
