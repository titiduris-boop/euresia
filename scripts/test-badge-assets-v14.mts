import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
// The installer already validates 30 SHA-256 checksums, all URLs and thresholds.
// This smoke test makes the emitted public files a mandatory CI/build contract.
const ts = readFileSync(resolve(root,'lib/profile/badges-v14.ts'),'utf8');
const badges = [...ts.matchAll(/\{key:"([a-z0-9-]+)",title:[^\n]+?target:(\d+),/g)];
assert.equal(badges.length,30);
assert.match(ts,/asset:\`\/brand\/badges\/profile-v14\/\$\{definition\.key\}\.webp\`/);
const hashes = new Set();
for(const [,key] of badges){
  const filename=resolve(root,'public/brand/badges/profile-v14',key+'.webp');
  assert.equal(existsSync(filename),true,key);
  const data=readFileSync(filename);
  assert.equal(data.toString('ascii',0,4),'RIFF',key);
  assert.equal(data.toString('ascii',8,12),'WEBP',key);
  assert.equal(data.readUIntLE(24,3)+1,768,key);
  assert.equal(data.readUIntLE(27,3)+1,768,key);
  hashes.add(createHash('sha256').update(data).digest('hex'));
}
assert.equal(hashes.size,30);
console.log('PASS Badges V1.4 : 30 WebP publiables, 30 clés, dimensions et visuels distincts.');
