#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import postcss from 'postcss';

const legacyFiles = [
  'src/ui/styles/14-legacy-consolidated-overrides.css',
  'src/ui/styles/15-final-theme-camera-board-fixes.css'
];
const ownerFile = 'src/ui/styles/18-game-settings-dialog.css';
const manifestFile = 'src/ui/manifest.json';
const templateFile = 'src/ui/index.template.html';
const token = '<!-- MTG_ASSET:css:18 -->';

function splitSelectors(input) {
  const parts = [];
  let start = 0, paren = 0, bracket = 0, quote = '', escaped = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (escaped) { escaped = false; continue; }
    if (ch === '\\') { escaped = true; continue; }
    if (quote) { if (ch === quote) quote = ''; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (ch === ',' && paren === 0 && bracket === 0) {
      parts.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(input.slice(start).trim());
  return parts.filter(Boolean);
}
const isDialogSelector = selector =>
  (selector.includes('#game-settings-overlay') || selector.includes('#exit-confirm-overlay')) &&
  !/\.toggle\b|\.music-play-/.test(selector);

const movedSummary = [];
for (const file of legacyFiles) {
  const source = await readFile(file, 'utf8');
  const root = postcss.parse(source, { from: file });
  let selectorBranchesRemoved = 0, rulesRemoved = 0, mixedRulesSplit = 0;
  root.walkRules(rule => {
    const selectors = splitSelectors(rule.selector);
    const removed = selectors.filter(isDialogSelector);
    if (!removed.length) return;
    const kept = selectors.filter(selector => !isDialogSelector(selector));
    selectorBranchesRemoved += removed.length;
    if (kept.length) {
      rule.selector = kept.join(', ');
      mixedRulesSplit++;
    } else {
      rule.remove();
      rulesRemoved++;
    }
  });

  let pruned = true;
  while (pruned) {
    pruned = false;
    root.walkAtRules(rule => {
      if (rule.nodes && rule.nodes.length === 0) {
        rule.remove();
        pruned = true;
      }
    });
  }
  const output = root.toString();
  if (output !== source) await writeFile(file, output);

  const remaining = [];
  root.walkRules(rule => {
    if (splitSelectors(rule.selector).some(isDialogSelector)) {
      remaining.push({ selector: rule.selector, line: rule.source?.start?.line ?? null });
    }
  });
  if (remaining.length) throw new Error('Dialog selectors remain in ' + file + ': ' + JSON.stringify(remaining.slice(0, 8)));
  movedSummary.push({
    file,
    originalChars: source.length,
    finalChars: output.length,
    selectorBranchesRemoved,
    rulesRemoved,
    mixedRulesSplit
  });
}

const owner = await readFile(ownerFile, 'utf8');
const ownerRoot = postcss.parse(owner, { from: ownerFile });
let ownerBranches = 0;
ownerRoot.walkRules(rule => {
  ownerBranches += splitSelectors(rule.selector).filter(isDialogSelector).length;
});
if (!ownerBranches) throw new Error('CSS18 has no dialog owner rules');

const css17 = await readFile('src/ui/styles/17-cascade-ownership-and-component-fixes.css', 'utf8');
if (!css17.includes('button.toggle') || !css17.includes('.music-play-toggle')) {
  throw new Error('CSS17 switch/music ownership was unexpectedly removed');
}

const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
const asset = {
  token,
  tag: 'style',
  attributes: 'data-file="18-game-settings-dialog.css"',
  path: ownerFile
};
const oldIndex = manifest.assets.findIndex(item => item.path === ownerFile);
if (oldIndex >= 0) manifest.assets.splice(oldIndex, 1);
const css17Index = manifest.assets.findIndex(item => item.path.endsWith('/17-cascade-ownership-and-component-fixes.css'));
if (css17Index < 0) throw new Error('CSS17 manifest asset was not found');
manifest.assets.splice(css17Index + 1, 0, asset);
await writeFile(manifestFile, JSON.stringify(manifest, null, 2) + '\n');

let template = await readFile(templateFile, 'utf8');
const token17 = '<!-- MTG_ASSET:css:17 -->';
if (!template.includes(token17)) throw new Error('CSS17 template token was not found');
if (!template.includes(token)) template = template.replace(token17, token17 + '\n' + token);
template = template.replace(/(<meta name="m01-ui-revision" content=")[^"]+/, '$1m01-ui-20261224-r8');
await writeFile(templateFile, template);

console.log(JSON.stringify({
  ownerFile,
  ownerSelectorBranches: ownerBranches,
  legacySelectorsRemaining: 0,
  movedSummary,
  manifestCssCount: manifest.assets.filter(item => item.tag === 'style').length,
  templateHasCss18Token: template.includes(token),
  templateRevision: template.match(/m01-ui-revision" content="([^"]+)"/)?.[1]
}, null, 2));
