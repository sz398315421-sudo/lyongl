import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../docs/adas-hud/',import.meta.url)),folder=path.join(root,'assets','icons');
const revision='v4.6.0',base=`https://raw.githubusercontent.com/Remix-Design/RemixIcon/${revision}/`;
const sources={turnLeft:'Arrows/corner-up-left-line',turnRight:'Arrows/corner-up-right-line',straight:'Arrows/arrow-up-line',uturn:'Arrows/arrow-turn-back-line',assist:'Map/steering-2-line',route:'Map/route-line',car:'Map/car-line',music:'Media/music-2-line',warning:'System/alert-line',download:'System/download-2-line',expand:'Media/fullscreen-line',undo:'Arrows/arrow-go-back-line',redo:'Arrows/arrow-go-forward-line',edit:'Design/edit-line',play:'Media/play-line',pause:'Media/pause-line'};
await mkdir(folder,{recursive:true});
const data={},manifest=[];
await Promise.all(Object.entries(sources).map(async([name,source])=>{
  const url=`${base}icons/${source}.svg`,response=await fetch(url);if(!response.ok)throw Error(`${response.status}: ${url}`);
  const svg=await response.text();if(/<(?:script|foreignObject|image|use)\b/i.test(svg))throw Error('Expected a standalone path icon');
  const body=svg.match(/<svg\b[^>]*>([\s\S]*?)<\/svg>/)?.[1];if(!body)throw Error('Invalid SVG: '+name);
  data[name]=body;manifest.push({name,source:source.split('/').at(-1),url});await writeFile(path.join(folder,name+'.svg'),svg);
}));
const license=await fetch(base+'License');if(!license.ok)throw Error('License could not be loaded');await writeFile(path.join(folder,'LICENSE.txt'),await license.text());
await writeFile(path.join(folder,'manifest.json'),JSON.stringify({family:'Remix Icon',revision,iconfont:'https://www.iconfont.cn/collections/detail?cid=34056',upstream:'https://github.com/Remix-Design/RemixIcon/tree/v4.6.0',icons:manifest.sort((a,b)=>a.name.localeCompare(b.name))},null,2));
await writeFile(path.join(root,'icons.mjs'),`// Remix Icon ${revision}; Apache-2.0. See assets/icons/LICENSE.txt and manifest.json.\nconst glyphs=${JSON.stringify(data,null,2)};\nexport const iconNames=Object.keys(glyphs);\nexport function hudIcon(name,x,y,size=24,color='currentColor',rotation=0){const body=glyphs[name];if(!body)return '';return \`<g data-icon="remix-\${name}" transform="translate(\${x} \${y}) rotate(\${rotation}) scale(\${size/24}) translate(-12 -12)" fill="\${color}" color="\${color}">\${body}</g>\`;}\nexport function uiIcon(name,size=18){return \`<svg width="\${size}" height="\${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">\${hudIcon(name,12,12,24)}</svg>\`;}\n`);
console.log(`Prepared ${Object.keys(data).length} locally bundled Remix Icon glyphs from the public upstream source`);
