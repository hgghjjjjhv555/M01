#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import postcss from 'postcss';

const manifest = JSON.parse(await readFile('src/ui/manifest.json', 'utf8'));
const assets = manifest.assets.filter(asset => asset.tag === 'style');
const records = [];
const fileStats = [];
const rootThemeVariableCounts = new Map();
const deckSurfaceRuleCounts = new Map();
const filterGeometryOwners = new Map();
const hudSurfaceRuleCounts = new Map();
const themeSurfaceRuleCounts = new Map();
const canonicalSurfaceRuleCounts = new Map();
const duelCascadeOwnerCounts = new Map();
const supplementalCascadeOwnerCounts = new Map();
const themeBackgroundCounts = new Map();
const deckEmptySlotPropertyCounts = new Map();
const newDeckSurfaceCounts = new Map();
const componentOwners = { customSelect:new Set(), gameMenuCard:new Set(), gameMenuRow:new Set(), gameMenuAction:new Set() };
const characterGeometryRules = new Map();
const characterGeometrySelectors = new Set([
  '#app #decks-screen .deck-tile.character-template-tile',
  '#app #decks-screen .character-template-tile .deck-tile-art',
  '#app #character-library-screen .library-item',
  '#app #character-library-screen .library-character-art'
]);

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
      const normalizedSelector = normalized(selector);
      const canonicalSurfaceSelectors = [
        '#app .filter-tab.active','#app .subfilter-tab.active','#app .phase-step.active',
        '#app .home-action-icon','#app .player-hud','#app .own-hud', '#app .filter-trigger'
      ];
      if (['src/ui/styles/14-legacy-consolidated-overrides.css','src/ui/styles/17-cascade-ownership-and-component-fixes.css'].includes(asset.path) &&
          canonicalSurfaceSelectors.includes(normalizedSelector)) {
        const key=[asset.path,normalizedSelector].join('\u001f');
        canonicalSurfaceRuleCounts.set(key,(canonicalSurfaceRuleCounts.get(key)||0)+1);
      }
      if (asset.path === 'src/ui/styles/14-legacy-consolidated-overrides.css' &&
          ['#app .catalog-category-tabs button'].includes(normalizedSelector)) {
        themeSurfaceRuleCounts.set(normalizedSelector,(themeSurfaceRuleCounts.get(normalizedSelector)||0)+1);
      }
      if (asset.path === 'src/ui/styles/17-cascade-ownership-and-component-fixes.css' &&
          ['#app .player-hud','#app .own-hud'].includes(normalizedSelector)) {
        hudSurfaceRuleCounts.set(normalizedSelector,(hudSurfaceRuleCounts.get(normalizedSelector)||0)+1);
      }
      if (['.filter-trigger','.filter-trigger-icon','.filter-count'].includes(normalizedSelector)) {
        const owners=filterGeometryOwners.get(normalizedSelector)||new Set();
        owners.add(asset.path);
        filterGeometryOwners.set(normalizedSelector,owners);
      }
      if (asset.path === 'src/ui/styles/14-legacy-consolidated-overrides.css' &&
          ['#app .deck-tile','#app .deck-tile:hover','#app .deck-tile.selected','#app .library-item','#app .character'].includes(normalizedSelector)) {
        deckSurfaceRuleCounts.set(normalizedSelector,(deckSurfaceRuleCounts.get(normalizedSelector)||0)+1);
      }
      if (asset.path === 'src/ui/styles/14-legacy-consolidated-overrides.css' && characterGeometrySelectors.has(normalizedSelector)) {
        const entry = characterGeometryRules.get(normalizedSelector) || { count:0, declarations:[] };
        entry.count++;
        const declarationSet = {};
        rule.walkDecls(decl => { declarationSet[decl.prop.toLowerCase()] = { value:normalized(decl.value), important:!!decl.important }; });
        entry.declarations.push(declarationSet);
        characterGeometryRules.set(normalizedSelector, entry);
      }
      if (/\.custom-select-(?:shell|trigger|menu|option|value|chevron|check)\b|\.native-select-source\b/.test(selector)) componentOwners.customSelect.add(asset.path);
      if (/\.game-menu-card\b/.test(selector)) componentOwners.gameMenuCard.add(asset.path);
      if (/\.game-menu-row\b/.test(selector) && !/\.game-menu-row\s+(?:button)?\.toggle\b/.test(selector)) componentOwners.gameMenuRow.add(asset.path);
      if (/\.game-menu-action\b/.test(selector)) componentOwners.gameMenuAction.add(asset.path);
      rule.walkDecls(decl => {
        if (asset.path === 'src/ui/styles/14-legacy-consolidated-overrides.css' &&
            ['#app[data-theme="dark"]','body:has(#app[data-theme="dark"])','html:has(#app[data-theme="dark"])',
             '#app[data-theme="amoled"]','body:has(#app[data-theme="amoled"])','html:has(#app[data-theme="amoled"])'].includes(normalized(selector)) &&
            decl.prop.toLowerCase() === 'background') {
          const key=normalized(selector);
          themeBackgroundCounts.set(key,(themeBackgroundCounts.get(key)||0)+1);
        }
        if (asset.path === 'src/ui/styles/14-legacy-consolidated-overrides.css' &&
            ['html[data-theme="dark"]','html[data-theme="amoled"]'].includes(normalized(selector))) {
          const key = [normalized(selector), decl.prop.toLowerCase()].join('\u001f');
          rootThemeVariableCounts.set(key, (rootThemeVariableCounts.get(key) || 0) + 1);
        }
        if (asset.path === 'src/ui/styles/14-legacy-consolidated-overrides.css' &&
            normalized(selector) === '#app .deck-empty-slot' &&
            ['color','border-color'].includes(decl.prop.toLowerCase())) {
          const key=decl.prop.toLowerCase();
          deckEmptySlotPropertyCounts.set(key,(deckEmptySlotPropertyCounts.get(key)||0)+1);
        }
        if (['#app #decks-screen #new-deck','#app #decks-screen #new-deck:hover'].includes(normalized(selector)) &&
            ['src/ui/styles/14-legacy-consolidated-overrides.css','src/ui/styles/17-cascade-ownership-and-component-fixes.css'].includes(asset.path) &&
            ['background','color','border-color','box-shadow'].includes(decl.prop.toLowerCase())) {
          const key=[asset.path,normalized(selector),decl.prop.toLowerCase()].join('\u001f');
          newDeckSurfaceCounts.set(key,(newDeckSurfaceCounts.get(key)||0)+1);
        }
        const duelCascadeOwners = {
          '#app #duel-screen .duel-top': { owner:'src/ui/styles/15-final-theme-camera-board-fixes.css', properties:['display','grid-template-rows','align-items','direction'] },
          '#app #duel-screen .duel-top .duel-gear': { owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css', properties:['padding','margin','background','border','box-shadow'] },
          '#app #duel-screen .duel-turn-info': { owner:'src/ui/styles/15-final-theme-camera-board-fixes.css', properties:['grid-column','grid-row','justify-self','align-self','direction','min-width','font-size'] },
          '#app #duel-screen #clock-label': { owner:'src/ui/styles/15-final-theme-camera-board-fixes.css', properties:['display'] }
        };
        const duelCascadeContract=duelCascadeOwners[normalized(selector)];
        if (duelCascadeContract && ['src/ui/styles/14-legacy-consolidated-overrides.css',duelCascadeContract.owner].includes(asset.path) &&
            duelCascadeContract.properties.includes(decl.prop.toLowerCase())) {
          const key=[asset.path,normalized(selector),decl.prop.toLowerCase(),conditions.join(' / ')].join('\u001f');
          duelCascadeOwnerCounts.set(key,(duelCascadeOwnerCounts.get(key)||0)+1);
        }
        const supplementalCascadeOwners = {
          '.catalog-advanced-filters label': {owner:'src/ui/styles/01-foundation-and-components.css',conditions:'',properties:['min-width']},
          '.catalog-advanced-filters .advanced-select': {owner:'src/ui/styles/11-buttons-and-controls.css',conditions:'',properties:['width','min-width']},
          '.screen.active': {owner:'src/ui/styles/13-setup-layout-and-motion.css',conditions:'',properties:['backface-visibility']},
          '#app #duel-screen .duel-top': {owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'@container app-frame (orientation:landscape) and (max-height:520px)',properties:['flex-direction']},
          '#app #duel-screen .duel-bottom': {owner:'src/ui/styles/16-duel-board-sizing.css',conditions:'@container app-frame (orientation:landscape) and (max-height:520px)',properties:['justify-content']},
          'html[data-theme="dark"] #app #decks-screen .delete-decks-icon': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['background','background-image','color','box-shadow','border-color']},
          'html[data-theme="amoled"] #app #decks-screen .delete-decks-icon': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['background','background-image','color','box-shadow','border-color']},
          '#app #duel-screen .duel-top .player-hud.opponent': {owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['grid-column','grid-row','min-width','margin','direction']},
          '#app #duel-screen .duel-top .player-hud.opponent .player-avatar': {owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['display','place-items']},
          '#app #duel-screen .duel-top .player-hud.opponent .player-info': {owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['display','grid-template-columns','min-width']},
          '#app #duel-screen .duel-top .player-hud.opponent .player-info b': {owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['display','line-height']},
          '#app #duel-screen .duel-top .player-hud.opponent .player-info small': {owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['display','font-size']},
          '#app #duel-screen .duel-top .player-hud.opponent .lp-readout': {owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['line-height','white-space','direction']},
          '#app #duel-screen .duel-top .player-hud.opponent .hud-meter': {owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['width','height']},
          '#app #duel-screen #context-orb': {owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['justify-content']}
        };
        const supplementalContract=supplementalCascadeOwners[normalized(selector)];
        if (supplementalContract && ['src/ui/styles/14-legacy-consolidated-overrides.css',supplementalContract.owner].includes(asset.path) &&
            supplementalContract.conditions===conditions.join(' / ') &&
            supplementalContract.properties.includes(decl.prop.toLowerCase())) {
          const key=[asset.path,normalized(selector),decl.prop.toLowerCase(),conditions.join(' / ')].join('\u001f');
          supplementalCascadeOwnerCounts.set(key,(supplementalCascadeOwnerCounts.get(key)||0)+1);
        }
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



const css14DominatedCascadeContracts = [
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--accent",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#e8ebee"
  },
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--accent-2",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#aeb5bb"
  },
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--gold",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#d8dde1"
  },
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--own",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#aeb5bb"
  },
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--opp",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#777f86"
  },
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--green",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#b8bec3"
  },
  {
    "selector": "#app[data-theme=\"amoled\"]",
    "property": "--accent",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#f1f1f1"
  },
  {
    "selector": "#app[data-theme=\"amoled\"]",
    "property": "--accent-2",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#aaa"
  },
  {
    "selector": "#app[data-theme=\"amoled\"]",
    "property": "--gold",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#e6e6e6"
  },
  {
    "selector": "#app[data-theme=\"amoled\"]",
    "property": "--own",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#bdbdbd"
  },
  {
    "selector": "#app[data-theme=\"amoled\"]",
    "property": "--opp",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#777"
  },
  {
    "selector": "#app[data-theme=\"amoled\"]",
    "property": "--green",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#bdbdbd"
  },
  {
    "selector": "#app .screen-head > button[data-back].icon-btn",
    "property": "color",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#f1f3f4"
  },
  {
    "selector": "#app button[data-back].icon-btn",
    "property": "color",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#f1f3f4"
  },
  {
    "selector": "#app .icon-btn:not(.add-deck-icon)",
    "property": "color",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#e8ebed"
  },
  {
    "selector": "#app .screen-head > button[data-back].icon-btn",
    "property": "background",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "linear-gradient(145deg,#24282c,#111315)"
  },
  {
    "selector": "#app button[data-back].icon-btn",
    "property": "background",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "linear-gradient(145deg,#24282c,#111315)"
  },
  {
    "selector": "#app .icon-btn:not(.add-deck-icon)",
    "property": "background",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "linear-gradient(145deg,#23272b,#121416)"
  },
  {
    "selector": "#app .screen-head > button[data-back].icon-btn",
    "property": "box-shadow",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "inset 0 1px #ffffff18,0 3px 8px #0007"
  },
  {
    "selector": "#app button[data-back].icon-btn",
    "property": "box-shadow",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "inset 0 1px #ffffff18,0 3px 8px #0007"
  },
  {
    "selector": "#app .icon-btn:not(.add-deck-icon)",
    "property": "box-shadow",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "inset 0 1px #ffffff12,0 3px 8px #0006"
  },
  {
    "selector": "#app .screen-head > button[data-back].icon-btn .icon",
    "property": "color",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#f1f3f4"
  },
  {
    "selector": "#app button[data-back].icon-btn .icon",
    "property": "color",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#f1f3f4"
  },
  {
    "selector": "#app .screen-head > button[data-back].icon-btn .icon",
    "property": "stroke",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#f1f3f4"
  },
  {
    "selector": "#app button[data-back].icon-btn .icon",
    "property": "stroke",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#f1f3f4"
  },
  {
    "selector": "#setup-screen .opponent-panel",
    "property": "min-width",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "0"
  },
  {
    "selector": "#setup-screen .opponent-panel",
    "property": "overflow",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "visible"
  },
  {
    "selector": "#setup-screen .opponent-row",
    "property": "align-items",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "stretch"
  },
  {
    "selector": "#setup-screen .opponent-row",
    "property": "min-height",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "126px"
  },
  {
    "selector": "#setup-screen .opponent-row .dice-btn",
    "property": "width",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "76px"
  },
  {
    "selector": "#setup-screen .opponent-row .dice-btn",
    "property": "min-width",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "76px"
  },
  {
    "selector": "#setup-screen .opponent-row .dice-btn",
    "property": "min-height",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "104px"
  },
  {
    "selector": "#setup-screen .opponent-row .dice-btn",
    "property": "z-index",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "1"
  },
  {
    "selector": "#setup-screen .character-track",
    "property": "height",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "126px"
  },
  {
    "selector": "#setup-screen .character-track",
    "property": "min-height",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "126px"
  },
  {
    "selector": "#setup-screen .character-track",
    "property": "overflow-x",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "auto"
  },
  {
    "selector": "#setup-screen .character-track",
    "property": "overflow-y",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "hidden"
  },
  {
    "selector": "#setup-screen .you-avatar",
    "property": "overflow",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "hidden"
  },
  {
    "selector": "#action-overlay .sheet",
    "property": "background",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "var(--surface-1,#141618)"
  },
  {
    "selector": "#action-overlay .sheet",
    "property": "border",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "1px solid var(--surface-border-strong,#687078)"
  },
  {
    "selector": "#action-overlay .sheet",
    "property": "box-shadow",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "0 22px 65px #000c"
  },
  {
    "selector": "#app[data-theme=\"dark\"] .glass",
    "property": "border-color",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/14-legacy-consolidated-overrides.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "#ffffff20"
  },
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--bg",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#0b0c0e"
  },
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--bg2",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#101214"
  },
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--panel",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#17191b"
  },
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--panel2",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#1c1e20"
  },
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--panel3",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#24272a"
  },
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--line",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "rgba(255,255,255,.12)"
  },
  {
    "selector": "#app[data-theme=\"dark\"]",
    "property": "--line2",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "rgba(255,255,255,.20)"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent",
    "property": "background",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "var(--surface-1)"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-avatar",
    "property": "overflow",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "hidden"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-info b",
    "property": "white-space",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "nowrap"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-info b",
    "property": "overflow",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "hidden"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-info b",
    "property": "text-overflow",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "ownerLayer": "app-overrides",
    "ownerImportant": true,
    "ownerValue": "ellipsis"
  }
];
for (const contract of css14DominatedCascadeContracts) {
  const matches = item => item.selector===contract.selector && item.property===contract.property &&
    item.conditions===contract.conditions && item.value===contract.ownerValue;
  const losingCount=records.filter(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
    item.layer===contract.loserLayer && item.important===contract.loserImportant && matches(item)).length;
  const ownerCount=records.filter(item=>item.file===contract.ownerFile &&
    item.layer===contract.ownerLayer && item.important===contract.ownerImportant && matches(item)).length;
  if(losingCount!==0 || ownerCount!==1)throw new Error('CSS14 dominated declaration contract failed for '+contract.selector+' '+contract.property+
    ': losing='+losingCount+' owner='+contract.ownerFile+' ownerCount='+ownerCount);
}


const css15Css16DominatedContracts = [
  {
    "selector": "#app #setup-screen .opponent-row .dice-btn",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "display",
      "place-items",
      "width",
      "min-width",
      "height",
      "min-height",
      "padding",
      "margin",
      "border",
      "border-radius",
      "color",
      "background",
      "background-image",
      "box-shadow",
      "filter"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #setup-screen .opponent-row .dice-btn>span:not(.dice-face)",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "display"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #setup-screen .opponent-row .dice-face",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "display",
      "place-items",
      "width",
      "height",
      "font-size"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #setup-screen .opponent-row .dice-face .icon",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "width",
      "height",
      "stroke"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #setup-screen .opponent-row .dice-btn:hover",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "background",
      "box-shadow",
      "filter"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #setup-screen .opponent-row .dice-btn:active",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "background",
      "box-shadow",
      "filter"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .duel-shell",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/16-duel-board-sizing.css",
    "ownerLayer": "app-overrides",
    "properties": [
      "gap"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .duel-top",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/16-duel-board-sizing.css",
    "ownerLayer": "app-overrides",
    "properties": [
      "gap"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen #open-game-settings",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "display",
      "place-items",
      "width",
      "min-width",
      "height",
      "min-height",
      "padding",
      "margin",
      "border",
      "border-radius",
      "background",
      "background-image",
      "color",
      "box-shadow",
      "filter"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen #open-game-settings::before",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "display",
      "content",
      "background",
      "box-shadow"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .duel-gear::before",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "display",
      "content",
      "background",
      "box-shadow"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen #open-game-settings::after",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "display",
      "content",
      "background",
      "box-shadow"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .duel-gear::after",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "display",
      "content",
      "background",
      "box-shadow"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen #open-game-settings .icon",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "width",
      "height",
      "stroke"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "box-shadow"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .own-hud",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/16-duel-board-sizing.css",
    "ownerLayer": "app-overrides",
    "properties": [
      "min-height",
      "padding",
      "gap"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .own-hud .player-avatar",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/16-duel-board-sizing.css",
    "ownerLayer": "app-overrides",
    "properties": [
      "width",
      "height"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .arena-mat",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/16-duel-board-sizing.css",
    "ownerLayer": "app-overrides",
    "properties": [
      "--g"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .arena-mat .center-strip",
    "conditions": "",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "properties": [
      "grid-row",
      "grid-column",
      "position",
      "display",
      "align-items",
      "justify-content",
      "min-width",
      "pointer-events"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .duel-top",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/16-duel-board-sizing.css",
    "ownerLayer": "app-overrides",
    "properties": [
      "grid-area"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .board-stage",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/16-duel-board-sizing.css",
    "ownerLayer": "app-overrides",
    "properties": [
      "grid-area"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .hand-row",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/16-duel-board-sizing.css",
    "ownerLayer": "app-overrides",
    "properties": [
      "grid-area"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .duel-bottom",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/16-duel-board-sizing.css",
    "ownerLayer": "app-overrides",
    "properties": [
      "grid-area"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .arena-mat",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "loserFile": "src/ui/styles/15-final-theme-camera-board-fixes.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/16-duel-board-sizing.css",
    "ownerLayer": "app-overrides",
    "properties": [
      "--mid"
    ],
    "sameFileLoserValue": null
  },
  {
    "selector": "#app #duel-screen .hand-row",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "loserFile": "src/ui/styles/16-duel-board-sizing.css",
    "loserLayer": "app-overrides",
    "ownerFile": "src/ui/styles/16-duel-board-sizing.css",
    "ownerLayer": "app-overrides",
    "properties": [
      "--hw"
    ],
    "sameFileLoserValue": "clamp(30px,5.4cqw,42px)"
  }
];
const cssDominatedAssetOrder = new Map(assets.map((asset,index)=>[asset.path,index]));
for (const contract of css15Css16DominatedContracts) {
  const loserOrder=cssDominatedAssetOrder.get(contract.loserFile),ownerOrder=cssDominatedAssetOrder.get(contract.ownerFile);
  if(loserOrder===undefined||ownerOrder===undefined||ownerOrder<loserOrder)throw new Error('Owner order invalid: '+contract.selector);
  for (const property of contract.properties) {
    const matching=(item,file,layer)=>item.file===file&&item.selector===contract.selector&&item.property===property&&
      item.conditions===contract.conditions&&item.layer===layer&&item.important===true;
    const losers=records.filter(item=>matching(item,contract.loserFile,contract.loserLayer)&&
      (contract.sameFileLoserValue===null||item.value===contract.sameFileLoserValue));
    const owners=records.filter(item=>matching(item,contract.ownerFile,contract.ownerLayer));
    if(losers.length!==0||owners.length!==1)throw new Error('Superseded CSS owner contract failed: '+contract.selector+' '+property+' old='+losers.length+' owner='+owners.length);
  }
}

const css14ExactSingleContracts = [
  {selector:'#app .catalog-panel',properties:['color','background','border-color']},
  {selector:'#app .catalog-selection-bar',properties:['color','background','border-color']},
  {selector:'#app .catalog-filter-drawer',properties:['color','background','border-color']},
  {selector:'#app .filter-popover',properties:['color','background','border-color']},
  {selector:'#app .deck-tile-art',properties:['color','background']},
  {selector:'#app .character-portrait',properties:['color','background']},
  {selector:'#app .library-item .character-portrait',properties:['color','background']},
  {selector:'#app .deck-tile-copy small',properties:['color']},
  {selector:'#app .deck-list-tools>span',properties:['color']},
  {selector:'#app .deck-list-title small',properties:['color']},
  {selector:'#app #context-orb',properties:['left','right']},
  {selector:'#app #decks-screen .deck-library-head > [data-back]',properties:['transform']},
  {selector:'#app .center-chip',properties:['color','border-color','background']},
  {selector:'#app .lp-readout',properties:['color']},
  {selector:'#app .arena-mat',properties:['background','box-shadow']},
  {selector:'#app .arena-mat .corner-pile',properties:['background','border','box-shadow']},
  {selector:'#app .arena-mat .facedown',properties:['background','border','box-shadow']},
  {selector:'#setup-screen .setup-bottom > .selected-opponent-card',properties:['display']},
  {selector:'#settings-screen .settings-grid',properties:['gap']},
  {selector:'#settings-screen .setting-row > div:first-child',properties:['flex']},
  {selector:'#action-overlay.overlay',properties:['background','backdrop-filter','-webkit-backdrop-filter']},
  {selector:'#app #character-library-screen .library-list',properties:['grid-template-columns']},
  {selector:'#app #decks-screen .preset-section .deck-tile-grid',properties:['grid-template-columns']},
  {selector:'#setup-screen .opponent-row',properties:['grid-template-columns','gap']},
  {selector:'body:has(#detail-overlay.open) #duel-screen .own-hud',properties:['visibility','opacity','pointer-events']},
  {selector:'body:has(#action-overlay.open) #duel-screen .own-hud',properties:['visibility','opacity','pointer-events']},
  {selector:'#app #decks-screen .deck-add-button',properties:['background-image']},
  {selector:'html[data-theme="dark"] #action-overlay .sheet',properties:['background','color','border-color']},
  {selector:'html[data-theme="amoled"] #action-overlay .sheet',properties:['background','color','border-color']},
  {selector:'html[data-theme="dark"] #action-overlay .sheet-action',properties:['background','border-color','color']},
  {selector:'html[data-theme="amoled"] #action-overlay .sheet-action',properties:['background','border-color','color']},
  {selector:'html[data-theme="dark"] #modal-backdrop .modal-card',properties:['background','color']},
  {selector:'html[data-theme="amoled"] #modal-backdrop .modal-card',properties:['background','color']}
];


const css14SupersededContracts = [
  {
    "selector": "#app[data-theme=\"amoled\"]",
    "property": "color",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "html[data-theme=\"dark\"] #modal-backdrop .modal-card",
    "property": "box-shadow",
    "conditions": "",
    "layer": "app-overrides",
    "important": true
  },
  {
    "selector": "html[data-theme=\"amoled\"] #modal-backdrop .modal-card",
    "property": "box-shadow",
    "conditions": "",
    "layer": "app-overrides",
    "important": true
  },
  {
    "selector": "#setup-screen .character-track",
    "property": "padding",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#setup-screen .character",
    "property": "min-height",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#setup-screen .character",
    "property": "padding",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .screen-scroll",
    "property": "width",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .screen-scroll",
    "property": "gap",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .setting-row",
    "property": "gap",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .setting-row",
    "property": "min-height",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .setting-row",
    "property": "padding",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .setting-row > div:first-child",
    "property": "gap",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .setting-row b",
    "property": "font-size",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-control b",
    "property": "font-size",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .setting-row b",
    "property": "line-height",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-control b",
    "property": "line-height",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .setting-row small",
    "property": "font-size",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-control small",
    "property": "font-size",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .setting-row small",
    "property": "line-height",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-control small",
    "property": "line-height",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .settings-audio",
    "property": "margin-top",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .settings-audio",
    "property": "padding",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .settings-audio h2",
    "property": "font-size",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .audio-sound-row",
    "property": "min-height",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-control",
    "property": "padding",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-control-head",
    "property": "gap",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-volume-row",
    "property": "grid-template-columns",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-volume-row",
    "property": "gap",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-volume-row",
    "property": "min-height",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-volume-row",
    "property": "margin-top",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-volume-row",
    "property": "font-size",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-volume-row output",
    "property": "font-size",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#editor-screen .catalog-page-shell",
    "property": "min-height",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-volume-row input[type=range]",
    "property": "min-height",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-volume-row input[type=range]::-webkit-slider-runnable-track",
    "property": "height",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-volume-row input[type=range]::-webkit-slider-thumb",
    "property": "width",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-volume-row input[type=range]::-webkit-slider-thumb",
    "property": "height",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .music-volume-row input[type=range]::-webkit-slider-thumb",
    "property": "margin-top",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .screen-scroll",
    "property": "gap",
    "conditions": "@media (orientation:landscape) and (max-height:520px)",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .setting-row",
    "property": "min-height",
    "conditions": "@media (orientation:landscape) and (max-height:520px)",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#settings-screen .settings-audio",
    "property": "padding-top",
    "conditions": "@media (orientation:landscape) and (max-height:520px)",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#app[data-theme=\"dark\"]::before",
    "property": "background",
    "conditions": "",
    "layer": "app-overrides",
    "important": true
  },
  {
    "selector": "#app[data-theme=\"dark\"] .glass",
    "property": "background",
    "conditions": "",
    "layer": "app-overrides",
    "important": true
  }
];
for (const contract of css14SupersededContracts) {
  const count=records.filter(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
    item.selector===contract.selector && item.property===contract.property &&
    item.conditions===contract.conditions && item.layer===contract.layer &&
    item.important===contract.important).length;
  if(count!==1)throw new Error('CSS14 superseded cascade entry must have one surviving declaration: '+contract.selector+' '+contract.property+' conditions='+contract.conditions+' count='+count);
}



const css14LaterOwnerContracts = [
  {
    "selector": "#app #duel-screen .duel-top",
    "property": "grid-template-columns",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top",
    "property": "gap",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/16-duel-board-sizing.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent",
    "property": "justify-self",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent",
    "property": "width",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent",
    "property": "max-width",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent",
    "property": "display",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent",
    "property": "gap",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent",
    "property": "padding",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent",
    "property": "border-radius",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-avatar",
    "property": "width",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/16-duel-board-sizing.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-avatar",
    "property": "min-width",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/16-duel-board-sizing.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-avatar",
    "property": "height",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/16-duel-board-sizing.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-avatar",
    "property": "border-radius",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-info",
    "property": "gap",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-info b",
    "property": "font-size",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-info small",
    "property": "line-height",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-info small",
    "property": "color",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .lp-readout",
    "property": "font-size",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .lp-readout",
    "property": "font-weight",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .hud-meter",
    "property": "position",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .hud-meter",
    "property": "inset",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen #context-orb",
    "property": "min-width",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen #context-orb",
    "property": "width",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen #context-orb",
    "property": "height",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen #context-orb",
    "property": "padding",
    "conditions": "",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/15-final-theme-camera-board-fixes.css"
  },
  {
    "selector": "#app #duel-screen .duel-shell",
    "property": "grid-template-columns",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/16-duel-board-sizing.css"
  },
  {
    "selector": "#app #duel-screen .duel-shell",
    "property": "grid-template-rows",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/16-duel-board-sizing.css"
  },
  {
    "selector": "#app #duel-screen .duel-top",
    "property": "grid-area",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/16-duel-board-sizing.css"
  },
  {
    "selector": "#app #duel-screen .board-stage",
    "property": "grid-area",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/16-duel-board-sizing.css"
  },
  {
    "selector": "#app #duel-screen .hand-row",
    "property": "grid-area",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/16-duel-board-sizing.css"
  },
  {
    "selector": "#app #duel-screen .duel-bottom",
    "property": "grid-area",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/16-duel-board-sizing.css"
  },
  {
    "selector": "#app #duel-screen .duel-bottom",
    "property": "align-items",
    "conditions": "@container app-frame (orientation:landscape) and (max-height:520px)",
    "layer": "app-overrides",
    "important": true,
    "owner": "src/ui/styles/16-duel-board-sizing.css"
  }
];
const cssAssetOrder = new Map(assets.map((asset,index)=>[asset.path,index]));
const css14AssetOrder = cssAssetOrder.get('src/ui/styles/14-legacy-consolidated-overrides.css');
for (const contract of css14LaterOwnerContracts) {
  const matches = item => item.selector===contract.selector && item.property===contract.property &&
    item.conditions===contract.conditions && item.layer===contract.layer && item.important===contract.important;
  const legacyCount=records.filter(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' && matches(item)).length;
  const ownerIndex=cssAssetOrder.get(contract.owner);
  const ownerCount=records.filter(item=>item.file===contract.owner && matches(item)).length;
  if(legacyCount!==0 || !(ownerIndex>css14AssetOrder) || ownerCount!==1) {
    throw new Error('CSS14 later-file owner contract failed for '+contract.selector+' '+contract.property+
      ': legacy='+legacyCount+' owner='+contract.owner+' ownerCount='+ownerCount);
  }
}

for (const contract of css14ExactSingleContracts) {
  for (const property of contract.properties) {
    const count=records.filter(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
      item.selector===contract.selector && item.property===property && item.conditions==='').length;
    if(count!==1)throw new Error('CSS14 duplicate property should have one remaining declaration: '+contract.selector+' '+property+' count='+count);
  }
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

const expectedCharacterGeometry = {
  '#app #decks-screen .deck-tile.character-template-tile': {
    'aspect-ratio':'.65/1',
    'grid-template-rows':'65% minmax(0,1fr)'
  },
  '#app #decks-screen .character-template-tile .deck-tile-art': {
    'width':'100%',
    'height':'auto',
    'aspect-ratio':'1 / 1',
    'max-height':'100%'
  },
  '#app #character-library-screen .library-item': {
    'aspect-ratio':'.65/1',
    'grid-template-rows':'65% auto auto'
  },
  '#app #character-library-screen .library-character-art': {
    'width':'100%',
    'height':'auto',
    'aspect-ratio':'1 / 1',
    'max-height':'100%'
  }
};
for (const [selector, expected] of Object.entries(expectedCharacterGeometry)) {
  const entry = characterGeometryRules.get(selector);
  if (!entry || entry.count !== 1) {
    throw new Error('character tile geometry must have one CSS14 rule for '+selector+'; found '+(entry?.count||0));
  }
  const declarations = entry.declarations[0];
  for (const [property, value] of Object.entries(expected)) {
    if (declarations[property]?.value !== value) {
      throw new Error('character tile geometry mismatch for '+selector+' '+property+': '+(declarations[property]?.value||'(missing)')+'; expected '+value);
    }
  }
}

for (const selector of ['#app .catalog-category-tabs button']) {
  const count=themeSurfaceRuleCounts.get(selector)||0;
  if(count!==1)throw new Error('final theme surface selector must have one CSS14 rule: '+selector+' count='+count);
}

for (const selector of ['#app .player-hud','#app .own-hud']) {
  const count=hudSurfaceRuleCounts.get(selector)||0;
  if(count!==1)throw new Error('HUD surface rule must occur once in CSS17: '+selector+' count='+count);
}

const canonicalFilterGeometrySelectors = ['.filter-trigger','.filter-trigger-icon','.filter-count'];
for (const selector of canonicalFilterGeometrySelectors) {
  const owners=filterGeometryOwners.get(selector)||new Set();
  if (!owners.has('src/ui/styles/13-setup-layout-and-motion.css') ||
      owners.has('src/ui/styles/14-legacy-consolidated-overrides.css')) {
    throw new Error('filter geometry must stay in CSS13 and not be duplicated in CSS14: '+selector+' owners='+[...owners].join(', '));
  }
}

const canonicalDeckSurfaceSelectors = [
  '#app .deck-tile','#app .deck-tile:hover','#app .deck-tile.selected',
  '#app .library-item','#app .character'
];
for (const selector of canonicalDeckSurfaceSelectors) {
  const count=deckSurfaceRuleCounts.get(selector)||0;
  if(count!==1)throw new Error('deck surface selector must have one CSS14 owner rule: '+selector+' count='+count);
}

for (const property of ['color','border-color']) {
  const count=deckEmptySlotPropertyCounts.get(property)||0;
  if(count!==1)throw new Error('deck empty slot must have one CSS14 '+property+' declaration; count='+count);
}

for (const selector of ['#app #decks-screen #new-deck','#app #decks-screen #new-deck:hover']) {
  for (const property of ['background','color','border-color']) {
    const css14=newDeckSurfaceCounts.get(['src/ui/styles/14-legacy-consolidated-overrides.css',selector,property].join('\u001f'))||0;
    const css17=newDeckSurfaceCounts.get(['src/ui/styles/17-cascade-ownership-and-component-fixes.css',selector,property].join('\u001f'))||0;
    if(css14!==0||css17!==1)throw new Error('new-deck '+property+' must be owned only by CSS17 for '+selector+'; CSS14='+css14+' CSS17='+css17);
  }
}
const newDeckShadowCount=newDeckSurfaceCounts.get(['src/ui/styles/14-legacy-consolidated-overrides.css','#app #decks-screen #new-deck','box-shadow'].join('\u001f'))||0;
if(newDeckShadowCount!==1)throw new Error('new-deck shadow must remain one CSS14 declaration; found '+newDeckShadowCount);

const canonicalSurfaceSelectors = [
  '#app .filter-tab.active','#app .subfilter-tab.active','#app .phase-step.active',
  '#app .home-action-icon','#app .player-hud','#app .own-hud', '#app .filter-trigger'
];
for (const selector of canonicalSurfaceSelectors) {
  const legacy=canonicalSurfaceRuleCounts.get(['src/ui/styles/14-legacy-consolidated-overrides.css',selector].join('\u001f'))||0;
  const owner=canonicalSurfaceRuleCounts.get(['src/ui/styles/17-cascade-ownership-and-component-fixes.css',selector].join('\u001f'))||0;
  if(legacy!==0||owner!==1)throw new Error('surface styling must be owned only by CSS17: '+selector+' CSS14='+legacy+' CSS17='+owner);
}

const duelCascadeOwnership = [
  { selector:'#app #duel-screen .duel-top', owner:'src/ui/styles/15-final-theme-camera-board-fixes.css', conditions:'', properties:['display','grid-template-rows','align-items','direction'] },
  { selector:'#app #duel-screen .duel-top .duel-gear', owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css', conditions:'', properties:['padding','margin','background','border','box-shadow'] },
  { selector:'#app #duel-screen .duel-turn-info', owner:'src/ui/styles/15-final-theme-camera-board-fixes.css', conditions:'', properties:['grid-column','grid-row','justify-self','align-self','direction','min-width','font-size'] },
  { selector:'#app #duel-screen #clock-label', owner:'src/ui/styles/15-final-theme-camera-board-fixes.css', conditions:'', properties:['display'] }
];
for (const contract of duelCascadeOwnership) {
  for (const property of contract.properties) {
    const context=contract.conditions||'';
    const legacy=duelCascadeOwnerCounts.get(['src/ui/styles/14-legacy-consolidated-overrides.css',contract.selector,property,context].join('\u001f'))||0;
    const owner=duelCascadeOwnerCounts.get([contract.owner,contract.selector,property,context].join('\u001f'))||0;
    if(legacy!==0||owner!==1)throw new Error('duel cascade declaration must be owned only by '+contract.owner+': '+contract.selector+' '+property+' CSS14='+legacy+' owner='+owner);
  }
}

const supplementalCascadeOwnership = [
  {selector:'.catalog-advanced-filters label',owner:'src/ui/styles/01-foundation-and-components.css',conditions:'',properties:['min-width']},
  {selector:'.catalog-advanced-filters .advanced-select',owner:'src/ui/styles/11-buttons-and-controls.css',conditions:'',properties:['width','min-width']},
  {selector:'.screen.active',owner:'src/ui/styles/13-setup-layout-and-motion.css',conditions:'',properties:['backface-visibility']},
  {selector:'#app #duel-screen .duel-top',owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'@container app-frame (orientation:landscape) and (max-height:520px)',properties:['flex-direction']},
  {selector:'#app #duel-screen .duel-bottom',owner:'src/ui/styles/16-duel-board-sizing.css',conditions:'@container app-frame (orientation:landscape) and (max-height:520px)',properties:['justify-content']},
  {selector:'html[data-theme="dark"] #app #decks-screen .delete-decks-icon',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['background','background-image','color','box-shadow','border-color']},
  {selector:'html[data-theme="amoled"] #app #decks-screen .delete-decks-icon',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['background','background-image','color','box-shadow','border-color']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent',owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['grid-column','grid-row','min-width','margin','direction']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .player-avatar',owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['display','place-items']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .player-info',owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['display','grid-template-columns','min-width']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .player-info b',owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['display','line-height']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .player-info small',owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['display','font-size']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .lp-readout',owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['line-height','white-space','direction']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .hud-meter',owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['width','height']},
  {selector:'#app #duel-screen #context-orb',owner:'src/ui/styles/15-final-theme-camera-board-fixes.css',conditions:'',properties:['justify-content']}
];
for (const contract of supplementalCascadeOwnership) {
  for (const property of contract.properties) {
    const context=contract.conditions||'';
    const legacy=supplementalCascadeOwnerCounts.get(['src/ui/styles/14-legacy-consolidated-overrides.css',contract.selector,property,context].join('\u001f'))||0;
    const owner=supplementalCascadeOwnerCounts.get([contract.owner,contract.selector,property,context].join('\u001f'))||0;
    if(legacy!==0||owner!==1)throw new Error('supplemental CSS declaration must be owned only by '+contract.owner+': '+contract.selector+' '+property+' CSS14='+legacy+' owner='+owner+' conditions='+context);
  }
}

const expectedThemeBackgrounds = [
  '#app[data-theme="dark"]','body:has(#app[data-theme="dark"])','html:has(#app[data-theme="dark"])',
  '#app[data-theme="amoled"]','body:has(#app[data-theme="amoled"])','html:has(#app[data-theme="amoled"])'
];
for (const selector of expectedThemeBackgrounds) {
  const count=themeBackgroundCounts.get(selector)||0;
  if(count!==1)throw new Error('theme background must have exactly one CSS14 owner: '+selector+' count='+count);
}

const rootThemeProperties = [
  '--surface-0','--surface-1','--surface-2','--surface-3',
  '--surface-card','--surface-art','--surface-border','--surface-border-strong',
  '--surface-hover','--text-main','--text-muted','--text-quiet','--arena-base','color-scheme'
];
for (const selector of ['html[data-theme="dark"]','html[data-theme="amoled"]']) {
  for (const property of rootThemeProperties) {
    const count = rootThemeVariableCounts.get([selector,property].join('\u001f')) || 0;
    if (count !== 1) throw new Error('root theme token must be declared once in CSS14: '+selector+' '+property+' count='+count);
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
  characterGeometryRules: Object.fromEntries([...characterGeometryRules].map(([key,value]) => [key,{count:value.count}])),
  rootThemeVariableCounts: Object.fromEntries([...rootThemeVariableCounts].map(([key,value]) => [key,value])),
  deckSurfaceRuleCounts: Object.fromEntries([...deckSurfaceRuleCounts].map(([key,value]) => [key,value])),
  filterGeometryOwners: Object.fromEntries([...filterGeometryOwners].map(([key,value]) => [key,[...value]])),
  hudSurfaceRuleCounts: Object.fromEntries([...hudSurfaceRuleCounts].map(([key,value]) => [key,value])),
  themeSurfaceRuleCounts: Object.fromEntries([...themeSurfaceRuleCounts].map(([key,value]) => [key,value])),
  canonicalSurfaceRuleCounts: Object.fromEntries([...canonicalSurfaceRuleCounts].map(([key,value]) => [key,value])),
  duelCascadeOwnerCounts: Object.fromEntries([...duelCascadeOwnerCounts].map(([key,value]) => [key,value])),
  supplementalCascadeOwnerCounts: Object.fromEntries([...supplementalCascadeOwnerCounts].map(([key,value]) => [key,value])),
  css14ExactSingleContracts: css14ExactSingleContracts.map(contract => ({selector:contract.selector,properties:contract.properties})),
  themeBackgroundCounts: Object.fromEntries([...themeBackgroundCounts].map(([key,value]) => [key,value])),
  deckEmptySlotPropertyCounts: Object.fromEntries([...deckEmptySlotPropertyCounts].map(([key,value]) => [key,value])),
  newDeckSurfaceCounts: Object.fromEntries([...newDeckSurfaceCounts].map(([key,value]) => [key,value])),
  allConflicts: conflicts.sort((a, b) => b.occurrences - a.occurrences),
  allExactRepeats: exactRepeats.sort((a, b) => b.occurrences - a.occurrences),
  css14Conflicts: conflicts.filter(item => item.files.includes('src/ui/styles/14-legacy-consolidated-overrides.css')).sort((a, b) => b.occurrences - a.occurrences),
  css14ExactRepeats: exactRepeats.filter(item => item.files.includes('src/ui/styles/14-legacy-consolidated-overrides.css')).sort((a, b) => b.occurrences - a.occurrences),
  topConflicts: conflicts.slice(0, 80),
  topExactRepeats: exactRepeats.slice(0, 80),
  topSelectors
};
await mkdir('artifacts', { recursive: true });
await writeFile('artifacts/css-ownership-report.json', JSON.stringify(report, null, 2));


const obsoleteBackButtonIconDeclarations = ['color','stroke'];
for (const property of obsoleteBackButtonIconDeclarations) {
  const selector='#app button[data-back].icon-btn .icon';
  const css15Count=records.filter(item=>item.file==='src/ui/styles/15-final-theme-camera-board-fixes.css' &&
    item.selector===selector && item.property===property && item.conditions==='').length;
  const css14OwnerCount=records.filter(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
    item.selector===selector && item.property===property && item.conditions==='' &&
    item.layer==='base' && item.important===true && item.value==='#f1f3f4').length;
  if(css15Count!==0 || css14OwnerCount!==1)throw new Error('Back-button icon cascade owner mismatch for '+property+': CSS15='+css15Count+' CSS14 base owner='+css14OwnerCount);
}



const css21DominatedContracts = [
  {selector:'body:has(#app[data-theme="dark"]) .custom-select-menu',property:'background',ownerValue:'#141618',ownerLine:227,important:true},
  {selector:'body:has(#app[data-theme="dark"]) .custom-select-menu',property:'color',ownerValue:'#f2f3f4',ownerLine:227,important:true},
  {selector:'body:has(#app[data-theme="dark"]) .custom-select-menu',property:'border-color',ownerValue:'#3a4045',ownerLine:227,important:true},
  {selector:'body:has(#app[data-theme="amoled"]) .custom-select-menu',property:'background',ownerValue:'#000',ownerLine:231,important:true},
  {selector:'body:has(#app[data-theme="amoled"]) .custom-select-menu',property:'color',ownerValue:'#f5f5f5',ownerLine:231,important:true},
  {selector:'body:has(#app[data-theme="amoled"]) .custom-select-menu',property:'border-color',ownerValue:'#292929',ownerLine:231,important:true},
  {selector:'#settings-screen .setting-row .custom-select-shell',property:'flex',ownerValue:'0 0 min(46%,320px)',ownerLine:191,important:false}
];
for (const contract of css21DominatedContracts) {
  const base=item=>item.file==='src/ui/styles/21-custom-select-components.css' &&
    item.selector===contract.selector && item.property===contract.property &&
    item.conditions==='' && item.layer==='app-overrides' && item.important===contract.important;
  const all=records.filter(base);
  const owner=all.filter(item=>item.line===contract.ownerLine&&item.value===contract.ownerValue).length;
  if(all.length!==1||owner!==1)throw new Error('CSS21 superseded contract failed for '+contract.selector+' '+contract.property+
    ': total='+all.length+' expected owner at line='+contract.ownerLine+' value='+contract.ownerValue);
}


const sameFileDuplicateCleanupContracts = [
  {selector:'0%',property:'transform',conditions:'@keyframes homeAurora',layer:'base',value:'translate3d(-2%,1%,0) scale(1)',important:false},
  {selector:'100%',property:'transform',conditions:'@keyframes homeAurora',layer:'base',value:'translate3d(3%,-2%,0) scale(1.08)',important:false},
  {selector:'.card-grid',property:'gap',conditions:'@container app-frame (max-width:900px) and (orientation:landscape)',layer:'base',value:'5px',important:false},
  {selector:'.screen-scroll',property:'min-width',conditions:'',layer:'app-overrides',value:'0',important:false}
];
for (const contract of sameFileDuplicateCleanupContracts) {
  const count=records.filter(item=>item.file===(
    contract.conditions==='@keyframes homeAurora'?'src/ui/styles/01-foundation-and-components.css':
    contract.conditions.startsWith('@container')?'src/ui/styles/02-layout-and-responsive.css':
    'src/ui/styles/13-setup-layout-and-motion.css') &&
    item.selector===contract.selector && item.property===contract.property &&
    item.conditions===contract.conditions && item.layer===contract.layer &&
    item.value===contract.value && item.important===contract.important).length;
  if(count!==1)throw new Error('Same-file exact duplicate cleanup contract failed for '+contract.selector+' '+contract.property+
    ': expected 1 surviving declaration, found '+count);
}



const css05SameFileCascadeOwners = [
  {selector:'.arena-mat',property:'--cw',conditions:'',value:'calc(var(--ch) * 59 / 86)'},
  {selector:'.arena-mat',property:'--ch',conditions:'',value:'min(calc((100cqh - 7 * var(--g) - var(--mid,42px)) / 4),calc((100cqw - 10 * var(--g)) / 7))'},
  {selector:'.arena-mat',property:'grid-template-columns',conditions:'',value:'repeat(7,var(--ch))'},
  {selector:'.zone-row',property:'grid-template-columns',conditions:'',value:'repeat(5,var(--ch))'},
  {selector:'.duel-shell',property:'grid-template-columns',conditions:'@container app-frame (orientation:landscape) and (max-height:520px)',value:'150px minmax(0,1fr)'}
];
for (const contract of css05SameFileCascadeOwners) {
  const found=records.filter(item=>item.file==='src/ui/styles/05-duel-board.css' &&
    item.selector===contract.selector && item.property===contract.property &&
    item.conditions===contract.conditions && item.layer==='board' && !item.important);
  if(found.length!==1||found[0].value!==contract.value) {
    throw new Error('CSS05 same-file cascade owner changed for '+contract.selector+' '+contract.property+
      ': count='+found.length+' expected value='+contract.value);
  }
}



const finalContextualOwnerContracts = [
  {file:'src/ui/styles/02-layout-and-responsive.css',selector:'.catalog-card',property:'height',conditions:'@container app-frame (max-width:900px) and (orientation:landscape)',layer:'base',value:'clamp(88px,22cqh,100px)',important:false},
  {file:'src/ui/styles/02-layout-and-responsive.css',selector:'.catalog-card',property:'padding',conditions:'@container app-frame (max-width:900px) and (orientation:landscape)',layer:'base',value:'4px',important:false},
  {file:'src/ui/styles/02-layout-and-responsive.css',selector:'.catalog-card',property:'gap',conditions:'@container app-frame (max-width:900px) and (orientation:landscape)',layer:'base',value:'6px',important:false},
  {file:'src/ui/styles/02-layout-and-responsive.css',selector:'.catalog-card .card-art',property:'width',conditions:'@container app-frame (max-width:900px) and (orientation:landscape)',layer:'base',value:'clamp(48px,5.8cqw,56px)',important:false},
  {file:'src/ui/styles/09-duel-presentation.css',selector:'#context-orb',property:'border',conditions:'',layer:'app-overrides',value:'3px solid transparent',important:false},
  {file:'src/ui/styles/13-setup-layout-and-motion.css',selector:'.filter-tab',property:'unicode-bidi',conditions:'',layer:'app-overrides',value:'plaintext',important:false},
  {file:'src/ui/styles/13-setup-layout-and-motion.css',selector:'.subfilter-tab',property:'unicode-bidi',conditions:'',layer:'app-overrides',value:'plaintext',important:false},
  {file:'src/ui/styles/13-setup-layout-and-motion.css',selector:'.btn',property:'unicode-bidi',conditions:'',layer:'app-overrides',value:'isolate',important:false},
  {file:'src/ui/styles/13-setup-layout-and-motion.css',selector:'.filter-trigger',property:'unicode-bidi',conditions:'',layer:'app-overrides',value:'isolate',important:false}
];
for (const contract of finalContextualOwnerContracts) {
  const count=records.filter(item=>item.file===contract.file&&
    item.selector===contract.selector&&item.property===contract.property&&
    item.conditions===contract.conditions&&item.layer===contract.layer&&
    item.value===contract.value&&item.important===contract.important).length;
  if(count!==1)throw new Error('Contextual owner contract failed for '+contract.selector+' '+contract.property+
    ': expected one '+contract.value+', found '+count);
}



const css05SplitSharedRuleOwners = [
  {selector:'.player-hud',property:'--c',value:'var(--opp)'},
  {selector:'.own-hud',property:'--c',value:'var(--own)'},
  {selector:'.zone',property:'width',value:'var(--ch)'},
  {selector:'.pile-btn',property:'width',value:'var(--cw)'}
];
for (const contract of css05SplitSharedRuleOwners) {
  const count=records.filter(item=>item.file==='src/ui/styles/05-duel-board.css' &&
    item.selector===contract.selector && item.property===contract.property &&
    item.conditions==='' && item.layer==='board' && !item.important &&
    item.value===contract.value).length;
  if(count!==1)throw new Error('CSS05 split shared-rule owner failed for '+contract.selector+' '+contract.property+
    ': expected '+contract.value+', found '+count);
}


/* Focused ownership contracts for the final CSS cascade audit. */
const opponentAvatarSelector = '#app #duel-screen .duel-top .player-hud.opponent .player-avatar';
for (const property of ['width','min-width','height','min-height']) {
  const css15 = records.filter(item => item.file === 'src/ui/styles/15-final-theme-camera-board-fixes.css' &&
    item.selector === opponentAvatarSelector && item.property === property && item.conditions === '');
  const css16 = records.filter(item => item.file === 'src/ui/styles/16-duel-board-sizing.css' &&
    item.selector === opponentAvatarSelector && item.property === property && item.conditions === '' &&
    item.layer === 'app-overrides' && item.important === true && item.value === '34px');
  if (css15.length !== 0 || css16.length !== 1) {
    throw new Error('Opponent avatar size must be owned only by CSS16 at 34px: '+property+
      ' CSS15='+css15.length+' CSS16='+css16.length);
  }
}
const ownAvatarSelector = '#app #duel-screen #own-avatar';
for (const property of ['width','min-width','height','min-height']) {
  const own = records.filter(item => item.file === 'src/ui/styles/15-final-theme-camera-board-fixes.css' &&
    item.selector === ownAvatarSelector && item.property === property && item.conditions === '' &&
    item.layer === 'app-overrides' && item.important === true && item.value === '38px');
  if (own.length !== 1) {
    throw new Error('Own-player avatar must retain its explicit 38px owner: '+property+' count='+own.length);
  }
}
for (const [theme] of [['dark'],['amoled']]) {
  const selector = 'html[data-theme="'+theme+'"] #app button[data-back].icon-btn';
  for (const property of ['color','background','background-image','box-shadow']) {
    const duplicate = records.filter(item => item.file === 'src/ui/styles/15-final-theme-camera-board-fixes.css' &&
      item.selector === selector && item.property === property && item.conditions === '');
    const owner = records.filter(item => item.file === 'src/ui/styles/17-cascade-ownership-and-component-fixes.css' &&
      item.selector === selector && item.property === property && item.conditions === '' &&
      item.layer === 'base' && item.important === true);
    if (duplicate.length !== 0 || owner.length !== 1) {
      throw new Error('Back-button theme value must be owned by CSS17: '+theme+' '+property+
        ' CSS15='+duplicate.length+' CSS17='+owner.length);
    }
  }
  const retained = records.filter(item => item.file === 'src/ui/styles/15-final-theme-camera-board-fixes.css' &&
    item.selector === selector && item.property === 'border' && item.value.startsWith('1px solid ') &&
    item.important === true);
  if (retained.length !== 1) throw new Error('Back-button border width/style fallback must remain for '+theme);
}
for (const [theme, expectedBackground, expectedBorder] of [
  ['dark','#1b1e21','#3a4045'],
  ['amoled','#050505','#292929']
]) {
  const selector = 'html[data-theme="'+theme+'"] #app #duel-screen .own-hud';
  const stale = records.filter(item => item.file === 'src/ui/styles/15-final-theme-camera-board-fixes.css' &&
    item.selector === selector && item.conditions === '');
  const canonical = records.filter(item => item.file === 'src/ui/styles/17-cascade-ownership-and-component-fixes.css' &&
    item.selector === selector && item.conditions === '' && item.layer === 'base' && item.important === true &&
    ((item.property === 'background' && item.value === expectedBackground) ||
     (item.property === 'border-color' && item.value === expectedBorder)));
  if (stale.length !== 0 || canonical.length !== 2) {
    throw new Error('Own HUD theme must have CSS17 as the sole contextual owner: '+theme+
      ' CSS15='+stale.length+' CSS17='+canonical.length);
  }
}

/* Canonical screen animation ownership contract. */
const legacyScreenMotion = records.filter(item =>
  (item.file === 'src/ui/styles/01-foundation-and-components.css' && item.selector === '.screen' && item.property === 'animation') ||
  (item.file === 'src/ui/styles/13-setup-layout-and-motion.css' && item.selector === '.screen.active' && item.property === 'animation') ||
  ((item.selector === 'from' || item.selector === 'to') && item.conditions === '@keyframes screenIn')
);
if (legacyScreenMotion.length !== 0) throw new Error('Legacy screenIn animations must be removed; CSS14 owns screen entry');
const canonicalScreenAnimation = records.filter(item =>
  item.file === 'src/ui/styles/14-legacy-consolidated-overrides.css' && item.selector === '.screen.active' && item.property === 'animation' &&
  item.conditions === '' && item.layer === 'app-overrides' && item.value.startsWith('ux-screen-enter ')
);
if (canonicalScreenAnimation.length !== 1) throw new Error('CSS14 must be the sole active-screen animation owner; found '+canonicalScreenAnimation.length);
const reducedMotionScreenRule = records.filter(item =>
  item.file === 'src/ui/styles/14-legacy-consolidated-overrides.css' && item.selector === '.screen.active' && item.property === 'animation' &&
  item.conditions === '@media (prefers-reduced-motion:reduce)' && item.value === 'none' && item.important === true
);
if (reducedMotionScreenRule.length !== 1) throw new Error('Canonical screen animation must retain its reduced-motion override');

/* CSS05 is the sole owner of duel board grid placements. */
const boardGridPlacements = [
  {selector:'.pile-deck-opponent',column:'1',row:'1',transform:'rotate(-11deg)'},
  {selector:'.pile-extra-opponent',column:'7',row:'1',transform:'rotate(11deg)'},
  {selector:'.pile-extra-own',column:'1',row:'5',transform:'rotate(-11deg)'},
  {selector:'.pile-deck-own',column:'7',row:'5',transform:'rotate(11deg)'},
  {selector:'.opponent-side-stack',column:'1',row:'2'},
  {selector:'.own-side-stack',column:'7',row:'4'},
  {selector:'.field-opponent',column:'7',row:'2'},
  {selector:'.field-own',column:'1',row:'4'}
];
for (const contract of boardGridPlacements) {
  for (const [property,value] of [['grid-column',contract.column],['grid-row',contract.row]]) {
    const stale = records.filter(item => item.file === 'src/ui/styles/01-foundation-and-components.css' &&
      item.selector === contract.selector && item.property === property && item.conditions === '');
    const owner = records.filter(item => item.file === 'src/ui/styles/05-duel-board.css' &&
      item.selector === contract.selector && item.property === property && item.conditions === '' &&
      item.layer === 'board' && item.important === false && item.value === value);
    if (stale.length !== 0 || owner.length !== 1) throw new Error('CSS05 board placement owner mismatch: '+contract.selector+' '+property+' base='+stale.length+' board='+owner.length);
  }
  if (contract.transform) {
    const transform = records.filter(item => item.file === 'src/ui/styles/01-foundation-and-components.css' &&
      item.selector === contract.selector && item.property === 'transform' && item.value === contract.transform);
    if (transform.length !== 1) throw new Error('Board pile rotation must remain intact: '+contract.selector);
  }
}

/* Single-owner assertions for shared setup/control alignment values. */
const setupControlOwners = [
  {selector:'.setup-bottom',property:'align-items',value:'center',owner:'src/ui/styles/01-foundation-and-components.css'},
  {selector:'.lp-options',property:'justify-content',value:'center',owner:'src/ui/styles/01-foundation-and-components.css'},
  {selector:'.start-wrap',property:'justify-content',value:'center',owner:'src/ui/styles/01-foundation-and-components.css'},
  {selector:'.filter-trigger',property:'align-items',value:'center',owner:'src/ui/styles/01-foundation-and-components.css'},
  {selector:'.filter-trigger',property:'justify-content',value:'center',owner:'src/ui/styles/01-foundation-and-components.css'},
  {selector:'.filter-trigger',property:'gap',value:'8px',owner:'src/ui/styles/01-foundation-and-components.css'},
  {selector:'.btn',property:'align-items',value:'center',owner:'src/ui/styles/11-buttons-and-controls.css'},
  {selector:'.btn',property:'justify-content',value:'center',owner:'src/ui/styles/11-buttons-and-controls.css'},
  {selector:'.lp-choice',property:'direction',value:'ltr',owner:'src/ui/styles/11-buttons-and-controls.css'},
  {selector:'.filter-tabs',property:'align-items',value:'center',owner:'src/ui/styles/11-buttons-and-controls.css'}
];
for (const contract of setupControlOwners) {
  const legacy = records.filter(item => item.file === 'src/ui/styles/13-setup-layout-and-motion.css' &&
    item.selector === contract.selector && item.property === contract.property && item.conditions === '');
  const owner = records.filter(item => item.file === contract.owner && item.selector === contract.selector &&
    item.property === contract.property && item.conditions === '' && item.value === contract.value);
  if (legacy.length !== 0 || owner.length !== 1) throw new Error('Setup/control style ownership mismatch: '+contract.selector+' '+contract.property+' legacy='+legacy.length+' owner='+owner.length);
}

/* button:active filter suppression preserves transform press feedback. */
const touchFilter = records.filter(item => item.file === 'src/ui/styles/08-touch-and-hit-testing.css' &&
  item.selector === 'button:active' && item.property === 'filter' && item.value === 'brightness(1.2)' && item.conditions === '');
const filterOverride = records.filter(item => item.file === 'src/ui/styles/13-setup-layout-and-motion.css' &&
  item.selector === 'button:active' && item.property === 'filter' && item.value === 'none' && item.conditions === '');
const pressTransform = records.filter(item => item.file === 'src/ui/styles/11-buttons-and-controls.css' &&
  item.selector === '.btn:active' && item.property === 'transform' && item.value === 'scale(.975)' && item.conditions === '');
if (touchFilter.length !== 1 || filterOverride.length !== 1 || pressTransform.length !== 1) {
  throw new Error('Button press feedback contract changed: touch filter='+touchFilter.length+' filter reset='+filterOverride.length+' transform feedback='+pressTransform.length);
}

/* One canonical source owner for every formerly repeated CSS record. */
const canonicalOwners = [
  {selector:'html',property:'margin',value:'0',file:'src/ui/styles/10-orientation-and-app-frame.css',layer:'app-overrides',important:false},
  {selector:'body',property:'margin',value:'0',file:'src/ui/styles/10-orientation-and-app-frame.css',layer:'app-overrides',important:false},
  {selector:'#app',property:'position',value:'relative',file:'src/ui/styles/10-orientation-and-app-frame.css',layer:'app-overrides',important:false},
  {selector:'#app',property:'overflow',value:'hidden',file:'src/ui/styles/10-orientation-and-app-frame.css',layer:'app-overrides',important:false},
  {selector:'.screen',property:'overscroll-behavior',value:'contain',file:'src/ui/styles/01-foundation-and-components.css',layer:'base',important:false},
  {selector:'.icon',property:'fill',value:'none',file:'src/ui/styles/01-foundation-and-components.css',layer:'base',important:false},
  {selector:'.icon',property:'stroke',value:'currentColor',file:'src/ui/styles/01-foundation-and-components.css',layer:'base',important:false},
  {selector:'.icon',property:'stroke-linecap',value:'round',file:'src/ui/styles/01-foundation-and-components.css',layer:'base',important:false},
  {selector:'.icon',property:'stroke-linejoin',value:'round',file:'src/ui/styles/01-foundation-and-components.css',layer:'base',important:false},
  {selector:'html',property:'width',value:'100%',file:'src/ui/styles/10-orientation-and-app-frame.css',layer:'app-overrides',important:false},
  {selector:'html',property:'height',value:'100%',file:'src/ui/styles/10-orientation-and-app-frame.css',layer:'app-overrides',important:false},
  {selector:'html',property:'overflow',value:'hidden',file:'src/ui/styles/10-orientation-and-app-frame.css',layer:'app-overrides',important:false},
  {selector:'body',property:'width',value:'100%',file:'src/ui/styles/10-orientation-and-app-frame.css',layer:'app-overrides',important:false},
  {selector:'body',property:'height',value:'100%',file:'src/ui/styles/10-orientation-and-app-frame.css',layer:'app-overrides',important:false},
  {selector:'body',property:'overflow',value:'hidden',file:'src/ui/styles/10-orientation-and-app-frame.css',layer:'app-overrides',important:false},
  {selector:'#app',property:'height',value:'100dvh',file:'src/ui/styles/10-orientation-and-app-frame.css',layer:'app-overrides',important:false},
  {selector:'.player-avatar',property:'display',value:'grid',file:'src/ui/styles/01-foundation-and-components.css',layer:'base',important:false},
  {selector:'.player-avatar',property:'place-items',value:'center',file:'src/ui/styles/01-foundation-and-components.css',layer:'base',important:false},
  {selector:'.character-track',property:'touch-action',value:'pan-x',file:'src/ui/styles/08-touch-and-hit-testing.css',layer:'touch',important:false},
  {selector:'.character-track',property:'overscroll-behavior-x',value:'contain',file:'src/ui/styles/08-touch-and-hit-testing.css',layer:'touch',important:false},
  {selector:'.deck-preview',property:'touch-action',value:'pan-x',file:'src/ui/styles/08-touch-and-hit-testing.css',layer:'touch',important:false},
  {selector:'.deck-tile-grid',property:'overscroll-behavior',value:'contain',file:'src/ui/styles/08-touch-and-hit-testing.css',layer:'touch',important:false},
  {selector:'.catalog-results-scroll',property:'overscroll-behavior',value:'contain',file:'src/ui/styles/08-touch-and-hit-testing.css',layer:'touch',important:false},
  {selector:'button',property:'cursor',value:'pointer',file:'src/ui/styles/08-touch-and-hit-testing.css',layer:'touch',important:false},
  {selector:'button',property:'-webkit-tap-highlight-color',value:'transparent',file:'src/ui/styles/08-touch-and-hit-testing.css',layer:'touch',important:false},
  {selector:'svg.icon',property:'pointer-events',value:'none',file:'src/ui/styles/08-touch-and-hit-testing.css',layer:'touch',important:false},
  {selector:'.card-art-image',property:'pointer-events',value:'none',file:'src/ui/styles/08-touch-and-hit-testing.css',layer:'touch',important:false},
  {selector:'.board-card-image',property:'pointer-events',value:'none',file:'src/ui/styles/08-touch-and-hit-testing.css',layer:'touch',important:false},
  {selector:'.art-glyph',property:'pointer-events',value:'none',file:'src/ui/styles/08-touch-and-hit-testing.css',layer:'touch',important:false},
  {selector:'#home-screen::before',property:'pointer-events',value:'none',file:'src/ui/styles/10-orientation-and-app-frame.css',layer:'app-overrides',important:false}
];
for (const contract of canonicalOwners) {
  const matches=records.filter(item=>item.selector===contract.selector && item.property===contract.property && item.conditions==='');
  if (matches.length!==1 || matches[0].file!==contract.file || matches[0].layer!==contract.layer ||
      matches[0].value!==contract.value || matches[0].important!==contract.important) {
    throw new Error('CSS canonical owner mismatch: '+contract.selector+' '+contract.property+' count='+matches.length+' expected='+contract.file);
  }
}
const legacyPseudoPointerOwners=records.filter(item=>item.file==='src/ui/styles/01-foundation-and-components.css' &&
  ['#app:before','#app:after','#home-screen:before'].includes(item.selector) && item.property==='pointer-events' && item.value==='none');
if (legacyPseudoPointerOwners.length!==0) throw new Error('Legacy single-colon decorative pseudo pointer rules must be removed in favor of CSS10');
if (exactRepeats.length!==1 || exactRepeats[0].selector!=='#app' || exactRepeats[0].property!=='visibility') {
  throw new Error('Only the intentional CSS09/CSS10 app visibility safeguard may remain repeated; found '+exactRepeats.length);
}
const appVisibilityOwners=records.filter(item=>item.selector==='#app' && item.property==='visibility' && item.conditions==='' && item.value==='visible' && item.important);
if (appVisibilityOwners.length!==2 || !appVisibilityOwners.some(item=>item.file==='src/ui/styles/09-duel-presentation.css') ||
    !appVisibilityOwners.some(item=>item.file==='src/ui/styles/10-orientation-and-app-frame.css')) {
  throw new Error('The retained app visibility safeguard must exist once in CSS09 and once in CSS10');
}

console.log(JSON.stringify({
  ...report.summary,
  largestFiles: byFile.slice(0, 8),
  topConflicts: report.topConflicts.slice(0, 12)
}, null, 2));
