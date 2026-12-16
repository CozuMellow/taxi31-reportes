// Empaquetar solo el cliente de ensayo. No incluir el repositorio ni las pruebas.
const fs=require('node:fs'),path=require('node:path');
const mime={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',css:'text/css; charset=utf-8',webmanifest:'application/manifest+json',json:'application/json',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',ico:'image/x-icon',woff2:'font/woff2',mp3:'audio/mpeg'};
const files={};
for(const name of fs.readdirSync('public',{recursive:true})){
 const file=path.join('public',name);
 if(!fs.statSync(file).isFile())continue;
 const type=mime[name.split('.').pop()];
 if(!type)throw Error(name);
 files['/'+name]=[type,fs.readFileSync(file,'base64')];
}
fs.mkdirSync('dist/server',{recursive:true});
fs.writeFileSync('dist/server/index.js',fs.readFileSync('worker.mjs','utf8')+'\nconst files='+JSON.stringify(files)+';\n');
