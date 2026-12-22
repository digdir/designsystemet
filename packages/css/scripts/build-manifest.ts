import fs from 'node:fs';
import path from 'node:path';
import { readManifest } from './read-manifest.ts';

const file = path.resolve(import.meta.dirname, '../dist/manifest.json');

fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, `${JSON.stringify(readManifest(), null, 2)}\n`);
