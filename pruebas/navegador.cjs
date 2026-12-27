const {chromium,devices}=require('playwright');const {spawn}=require('child_process');
// Prueba en un móvil simulado, con Drive, Gemini y Google de mentira. Uso: node pruebas/navegador.cjs
// Deja capturas en la carpeta temporal que imprime. Datos inventados; no toca ninguna cuenta.
const fs=require('fs'),path=require('path'),assert=require('assert');
const S=fs.mkdtempSync(path.join(require('os').tmpdir(),'mis-tickets-')),R=path.join(__dirname,'..'),W=S+'/www/tickets';fs.mkdirSync(W,{recursive:true});
for(const f of fs.readdirSync(R))if(/\.(js|html|png|webmanifest)$/.test(f))fs.copyFileSync(path.join(R,f),W+'/'+f);
fs.writeFileSync(W+'/app.js',fs.readFileSync(W+'/app.js','utf8').replace(/const CLIENTE='[^']*';/,"const CLIENTE='prueba';"));
let srv;(async()=>{
srv=spawn('python3',['-m','http.server','4999'],{cwd:S+'/www',stdio:'ignore',detached:true});await new Promise(r=>setTimeout(r,2500));
const b=await chromium.launch();
const files={};let n=0,ocr='',fail=0,scopes=[],unk=[],CUAD=[];
async function ctxNew(dev,opts={}){
 const c=await b.newContext({...devices[dev],locale:'es-ES',serviceWorkers:'block',...opts});
 await c.route(u=>!u.href.startsWith('http://localhost:4999'),async rt=>{const uj=rt.request().url();if(uj.includes('cdn.jsdelivr.net'))return rt.abort();
  const q=rt.request(),u=new URL(q.url()),m=q.method(),h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
  if(m==='OPTIONS')return rt.fulfill({status:204,headers:h});
  const ok=(x,s=200)=>rt.fulfill({status:s,headers:h,json:x});
  if(u.host==='accounts.google.com')return rt.fulfill({contentType:'text/javascript',body:`window.google={accounts:{oauth2:{hasGrantedAnyScope:()=>true,initTokenClient:o=>({requestAccessToken(){window.__sc=o.scope;setTimeout(()=>o.callback({access_token:'T',expires_in:3600,scope:o.scope}),20)}})}}}`});
  if(u.host==='generativelanguage.googleapis.com'){const body=q.postDataJSON();if(q.headers()['x-goog-api-key']!=='BUENA')return ok({error:{message:'API key not valid'}},400);
    const im=body.contents[0].parts.filter(p=>p.inline_data).length,tx=body.contents[0].parts.at(-1).text;const R=t=>ok({candidates:[{content:{parts:[{text:JSON.stringify(t)}]}}]});if(/cuaderno de gastos/.test(tx))return R(CUAD);if(/Pon categoría/.test(tx))return R(['Regalos y juguetes']);
    return ok({candidates:[{content:{parts:[{text:im?JSON.stringify({tipo:'producto',producto:'Lavadora Bosch Serie 4',etiquetas:['lavadora','ropa'],categoria:'electrodomesticos',tienda:'',fecha:null,total:null,articulos:[],garantiaMeses:36,seguro:true}):'ok, 449 €'}]}}]})}
  if(!u.host.endsWith('www.googleapis.com')){if(!/fonts/.test(u.host))unk.push(u.href);return rt.abort()}
  if(q.headers().authorization!=='Bearer T')return ok({error:{message:'x'}},401);
  const P=u.pathname.replace('/upload','').replace('/drive/v3','');
  if(P==='/about')return ok({user:{emailAddress:'a@b.c'}});
  if(P==='/files/generateIds')return ok({ids:Array.from({length:+u.searchParams.get('count')},()=>'gen'+(++n))});
  if(P==='/files'&&m==='GET'){const s=u.searchParams.get('q');let l=Object.values(files).filter(f=>!f.trashed);let x;
    if(x=/'([^']+)' in parents/.exec(s))l=l.filter(f=>f.parents?.includes(x[1]));if(x=/mimeType = '([^']+)'/.exec(s))l=l.filter(f=>f.mimeType===x[1]);if(x=/value='(\w+)'/.exec(s))l=l.filter(f=>f.appProperties?.tickets===x[1]);return ok({files:l.map(({id,name})=>({id,name}))})}
  if(P==='/files'&&m==='POST'){let meta,data=q.postDataBuffer();const ct=q.headers()['content-type'];
    if(ct.startsWith('multipart')){const t=data.toString('latin1'),bd='--'+ct.split('boundary=')[1],p=t.split(bd);meta=JSON.parse(Buffer.from(p[1].split('\r\n\r\n')[1],'latin1').toString());data=Buffer.from(p[2].slice(p[2].indexOf('\r\n\r\n')+4,-2),'latin1')}else{meta=JSON.parse(data);data=null}
    if(fail&&meta.appProperties?.tickets==='ticket'){fail--;return ok({error:{message:'boom'}},500)}
    const id=meta.id||'f'+(++n);if(files[id])return ok({error:{message:'exists'}},409);files[id]={parents:meta.parents||['root'],...meta,id,data};return ok({id,name:meta.name})}
  const id=P.split('/')[2],f=files[id];if(!f)return ok({error:{message:'File not found'}},404);
  if(P.endsWith('/export'))return rt.fulfill({headers:h,contentType:'text/plain; charset=utf-8',body:ocr});
  if(m==='DELETE'){delete files[id];return rt.fulfill({status:204,headers:h})}
  if(m==='PATCH'){if(u.pathname.startsWith('/upload'))f.data=q.postDataBuffer();else{Object.assign(f,q.postDataJSON());if(u.searchParams.get('addParents'))f.parents=[u.searchParams.get('addParents')]}return ok({id})}
  if(u.searchParams.get('alt'))return rt.fulfill({headers:h,contentType:'application/json',body:f.data});
  return ok({...f,data:undefined,capabilities:{canAddChildren:true}})});
 const p=await c.newPage();p.setDefaultTimeout(4000);p.on('pageerror',e=>console.log('PAGEERROR',e.message));p.on('console',m=>m.type()==='error'&&!/ERR_FAILED|status of/.test(m.text())&&console.log('CON',m.text()));p.on('dialog',d=>d.accept());return p}
const ruta=f=>{let o=[],x=f;while(x){o.unshift(x.name);x=files[x.parents?.[0]]}return o.join(' / ')};
const lista=()=>Object.values(files).filter(f=>f.appProperties?.tickets==='ticket').map(f=>(f.trashed?'[papelera] ':'')+ruta(f));
const U='http://localhost:4999/tickets/',img=S+'/ico.png';
{const x=await b.newPage({viewport:{width:300,height:400}});await x.setContent('<body style="background:#eee;font:20px monospace">MEDIAMARKT<br>LAVADORA 449,00');await x.screenshot({path:img});await x.pdf({path:S+'/x.pdf'}).catch(()=>{});await x.close()}


var p=await ctxNew('Pixel 7',{timezoneId:'Europe/Madrid'});await p.clock.install({time:new Date('2026-12-23T10:00:00')});p.on('pageerror',e=>console.log('PAGEERROR',e.message));
const idx=()=>JSON.parse(files[Object.keys(files).find(k=>files[k].appProperties?.tickets==='indice')].data);
const ver=()=>idx().tickets.map(t=>[t.fecha,t.producto,t.total,t.categoria,t.origen||'ticket'].join('|'));
const w=n=>p.waitForTimeout(n),tx=async q=>(await p.innerText(q)).replace(/\n+/g,' | '),tab=async n=>{await p.click(`nav a:nth-child(${n})`);await w(150)},B=t=>`button:text-is("${t}")`;
await p.goto(U);await w(300);await p.click('#bentrar');await w(300);

const ap=async t=>{await tab(1);await p.fill('#gasto',t);await p.click('#bgasto');await w(400);await tab(3);await p.clock.runFor(6000)},sh=n=>p.screenshot({path:S+'/c'+n+'.png'});



const v2=()=>[...idx().tickets.map(t=>`${t.fecha} ${t.producto} ${t.total}${t.fijo?' F':''}${t.noFijo?' NO':''}`),...(idx().movs||[]).map(t=>`${t.fecha} ${t.concepto} ${t.total}${t.fijo?' F':''}`)].sort();
const dia=async(f,dark)=>{await p.close();p=await ctxNew('Pixel 7',{timezoneId:'Europe/Madrid'});p.on('pageerror',e=>console.log('PAGEERROR',e.message));await p.clock.install({time:new Date(f+'T10:00:00')});await p.goto(U);await w(300);await p.click('#bentrar');await w(600)};
await ap('nómina 1800\nalquiler 700 3/12\nnetflix 12,99 9/12\nluz 45,30 20/12\ninversión 100 5/12\nMercadona 60\nspotify 11,99 9/12');console.log('dic',v2());
await tab(2);await p.click('.li:visible:has-text("Spotify")');console.log('marcado',await p.isChecked('#d-fijo'));await p.uncheck('#d-fijo');await p.click('#dok');await w(400);
await tab(3);await p.clock.runFor(6000);await p.click(B('Añadir ahorro')).catch(async()=>{await p.click('.b-ahorro summary');await p.click(B('Añadir ahorro'))});console.log('ahorro',await p.isChecked('#v-fijo'));await p.selectOption('#v-clase','inversion');console.log('inv',await p.isChecked('#v-fijo'));await p.click('#v-cerrar');
await dia('2027-01-10');console.log('ene',v2().filter(x=>/^2027/.test(x)));await tab(3);await p.click('.b-fijo summary');await w(100);console.log((await tx('.pp')),'||',await tx('#gqueda'));await p.locator('.b-fijo').scrollIntoViewIfNeeded();await p.screenshot({path:S+'/e1.png'});
await p.locator('h2:text-is("Se repite cada mes")').scrollIntoViewIfNeeded();await p.evaluate(()=>{const m=document.querySelector('main');m.scrollTop=m.scrollHeight});await w(100);await p.screenshot({path:S+'/e2.png'});
await p.click('.pf.prev');console.log('previsto abre',await p.inputValue('#d-producto'),await p.isChecked('#d-fijo'));await p.click('#dcerrar');
await ap('luz 52,10');await p.clock.runFor(6000);console.log('luz real',v2().filter(x=>/Luz/.test(x)));
await dia('2027-02-25');assert(v2().includes('2027-02-20 Luz 52.1'));console.log('feb',v2().filter(x=>/^2027-02/.test(x)));
await tab(3);await p.click('.b-inversion summary');await p.click('.b-inversion .pf');await p.screenshot({path:S+'/e3.png'});await p.uncheck('#v-fijo');await p.click('#v-ok');await w(400);
await tab(3);await p.click('.li:visible:has-text("Netflix")');console.log('abre',await p.inputValue('#d-fecha'));await p.fill('#d-total','15,99');await p.click('#dok');await w(400);await dia('2027-03-25');assert.deepEqual(v2().filter(x=>/^2027-03/.test(x)),['2027-03-03 Alquiler 700','2027-03-09 Netflix 15.99','2027-03-20 Luz 52.1']);console.log('mar',v2().filter(x=>/^2027-03/.test(x)));
await p.setViewportSize({width:320,height:700});await tab(3);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);assert.deepEqual(unk,[]);console.log('BIEN. Capturas en',S);
await b.close();process.kill(-srv.pid)})().catch(e=>{console.log(String(e).slice(0,800));try{process.kill(-srv.pid)}catch{}process.exit(1)})
