// Adaptador local de demostración. Los roles simulan permisos, no autentican.
(() => {
 const key='t31.ensayo.v1', owner=location.search!=='?chofer';
 const initial={'reportes/marco':{}};
 let data;
 try { data=JSON.parse(sessionStorage.getItem(key)) || initial; }
 catch { $('status').textContent='Permite el almacenamiento de sesión para usar el ensayo.'; return; }
 $('rol').textContent=owner?'Probar como chofer':'Volver al panel';
 $('rol').onclick=()=>location.replace(owner?'?chofer':'./');
 $('limpiar').onclick=()=>{
   if(confirm('¿Borrar solo los datos de ensayo de esta pestaña?')){
     sessionStorage.removeItem(key); location.replace('./');
   }
 };
 const subs=new Set(), meta={fromCache:false};
 function check(p,op='read',v={}){
   if(owner)return;
   if(op==='read' && (/^ajustes\/(cuotas|minimo|cambio|pago)$/.test(p) ||
      /^reportes\/marco(\/(dias|fotos|cuotas|avisos)(\/[\w-]+)?)?$/.test(p)))return;
   if(op==='set' && p==='reportes/marco' && Object.keys(v).every(k=>['ultimo','actualizado'].includes(k)))return;
   const [,kind]=p.match(/^reportes\/marco\/(dias|fotos|cuotas|avisos)\/[\w-]+$/)||[];
   if(kind==='dias' && !data[p]?.pagado){
     if(op==='delete' && data[p]?.libre)return;
     if(op==='set' && !v.pagado && !v.pagadoEl && !v.metodo && !v.detalle &&
       (!v.leido || data[p]?.leido) && (!data[p] || data[p].revisado!==false || !v.revisado))return;
   }
   if(op==='set' && !data[p] && (kind==='fotos'||kind==='avisos'&&!v.estado||kind==='cuotas'&&!v.visto&&!v.descontada))return;
   throw Error('Acción reservada al dueño');
 }
 function snapshot(p,col){
   check(p);
   if(col){
     const docs=Object.keys(data).filter(k=>k.slice(0,k.lastIndexOf('/'))===p).map(k=>snapshot(k,false));
     return {docs,size:docs.length,empty:!docs.length,metadata:meta};
   }
   const value=structuredClone(data[p]);
   return {id:p.split('/').pop(),exists:value!==undefined,data:()=>value,metadata:meta};
 }
 function listen(p,col){
   return (next,error)=>{
     const sub={p,send(){
       let value;
       try{value=snapshot(p,col)}catch(e){error?.(e);return}
       next(value);
     }};
     subs.add(sub);queueMicrotask(()=>{if(subs.has(sub))sub.send()});
     return ()=>subs.delete(sub);
   };
 }
 async function write(p,op,v){
   check(p,op,v);
   const updated={...data};
   if(op==='delete')delete updated[p];
   else updated[p]=structuredClone(op==='update'?{...data[p],...v}:v);
   try{sessionStorage.setItem(key,JSON.stringify(updated))}
   catch(e){alert('No se pudo guardar. Revisa el espacio de la pestaña o prueba con menos fotos.');throw e}
   data=updated;
   for(const s of subs)if(s.p===p||s.p===p.slice(0,p.lastIndexOf('/')))queueMicrotask(s.send);
 }
 const doc=p=>({id:p.split('/').pop(),path:p,get:async()=>snapshot(p,false),
   set:v=>write(p,'set',v),update:v=>write(p,'update',v),delete:()=>write(p,'delete'),
   onSnapshot:listen(p,false),collection:k=>collection(p+'/'+k)});
 const collection=p=>({path:p,doc:id=>doc(p+'/'+(id||crypto.randomUUID())),
   add:async v=>{const ref=doc(p+'/'+crypto.randomUUID());await ref.set(v);return ref},
   onSnapshot:listen(p,true)});
 const profile=id=>({id,name:id==='marco'?'Marco':'Fernando'});
 const id=owner?'dueno':'marco';
 window.__t31r({db:{doc,collection},user:{id:async()=>id,isOwner:async()=>owner,
   canEdit:async()=>owner,can:async()=>owner,me:async()=>profile(id),
   profiles:async ids=>Object.fromEntries(ids.map(i=>[i,profile(i)]))}});
})();
