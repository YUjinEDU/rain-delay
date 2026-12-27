// The front page lays a film over each still. A missing film would go unseen, because the still simply stays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('front page: every still has its film beside it', () => {
  const stills = [...readFileSync(new URL('index.html', import.meta.url), 'utf8').matchAll(/<img src="([^"]+)"/g)].map(m => m[1]);
  assert.ok(stills.length);
  for (const still of stills) for (const file of [still, still.replace('.png', '.mp4')]) assert.ok(existsSync(new URL(file, import.meta.url)), `${file} is missing`);
});
