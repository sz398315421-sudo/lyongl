import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {medusaPresets} from '../docs/adas-hud/ar-medusa-motion.mjs';

test('Medusa navigation has complete 60 fps atlases for all four scenes', async () => {
  for (const [id, preset] of Object.entries(medusaPresets)) {
    const folder = new URL('../docs/adas-hud/assets/ar-medusa/', import.meta.url);
    const manifest = JSON.parse(await readFile(new URL(id + '.json', folder), 'utf8'));
    assert.equal(manifest.fps, 60);
    assert.equal(manifest.frameCount, Math.round(preset.durationMs * .06));
    assert.equal(manifest.bounds.length, manifest.frameCount);
    assert.ok(manifest.sheets.length > 0);
    for (const sheet of manifest.sheets) {
      const data = await readFile(new URL(sheet, folder));
      assert.equal(data.toString('ascii', 8, 12), 'WEBP');
    }
  }
  assert.deepEqual(medusaPresets.signal.stages.filter(s => s.signal).map(s => s.signal), ['red', 'green']);
});
