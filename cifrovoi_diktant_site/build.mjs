import { readdir, rm, mkdir, copyFile, cp } from 'node:fs/promises';
const root = new URL('./', import.meta.url);
const output = new URL('public/', root);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of await readdir(root)) {
  if (name.endsWith('.html')) await copyFile(new URL(name, root), new URL(name, output));
}
await cp(new URL('assets/', root), new URL('assets/', output), { recursive: true });
console.log('Public files ready (HTML + assets only).');
