/* Local image cache with exact official URL mapping and explicit missing state. */
(()=>{
'use strict';
const host='wiki.pokexgames.com', placeholder=new URL('./assets/image-unavailable.svg',document.baseURI).href;
let manifest=Object.create(null);
const key=value=>{try{const u=new URL(value,document.baseURI);if(u.hostname!==host)return '';const path=u.pathname.split('/').map(s=>encodeURIComponent(decodeURIComponent(s)).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())).join('/');return u.origin+path+u.search}catch{return ''}};
const localFor=value=>{const k=key(value);const p=k&&(manifest[k]||manifest[value]);return typeof p==='string'&&/^assets\/wiki\/[a-f0-9]+\.(png|gif|webp|jpg|svg|jpeg)$/.test(p)?new URL('./'+p,document.baseURI).href:''};
function prepare(img){if(!(img instanceof HTMLImageElement))return;let raw=img.getAttribute('src');if(!raw)return;let original=img.dataset.atlasOriginal||key(raw);if(!original)return;img.dataset.atlasOriginal=original;img.referrerPolicy='no-referrer';const local=localFor(original);if(local&&img.dataset.atlasLocalTried!==local&&img.src!==local){img.dataset.atlasLocalTried=local;img.classList.remove('atlas-missing-image');img.src=local;return}if(img.complete&&!img.naturalWidth)recover(img)}
function recover(img){if(!(img instanceof HTMLImageElement))return;let original=img.dataset.atlasOriginal||key(img.getAttribute('src'));if(!original)return;img.dataset.atlasOriginal=original;img.referrerPolicy='no-referrer';const local=localFor(original);if(local&&img.dataset.atlasLocalTried!==local){img.dataset.atlasLocalTried=local;img.src=local;return}if(img.dataset.atlasRemoteTried!=='1'){img.dataset.atlasRemoteTried='1';const retry=new URL(original);retry.searchParams.set('atlas_retry','1');img.src=retry.href;return}const fallback=img.dataset.atlasFallback;if(fallback&&img.dataset.atlasFallbackTried!=='1'){img.dataset.atlasFallbackTried='1';img.src=localFor(fallback)||fallback;return}if(img.src!==placeholder){img.classList.add('atlas-missing-image');img.title='Imagem oficial indisponível: '+(img.alt||'referência');img.src=placeholder}}
function scan(root){if(root instanceof HTMLImageElement)prepare(root);else if(root.querySelectorAll)root.querySelectorAll('img').forEach(prepare)}
document.addEventListener('error',e=>recover(e.target),true);
new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1)scan(n)}).observe(document.documentElement,{childList:true,subtree:true});
scan(document);
fetch('./data/wiki-images.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(d=>{manifest=Object.create(null);for(const [u,p] of Object.entries(d.images||{})){const k=key(u);if(k)manifest[k]=p}scan(document)}).catch(()=>{});
})();