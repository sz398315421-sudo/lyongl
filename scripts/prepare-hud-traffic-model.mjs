import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {gunzipSync, gzipSync} from 'node:zlib';

const require = createRequire(process.env.HMI_BUILD_PACKAGE || import.meta.url);
const {Document, NodeIO} = require('@gltf-transform/core');
const {ALL_EXTENSIONS} = require('@gltf-transform/extensions');
const {meshopt} = require('@gltf-transform/functions');
const {MeshoptEncoder, MeshoptSimplifier} = require('meshoptimizer');
const {Color} = require('three');

const input = process.argv[2];
if (!input) throw new Error('Pass the DriveScene Studio traffic-model-y.json.gz file.');
const source = await readFile(input);
const digest = createHash('sha256').update(source).digest('hex');
if (digest !== 'c2c93170736ef6ecf2acf1549696d43b857706c913f0f5bcef67fd5ce56a2f66') {
 throw new Error('Unexpected DriveScene Studio traffic model revision.');
}
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);

const {parts} = JSON.parse(gunzipSync(source));
const palette = {paint:'#9ba7b2',window:'#6b7b88',trim:'#8795a0',rim:'#83909c',rubber:'#4c545e'};
const positions = [], normals = [], colors = [], indices = [];
const fasciaStart = 1.68;

for (const part of parts) {
 const {position, normal} = part.attributes;
 const vertices = [], directions = [], welded = new Map();
 const sourceToWelded = new Uint32Array(position.length / 3);
 for (let index = 0; index < position.length; index += 3) {
  const point = position.slice(index, index + 3);
  const direction = normal.slice(index, index + 3);
  const key = [...point.map(value => Math.round(value * 100000)), ...direction.map(value => Math.round(value * 16))].join(',');
  let id = welded.get(key);
  if (id === undefined) {
   id = vertices.length / 3;
   vertices.push(...point);
   directions.push(...direction);
   welded.set(key, id);
  }
  sourceToWelded[index / 3] = id;
 }
 const sourceIndices = Uint32Array.from(part.indices, index => sourceToWelded[index]);
 const vertices32 = Float32Array.from(vertices), directions32 = Float32Array.from(directions);
 // The hatch and bumper are separate surfaces. Lock their vertices so
 // simplification cannot bridge the contours or smear the surface normals.
 const lockFascia = part.role === 'paint' || part.role === 'trim';
 const locked = lockFascia
  ? Uint8Array.from({length:vertices32.length / 3}, (_, index) => Number(Math.abs(vertices32[index * 3 + 2]) >= fasciaStart))
  : null;
 const budget = Math.floor(sourceIndices.length * .14 / 3) * 3;
 const [simplified] = MeshoptSimplifier.simplifyWithAttributes(
  sourceIndices, vertices32, 3, directions32, 3, [.34,.34,.34], locked, budget, .013, ['ErrorAbsolute']
 );
 const tint = new Color(palette[part.role]);
 const remapped = new Map();
 for (const vertex of simplified) {
  if (!remapped.has(vertex)) {
   remapped.set(vertex, positions.length / 3);
   positions.push(...vertices32.subarray(vertex * 3, vertex * 3 + 3));
   normals.push(...directions32.subarray(vertex * 3, vertex * 3 + 3));
   colors.push(tint.r, tint.g, tint.b);
  }
  indices.push(remapped.get(vertex));
 }
}

const document = new Document(), buffer = document.createBuffer();
const attribute = (type, array) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
const primitive = document.createPrimitive()
 .setAttribute('POSITION', attribute('VEC3', Float32Array.from(positions)))
 .setAttribute('NORMAL', attribute('VEC3', Float32Array.from(normals)))
 .setAttribute('COLOR_0', attribute('VEC3', Float32Array.from(colors)))
 .setIndices(attribute('SCALAR', Uint32Array.from(indices)));
const mesh = document.createMesh('Tesla Model Y traffic exterior').addPrimitive(primitive);
document.createScene().addChild(document.createNode('Tesla Model Y').setMesh(mesh));
await document.transform(meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:15,quantizeNormal:10,quantizeColor:8}));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const output = new URL('../docs/adas/assets/traffic-model-y/', import.meta.url);
await mkdir(output, {recursive:true});
const bytes = gzipSync(await io.writeBinary(document), {level:9});
await writeFile(new URL('model-y.glb.gz', output), bytes);
console.log(`Model Y: ${indices.length / 3} triangles, ${bytes.length} bytes`);
