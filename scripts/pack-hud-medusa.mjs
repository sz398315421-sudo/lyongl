import {createRequire} from 'node:module';
import {mkdir, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {medusaPresets} from '../docs/adas-hud/ar-medusa-motion.mjs';

const require = createRequire(process.env.HMI_BUILD_PACKAGE || import.meta.url);
const sharp = require('sharp');
const frames = path.resolve(process.argv[2] ?? '.qa/hud-medusa/frames');
const variant = process.argv[3] ?? 'swim';
const baked = Object.hasOwn(medusaPresets, variant);
if (variant !== 'swim' && !baked) throw Error(`Unknown Medusa scene: ${variant}`);
const output = fileURLToPath(new URL('../docs/adas-hud/assets/ar-medusa/', import.meta.url));
const files = (await readdir(frames)).filter(file => /^swim-\d{4}\.png$/.test(file)).sort();
const fps = baked ? 60 : 24;
const frameCount = baked ? Math.round(fps * medusaPresets[variant].durationMs / 1000) : fps * 5;
if (files.length !== frameCount || files.some((file, index) => Number(file.slice(5, 9)) !== index + 1)) {
  throw Error(`Expected ${frameCount} consecutive Blender frames starting at swim-0001.png.`);
}

// Crop only transparent margins and retain each tile's original position in the
// camera frame. This keeps the 60 fps sequence small enough for desktop and mobile.
async function measureTile(file) {
  const {data, info} = await sharp(path.join(frames, file)).ensureAlpha().raw().toBuffer({resolveWithObject: true});
  const {width, height} = info;
  let left = width, right = 0, top = height, bottom = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixel = (y * width + x) * 4;
      if (data[pixel + 3] < 5 || data[pixel + 1] < 10) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (left > right) throw Error(`No visible art in ${file}.`);
  const pad = 14;
  left = Math.max(0, left - pad);
  top = Math.max(0, top - pad);
  return [left, top, Math.min(width, right + pad + 1) - left, Math.min(height, bottom + pad + 1) - top];
}

const bounds = [];
if (baked) {
  for (let first = 0; first < files.length; first += 20) {
    bounds.push(...await Promise.all(files.slice(first, first + 20).map(measureTile)));
  }
}
const source = await sharp(path.join(frames, files[0])).metadata();
const width = baked ? Math.max(...bounds.map(frame => frame[2])) : 360;
const height = baked ? Math.max(...bounds.map(frame => frame[3])) : Math.round(source.height * width / source.width);
const columns = baked ? Math.floor(1800 / width) : 5;
const rows = baked ? Math.floor(1900 / height) : 4;
const sheetSize = columns * rows;
const sheets = [];
await mkdir(output, {recursive: true});
for (let first = 0; first < files.length; first += sheetSize) {
  const tiles = await Promise.all(files.slice(first, first + sheetSize).map(async (file, index) => {
    const image = sharp(path.join(frames, file));
    if (baked) {
      const [left, top, width, height] = bounds[first + index];
      image.extract({left, top, width, height});
    } else image.resize({width});
    return {input: await image.png().toBuffer(), left: (index % columns) * width, top: Math.floor(index / columns) * height};
  }));
  const name = `${variant}-${sheets.length + 1}.webp`;
  await sharp({create: {width: width * columns, height: height * Math.ceil(tiles.length / columns), channels: 4, background: '#0000'}})
    .composite(tiles).webp({quality: 90, alphaQuality: 96, effort: 5}).toFile(path.join(output, name));
  sheets.push(name);
}
const manifest = {width, height, fps, frameCount, columns, rows, sheets};
if (baked) Object.assign(manifest, {sourceWidth: source.width, sourceHeight: source.height, bounds});
await writeFile(path.join(output, `${variant}.json`), JSON.stringify(manifest) + '\n');
