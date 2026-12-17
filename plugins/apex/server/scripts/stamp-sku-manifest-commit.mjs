#!/usr/bin/env node
import {
  isDirectCliInvocation
} from "../chunks/chunk-N2C5CAKV.mjs";
import "../chunks/chunk-QTEOOZ7M.mjs";

// tools/scripts/stamp-sku-manifest-commit.mjs
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
function tryGit(cmd) {
  try {
    return execSync(cmd, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return null;
  }
}
function shortSha(sha) {
  return sha?.slice(0, 7) ?? null;
}
function main() {
  const root = process.cwd();
  const headSha = tryGit("git rev-parse HEAD");
  if (!headSha) {
    return;
  }
  const changedRaw = tryGit("git diff-tree --no-commit-id --name-only -r HEAD") ?? "";
  const manifests = changedRaw.split("\n").map((s) => s.trim()).filter((p) => /^agent-output\/[^/]+\/(?:contracts\/)?sku-manifest\.json$/.test(p));
  if (manifests.length === 0) {
    return;
  }
  const short = shortSha(headSha);
  let stamped = 0;
  for (const rel of manifests) {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) continue;
    let data;
    try {
      data = JSON.parse(fs.readFileSync(abs, "utf-8"));
    } catch {
      continue;
    }
    if (!Array.isArray(data.revisions) || data.revisions.length === 0) continue;
    const last = data.revisions[data.revisions.length - 1];
    if (last.commit_sha) continue;
    last.commit_sha = short;
    fs.writeFileSync(abs, `${JSON.stringify(data, null, 2)}
`);
    stamped++;
    console.log(`  \u2713 Stamped ${rel} rev ${last.rev} with commit_sha=${short}`);
  }
  if (stamped > 0) {
    console.log(`  \u2139\uFE0F  ${stamped} manifest(s) stamped. Stage and commit the update separately.`);
  }
}
if (isDirectCliInvocation("stamp-sku-manifest-commit.mjs", import.meta.url)) {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    console.log("Usage: node stamp-sku-manifest-commit.mjs");
  } else {
    main();
  }
}
