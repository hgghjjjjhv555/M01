#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import postcss from 'postcss';

const files = [
  'src/ui/styles/14-legacy-consolidated-overrides.css',
  'src/ui/styles/15-final-theme-camera-board-fixes.css'
];
const isSetupOwnerSelector = selector =>
  selector.includes('#setup-screen') &&
  /(?:\.setup-bottom\b|\.start-wrap\b|\.lp-panel\b|\.lp-options\b|\.lp-choice\b|#start-duel\b|\.start-duel\b)/.test(selector) &&
  !selector.includes('.selected-opponent-card');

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

const summary = [];
for (const file of files) {
  const source = await readFile(file, 'utf8');
  const root = postcss.parse(source, { from: file });
  let selectorBranchesRemoved = 0, rulesRemoved = 0, mixedRulesSplit = 0;

  root.walkRules(rule => {
    const selectors = splitSelectors(rule.selector);
    const kept = selectors.filter(selector => !isSetupOwnerSelector(selector));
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

  const output = root.toString();
  if (output !== source) await writeFile(file, output);
  const remaining = [];
  root.walkRules(rule => {
    if (splitSelectors(rule.selector).some(isSetupOwnerSelector)) remaining.push(rule.selector);
  });
  if (remaining.length) {
    throw new Error('Legacy setup selectors remain in ' + file + ': ' + remaining.slice(0, 8).join(' | '));
  }
  summary.push({ file, originalChars: source.length, finalChars: output.length, selectorBranchesRemoved, rulesRemoved, mixedRulesSplit });
}

const owner = await readFile('src/ui/styles/17-cascade-ownership-and-component-fixes.css', 'utf8');
for (const selector of [
  '#app #setup-screen .setup-bottom',
  '#app #setup-screen .setup-bottom>.lp-panel',
  '#app #setup-screen .setup-bottom .lp-choice',
  '#app #setup-screen #start-duel'
]) {
  if (!owner.includes(selector)) throw new Error('CSS17 final setup owner missing: ' + selector);
}

const templatePath = 'src/ui/index.template.html';
let template = await readFile(templatePath, 'utf8');
const previous = template.match(/<meta name="m01-ui-revision" content="([^"]+)"/)?.[1];
if (!previous) throw new Error('UI revision marker missing from template');
template = template.replace(
  /(<meta name="m01-ui-revision" content=")[^"]+/,
  '$1m01-ui-20261224-r9'
);
await writeFile(templatePath, template);

console.log(JSON.stringify({
  finalOwner: 'src/ui/styles/17-cascade-ownership-and-component-fixes.css',
  legacySetupSelectorsRemaining: 0,
  previousRevision: previous,
  templateRevision: 'm01-ui-20261224-r9',
  summary
}, null, 2));
