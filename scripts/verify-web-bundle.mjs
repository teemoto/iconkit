import { readFile, readdir } from 'node:fs/promises';
import { basename } from 'node:path';

const output = new URL('../apps/web/dist/', import.meta.url);
const html = await readFile(new URL('index.html', output), 'utf8');
const entryPath = html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
if (!entryPath) throw new Error('Could not find the web JavaScript entry.');

const assets = new URL('assets/', output);
const scripts = (await readdir(assets)).filter((file) => file.endsWith('.js'));
const entryName = basename(entryPath);
const entry = await readFile(new URL(entryName, assets), 'utf8');
const catalogFiles = [];
for (const file of scripts) {
  if (file === entryName) continue;
  const contents = await readFile(new URL(file, assets), 'utf8');
  if (contents.includes('lucide:camera')) catalogFiles.push(file);
}

if (entry.includes('lucide:camera'))
  throw new Error('The initial web entry contains the icon catalog.');
if (catalogFiles.length !== 1)
  throw new Error('Expected exactly one lazy icon-catalog chunk.');
if (html.includes(catalogFiles[0]))
  throw new Error('The icon catalog must not be loaded by the initial HTML.');

const maximumEntryBytes = 190 * 1024;
if (Buffer.byteLength(entry) > maximumEntryBytes)
  throw new Error('The initial web entry exceeds the 190 KiB budget.');

const catalog = await readFile(new URL(catalogFiles[0], assets));
console.log(
  `Verified lazy web catalog: ${entryName} ${Buffer.byteLength(entry)} bytes, ${catalogFiles[0]} ${catalog.byteLength} bytes.`,
);
