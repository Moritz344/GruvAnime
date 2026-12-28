import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const browserDir = join(process.cwd(), 'dist', 'anime-list', 'browser');
const source = join(browserDir, 'index.csr.html');
const target = join(browserDir, 'index.html');

if (!existsSync(source)) {
  throw new Error(`Expected ${source} to exist. Run an Angular build first.`);
}

copyFileSync(source, target);
