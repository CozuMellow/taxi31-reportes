// Solo la cuenta titular puede ejecutar las dos vistas de este ensayo.
(async () => {
 const owner=!new URLSearchParams(location.search).has('chofer');
 const url='/api/ensayo?vista='+(owner?'panel':'chofer');
 async function request(body,extra=''){
   const r=await fetch(url+extra,{method:body?'POST':'GET',headers:{'X-Ensayo':'taxi','Content-Type':'application/json'},cache:'no-store',redirect:'error',body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
   if(!r.ok){
     const msg=r.status===409?'Hay cambios más recientes. Recarga antes de continuar.':r.status===403?'Acción no permitida en esta vista.':r.status===413?'Se alcanzó el límite de datos del ensayo.':'No se pudo confirmar la operación. Recarga para comprobar el estado.';
     throw Error(msg);
   }
   return r.json();
 }
 let data,rev;
 try{({values:data,rev}=await request())}
 catch(e){$('status').textContent='No se pudo abrir la base de ensayo. Comprueba tu conexión y la sesión del titular. Recarga para continuar.';return}
 $('rol').textContent=owner?'Probar como chofer':'Volver al panel';
 $('rol').onclick=()=>location.replace(owner?'?chofer':'./');
 $('limpiar').hidden=!owner;
 $('limpiar').onclick=async()=>{
   if(owner&&confirm('¿Borrar todos los registros ficticios de Taxi 31 en la nube de ensayo? Esto también afecta a tus demás dispositivos.')){
     try{await request({rev,reset:true});location.replace('./')}catch(e){alert(e.message)}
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
 let queue=Promise.resolve();
 function batch(ops){
   const run=async()=>{
     for(const {k,op,v} of ops)check(k,op,v);
     const result=await request({rev,ops});
     rev=result.rev;
     const events=new Set();
     for(const {k,op,v} of ops){
       if(op==='delete')delete data[k];
       else data[k]=structuredClone(op==='update'?{...data[k],...v}:v);
       for(const s of subs)if(s.p===k||s.p===k.slice(0,k.lastIndexOf('/')))events.add(s);
     }
     for(const sub of events)queueMicrotask(sub.send);
   };
   const action=queue.then(run);
   queue=action.catch(e=>alert(e.message));
   return action;
 }
 const write=(k,op,v)=>batch([{k,op,v}]);
 async function readDoc(p){
   const ref=snapshot(p,false);
   if(!ref.exists||ref.data()?.img||!(p.startsWith('privado/gf_')||p.includes('/fotos/')))return ref;
   const photo=await request(undefined,'&foto='+encodeURIComponent(p));
   return {...ref,data:()=>photo};
 }
 const doc=p=>({id:p.split('/').pop(),path:p,get:()=>readDoc(p),
   set:v=>write(p,'set',v),update:v=>write(p,'update',v),delete:()=>write(p,'delete'),
   onSnapshot:listen(p,false),collection:k=>collection(p+'/'+k)});
 const collection=p=>({path:p,doc:id=>doc(p+'/'+(id||crypto.randomUUID())),
   add:async v=>{const ref=doc(p+'/'+crypto.randomUUID());await ref.set(v);return ref},
   onSnapshot:listen(p,true)});
 const profile=id=>({id,name:id==='marco'?'Marco':'Fernando'});
 const id=owner?'dueno':'marco';
 window.__t31r({db:{doc,collection,batch},user:{id:async()=>id,isOwner:async()=>owner,
   canEdit:async()=>owner,can:async()=>owner,me:async()=>profile(id),
   profiles:async ids=>Object.fromEntries(ids.map(i=>[i,profile(i)]))}});
})();
