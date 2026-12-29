// Build vexflow-debug from a release tag without touching the production build or its package manifest.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import webpack from 'webpack';

import { git, releaseRevision, root } from './reports/build.mjs';

/** Read only the files needed for the public library. CI tests HEAD without staging a release. */
function extractSources(stage, commit) {
  const inputs = ['package.json', 'tsconfig.json', 'src', 'entry', 'LICENSE', 'licenses', 'AUTHORS.md'];
  const archive = execFileSync('git', ['archive', commit, ...inputs], { cwd: root, maxBuffer: 16 * 1024 * 1024 });
  execFileSync('tar', ['-xf', '-', '-C', stage], { input: archive });
  return JSON.parse(readFileSync(join(stage, 'package.json'), 'utf8'));
}

/** Compile once so the native modules and browser bundles share the same TypeScript sources. */
function compile(stage, pkg, commit) {
  // Stamp before emitting maps. Replacing version.js after compilation would discard its map link.
  const file = join(stage, 'src/version.ts');
  const date = git(root, 'show', '-s', '--format=%cI', commit);
  const source = readFileSync(file, 'utf8')
    .replace('__VF_VERSION__', pkg.version)
    .replace('__VF_GIT_COMMIT_ID__', commit)
    .replace('__VF_BUILD_DATE__', date);
  writeFileSync(file, source);
  const config = {
    extends: './tsconfig.json',
    compilerOptions: {
      outDir: 'build/esm',
      declaration: true,
      declarationDir: 'build/types',
      sourceMap: true,
      inlineSources: true,
    },
    include: Object.values(pkg.exports).map((entry) =>
      entry.import.replace('./build/esm/', '').replace(/\.js$/, '.ts')
    ),
  };
  writeFileSync(join(stage, 'tsconfig.debug.json'), JSON.stringify(config));
  const options = { cwd: stage, stdio: 'inherit' };
  execFileSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.debug.json'], options);
  execFileSync(process.execPath, [join(root, 'tools/fix-esm-imports.mjs'), 'build/esm'], options);
  writeFileSync(join(stage, 'build/esm/package.json'), '{"type":"module"}\n');
}

/** Follow the ESM maps through webpack so DevTools opens the original .ts files in standalone scripts too. */
async function bundle(stage, pkg) {
  const entry = Object.fromEntries(Object.values(pkg.exports).map((e) => [basename(e.require, '.js'), e.import]));
  const config = {
    context: stage,
    entry,
    mode: 'development',
    devtool: 'source-map',
    module: { rules: [{ test: /\.js$/, extractSourceMap: true }] },
    output: {
      path: join(stage, 'build/cjs'),
      filename: '[name].js',
      library: { name: 'VexFlow', type: 'umd', export: 'default' },
      globalObject: 'globalThis',
    },
  };
  await new Promise((resolve, reject) => {
    webpack(config, (error, stats) => {
      if (error) reject(error);
      else if (stats.hasErrors() || stats.hasWarnings())
        reject(Error(stats.toString({ all: false, errors: true, warnings: true })));
      else resolve();
    });
  });
}

/** Keep package entry points and notices in sync. Never inherit development scripts or publish hooks. */
function writeManifest(stage, pkg) {
  const { scripts, devDependencies, overrides, ...manifest } = pkg;
  manifest.name = 'vexflow-debug';
  manifest.description = 'VexFlow with source maps and embedded TypeScript for debugging music notation.';
  manifest.files = pkg.files.flatMap((file) => (file.endsWith('.js') ? [file, file + '.map'] : [file]));
  writeFileSync(join(stage, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
  const readme = readFileSync(join(root, 'tools/vexflow-debug.md'), 'utf8');
  writeFileSync(join(stage, 'README.md'), readme.replaceAll('VERSION', pkg.version));
}

const [tag, ...extra] = process.argv.slice(2);
if (!tag || extra.length) throw Error('Usage: npm run pack:debug -- <release-tag>');
const commit = tag === '--test' ? git(root, 'rev-parse', 'HEAD') : releaseRevision(tag).commit;
mkdirSync(join(root, 'build'), { recursive: true });
const stage = mkdtempSync(join(root, 'build/debug-package-'));
try {
  const pkg = extractSources(stage, commit);
  compile(stage, pkg, commit);
  await bundle(stage, pkg);
  writeManifest(stage, pkg);
  const destination = tag === '--test' ? [] : [join(root, 'releases', pkg.version)];
  execFileSync(process.execPath, [join(root, 'tools/easyscore-package-check.mjs'), stage, commit, ...destination], {
    stdio: 'inherit',
  });
} finally {
  rmSync(stage, { recursive: true, force: true });
}
