#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(await readFile(resolve(root, "src/ui/manifest.json"), "utf8"));
let html = await readFile(resolve(root, manifest.template), "utf8");
const checkOnly = process.argv.includes("--check");

function countOf(value, token) {
  return value.split(token).length - 1;
}

function assertUniqueIds(source) {
  const ids = [...source.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
  const seen = new Set();
  const duplicates = new Set();
  for (const id of ids) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  if (duplicates.size) throw new Error(`Duplicate HTML ids: ${[...duplicates].join(", ")}`);
}

for (const asset of manifest.assets) {
  if (!asset.token || countOf(html, asset.token) !== 1) {
    throw new Error(`Expected exactly one template token for ${asset.path}`);
  }
  if (asset.tag !== "style" && asset.tag !== "script") {
    throw new Error(`Unsupported inline asset tag: ${asset.tag}`);
  }
  const source = await readFile(resolve(root, asset.path), "utf8");
  if (asset.tag === "script") {
    // Parse classic JavaScript without executing application code.
    new Function(source);
  }
  const block = `<${asset.tag}${asset.attributes ? " " + asset.attributes : ""}>${source}</${asset.tag}>`;
  html = html.replace(asset.token, block);
}

if (/<!-- MTG_ASSET:(?:css|js):\d{2} -->/.test(html)) {
  throw new Error("Unresolved inline asset token remains in the output.");
}
assertUniqueIds(html);

const outputPath = resolve(root, manifest.output);
if (checkOnly) {
  const existing = await readFile(outputPath, "utf8");
  if (existing !== html) {
    throw new Error("Standalone HTML is out of date. Run: node tools/build-ui.mjs");
  }
  process.stdout.write(`UI build verified: ${manifest.assets.length} inline assets; standalone HTML is byte-for-byte current.\n`);
} else {
  await writeFile(outputPath, html, "utf8");
  process.stdout.write(`Built standalone UI: ${manifest.output} (${manifest.assets.length} inline assets).\n`);
}
