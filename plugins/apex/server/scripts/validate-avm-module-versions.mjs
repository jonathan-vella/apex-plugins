#!/usr/bin/env node

// tools/scripts/validate-avm-module-versions.mjs
import fs2 from "node:fs";
import path2 from "node:path";
import { globSync } from "node:fs";

// tools/scripts/_lib/reporter.mjs
var Reporter = class {
  /** @param {string} title - Validator display name */
  constructor(title) {
    this.title = title;
    this.errors = 0;
    this.warnings = 0;
    this.infos = 0;
    this.checked = 0;
    this.findings = [];
  }
  header() {
    console.log(`
\u{1F50D} ${this.title}
`);
  }
  /** Count an item as checked */
  tick() {
    this.checked++;
  }
  /**
   * Record a structured finding for JSON output. Optional: callers using only
   * legacy error/warn helpers do not need to call this.
   * @param {{ check?: string, ruleId?: string, severity: "error"|"warn"|"info", file: string, message: string, sourceUrl?: string, line?: number }} f
   */
  record(f) {
    this.findings.push({ check: this.title, ...f });
  }
  error(location, msg) {
    if (msg === void 0) {
      console.error(`  \u274C ${location}`);
    } else {
      console.error(`  \u274C ${location}: ${msg}`);
    }
    this.errors++;
  }
  /** GitHub Actions annotation format */
  errorAnnotation(file, msg) {
    console.log(`::error file=${file}::${msg}`);
    this.errors++;
  }
  warn(location, msg) {
    if (msg === void 0) {
      console.warn(`  \u26A0\uFE0F  ${location}`);
    } else {
      console.warn(`  \u26A0\uFE0F  ${location}: ${msg}`);
    }
    this.warnings++;
  }
  warnAnnotation(file, msg) {
    console.log(`::warning file=${file}::${msg}`);
    this.warnings++;
  }
  info(location, msg) {
    if (msg === void 0) {
      console.log(`  \u2139\uFE0F  ${location}`);
    } else {
      console.log(`  \u2139\uFE0F  ${location}: ${msg}`);
    }
    this.infos++;
  }
  ok(location, msg) {
    if (msg === void 0) {
      console.log(`  \u2705 ${location}`);
    } else {
      console.log(`  \u2705 ${location}: ${msg}`);
    }
  }
  /** Print check/description as pass or fail based on condition */
  check(description, condition, severity = "error") {
    this.checked++;
    if (condition) {
      this.ok(description);
    } else if (severity === "warn") {
      this.warn(description);
    } else {
      this.error(description);
    }
  }
  separator() {
    console.log(`
${"\u2500".repeat(50)}`);
  }
  summary(_label) {
    this.separator();
    const parts = [];
    if (this.checked > 0) parts.push(`Checked: ${this.checked}`);
    parts.push(`Errors: ${this.errors}`);
    parts.push(`Warnings: ${this.warnings}`);
    console.log(parts.join(" | "));
  }
  /** Print final pass/fail and exit with appropriate code */
  exitOnError(passMsg, failMsg) {
    if (this.errors > 0) {
      console.log(`
\u274C ${failMsg || `${this.errors} error(s) found`}`);
      process.exit(1);
    }
    if (this.warnings > 0) {
      console.log(`
\u26A0\uFE0F  Passed with ${this.warnings} warning(s)`);
    } else {
      console.log(`
\u2705 ${passMsg || `${this.title} passed`}`);
    }
  }
};

// tools/scripts/_lib/avm-module-resolver.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
var ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
var CACHE_PATH = path.join(ROOT, "tools/scripts/_data/avm-module-cache.json");
var CACHE_MAX_AGE_DAYS = 7;
var FRESH_CACHE_MAX_AGE_DAYS = 14;
var MCR_REGISTRY = "https://mcr.microsoft.com";
var TF_REGISTRY = "https://registry.terraform.io";
var STABLE_SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;
var PRERELEASE_RE = /-(alpha|beta|preview|rc|next)/i;
function parseSemver(v) {
  const m = STABLE_SEMVER_RE.exec(v);
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}
function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  return pa.patch - pb.patch;
}
function pickLatestStable(versions) {
  const stable = versions.filter((v) => STABLE_SEMVER_RE.test(v) && !PRERELEASE_RE.test(v));
  if (stable.length === 0) return null;
  stable.sort(compareSemver);
  return stable[stable.length - 1];
}
function loadCache() {
  if (!fs.existsSync(CACHE_PATH)) return { entries: {} };
  try {
    return JSON.parse(fs.readFileSync(CACHE_PATH, "utf-8"));
  } catch {
    return { entries: {} };
  }
}
function saveCache(cache) {
  fs.mkdirSync(path.dirname(CACHE_PATH), { recursive: true });
  fs.writeFileSync(CACHE_PATH, `${JSON.stringify(cache, null, 2)}
`);
}
function ageDays(isoTimestamp) {
  const ts = Date.parse(isoTimestamp);
  if (Number.isNaN(ts)) return Infinity;
  return (Date.now() - ts) / (1e3 * 60 * 60 * 24);
}
async function fetchMcrTags(source, { timeoutMs = 8e3 } = {}) {
  const cleaned = source.replace(/^br\/public:/, "");
  const mcrPath = `bicep/${cleaned}`;
  const url = `${MCR_REGISTRY}/v2/${mcrPath}/tags/list`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (res.status === 404) {
      return { status: "missing", tags: [], note: `MCR returned 404 for ${mcrPath}` };
    }
    if (!res.ok) {
      return {
        status: "unreachable",
        tags: [],
        note: `MCR ${res.status} for ${mcrPath}`
      };
    }
    const body = await res.json();
    return { status: "ok", tags: Array.isArray(body.tags) ? body.tags : [], note: null };
  } catch (err) {
    clearTimeout(timer);
    return { status: "unreachable", tags: [], note: err.message ?? "fetch failed" };
  }
}
async function fetchTfVersions(source, { timeoutMs = 8e3, retries = 2 } = {}) {
  const m = /^([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)$/.exec(source);
  if (!m) {
    return {
      status: "unclassified",
      versions: [],
      note: `Source "${source}" is not a Terraform Registry path (expected Namespace/Module/Provider).`
    };
  }
  const url = `${TF_REGISTRY}/v1/modules/${m[1]}/${m[2]}/${m[3]}/versions`;
  let lastNote = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (res.status === 404) {
        return { status: "missing", versions: [], note: `Registry 404 for ${source}` };
      }
      if (res.status === 429) {
        lastNote = `Registry 429 (rate-limited) for ${source}`;
        const backoff = 500 * 2 ** attempt;
        await new Promise((r) => setTimeout(r, backoff));
        continue;
      }
      if (!res.ok) {
        return {
          status: "unreachable",
          versions: [],
          note: `Registry ${res.status} for ${source}`
        };
      }
      const body = await res.json();
      const versions = (body.modules?.[0]?.versions ?? []).map((v) => v.version);
      return { status: "ok", versions, note: null };
    } catch (err) {
      clearTimeout(timer);
      lastNote = err.message ?? "fetch failed";
    }
  }
  return { status: "unreachable", versions: [], note: lastNote };
}
async function resolveLatest({ tool, source, mode = "local", allowNetwork = true }) {
  const cache = loadCache();
  const key = `${tool}::${source}`;
  const cached = cache.entries?.[key] ?? null;
  if (allowNetwork) {
    const live = tool === "bicep" ? await fetchMcrTags(source) : await fetchTfVersions(source);
    if (live.status === "ok") {
      const versions = tool === "bicep" ? live.tags : live.versions;
      const latest = pickLatestStable(versions);
      const entry = {
        latest,
        known_versions: [...versions].sort(compareSemver).reverse(),
        source: tool === "bicep" ? "mcr" : "terraform-registry",
        lookup_timestamp: (/* @__PURE__ */ new Date()).toISOString()
      };
      cache.entries = cache.entries ?? {};
      cache.entries[key] = entry;
      saveCache(cache);
      return {
        status: "ok",
        latest,
        known_versions: entry.known_versions,
        source: entry.source,
        lookup_timestamp: entry.lookup_timestamp,
        note: null
      };
    }
    if (live.status === "missing") {
      return {
        status: "missing",
        latest: null,
        known_versions: [],
        source: tool === "bicep" ? "mcr" : "terraform-registry",
        lookup_timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        note: live.note
      };
    }
    if (live.status === "unclassified") {
      return {
        status: "unclassified",
        latest: null,
        known_versions: [],
        source: null,
        lookup_timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        note: live.note
      };
    }
  }
  if (cached) {
    const age = ageDays(cached.lookup_timestamp);
    const stale = age > CACHE_MAX_AGE_DAYS;
    const tooStaleForCi = age > FRESH_CACHE_MAX_AGE_DAYS;
    if ((mode === "ci" || mode === "freeze") && tooStaleForCi) {
      return {
        status: "unreachable",
        latest: cached.latest,
        known_versions: cached.known_versions ?? [],
        source: "cache",
        lookup_timestamp: cached.lookup_timestamp,
        note: `Cache age ${age.toFixed(1)}d exceeds CI/freeze threshold ${FRESH_CACHE_MAX_AGE_DAYS}d.`
      };
    }
    return {
      status: "ok",
      latest: cached.latest,
      known_versions: cached.known_versions ?? [],
      source: "cache",
      lookup_timestamp: cached.lookup_timestamp,
      note: stale ? `Cache age ${age.toFixed(1)}d > ${CACHE_MAX_AGE_DAYS}d freshness target.` : null
    };
  }
  return {
    status: "unreachable",
    latest: null,
    known_versions: [],
    source: null,
    lookup_timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    note: "No live response and no cache entry available."
  };
}
function classifyPin({ pinned, resolved, _maxAgeDays = 90 }) {
  if (resolved.status === "missing") {
    return {
      result: "missing_version",
      message: `Module not found in registry (source may be invalid or yanked).`
    };
  }
  if (resolved.status === "unclassified") {
    return {
      result: "source_unclassified",
      message: resolved.note ?? "Source format not recognized."
    };
  }
  if (resolved.status === "unreachable") {
    return {
      result: "lookup_unavailable",
      message: resolved.note ?? "Registry unreachable and no usable cache."
    };
  }
  const known = resolved.known_versions ?? [];
  if (!known.includes(pinned)) {
    return {
      result: "missing_version",
      message: `Pinned version ${pinned} not in registry version list (latest stable: ${resolved.latest ?? "unknown"}).`
    };
  }
  if (PRERELEASE_RE.test(pinned)) {
    return {
      result: "prerelease_ignored",
      message: `Pinned version ${pinned} is prerelease; ignoring for stale check.`
    };
  }
  if (resolved.latest && compareSemver(pinned, resolved.latest) < 0) {
    return {
      result: "stale",
      message: `Pinned ${pinned} is older than latest stable ${resolved.latest}.`
    };
  }
  return {
    result: "ok",
    message: `Pinned ${pinned} matches latest stable.`
  };
}
function evaluatePinPolicy(pinPolicy, _pinned) {
  if (!pinPolicy) return { accepted: false, reason: "No pin_policy block." };
  if (pinPolicy.mode !== "exception") {
    return {
      accepted: false,
      reason: `pin_policy.mode='${pinPolicy.mode}' (expected 'exception' to justify stale pin).`
    };
  }
  const required = ["rationale", "evidence_url_or_file", "review_after"];
  for (const field of required) {
    if (!pinPolicy[field]) {
      return { accepted: false, reason: `pin_policy.${field} missing.` };
    }
  }
  const reviewAfter = Date.parse(pinPolicy.review_after);
  if (Number.isNaN(reviewAfter)) {
    return { accepted: false, reason: `pin_policy.review_after invalid date.` };
  }
  if (reviewAfter < Date.now()) {
    return {
      accepted: false,
      reason: `pin_policy.review_after (${pinPolicy.review_after}) is in the past \u2014 exception expired.`
    };
  }
  return {
    accepted: true,
    reason: `Exception accepted; review due ${pinPolicy.review_after}.`
  };
}

// tools/scripts/_lib/avm-patterns.mjs
var AVM_BICEP_PATH_SOURCE = String.raw`avm\/(?:res|ptn)\/[a-z0-9-]+(?:\/[a-z0-9-]+)+`;
var AVM_TERRAFORM_PATH_SOURCE = String.raw`Azure\/avm-(?:res|ptn)-[a-z0-9-]+\/azurerm`;
var SEMVER_SOURCE = String.raw`\d+\.\d+\.\d+(?:-[a-z0-9.]+)?`;
function createPinnedAvmBicepRegex(flags = "gi") {
  return new RegExp(String.raw`(['"])?(br\/public:${AVM_BICEP_PATH_SOURCE}):(${SEMVER_SOURCE})\1?`, flags);
}
function createAvmTerraformSourceRegex(flags = "gi") {
  return new RegExp(String.raw`source\s*=\s*"(${AVM_TERRAFORM_PATH_SOURCE})"`, flags);
}

// tools/scripts/validate-avm-module-versions.mjs
var ROOT2 = path2.resolve(process.env.APEX_ROOT || process.cwd());
var BICEP_MODULE_RE = createPinnedAvmBicepRegex();
var TF_SOURCE_RE = createAvmTerraformSourceRegex();
var TF_VERSION_RE = /version\s*=\s*"([^"]+)"/i;
function parseArgs(argv) {
  const opts = {
    mode: "local",
    allowNetwork: true,
    paths: []
  };
  for (const arg of argv) {
    if (arg === "--no-network") opts.allowNetwork = false;
    else if (arg.startsWith("--mode=")) opts.mode = arg.slice("--mode=".length);
    else if (!arg.startsWith("--")) opts.paths.push(arg);
  }
  if (!["local", "ci", "freeze"].includes(opts.mode)) {
    throw new Error(`--mode must be local|ci|freeze (got ${opts.mode})`);
  }
  return opts;
}
function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs2.readFileSync(filePath, "utf-8"));
  } catch (err) {
    return { __error: err.message };
  }
}
function* enumerateContractModules(contract) {
  for (const tool of ["bicep", "terraform"]) {
    const list = contract.modules?.[tool] ?? [];
    for (let i = 0; i < list.length; i++) {
      yield { tool, idx: i, mod: list[i] };
    }
  }
}
async function scanContract(r, opts, contractPath) {
  const rel = path2.relative(ROOT2, contractPath);
  r.tick();
  const contract = readJsonSafe(contractPath);
  if (contract.__error) {
    r.error(rel, `Invalid JSON: ${contract.__error}`);
    return;
  }
  if (!contract.modules) {
    r.info(rel, "No modules block \u2014 skipping.");
    return;
  }
  for (const { tool, mod } of enumerateContractModules(contract)) {
    const pinned = mod.version;
    const source = mod.source;
    const resolved = await resolveLatest({
      tool,
      source,
      mode: opts.mode,
      allowNetwork: opts.allowNetwork
    });
    const cls = classifyPin({ pinned, resolved });
    const where = `${rel} \u2192 modules.${tool}[].source=${source}`;
    if (cls.result === "ok") {
      r.ok(where, `pinned ${pinned} matches latest stable (source: ${resolved.source}).`);
      continue;
    }
    if (cls.result === "prerelease_ignored") {
      r.info(where, cls.message);
      continue;
    }
    if (cls.result === "stale") {
      const policy = evaluatePinPolicy(mod.pin_policy, pinned);
      if (policy.accepted) {
        r.ok(where, `stale pin accepted (${cls.message}; ${policy.reason}).`);
      } else {
        r.error(where, `stale_unjustified: ${cls.message} ${policy.reason}`);
      }
      continue;
    }
    if (cls.result === "missing_version") {
      r.error(where, `missing_version: ${cls.message}`);
      continue;
    }
    if (cls.result === "lookup_unavailable") {
      if (opts.mode === "ci" || opts.mode === "freeze") {
        r.error(where, `lookup_unavailable in ${opts.mode} mode: ${cls.message}`);
      } else {
        r.warn(where, `lookup_unavailable: ${cls.message}`);
      }
      continue;
    }
    if (cls.result === "source_unclassified") {
      if (opts.mode === "ci" || opts.mode === "freeze") {
        r.error(where, `source_unclassified: ${cls.message}`);
      } else {
        r.warn(where, `source_unclassified: ${cls.message}`);
      }
      continue;
    }
    r.warn(where, `unrecognized classification "${cls.result}": ${cls.message}`);
  }
}
async function scanBicepFile(r, opts, filePath) {
  const rel = path2.relative(ROOT2, filePath);
  r.tick();
  const text = fs2.readFileSync(filePath, "utf-8");
  const seen = /* @__PURE__ */ new Set();
  let m;
  BICEP_MODULE_RE.lastIndex = 0;
  while ((m = BICEP_MODULE_RE.exec(text)) !== null) {
    const source = m[2];
    const pinned = m[3];
    const key = `${source}:${pinned}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const resolved = await resolveLatest({
      tool: "bicep",
      source,
      mode: opts.mode,
      allowNetwork: opts.allowNetwork
    });
    const cls = classifyPin({ pinned, resolved });
    const where = `${rel} \u2192 ${source}:${pinned}`;
    if (cls.result === "ok" || cls.result === "prerelease_ignored") {
      r.ok(where, cls.message);
    } else if (cls.result === "missing_version") {
      r.error(where, `missing_version: ${cls.message}`);
    } else if (cls.result === "stale") {
      r.warn(where, `stale source pin: ${cls.message} (contract pin_policy must justify).`);
    } else if (cls.result === "lookup_unavailable") {
      if (opts.mode === "ci" || opts.mode === "freeze") {
        r.error(where, cls.message);
      } else {
        r.warn(where, cls.message);
      }
    } else {
      r.warn(where, `${cls.result}: ${cls.message}`);
    }
  }
}
async function scanTerraformFile(r, opts, filePath) {
  const rel = path2.relative(ROOT2, filePath);
  r.tick();
  const text = fs2.readFileSync(filePath, "utf-8");
  const seen = /* @__PURE__ */ new Set();
  const blockRe = /module\s+"[^"]+"\s*\{([\s\S]*?)^\}/gm;
  let m;
  while ((m = blockRe.exec(text)) !== null) {
    const body = m[1];
    TF_SOURCE_RE.lastIndex = 0;
    const sourceMatch = TF_SOURCE_RE.exec(body);
    if (!sourceMatch) continue;
    const source = sourceMatch[1];
    const versionMatch = TF_VERSION_RE.exec(body);
    if (!versionMatch) {
      r.warn(`${rel} \u2192 ${source}`, `Terraform module has no version pin.`);
      continue;
    }
    const rawVersion = versionMatch[1].trim();
    const where = `${rel} \u2192 ${source}@${rawVersion}`;
    if (seen.has(where)) continue;
    seen.add(where);
    const exact = /^\d+\.\d+\.\d+$/.test(rawVersion);
    if (!exact) {
      r.warn(
        where,
        `Terraform AVM-TF module uses range constraint "${rawVersion}"; contracts require exact semver. Source-scan cannot resolve to a single version.`
      );
      continue;
    }
    const resolved = await resolveLatest({
      tool: "terraform",
      source,
      mode: opts.mode,
      allowNetwork: opts.allowNetwork
    });
    const cls = classifyPin({ pinned: rawVersion, resolved });
    if (cls.result === "ok" || cls.result === "prerelease_ignored") {
      r.ok(where, cls.message);
    } else if (cls.result === "missing_version") {
      r.error(where, `missing_version: ${cls.message}`);
    } else if (cls.result === "stale") {
      r.warn(where, `stale source pin: ${cls.message} (contract pin_policy must justify).`);
    } else if (cls.result === "lookup_unavailable") {
      if (opts.mode === "ci" || opts.mode === "freeze") {
        r.error(where, cls.message);
      } else {
        r.warn(where, cls.message);
      }
    } else {
      r.warn(where, `${cls.result}: ${cls.message}`);
    }
  }
}
async function main() {
  const r = new Reporter("AVM Module Version Validator");
  r.header();
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    r.error("args", err.message);
    r.summary();
    process.exit(1);
  }
  let contractPaths;
  let bicepPaths;
  let tfPaths;
  if (opts.paths.length > 0) {
    contractPaths = opts.paths.filter((p) => p.endsWith(".json")).map((p) => path2.resolve(ROOT2, p)).filter((p) => fs2.existsSync(p));
    bicepPaths = opts.paths.filter((p) => p.endsWith(".bicep")).map((p) => path2.resolve(ROOT2, p)).filter((p) => fs2.existsSync(p));
    tfPaths = opts.paths.filter((p) => p.endsWith(".tf")).map((p) => path2.resolve(ROOT2, p)).filter((p) => fs2.existsSync(p));
  } else {
    contractPaths = [
      ...globSync("agent-output/*/04-iac-contract.json", {
        cwd: ROOT2,
        absolute: true
      }),
      ...globSync("agent-output/*/contracts/04-iac-contract.json", {
        cwd: ROOT2,
        absolute: true
      })
    ];
    bicepPaths = globSync("infra/bicep/**/*.bicep", { cwd: ROOT2, absolute: true });
    tfPaths = globSync("infra/terraform/**/*.tf", { cwd: ROOT2, absolute: true });
  }
  if (contractPaths.length === 0 && bicepPaths.length === 0 && tfPaths.length === 0) {
    r.info("(no AVM module references found)");
    r.summary();
    process.exit(0);
  }
  console.log(`  Mode: ${opts.mode} | Network: ${opts.allowNetwork ? "on" : "off"}`);
  console.log(
    `  Contracts: ${contractPaths.length} | Bicep files: ${bicepPaths.length} | Terraform files: ${tfPaths.length}
`
  );
  for (const p of contractPaths) await scanContract(r, opts, p);
  for (const p of bicepPaths) await scanBicepFile(r, opts, p);
  for (const p of tfPaths) await scanTerraformFile(r, opts, p);
  r.summary();
  r.exitOnError(
    "AVM module version validator passed",
    `${r.errors} unresolved AVM version issue(s) \u2014 see entries above`
  );
}
main().catch((err) => {
  console.error("\n\u{1F4A5} Validator crashed:", err);
  process.exit(2);
});
