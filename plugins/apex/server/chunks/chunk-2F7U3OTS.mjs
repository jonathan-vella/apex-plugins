import {
  Reporter
} from "./chunk-YHEIY6VS.mjs";
import {
  projectDirFromPath,
  resolveContractPath,
  resolveSessionStatePath
} from "./chunk-5SCM6TDW.mjs";
import {
  loadSchema,
  loadValidator
} from "./chunk-SED3NVL3.mjs";
import {
  readJson
} from "./chunk-BOEGUJB4.mjs";
import {
  isDirectCliInvocation
} from "./chunk-N2C5CAKV.mjs";

// tools/scripts/validate-sku-manifest.mjs
import fs2 from "node:fs";
import path2 from "node:path";
import { fileURLToPath } from "node:url";

// tools/scripts/_lib/artifact-index.mjs
import fs from "node:fs";
import path from "node:path";
var AGENT_OUTPUT_DIR = "agent-output";
var artifactFiles;
function walk(dir, output) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(fullPath, output);
    else output.push(fullPath);
  }
}
function getArtifactFiles() {
  if (!artifactFiles) {
    artifactFiles = [];
    walk(AGENT_OUTPUT_DIR, artifactFiles);
    artifactFiles.sort();
  }
  return artifactFiles;
}
function findArtifactFiles(predicate) {
  return getArtifactFiles().filter(predicate);
}

// tools/scripts/validate-sku-manifest.mjs
var HERE = path2.dirname(fileURLToPath(import.meta.url));
var ROOT = path2.resolve(process.env.APEX_ROOT || process.cwd());
function resolveVnetPlanningRef(root = ROOT) {
  return [
    process.env.APEX_PLUGIN_ROOT && path2.join(process.env.APEX_PLUGIN_ROOT, "skills/apex-azure-defaults/references/vnet-planning.md"),
    process.env.APEX_PLUGIN_ROOT && path2.join(process.env.APEX_PLUGIN_ROOT, "plugins/apex/skills/apex-azure-defaults/references/vnet-planning.md"),
    process.env.PLUGIN_ROOT && path2.join(process.env.PLUGIN_ROOT, "skills/apex-azure-defaults/references/vnet-planning.md"),
    process.env.PLUGIN_ROOT && path2.join(process.env.PLUGIN_ROOT, "plugins/apex/skills/apex-azure-defaults/references/vnet-planning.md"),
    path2.resolve(HERE, "../../skills/apex-azure-defaults/references/vnet-planning.md"),
    path2.resolve(HERE, "../../plugins/apex/skills/apex-azure-defaults/references/vnet-planning.md"),
    path2.resolve(HERE, "../../../../plugins/apex/skills/apex-azure-defaults/references/vnet-planning.md"),
    path2.join(root, ".github/skills/apex-azure-defaults/references/vnet-planning.md")
  ].find((p) => p && fs2.existsSync(p)) || path2.resolve(HERE, "../../skills/apex-azure-defaults/references/vnet-planning.md");
}
var PRICING_TTL_DAYS = Number(process.env.APEX_SKU_PRICING_TTL_DAYS ?? 30);
var MANIFEST_TTL_DAYS = Number(process.env.APEX_SKU_MANIFEST_TTL_DAYS ?? 90);
var VNET_REQUIRES_TOKENS = /* @__PURE__ */ new Set(["vnet-integration", "private-endpoints"]);
var SOURCE_TO_STEP = {
  "user-pin": "1",
  "observed-current": "1",
  "architect-derived": "2",
  "deploy-substitute": "6"
};
function ageDays(iso, now = /* @__PURE__ */ new Date()) {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return (now.getTime() - t) / (1e3 * 60 * 60 * 24);
}
function skuMatches(value, pattern) {
  if (!pattern) return false;
  if (value === pattern) return true;
  const re = new RegExp(
    `^${pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".")}$`
  );
  return re.test(value);
}
function checkUniqueIds(data, fileRel, r) {
  const seen = /* @__PURE__ */ new Set();
  for (const svc of data.services ?? []) {
    if (seen.has(svc.id)) r.error(fileRel, `Duplicate services[].id: "${svc.id}"`);
    seen.add(svc.id);
  }
}
function checkRevisions(data, fileRel, r) {
  const revs = (data.revisions ?? []).map((rv) => rv.rev);
  if (revs.length === 0) return;
  if (revs[0] !== 1) r.error(fileRel, `revisions[0].rev must be 1 (got ${revs[0]})`);
  for (let i = 1; i < revs.length; i++) {
    if (revs[i] <= revs[i - 1]) {
      r.error(fileRel, `revisions[${i}].rev (${revs[i]}) must be > revisions[${i - 1}].rev (${revs[i - 1]})`);
    }
  }
  const maxRev = Math.max(...revs);
  if (data.current_revision !== maxRev) {
    r.error(fileRel, `current_revision (${data.current_revision}) must equal max revisions[].rev (${maxRev})`);
  }
  const revSet = new Set(revs);
  for (const svc of data.services ?? []) {
    if (!revSet.has(svc.last_modified_rev)) {
      r.error(fileRel, `services[${svc.id}].last_modified_rev (${svc.last_modified_rev}) not in revisions[]`);
    }
  }
}
function checkEnvOverrides(data, fileRel, r) {
  const envs = new Set(data.environments ?? []);
  for (const svc of data.services ?? []) {
    for (const env of Object.keys(svc.environment_overrides ?? {})) {
      if (!envs.has(env)) {
        r.error(fileRel, `services[${svc.id}].environment_overrides has key "${env}" not in environments[]`);
      }
    }
  }
}
function checkRegionInfo(data, fileRel, r) {
  for (const svc of data.services ?? []) {
    const regions = svc.regions ?? [];
    if (regions.length > 0 && regions[0] !== data.default_region) {
      r.info(
        fileRel,
        `services[${svc.id}].regions[0] = "${regions[0]}" differs from default_region "${data.default_region}" (intentional?)`
      );
    }
  }
}
function checkSourceStepCoherence(data, fileRel, r) {
  for (const svc of data.services ?? []) {
    const expected = SOURCE_TO_STEP[svc.source];
    if (!expected) continue;
    if (svc.source === "architect-derived") continue;
    if (svc.source_step !== expected) {
      r.error(
        fileRel,
        `services[${svc.id}].source "${svc.source}" but source_step "${svc.source_step}" (expected "${expected}")`
      );
    }
  }
}
function checkStamps(data, fileRel, r) {
  const stamps = data.stamps ?? [];
  if (stamps.length === 0) return;
  const seenIds = /* @__PURE__ */ new Set();
  const serviceIds = new Set((data.services ?? []).map((s) => s.id));
  const envs = new Set(data.environments ?? []);
  for (const stamp of stamps) {
    if (seenIds.has(stamp.id)) r.error(fileRel, `Duplicate stamps[].id: "${stamp.id}"`);
    seenIds.add(stamp.id);
    for (const env of stamp.environments ?? []) {
      if (!envs.has(env)) {
        r.error(fileRel, `stamps[${stamp.id}].environments has "${env}" not in environments[]`);
      }
    }
    for (const overrideId of Object.keys(stamp.service_overrides ?? {})) {
      if (!serviceIds.has(overrideId)) {
        r.error(fileRel, `stamps[${stamp.id}].service_overrides references unknown services[].id "${overrideId}"`);
      }
    }
  }
}
function checkSubscriptions(data, fileRel, r) {
  const ids = /* @__PURE__ */ new Set();
  const azureIds = /* @__PURE__ */ new Set();
  for (const subscription of data.subscriptions ?? []) {
    if (ids.has(subscription.id)) r.error(fileRel, `Duplicate subscriptions[].id: "${subscription.id}"`);
    ids.add(subscription.id);
    if (subscription.subscription_id) {
      const azureId = subscription.subscription_id.toLowerCase();
      if (azureIds.has(azureId)) {
        r.error(fileRel, `Duplicate subscriptions[].subscription_id: "${subscription.subscription_id}"`);
      }
      azureIds.add(azureId);
    }
  }
  for (const [collection, entries] of [
    ["services", data.services ?? []],
    ["stamps", data.stamps ?? []]
  ]) {
    for (const entry of entries) {
      if (entry.subscription && !ids.has(entry.subscription)) {
        r.error(
          fileRel,
          `${collection}[${entry.id}].subscription references unknown subscriptions[].id "${entry.subscription}"`
        );
      }
    }
  }
  for (const stamp of data.stamps ?? []) {
    for (const service of data.services ?? []) {
      if (stamp.subscription && service.subscription && stamp.subscription !== service.subscription) {
        r.error(
          fileRel,
          `stamps[${stamp.id}].subscription "${stamp.subscription}" conflicts with services[${service.id}].subscription "${service.subscription}"; omit the service subscription for cross-subscription stamps`
        );
      }
    }
  }
}
function checkAllowlist(data, fileRel, r) {
  const snapshot = data.sku_allowlist_snapshot;
  if (!snapshot) return;
  const allowed = snapshot.allowed_skus ?? {};
  const denied = snapshot.denied_skus ?? {};
  for (const svc of data.services ?? []) {
    const denyPatterns = denied[svc.service] ?? [];
    for (const pat of denyPatterns) {
      if (skuMatches(svc.size, pat)) {
        r.error(
          fileRel,
          `services[${svc.id}].size "${svc.size}" matches denied SKU pattern "${pat}" for "${svc.service}" (sku_allowlist_snapshot.denied_skus)`
        );
        break;
      }
    }
    const allowPatterns = allowed[svc.service];
    if (!allowPatterns || allowPatterns.length === 0) continue;
    const ok = allowPatterns.some((p) => skuMatches(svc.size, p));
    if (!ok) {
      r.error(
        fileRel,
        `services[${svc.id}].size "${svc.size}" not in governance allowlist for "${svc.service}" (allowed: ${allowPatterns.join(", ")})`
      );
    }
  }
}
function checkFreshness(data, fileRel, r, now = /* @__PURE__ */ new Date()) {
  const manifestAge = ageDays(data.updated_at, now);
  if (manifestAge !== null && manifestAge > MANIFEST_TTL_DAYS) {
    r.warn(
      fileRel,
      `Manifest updated_at is ${manifestAge.toFixed(1)} days old (>${MANIFEST_TTL_DAYS}). Consider refreshing.`
    );
  }
  for (const svc of data.services ?? []) {
    if (svc.cost_estimate_monthly_usd === void 0) continue;
    const age = ageDays(svc.cost_estimated_at, now);
    if (age === null) {
      r.warn(
        fileRel,
        `services[${svc.id}] has cost_estimate_monthly_usd but no cost_estimated_at \u2014 pricing freshness unknown`
      );
      continue;
    }
    if (age > PRICING_TTL_DAYS) {
      r.warn(
        fileRel,
        `services[${svc.id}].cost_estimated_at is ${age.toFixed(1)} days old (>${PRICING_TTL_DAYS}). Re-run cost-estimate-subagent.`
      );
    }
  }
}
function checkMdSync(filePath, data, fileRel, r, root = ROOT) {
  let mdPath = filePath.replace(/\.json$/, ".md");
  if (!fs2.existsSync(mdPath)) {
    const rootMd = path2.join(projectDirFromPath(filePath), "sku-manifest.md");
    if (fs2.existsSync(rootMd)) mdPath = rootMd;
  }
  const mdRel = path2.relative(root, mdPath);
  if (!fs2.existsSync(mdPath)) {
    r.error(fileRel, `Companion MD missing: ${mdRel} \u2014 run 'node tools/scripts/render-sku-manifest-md.mjs <project>'`);
    return;
  }
  let md;
  try {
    md = fs2.readFileSync(mdPath, "utf-8");
  } catch (err) {
    r.error(mdRel, `Failed to read MD companion: ${err.message}`);
    return;
  }
  const m = md.match(/\|\s*Current revision\s*\|\s*`(\d+)`/);
  if (!m) {
    r.error(mdRel, `MD missing 'Current revision' Overview cell \u2014 re-render via render-sku-manifest-md.mjs`);
    return;
  }
  const mdRev = Number(m[1]);
  if (mdRev !== data.current_revision) {
    r.error(
      mdRel,
      `MD Current revision (${mdRev}) != JSON current_revision (${data.current_revision}) \u2014 re-render via 'node tools/scripts/render-sku-manifest-md.mjs <project>'`
    );
  }
}
function loadVnetAttachedWhitelist(root = ROOT) {
  const vnetPlanningRef = resolveVnetPlanningRef(root);
  if (!fs2.existsSync(vnetPlanningRef)) {
    throw new Error(
      `vnet-planning.md not found at ${path2.relative(root, vnetPlanningRef)} \u2014 required for vnet-attached service whitelist`
    );
  }
  const text = fs2.readFileSync(vnetPlanningRef, "utf-8");
  const heading = "## vnet-attached service whitelist";
  const idx = text.indexOf(heading);
  if (idx < 0) {
    throw new Error(`vnet-planning.md missing '${heading}' heading \u2014 cannot load vnet-attached service whitelist`);
  }
  const rest = text.slice(idx);
  const fence = rest.match(/```ya?ml\n([\s\S]*?)\n```/);
  if (!fence) {
    throw new Error(`vnet-planning.md '${heading}' has no fenced \`\`\`yaml block \u2014 cannot load whitelist`);
  }
  const services = /* @__PURE__ */ new Set();
  for (const line of fence[1].split("\n")) {
    const m = line.match(/^\s*-\s+([A-Za-z0-9_-]+)\s*$/);
    if (m) services.add(m[1]);
  }
  if (services.size === 0) {
    throw new Error(`vnet-planning.md whitelist fenced block parsed but yielded zero entries \u2014 check formatting`);
  }
  return services;
}
function readVnetMode(manifestPath) {
  const statePath = resolveSessionStatePath(manifestPath);
  if (!fs2.existsSync(statePath)) return void 0;
  try {
    const state = JSON.parse(fs2.readFileSync(statePath, "utf-8"));
    return state?.decisions?.vnet_mode;
  } catch {
    return void 0;
  }
}
function checkVnetTrigger(filePath, data, fileRel, r, vnetWhitelist) {
  if (!vnetWhitelist) return;
  const services = data.services ?? [];
  const triggered = services.some((svc) => {
    if (vnetWhitelist.has(svc?.service_name)) return true;
    if (Array.isArray(svc?.requires)) {
      return svc.requires.some((token) => VNET_REQUIRES_TOKENS.has(token));
    }
    return false;
  });
  if (!triggered) return;
  const vnetMode = readVnetMode(filePath);
  if (!vnetMode) {
    r.warn(
      fileRel,
      `VNet trigger contract holds (vnet-attached service or requires[] token present) but decisions.vnet_mode is absent \u2014 Architect Phase 6b may have been skipped`
    );
  }
}
function validateFile(filePath, validate, r, vnetWhitelist, root = ROOT) {
  const rel = path2.relative(root, filePath).replaceAll("\\", "/");
  let data;
  try {
    data = readJson(filePath);
  } catch (err) {
    r.error(rel, `Failed to parse JSON: ${err.message}`);
    return;
  }
  if (!validate(data)) {
    for (const err of validate.errors ?? []) {
      r.error(rel, `${err.instancePath || "/"} ${err.message}`);
    }
    return;
  }
  const isTemplateOrFixture = /templates\/sku-manifest\.template\.json$|tests\/.+\/sku-manifest\//.test(rel);
  const before = r.errors;
  checkUniqueIds(data, rel, r);
  checkRevisions(data, rel, r);
  checkEnvOverrides(data, rel, r);
  checkRegionInfo(data, rel, r);
  checkSourceStepCoherence(data, rel, r);
  checkStamps(data, rel, r);
  checkSubscriptions(data, rel, r);
  checkAllowlist(data, rel, r);
  if (!isTemplateOrFixture) checkFreshness(data, rel, r);
  if (!isTemplateOrFixture) checkMdSync(filePath, data, rel, r, root);
  if (!isTemplateOrFixture) checkVnetTrigger(filePath, data, rel, r, vnetWhitelist);
  if (r.errors === before) r.ok(rel);
  r.tick();
}
function findManifests(root = ROOT) {
  return findArtifactFiles((file) => /^agent-output\/[^/]+\/(?:contracts\/)?sku-manifest\.json$/.test(file), root).map(
    (file) => path2.join(root, file)
  );
}
function resolveTarget(arg, root = ROOT) {
  const abs = path2.resolve(root, arg);
  if (fs2.existsSync(abs)) {
    const stat = fs2.statSync(abs);
    if (stat.isDirectory()) return resolveContractPath(abs, "sku-manifest.json");
    return abs;
  }
  if (!arg.includes(path2.sep) && !arg.includes("/") && !arg.endsWith(".json")) {
    const projectGuess = resolveContractPath(path2.join(root, "agent-output", arg), "sku-manifest.json");
    if (fs2.existsSync(projectGuess)) return projectGuess;
  }
  return abs;
}
function createSilentReporter() {
  const errorList = [];
  const warningList = [];
  return {
    errors: 0,
    warnings: 0,
    infos: 0,
    checked: 0,
    errorList,
    warningList,
    error(location, msg) {
      errorList.push(msg === void 0 ? String(location) : `${location}: ${msg}`);
      this.errors++;
    },
    warn(location, msg) {
      warningList.push(msg === void 0 ? String(location) : `${location}: ${msg}`);
      this.warnings++;
    },
    info() {
      this.infos++;
    },
    ok() {
    },
    tick() {
      this.checked++;
    }
  };
}
function validateSkuManifests({ root = ROOT, project = null, targetPath = null, quiet = true } = {}) {
  const workspaceRoot = path2.resolve(root);
  const r = quiet ? createSilentReporter() : new Reporter("SKU Manifest Validator");
  const validate = loadValidator(loadSchema("sku-manifest.schema.json"));
  let vnetWhitelist;
  try {
    vnetWhitelist = loadVnetAttachedWhitelist(workspaceRoot);
  } catch (err) {
    r.error(path2.relative(workspaceRoot, resolveVnetPlanningRef(workspaceRoot)), err.message);
    return {
      ok: false,
      files: [],
      errors: r.errorList ?? [err.message],
      warnings: r.warningList ?? [],
      errorCount: r.errors,
      warningCount: r.warnings
    };
  }
  let targets;
  if (targetPath) {
    targets = [resolveTarget(targetPath, workspaceRoot)];
  } else if (project) {
    targets = [resolveTarget(project, workspaceRoot)];
  } else {
    targets = findManifests(workspaceRoot);
  }
  for (const t of targets) {
    if (!fs2.existsSync(t)) {
      r.error(path2.relative(workspaceRoot, t).replaceAll("\\", "/"), "File not found");
      continue;
    }
    validateFile(t, validate, r, vnetWhitelist, workspaceRoot);
  }
  return {
    ok: r.errors === 0,
    files: targets.map((t) => path2.relative(workspaceRoot, t).replaceAll("\\", "/")),
    errors: r.errorList ?? [],
    warnings: r.warningList ?? [],
    errorCount: r.errors,
    warningCount: r.warnings
  };
}
function main() {
  const r = new Reporter("SKU Manifest Validator");
  r.header();
  const validate = loadValidator(loadSchema("sku-manifest.schema.json"));
  let vnetWhitelist;
  try {
    vnetWhitelist = loadVnetAttachedWhitelist(ROOT);
  } catch (err) {
    r.error(path2.relative(ROOT, resolveVnetPlanningRef(ROOT)), err.message);
    r.exitOnError();
    return;
  }
  const args = process.argv.slice(2);
  const targets = args.length > 0 ? args.map((a) => resolveTarget(a, ROOT)) : findManifests(ROOT);
  if (targets.length === 0) {
    console.log("  \u2139\uFE0F  No sku-manifest.json files found under agent-output/ \u2014 nothing to validate.");
    r.exitOnError();
    return;
  }
  for (const t of targets) {
    if (!fs2.existsSync(t)) {
      r.error(path2.relative(ROOT, t), "File not found");
      continue;
    }
    validateFile(t, validate, r, vnetWhitelist, ROOT);
  }
  r.summary();
  r.exitOnError();
}
if (isDirectCliInvocation("validate-sku-manifest.mjs", import.meta.url)) {
  main();
}

export {
  validateSkuManifests
};
