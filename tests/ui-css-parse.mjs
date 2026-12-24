#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import postcss from 'postcss';

const manifest = JSON.parse(await readFile('src/ui/manifest.json', 'utf8'));
const assets = manifest.assets.filter(asset => asset.tag === 'style');
const failures = [];
for (const asset of assets) {
  try {
    const source = await readFile(asset.path, 'utf8');
    postcss.parse(source, { from: asset.path });
  } catch (error) {
    failures.push({ file: asset.path, error: error.message });
  }
}
if (failures.length) {
  for (const failure of failures) process.stderr.write(`CSS parse error in ${failure.file}: ${failure.error}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`CSS syntax verified: ${assets.length} stylesheets parsed.\n`);
}
