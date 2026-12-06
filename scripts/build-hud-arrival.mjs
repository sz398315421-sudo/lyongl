import {createRequire} from 'node:module';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const require = createRequire(process.env.HMI_BUILD_PACKAGE || import.meta.url);
const {build} = require('esbuild');
const hud = fileURLToPath(new URL('../docs/adas-hud/', import.meta.url));
const adas = path.resolve(hud, '../adas');
const result = await build({
  entryPoints: {'arrival-scene.bundle': path.join(hud, 'arrival-scene.mjs')},
  outdir: hud,
  outExtension: {'.js': '.mjs'},
  chunkNames: 'arrival-[name]-[hash]',
  bundle: true,
  splitting: true,
  minify: true,
  metafile: true,
  format: 'esm',
  target: ['chrome110', 'safari17', 'firefox115'],
  nodePaths: [path.resolve(path.dirname(require.resolve('three')), '../..')],
  plugins: [{name: 'arrival-adas-assets', setup(builder) {
    builder.onLoad({filter: /\.js$/}, async args => {
      if (!args.path.startsWith(adas + path.sep)) return;
      const relative = path.relative(hud, args.path).replaceAll(path.sep, '/');
      const contents = (await readFile(args.path, 'utf8'))
        .replaceAll('import.meta.url', `new URL(${JSON.stringify(relative)},import.meta.url).href`);
      return {contents, loader: 'js'};
    });
  }}]
});
await Promise.all(Object.keys(result.metafile.outputs).map(async file => {
  const contents = await readFile(file, 'utf8');
  await writeFile(file, contents.replace(/[\t ]+$/gm, ''));
}));
