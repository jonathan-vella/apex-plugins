// tools/scripts/_lib/avm-patterns.mjs
var AVM_BICEP_PATH_SOURCE = String.raw`avm\/(?:res|ptn)\/[a-z0-9-]+(?:\/[a-z0-9-]+)+`;
var AVM_TERRAFORM_PATH_SOURCE = String.raw`Azure\/avm-(?:res|ptn)-[a-z0-9-]+\/azurerm`;
var SEMVER_SOURCE = String.raw`\d+\.\d+\.\d+(?:-[a-z0-9.]+)?`;
function createAvmBicepReferenceRegex(flags = "gi") {
  return new RegExp(String.raw`br\/public:${AVM_BICEP_PATH_SOURCE}`, flags);
}
function createPinnedAvmBicepRegex(flags = "gi") {
  return new RegExp(String.raw`(['"])?(br\/public:${AVM_BICEP_PATH_SOURCE}):(${SEMVER_SOURCE})\1?`, flags);
}
function createAvmTerraformReferenceRegex(flags = "gi") {
  return new RegExp(AVM_TERRAFORM_PATH_SOURCE, flags);
}
function createAvmTerraformSourceRegex(flags = "gi") {
  return new RegExp(String.raw`source\s*=\s*"(${AVM_TERRAFORM_PATH_SOURCE})"`, flags);
}

// tools/scripts/_lib/avm-module-resolver.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
var ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
var SOURCE_CACHE_PATH = path.join(ROOT, "tools/scripts/_data/avm-module-cache.json");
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
  const cachePath = resolveAvmCachePath();
  if (!fs.existsSync(cachePath)) return { entries: {} };
  try {
    return JSON.parse(fs.readFileSync(cachePath, "utf-8"));
  } catch {
    return { entries: {} };
  }
}
function saveCache(cache) {
  const cachePath = resolveAvmCachePath();
  fs.mkdirSync(path.dirname(cachePath), { recursive: true });
  fs.writeFileSync(cachePath, `${JSON.stringify(cache, null, 2)}
`);
}
function resolveAvmCachePath() {
  const pluginData = process.env.APEX_PLUGIN_DATA?.trim() || process.env.PLUGIN_DATA?.trim();
  return pluginData ? path.join(path.resolve(pluginData), "avm-module-cache.json") : SOURCE_CACHE_PATH;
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

export {
  AVM_BICEP_PATH_SOURCE,
  SEMVER_SOURCE,
  createAvmBicepReferenceRegex,
  createPinnedAvmBicepRegex,
  createAvmTerraformReferenceRegex,
  createAvmTerraformSourceRegex,
  resolveLatest,
  classifyPin,
  evaluatePinPolicy
};
