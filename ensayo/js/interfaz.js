try{const t=localStorage.getItem("taxi31_beta_tema");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;const z=+localStorage.getItem("taxi31_beta_letra");if(z>1&&z<2)document.documentElement.style.zoom=z}catch{}
;
window.__t31=new Promise(r=>window.__t31r=r);window.claude={use:n=>window.__t31.then(x=>x?.[n]??null)};
;
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true})
;
