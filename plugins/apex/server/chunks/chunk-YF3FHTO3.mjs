import {
  parseFrontmatter
} from "./chunk-WFO7BQNC.mjs";
import {
  Reporter
} from "./chunk-YHEIY6VS.mjs";
import {
  isLayoutV2,
  isPrivatePolicyReference,
  projectDirFromPath,
  requiredPrivateReviewInputs,
  resolvePrivatePolicyReference,
  resolveProjectFile
} from "./chunk-5SCM6TDW.mjs";
import {
  isDirectCliInvocation
} from "./chunk-N2C5CAKV.mjs";

// tools/scripts/validate-challenger-findings.mjs
import fs2 from "node:fs";
import path2 from "node:path";
import { parseArgs } from "node:util";
import { createHash as createHash2 } from "node:crypto";

// tools/scripts/_lib/review-compatibility.mjs
import fs from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { createHash } from "node:crypto";
var GUIDANCE = ["checklists_sha", "protocol_sha", "reviewer_contract_sha", "reviewer_definition_sha"];
var snapshot = (cache) => Object.fromEntries(GUIDANCE.map((key) => [key, cache?.[key] ?? null]));
function reviewCompatibility(original, current, root = process.cwd()) {
  const registry = path.join(root, "tools/registry/review-contract.json");
  const policy = fs.existsSync(registry) ? JSON.parse(fs.readFileSync(registry, "utf8")) : null;
  if (policy && (policy.contract !== "review-v1" || !Array.isArray(policy.editorial_compatibility)))
    throw new Error("Unsupported review compatibility contract");
  if (isDeepStrictEqual(original, current)) return "exact";
  if (!original || !current || original.artifact_sha !== current.artifact_sha) return "material-change";
  const preserved = (cache) => Object.fromEntries(Object.entries(cache).filter(([key]) => !GUIDANCE.includes(key) && key !== "artifact_hash"));
  if (!isDeepStrictEqual(preserved(original), preserved(current))) return "unknown";
  if (!policy) return "unknown";
  const { artifact_hash: originalHash, ...provenance } = original;
  if (createHash("sha256").update(Object.values(provenance).join("\n---\n")).digest("hex") !== originalHash)
    return "unknown";
  const matches = policy.editorial_compatibility.filter(
    (entry) => entry.classification === "editorial" && typeof entry.rationale === "string" && entry.rationale.trim() && isDeepStrictEqual(entry.from, snapshot(original)) && isDeepStrictEqual(entry.to, snapshot(current))
  );
  return matches.length === 1 ? "editorial-compatible" : "unknown";
}
function supportingInputCompatible(inputPath, recordedSha, actualSha, root = process.cwd()) {
  if (recordedSha === actualSha) return true;
  if (typeof inputPath !== "string") return false;
  if (isPrivatePolicyReference(inputPath)) return false;
  if (inputPath.startsWith("agent-output/") && !/\.(?:py|png|svg)$/i.test(inputPath)) return false;
  const registry = path.join(root, "tools/registry/review-contract.json");
  if (!fs.existsSync(registry)) return false;
  try {
    const policy = JSON.parse(fs.readFileSync(registry, "utf8"));
    const entries = policy?.supporting_input_compatibility;
    if (!Array.isArray(entries)) return false;
    return entries.some(
      (entry) => entry.path === inputPath && entry.from_sha256 === recordedSha && entry.to_sha256 === actualSha && typeof entry.rationale === "string" && entry.rationale.trim().length > 0
    );
  } catch {
    return false;
  }
}

// tools/scripts/validate-challenger-findings.mjs
var ROOT = "agent-output";
var REQUIRED_TOP_LEVEL = [
  "schema_version",
  "challenged_artifact",
  "artifact_type",
  "review_focus",
  "pass_number",
  "risk_level",
  "must_fix_count",
  "should_fix_count",
  "suggestion_count",
  "findings",
  "cache_inputs"
];
var REQUIRED_FINDING_FIELDS = [
  "id",
  "severity",
  "category",
  "claim",
  "evidence",
  "impact",
  "artifact_section",
  "traces_to"
];
var REQUIRED_CACHE_FIELDS = ["artifact_sha", "checklists_sha", "protocol_sha", "model_policy", "artifact_hash"];
var ONE_SHOT_REVIEW_CONTRACT = ".github/skills/apex-azure-defaults/references/one-shot-review.md";
var STRUCTURED_REVIEWER = "rubber-duck";
var LEGACY_STRUCTURED_REVIEWER = "challenger-review-subagent";
var STRUCTURED_REVIEWER_DEFINITION = ".github/agents/_subagents/challenger-review-subagent.agent.md";
function isRecordedReviewer(reviewer) {
  return reviewer === STRUCTURED_REVIEWER || reviewer === LEGACY_STRUCTURED_REVIEWER;
}
function reviewerMode(reviewer) {
  if (reviewer === void 0) return "legacy";
  if (isRecordedReviewer(reviewer)) return reviewer;
  throw new Error(`Unknown reviewer: ${JSON.stringify(reviewer)}`);
}
var VALID_SEVERITY = /* @__PURE__ */ new Set(["must_fix", "should_fix", "suggestion"]);
var ALWAYS_MUTABLE_INPUT_NAMES = /* @__PURE__ */ new Set(["sku-manifest.json", "sku-manifest.md", "00-session-state.json"]);
var ROOT_ONLY_MUTABLE_INPUT_NAMES = /* @__PURE__ */ new Set(["00-handoff.md", "README.md"]);
function isProjectRootArtifactPath(inputPath) {
  const normalized = String(inputPath).replaceAll("\\", "/").replace(/^\.\/+/, "");
  const parts = normalized.split("/").filter(Boolean);
  if (parts.length <= 1) return true;
  if (parts[0] === "agent-output" && parts.length === 3) return true;
  const agentOutputIdx = parts.lastIndexOf("agent-output");
  if (agentOutputIdx >= 0 && parts.length - agentOutputIdx === 3) return true;
  return !parts.includes("_meta");
}
function mutableInputProblem(inputPath) {
  const name = path2.basename(String(inputPath));
  const isRootOnlyMutable = ROOT_ONLY_MUTABLE_INPUT_NAMES.has(name) && isProjectRootArtifactPath(inputPath);
  if (!ALWAYS_MUTABLE_INPUT_NAMES.has(name) && !isRootOnlyMutable && !name.endsWith("-decisions.json")) return null;
  return `${name} is a mutable parent-owned file that a later step must change, so a review that freezes it fails strict freshness. Remove it from supporting inputs and quote what you read from it in the review text instead (for sku-manifest.json, its current_revision).`;
}
var r;
function findingId(finding) {
  for (const field of ["category", "claim", "artifact_section"]) {
    if (typeof finding?.[field] !== "string" || !finding[field]) {
      throw new Error(`Finding identity requires ${field}`);
    }
  }
  return createHash2("sha256").update([finding.category, finding.claim, finding.artifact_section].join("|")).digest("hex").slice(0, 8);
}
function resolvePluginAsset(relative, root) {
  const pluginRoot = (process.env.APEX_PLUGIN_ROOT || process.env.PLUGIN_ROOT || "").trim();
  const candidates = [];
  if (pluginRoot) {
    const pRoot = path2.resolve(pluginRoot);
    if (relative.startsWith(".github/skills/")) {
      candidates.push(path2.resolve(pRoot, relative.slice(".github/".length)));
    } else if (relative.startsWith(".github/agents/_subagents/")) {
      candidates.push(path2.resolve(pRoot, "com.github.copilot/agents", path2.basename(relative)));
    } else if (relative.startsWith("tools/scripts/")) {
      candidates.push(path2.resolve(pRoot, "server/scripts", relative.slice("tools/scripts/".length)));
    } else if (relative.startsWith("tools/schemas/")) {
      candidates.push(path2.resolve(pRoot, "server/schemas", relative.slice("tools/schemas/".length)));
    }
    candidates.push(path2.resolve(pRoot, relative));
  }
  candidates.push(path2.resolve(root, relative));
  for (const candidate of candidates) {
    if (fs2.existsSync(candidate)) return candidate;
  }
  return candidates[0];
}
function cacheInputs(artifactPath, root = process.cwd(), reviewer) {
  const mode = reviewerMode(reviewer);
  const read = (relative) => fs2.readFileSync(resolvePluginAsset(relative, root));
  const hash = (bytes) => createHash2("sha256").update(bytes).digest("hex");
  let artifact = isPrivatePolicyReference(artifactPath) ? resolvePrivatePolicyReference(root, artifactPath) : path2.resolve(root, artifactPath);
  if (!fs2.existsSync(artifact)) {
    const pdir = projectDirFromPath(artifact);
    if (isLayoutV2(pdir)) {
      artifact = resolveProjectFile(pdir, artifactPath);
    }
  }
  const entries = [];
  const ignored = /* @__PURE__ */ new Set([".git", ".terraform", "node_modules", ".venv", "__pycache__"]);
  const visit = (target) => {
    const stat = fs2.lstatSync(target);
    if (stat.isSymbolicLink()) throw new Error(`Review artifacts cannot contain symlinks: ${target}`);
    if (stat.isDirectory()) {
      for (const name of fs2.readdirSync(target).sort()) {
        if (!ignored.has(name)) visit(path2.join(target, name));
      }
    } else if (stat.isFile()) {
      entries.push([path2.relative(artifact, target).split(path2.sep).join("/"), hash(fs2.readFileSync(target))]);
    } else throw new Error(`Unsupported review artifact: ${target}`);
  };
  visit(artifact);
  if (!entries.length) throw new Error("Review artifact directory contains no files");
  const artifactSha = fs2.lstatSync(artifact).isDirectory() ? hash(JSON.stringify(entries)) : entries[0][1];
  const worker = read(mode === "legacy" ? STRUCTURED_REVIEWER_DEFINITION : ONE_SHOT_REVIEW_CONTRACT);
  const models = mode === "legacy" ? parseFrontmatter(worker.toString("utf8"))?.model : void 0;
  const model = Array.isArray(models) ? models[0] : null;
  const inputs = {
    artifact_sha: artifactSha,
    checklists_sha: hash(read(".github/skills/apex-azure-defaults/references/adversarial-checklists.md")),
    protocol_sha: hash(read(".github/skills/apex-azure-defaults/references/adversarial-review-protocol.md")),
    ...mode === "legacy" ? { subagent_sha: hash(worker) } : {
      reviewer: mode,
      reviewer_contract: ONE_SHOT_REVIEW_CONTRACT,
      reviewer_contract_sha: hash(worker),
      ...mode === LEGACY_STRUCTURED_REVIEWER ? {
        reviewer_definition: STRUCTURED_REVIEWER_DEFINITION,
        reviewer_definition_sha: hash(read(STRUCTURED_REVIEWER_DEFINITION))
      } : {}
    },
    model_policy: model ? "legacy-pinned" : "runtime-managed"
  };
  if (model) inputs.model = model;
  return { ...inputs, artifact_hash: hash(Object.values(inputs).join("\n---\n")) };
}
function verifyCache(file, doc, root = process.cwd(), execution = doc.review_execution) {
  const expected = cacheInputs(doc.challenged_artifact, root, doc.cache_inputs?.reviewer);
  const compatibility = reviewCompatibility(doc.cache_inputs, expected, root);
  for (const [field, value] of Object.entries(expected)) {
    if (doc.cache_inputs?.[field] !== value && compatibility !== "editorial-compatible")
      r.error(`${file}: stale cache_inputs.${field}`);
  }
  if (Object.hasOwn(doc.cache_inputs ?? {}, "model") !== Object.hasOwn(expected, "model")) {
    r.error(`${file}: cache_inputs.model must be present only for an explicitly pinned legacy reviewer`);
  }
  const reviewer = doc.cache_inputs?.reviewer;
  const project = execution?.project_name ?? path2.basename(projectDirFromPath(path2.resolve(root, doc.challenged_artifact)));
  for (const expectedInput of requiredPrivateReviewInputs(root, project, doc.artifact_type, doc.challenged_artifact)) {
    if (!doc.supporting_inputs?.some(
      (input) => input.path === expectedInput.path && input.sha256 === expectedInput.sha256
    )) {
      r.error(`${file}: required private policy evidence is not frozen in supporting inputs`);
    }
  }
  if (isRecordedReviewer(reviewer)) {
    if (Object.hasOwn(doc.cache_inputs, "subagent_sha")) {
      r.error(`${file}: ${reviewer} recorded cache must not claim a legacy subagent_sha`);
    }
    if (execution?.reviewer !== reviewer || !["worker_id", "parent_id", "tool_call_id", "completed_at", "request_id", "step", "project_name"].every(
      (key) => isNonEmptyString(execution?.[key])
    ) || !["default", "deep"].includes(execution?.review_depth) || execution.worker_id === execution.parent_id || !Number.isFinite(Date.parse(execution.completed_at))) {
      r.error(`${file}: ${reviewer} requires matching review_execution provenance`);
    }
  }
  if (doc.supporting_inputs !== void 0) {
    if (!Array.isArray(doc.supporting_inputs) || doc.supporting_inputs.length === 0) {
      r.error(`${file}: supporting_inputs must be a nonempty array when declared`);
    } else {
      const seen = /* @__PURE__ */ new Set();
      for (const input of doc.supporting_inputs) {
        try {
          if (!input || typeof input.path !== "string" || !/^[a-f0-9]{64}$/.test(input.sha256 || "")) {
            throw new Error("invalid supporting input record");
          }
          const resolved = isPrivatePolicyReference(input.path) ? resolvePrivatePolicyReference(root, input.path, project) : path2.resolve(root, input.path);
          if (seen.has(resolved)) throw new Error("duplicate supporting input");
          seen.add(resolved);
          const mutable = mutableInputProblem(input.path);
          if (mutable) throw new Error(mutable);
          const actualSha = cacheInputs(input.path, root, doc.cache_inputs?.reviewer).artifact_sha;
          if (!supportingInputCompatible(input.path, input.sha256, actualSha, root))
            throw new Error("supporting bytes changed");
        } catch (error) {
          r.error(`${file}: invalid supporting input: ${error.message}`);
        }
      }
    }
  }
  for (const [index, finding] of doc.findings.entries()) {
    if (finding.id !== findingId(finding)) r.error(`${file}: findings[${index}].id does not match identity`);
  }
  for (const severity of VALID_SEVERITY) {
    const count = doc.findings.filter((finding) => finding.severity === severity).length;
    if (doc[`${severity}_count`] !== count) r.error(`${file}: ${severity}_count does not match findings`);
  }
}
function walk(dir, acc = []) {
  if (!fs2.existsSync(dir)) return acc;
  for (const entry of fs2.readdirSync(dir, { withFileTypes: true })) {
    const full = path2.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "_meta") continue;
      walk(full, acc);
    } else if (entry.isFile() && entry.name.startsWith("challenge-findings-") && entry.name.endsWith(".json") && !entry.name.endsWith("-decisions.json")) {
      acc.push(full);
    }
  }
  return acc;
}
function isNonEmptyString(v) {
  return typeof v === "string" && v.length > 0;
}
function validateFinding(file, finding, idx) {
  const where = `${file} findings[${idx}]`;
  for (const f of REQUIRED_FINDING_FIELDS) {
    if (!(f in finding)) {
      r.error(`${where}: missing required field "${f}"`);
    }
  }
  if (!VALID_SEVERITY.has(finding.severity)) {
    r.error(`${where}: severity "${finding.severity}" is not one of ${[...VALID_SEVERITY].join(", ")}`);
  }
  if (!Array.isArray(finding.traces_to)) {
    r.error(`${where}: traces_to must be an array (got ${typeof finding.traces_to})`);
  }
  if (finding.severity === "must_fix") {
    const sf = finding.suggested_fix;
    if (!sf || typeof sf !== "object") {
      r.error(`${where}: must_fix findings require a suggested_fix object`);
    } else {
      if (!isNonEmptyString(sf.artifact_path)) {
        r.error(`${where}: suggested_fix.artifact_path missing or empty`);
      }
      if (!isNonEmptyString(sf.proposed_edit)) {
        r.error(`${where}: suggested_fix.proposed_edit missing or empty`);
      }
    }
  }
  if (finding.requires_step !== void 0 && !isNonEmptyString(finding.requires_step)) {
    r.error(`${where}: requires_step, when present, must be a non-empty string`);
  }
}
function validateFindings(file, doc) {
  if (Array.isArray(doc.batch_results)) {
    for (const [i, entry] of doc.batch_results.entries()) {
      validateFindings(`${file} batch_results[${i}]`, entry);
    }
    return;
  }
  for (const f of REQUIRED_TOP_LEVEL) {
    if (!(f in doc)) {
      r.error(`${file}: missing required top-level field "${f}"`);
    }
  }
  if (doc.schema_version !== "1.0") {
    r.error(`${file}: schema_version must be "1.0" (got ${JSON.stringify(doc.schema_version)})`);
  }
  if (!Array.isArray(doc.findings)) {
    r.error(`${file}: findings must be an array`);
  } else {
    for (const [i, finding] of doc.findings.entries()) {
      validateFinding(file, finding, i);
    }
  }
  if (doc.cache_inputs && typeof doc.cache_inputs === "object") {
    const mode = reviewerMode(doc.cache_inputs.reviewer);
    if (mode !== "legacy") {
      if (!["APPROVED", "NEEDS_REVISION", "BLOCKED"].includes(doc.overall_assessment)) {
        r.error(`${file}: ${mode} requires a valid overall_assessment`);
      }
      if (!["low", "medium", "high"].includes(doc.risk_level)) {
        r.error(`${file}: ${mode} requires a valid risk_level`);
      }
    }
    const fields = [
      ...REQUIRED_CACHE_FIELDS,
      ...mode === "legacy" ? ["subagent_sha"] : ["reviewer_contract", "reviewer_contract_sha"],
      ...mode === LEGACY_STRUCTURED_REVIEWER ? ["reviewer_definition", "reviewer_definition_sha"] : []
    ];
    for (const f of fields) {
      if (!isNonEmptyString(doc.cache_inputs[f])) {
        r.error(`${file}: cache_inputs.${f} missing or empty`);
      }
    }
  }
}
function validateReview(doc, { root = process.cwd(), verifyCurrent = false } = {}) {
  const previous = r;
  const errors = [];
  r = { error: (message) => errors.push(message) };
  try {
    validateFindings("review", doc);
    if (verifyCurrent) {
      const entries = Array.isArray(doc.batch_results) ? doc.batch_results : [doc];
      if (entries.length === 0) throw new Error("Empty batch cannot prove a current review");
      for (const entry of entries) verifyCache("review", entry, root, doc.review_execution ?? entry.review_execution);
    }
  } catch (error) {
    errors.push(`Invalid findings payload: ${error.message}`);
  } finally {
    r = previous;
  }
  return errors;
}
function runValidator(args = process.argv.slice(2), { workspaceRoot = process.cwd() } = {}) {
  r = new Reporter("Challenger Findings Validator");
  const files = /* @__PURE__ */ new Set();
  let verifyCurrent = false;
  let effectiveRoot = path2.resolve(workspaceRoot);
  try {
    const { values, positionals } = parseArgs({
      args,
      options: {
        root: { type: "string" },
        path: { type: "string", multiple: true },
        metadata: { type: "string" },
        reviewer: { type: "string" },
        "finding-ids": { type: "string" },
        "verify-cache": { type: "boolean" },
        "supporting-input": { type: "string", multiple: true },
        help: { type: "boolean" }
      },
      allowPositionals: true
    });
    if (values.root !== void 0) effectiveRoot = path2.resolve(values.root);
    if (values.help) {
      console.log(
        "Usage: validate-challenger-findings.mjs [--root DIR | --path FILE | FILE ...] [--verify-cache]\nRead-only metadata: --metadata ARTIFACT [--reviewer challenger-review-subagent|rubber-duck] [--supporting-input PATH ...] [--finding-ids DRAFT.json.tmp]\nMetadata hashes file bytes or sorted directory entries and the reviewer's model-policy contract.\nNew recordings use challenger-review-subagent; rubber-duck metadata is historical compatibility.\nUse --verify-cache for current review gates, not historical schema-only scans."
      );
      return 0;
    }
    if (values.metadata !== void 0 || values["finding-ids"] !== void 0) {
      if (values.path || positionals.length || values["verify-cache"]) {
        throw new Error("Metadata output cannot be combined with validation inputs");
      }
      const metadata = {};
      if (values.reviewer !== void 0 && values.metadata === void 0)
        throw new Error("--reviewer requires --metadata");
      if (values.metadata !== void 0)
        metadata.cache_inputs = cacheInputs(values.metadata, effectiveRoot, values.reviewer);
      if (values["supporting-input"]) {
        if (values.metadata === void 0) throw new Error("--supporting-input requires --metadata");
        for (const input of values["supporting-input"]) {
          const mutable = mutableInputProblem(input);
          if (mutable) throw new Error(mutable);
        }
        metadata.supporting_inputs = [...new Set(values["supporting-input"])].map((input) => ({
          path: input,
          sha256: cacheInputs(input, effectiveRoot, values.reviewer).artifact_sha
        }));
      }
      if (values["finding-ids"] !== void 0) {
        const draft = JSON.parse(fs2.readFileSync(values["finding-ids"], "utf8"));
        const identities = (entry) => entry.findings.map((finding, index) => ({ index, id: findingId(finding) }));
        if (Array.isArray(draft.batch_results)) metadata.batch_results = draft.batch_results.map(identities);
        else metadata.finding_ids = identities(draft);
      }
      console.log(JSON.stringify(metadata, null, 2));
      return 0;
    }
    if (values.reviewer !== void 0) throw new Error("--reviewer requires --metadata");
    if (values["supporting-input"]) throw new Error("--supporting-input requires --metadata");
    verifyCurrent = values["verify-cache"] ?? false;
    const requested = [...values.path ?? [], ...positionals];
    if (values.root !== void 0) requested.unshift(values.root);
    if (requested.length === 0) {
      for (const file of walk(ROOT)) files.add(file);
    } else {
      for (const target of requested) {
        try {
          if (!target) throw new Error("input path must not be empty");
          const stat = fs2.statSync(target);
          if (target === values.root && !stat.isDirectory()) {
            throw new Error("--root must be a directory");
          }
          if (stat.isFile()) {
            files.add(path2.resolve(target));
          } else if (stat.isDirectory()) {
            for (const file of walk(target)) files.add(path2.resolve(file));
          } else {
            throw new Error("input must be a regular file or directory");
          }
        } catch (error) {
          r.error(target, `cannot inspect input (${error.message})`);
        }
      }
    }
  } catch (error) {
    r.error(`Invalid arguments or scan failure: ${error.message}`);
  }
  if (files.size === 0 && r.errors === 0) {
    console.log("  \u26A0\uFE0F  No challenger findings sidecars found in scan directories \u2014 nothing to validate.\n");
  }
  for (const file of files) {
    let raw;
    try {
      raw = fs2.readFileSync(file, "utf-8");
    } catch (e) {
      r.error(`${file}: cannot read (${e.message})`);
      continue;
    }
    let doc;
    try {
      doc = JSON.parse(raw);
    } catch (e) {
      r.error(`${file}: invalid JSON (${e.message})`);
      continue;
    }
    try {
      for (const error of validateReview(doc, { root: effectiveRoot, verifyCurrent })) r.error(`${file}: ${error}`);
    } catch (error) {
      r.error(`${file}: invalid findings payload (${error.message})`);
    }
  }
  console.log(`  Scanned ${files.size} findings sidecar(s)`);
  if (verifyCurrent && files.size === 0) r.error("No findings scanned for current review verification");
  r.summary();
  return r.errors > 0 ? 1 : 0;
}
if (isDirectCliInvocation("validate-challenger-findings.mjs", import.meta.url)) {
  process.exit(runValidator());
}

export {
  reviewCompatibility,
  ONE_SHOT_REVIEW_CONTRACT,
  STRUCTURED_REVIEWER,
  LEGACY_STRUCTURED_REVIEWER,
  STRUCTURED_REVIEWER_DEFINITION,
  isRecordedReviewer,
  mutableInputProblem,
  findingId,
  cacheInputs,
  validateReview,
  runValidator
};
