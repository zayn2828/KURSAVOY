/**
 * Distributable Packaging Script for Titanz Ambalaj (`npm run package:dist`).
 *
 * 1. Bundles `src/core/index.ts` into `packages/titanz-core/dist/index.js` using esbuild.
 * 2. Runs `npm pack` inside `packages/titanz-core/` to output an installable `.tgz` archive
 *    inside `/release/`.
 */
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const packageDir = path.join(rootDir, 'packages', 'titanz-core');
const packageDistDir = path.join(packageDir, 'dist');
const releaseDir = path.join(rootDir, 'release');

async function main() {
  fs.mkdirSync(packageDistDir, { recursive: true });
  fs.mkdirSync(releaseDir, { recursive: true });

  console.log('1/2 Bundling @titanz/core reusable business logic library...');
  await build({
    entryPoints: [path.join(rootDir, 'src', 'core', 'index.ts')],
    outfile: path.join(packageDistDir, 'index.js'),
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    sourcemap: true,
  });

  console.log('2/2 Packing distributable @titanz/core tarball into release/...');
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const packedFilename = execFileSync(
    npmCmd,
    ['pack', '--pack-destination', releaseDir],
    {
      cwd: packageDir,
      encoding: 'utf8',
      shell: process.platform === 'win32',
    }
  )
    .trim()
    .split(/\r?\n/)
    .pop();

  const finalArchive = path.join(releaseDir, packedFilename || 'titanz-core-1.0.0.tgz');
  const stats = fs.statSync(finalArchive);
  console.log(`Distributable package ready: ${path.relative(rootDir, finalArchive)} (${stats.size} bytes)`);
}

main().catch((err) => {
  console.error('Packaging failed:', err);
  process.exit(1);
});
