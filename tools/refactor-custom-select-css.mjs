#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import postcss from 'postcss';

const files = {
  foundation: 'src/ui/styles/01-foundation-and-components.css',
  layout: 'src/ui/styles/02-layout-and-responsive.css',
  controls: 'src/ui/styles/11-buttons-and-controls.css',
  setup: 'src/ui/styles/13-setup-layout-and-motion.css',
  legacy: 'src/ui/styles/14-legacy-consolidated-overrides.css',
  componentFixes: 'src/ui/styles/17-cascade-ownership-and-component-fixes.css',
  dialog: 'src/ui/styles/18-game-settings-dialog.css',
  selects: 'src/ui/styles/21-custom-select-components.css',
};

function splitSelectors(input) {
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
}

function wrapLikeSource(node, ancestors) {
  let wrapped = node.clone();
  for (let i = ancestors.length - 1; i >= 0; i--) {
    const wrapper = ancestors[i].clone({ nodes: [] });
    wrapper.append(wrapped);
    wrapped = wrapper;
  }
  return wrapped;
}

function extractSelectors(root, predicate) {
  const moved = postcss.root();
  let selectorCount = 0;
  function visit(container, ancestors = []) {
    for (const node of [...(container.nodes || [])]) {
      if (node.type === 'rule') {
        const selectors = splitSelectors(node.selector);
        const selected = selectors.filter(predicate);
        if (!selected.length) continue;
        const clone = node.clone({ selector: selected.join(',\n') });
        moved.append(wrapLikeSource(clone, ancestors));
        const remaining = selectors.filter(selector => !predicate(selector));
        if (remaining.length) node.selector = remaining.join(',\n');
        else node.remove();
        selectorCount += selected.length;
      } else if (node.nodes) {
        visit(node, [...ancestors, node]);
      }
    }
  }
  visit(root);
  root.walkAtRules(rule => {
    if (rule.nodes && rule.nodes.length === 0) rule.remove();
  });
  return { moved, selectorCount };
}

function removeSelectors(root, predicate) {
  let removed = 0;
  root.walkRules(rule => {
    const selectors = splitSelectors(rule.selector);
    const remaining = selectors.filter(selector => {
      if (!predicate(selector)) return true;
      removed++;
      return false;
    });
    if (remaining.length) rule.selector = remaining.join(',\n');
    else rule.remove();
  });
  root.walkAtRules(rule => {
    if (rule.nodes && rule.nodes.length === 0) rule.remove();
  });
  return removed;
}

function prependRoot(destination, source) {
  for (const node of [...(source.nodes || [])].reverse()) destination.prepend(node.clone());
}
function appendRoot(destination, source) {
  for (const node of source.nodes || []) destination.append(node.clone());
}

const sourceText = {};
const roots = {};
for (const [key, path] of Object.entries(files)) {
  try { sourceText[key] = await readFile(path, 'utf8'); }
  catch (error) {
    if (key !== 'selects') throw error;
    sourceText[key] = '/* Single owner for custom select shells, triggers, listboxes and options. */\n';
  }
  roots[key] = postcss.parse(sourceText[key], { from: path });
}

const selectRule = selector =>
  /\.custom-select-(?:shell|trigger|menu|option|value|chevron|check)\b|\.native-select-source\b/.test(selector);
const setupRule = selector =>
  /\.lp-panel\b|\.lp-choice\b|\.start-wrap\b|#start-duel\b|\.start-duel\b/.test(selector);
const menuRule = selector => {
  if (/\.game-menu-card\b|\.game-menu-action\b/.test(selector)) return true;
  return /\.game-menu-row\b/.test(selector) && !/\.game-menu-row\s+(?:button)?\.toggle\b/.test(selector);
};
const oldRowToggle = selector =>
  /\.game-menu-row\s+\.toggle\b/.test(selector) && !/\.game-menu-row\s+button\.toggle\b/.test(selector);

const selectMoves = [];
for (const key of ['legacy', 'componentFixes', 'dialog']) {
  const result = extractSelectors(roots[key], selectRule);
  if (result.selectorCount) selectMoves.push(result.moved);
}
for (const root of selectMoves) appendRoot(roots.selects, root);

const menuMoves = [];
for (const key of ['foundation', 'layout', 'controls', 'setup', 'legacy', 'componentFixes']) {
  const result = extractSelectors(roots[key], menuRule);
  if (result.selectorCount) menuMoves.push(result.moved);
}
const combinedMenus = postcss.root();
for (const root of menuMoves) appendRoot(combinedMenus, root);
prependRoot(roots.dialog, combinedMenus);

const setupMove = extractSelectors(roots.legacy, setupRule);
if (setupMove.selectorCount) prependRoot(roots.componentFixes, setupMove.moved);

for (const key of ['controls', 'setup', 'dialog']) removeSelectors(roots[key], oldRowToggle);

// Verify one final stylesheet owner for each UI component. CSS17 intentionally owns
// the switch nested in a game-menu row; CSS18 owns the row/card/action surfaces.
const owners = {
  selects: new Set(),
  gameMenuCard: new Set(),
  gameMenuRow: new Set(),
  gameMenuAction: new Set(),
};
const allRoots = [
  ['foundation', roots.foundation], ['layout', roots.layout], ['controls', roots.controls], ['setup', roots.setup], ['legacy', roots.legacy],
  ['componentFixes', roots.componentFixes], ['dialog', roots.dialog], ['selects', roots.selects],
];
for (const [key, root] of allRoots) {
  root.walkRules(rule => {
    for (const selector of splitSelectors(rule.selector)) {
      if (selectRule(selector)) owners.selects.add(key);
      if (/\.game-menu-card\b/.test(selector)) owners.gameMenuCard.add(key);
      if (/\.game-menu-row\b/.test(selector) && !/\.game-menu-row\s+(?:button)?\.toggle\b/.test(selector)) owners.gameMenuRow.add(key);
      if (/\.game-menu-action\b/.test(selector)) owners.gameMenuAction.add(key);
    }
  });
}
const legacySetupSelectors = new Set();
roots.legacy.walkRules(rule => {
  for (const selector of splitSelectors(rule.selector)) {
    if (setupRule(selector)) legacySetupSelectors.add(selector);
  }
});
if (legacySetupSelectors.size) {
  throw new Error('legacy CSS14 still owns LP/start selectors: ' + [...legacySetupSelectors].join(', '));
}
const requirements = [
  ['custom select components', owners.selects, 'selects'],
  ['game settings card', owners.gameMenuCard, 'dialog'],
  ['game settings rows', owners.gameMenuRow, 'dialog'],
  ['game settings actions', owners.gameMenuAction, 'dialog'],
];
for (const [label, actual, expected] of requirements) {
  if (actual.size !== 1 || !actual.has(expected)) {
    throw new Error(label + ' ownership is not consolidated: ' + [...actual].join(', ') + ' (expected ' + expected + ')');
  }
}

for (const [key, path] of Object.entries(files)) {
  const next = roots[key].toString();
  if (next !== sourceText[key]) await writeFile(path, next, 'utf8');
}
const summary = Object.fromEntries(Object.entries(owners).map(([key, value]) => [key, [...value]]));
process.stdout.write('UI component ownership verified: ' + JSON.stringify(summary) + '\n');
