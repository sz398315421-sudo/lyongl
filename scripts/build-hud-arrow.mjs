import {createRequire} from 'node:module';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(process.env.HMI_BUILD_PACKAGE||import.meta.url),{build}=require('esbuild');
const root=fileURLToPath(new URL('../docs/adas-hud/',import.meta.url));
const entries = {
  'blender-arrow.bundle':path.join(root,'blender-arrow.mjs'),
  'ar-arrow-scene.bundle':path.join(root,'ar-arrow-scene.mjs')
};
await build({entryPoints:entries,outdir:root,outExtension:{'.js':'.mjs'},bundle:true,minify:true,format:'esm',target:['chrome110','safari17','firefox115'],nodePaths:[path.resolve(path.dirname(require.resolve('three')),'../..')]});
await Promise.all(Object.keys(entries).map(async name => {
  const file = path.join(root, `${name}.mjs`);
  const contents = await readFile(file, 'utf8');
  await writeFile(file, contents.replace(/[\t ]+$/gm, ''));
}));
console.log('Built HUD Blender and AR arrow renderers');
