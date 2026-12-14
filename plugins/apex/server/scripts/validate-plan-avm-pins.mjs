#!/usr/bin/env node

// tools/scripts/validate-plan-avm-pins.mjs
import fs2 from "node:fs";
import path2 from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";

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

// tools/scripts/_lib/avm-patterns.mjs
var AVM_BICEP_PATH_SOURCE = String.raw`avm\/(?:res|ptn)\/[a-z0-9-]+(?:\/[a-z0-9-]+)+`;
var AVM_TERRAFORM_PATH_SOURCE = String.raw`Azure\/avm-(?:res|ptn)-[a-z0-9-]+\/azurerm`;
var SEMVER_SOURCE = String.raw`\d+\.\d+\.\d+(?:-[a-z0-9.]+)?`;

// tools/scripts/validate-plan-avm-pins.mjs
var ROOT2 = path2.resolve(process.env.APEX_ROOT || process.cwd());
var PLAN_AVM_RE = new RegExp(
  String.raw`(?:avm:\s*|br\/public:)?(?:${AVM_BICEP_PATH_SOURCE}):(${SEMVER_SOURCE})`,
  "gi"
);
var MODULE_PATH_RE = new RegExp(String.raw`(${AVM_BICEP_PATH_SOURCE}):(${SEMVER_SOURCE})`, "i");
function parseArgs(argv) {
  const opts = { mode: "freeze", allowNetwork: true, paths: [] };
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
function defaultPlanPaths() {
  const out = [];
  const root = path2.join(ROOT2, "agent-output");
  if (!fs2.existsSync(root)) return out;
  for (const entry of fs2.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const candidate = path2.join(root, entry.name, "04-implementation-plan.md");
    if (fs2.existsSync(candidate)) out.push(candidate);
  }
  return out;
}
function* extractPins(text) {
  const seen = /* @__PURE__ */ new Set();
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const m of line.matchAll(PLAN_AVM_RE)) {
      const full = m[0];
      const tail = MODULE_PATH_RE.exec(full);
      if (!tail) continue;
      const modulePath = tail[1];
      const version = tail[2];
      const source = `br/public:${modulePath}`;
      const key = `${i + 1}:${source}:${version}`;
      if (seen.has(key)) continue;
      seen.add(key);
      yield {
        line: i + 1,
        rawLine: line.trim().slice(0, 140),
        source,
        version,
        modulePath
      };
    }
  }
}
async function scanPlan(r, opts, planPath) {
  const rel = path2.relative(ROOT2, planPath);
  r.tick();
  if (!fs2.existsSync(planPath)) {
    r.error(rel, `Plan markdown not found at ${planPath}`);
    return;
  }
  const text = fs2.readFileSync(planPath, "utf-8");
  const pins = [...extractPins(text)];
  if (pins.length === 0) {
    r.info(rel, "No AVM pins found in plan \u2014 skipping.");
    return;
  }
  for (const pin of pins) {
    const where = `${rel}:${pin.line} (${pin.source})`;
    const resolved = await resolveLatest({
      tool: "bicep",
      source: pin.source,
      mode: opts.mode,
      allowNetwork: opts.allowNetwork
    });
    const cls = classifyPin({ pinned: pin.version, resolved });
    if (cls.result === "ok") {
      r.ok(where, `pinned ${pin.version} matches latest stable (source: ${resolved.source}).`);
      continue;
    }
    if (cls.result === "prerelease_ignored") {
      r.info(where, cls.message);
      continue;
    }
    if (cls.result === "stale") {
      r.error(
        where,
        `stale_pin: ${cls.message}. Bump to ${resolved.latest} or document an exception in 04-iac-contract.json modules[].pin_policy.`
      );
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
        r.info(where, `lookup_unavailable (mode=local): ${cls.message}`);
      }
      continue;
    }
    r.error(where, `unclassified_pin_result: ${cls.result} (${cls.message ?? "no message"})`);
  }
}
async function validatePlanAvmPins({ root = ROOT2, patterns = [], mode = "freeze", allowNetwork = true } = {}) {
  const workspaceRoot = path2.resolve(root);
  if (!["local", "ci", "freeze"].includes(mode)) {
    throw new Error(`mode must be local|ci|freeze (got ${mode})`);
  }
  const plans = Array.isArray(patterns) && patterns.length > 0 ? patterns.map((p) => path2.isAbsolute(p) ? path2.resolve(p) : path2.resolve(workspaceRoot, p)) : (() => {
    const out = [];
    const aoRoot = path2.join(workspaceRoot, "agent-output");
    if (!fs2.existsSync(aoRoot)) return out;
    for (const entry of fs2.readdirSync(aoRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const candidate = path2.join(aoRoot, entry.name, "04-implementation-plan.md");
      if (fs2.existsSync(candidate)) out.push(candidate);
    }
    return out;
  })();
  const errors = [];
  const infos = [];
  const passed = [];
  for (const planPath of plans) {
    const rel = path2.relative(workspaceRoot, planPath).split(path2.sep).join("/");
    if (!fs2.existsSync(planPath)) {
      errors.push({ file: rel, message: `Plan markdown not found at ${planPath}` });
      continue;
    }
    const text = fs2.readFileSync(planPath, "utf-8");
    const pins = [...extractPins(text)];
    if (pins.length === 0) {
      infos.push({ file: rel, message: "No AVM pins found in plan \u2014 skipping." });
      continue;
    }
    for (const pin of pins) {
      const where = `${rel}:${pin.line} (${pin.source})`;
      const resolved = await resolveLatest({ tool: "bicep", source: pin.source, mode, allowNetwork });
      const cls = classifyPin({ pinned: pin.version, resolved });
      if (cls.result === "ok") {
        passed.push({ where, pinned: pin.version, source: resolved.source });
      } else if (cls.result === "prerelease_ignored") {
        infos.push({ where, message: cls.message });
      } else if (cls.result === "stale") {
        errors.push({
          where,
          message: `stale_pin: ${cls.message}. Bump to ${resolved.latest} or document an exception in 04-iac-contract.json modules[].pin_policy.`
        });
      } else if (cls.result === "missing_version") {
        errors.push({ where, message: `missing_version: ${cls.message}` });
      } else if (cls.result === "lookup_unavailable") {
        if (mode === "ci" || mode === "freeze") {
          errors.push({ where, message: `lookup_unavailable in ${mode} mode: ${cls.message}` });
        } else {
          infos.push({ where, message: `lookup_unavailable (mode=local): ${cls.message}` });
        }
      } else {
        errors.push({ where, message: `unclassified_pin_result: ${cls.result} (${cls.message ?? "no message"})` });
      }
    }
  }
  return {
    ok: errors.length === 0,
    files: plans.map((p) => path2.relative(workspaceRoot, p).split(path2.sep).join("/")),
    passed,
    infos,
    errors,
    errorCount: errors.length
  };
}
async function main() {
  const r = new Reporter("Plan AVM Pin Validator");
  const opts = parseArgs(process.argv.slice(2));
  const plans = opts.paths.length ? opts.paths : defaultPlanPaths();
  if (plans.length === 0) {
    r.info("(none)", "No plan markdown files matched \u2014 skipping (treated as pass).");
    r.summary();
    return;
  }
  for (const plan of plans) {
    await scanPlan(r, opts, plan);
  }
  r.exitOnError("Plan AVM pins all match latest stable.", "Plan AVM pin validation failed.");
}
if (!globalThis.__APEX_MCP_BUNDLED__ && process.argv[1] && path2.basename(process.argv[1]) === "validate-plan-avm-pins.mjs" && path2.resolve(process.argv[1]) === fileURLToPath2(import.meta.url)) {
  main().catch((err) => {
    console.error(err.stack ?? err);
    process.exit(2);
  });
}
export {
  validatePlanAvmPins
};
