import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const zipFile = resolve(root, 'EURESIA_BADGES_30_V14.zip');
const manifestName = 'MANIFEST_EURESIA_BADGES_V14.json';
const targetPrefix = 'public/brand/badges/profile-v14/';
const fail = (reason) => { throw new Error('Badges V1.4 : ' + reason); };
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const archive = readFileSync(zipFile);

// ZIP central directory parser (Node built-ins only). Reject unusual archives.
function archiveEntries(bytes) {
  let end = -1;
  for (let at = bytes.length - 22; at >= Math.max(0, bytes.length - 65557); at--) {
    if (bytes.readUInt32LE(at) === 0x06054b50) { end = at; break; }
  }
  if (end < 0) fail('répertoire ZIP introuvable');
  const count = bytes.readUInt16LE(end + 10);
  const size = bytes.readUInt32LE(end + 12);
  const offset = bytes.readUInt32LE(end + 16);
  if (count !== 32 || offset + size !== end) fail('nombre de fichiers ou index ZIP incorrect');
  const entries = new Map();
  let cursor = offset;
  for (let i = 0; i < count; i++) {
    if (bytes.readUInt32LE(cursor) !== 0x02014b50) fail('entrée ZIP illisible');
    const method = bytes.readUInt16LE(cursor + 10);
    const packed = bytes.readUInt32LE(cursor + 20);
    const unpacked = bytes.readUInt32LE(cursor + 24);
    const filenameLength = bytes.readUInt16LE(cursor + 28);
    const extraLength = bytes.readUInt16LE(cursor + 30);
    const commentLength = bytes.readUInt16LE(cursor + 32);
    const localOffset = bytes.readUInt32LE(cursor + 42);
    const name = bytes.toString('utf8', cursor + 46, cursor + 46 + filenameLength);
    cursor += 46 + filenameLength + extraLength + commentLength;
    if (entries.has(name) || name.startsWith('/') || name.includes('..') || name.includes('\\')) fail('chemin ZIP invalide : ' + name);
    if (unpacked > 5_000_000 || packed > 5_000_000) fail('fichier ZIP trop grand : ' + name);
    if (bytes.readUInt32LE(localOffset) !== 0x04034b50) fail('entête ZIP invalide : ' + name);
    const localNameLength = bytes.readUInt16LE(localOffset + 26);
    const localExtraLength = bytes.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = bytes.subarray(start, start + packed);
    if (compressed.length !== packed) fail('fichier tronqué : ' + name);
    const content = method === 8 ? inflateRawSync(compressed) : method === 0 ? compressed : fail('compression ZIP non prise en charge : ' + name);
    if (content.length !== unpacked) fail('taille décompressée incorrecte : ' + name);
    entries.set(name, content);
  }
  if (cursor !== end) fail('index ZIP inattendu');
  return entries;
}

const entries = archiveEntries(archive);
const manifest = JSON.parse(entries.get(manifestName)?.toString('utf8') ?? fail('manifeste manquant'));
if (manifest.badge_count !== 30 || manifest.badges?.length !== 30) fail('le manifeste doit déclarer 30 badges');
const code = readFileSync(resolve(root, 'lib/profile/badges-v14.ts'), 'utf8');
const definitions = [...code.matchAll(/\{key:"([a-z0-9-]+)",title:[^\n]+?target:(\d+),/g)];
const expected = new Map(definitions.map(([, key, threshold]) => [key, Number(threshold)]));
if (expected.size !== 30) fail('30 clés de badges attendues dans badges-v14.ts');
const seen = new Set();
let created = 0;
for (const badge of manifest.badges) {
  const { key, target, relative_path: name, sha256: expectedHash, bytes: expectedBytes } = badge;
  if (!expected.has(key) || expected.get(key) !== target || seen.has(key)) fail('correspondance métier invalide : ' + key);
  seen.add(key);
  if (name !== targetPrefix + key + '.webp') fail('nom de fichier incohérent : ' + key);
  const data = entries.get(name);
  if (!data || sha256(data) !== expectedHash || data.length !== expectedBytes) fail('empreinte invalide : ' + key);
  if (data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WEBP') fail('image non-WebP : ' + key);
  if (data.toString('ascii', 12, 16) !== 'VP8X' || data.readUIntLE(24, 3) + 1 !== 768 || data.readUIntLE(27, 3) + 1 !== 768) fail('dimensions inattendues : ' + key);
  const dest = resolve(root, name);
  if (existsSync(dest) && sha256(readFileSync(dest)) === expectedHash) continue;
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, data);
  created++;
}
if (seen.size !== 30 || [...entries.keys()].some(name => name !== manifestName && name !== 'README_IMPORT.md' && !name.startsWith(targetPrefix))) fail('contenu ZIP non autorisé');
console.log('Badges V1.4 : 30 illustrations vérifiées, ' + created + ' fichiers installés.');
