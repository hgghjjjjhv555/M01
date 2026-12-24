#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import postcss from 'postcss';

const sourceFile = 'src/ui/styles/14-legacy-consolidated-overrides.css';
const ownerFile = 'src/ui/styles/20-compact-setup-character-rail.css';
const manifestFile = 'src/ui/manifest.json';
const templateFile = 'src/ui/index.template.html';
const token = '<!-- MTG_ASSET:css:20 -->';

function splitSelectors(input) {
  const parts = [];
  let start=0, paren=0, bracket=0, quote='', escaped=false;
  for(let i=0;i<input.length;i++){
    const ch=input[i];
    if(escaped){escaped=false;continue;}
    if(ch==='\\'){escaped=true;continue;}
    if(quote){if(ch===quote)quote='';continue;}
    if(ch==='"'||ch==="'"){quote=ch;continue;}
    if(ch==='(')paren++;
    else if(ch===')')paren=Math.max(0,paren-1);
    else if(ch==='[')bracket++;
    else if(ch===']')bracket=Math.max(0,bracket-1);
    else if(ch===','&&paren===0&&bracket===0){parts.push(input.slice(start,i).trim());start=i+1;}
  }
  parts.push(input.slice(start).trim());
  return parts.filter(Boolean);
}
const compactContext = rule => {
  for(let node=rule.parent;node&&node.type!=='root';node=node.parent){
    if(node.type==='atrule'&&node.name.toLowerCase()==='media'){
      const value=node.params.replace(/\s+/g,'').toLowerCase();
      if(value.includes('orientation:landscape')&&value.includes('max-height:520px'))return true;
    }
  }
  return false;
};
const isRailSelector = selector =>
  selector.includes('#setup-screen') &&
  /(?:\.setup-shell\b|\.opponent-panel\b|\.opponent-row\b|\.character-track\b|\.character\b)/.test(selector);

const source=await readFile(sourceFile,'utf8');
const root=postcss.parse(source,{from:sourceFile});
let branchesRemoved=0,rulesRemoved=0,mixedRulesSplit=0;
root.walkRules(rule=>{
  if(!compactContext(rule))return;
  const selectors=splitSelectors(rule.selector);
  const kept=selectors.filter(selector=>!isRailSelector(selector));
  const removed=selectors.length-kept.length;
  if(!removed)return;
  branchesRemoved+=removed;
  if(kept.length){rule.selector=kept.join(', ');mixedRulesSplit++;}
  else{rule.remove();rulesRemoved++;}
});
let pruned=true;
while(pruned){
  pruned=false;
  root.walkAtRules(rule=>{
    if(rule.nodes&&rule.nodes.length===0){rule.remove();pruned=true;}
  });
}
const output=root.toString();
if(output!==source)await writeFile(sourceFile,output);
const remaining=[];
root.walkRules(rule=>{
  if(compactContext(rule)&&splitSelectors(rule.selector).some(isRailSelector))remaining.push(rule.selector);
});
if(remaining.length)throw new Error('Legacy compact setup rail selectors remain: '+remaining.slice(0,8).join(' | '));

const owner=await readFile(ownerFile,'utf8');
const ownerRoot=postcss.parse(owner,{from:ownerFile});
let ownerRules=0;
ownerRoot.walkRules(rule=>{
  if(splitSelectors(rule.selector).some(isRailSelector))ownerRules++;
});
if(!ownerRules)throw new Error('CSS20 compact setup rail owner is empty');

const manifest=JSON.parse(await readFile(manifestFile,'utf8'));
const asset={token,tag:'style',attributes:'data-file="20-compact-setup-character-rail.css"',path:ownerFile};
const oldIndex=manifest.assets.findIndex(item=>item.path===ownerFile);
if(oldIndex>=0)manifest.assets.splice(oldIndex,1);
const css19Index=manifest.assets.findIndex(item=>item.path.endsWith('/19-card-detail-overlay.css'));
if(css19Index<0)throw new Error('CSS19 manifest asset missing');
manifest.assets.splice(css19Index+1,0,asset);
await writeFile(manifestFile,JSON.stringify(manifest,null,2)+'\n');

let template=await readFile(templateFile,'utf8');
const token19='<!-- MTG_ASSET:css:19 -->';
if(!template.includes(token19))throw new Error('CSS19 template token missing');
if(!template.includes(token))template=template.replace(token19,token19+'\n'+token);
const revision='m01-ui-20261224-r13';
template=template.replace(/(<meta name="m01-ui-revision" content=")[^"]+/,'$1'+revision);
await writeFile(templateFile,template);

console.log(JSON.stringify({
 sourceFile,ownerFile,branchesRemoved,rulesRemoved,mixedRulesSplit,
 legacyCompactSetupSelectorsRemaining:0,ownerRules,
 manifestCssCount:manifest.assets.filter(item=>item.tag==='style').length,
 revision
},null,2));
