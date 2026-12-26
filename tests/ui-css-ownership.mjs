#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import postcss from 'postcss';

const manifest = JSON.parse(await readFile('src/ui/manifest.json', 'utf8'));
const assets = manifest.assets.filter(asset => asset.tag === 'style');
const records = [];
const fileStats = [];
const rootThemeVariableCounts = new Map();
const deckSurfaceRuleCounts = new Map();
const characterComponentSurfaceRuleCounts = new Map();
const filterGeometryOwners = new Map();
const hudSurfaceRuleCounts = new Map();
const themeSurfaceRuleCounts = new Map();
const canonicalSurfaceRuleCounts = new Map();
const duelCascadeOwnerCounts = new Map();
const supplementalCascadeOwnerCounts = new Map();
const themeBackgroundCounts = new Map();
const deckEmptySlotPropertyCounts = new Map();
const newDeckSurfaceCounts = new Map();
const componentOwners = { customSelect:new Set(), gameMenuCard:new Set(), gameMenuRow:new Set(), gameMenuAction:new Set(), setupOpponentRail:new Set(), setupPlayerIdentity:new Set(), actionSheet:new Set(), deckManager:new Set(), settingsScreen:new Set(), catalogPage:new Set(), modalBackdrop:new Set(), cardDetail:new Set() };
const characterGeometryRules = new Map();
const characterLibraryListContexts = [];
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
  if (asset.path === 'src/ui/styles/14-legacy-consolidated-overrides.css') {
    const emptyAtRules = [];
    root.walkAtRules(rule => {
      if (!rule.nodes?.length) emptyAtRules.push('@' + rule.name + ' ' + rule.params);
    });
    if (emptyAtRules.length) throw new Error('CSS14 must not retain empty at-rule placeholders: ' + JSON.stringify(emptyAtRules));
    const protectedEmptyDuelShells = new Set([
      '#app #duel-screen .duel-top',
      '#app #duel-screen .duel-top .player-hud.opponent .player-info',
      '#app #duel-screen .duel-top .player-hud.opponent .player-info b',
      '#app #duel-screen .duel-top .player-hud.opponent .player-info small',
      '#app #duel-screen .duel-top .player-hud.opponent .hud-meter',
      '#app #duel-screen #context-orb',
      '#app #duel-screen .duel-shell',
      '#app #duel-screen .hand-row',
      '#app #duel-screen .duel-bottom'
    ]);
    const emptyStyleRules = [];
    root.walkRules(rule => {
      if (!rule.nodes?.length) emptyStyleRules.push(normalized(rule.selector));
    });
    const unexpectedEmptyStyleRules = emptyStyleRules.filter(selector => !protectedEmptyDuelShells.has(selector));
    const invalidProtectedShells = [...protectedEmptyDuelShells].filter(selector =>
      emptyStyleRules.filter(candidate => candidate === selector).length !== 1
    );
    if (unexpectedEmptyStyleRules.length || invalidProtectedShells.length) {
      throw new Error('CSS14 empty style rules must be limited to the nine preserved duel HUD/arena shells: ' +
        JSON.stringify({unexpected:unexpectedEmptyStyleRules, protectedShells:invalidProtectedShells}));
    }
  }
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
      if (asset.path === 'src/ui/styles/26-card-catalog-page-components.css' &&
          ['#app .catalog-category-tabs button'].includes(normalizedSelector)) {
        themeSurfaceRuleCounts.set(normalizedSelector,(themeSurfaceRuleCounts.get(normalizedSelector)||0)+1);
      }
      if (asset.path === 'src/ui/styles/17-cascade-ownership-and-component-fixes.css' &&
          ['#app .player-hud','#app .own-hud'].includes(normalizedSelector)) {
        hudSurfaceRuleCounts.set(normalizedSelector,(hudSurfaceRuleCounts.get(normalizedSelector)||0)+1);
      }
      if (['.filter-trigger','.filter-trigger-icon','.filter-count','#app .filter-trigger[aria-expanded="true"]'].includes(normalizedSelector)) {
        const owners=filterGeometryOwners.get(normalizedSelector)||new Set();
        owners.add(asset.path);
        filterGeometryOwners.set(normalizedSelector,owners);
      }
      if (asset.path === 'src/ui/styles/23-deck-manager-components.css' &&
          ['#app .deck-tile','#app .deck-tile:hover','#app .deck-tile.selected'].includes(normalizedSelector)) {
        deckSurfaceRuleCounts.set(normalizedSelector,(deckSurfaceRuleCounts.get(normalizedSelector)||0)+1);
      }
      if ((asset.path === 'src/ui/styles/20-compact-setup-character-rail.css' &&
           normalizedSelector === '#app #setup-screen .character:not(.selected)') ||
          (asset.path === 'src/ui/styles/24-character-library-components.css' &&
           normalizedSelector === '#app #character-library-screen .library-item')) {
        const key=[asset.path,normalizedSelector].join('\u001f');
        characterComponentSurfaceRuleCounts.set(key,(characterComponentSurfaceRuleCounts.get(key)||0)+1);
      }
      if (asset.path === 'src/ui/styles/24-character-library-components.css' &&
          normalizedSelector === '#app #character-library-screen .library-list') {
        characterLibraryListContexts.push(conditions.join(' / '));
      }
      if (['src/ui/styles/14-legacy-consolidated-overrides.css','src/ui/styles/23-deck-manager-components.css','src/ui/styles/24-character-library-components.css'].includes(asset.path) &&
          characterGeometrySelectors.has(normalizedSelector)) {
        const entry = characterGeometryRules.get(normalizedSelector) || { count:0, declarations:[], files:[] };
        entry.count++;
        entry.files.push(asset.path);
        const declarationSet = {};
        rule.walkDecls(decl => { declarationSet[decl.prop.toLowerCase()] = { value:normalized(decl.value), important:!!decl.important }; });
        entry.declarations.push(declarationSet);
        characterGeometryRules.set(normalizedSelector, entry);
      }
      if (/\.custom-select-(?:shell|trigger|menu|option|value|chevron|check)\b|\.native-select-source\b/.test(selector)) componentOwners.customSelect.add(asset.path);
      if (selector.includes('#settings-screen')) componentOwners.settingsScreen.add(asset.path);
      if (selector.includes('#editor-screen')) componentOwners.catalogPage.add(asset.path);
      if (selector.includes('#modal-backdrop')) componentOwners.modalBackdrop.add(asset.path);
      if (['#detail-art','#detail-art img','.detail-top .detail-copy'].includes(selector) ||
          (selector.includes('#detail-overlay') && /(?:\.detail-panel|\.detail-top|\.detail-art|\.detail-copy)/.test(selector))) componentOwners.cardDetail.add(asset.path);
      if (/\.game-menu-card\b/.test(selector)) componentOwners.gameMenuCard.add(asset.path);
      if (/\.game-menu-row\b/.test(selector) && !/\.game-menu-row\s+(?:button)?\.toggle\b/.test(selector)) componentOwners.gameMenuRow.add(asset.path);
      if (/\.game-menu-action\b/.test(selector)) componentOwners.gameMenuAction.add(asset.path);
      if (selector.includes('#setup-screen') && /(?:\.opponent-panel|\.opponent-head|\.opponent-row|\.character-track|\.character(?:$|[.#:\s>])|\.character-portrait|\.selected-opponent-card)/.test(selector)) componentOwners.setupOpponentRail.add(asset.path);
      if (selector.includes('#setup-screen') && /(?:\.you-identity|\.you-avatar|\.player-character-art|\.you-panel\s*$)/.test(selector)) componentOwners.setupPlayerIdentity.add(asset.path);
      if (selector.includes('#action-overlay') && !selector.includes('#duel-screen') && !selector.includes('#close-action-sheet')) componentOwners.actionSheet.add(asset.path);
      if (['src/ui/styles/14-legacy-consolidated-overrides.css','src/ui/styles/23-deck-manager-components.css'].includes(asset.path) &&
          /#decks-screen|#deck-detail-screen|\.decks-shell|\.deck-library-head|\.deck-list-section|\.deck-list-title|\.deck-tile-grid|\.deck-tile(?:$|[.#:\s>])|\.deck-tile-copy\b|\.deck-list-tools|\.deck-detail-head|\.deck-name-line|\.deck-export-button|\.deck-export-icon|\.deck-management-actions|\.deck-slot-(?:section|head|grid)|\.deck-add-button|\.delete-decks-icon|\.user-deck-|\.deck-empty-slot|\.deck-card-thumb|\.deck-card-fallback|\.deck-add-icon|#new-deck\b|#add-deck-open|#open-export-menu|#rename-deck|#empty-deck|#open-full-catalog/.test(selector) &&
          !/#character-library-screen|#setup-screen|#editor-screen|#duel-screen/.test(selector)) componentOwners.deckManager.add(asset.path);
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
        if (asset.path === 'src/ui/styles/23-deck-manager-components.css' &&
            normalized(selector) === '#app .deck-empty-slot' &&
            ['color','border-color'].includes(decl.prop.toLowerCase())) {
          const key=decl.prop.toLowerCase();
          deckEmptySlotPropertyCounts.set(key,(deckEmptySlotPropertyCounts.get(key)||0)+1);
        }
        if (['#app #decks-screen #new-deck','#app #decks-screen #new-deck:hover'].includes(normalized(selector)) &&
            ['src/ui/styles/14-legacy-consolidated-overrides.css','src/ui/styles/17-cascade-ownership-and-component-fixes.css','src/ui/styles/23-deck-manager-components.css'].includes(asset.path) &&
            ['background','color','border-color','box-shadow'].includes(decl.prop.toLowerCase())) {
          const key=[asset.path,normalized(selector),decl.prop.toLowerCase()].join('\u001f');
          newDeckSurfaceCounts.set(key,(newDeckSurfaceCounts.get(key)||0)+1);
        }
        const duelCascadeOwners = {
          '#app #duel-screen .duel-top': { owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css', properties:['display','grid-template-columns','grid-template-rows','align-items','gap','direction'] },
          '#app #duel-screen .duel-top .duel-gear': { owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css', properties:['padding','margin','background','border','box-shadow'] },
          '#app #duel-screen .duel-turn-info': { owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css', properties:['grid-column','grid-row','min-width','white-space'] },
        };
        const duelCascadeContract=duelCascadeOwners[normalized(selector)];
        if (duelCascadeContract && ['src/ui/styles/14-legacy-consolidated-overrides.css',duelCascadeContract.owner].includes(asset.path) &&
            duelCascadeContract.properties.includes(decl.prop.toLowerCase())) {
          const key=[asset.path,normalized(selector),decl.prop.toLowerCase(),conditions.join(' / ')].join('\u001f');
          duelCascadeOwnerCounts.set(key,(duelCascadeOwnerCounts.get(key)||0)+1);
        }
        const supplementalCascadeOwners = {
          '.catalog-advanced-filters label': {owner:'src/ui/styles/01-foundation-and-components.css',conditions:'',properties:['min-width']},
          '.catalog-advanced-filters .advanced-select': {owner:'src/ui/styles/11-buttons-and-controls.css',conditions:'',properties:['width','min-width','max-width','padding-inline','direction']},
          '.screen.active': {owner:'src/ui/styles/13-setup-layout-and-motion.css',conditions:'',properties:['backface-visibility']},
          'html[data-theme="dark"] #app #decks-screen .delete-decks-icon': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['background','background-image','color','box-shadow','border-color']},
          'html[data-theme="dark"] #app #setup-screen .screen-head>button[data-back].icon-btn': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['background','background-image','border-color','color','box-shadow']},
          'html[data-theme="amoled"] #app #setup-screen .screen-head>button[data-back].icon-btn': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['background','background-image','border-color','color','box-shadow']},
          'html[data-theme="amoled"] #app #decks-screen .delete-decks-icon': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['background','background-image','color','box-shadow','border-color']},
          '#app #duel-screen .duel-top .player-hud.opponent': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['grid-column','grid-row','min-width','margin','direction']},
          '#app #duel-screen .duel-top .player-hud.opponent .player-avatar': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['width','height','overflow']},
          '#app #duel-screen .duel-top .player-hud.opponent .player-info': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['display']},
          '#app #duel-screen .duel-top .player-hud.opponent .player-info b': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['grid-column','grid-row','line-height','white-space','text-overflow']},
          '#app #duel-screen .duel-top .player-hud.opponent .player-info small': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['display','grid-column','grid-row','font-size']},
          '#app #duel-screen .duel-top .player-hud.opponent .lp-readout': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['grid-column','grid-row','line-height','white-space','direction']},
          '#app #duel-screen .duel-top .player-hud.opponent .hud-meter': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['width','height']},
          '#app #duel-screen .arena-mat #context-orb': {owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['width','height','border-radius']}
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
    "ownerFile": "src/ui/styles/12-navigation.css",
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
    "ownerFile": "src/ui/styles/12-navigation.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "#f1f3f4"
  },
  {
    "selector": "#app .screen-head > button[data-back].icon-btn",
    "property": "background",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/12-navigation.css",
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
    "ownerFile": "src/ui/styles/12-navigation.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "linear-gradient(145deg,#24282c,#111315)"
  },
  {
    "selector": "#app .screen-head > button[data-back].icon-btn",
    "property": "box-shadow",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/12-navigation.css",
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
    "ownerFile": "src/ui/styles/12-navigation.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "inset 0 1px #ffffff18,0 3px 8px #0007"
  },
  {
    "selector": "#app .screen-head > button[data-back].icon-btn .icon",
    "property": "color",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": true,
    "ownerFile": "src/ui/styles/12-navigation.css",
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
    "ownerFile": "src/ui/styles/12-navigation.css",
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
    "ownerFile": "src/ui/styles/12-navigation.css",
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
    "ownerFile": "src/ui/styles/12-navigation.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/20-compact-setup-character-rail.css",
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
    "ownerFile": "src/ui/styles/19-card-detail-overlay.css",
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
    "ownerFile": "src/ui/styles/19-card-detail-overlay.css",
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
    "ownerFile": "src/ui/styles/19-card-detail-overlay.css",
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
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "hidden"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-info b",
    "property": "white-space",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "nowrap"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-info b",
    "property": "overflow",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
    "ownerImportant": true,
    "ownerValue": "hidden"
  },
  {
    "selector": "#app #duel-screen .duel-top .player-hud.opponent .player-info b",
    "property": "text-overflow",
    "conditions": "",
    "loserLayer": "app-overrides",
    "loserImportant": false,
    "ownerFile": "src/ui/styles/17-cascade-ownership-and-component-fixes.css",
    "ownerLayer": "base",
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


const setupButtonDimensionContracts = [
  {property:'min-height',value:'48px'},
  {property:'min-width',value:'0'}
];
for(const contract of setupButtonDimensionContracts){
  const owner=records.filter(item=>item.file==='src/ui/styles/13-setup-layout-and-motion.css'&&
    item.selector==='.start-duel'&&item.property===contract.property&&item.conditions===''&&
    item.layer==='app-overrides'&&item.important===false&&item.value===contract.value);
  const legacy=records.filter(item=>item.file==='src/ui/styles/01-foundation-and-components.css'&&
    item.selector==='.start-duel'&&item.property===contract.property&&item.conditions==='');
  if(owner.length!==1||legacy.length!==0)throw new Error('CSS13 must be sole owner of start button '+contract.property+
    ': owner='+owner.length+' legacy='+legacy.length);
}

const canonicalDuelGeometryContracts = [
  {selector:'#app #duel-screen .duel-shell',conditions:'',properties:['display','grid-template-areas','grid-template-columns','grid-template-rows','gap']},
  {selector:'#app #duel-screen .duel-top',conditions:'',properties:['display','grid-template-columns','gap']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .player-avatar',conditions:'',properties:['width','height','overflow']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .player-info b',conditions:'',properties:['grid-row','grid-column','white-space','text-overflow']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .lp-readout',conditions:'',properties:['grid-row','grid-column','font-size']},
  {selector:'#app #duel-screen .duel-bottom .own-hud',conditions:'',properties:['min-height','padding','gap']},
  {selector:'#app #duel-screen .own-hud .player-avatar',conditions:'',properties:['width','height','overflow']},
  {selector:'#app #duel-screen .own-hud .player-info b',conditions:'',properties:['grid-row','grid-column','white-space']},
  {selector:'#app #duel-screen .own-hud .lp-readout',conditions:'',properties:['grid-row','grid-column','font-size']},
  {selector:'#app #duel-screen .board-stage',conditions:'',properties:['perspective','perspective-origin']},
  {selector:'#app #duel-screen .arena-mat',conditions:'',properties:['--g','--mid','--card-w','--card-h','grid-template-columns','grid-template-rows','transform']},
  {selector:'#app #duel-screen .arena-mat .center-strip',conditions:'',properties:['display','align-items','justify-content','pointer-events','z-index']},
  {selector:'#app #duel-screen .arena-mat #context-orb',conditions:'',properties:['width','height','border-radius']},
  {selector:'#app #duel-screen .hand-row',conditions:'',properties:['--hw','height','min-height']},
  {selector:'#app #duel-screen .hand-row .hand-card',conditions:'',properties:['width','height']},
  {selector:'#action-overlay #close-action-sheet',conditions:'',properties:['width','height','background','color','border-radius']}
];
for(const contract of canonicalDuelGeometryContracts){
 for(const property of contract.properties){
  const owner=records.filter(item=>item.file==='src/ui/styles/17-cascade-ownership-and-component-fixes.css'&&item.selector===contract.selector&&item.property===property&&item.conditions===contract.conditions&&item.layer==='base'&&item.important===true);
  if(owner.length!==1)throw new Error('CSS17 sole-owner check failed: '+contract.selector+' '+property+' ownerCount='+owner.length);
  const legacy=records.filter(item=>['src/ui/styles/09-duel-presentation.css','src/ui/styles/15-final-theme-camera-board-fixes.css','src/ui/styles/16-duel-board-sizing.css','src/ui/styles/22-deck-import-duel-polish.css'].includes(item.file)&&item.selector===contract.selector&&item.property===property&&item.conditions===contract.conditions);
  if(legacy.length!==0)throw new Error('Old geometry declaration remains: '+contract.selector+' '+property+' count='+legacy.length);
 }
}
const css14ExactSingleContracts = [
  {selector:'#app .settings-group',properties:['display','flex-direction','min-width','gap'],file:'src/ui/styles/25-settings-screen-components.css'},
  {selector:'#app .settings-group + .settings-group',properties:['margin-top'],file:'src/ui/styles/25-settings-screen-components.css'},
  {selector:'#app .settings-group-title',properties:['margin','padding','color','font-size','font-weight','line-height','border-bottom'],file:'src/ui/styles/25-settings-screen-components.css'},
  {selector:'body:has(#app[data-theme="amoled"]) #app .settings-group-title',properties:['border-color'],file:'src/ui/styles/25-settings-screen-components.css'},
  {selector:'#app #settings-screen .setting-row small',properties:['color'],file:'src/ui/styles/25-settings-screen-components.css'},
  {selector:'#app .duel-gear .icon-btn:hover',properties:['background','border-color','box-shadow']},
  {selector:'#app #settings-screen .setting-row',properties:['background'],file:'src/ui/styles/25-settings-screen-components.css'},
  {selector:'#app[data-theme="dark"] #settings-screen .settings-audio',properties:['background'],file:'src/ui/styles/25-settings-screen-components.css'},
  {selector:'#app .catalog-selection-bar',properties:['color','background','border-color','box-shadow','backdrop-filter','-webkit-backdrop-filter'],file:'src/ui/styles/26-card-catalog-page-components.css'},
  {selector:'#app .catalog-filter-drawer',properties:['color','background','border-color','box-shadow','backdrop-filter','-webkit-backdrop-filter'],file:'src/ui/styles/26-card-catalog-page-components.css'},
  {selector:'#app .catalog-target-pill',properties:['color','background','border-color'],file:'src/ui/styles/26-card-catalog-page-components.css'},
  {selector:'#app .catalog-category-tabs button',properties:['color','background','border-color'],file:'src/ui/styles/26-card-catalog-page-components.css'},
  {selector:'#app .catalog-meta',properties:['color'],file:'src/ui/styles/26-card-catalog-page-components.css'},
  {selector:'#app .catalog-advanced-filters label span',properties:['color'],file:'src/ui/styles/26-card-catalog-page-components.css'},

  {selector:'#app #decks-screen .character-template-tile .deck-tile-art',properties:['background','border','border-color','color','box-shadow'],file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app #decks-screen .user-deck-tile .deck-tile-art',properties:['background','border','border-color','color','box-shadow'],file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app #setup-screen .character:not(.selected)',properties:['background','border-color','color','box-shadow'],file:'src/ui/styles/20-compact-setup-character-rail.css'},
  {selector:'#app #setup-screen .character:not(.selected):hover',properties:['background','border-color','box-shadow'],file:'src/ui/styles/20-compact-setup-character-rail.css'},
  {selector:'#app #setup-screen .character .character-portrait',properties:['background','border','border-color','color','box-shadow'],file:'src/ui/styles/20-compact-setup-character-rail.css'},
  {selector:'#app #setup-screen .character .character-deck',properties:['color'],file:'src/ui/styles/20-compact-setup-character-rail.css'},
  {selector:'#app #character-library-screen .library-item',properties:['background','border','color','box-shadow'],file:'src/ui/styles/24-character-library-components.css'},
  {selector:'#app #character-library-screen .library-item:not(.selected):hover',properties:['background','border-color','box-shadow'],file:'src/ui/styles/24-character-library-components.css'},
  {selector:'#app #character-library-screen .library-item small',properties:['color'],file:'src/ui/styles/24-character-library-components.css'},

  {selector:'#app .filter-count',properties:['background','color'],file:'src/ui/styles/13-setup-layout-and-motion.css'},
  {selector:'#app .filter-trigger[aria-expanded="true"]',properties:['background','border-color'],file:'src/ui/styles/13-setup-layout-and-motion.css'},
  {selector:'#app .deck-tile-copy small',properties:['color'],file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app .deck-list-tools>span',properties:['color'],file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app .deck-list-title small',properties:['color'],file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app #context-orb',properties:['left','right']},
  {selector:'#app #decks-screen .deck-library-head > [data-back]',properties:['transform'],file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app .center-chip',properties:['color','border-color','background']},
  {selector:'#app .lp-readout',properties:['color']},
  {selector:'#app .arena-mat',properties:['background','box-shadow']},
  {selector:'#app .arena-mat .corner-pile',properties:['background','border','box-shadow']},
  {selector:'#app .arena-mat .facedown',properties:['background','border','box-shadow']},
  {selector:'#setup-screen .setup-bottom > .selected-opponent-card',properties:['display'],file:'src/ui/styles/20-compact-setup-character-rail.css'},
  {selector:'#settings-screen .settings-grid',properties:['gap'],file:'src/ui/styles/25-settings-screen-components.css'},
  {selector:'#settings-screen .setting-row > div:first-child',properties:['flex'],file:'src/ui/styles/25-settings-screen-components.css'},
  {selector:'#action-overlay.overlay',properties:['background','backdrop-filter','-webkit-backdrop-filter'],file:'src/ui/styles/19-card-detail-overlay.css'},
  {selector:'#app #character-library-screen .library-list',properties:['display','grid-template-columns'],file:'src/ui/styles/24-character-library-components.css'},
  {selector:'#app #decks-screen .preset-section .deck-tile-grid',properties:['grid-template-columns'],file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#setup-screen .opponent-row',properties:['grid-template-columns','gap'],file:'src/ui/styles/20-compact-setup-character-rail.css'},
  {selector:'body:has(#detail-overlay.open) #duel-screen .own-hud',properties:['visibility','opacity','pointer-events']},
  {selector:'body:has(#action-overlay.open) #duel-screen .own-hud',properties:['visibility','opacity','pointer-events']},
  {selector:'#app #decks-screen .deck-add-button',properties:['background-image'],file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'html[data-theme="dark"] #action-overlay .sheet',properties:['background','color','border-color'],file:'src/ui/styles/19-card-detail-overlay.css'},
  {selector:'html[data-theme="amoled"] #action-overlay .sheet',properties:['background','color','border-color'],file:'src/ui/styles/19-card-detail-overlay.css'},
  {selector:'html[data-theme="dark"] #action-overlay .sheet-action',properties:['background','border-color','color'],file:'src/ui/styles/19-card-detail-overlay.css'},
  {selector:'html[data-theme="amoled"] #action-overlay .sheet-action',properties:['background','border-color','color'],file:'src/ui/styles/19-card-detail-overlay.css'},
  {selector:'html[data-theme="dark"] #modal-backdrop .modal-card',properties:['background','color'],file:'src/ui/styles/27-modal-backdrop-components.css'},
  {selector:'html[data-theme="amoled"] #modal-backdrop .modal-card',properties:['background','color'],file:'src/ui/styles/27-modal-backdrop-components.css'}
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
    "file": "src/ui/styles/20-compact-setup-character-rail.css",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#setup-screen .character",
    "property": "min-height",
    "file": "src/ui/styles/20-compact-setup-character-rail.css",
    "conditions": "",
    "layer": "app-overrides",
    "important": false
  },
  {
    "selector": "#setup-screen .character",
    "property": "padding",
    "file": "src/ui/styles/20-compact-setup-character-rail.css",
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
  const ownerFile=contract.file||(contract.selector.includes('#settings-screen')?'src/ui/styles/25-settings-screen-components.css':contract.selector.includes('#editor-screen')?'src/ui/styles/26-card-catalog-page-components.css':contract.selector.includes('#modal-backdrop')?'src/ui/styles/27-modal-backdrop-components.css':contract.selector==='.catalog-advanced-filters .advanced-select'?'src/ui/styles/11-buttons-and-controls.css':contract.selector==='.filter-trigger-icon .icon'?'src/ui/styles/13-setup-layout-and-motion.css':contract.selector.startsWith('#home-screen')||contract.selector.includes('#home-settings-gear')?'src/ui/styles/12-navigation.css':contract.selector.includes('.screen:not(#home-screen)')||contract.selector==='#about-screen .screen-scroll'?'src/ui/styles/02-layout-and-responsive.css':contract.selector==='.screen.active'?'src/ui/styles/13-setup-layout-and-motion.css':'src/ui/styles/14-legacy-consolidated-overrides.css');
  const count=records.filter(item=>item.file===ownerFile &&
    item.selector===contract.selector && item.property===contract.property &&
    item.conditions===contract.conditions && item.layer===contract.layer &&
    item.important===contract.important).length;
  if(count!==1)throw new Error('Superseded cascade entry must have one surviving declaration in its current owner: '+contract.selector+' '+contract.property+' conditions='+contract.conditions+' count='+count);
}



const css14LaterOwnerContracts = [
  {selector:'#app #duel-screen .duel-shell',property:'grid-template-columns',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#app #duel-screen .duel-shell',property:'grid-template-rows',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#app #duel-screen .duel-top',property:'grid-template-columns',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent',property:'grid-template-columns',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent',property:'grid-template-rows',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#app #duel-screen .board-stage',property:'perspective',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#app #duel-screen .arena-mat',property:'grid-template-columns',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#app #duel-screen .arena-mat',property:'grid-template-rows',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#app #duel-screen .arena-mat',property:'transform',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#app #duel-screen .hand-row',property:'--hw',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#app #duel-screen .arena-mat #context-orb',property:'width',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#app #duel-screen .arena-mat #context-orb',property:'height',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#app #duel-screen .arena-mat #context-orb',property:'border-radius',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'},
  {selector:'#action-overlay #close-action-sheet',property:'background',conditions:'',layer:'base',important:true,owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css'}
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
    const ownerFile=contract.file||'src/ui/styles/14-legacy-consolidated-overrides.css';
    const count=records.filter(item=>item.file===ownerFile &&
      item.selector===contract.selector && item.property===property && item.conditions==='').length;
    if(count!==1)throw new Error('CSS14 duplicate property should have one remaining declaration: '+contract.selector+' '+property+' count='+count);
  }
}

const unreachableActionSheetRules=records.filter(item=>
  ['src/ui/styles/19-card-detail-overlay.css','src/ui/styles/22-deck-import-duel-polish.css'].includes(item.file) &&
  item.selector.includes('#app #action-overlay'));
if(unreachableActionSheetRules.length!==0)throw new Error('Unreachable #app-scoped action-overlay rules must not be retained; the portal is a body sibling: '+JSON.stringify(unreachableActionSheetRules.slice(0,8)));
const actionSheetLegacyRecords=records.filter(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  item.selector.includes('#action-overlay') && !item.selector.includes('#duel-screen'));
if(actionSheetLegacyRecords.length!==0)throw new Error('Action-sheet surface rules must not remain in CSS14: '+JSON.stringify(actionSheetLegacyRecords.slice(0,8)));
const actionSheetSurface=records.filter(item=>item.file==='src/ui/styles/19-card-detail-overlay.css' &&
  item.selector==='#action-overlay .sheet' && item.property==='background' && item.conditions==='' &&
  item.layer==='app-overrides' && item.important===true && item.value==='var(--surface-1,#141618)');
if(actionSheetSurface.length!==1)throw new Error('CSS19 must own the action-sheet base surface exactly once; found '+actionSheetSurface.length);

const expectedOwners = {
  customSelect:'src/ui/styles/21-custom-select-components.css',
  gameMenuCard:'src/ui/styles/18-game-settings-dialog.css',
  gameMenuRow:'src/ui/styles/18-game-settings-dialog.css',
  gameMenuAction:'src/ui/styles/18-game-settings-dialog.css',
  setupOpponentRail:'src/ui/styles/20-compact-setup-character-rail.css',
  setupPlayerIdentity:'src/ui/styles/20-compact-setup-character-rail.css',
  actionSheet:'src/ui/styles/19-card-detail-overlay.css',
  deckManager:'src/ui/styles/23-deck-manager-components.css'
};
for (const [component, expected] of Object.entries(expectedOwners)) {
  const actual = [...componentOwners[component]];
  if (actual.length !== 1 || actual[0] !== expected) {
    throw new Error(component + ' ownership mismatch: ' + actual.join(', ') + '; expected only ' + expected);
  }
}
const settingsScreenOwnersExpected = [
  'src/ui/styles/10-orientation-and-app-frame.css',
  'src/ui/styles/17-cascade-ownership-and-component-fixes.css',
  'src/ui/styles/21-custom-select-components.css',
  'src/ui/styles/25-settings-screen-components.css'
].sort();
const settingsScreenOwnersActual = [...componentOwners.settingsScreen].sort();
if (JSON.stringify(settingsScreenOwnersActual) !== JSON.stringify(settingsScreenOwnersExpected)) {
  throw new Error('Settings Screen component ownership changed: '+JSON.stringify(settingsScreenOwnersActual));
}
const cardDetailOwnersActual = [...componentOwners.cardDetail];
const cardDetailOwnerExpected = 'src/ui/styles/19-card-detail-overlay.css';
if(cardDetailOwnersActual.length!==1 || cardDetailOwnersActual[0]!==cardDetailOwnerExpected) {
  throw new Error('Card Detail component ownership changed: '+cardDetailOwnersActual.join(', '));
}
const requiredCardDetailRules = {
  '#detail-art':['flex','width','height','aspect-ratio','align-self','overflow'],
  '#detail-art img':['display','width','height','object-fit'],
  '.detail-top .detail-copy':['min-width','overflow-wrap']
};
for(const [selector,properties] of Object.entries(requiredCardDetailRules)) {
  for(const property of properties) {
    const matches=records.filter(item=>item.selector===selector && item.property===property);
    if(matches.length!==1 || matches[0].file!==cardDetailOwnerExpected || matches[0].layer!=='app-overrides') {
      throw new Error('Card Detail rule must retain one '+property+' declaration for '+selector+' in CSS19 app-overrides: '+JSON.stringify(matches));
    }
  }
}
const legacyCardDetailRules=records.filter(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' && ['#detail-art','#detail-art img','.detail-top .detail-copy'].includes(item.selector));
if(legacyCardDetailRules.length)throw new Error('Card Detail artwork rules must not remain in CSS14: '+JSON.stringify(legacyCardDetailRules.slice(0,10)));

const migratedOwnerContracts = [
  {selector:'#home-screen .home-nav .home-action',owner:'src/ui/styles/12-navigation.css',allowed:['src/ui/styles/12-navigation.css']},
  {selector:'#home-screen .home-nav .home-action:hover',owner:'src/ui/styles/12-navigation.css',allowed:['src/ui/styles/12-navigation.css']},
  {selector:'#home-screen .home-nav .home-action:focus-visible',owner:'src/ui/styles/12-navigation.css',allowed:['src/ui/styles/12-navigation.css']},
  {selector:'html[data-theme="dark"] #app #home-settings-gear',owner:'src/ui/styles/12-navigation.css',allowed:['src/ui/styles/12-navigation.css']},
  {selector:'html[data-theme="amoled"] #app #home-settings-gear',owner:'src/ui/styles/12-navigation.css',allowed:['src/ui/styles/12-navigation.css']},
  {selector:'html[data-theme="dark"] #home-settings-gear',owner:'src/ui/styles/12-navigation.css',allowed:['src/ui/styles/12-navigation.css']},
  {selector:'html[data-theme="amoled"] #home-settings-gear',owner:'src/ui/styles/12-navigation.css',allowed:['src/ui/styles/12-navigation.css']},
  {selector:'.catalog-advanced-filters .advanced-select',owner:'src/ui/styles/11-buttons-and-controls.css',allowed:['src/ui/styles/02-layout-and-responsive.css','src/ui/styles/11-buttons-and-controls.css']},
  {selector:'.filter-trigger-icon .icon',owner:'src/ui/styles/13-setup-layout-and-motion.css',allowed:['src/ui/styles/13-setup-layout-and-motion.css']},
  {selector:'.screen:not(#home-screen):not(#duel-screen)',owner:'src/ui/styles/02-layout-and-responsive.css',allowed:['src/ui/styles/02-layout-and-responsive.css']},
  {selector:'.screen:not(#home-screen):not(#duel-screen) > .screen-scroll',owner:'src/ui/styles/02-layout-and-responsive.css',allowed:['src/ui/styles/02-layout-and-responsive.css']},
  {selector:'#about-screen .screen-scroll',owner:'src/ui/styles/02-layout-and-responsive.css',allowed:['src/ui/styles/02-layout-and-responsive.css']},
  {selector:'.screen.active',owner:'src/ui/styles/13-setup-layout-and-motion.css',allowed:['src/ui/styles/01-foundation-and-components.css','src/ui/styles/13-setup-layout-and-motion.css']}
];
for (const contract of migratedOwnerContracts) {
  const matches=records.filter(item=>item.selector===contract.selector);
  const owners=[...new Set(matches.map(item=>item.file))].sort();
  if(!matches.length || !owners.includes(contract.owner) || owners.some(owner=>!contract.allowed.includes(owner))) {
    throw new Error('Migrated selector owner mismatch for '+contract.selector+': '+JSON.stringify(owners));
  }
  if(matches.some(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css')) {
    throw new Error('Migrated selector remains in CSS14: '+contract.selector);
  }
}
for (const property of ['max-width','padding-inline','direction']) {
  const matches=records.filter(item=>item.selector==='.catalog-advanced-filters .advanced-select' && item.property===property);
  if(matches.length!==1 || matches[0].file!=='src/ui/styles/11-buttons-and-controls.css') {
    throw new Error('Advanced select '+property+' must have one CSS11 owner: '+JSON.stringify(matches));
  }
}
for (const property of ['width','height']) {
  const matches=records.filter(item=>item.selector==='.filter-trigger-icon .icon' && item.property===property);
  if(matches.length!==1 || matches[0].file!=='src/ui/styles/13-setup-layout-and-motion.css') {
    throw new Error('Filter icon '+property+' must have one CSS13 owner: '+JSON.stringify(matches));
  }
}
for (const property of ['animation','transform-origin']) {
  const matches=records.filter(item=>item.selector==='.screen.active' && item.property===property && item.conditions==='');
  if(matches.length!==1 || matches[0].file!=='src/ui/styles/13-setup-layout-and-motion.css') {
    throw new Error('Screen entrance '+property+' must have one CSS13 owner: '+JSON.stringify(matches));
  }
}
const screenMotionFrames=records.filter(item=>(item.selector==='from'||item.selector==='to') && item.conditions==='@keyframes ux-screen-enter');
if(screenMotionFrames.length!==4 || screenMotionFrames.some(item=>item.file!=='src/ui/styles/13-setup-layout-and-motion.css' || item.layer!=='app-overrides')) {
  throw new Error('Screen entrance keyframes must belong to CSS13 app-overrides: '+JSON.stringify(screenMotionFrames));
}
const modalMotionFrames=records.filter(item=>(item.selector==='from'||item.selector==='to') && item.conditions==='@keyframes mtgDialogIn');
if(modalMotionFrames.length!==4 || modalMotionFrames.some(item=>item.file!=='src/ui/styles/27-modal-backdrop-components.css' || item.layer!=='app-overrides')) {
  throw new Error('Modal entrance keyframes must belong to CSS27 app-overrides: '+JSON.stringify(modalMotionFrames));
}

const actionSheetAnimation=records.filter(item =>
  item.selector==='#action-overlay .sheet' && item.property==='animation' &&
  item.conditions==='' && item.file==='src/ui/styles/19-card-detail-overlay.css' &&
  item.layer==='app-overrides' && item.value==='mtgActionSheetIn .2s cubic-bezier(.2,.8,.2,1) both'
);
if(actionSheetAnimation.length!==1) {
  throw new Error('Card action sheet animation must have one CSS19 app-overrides declaration: '+JSON.stringify(actionSheetAnimation));
}
const actionSheetMotionFrames=records.filter(item=>(item.selector==='from'||item.selector==='to') && item.conditions==='@keyframes mtgActionSheetIn');
const expectedActionSheetFrames=[
  ['from','opacity','0'],
  ['from','transform','translateY(12px) scale(.985)'],
  ['to','opacity','1'],
  ['to','transform','translateY(0) scale(1)']
];
if(actionSheetMotionFrames.length!==4 ||
   actionSheetMotionFrames.some(item=>item.file!=='src/ui/styles/19-card-detail-overlay.css' || item.layer!=='app-overrides') ||
   expectedActionSheetFrames.some(([selector,property,value]) =>
     actionSheetMotionFrames.filter(item=>item.selector===selector && item.property===property && item.value===value).length!==1
   )) {
  throw new Error('Card action sheet keyframes must belong only to CSS19 app-overrides with unchanged endpoints: '+JSON.stringify(actionSheetMotionFrames));
}

const modalBackdropOwnersExpected = [
  'src/ui/styles/22-deck-import-duel-polish.css',
  'src/ui/styles/27-modal-backdrop-components.css'
].sort();
const modalBackdropOwnersActual = [...componentOwners.modalBackdrop].sort();
if(JSON.stringify(modalBackdropOwnersActual)!==JSON.stringify(modalBackdropOwnersExpected)) {
  throw new Error('Modal backdrop component ownership changed: '+JSON.stringify(modalBackdropOwnersActual));
}
const modalBackdropLeaks = records.filter(item=>item.file==='src/ui/styles/27-modal-backdrop-components.css' && !item.selector.includes('#modal-backdrop') && !((item.selector==='from'||item.selector==='to') && item.conditions==='@keyframes mtgDialogIn'));
if(modalBackdropLeaks.length)throw new Error('CSS27 must contain only shared modal-backdrop rules: '+JSON.stringify(modalBackdropLeaks.slice(0,10)));
const legacyModalBackdropRules=records.filter(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' && item.selector.includes('#modal-backdrop'));
if(legacyModalBackdropRules.length)throw new Error('Modal backdrop page presentation must not remain in CSS14: '+JSON.stringify(legacyModalBackdropRules.slice(0,10)));
const modalBackdropStats=fileStats.find(item=>item.file==='src/ui/styles/27-modal-backdrop-components.css');
if(!modalBackdropStats || modalBackdropStats.rules!==22)throw new Error('CSS27 must own the 20 extracted modal-backdrop rules; found '+(modalBackdropStats?.rules||0));
const catalogPageOwnersExpected = [
  'src/ui/styles/02-layout-and-responsive.css',
  'src/ui/styles/26-card-catalog-page-components.css'
].sort();
const catalogPageOwnersActual = [...componentOwners.catalogPage].sort();
if(JSON.stringify(catalogPageOwnersActual)!==JSON.stringify(catalogPageOwnersExpected)) {
  throw new Error('Card Catalog page component ownership changed: '+JSON.stringify(catalogPageOwnersActual));
}
const catalogPageOnlySurfaceSelectors = new Set([
  '#app .catalog-selection-bar',
  '#app .catalog-filter-drawer',
  '#app .catalog-target-pill',
  '#app .catalog-category-tabs button',
  '#app .catalog-meta',
  '#app .catalog-advanced-filters label span',
  '#app[data-theme="dark"] .catalog-selection-bar',
  '#app[data-theme="dark"] .catalog-filter-drawer',
  '#app[data-theme="amoled"] .catalog-selection-bar',
  '#app[data-theme="amoled"] .catalog-filter-drawer'
]);
const catalogPageLeaks = records.filter(item =>
  item.file==='src/ui/styles/26-card-catalog-page-components.css' &&
  !item.selector.includes('#editor-screen') &&
  !catalogPageOnlySurfaceSelectors.has(item.selector)
);
if(catalogPageLeaks.length)throw new Error('CSS26 must contain only Editor/Catalog page rules or its verified page-only surface classes: '+JSON.stringify(catalogPageLeaks.slice(0,10)));
const legacyCatalogPageRules=records.filter(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' && item.selector.includes('#editor-screen'));
if(legacyCatalogPageRules.length)throw new Error('Editor/Catalog page presentation must not remain in CSS14: '+JSON.stringify(legacyCatalogPageRules.slice(0,10)));
const catalogPageStats=fileStats.find(item=>item.file==='src/ui/styles/26-card-catalog-page-components.css');
if(!catalogPageStats || catalogPageStats.rules!==17)throw new Error('CSS26 must own the 17 Editor/Catalog page and page-surface rules; found '+(catalogPageStats?.rules||0));
const legacyCatalogSurfaceSelectors = new Set([
  '#app .catalog-selection-bar','#app .catalog-filter-drawer','#app .catalog-target-pill',
  '#app .catalog-category-tabs button','#app .catalog-meta','#app .catalog-advanced-filters label span',
  '#app[data-theme="dark"] .catalog-selection-bar',
  '#app[data-theme="dark"] .catalog-filter-drawer',
  '#app[data-theme="amoled"] .catalog-selection-bar',
  '#app[data-theme="amoled"] .catalog-filter-drawer',
  '#app .catalog-panel','#app .filter-popover'
]);
const legacyCatalogSurfaceLeaks = records.filter(item =>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  legacyCatalogSurfaceSelectors.has(item.selector)
);
if(legacyCatalogSurfaceLeaks.length)throw new Error('Catalog page surfaces must be owned by CSS26, not CSS14: '+JSON.stringify(legacyCatalogSurfaceLeaks.slice(0,10)));

const expectedCatalogSurfaceValues = [
  {selector:'#app .catalog-selection-bar',property:'box-shadow',value:'0 10px 28px #0006'},
  {selector:'#app .catalog-selection-bar',property:'backdrop-filter',value:'none'},
  {selector:'#app .catalog-selection-bar',property:'-webkit-backdrop-filter',value:'none'},
  {selector:'#app .catalog-filter-drawer',property:'box-shadow',value:'0 10px 28px #0006'},
  {selector:'#app .catalog-filter-drawer',property:'backdrop-filter',value:'none'},
  {selector:'#app .catalog-filter-drawer',property:'-webkit-backdrop-filter',value:'none'},
  {selector:'#app .catalog-selection-bar',property:'background',value:'var(--surface-1)'},
  {selector:'#app .catalog-selection-bar',property:'color',value:'var(--text-main)'},
  {selector:'#app .catalog-selection-bar',property:'border-color',value:'var(--surface-border)'},
  {selector:'#app .catalog-filter-drawer',property:'background',value:'var(--surface-1)'},
  {selector:'#app .catalog-filter-drawer',property:'color',value:'var(--text-main)'},
  {selector:'#app .catalog-filter-drawer',property:'border-color',value:'var(--surface-border)'},
  {selector:'#app .catalog-target-pill',property:'background',value:'var(--surface-1)'},
  {selector:'#app .catalog-target-pill',property:'color',value:'var(--text-main)'},
  {selector:'#app .catalog-target-pill',property:'border-color',value:'var(--surface-border)'},
  {selector:'#app .catalog-category-tabs button',property:'background',value:'var(--surface-1)'},
  {selector:'#app .catalog-category-tabs button',property:'color',value:'var(--text-main)'},
  {selector:'#app .catalog-category-tabs button',property:'border-color',value:'var(--surface-border)'},
  {selector:'#app .catalog-meta',property:'color',value:'var(--text-muted)'},
  {selector:'#app[data-theme="dark"] .catalog-selection-bar',property:'background',value:'#141618'},
  {selector:'#app[data-theme="dark"] .catalog-filter-drawer',property:'background',value:'#141618'},
  ...['#app[data-theme="amoled"] .catalog-selection-bar','#app[data-theme="amoled"] .catalog-filter-drawer'].flatMap(selector=>[
    {selector,property:'background',value:'#050505'},
    {selector,property:'border-color',value:'#292929'},
    {selector,property:'box-shadow',value:'none'},
    {selector,property:'backdrop-filter',value:'none'},
    {selector,property:'-webkit-backdrop-filter',value:'none'}
  ]),
  {selector:'#app .catalog-advanced-filters label span',property:'color',value:'var(--text-muted)'}
];
for(const expected of expectedCatalogSurfaceValues){
  const found=records.filter(item=>item.file==='src/ui/styles/26-card-catalog-page-components.css' &&
    item.selector===expected.selector && item.property===expected.property && item.conditions==='');
  if(found.length!==1 || found[0].value!==expected.value || found[0].important!==true || found[0].layer!=='app-overrides'){
    throw new Error('Catalog surface owner/value mismatch: '+JSON.stringify(expected)+' found='+JSON.stringify(found));
  }
}

const settingsScreenOnlySurfaceSelectors = new Set([
  '#app .settings-group',
  '#app .settings-group + .settings-group',
  '#app .settings-group-title',
  'body:has(#app[data-theme="amoled"]) #app .settings-group-title'
]);
const settingsScreenLeaks = records.filter(item =>
  item.file==='src/ui/styles/25-settings-screen-components.css' &&
  !item.selector.includes('#settings-screen') &&
  !settingsScreenOnlySurfaceSelectors.has(item.selector)
);
if(settingsScreenLeaks.length)throw new Error('CSS25 must contain only Settings Screen rules or its verified settings-group surface classes: '+JSON.stringify(settingsScreenLeaks.slice(0,10)));
const legacySettingsScreenRules=records.filter(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' && item.selector.includes('#settings-screen'));
if(legacySettingsScreenRules.length)throw new Error('Settings Screen page presentation must not remain in CSS14: '+JSON.stringify(legacySettingsScreenRules.slice(0,10)));
const settingsScreenStats=fileStats.find(item=>item.file==='src/ui/styles/25-settings-screen-components.css');
if(!settingsScreenStats || settingsScreenStats.rules!==84)throw new Error('CSS25 must own the 84 Settings Screen layout and component rules; found '+(settingsScreenStats?.rules||0));
const legacySettingsGroupSelectors = new Set([
  '#app .settings-group',
  '#app .settings-group + .settings-group',
  '#app .settings-group-title',
  'body:has(#app[data-theme="amoled"]) #app .settings-group-title'
]);
const legacySettingsRowTextLeaks = records.filter(item =>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  item.selector==='#app .setting-row small'
);
if(legacySettingsRowTextLeaks.length)throw new Error('Settings row secondary text must be owned by CSS25, not CSS14: '+JSON.stringify(legacySettingsRowTextLeaks.slice(0,10)));

const legacySettingsDarkSurfaceLeaks = records.filter(item =>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  item.selector.includes('data-theme="dark"') &&
  (item.selector.includes('.setting-row') || item.selector.includes('.settings-audio'))
);
if(legacySettingsDarkSurfaceLeaks.length)throw new Error('Dark Settings surfaces must be owned by CSS25, not CSS14: '+JSON.stringify(legacySettingsDarkSurfaceLeaks.slice(0,10)));

const settingsRowSurfaceOwner = records.filter(item =>
  item.file==='src/ui/styles/25-settings-screen-components.css' &&
  item.selector==='#app #settings-screen .setting-row' && item.property==='background' &&
  item.conditions==='' && item.layer==='app-overrides'
);
if(settingsRowSurfaceOwner.length!==1 || settingsRowSurfaceOwner[0].value!=='transparent' || !settingsRowSurfaceOwner[0].important) {
  throw new Error('Settings row background must remain transparently owned by CSS25: '+JSON.stringify(settingsRowSurfaceOwner));
}

const darkSettingsAudioSurfaceOwner = records.filter(item =>
  item.file==='src/ui/styles/25-settings-screen-components.css' &&
  item.selector==='#app[data-theme="dark"] #settings-screen .settings-audio' &&
  item.property==='background' && item.conditions==='' && item.layer==='app-overrides'
);
if(darkSettingsAudioSurfaceOwner.length!==1 || darkSettingsAudioSurfaceOwner[0].value!=='transparent' || !darkSettingsAudioSurfaceOwner[0].important) {
  throw new Error('Dark Settings audio background must be owned exactly once by CSS25: '+JSON.stringify(darkSettingsAudioSurfaceOwner));
}

const settingsRowSmallColorOwner = records.filter(item =>
  item.file==='src/ui/styles/25-settings-screen-components.css' &&
  item.selector==='#app #settings-screen .setting-row small' &&
  item.property==='color' && item.conditions===''
);
if(settingsRowSmallColorOwner.length!==1 ||
   settingsRowSmallColorOwner[0].value!=='var(--text-muted)' ||
   !settingsRowSmallColorOwner[0].important ||
   settingsRowSmallColorOwner[0].layer!=='app-overrides') {
  throw new Error('Settings row secondary text color must be owned once by CSS25: '+JSON.stringify(settingsRowSmallColorOwner));
}

const legacySettingsGroupLeaks = records.filter(item=>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  legacySettingsGroupSelectors.has(item.selector)
);
if(legacySettingsGroupLeaks.length)throw new Error('Settings group surfaces must be owned by CSS25, not CSS14: '+JSON.stringify(legacySettingsGroupLeaks.slice(0,10)));

const expectedSettingsGroupValues = [
  {selector:'#app .settings-group',property:'display',value:'flex'},
  {selector:'#app .settings-group',property:'flex-direction',value:'column'},
  {selector:'#app .settings-group',property:'min-width',value:'0'},
  {selector:'#app .settings-group',property:'gap',value:'0'},
  {selector:'#app .settings-group + .settings-group',property:'margin-top',value:'10px'},
  {selector:'#app .settings-group-title',property:'margin',value:'8px 0 4px'},
  {selector:'#app .settings-group-title',property:'padding',value:'9px 4px 7px'},
  {selector:'#app .settings-group-title',property:'color',value:'var(--text-main)'},
  {selector:'#app .settings-group-title',property:'font-size',value:'16px'},
  {selector:'#app .settings-group-title',property:'font-weight',value:'900'},
  {selector:'#app .settings-group-title',property:'line-height',value:'1.4'},
  {selector:'#app .settings-group-title',property:'border-bottom',value:'1px solid var(--surface-border)'},
  {selector:'body:has(#app[data-theme="amoled"]) #app .settings-group-title',property:'border-color',value:'#242424'}
];
for(const expected of expectedSettingsGroupValues){
  const found=records.filter(item=>item.file==='src/ui/styles/25-settings-screen-components.css' &&
    item.selector===expected.selector && item.property===expected.property && item.conditions==='');
  const expectedImportant=expected.property==='border-color' && expected.selector.startsWith('body:has');
  if(found.length!==1 || found[0].value!==expected.value || found[0].important!==expectedImportant || found[0].layer!=='app-overrides'){
    throw new Error('Settings group surface owner/value mismatch: '+JSON.stringify(expected)+' found='+JSON.stringify(found));
  }
}

const deckManagerLeaks = records.filter(item=>item.file==='src/ui/styles/23-deck-manager-components.css' &&
  (!/#decks-screen|#deck-detail-screen|\.decks-shell|\.deck-library-head|\.deck-list-section|\.deck-list-title|\.deck-tile-grid|\.deck-tile(?:$|[.#:\s>])|\.deck-tile-copy\b|\.deck-list-tools|\.deck-detail-head|\.deck-name-line|\.deck-export-button|\.deck-export-icon|\.deck-management-actions|\.deck-slot-(?:section|head|grid)|\.deck-add-button|\.delete-decks-icon|\.user-deck-|\.deck-empty-slot|\.deck-card-thumb|\.deck-card-fallback|\.deck-add-icon|#new-deck\b|#add-deck-open|#open-export-menu|#rename-deck|#empty-deck|#open-full-catalog/.test(item.selector) ||
   /#character-library-screen|#setup-screen|#editor-screen|#duel-screen|#action-overlay|#game-settings-overlay|#modal-backdrop/.test(item.selector)));
if(deckManagerLeaks.length)throw new Error('CSS23 must contain only Deck Manager/Deck Detail component rules: '+JSON.stringify(deckManagerLeaks.slice(0,10)));
const characterLibraryLeaks=records.filter(item=>item.file==='src/ui/styles/24-character-library-components.css' && !item.selector.includes('#character-library-screen'));
if(characterLibraryLeaks.length)throw new Error('CSS24 must contain only Character Library page component rules: '+JSON.stringify(characterLibraryLeaks.slice(0,10)));
const legacyCharacterLibraryRules=records.filter(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' && item.selector.includes('#character-library-screen'));
if(legacyCharacterLibraryRules.length)throw new Error('Character Library page presentation must not remain in CSS14: '+JSON.stringify(legacyCharacterLibraryRules.slice(0,10)));

const legacyCharacterSurfaceSelectors = new Set([
  '#app .deck-tile-art','#app .character-portrait','#app .library-item .character-portrait',
  '#app .library-item:hover','#app .character:hover','#app .character.selected',
  '#app .library-item','#app .character','#app .library-item small','#app .character-deck'
]);
const legacyCharacterSurfaceLeaks = records.filter(item =>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  item.selector.split(',').some(selector=>legacyCharacterSurfaceSelectors.has(selector.trim()))
);
if(legacyCharacterSurfaceLeaks.length) throw new Error('Shared character/art surfaces must be owned by CSS20/CSS23/CSS24, not CSS14: '+JSON.stringify(legacyCharacterSurfaceLeaks.slice(0,10)));

const expectedCharacterSurfaceValues = [
  {selector:'#setup-screen.screen',property:'overflow-x',value:'hidden',file:'src/ui/styles/13-setup-layout-and-motion.css'},
  {selector:'#setup-screen.screen',property:'overflow-y',value:'auto',file:'src/ui/styles/13-setup-layout-and-motion.css'},
  {selector:'#setup-screen .setup-shell',property:'width',value:'min(100%,1100px)',file:'src/ui/styles/13-setup-layout-and-motion.css'},
  {selector:'#setup-screen .setup-shell',property:'min-height',value:'100%',file:'src/ui/styles/13-setup-layout-and-motion.css'},
  {selector:'#setup-screen .setup-shell',property:'height',value:'max-content',file:'src/ui/styles/13-setup-layout-and-motion.css'},
  {selector:'#setup-screen .setup-shell',property:'flex',value:'0 0 auto',file:'src/ui/styles/13-setup-layout-and-motion.css'},
  {selector:'#setup-screen .setup-shell',property:'overflow',value:'visible',file:'src/ui/styles/13-setup-layout-and-motion.css'},
  {selector:'#app #setup-screen .screen-head>[data-back] .icon',property:'color',value:'inherit',file:'src/ui/styles/13-setup-layout-and-motion.css'},
  {selector:'#app #setup-screen .screen-head>[data-back] .icon',property:'stroke',value:'currentColor',file:'src/ui/styles/13-setup-layout-and-motion.css'},
  {selector:'#app #decks-screen .character-template-tile .deck-tile-art',property:'background',value:'var(--surface-art)',file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app #decks-screen .character-template-tile .deck-tile-art',property:'border-color',value:'var(--surface-border-strong)',file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app #decks-screen .character-template-tile .deck-tile-art',property:'color',value:'var(--text-main)',file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app #decks-screen .character-template-tile .deck-tile-art',property:'box-shadow',value:'none',file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app #decks-screen .user-deck-tile .deck-tile-art',property:'background',value:'var(--surface-art)',file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app #decks-screen .user-deck-tile .deck-tile-art',property:'border-color',value:'var(--surface-border-strong)',file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app #decks-screen .user-deck-tile .deck-tile-art',property:'box-shadow',value:'none',file:'src/ui/styles/23-deck-manager-components.css'},
  {selector:'#app #setup-screen .character:not(.selected)',property:'background',value:'var(--surface-card)',file:'src/ui/styles/20-compact-setup-character-rail.css'},
  {selector:'#app #setup-screen .character:not(.selected)',property:'border-color',value:'var(--surface-border)',file:'src/ui/styles/20-compact-setup-character-rail.css'},
  {selector:'#app #setup-screen .character:not(.selected):hover',property:'background',value:'var(--surface-hover)',file:'src/ui/styles/20-compact-setup-character-rail.css'},
  {selector:'#app #setup-screen .character .character-portrait',property:'background',value:'var(--surface-art)',file:'src/ui/styles/20-compact-setup-character-rail.css'},
  {selector:'#app #setup-screen .character .character-portrait',property:'border-color',value:'var(--surface-border-strong)',file:'src/ui/styles/20-compact-setup-character-rail.css'},
  {selector:'#app #setup-screen .character .character-deck',property:'color',value:'var(--text-muted)',file:'src/ui/styles/20-compact-setup-character-rail.css'},
  {selector:'#app #character-library-screen .library-item',property:'background',value:'var(--surface-card)',file:'src/ui/styles/24-character-library-components.css'},
  {selector:'#app #character-library-screen .library-item:not(.selected):hover',property:'background',value:'var(--surface-hover)',file:'src/ui/styles/24-character-library-components.css'},
  {selector:'#app #character-library-screen .library-item small',property:'color',value:'var(--text-muted)',file:'src/ui/styles/24-character-library-components.css'}
];
for(const expected of expectedCharacterSurfaceValues){
  const found=records.filter(item=>item.file===expected.file&&item.selector===expected.selector&&item.property===expected.property&&item.conditions==='');
  if(found.length!==1||found[0].value!==expected.value||found[0].important!==true){
    throw new Error('Character surface ownership/value mismatch: '+JSON.stringify(expected)+' found='+JSON.stringify(found));
  }
}

const legacySetupPresentationSelectors = new Set([
  '#setup-screen.screen',
  '#setup-screen .setup-shell',
  'html[data-theme="dark"] #app #setup-screen .screen-head>[data-back]',
  'html[data-theme="amoled"] #app #setup-screen .screen-head>[data-back]',
  '#app #setup-screen .screen-head>[data-back] .icon'
]);
const legacySetupPresentationLeaks = records.filter(item =>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  legacySetupPresentationSelectors.has(item.selector)
);
if(legacySetupPresentationLeaks.length) throw new Error('Setup page shell/back-control rules must not remain in CSS14: '+JSON.stringify(legacySetupPresentationLeaks.slice(0,10)));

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
  const expectedFile=selector.includes('#decks-screen')
    ? 'src/ui/styles/23-deck-manager-components.css'
    : 'src/ui/styles/24-character-library-components.css';
  if (!entry || entry.count !== 1 || entry.files?.[0]!==expectedFile) {
    throw new Error('character tile geometry must have one rule in '+expectedFile+' for '+selector+
      '; found '+(entry?.count||0)+' in '+(entry?.files||[]).join(','));
  }
  const declarations = entry.declarations[0];
  for (const [property, value] of Object.entries(expected)) {
    if (declarations[property]?.value !== value) {
      throw new Error('character tile geometry mismatch for '+selector+' '+property+': '+(declarations[property]?.value||'(missing)')+'; expected '+value);
    }
  }
}

const expectedCharacterLibraryListContexts = [
  '',
  '@media (min-width:720px)',
  '@media (orientation:landscape) and (max-height:520px)',
  '@media (min-width:700px) and (min-height:521px), (min-width:700px) and (orientation:portrait)'
].sort();
const actualCharacterLibraryListContexts = [...characterLibraryListContexts].sort();
if (JSON.stringify(actualCharacterLibraryListContexts) !== JSON.stringify(expectedCharacterLibraryListContexts)) {
  throw new Error('Character Library grid rules must retain one base rule and its three responsive contexts in CSS24: '+JSON.stringify(actualCharacterLibraryListContexts));
}

for (const selector of ['#app .catalog-category-tabs button']) {
  const count=themeSurfaceRuleCounts.get(selector)||0;
  if(count!==1)throw new Error('final theme surface selector must have one CSS26 rule: '+selector+' count='+count);
}

for (const selector of ['#app .player-hud','#app .own-hud']) {
  const count=hudSurfaceRuleCounts.get(selector)||0;
  if(count!==1)throw new Error('HUD surface rule must occur once in CSS17: '+selector+' count='+count);
}


const filterCountSurfaceProperties = ['background','color'];
for (const property of filterCountSurfaceProperties) {
  const matches=records.filter(item=>item.selector==='#app .filter-count' && item.property===property && item.conditions==='');
  if(matches.length!==1 || matches[0].file!=='src/ui/styles/13-setup-layout-and-motion.css' ||
     matches[0].layer!=='app-overrides' || matches[0].important!==true) {
    throw new Error('Filter count '+property+' must be owned once by CSS13 app-overrides: '+JSON.stringify(matches));
  }
  if(records.some(item=>item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' && item.selector==='#app .filter-count' && item.property===property)) {
    throw new Error('Filter count '+property+' must not remain in CSS14');
  }
}

const canonicalFilterGeometrySelectors = ['.filter-trigger','.filter-trigger-icon','.filter-count','#app .filter-trigger[aria-expanded="true"]'];
for (const selector of canonicalFilterGeometrySelectors) {
  const owners=filterGeometryOwners.get(selector)||new Set();
  if (!owners.has('src/ui/styles/13-setup-layout-and-motion.css') ||
      owners.has('src/ui/styles/14-legacy-consolidated-overrides.css')) {
    throw new Error('filter geometry must stay in CSS13 and not be duplicated in CSS14: '+selector+' owners='+[...owners].join(', '));
  }
}

const canonicalDeckSurfaceSelectors = [
  '#app .deck-tile','#app .deck-tile:hover','#app .deck-tile.selected'
];
for (const selector of canonicalDeckSurfaceSelectors) {
  const count=deckSurfaceRuleCounts.get(selector)||0;
  if(count!==1)throw new Error('deck surface selector must have one CSS23 owner rule: '+selector+' count='+count);
}
const expectedCharacterComponentSurfaceOwners = [
  {label:'Setup opponent-card surface',file:'src/ui/styles/20-compact-setup-character-rail.css',selector:'#app #setup-screen .character:not(.selected)'},
  {label:'Character Library card surface',file:'src/ui/styles/24-character-library-components.css',selector:'#app #character-library-screen .library-item'}
];
for (const owner of expectedCharacterComponentSurfaceOwners) {
  const key=[owner.file,owner.selector].join('\u001f');
  const count=characterComponentSurfaceRuleCounts.get(key)||0;
  if(count!==1)throw new Error(owner.label+' must have one rule in '+owner.file+': count='+count);
}

for (const property of ['color','border-color']) {
  const count=deckEmptySlotPropertyCounts.get(property)||0;
  if(count!==1)throw new Error('deck empty slot must have one CSS14 '+property+' declaration; count='+count);
}

for (const selector of ['#app #decks-screen #new-deck','#app #decks-screen #new-deck:hover']) {
  for (const property of ['background','color','border-color']) {
    const css14=newDeckSurfaceCounts.get(['src/ui/styles/14-legacy-consolidated-overrides.css',selector,property].join('\u001f'))||0;
    const css17=newDeckSurfaceCounts.get(['src/ui/styles/17-cascade-ownership-and-component-fixes.css',selector,property].join('\u001f'))||0;
    const css23=newDeckSurfaceCounts.get(['src/ui/styles/23-deck-manager-components.css',selector,property].join('\u001f'))||0;
    if(css14!==0||css17!==1||css23!==0)throw new Error('new-deck '+property+' must be owned only by CSS17 for '+selector+'; CSS14='+css14+' CSS17='+css17+' CSS23='+css23);
  }
}
const newDeckShadowCount=newDeckSurfaceCounts.get(['src/ui/styles/23-deck-manager-components.css','#app #decks-screen #new-deck','box-shadow'].join('\u001f'))||0;
const newDeckShadowLegacyCount=newDeckSurfaceCounts.get(['src/ui/styles/14-legacy-consolidated-overrides.css','#app #decks-screen #new-deck','box-shadow'].join('\u001f'))||0;
if(newDeckShadowCount!==1||newDeckShadowLegacyCount!==0)throw new Error('new-deck shadow must move from CSS14 to CSS23 exactly once; CSS14='+newDeckShadowLegacyCount+' CSS23='+newDeckShadowCount);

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
  { selector:'#app #duel-screen .duel-top', owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css', conditions:'', properties:['display','grid-template-columns','grid-template-rows','align-items','gap','direction'] },
  { selector:'#app #duel-screen .duel-top .duel-gear', owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css', conditions:'', properties:['padding','margin','background','border','box-shadow'] },
  { selector:'#app #duel-screen .duel-turn-info', owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css', conditions:'', properties:['grid-column','grid-row','min-width','white-space'] },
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
  {selector:'.catalog-advanced-filters .advanced-select',owner:'src/ui/styles/11-buttons-and-controls.css',conditions:'',properties:['width','min-width','max-width','padding-inline','direction']},
  {selector:'.screen.active',owner:'src/ui/styles/13-setup-layout-and-motion.css',conditions:'',properties:['backface-visibility']},
  {selector:'html[data-theme="dark"] #app #decks-screen .delete-decks-icon',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['background','background-image','color','box-shadow','border-color']},
  {selector:'html[data-theme="dark"] #app #setup-screen .screen-head>button[data-back].icon-btn',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['background','background-image','border-color','color','box-shadow']},
  {selector:'html[data-theme="amoled"] #app #setup-screen .screen-head>button[data-back].icon-btn',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['background','background-image','border-color','color','box-shadow']},
  {selector:'html[data-theme="amoled"] #app #decks-screen .delete-decks-icon',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['background','background-image','color','box-shadow','border-color']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['grid-column','grid-row','min-width','margin','direction']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .player-avatar',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['width','height','overflow']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .player-info',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['display']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .player-info b',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['grid-column','grid-row','line-height','white-space','text-overflow']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .player-info small',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['display','grid-column','grid-row','font-size']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .lp-readout',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['grid-column','grid-row','line-height','white-space','direction']},
  {selector:'#app #duel-screen .duel-top .player-hud.opponent .hud-meter',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['width','height']},
  {selector:'#app #duel-screen .arena-mat #context-orb',owner:'src/ui/styles/17-cascade-ownership-and-component-fixes.css',conditions:'',properties:['width','height','border-radius']}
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


const intentionalConflictKeys = [];
const observedConflictKeys=conflicts.map(item=>[item.selector,item.property,item.conditions].join('\u001f')).sort();
if(observedConflictKeys.length!==intentionalConflictKeys.length||
   observedConflictKeys.some((key,index)=>key!==intentionalConflictKeys[index])) {
  throw new Error('Unexpected CSS conflicts remain: '+JSON.stringify(observedConflictKeys));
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
  const css14OwnerCount=records.filter(item=>item.file==='src/ui/styles/12-navigation.css' &&
    item.selector===selector && item.property===property && item.conditions==='' &&
    item.layer==='base' && item.important===true && item.value==='#f1f3f4').length;
  if(css15Count!==0 || css14OwnerCount!==1)throw new Error('Back-button icon cascade owner mismatch for '+property+': CSS15='+css15Count+' CSS12 base owner='+css14OwnerCount);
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
  {selector:'.arena-mat',property:'grid-template-columns',conditions:'',value:'repeat(9,var(--cw))'},
  {selector:'.zone-row',property:'grid-template-columns',conditions:'',value:'repeat(5,var(--cw))'},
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
  {selector:'.zone',property:'width',value:'var(--cw)'},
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


const duelAvatarStyleContracts = [
  {selector:'.player-hud .player-avatar',property:'width',value:'30px'},
  {selector:'.player-hud .player-avatar',property:'height',value:'30px'},
  {selector:'.player-hud .player-avatar',property:'border-radius',value:'9px'},
  {selector:'.player-hud .player-avatar',property:'border',value:'2px solid var(--c)'},
  {selector:'.player-hud .player-avatar',property:'font-weight',value:'800'},
  {selector:'.own-hud .player-avatar',property:'width',value:'30px'},
  {selector:'.own-hud .player-avatar',property:'height',value:'30px'},
  {selector:'.own-hud .player-avatar',property:'border-radius',value:'9px'},
  {selector:'.own-hud .player-avatar',property:'border',value:'2px solid var(--c)'},
  {selector:'.own-hud .player-avatar',property:'font-weight',value:'800'}
];
for(const contract of duelAvatarStyleContracts){
  const owner=records.filter(item=>item.file==='src/ui/styles/05-duel-board.css'&&item.selector===contract.selector&&
    item.property===contract.property&&item.conditions===''&&item.layer==='board'&&!item.important&&item.value===contract.value);
  const unscoped=records.filter(item=>item.file==='src/ui/styles/05-duel-board.css'&&item.selector==='.player-avatar'&&
    item.property===contract.property&&item.conditions==='');
  if(owner.length!==1||unscoped.length!==0)throw new Error('CSS05 must own only HUD-scoped avatar '+contract.selector+' '+contract.property+
    ': scoped='+owner.length+' unscoped='+unscoped.length);
}

/* Focused ownership contracts for the final CSS cascade audit. */
const opponentAvatarSelector = '#app #duel-screen .duel-top .player-hud.opponent .player-avatar';
for (const property of ['width','min-width','height','min-height']) {
  const legacy=records.filter(item=>['src/ui/styles/09-duel-presentation.css','src/ui/styles/15-final-theme-camera-board-fixes.css','src/ui/styles/16-duel-board-sizing.css','src/ui/styles/22-deck-import-duel-polish.css'].includes(item.file)&&item.selector===opponentAvatarSelector&&item.property===property&&item.conditions==='');
  const owner=records.filter(item=>item.file==='src/ui/styles/17-cascade-ownership-and-component-fixes.css'&&item.selector===opponentAvatarSelector&&item.property===property&&item.conditions===''&&item.layer==='base'&&item.important===true&&item.value==='40px');
  if(legacy.length!==0||owner.length!==1)throw new Error('Opponent avatar must have CSS17 as sole 40px owner: '+property);
}
const ownAvatarSelector = '#app #duel-screen .own-hud .player-avatar';
for (const property of ['width','min-width','height','min-height']) {
  const legacy=records.filter(item=>['src/ui/styles/09-duel-presentation.css','src/ui/styles/15-final-theme-camera-board-fixes.css','src/ui/styles/16-duel-board-sizing.css','src/ui/styles/22-deck-import-duel-polish.css'].includes(item.file)&&item.selector===ownAvatarSelector&&item.property===property&&item.conditions==='');
  const owner=records.filter(item=>item.file==='src/ui/styles/17-cascade-ownership-and-component-fixes.css'&&item.selector===ownAvatarSelector&&item.property===property&&item.conditions===''&&item.layer==='base'&&item.important===true&&item.value==='40px');
  if(legacy.length!==0||owner.length!==1)throw new Error('Own avatar must have CSS17 as sole 40px owner: '+property);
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
  ((item.selector === 'from' || item.selector === 'to') && item.conditions === '@keyframes screenIn')
);
if (legacyScreenMotion.length !== 0) throw new Error('Legacy screenIn animations must be removed; CSS13 owns screen entry');
const canonicalScreenAnimation = records.filter(item =>
  item.file === 'src/ui/styles/13-setup-layout-and-motion.css' && item.selector === '.screen.active' && item.property === 'animation' &&
  item.conditions === '' && item.layer === 'app-overrides' && item.value.startsWith('ux-screen-enter ')
);
if (canonicalScreenAnimation.length !== 1) throw new Error('CSS13 must be the sole active-screen animation owner; found '+canonicalScreenAnimation.length);
const reducedMotionScreenRule = records.filter(item =>
  item.file === 'src/ui/styles/13-setup-layout-and-motion.css' && item.selector === '.screen.active' && item.property === 'animation' &&
  item.conditions === '@media (prefers-reduced-motion:reduce)' && item.value === 'none' && item.important === true
);
if (reducedMotionScreenRule.length !== 1) throw new Error('CSS13 canonical screen animation must retain its reduced-motion override');

/* CSS05 is the sole owner of duel board grid placements. */
const boardGridPlacements = [
  {selector:'.pile-deck-opponent',column:'1',row:'1',transform:'rotate(-11deg)'},
  {selector:'.field-opponent',column:'8',row:'2'},
  {selector:'.pile-extra-opponent',column:'9',row:'1',transform:'rotate(11deg)'},
  {selector:'.opponent-grave-pile',column:'1',row:'2'},
  {selector:'.opponent-banished-pile',column:'2',row:'2'},
  {selector:'.own-banished-pile',column:'8',row:'4'},
  {selector:'.own-grave-pile',column:'9',row:'4'},
  {selector:'.pile-extra-own',column:'1',row:'5',transform:'rotate(-11deg)'},
  {selector:'.field-own',column:'2',row:'4'},
  {selector:'.pile-deck-own',column:'9',row:'5',transform:'rotate(11deg)'}
];
for(const contract of boardGridPlacements){
  for(const [property,value] of [['grid-column',contract.column],['grid-row',contract.row]]){
    const stale=records.filter(item=>item.file==='src/ui/styles/01-foundation-and-components.css'&&item.selector===contract.selector&&item.property===property&&item.conditions==='');
    const owner=records.filter(item=>item.file==='src/ui/styles/05-duel-board.css'&&item.selector===contract.selector&&item.property===property&&item.conditions===''&&item.layer==='board'&&item.important===false&&item.value===value);
    if(stale.length!==0||owner.length!==1)throw new Error('CSS05 placement owner mismatch: '+contract.selector+' '+property);
  }
  if(contract.transform){const transform=records.filter(item=>item.file==='src/ui/styles/01-foundation-and-components.css'&&item.selector===contract.selector&&item.property==='transform'&&item.value===contract.transform);if(transform.length!==1)throw new Error('Pile rotation missing: '+contract.selector);}
}

/* Single-owner assertions for shared setup/control alignment values. */
const setupGridColumnOwner = records.filter(item=>item.file==='src/ui/styles/13-setup-layout-and-motion.css'&&
  item.selector==='.setup-bottom'&&item.property==='grid-template-columns'&&item.conditions===''&&
  item.layer==='app-overrides'&&item.important===false&&
  item.value==='minmax(0, 1fr) minmax(184px, auto) minmax(0, 1fr)');
const setupGridLegacy = records.filter(item=>item.file==='src/ui/styles/01-foundation-and-components.css'&&
  item.selector==='.setup-bottom'&&item.property==='grid-template-columns'&&item.conditions==='');
if(setupGridColumnOwner.length!==1||setupGridLegacy.length!==0)throw new Error('CSS13 must be sole owner of the setup grid columns: owner='+setupGridColumnOwner.length+' legacy='+setupGridLegacy.length);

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
if (touchFilter.length !== 0 || filterOverride.length !== 1 || pressTransform.length !== 1) {
  throw new Error('Button press feedback contract changed: touch filter='+touchFilter.length+' filter reset='+filterOverride.length+' transform feedback='+pressTransform.length);
}


/* Single owners for the remaining non-duel global UI components. */
const assertSoleOwner = (selector, property, file, layer, value, important=false, conditions='') => {
  const found=records.filter(item=>item.selector===selector&&item.property===property&&item.conditions===conditions);
  if(found.length!==1||found[0].file!==file||found[0].layer!==layer||found[0].value!==value||found[0].important!==important) {
    throw new Error('Canonical CSS owner mismatch: '+selector+' '+property+' found='+JSON.stringify(found));
  }
};

/* Shared panel surfaces: CSS01 owns the base glass primitive; CSS14 owns only its Dark/AMOLED theme skins. */
for (const [selector,property,file,layer,value,important] of [
  ['.glass','background','src/ui/styles/01-foundation-and-components.css','base','linear-gradient(145deg,rgba(28,35,45,.78),rgba(12,16,22,.87))',false],
  ['.glass','border','src/ui/styles/01-foundation-and-components.css','base','1px solid var(--line)',false],
  ['.glass','box-shadow','src/ui/styles/01-foundation-and-components.css','base','var(--shadow),inset 0 1px 0 rgba(255,255,255,.055)',false],
  ['.glass','backdrop-filter','src/ui/styles/01-foundation-and-components.css','base','blur(18px)',false],
  ['.glass','-webkit-backdrop-filter','src/ui/styles/01-foundation-and-components.css','base','blur(18px)',false],
  ['#app[data-theme="dark"] .glass','background','src/ui/styles/14-legacy-consolidated-overrides.css','app-overrides','#17191b',true],
  ['#app[data-theme="dark"] .glass','border-color','src/ui/styles/14-legacy-consolidated-overrides.css','app-overrides','#ffffff20',true],
  ['#app[data-theme="dark"] .glass','box-shadow','src/ui/styles/14-legacy-consolidated-overrides.css','app-overrides','0 12px 32px #0006,inset 0 1px #ffffff08',false],
  ['#app[data-theme="dark"] .glass','backdrop-filter','src/ui/styles/14-legacy-consolidated-overrides.css','app-overrides','none',true],
  ['#app[data-theme="dark"] .glass','-webkit-backdrop-filter','src/ui/styles/14-legacy-consolidated-overrides.css','app-overrides','none',true],
  ['#app[data-theme="amoled"] .glass','background','src/ui/styles/14-legacy-consolidated-overrides.css','app-overrides','#050505',true],
  ['#app[data-theme="amoled"] .glass','border-color','src/ui/styles/14-legacy-consolidated-overrides.css','app-overrides','#292929',true],
  ['#app[data-theme="amoled"] .glass','box-shadow','src/ui/styles/14-legacy-consolidated-overrides.css','app-overrides','none',true],
  ['#app[data-theme="amoled"] .glass','backdrop-filter','src/ui/styles/14-legacy-consolidated-overrides.css','app-overrides','none',true],
  ['#app[data-theme="amoled"] .glass','-webkit-backdrop-filter','src/ui/styles/14-legacy-consolidated-overrides.css','app-overrides','none',true]
]) assertSoleOwner(selector,property,file,layer,value,important);

/* The Setup life-point panel is a page component; its surface is not part of the shared glass theme. */
for (const [property,value] of [
  ['color','var(--text-main)'],
  ['background','var(--surface-1)'],
  ['border-color','var(--surface-border)'],
  ['box-shadow','0 10px 28px #0006'],
  ['backdrop-filter','none'],
  ['-webkit-backdrop-filter','none']
]) assertSoleOwner('#app .lp-panel',property,'src/ui/styles/17-cascade-ownership-and-component-fixes.css','app-overrides',value,true);
assertSoleOwner('#app[data-theme="dark"] .lp-panel','background','src/ui/styles/17-cascade-ownership-and-component-fixes.css','app-overrides','#141618',true);
for (const [property,value] of [
  ['background','#050505'],['border-color','#292929'],['box-shadow','none'],
  ['backdrop-filter','none'],['-webkit-backdrop-filter','none']
]) assertSoleOwner('#app[data-theme="amoled"] .lp-panel',property,'src/ui/styles/17-cascade-ownership-and-component-fixes.css','app-overrides',value,true);
for(const [property,value] of [
  ['--bg','#070b14'],['--bg2','#0d1524'],['--panel','rgba(19,30,48,.88)'],
  ['--panel2','rgba(28,43,66,.92)'],['--panel3','#24364f'],['--line','rgba(150,190,235,.15)'],
  ['--line2','rgba(150,190,235,.28)'],['--gold','#e2b45a'],['--r-sm','8px'],
  ['--r-md','11px'],['--r-lg','15px'],['--r-xl','20px'],
  ['font-family',"Tajawal,Cairo,'Noto Sans Arabic',system-ui,sans-serif"]
]) assertSoleOwner(':root',property,'src/ui/styles/03-visual-theme.css','theme',value);
for(const [property,value] of [['width','20px'],['height','20px'],['stroke-width','1.8']])
  assertSoleOwner('.icon',property,'src/ui/styles/06-icons.css','icons',value);
assertSoleOwner('.icon','flex','src/ui/styles/01-foundation-and-components.css','base','0 0 auto');
for(const [property,value] of [
  ['border-radius','12px'],['border','1px solid var(--line2)'],
  ['background','linear-gradient(#263a58,#142238)']
]) assertSoleOwner('.icon-btn',property,'src/ui/styles/03-visual-theme.css','theme',value);
assertSoleOwner('.icon-btn','min-width','src/ui/styles/08-touch-and-hit-testing.css','touch','44px');
for(const [property,value] of [
  ['font-size','11px'],['overflow','visible'],['text-overflow','clip'],['white-space','normal']
]) assertSoleOwner('.deck-tile-copy b',property,'src/ui/styles/07-screen-adjustments.css','screens',value);
assertSoleOwner('.filter-trigger','display','src/ui/styles/13-setup-layout-and-motion.css','app-overrides','inline-flex');
assertSoleOwner('.btn','gap','src/ui/styles/13-setup-layout-and-motion.css','app-overrides','.55em');
assertSoleOwner('button:focus-visible','outline','src/ui/styles/08-touch-and-hit-testing.css','touch','2px solid var(--gold)');
assertSoleOwner('button:focus-visible','outline-offset','src/ui/styles/08-touch-and-hit-testing.css','touch','2px');
assertSoleOwner('#app button:focus-visible','outline-color','src/ui/styles/17-cascade-ownership-and-component-fixes.css','app-overrides','var(--text-main)',true);
assertSoleOwner('button:active','filter','src/ui/styles/13-setup-layout-and-motion.css','app-overrides','none');
assertSoleOwner('html','min-height','src/ui/styles/10-orientation-and-app-frame.css','app-overrides','0');
assertSoleOwner('body','min-height','src/ui/styles/10-orientation-and-app-frame.css','app-overrides','0');
assertSoleOwner('body','background','src/ui/styles/04-backgrounds.css','background','radial-gradient(120% 70% at 50% 0,#1b2c4a,#070b14 70%) fixed #070b14');
assertSoleOwner('#app','min-height','src/ui/styles/10-orientation-and-app-frame.css','app-overrides','0');
assertSoleOwner('.screen-scroll','width','src/ui/styles/13-setup-layout-and-motion.css','app-overrides','min(100%, 1560px)');
assertSoleOwner('#app #character-library-screen .library-list','overflow','src/ui/styles/22-deck-import-duel-polish.css','app-overrides','visible',true);
assertSoleOwner('#app #character-library-screen .library-list','min-height','src/ui/styles/22-deck-import-duel-polish.css','app-overrides','0',true);
assertSoleOwner('#app #character-library-screen .library-list','display','src/ui/styles/24-character-library-components.css','app-overrides','grid',true);
assertSoleOwner('#app #character-library-screen .library-list','grid-template-columns','src/ui/styles/24-character-library-components.css','app-overrides','repeat(2,minmax(0,1fr))',true);
assertSoleOwner('#app #character-library-screen .library-item.selected','background','src/ui/styles/24-character-library-components.css','app-overrides','var(--surface-3)',true);
const legacySharedArtRules=records.filter(item=>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  ['#app .character-art-slot','#app .character-art-slot img','#app .character-art-monogram'].includes(item.selector)
);
if(legacySharedArtRules.length)throw new Error('Shared character art primitives must be owned by CSS01, not CSS14: '+JSON.stringify(legacySharedArtRules.slice(0,10)));
for (const [selector,property,value] of [
  ['#app .character-art-slot','position','relative'],
  ['#app .character-art-slot','display','grid'],
  ['#app .character-art-slot','background','var(--surface-art)'],
  ['#app .character-art-slot','border','1px solid var(--surface-border-strong)'],
  ['#app .character-art-slot img','object-fit','cover'],
  ['#app .character-art-monogram','font-size','clamp(24px,5vw,42px)'],
  ['#app .character-art-monogram','background','radial-gradient(circle at 50% 25%,var(--surface-3),var(--surface-art) 72%)']
]) assertSoleOwner(selector,property,'src/ui/styles/01-foundation-and-components.css','app-overrides',value);
const legacySharedFormRules=records.filter(item=>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  ['#app .search-wrap','#app input:not([type=range]):not([type=file])','#app textarea'].includes(item.selector)
);
if(legacySharedFormRules.length)throw new Error('Shared form theme must be owned by CSS11, not CSS14: '+JSON.stringify(legacySharedFormRules.slice(0,10)));
for (const selector of ['#app .search-wrap','#app input:not([type=range]):not([type=file])','#app textarea']) {
  for (const [property,value] of [['color','var(--text-main)'],['background','var(--surface-2)'],['border-color','var(--surface-border)']])
    assertSoleOwner(selector,property,'src/ui/styles/11-buttons-and-controls.css','app-overrides',value,true);
}
const legacyBackButtonRules=records.filter(item=>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  ['#app .screen-head > button[data-back].icon-btn','#app button[data-back].icon-btn',
   '#app .screen-head > button[data-back].icon-btn .icon','#app button[data-back].icon-btn .icon',
   '#app .screen-head > button[data-back]:focus-visible'].includes(item.selector)
);
if(legacyBackButtonRules.length)throw new Error('Shared back-button base, icon and focus rules must be owned by CSS12, not CSS14: '+JSON.stringify(legacyBackButtonRules.slice(0,10)));
for(const selector of ['#app .screen-head > button[data-back].icon-btn','#app button[data-back].icon-btn']){
  for(const [property,value] of [
    ['display','inline-grid'],['place-items','center'],['width','46px'],['min-width','46px'],
    ['height','46px'],['min-height','46px'],['padding','0'],['border-radius','50%'],
    ['color','#f1f3f4'],['background','linear-gradient(145deg,#24282c,#111315)'],
    ['border','1px solid #555d63'],['box-shadow','inset 0 1px #ffffff18,0 3px 8px #0007']
  ]) assertSoleOwner(selector,property,'src/ui/styles/12-navigation.css','base',value,true);
}
for(const selector of ['#app .screen-head > button[data-back].icon-btn .icon','#app button[data-back].icon-btn .icon']){
  assertSoleOwner(selector,'color','src/ui/styles/12-navigation.css','base','#f1f3f4',true);
  assertSoleOwner(selector,'stroke','src/ui/styles/12-navigation.css','base','#f1f3f4',true);
}
assertSoleOwner('#app .screen-head > button[data-back]:focus-visible','outline','src/ui/styles/12-navigation.css','base','2px solid #f1f3f4',true);
assertSoleOwner('#app .screen-head > button[data-back]:focus-visible','outline-offset','src/ui/styles/12-navigation.css','base','3px',true);
assertSoleOwner('#app .screen-head > button[data-back].icon-btn','transition','src/ui/styles/12-navigation.css','base','none',true,'@media (prefers-reduced-motion:reduce)');
const legacyPlayerInfoSecondaryText=records.filter(item=>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  item.selector==='#app .player-info small'
);
if(legacyPlayerInfoSecondaryText.length)throw new Error('Player HUD secondary text must use the explicit CSS17 HUD component owners, not generic CSS14: '+JSON.stringify(legacyPlayerInfoSecondaryText.slice(0,8)));
assertSoleOwner('#app #duel-screen .duel-top .player-hud.opponent .player-info small','color','src/ui/styles/17-cascade-ownership-and-component-fixes.css','base','var(--text-muted)',true);
assertSoleOwner('#app #duel-screen .own-hud .player-info small','color','src/ui/styles/17-cascade-ownership-and-component-fixes.css','base','var(--text-muted)',true);
const legacyPrimaryButtonRules=records.filter(item=>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  (item.selector==='#app .btn.primary' || item.selector==='#app .btn.primary:hover')
);
if(legacyPrimaryButtonRules.length)throw new Error('In-app primary-button surfaces must be owned by CSS11, not CSS14: '+JSON.stringify(legacyPrimaryButtonRules.slice(0,8)));
for (const [selector,property,value] of [
  ['#app .btn.primary','background','#f4f5f6'],
  ['#app .btn.primary','background-image','none'],
  ['#app .btn.primary','color','#111315'],
  ['#app .btn.primary','border-color','#fff'],
  ['#app .btn.primary','box-shadow','0 4px 12px #0006'],
  ['#app .btn.primary:hover','background','#fff']
]) assertSoleOwner(selector,property,'src/ui/styles/11-buttons-and-controls.css','base',value,true);
assertSoleOwner('.btn.primary','background','src/ui/styles/11-buttons-and-controls.css','base','#fff');
const legacyPortalShellThemeRules=records.filter(item =>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  ['#app .modal-card','#app .sheet','#app .detail-panel','#app[data-theme="amoled"] .modal-card'].includes(item.selector)
);
if(legacyPortalShellThemeRules.length) throw new Error('Portal overlays are outside #app and must keep their surfaces in CSS19/CSS27, not CSS14: '+JSON.stringify(legacyPortalShellThemeRules.slice(0,10)));
for(const [selector,value,file,layer] of [
  ['html[data-theme="dark"] #modal-backdrop .modal-card','#141618','src/ui/styles/27-modal-backdrop-components.css','app-overrides'],
  ['html[data-theme="amoled"] #modal-backdrop .modal-card','#000','src/ui/styles/27-modal-backdrop-components.css','app-overrides'],
  ['html[data-theme="dark"] #action-overlay .sheet','#141618','src/ui/styles/19-card-detail-overlay.css','app-overrides'],
  ['html[data-theme="amoled"] #action-overlay .sheet','#000','src/ui/styles/19-card-detail-overlay.css','app-overrides'],
  ['html[data-theme="dark"] #detail-overlay .detail-panel','#141618','src/ui/styles/19-card-detail-overlay.css','base'],
  ['html[data-theme="amoled"] #detail-overlay .detail-panel','#000','src/ui/styles/19-card-detail-overlay.css','base']
]) assertSoleOwner(selector,'background',file,layer,value,true);

const legacyCharacterLibraryCreateAction=records.filter(item=>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  (item.selector==='#app #new-character-deck' || item.selector==='#app #new-character-deck:hover')
);
if(legacyCharacterLibraryCreateAction.length)throw new Error('The Character Library create action must be owned by CSS24, not CSS14: '+JSON.stringify(legacyCharacterLibraryCreateAction.slice(0,8)));
for (const [property,value] of [
  ['color','#111315'],['background','#f4f5f6'],['border','1px solid #fff'],['box-shadow','0 4px 12px #0006']
]) assertSoleOwner('#app #character-library-screen #new-character-deck',property,'src/ui/styles/24-character-library-components.css','app-overrides',value,true);
assertSoleOwner('#app #character-library-screen #new-character-deck:hover','background','src/ui/styles/24-character-library-components.css','app-overrides','#fff',true);
const legacyMatchActionBorderRules=records.filter(item=>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' && item.selector==='#app .match-action'
);
if(legacyMatchActionBorderRules.length)throw new Error('Home match-action border is already owned by the more-specific CSS12 home navigation rule; stale CSS14 override found: '+JSON.stringify(legacyMatchActionBorderRules.slice(0,8)));
assertSoleOwner('#home-screen .home-nav .home-action','border-color','src/ui/styles/12-navigation.css','app-overrides','transparent',true);
const legacyFilterTabThemeRules = records.filter(item =>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  (item.selector==='#app .filter-tab' || item.selector==='#app .subfilter-tab')
);
if(legacyFilterTabThemeRules.length) throw new Error('Generic filter-tab theme surfaces must be owned by CSS17 state rules, not CSS14: '+JSON.stringify(legacyFilterTabThemeRules.slice(0,10)));
const legacyAmoledFilterTabFallbacks=records.filter(item=>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  (item.selector==='#app[data-theme="amoled"] .filter-tab:not(.active)' ||
   item.selector==='#app[data-theme="amoled"] .subfilter-tab:not(.active)')
);
if(legacyAmoledFilterTabFallbacks.length)throw new Error('AMOLED inactive filter surfaces must use the important CSS17 state owner; stale normal-priority CSS14 fallback found: '+JSON.stringify(legacyAmoledFilterTabFallbacks.slice(0,10)));
const legacySetupThemeSurfaceRules=records.filter(item =>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  [
    '#app[data-theme="dark"] .opponent-panel',
    '#app[data-theme="amoled"] .opponent-panel',
    '#app[data-theme="amoled"] .selected-opponent-card',
    '#app[data-theme="amoled"] .you-panel'
  ].includes(item.selector)
);
if(legacySetupThemeSurfaceRules.length)throw new Error('Dark/AMOLED Setup panel surfaces must be owned by CSS20, not CSS14: '+JSON.stringify(legacySetupThemeSurfaceRules.slice(0,10)));
assertSoleOwner('#app[data-theme="dark"] .opponent-panel','background','src/ui/styles/20-compact-setup-character-rail.css','app-overrides','#141618',true);
for(const selector of [
  '#app[data-theme="amoled"] .opponent-panel',
  '#app[data-theme="amoled"] .selected-opponent-card',
  '#app[data-theme="amoled"] .you-panel'
]) {
  for(const [property,value] of [
    ['background','#050505'],['border-color','#292929'],['box-shadow','none'],
    ['backdrop-filter','none'],['-webkit-backdrop-filter','none']
  ]) assertSoleOwner(selector,property,'src/ui/styles/20-compact-setup-character-rail.css','app-overrides',value,true);
}

const legacySharedPanelSurfaceRules=records.filter(item=>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  ['#app .you-panel','#app .opponent-panel','#app .deck-summary','#app .deck-overview-card',
   '#app .active-deck-panel'].includes(item.selector)
);
if(legacySharedPanelSurfaceRules.length)throw new Error('Setup panels must be owned by CSS20 and unused deck panel names must stay out of CSS14: '+JSON.stringify(legacySharedPanelSurfaceRules.slice(0,12)));
for (const [selector,property,value] of [
  ['#setup-screen .you-panel','color','var(--text-main)'],
  ['#setup-screen .you-panel','background','var(--surface-1)'],
  ['#setup-screen .you-panel','border-color','var(--surface-border)'],
  ['#setup-screen .you-panel','box-shadow','0 10px 28px #0006'],
  ['#setup-screen .you-panel','backdrop-filter','none'],
  ['#setup-screen .you-panel','-webkit-backdrop-filter','none'],
  ['#setup-screen .opponent-panel','color','var(--text-main)'],
  ['#setup-screen .opponent-panel','background','transparent'],
  ['#setup-screen .opponent-panel','border','0'],
  ['#setup-screen .opponent-panel','box-shadow','none'],
  ['#setup-screen .opponent-panel','backdrop-filter','none'],
  ['#setup-screen .opponent-panel','-webkit-backdrop-filter','none']
]) assertSoleOwner(selector,property,'src/ui/styles/20-compact-setup-character-rail.css','app-overrides',value,true);
const legacyDiceSurfaceRules=records.filter(item=>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' && item.selector==='#app .dice-btn'
);
if(legacyDiceSurfaceRules.length)throw new Error('The Setup random-opponent dice surface must not be overridden by CSS14: '+JSON.stringify(legacyDiceSurfaceRules.slice(0,10)));
assertSoleOwner('#app #setup-screen .opponent-row .dice-btn','color','src/ui/styles/20-compact-setup-character-rail.css','base','var(--text-main)',true);
assertSoleOwner('#app #setup-screen .opponent-row .dice-btn','background','src/ui/styles/20-compact-setup-character-rail.css','base','transparent',true);
assertSoleOwner('#app #setup-screen .opponent-row .dice-btn','border','src/ui/styles/20-compact-setup-character-rail.css','base','0',true);

for (const [selector,property,value] of [
  ['#app .filter-tab:not(.active)','color','var(--text-main)'],
  ['#app .filter-tab:not(.active)','background','var(--surface-2)'],
  ['#app .filter-tab:not(.active)','border-color','var(--surface-border)'],
  ['#app .subfilter-tab:not(.active)','color','var(--text-main)'],
  ['#app .subfilter-tab:not(.active)','background','var(--surface-2)'],
  ['#app .subfilter-tab:not(.active)','border-color','var(--surface-border)'],
  ['#app .filter-tab.active','color','#111315'],
  ['#app .filter-tab.active','background','#f2f3f4'],
  ['#app .filter-tab.active','border-color','#fff'],
  ['#app .subfilter-tab.active','color','#111315'],
  ['#app .subfilter-tab.active','background','#f2f3f4'],
  ['#app .subfilter-tab.active','border-color','#fff']
]) assertSoleOwner(selector,property,'src/ui/styles/17-cascade-ownership-and-component-fixes.css','base',value,true);
assertSoleOwner('.filter-tab.active','background','src/ui/styles/11-buttons-and-controls.css','base','#f2f3f4');
assertSoleOwner('.filter-tab.active','color','src/ui/styles/11-buttons-and-controls.css','base','#111315');
assertSoleOwner('.subfilter-tab.active','background','src/ui/styles/11-buttons-and-controls.css','base','#f2f3f4');
assertSoleOwner('.subfilter-tab.active','color','src/ui/styles/11-buttons-and-controls.css','base','#111315');
assertSoleOwner('.toggle.on','background','src/ui/styles/11-buttons-and-controls.css','base','#30373d');
assertSoleOwner('.toggle.on','border-color','src/ui/styles/11-buttons-and-controls.css','base','#596168');
assertSoleOwner('.toggle.on:after','background','src/ui/styles/11-buttons-and-controls.css','base','#46515a');
assertSoleOwner('.btn.primary','background-image','src/ui/styles/11-buttons-and-controls.css','base','none');
assertSoleOwner('.btn.primary','color','src/ui/styles/11-buttons-and-controls.css','base','#111315');
assertSoleOwner('.btn.primary','border-color','src/ui/styles/11-buttons-and-controls.css','base','#fff');
const legacyCatalogAddedRules=records.filter(item=>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  (item.selector==='#app .catalog-card.added' || item.selector==='#app .catalog-card.added::after')
);
if(legacyCatalogAddedRules.length)throw new Error('Unused catalog-card.added styling must not return; active card selection is is-selected: '+JSON.stringify(legacyCatalogAddedRules.slice(0,10)));
assertSoleOwner('.catalog-card.is-selected:after','background','src/ui/styles/11-buttons-and-controls.css','base','#f2f3f4');
assertSoleOwner('.catalog-card.is-selected:after','color','src/ui/styles/11-buttons-and-controls.css','base','#111315');
assertSoleOwner('.catalog-card.is-selected','outline','src/ui/styles/11-buttons-and-controls.css','base','2px solid #f2f3f4');
assertSoleOwner('.catalog-card.is-selected','outline-offset','src/ui/styles/11-buttons-and-controls.css','base','2px');
assertSoleOwner('#app .btn.pill:not(.primary)','background','src/ui/styles/17-cascade-ownership-and-component-fixes.css','base','var(--surface-2)',true);
assertSoleOwner('#app .btn.pill:not(.primary)','background-image','src/ui/styles/17-cascade-ownership-and-component-fixes.css','base','none',true);
assertSoleOwner('#app .icon-btn:not(.deck-add-button):not(#open-game-settings)','background','src/ui/styles/17-cascade-ownership-and-component-fixes.css','base','var(--surface-2)',true);
assertSoleOwner('#app .icon-btn:not(.deck-add-button):not(#open-game-settings)','background-image','src/ui/styles/17-cascade-ownership-and-component-fixes.css','base','none',true);
assertSoleOwner('#app .icon-btn:not(.deck-add-button):not(#open-game-settings)','color','src/ui/styles/17-cascade-ownership-and-component-fixes.css','base','var(--text-main)',true);
assertSoleOwner('#app .icon-btn:not(.deck-add-button):not(#open-game-settings)','border-color','src/ui/styles/17-cascade-ownership-and-component-fixes.css','base','var(--surface-border)',true);
assertSoleOwner('#app .icon-btn:not(.deck-add-button):not(#open-game-settings)','box-shadow','src/ui/styles/17-cascade-ownership-and-component-fixes.css','base','none',true);

const legacyGenericIconButtonRules = records.filter(item =>
  item.file==='src/ui/styles/14-legacy-consolidated-overrides.css' &&
  ['#app .icon-btn:not(.add-deck-icon)',
   '#app .icon-btn:not(.add-deck-icon) .icon',
   '#app .icon-btn:not(.add-deck-icon):hover'].includes(item.selector)
);
if(legacyGenericIconButtonRules.length)throw new Error('Generic icon-button surfaces and glyph rules must not return to CSS14: '+JSON.stringify(legacyGenericIconButtonRules.slice(0,10)));
assertSoleOwner('#app .duel-gear .icon-btn:hover','background','src/ui/styles/14-legacy-consolidated-overrides.css','base','#303438',true);
assertSoleOwner('#app .duel-gear .icon-btn:hover','border-color','src/ui/styles/14-legacy-consolidated-overrides.css','base','#7b8389',true);
assertSoleOwner('#app .duel-gear .icon-btn:hover','box-shadow','src/ui/styles/14-legacy-consolidated-overrides.css','base','0 4px 12px #0007',true);
assertSoleOwner('#app .btn:not(.primary):not(.danger):not(.danger-soft):hover','background-color','src/ui/styles/17-cascade-ownership-and-component-fixes.css','base','var(--surface-hover)',true);
assertSoleOwner('#app .filter-tab:not(.active):hover','background-color','src/ui/styles/17-cascade-ownership-and-component-fixes.css','base','var(--surface-hover)',true);
assertSoleOwner('#app .custom-select-trigger:hover','border-color','src/ui/styles/21-custom-select-components.css','app-overrides','var(--surface-border-strong)',true);
assertSoleOwner('.catalog-card>b','display','src/ui/styles/01-foundation-and-components.css','base','block');
assertSoleOwner('.catalog-filter-drawer','max-height','src/ui/styles/01-foundation-and-components.css','base','45cqh');
assertSoleOwner('.catalog-advanced-filters','grid-template-columns','src/ui/styles/01-foundation-and-components.css','base','repeat(auto-fit,minmax(min(110px,100%),1fr))');
assertSoleOwner('.deck-card-thumb img','object-fit','src/ui/styles/02-layout-and-responsive.css','base','contain');
const cardTitleClamp=records.filter(item=>item.file==='src/ui/styles/01-foundation-and-components.css'&&item.selector==='.catalog-card>b'&&item.property==='display'&&item.conditions==='@supports (-webkit-line-clamp: 2)'&&item.layer==='base'&&item.value==='-webkit-box');
if(cardTitleClamp.length!==1)throw new Error('Card-title clamp must be an optional supported enhancement');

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
if (exactRepeats.length!==0) {
  throw new Error('CSS exact repeated groups must remain zero; found '+exactRepeats.length);
}
const appVisibilityOwners=records.filter(item=>item.selector==='#app' && item.property==='visibility' && item.conditions==='' &&
  item.value==='visible' && item.important);
if (appVisibilityOwners.length!==1 || appVisibilityOwners[0].file!=='src/ui/styles/10-orientation-and-app-frame.css' ||
    appVisibilityOwners[0].layer!=='app-overrides') {
  throw new Error('CSS10 must be the sole important app visibility owner');
}

console.log(JSON.stringify({
  ...report.summary,
  largestFiles: byFile.slice(0, 8),
  topConflicts: report.topConflicts.slice(0, 12)
}, null, 2));
