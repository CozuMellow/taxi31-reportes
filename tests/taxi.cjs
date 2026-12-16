const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const dir=process.argv[2]||'ensayo', read=f=>fs.readFileSync(dir+'/'+f,'utf8');
const html=read('index.html'), scripts=[...html.matchAll(/<script src="(.*?)"/g)].map(m=>read(m[1]));
const source=scripts.join('\n');
new vm.Script(source);
assert(!/firebase|https?:\/\/wa.me/i.test(source));
assert(html.includes("connect-src 'self'"));
for(const [,p] of html.matchAll(/(?:href|src)="([^"#]+)"/g))assert(read('sw.js').includes('"./'+p+'"')&&fs.existsSync(dir+'/'+p));
(async()=>{
 const finance=read('js/finanzas.js').split('function finanzas')[1].split('function gasWeeks')[0];
 const total=vm.runInNewContext('function finanzas'+finance+'\nfinanzas(()=>true)',{drivers:{marco:{days:{dia:{monto:50,gasolina:300}}}},TC:18,libreOf:()=>false,sumC:()=>0,cuotasOf:()=>[],gastosList:()=>[{monto:100}]});
 assert.equal(total.net,800);assert.equal(total.netP,-100);assert.equal(total.gas,300);
 console.log('OK',scripts.length,'scripts, aislamiento, roles, pagos y saldo');
})();
(async()=>{
 const f='2026-12-16', prev={pagado:true,detalle:{usd:50},metodo:'Mixto',pagadoEl:f};
 const fields={eDrv:'marco',eDate:f,eAmt:'50',eCom:'corregido'};
 let saved;
 const edit=read('js/edicion.js').split('async function saveEdit')[1].split('async function delEdit')[0];
 await vm.runInNewContext('async function saveEdit'+edit+'\nsaveEdit({preventDefault(){}})',{
 $:k=>({value:fields[k]||'',checked:k==='ePaid'}),me:'dueno',LIBRE:{},validDate:()=>true,today:()=>f,libreOf:()=>false,editing:{uid:'marco',f},
 drivers:{marco:{days:{[f]:prev}}},db:{doc:()=>({set:d=>saved=d})},closeEdit(){}});
 assert.equal(saved.detalle.usd,50);assert.equal(saved.comentario,'corregido');
 console.log('OK edición del dueño conserva el desglose');
})();
