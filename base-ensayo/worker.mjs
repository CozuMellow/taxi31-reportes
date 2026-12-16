const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const deny=()=>json({error:'Sin permiso'},403);
const validObject=v=>v&&typeof v==='object'&&!Array.isArray(v);
const isImage=k=>APP==='taxi'?/^(privado\/gf_|reportes\/marco\/fotos\/)/.test(k):APP==='tours'&&k.startsWith('foto:');
async function api(req,env,url){
 const user=req.headers.get('oai-authenticated-user-id');
 if(!user)return json({},401);
 if(!['GET','POST'].includes(req.method)||req.headers.get('X-Ensayo')!==APP)return deny();
 if(req.method==='POST'&&(req.headers.get('Origin')!==url.origin||req.headers.get('content-type')!=='application/json'))return deny();
 // Solo el titular del sitio puede abrir el simulador. La vista chofer reduce sus permisos.
 if(APP==='taxi'&&!await titular(req))return deny();
 const driver=APP==='taxi'&&url.searchParams.get('vista')==='chofer';
 const row=await env.DB.prepare('SELECT revision,contenido FROM ensayo WHERE usuario=?').bind(user).first();
 const rev=row?.revision||0;
 const data=Object.assign(Object.create(null),row?JSON.parse(row.contenido):APP==='taxi'?{'reportes/marco':{}}:{});
 if(req.method==='GET'){
   const photo=url.searchParams.get('foto');
   if(photo){
     if(!isImage(photo)||!data[photo]?.archivo||(driver&&photo.startsWith('privado/')))return deny();
     const r=await env.BUCKET.get(data[photo].archivo);
     return r?json({img:await r.text()}):json({},404);
   }
   const values=Object.create(null);
   for(const [k,v] of Object.entries(data)){
     if(driver&&!/^(reportes\/marco(\/|$)|ajustes\/(cuotas|minimo|cambio|pago)$)/.test(k))continue;
     values[k]=isImage(k)?{foto:true}:v;
   }
   return json({rev,values});
 }
 const raw=await req.text();
 if(raw.length>2000000)return json({},413);
 let body;
 try{body=JSON.parse(raw)}catch{return json({},400)}
 if(!validObject(body)||body.rev!==rev)return json({error:'Actualiza para leer cambios recientes'},409);
 const old=[],pending=[];
 if(body.reset===true&&APP==='taxi'&&!driver){
   for(const k of Object.keys(data)){if(isImage(k))old.push(data[k].archivo);delete data[k]}
   data['reportes/marco']={};
 }else{
   if(!Array.isArray(body.ops)||!body.ops.length||body.ops.length>200)return deny();
   for(const {k,op,v} of body.ops){
     if(typeof k!=='string'||k.length>220||!['set','delete','update'].includes(op)||!allowed(k,op,v,data[k],driver))return deny();
     if(isImage(k)){
       if(data[k]?.archivo)old.push(data[k].archivo);
       if(op==='delete'){delete data[k];continue}
       const img=APP==='taxi'?v?.img:v;
       if(typeof img!=='string'||!/^data:image\/(webp|jpeg|png);base64,[a-zA-Z0-9+/]+=*$/.test(img))return deny();
       const archivo=crypto.randomUUID();
       pending.push({archivo,img});data[k]={archivo};
     }else if(op==='delete')delete data[k];
     else if(op==='update'){
       if(!data[k]||!validObject(v))return deny();
       data[k]={...data[k],...v};
     }else data[k]=v;
   }
 }
 const content=JSON.stringify(data);
 if(new TextEncoder().encode(content).length>1500000)return json({},413);
 for(const {archivo,img} of pending)await env.BUCKET.put(archivo,img);
 const saved=await env.DB.prepare('INSERT INTO ensayo (usuario,revision,contenido) VALUES (?,?,?) ON CONFLICT(usuario) DO UPDATE SET revision=excluded.revision, contenido=excluded.contenido WHERE ensayo.revision=?').bind(user,rev+1,content,rev).run();
 if(!saved.meta.changes){
   if(pending.length)await env.BUCKET.delete(pending.map(p=>p.archivo));
   return json({},409);
 }
 if(old.length)await env.BUCKET.delete(old).catch(()=>{});
 return json({rev:rev+1});
}
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(url.pathname==='/api/ensayo'){
   try{return await api(req,env,url)}catch{return json({error:'No se pudo confirmar la operación'},503)}
 }
 const asset=files[url.pathname==='/'?'/index.html':url.pathname];
 if(!asset||!['GET','HEAD'].includes(req.method))return new Response('No disponible',{status:404});
 const [type,encoded]=asset;
 return new Response(req.method==='HEAD'?null:Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),{headers:{'Content-Type':type,'Cache-Control':'private, no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
}};
const APP='taxi';
const OWNER_HASH='0000000000000000000000000000000000000000000000000000000000000000';
async function titular(req){
 const email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
 if(!email)return false;
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email));
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')===OWNER_HASH;
}
const monto=n=>Number.isFinite(n)&&n>=0&&n<=10000000;
function allowed(k,op,v,prev,driver){
 if(!/^(privado\/(gastos|gf_[\w-]+)|ajustes\/(pago|cuotas|minimo|cambio)|reportes\/marco(\/(dias|cuotas|avisos|fotos)\/[\w-]+)?)$/.test(k))return false;
 if(op!=='delete'&&!validObject(v))return false;
 if(!driver)return true;
 if(!k.startsWith('reportes/marco'))return false;
 if(k==='reportes/marco')return op==='set'&&Object.keys(v).every(field=>['ultimo','actualizado'].includes(field));
 const [,uid,kind,id]=k.split('/');
 if(op==='delete')return kind==='dias'&&!!prev?.libre&&!prev.pagado;
 if(op!=='set'||uid!=='marco')return false;
 if(kind==='fotos')return !prev;
 if(v.por!=='marco'||!monto(v.monto)||!/^\d{4}-\d{2}-\d{2}$/.test(v.fecha))return false;
 if(kind==='cuotas')return !prev&&['semanal','defuncion'].includes(v.tipo)&&!v.descontada&&!v.descontadaEl&&!v.visto;
 if(kind==='avisos')return !prev&&!v.estado&&!v.confirmado&&monto(v.pesos);
 if(kind!=='dias'||v.fecha!==id||!monto(v.gasolina)||!monto(v.pesos)||prev?.pagado||
    v.pagado!==false||v.metodo!=null||v.pagadoEl!=null||v.detalle!=null||
    v.leido&&!prev?.leido||prev?.revisado===false&&v.revisado)return false;
 if(v.libre&&(!['descanso','incapacidad','otro'].includes(v.libre)||v.monto||v.pesos||(prev&&!prev.libre)))return false;
 if(prev&&!v.libre)v.revisado=false;
 return true;
}
