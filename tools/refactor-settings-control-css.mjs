#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import postcss from 'postcss';

const targets = [
  'src/ui/styles/14-legacy-consolidated-overrides.css',
  'src/ui/styles/15-final-theme-camera-board-fixes.css'
];
const controlSelector = /(?:\.toggle(?![\w-])|\.music-play-(?:toggle|icon|label)(?![\w-]))/;
const splitSelectors = input => {
  const parts = [];
  let start = 0, paren = 0, bracket = 0, quote = '', escaped = false;
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (escaped) { escaped = false; continue; }
    if (char === '\\') { escaped = true; continue; }
    if (quote) { if (char === quote) quote = ''; continue; }
    if (char === '"' || char === "'") { quote = char; continue; }
    if (char === '(') paren++;
    else if (char === ')') paren = Math.max(0, paren - 1);
    else if (char === '[') bracket++;
    else if (char === ']') bracket = Math.max(0, bracket - 1);
    else if (char === ',' && paren === 0 && bracket === 0) {
      parts.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(input.slice(start).trim());
  return parts.filter(Boolean);
};

const summary = [];
for (const file of targets) {
  const source = await readFile(file, 'utf8');
  const root = postcss.parse(source, { from: file });
  let rulesRemoved = 0, selectorsRemoved = 0, mixedRulesRetained = 0;
  root.walkRules(rule => {
    const selectors = splitSelectors(rule.selector);
    const retained = selectors.filter(selector => !controlSelector.test(selector));
    const removed = selectors.length - retained.length;
    if (!removed) return;
    selectorsRemoved += removed;
    if (!retained.length) {
      rule.remove();
      rulesRemoved++;
    } else {
      rule.selector = retained.join(', ');
      mixedRulesRetained++;
    }
  });

  let changed = true;
  while (changed) {
    changed = false;
    root.walkAtRules(rule => {
      if (rule.nodes && rule.nodes.length === 0) {
        rule.remove();
        changed = true;
      }
    });
  }

  const output = root.toString();
  if (output !== source) await writeFile(file, output);
  summary.push({ file, originalChars: source.length, finalChars: output.length, rulesRemoved, selectorsRemoved, mixedRulesRetained });
}

const ownerFile = 'src/ui/styles/17-cascade-ownership-and-component-fixes.css';
let owner = await readFile(ownerFile, 'utf8');
const marker = '/* Central owner for switch/music motion preferences after legacy extraction. */';
if (!owner.includes(marker)) {
  owner += [
    '',
    '@layer base {',
    '  ' + marker,
    '  @media (prefers-reduced-motion: reduce) {',
    '    #app #settings-screen button.toggle::before,',
    '    #app #settings-screen button.toggle::after,',
    '    #app #game-settings-overlay button.toggle::before,',
    '    #app #game-settings-overlay button.toggle::after,',
    '    #game-settings-overlay button.toggle::before,',
    '    #game-settings-overlay button.toggle::after,',
    '    #app #settings-screen .music-play-toggle,',
    '    #game-settings-overlay .music-play-toggle {',
    '      transition:none!important;',
    '    }',
    '  }',
    '}',
    ''
  ].join('\n');
  await writeFile(ownerFile, owner);
}
console.log(JSON.stringify({ migratedOwner: ownerFile, removedFromLegacy: summary, reducedMotionOwnerAdded: true }, null, 2));
