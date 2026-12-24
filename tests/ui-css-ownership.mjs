#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import postcss from 'postcss';

const manifest = JSON.parse(await readFile('src/ui/manifest.json', 'utf8'));
const assets = manifest.assets.filter(asset => asset.tag === 'style');
const records = [];
const fileStats = [];
const componentOwners = { customSelect:new Set(), gameMenuCard:new Set(), gameMenuRow:new Set(), gameMenuAction:new Set() };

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
const normalized = value => String(value).replace(/\s+/g, ' ').trim();

for (const asset of assets) {
  const source = await readFile(asset.path, 'utf8');
  const root = postcss.parse(source, { from: asset.path });
  let rules = 0, declarations = 0, important = 0, unlayeredRules = 0;
  root.walkRules(rule => {
    rules++;
    const ancestors = [];
    for (let node = rule.parent; node && node.type !== 'root'; node = node.parent) {
      if (node.type === 'atrule') ancestors.unshift(node);
    }
    const layerNodes = ancestors.filter(node => node.name.toLowerCase() === 'layer');
    const layer = layerNodes.map(node => normalized(node.params)).join(' > ') || '(unlayered)';
    const conditions = ancestors
      .filter(node => !['layer', 'charset', 'import', 'namespace'].includes(node.name.toLowerCase()))
      .map(node => '@' + node.name + ' ' + normalized(node.params))
      .map(value => value.trim());
    if (!layerNodes.length) unlayeredRules++;
    for (const selector of splitSelectors(rule.selector)) {
      if (/\.custom-select-(?:shell|trigger|menu|option|value|chevron|check)\b|\.native-select-source\b/.test(selector)) componentOwners.customSelect.add(asset.path);
      if (/\.game-menu-card\b/.test(selector)) componentOwners.gameMenuCard.add(asset.path);
      if (/\.game-menu-row\b/.test(selector) && !/\.game-menu-row\s+(?:button)?\.toggle\b/.test(selector)) componentOwners.gameMenuRow.add(asset.path);
      if (/\.game-menu-action\b/.test(selector)) componentOwners.gameMenuAction.add(asset.path);
      rule.walkDecls(decl => {
        declarations++;
        if (decl.important) important++;
        records.push({
          file: asset.path,
          selector: normalized(selector),
          property: decl.prop.toLowerCase(),
          value: normalized(decl.value),
          important: !!decl.important,
          layer,
          conditions: conditions.join(' / '),
          line: decl.source?.start?.line ?? null
        });
      });
    }
  });
  fileStats.push({ file: asset.path, chars: source.length, rules, declarations, important, unlayeredRules });
}

const expectedOwners = {
  customSelect:'src/ui/styles/21-custom-select-components.css',
  gameMenuCard:'src/ui/styles/18-game-settings-dialog.css',
  gameMenuRow:'src/ui/styles/18-game-settings-dialog.css',
  gameMenuAction:'src/ui/styles/18-game-settings-dialog.css'
};
for (const [component, expected] of Object.entries(expectedOwners)) {
  const actual = [...componentOwners[component]];
  if (actual.length !== 1 || actual[0] !== expected) {
    throw new Error(component + ' ownership mismatch: ' + actual.join(', ') + '; expected only ' + expected);
  }
}

const byProperty = new Map();
for (const item of records) {
  const key = [item.selector, item.property, item.conditions].join('\u001f');
  const group = byProperty.get(key) || [];
  group.push(item);
  byProperty.set(key, group);
}
const conflicts = [], exactRepeats = [];
for (const entries of byProperty.values()) {
  if (entries.length < 2) continue;
  const signatures = new Set(entries.map(entry => JSON.stringify([entry.value, entry.important])));
  const values = [...new Set(entries.map(entry => entry.value + (entry.important ? ' !important' : '')))];
  const files = [...new Set(entries.map(entry => entry.file))];
  const layers = [...new Set(entries.map(entry => entry.layer))];
  const item = {
    selector: entries[0].selector,
    property: entries[0].property,
    conditions: entries[0].conditions,
    occurrences: entries.length,
    distinctValues: values.length,
    layers,
    files,
    declarations: entries.map(entry => ({
      file: entry.file, line: entry.line, layer: entry.layer,
      value: entry.value, important: entry.important
    }))
  };
  if (signatures.size > 1) conflicts.push(item);
  else exactRepeats.push({ ...item, value: values[0] });
}

const selectorCounts = new Map();
for (const item of records) selectorCounts.set(item.selector, (selectorCounts.get(item.selector) || 0) + 1);
const topSelectors = [...selectorCounts]
  .map(([selector, declarationCount]) => ({ selector, declarationCount }))
  .sort((a, b) => b.declarationCount - a.declarationCount)
  .slice(0, 40);
const byFile = [...fileStats].sort((a, b) => b.chars - a.chars);
const report = {
  generatedAt: new Date().toISOString(),
  manifestVersion: manifest.version,
  summary: {
    stylesheetCount: fileStats.length,
    totalCharacters: fileStats.reduce((sum, item) => sum + item.chars, 0),
    rules: fileStats.reduce((sum, item) => sum + item.rules, 0),
    declarations: records.length,
    importantDeclarations: records.filter(item => item.important).length,
    unlayeredRules: fileStats.reduce((sum, item) => sum + item.unlayeredRules, 0),
    selectorPropertyGroups: byProperty.size,
    conflictingGroups: conflicts.length,
    exactRepeatedGroups: exactRepeats.length
  },
  files: byFile,
  componentOwnership: Object.fromEntries(Object.entries(componentOwners).map(([key,value]) => [key,[...value]])),
  topConflicts: conflicts.sort((a, b) => b.occurrences - a.occurrences).slice(0, 80),
  topExactRepeats: exactRepeats.sort((a, b) => b.occurrences - a.occurrences).slice(0, 80),
  topSelectors
};
await mkdir('artifacts', { recursive: true });
await writeFile('artifacts/css-ownership-report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  ...report.summary,
  largestFiles: byFile.slice(0, 8),
  topConflicts: report.topConflicts.slice(0, 12)
}, null, 2));
