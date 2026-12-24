#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import postcss from 'postcss';

const files = [
  'src/ui/styles/14-legacy-consolidated-overrides.css',
  'src/ui/styles/15-final-theme-camera-board-fixes.css'
];
const ownerFile = 'src/ui/styles/19-card-detail-overlay.css';
const manifestFile = 'src/ui/manifest.json';
const templateFile = 'src/ui/index.template.html';
const token = '<!-- MTG_ASSET:css:19 -->';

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
const isDetailSelector = selector =>
  selector.includes('#detail-overlay') && !selector.includes('#duel-screen');

const moved = [];
for (const file of files) {
  const source = await readFile(file, 'utf8');
  const root = postcss.parse(source, { from:file });
  let selectorBranchesRemoved = 0, rulesRemoved = 0, mixedRulesSplit = 0;

  root.walkRules(rule => {
    const selectors = splitSelectors(rule.selector);
    const kept = selectors.filter(selector => !isDetailSelector(selector));
    const removed = selectors.length - kept.length;
    if (!removed) return;
    selectorBranchesRemoved += removed;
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

  root.walkAtRules('keyframes', rule => {
    if (rule.params.trim() === 'mtgDetailIn') rule.remove();
  });

  const output = root.toString();
  if (output !== source) await writeFile(file, output);

  const remaining = [];
  root.walkRules(rule => {
    if (splitSelectors(rule.selector).some(isDetailSelector)) remaining.push(rule.selector);
  });
  if (remaining.length) {
    throw new Error('Legacy detail selectors remain in ' + file + ': ' + remaining.slice(0, 8).join(' | '));
  }
  moved.push({file,originalChars:source.length,finalChars:output.length,selectorBranchesRemoved,rulesRemoved,mixedRulesSplit});
}

const owner = await readFile(ownerFile, 'utf8');
const ownerRoot = postcss.parse(owner, { from:ownerFile });
let ownerBranches = 0;
ownerRoot.walkRules(rule => {
  ownerBranches += splitSelectors(rule.selector).filter(isDetailSelector).length;
});
if (!ownerBranches) throw new Error('CSS19 contains no detail overlay owner rules');
if (!owner.includes('@keyframes mtgDetailIn')) throw new Error('CSS19 is missing the detail entrance keyframe');

const manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
const asset = {token,tag:'style',attributes:'data-file="19-card-detail-overlay.css"',path:ownerFile};
const oldIndex = manifest.assets.findIndex(item => item.path === ownerFile);
if (oldIndex >= 0) manifest.assets.splice(oldIndex, 1);
const css18Index = manifest.assets.findIndex(item => item.path.endsWith('/18-game-settings-dialog.css'));
if (css18Index < 0) throw new Error('CSS18 manifest entry missing');
manifest.assets.splice(css18Index + 1, 0, asset);
await writeFile(manifestFile, JSON.stringify(manifest, null, 2) + '\n');

let template = await readFile(templateFile, 'utf8');
const token18 = '<!-- MTG_ASSET:css:18 -->';
if (!template.includes(token18)) throw new Error('CSS18 template token missing');
if (!template.includes(token)) template = template.replace(token18, token18 + '\n' + token);
template = template.replace(/(<meta name="m01-ui-revision" content=")[^"]+/, '$1m01-ui-20261224-r10');
await writeFile(templateFile, template);

console.log(JSON.stringify({
  ownerFile,ownerSelectorBranches:ownerBranches,legacyDetailSelectorsRemaining:0,
  moved,manifestCssCount:manifest.assets.filter(item=>item.tag==='style').length,
  templateRevision:'m01-ui-20261224-r10'
}, null, 2));
