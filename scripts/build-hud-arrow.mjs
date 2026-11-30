import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(process.env.HMI_BUILD_PACKAGE||import.meta.url),{build}=require('esbuild');
const root=fileURLToPath(new URL('../docs/adas-hud/',import.meta.url));
await build({entryPoints:{
  'blender-arrow.bundle':path.join(root,'blender-arrow.mjs'),
  'ar-arrow-scene.bundle':path.join(root,'ar-arrow-scene.mjs')
},outdir:root,outExtension:{'.js':'.mjs'},bundle:true,minify:true,format:'esm',target:['chrome110','safari17','firefox115'],nodePaths:[path.resolve(path.dirname(require.resolve('three')),'../..')]});
console.log('Built HUD Blender and AR arrow renderers');
