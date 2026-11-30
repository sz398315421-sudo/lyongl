import {createRequire} from 'node:module';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const require=createRequire(process.env.HMI_BUILD_PACKAGE||import.meta.url),{build}=require('esbuild');
const root=fileURLToPath(new URL('../',import.meta.url)),adas=path.join(root,'docs','adas'),hud=path.join(root,'docs','adas-hud');
await build({entryPoints:[path.join(hud,'scene-stage.mjs')],outfile:path.join(hud,'scene-stage.bundle.mjs'),bundle:true,minify:true,format:'esm',target:['chrome110','safari17','firefox115'],nodePaths:[path.resolve(path.dirname(require.resolve('three')),'../..')],plugins:[{name:'preserve-shared-adas-asset-urls',setup(build){
  build.onLoad({filter:/\.js(?:\?.*)?$/},async args=>{if(!args.path.startsWith(adas+path.sep))return;const relative=path.relative(hud,args.path).replaceAll(path.sep,'/'),source=await readFile(args.path,'utf8');return {contents:source.replaceAll('import.meta.url',`new URL(${JSON.stringify(relative)},import.meta.url).href`),loader:'js',resolveDir:path.dirname(args.path)};});
}}]});
console.log('Built HUD driver-view renderer from shared ADAS World and vehicle modules');
