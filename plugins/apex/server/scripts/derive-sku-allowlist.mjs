#!/usr/bin/env node

// tools/scripts/derive-sku-allowlist.mjs
import fs3 from "node:fs";
import path2 from "node:path";
import { fileURLToPath } from "node:url";
import { globSync } from "node:fs";

// tools/scripts/_lib/json.mjs
import fs from "node:fs";
var jsonCache = /* @__PURE__ */ new Map();
function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}
function canonicalJson(value) {
  return JSON.stringify(
    value,
    (_key, item) => item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : item
  );
}
function writeJson(filePath, value) {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}
`);
  jsonCache.delete(filePath);
}

// tools/scripts/_lib/project-paths.mjs
import fs2 from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
var LAYOUT_SUBDIRS = ["assets", "contracts", "reviews", "_meta"];
var KNOWN_SUBDIRS = /* @__PURE__ */ new Set([...LAYOUT_SUBDIRS, "inputs", "pricing", "previews", "scratch"]);
var SEARCH_SUBDIRS = [
  "contracts",
  "reviews",
  "_meta",
  "assets",
  path.join("_meta", "pricing"),
  path.join("_meta", "previews"),
  path.join("_meta", "scratch"),
  path.join("_meta", "inputs")
];
function projectDirFromPath(fileOrDirPath) {
  const normalized = path.resolve(fileOrDirPath);
  const parts = normalized.split(path.sep);
  const aoIdx = parts.lastIndexOf("agent-output");
  if (aoIdx >= 0 && aoIdx + 1 < parts.length) {
    return parts.slice(0, aoIdx + 2).join(path.sep) || path.sep;
  }
  let dir = normalized;
  try {
    if (fs2.existsSync(normalized) && fs2.statSync(normalized).isFile()) {
      dir = path.dirname(normalized);
    } else if (path.extname(normalized)) {
      dir = path.dirname(normalized);
    }
  } catch {
    if (path.extname(normalized)) dir = path.dirname(normalized);
  }
  while (KNOWN_SUBDIRS.has(path.basename(dir))) {
    dir = path.dirname(dir);
  }
  return dir;
}
function isLayoutV2(projectDir) {
  return fs2.existsSync(path.join(projectDir, "_meta", "00-session-state.json")) || fs2.existsSync(path.join(projectDir, "contracts")) || fs2.existsSync(path.join(projectDir, "reviews"));
}
function resolveSessionStatePath(projectDir) {
  const pdir = projectDirFromPath(projectDir);
  const v2 = path.join(pdir, "_meta", "00-session-state.json");
  const v1 = path.join(pdir, "00-session-state.json");
  if (fs2.existsSync(v2)) return v2;
  if (fs2.existsSync(v1)) return v1;
  return isLayoutV2(pdir) ? v2 : v1;
}
function resolveInSubdir(projectDir, subdir, filename) {
  const pdir = projectDirFromPath(projectDir);
  const name = path.basename(filename);
  const v2 = path.join(pdir, subdir, name);
  const v1 = path.join(pdir, name);
  if (fs2.existsSync(v2)) return v2;
  if (fs2.existsSync(v1)) return v1;
  return isLayoutV2(pdir) ? v2 : v1;
}
var POLICY_FILE = /^(?:(?:04-(?:governance-constraints|policy-feasibility)|subscription-[1-9][0-9]*)\.json|assessment-step-(?:[1-9][0-9]*|3_5)\.(?:json|md))$/;
function privatePolicyContext(projectDir, filename, options = {}) {
  if (POLICY_FILE.test(filename)) {
    const pdir = projectDirFromPath(projectDir);
    const stateFile = resolveSessionStatePath(pdir);
    if (fs2.existsSync(stateFile)) {
      const state = readJson(stateFile);
      const record = state.decisions?.material_inputs?.azure_read_scope;
      if (record?.value?.scope_ref) {
        const reference = record.value.scope_ref;
        if (!/^[a-f0-9]{32}$/.test(reference)) throw new Error("Invalid private policy scope reference");
        const workspace = fs2.realpathSync(path.dirname(path.dirname(pdir)));
        const stateHome = options?.stateHome || process.env.XDG_STATE_HOME || path.join(os.homedir(), ".local", "state");
        if (!path.isAbsolute(stateHome)) throw new Error("Private policy state home must be absolute");
        const hash = (value) => crypto.createHash("sha256").update(canonicalJson(value)).digest("hex");
        const directory = path.join(stateHome, "apex", "policy", hash(workspace), reference);
        const inside = (parent, target2) => {
          const relative = path.relative(parent, target2);
          return relative === "" || !relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative);
        };
        if (inside(workspace, path.resolve(directory)) || fs2.realpathSync(directory) !== path.resolve(directory)) {
          throw new Error("Private policy storage must be outside the repository without symlinks");
        }
        const scopeFile = path.join(directory, "scope.json");
        const privateFile = (file) => {
          const metadata = fs2.lstatSync(file);
          if (!metadata.isFile() || process.platform !== "win32" && (metadata.mode & 63) !== 0) {
            throw new Error("Private policy evidence requires an owner-only regular file");
          }
        };
        privateFile(scopeFile);
        const scope = readJson(scopeFile);
        if (scope.project !== path.basename(pdir) || scope.workspace !== hash(workspace) || hash(scope) !== record.value.scope_sha256 || scope.authorized !== true || scope.policy_read_scope !== "subscription-and-inherited" || scope.request_id !== record.request_id || scope.owner !== record.owner || JSON.stringify(scope.environments) !== JSON.stringify(record.environments)) {
          throw new Error("Private policy scope is changed or differently authorized");
        }
        const target = path.join(directory, filename);
        if (fs2.existsSync(target)) privateFile(target);
        return { target, reference, scope, state, record };
      }
    }
  }
  return null;
}
function resolveContractPath(projectDir, filename, options = {}) {
  if (["04-governance-constraints.json", "04-policy-feasibility.json"].includes(filename)) {
    const context = privatePolicyContext(projectDir, filename, options);
    if (context) return context.target;
  }
  return resolveInSubdir(projectDir, "contracts", filename);
}

// tools/scripts/derive-sku-allowlist.mjs
var ROOT = path2.resolve(path2.dirname(fileURLToPath(import.meta.url)), "../..");
var SKU_PATH_SUFFIXES = [".sku.name", ".skuName", ".sku_name", ".vmSize"];
var RESOURCE_TYPE_TO_SERVICE = {
  "Microsoft.Web/serverFarms": "App Service Plan",
  "Microsoft.Web/sites": "App Service",
  "Microsoft.Storage/storageAccounts": "Storage Account",
  "Microsoft.Sql/servers/databases": "SQL Database",
  "Microsoft.Sql/servers": "SQL Server",
  "Microsoft.DocumentDB/databaseAccounts": "Cosmos DB",
  "Microsoft.Cache/Redis": "Redis Cache",
  "Microsoft.ApiManagement/service": "API Management",
  "Microsoft.Network/applicationGateways": "Application Gateway",
  "Microsoft.ContainerService/managedClusters": "AKS Cluster",
  "Microsoft.Compute/virtualMachines": "Virtual Machine",
  "Microsoft.Compute/virtualMachineScaleSets": "VM Scale Set"
};
function isSkuRestrictionPath(p) {
  if (!p) return false;
  return SKU_PATH_SUFFIXES.some((suf) => p.endsWith(suf));
}
function toStringList(value) {
  if (Array.isArray(value)) return value.filter((v) => typeof v === "string");
  if (value && typeof value === "object" && Array.isArray(value.in)) {
    return value.in.filter((v) => typeof v === "string");
  }
  return null;
}
function toNotInList(value) {
  if (value && typeof value === "object" && Array.isArray(value.notIn)) {
    return value.notIn.filter((v) => typeof v === "string");
  }
  return null;
}
function deriveProjection(governance) {
  const allowed = {};
  const denied = {};
  let touched = 0;
  for (const f of governance.findings ?? []) {
    if (f.effect !== "deny") continue;
    if (!isSkuRestrictionPath(f.azurePropertyPath)) continue;
    const types = Array.isArray(f.resource_types) ? f.resource_types : [];
    const services = types.map((t) => RESOURCE_TYPE_TO_SERVICE[t]).filter(Boolean);
    if (services.length === 0) continue;
    const allowList = toStringList(f.required_value);
    const denyList = toNotInList(f.required_value);
    for (const svc of services) {
      if (allowList) {
        allowed[svc] = Array.from(/* @__PURE__ */ new Set([...allowed[svc] ?? [], ...allowList]));
        touched++;
      }
      if (denyList) {
        denied[svc] = Array.from(/* @__PURE__ */ new Set([...denied[svc] ?? [], ...denyList]));
        touched++;
      }
    }
  }
  if (touched === 0) return null;
  return {
    discovered_at: governance.discovered_at ?? (/* @__PURE__ */ new Date()).toISOString(),
    source: "04-governance-constraints.json",
    ...Object.keys(allowed).length > 0 ? { allowed_skus: allowed } : { allowed_skus: {} },
    ...Object.keys(denied).length > 0 ? { denied_skus: denied } : {}
  };
}
function snapshotsEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
function processProject(project, { root = ROOT, quiet = false } = {}) {
  const projDir = path2.join(root, "agent-output", project);
  const governancePath = resolveContractPath(projDir, "04-governance-constraints.json");
  const manifestPath = resolveContractPath(projDir, "sku-manifest.json");
  if (!fs3.existsSync(governancePath)) {
    if (!quiet) console.log(`  \u2139\uFE0F  ${project}: no 04-governance-constraints.json \u2014 nothing to derive`);
    return 0;
  }
  if (!fs3.existsSync(manifestPath)) {
    if (!quiet) console.log(`  \u2139\uFE0F  ${project}: no sku-manifest.json \u2014 cannot patch projection`);
    return 0;
  }
  const governance = readJson(governancePath);
  const manifest = readJson(manifestPath);
  const projection = deriveProjection(governance);
  if (projection === null) {
    if (manifest.sku_allowlist_snapshot) {
      delete manifest.sku_allowlist_snapshot;
      writeJson(manifestPath, manifest);
      if (!quiet) console.log(`  \u2713 ${project}: cleared sku_allowlist_snapshot (no SKU-restriction policies found)`);
      return 1;
    }
    if (!quiet) console.log(`  \u2139\uFE0F  ${project}: no SKU-restriction policies \u2014 snapshot omitted`);
    return 0;
  }
  if (manifest.sku_allowlist_snapshot && snapshotsEqual(manifest.sku_allowlist_snapshot, projection)) {
    if (!quiet) console.log(`  \u2139\uFE0F  ${project}: sku_allowlist_snapshot already up-to-date`);
    return 0;
  }
  manifest.sku_allowlist_snapshot = projection;
  manifest.updated_at = (/* @__PURE__ */ new Date()).toISOString();
  writeJson(manifestPath, manifest);
  const allowedCount = Object.keys(projection.allowed_skus ?? {}).length;
  const deniedCount = Object.keys(projection.denied_skus ?? {}).length;
  if (!quiet) {
    console.log(
      `  \u2713 ${project}: wrote sku_allowlist_snapshot (allowed services: ${allowedCount}, denied services: ${deniedCount})`
    );
  }
  return 1;
}
function runDeriveSkuAllowlist({ project = null, all = false, checkOnly = false, root = ROOT, quiet = false } = {}) {
  let projects;
  if (all) {
    projects = [
      ...new Set(
        [
          ...globSync("agent-output/*/04-governance-constraints.json", { cwd: root, nodir: true }),
          ...globSync("agent-output/*/contracts/04-governance-constraints.json", { cwd: root, nodir: true })
        ].map((p) => p.split(/[\\/]/)[1])
      )
    ];
  } else if (project) {
    projects = [project];
  } else {
    throw new Error("Usage: node tools/scripts/derive-sku-allowlist.mjs <project> [--check-only] [--root <dir>] | --all");
  }
  if (checkOnly) {
    const findings = [];
    for (const proj of projects) {
      const governancePath = resolveContractPath(
        path2.join(root, "agent-output", proj),
        "04-governance-constraints.json"
      );
      if (!fs3.existsSync(governancePath)) continue;
      const governance = readJson(governancePath);
      const projection = deriveProjection(governance);
      if (projection === null) continue;
      findings.push({
        project: proj,
        allowedServices: Object.keys(projection.allowed_skus ?? {}).length,
        deniedServices: Object.keys(projection.denied_skus ?? {}).length,
        projection
      });
    }
    return { checkOnly: true, projects, findings, mutated: 0 };
  }
  let mutated = 0;
  for (const proj of projects) {
    mutated += processProject(proj, { root, quiet });
  }
  return { checkOnly: false, projects, findings: [], mutated };
}
function main(argv = process.argv.slice(2)) {
  const checkOnly = argv.includes("--check-only");
  const all = argv.includes("--all");
  let root = ROOT;
  const positionals = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--root") root = path2.resolve(argv[++i]);
    else if (argv[i] !== "--check-only" && argv[i] !== "--all") positionals.push(argv[i]);
  }
  if (!checkOnly) {
    console.log("\n\u{1F527} SKU Allowlist Derivation\n");
  }
  let result;
  try {
    result = runDeriveSkuAllowlist({ project: positionals[0] ?? null, all, checkOnly, root });
  } catch (err) {
    console.error(err.message);
    return 2;
  }
  if (result.projects.length === 0) {
    if (!checkOnly) console.log("  \u2139\uFE0F  No projects to process.");
    return 0;
  }
  if (checkOnly) {
    for (const f of result.findings) {
      console.log(
        `sku-precheck ${f.project}: SKU restriction policies present (allowed services: ${f.allowedServices}, denied services: ${f.deniedServices})`
      );
    }
    return 0;
  }
  console.log(`
Done. ${result.mutated} manifest(s) updated.`);
  return 0;
}
if (!globalThis.__APEX_MCP_BUNDLED__ && process.argv[1] && path2.basename(process.argv[1]) === "derive-sku-allowlist.mjs" && path2.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main());
}
export {
  deriveProjection,
  processProject,
  runDeriveSkuAllowlist
};
