#!/usr/bin/env node

// tools/scripts/validate-policy-precheck.mjs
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

// tools/scripts/validate-policy-precheck.mjs
import { parseArgs as parseArgs2 } from "node:util";

// tools/scripts/summarize-deployment-preview.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createHash } from "node:crypto";
function verifyIgnoredResources(changes, expected, records, tool) {
  if (!Array.isArray(records)) throw new Error("Ignored evidence resources must be an array");
  if (records.length && (tool !== "bicep" || !expected))
    throw new Error("Ignored evidence requires Bicep expected IDs");
  const verified = /* @__PURE__ */ new Map();
  const lower = (value) => typeof value === "string" ? value.toLowerCase() : "";
  for (const record of records) {
    const id = lower(record?.resource_id);
    const owner = lower(record?.owner_id);
    const change = changes.find((item) => lower(item.id) === id);
    if (!id || !owner || /[*?]/.test(id + owner) || verified.has(id) || expected.includes(id) || !expected.includes(owner) || change?.action !== "Ignore" || Object.hasOwn(change, "unsupportedReason") || typeof record.reason !== "string" || !record.reason.trim()) {
      throw new Error(
        "Ignored evidence must identify a unique unexpected Ignore ID and an approved parent with a reason"
      );
    }
    const observation = record.observation;
    let linked = false;
    if (record.relationship === "private-endpoint-nic") {
      linked = /\/providers\/microsoft\.network\/privateendpoints\/[^/]+$/.test(owner) && /\/providers\/microsoft\.network\/networkinterfaces\/[^/]+$/.test(id) && lower(observation?.id) === owner && (observation.networkInterfaces ?? observation.properties?.networkInterfaces)?.some(
        (nic) => lower(nic.id) === id
      );
    } else if (record.relationship === "sql-system-database") {
      linked = /\/providers\/microsoft\.sql\/servers\/[^/]+$/.test(owner) && id === `${owner}/databases/master` && lower(observation?.id) === id && lower(observation?.name) === "master";
    } else if (record.relationship === "storage-system-topic") {
      linked = /\/providers\/microsoft\.storage\/storageaccounts\/[^/]+$/.test(owner) && /\/providers\/microsoft\.eventgrid\/systemtopics\/[^/]+$/.test(id) && lower(observation?.id) === id && lower(observation?.properties?.source) === owner && lower(observation?.properties?.topicType) === "microsoft.storage.storageaccounts";
    }
    if (!linked) throw new Error(`Ignored resource relationship is not established: ${record.relationship}`);
    verified.set(id, {
      resource_id: record.resource_id,
      owner_id: record.owner_id,
      relationship: record.relationship,
      reason: record.reason
    });
  }
  return verified;
}
function summarizePreview(data, tool = "bicep", expectedIds, ignoredRecords = []) {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Preview must be a JSON object");
  const counts = { creates: 0, updates: 0, destroys: 0, replaces: 0, no_change: 0, unknown: 0 };
  let diagnostics = [];
  let potentialChanges = [];
  let changes;
  if (tool === "bicep") {
    if (data.properties && (["changes", "diagnostics", "potentialChanges"].some((key) => Object.hasOwn(data, key)) || data.status !== void 0 && data.properties.status !== void 0 && data.status !== data.properties.status))
      throw new Error("Ambiguous preview response shape");
    const payload = data.properties ?? data;
    if ((payload.status ?? data.status) !== "Succeeded" || data.error || payload.error || !Array.isArray(payload.changes)) {
      throw new Error("Bicep preview must have Succeeded status, no error and a changes array");
    }
    diagnostics = payload.diagnostics ?? [];
    potentialChanges = payload.potentialChanges ?? [];
    if (!Array.isArray(diagnostics) || !Array.isArray(potentialChanges)) throw new Error("Invalid coverage arrays");
    changes = payload.changes.map((change) => {
      if (typeof change.resourceId !== "string" || !change.resourceId.startsWith("/subscriptions/") || typeof change.changeType !== "string")
        throw new Error("Invalid what-if change record");
      const key = { Create: "creates", Modify: "updates", Delete: "destroys", NoChange: "no_change" }[change.changeType];
      counts[key ?? "unknown"]++;
      return {
        id: change.resourceId,
        action: change.changeType,
        ...change.unsupportedReason !== void 0 && change.unsupportedReason !== null ? { unsupportedReason: change.unsupportedReason } : {}
      };
    });
  } else if (tool === "terraform") {
    if (["complete", "errored"].some((key) => Object.hasOwn(data, key) && typeof data[key] !== "boolean") || Object.hasOwn(data, "deferred_changes") && !Array.isArray(data.deferred_changes)) {
      throw new Error("Invalid Terraform completeness/error evidence");
    }
    if (data.errored === true || typeof data.format_version !== "string" || !Array.isArray(data.resource_changes)) {
      throw new Error("Terraform preview requires format_version and resource_changes; errored plans are invalid");
    }
    if (data.complete === false || data.deferred_changes?.length) potentialChanges.push("Terraform plan incomplete");
    changes = data.resource_changes.map((change) => {
      const actions = change.change?.actions;
      if (typeof change.address !== "string" || !Array.isArray(actions) || !actions.length) {
        throw new Error("Invalid Terraform change record");
      }
      const key = {
        create: "creates",
        update: "updates",
        delete: "destroys",
        "no-op": "no_change",
        read: "no_change",
        "delete,create": "replaces",
        "create,delete": "replaces"
      }[actions.join(",")];
      counts[key ?? "unknown"]++;
      return { id: change.address, action: actions.join(",") };
    });
  } else throw new Error("--tool must be bicep or terraform");
  const normalize = (id) => tool === "bicep" ? id.toLowerCase() : id;
  const ids = changes.map((change) => normalize(change.id));
  if (new Set(ids).size !== ids.length) throw new Error("Duplicate preview resource identity");
  if (expectedIds !== void 0 && (!Array.isArray(expectedIds) || expectedIds.some((id) => typeof id !== "string"))) {
    throw new Error("Expected identities must be an explicit array of approved resource IDs/addresses");
  }
  const expected = expectedIds?.map(normalize);
  const ignored = verifyIgnoredResources(changes, expected, ignoredRecords, tool);
  if (ignored.size) {
    counts.unknown -= ignored.size;
    counts.ignored = ignored.size;
  }
  const coverage = {
    verified: expected !== void 0,
    missing: expected?.filter((id) => !ids.includes(id)) ?? [],
    unexpected: expected ? ids.filter((id) => !expected.includes(id) && !ignored.has(id)) : [],
    accounted_ignored: [...ignored.values()]
  };
  coverage.verified &&= coverage.missing.length === 0 && coverage.unexpected.length === 0;
  const violations = diagnostics.filter((item) => /policy/i.test(item.code ?? "")).length;
  const errors = diagnostics.some((item) => /error/i.test(item.level ?? item.severity ?? ""));
  return {
    counts,
    changes,
    diagnostics,
    potentialChanges,
    coverage,
    policy_violations: violations,
    verdict: errors || violations ? "BLOCKED" : counts.unknown || counts.destroys || counts.replaces || diagnostics.length || potentialChanges.length || !coverage.verified ? "REVIEW" : "PASS",
    deployment_authorized: false
  };
}
function readPreviewEvidence(inputPath, tool, expectedPath, ignoredPath) {
  const read = (file) => {
    if (!fs.lstatSync(file).isFile()) throw new Error("Evidence must be a regular file");
    const raw = fs.readFileSync(file, "utf8");
    return { value: JSON.parse(raw), sha256: createHash("sha256").update(raw).digest("hex") };
  };
  const input = read(inputPath);
  const expected = expectedPath ? read(expectedPath) : void 0;
  const ignored = ignoredPath ? read(ignoredPath) : void 0;
  let records = [];
  if (ignored) {
    const document = ignored.value;
    if (tool !== "bicep" || !expected || document?.schema_version !== "preview-ignored-evidence-v1" || document.preview_sha256 !== input.sha256 || document.expected_ids_sha256 !== expected.sha256 || !Array.isArray(document.resources) || !document.resources.length) {
      throw new Error("Ignored evidence must bind the exact preview and expected-ID file hashes");
    }
    records = document.resources.map((record) => {
      if (typeof record?.evidence?.path !== "string" || !record.evidence.path || !/^[a-f0-9]{64}$/.test(record.evidence.sha256))
        throw new Error("Observation path and SHA-256 required");
      const base = fs.realpathSync(path.dirname(path.resolve(ignoredPath)));
      const observationPath = path.resolve(base, record.evidence.path);
      const relative = path.relative(base, fs.realpathSync(observationPath));
      if (path.isAbsolute(record.evidence.path) || relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative))
        throw new Error("Observation must remain inside the evidence bundle");
      const observation = read(observationPath);
      if (observation.sha256 !== record.evidence.sha256) throw new Error("Ignored observation hash mismatch");
      return { ...record, observation: observation.value };
    });
  }
  return {
    ...summarizePreview(input.value, tool, expected?.value, records),
    input_sha256: input.sha256,
    expected_ids_sha256: expected?.sha256 ?? null,
    ignored_evidence_sha256: ignored?.sha256 ?? null
  };
}
function main(args = process.argv.slice(2)) {
  const { values } = parseArgs({
    args,
    options: {
      input: { type: "string" },
      tool: { type: "string", default: "bicep" },
      "expected-ids": { type: "string" },
      "ignored-evidence": { type: "string" },
      help: { type: "boolean" }
    }
  });
  if (values.help) {
    console.log(
      "Usage: summarize-deployment-preview.mjs --input <raw-json> --tool bicep|terraform [--expected-ids <json-array>] [--ignored-evidence <bound-json>]"
    );
    return 0;
  }
  if (!values.input) throw new Error("--input is required; formatted text is not preview evidence");
  const result = readPreviewEvidence(values.input, values.tool, values["expected-ids"], values["ignored-evidence"]);
  console.log(JSON.stringify(result, null, 2));
  return result.verdict === "PASS" ? 0 : result.verdict === "REVIEW" ? 2 : 1;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

// tools/scripts/validate-policy-precheck.mjs
var __filename = fileURLToPath2(import.meta.url);
var __dirname = path2.dirname(__filename);
var REPO_ROOT = path2.resolve(process.env.APEX_ROOT || process.cwd());
function validatePolicyPrechecks({
  root = REPO_ROOT,
  patterns = [],
  strict = false,
  previewPath = null,
  expectedIdsPath = null,
  ignoredEvidencePath = null,
  tool = "bicep"
} = {}) {
  const workspaceRoot = path2.resolve(root);
  const errors = [];
  const warnings = [];
  const passed = [];
  let preview = null;
  if (ignoredEvidencePath && !previewPath) {
    errors.push({ file: "(args)", message: "ignoredEvidencePath requires previewPath" });
    return { ok: false, files: [], passed, errors, warnings, errorCount: errors.length, warningCount: warnings.length };
  }
  if (previewPath) {
    try {
      if (!expectedIdsPath) throw new Error("previewPath requires expectedIdsPath from approved expanded bindings");
      preview = readPreviewEvidence(previewPath, tool, expectedIdsPath, ignoredEvidencePath ?? void 0);
    } catch (error) {
      errors.push({ file: String(previewPath), message: `Invalid preview evidence: ${error.message}` });
      return { ok: false, files: [], passed, errors, warnings, errorCount: errors.length, warningCount: warnings.length };
    }
  }
  const agentOutputDir = path2.join(workspaceRoot, "agent-output");
  const explicit = Array.isArray(patterns) && patterns.length > 0;
  if (!explicit && !fs2.existsSync(agentOutputDir)) {
    return { ok: true, files: [], passed, errors, warnings, errorCount: 0, warningCount: 0 };
  }
  const precheckFiles = explicit ? [
    ...new Set(
      patterns.flatMap(
        (pattern) => fs2.globSync(pattern, { cwd: workspaceRoot }).map((m) => path2.resolve(workspaceRoot, m))
      )
    )
  ] : fs2.readdirSync(agentOutputDir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).flatMap((entry) => [
    path2.join(agentOutputDir, entry.name, "06-policy-precheck.json"),
    path2.join(agentOutputDir, entry.name, "contracts", "06-policy-precheck.json")
  ]).filter((file) => fs2.existsSync(file));
  if (precheckFiles.length === 0) {
    if (explicit) {
      errors.push({ file: patterns.join(", "), message: "Explicit target matched no files" });
    }
    return {
      ok: errors.length === 0,
      files: [],
      passed,
      errors,
      warnings,
      errorCount: errors.length,
      warningCount: warnings.length
    };
  }
  for (const file of precheckFiles) {
    const relPath = path2.relative(workspaceRoot, file).split(path2.sep).join("/");
    let data;
    try {
      data = JSON.parse(fs2.readFileSync(file, "utf-8"));
    } catch (e) {
      errors.push({ file: relPath, message: `Invalid JSON: ${e.message}` });
      continue;
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      errors.push({ file: relPath, message: "Policy precheck must be a JSON object" });
      continue;
    }
    const status = data.status;
    const deployGate = data.deploy_gate;
    const schemaVersion = data.schema_version === void 0 ? "policy-precheck-v1" : data.schema_version;
    if (!["policy-precheck-v1", "policy-precheck-v2"].includes(schemaVersion)) {
      errors.push({ file: relPath, message: `Unsupported schema_version: ${JSON.stringify(schemaVersion)}` });
      continue;
    }
    const blockers = Array.isArray(data.policies_that_will_block_deploy) ? data.policies_that_will_block_deploy : [];
    const reportedViolations = data.what_if_summary?.policy_violations_in_what_if;
    const whatIfViolations = schemaVersion === "policy-precheck-v2" ? reportedViolations : reportedViolations ?? 0;
    const envelopeStatus = data.attestation?.envelope_status;
    const driftSeverity = data.drift_signal?.severity;
    const hasBlocker = blockers.length > 0 || whatIfViolations > 0 || schemaVersion === "policy-precheck-v2" && driftSeverity === "BLOCKING";
    const driftAccepted = data.drift_signal?.accepted_by_residual_drift_policy === true;
    if (!status) {
      errors.push({ file: relPath, message: "Missing required field: status" });
      continue;
    }
    if (schemaVersion === "policy-precheck-v2") {
      let inconsistent = false;
      for (const [countKey, listKey] of [
        ["missing_from_constraints_count", "live_policies_missing_from_constraints"],
        ["newer_than_envelope_count", "live_policies_newer_than_envelope"]
      ]) {
        const count = data.drift_signal?.[countKey];
        if (!(status === "FAILED" && deployGate === "BLOCK") && (!Number.isSafeInteger(count) || count < 0 || !Array.isArray(data[listKey]) || data[listKey].length !== count)) {
          errors.push({ file: relPath, message: `${countKey} must match the retained ${listKey} records` });
          inconsistent = true;
        }
      }
      if (preview) {
        if (!preview.coverage.verified && deployGate === "PROCEED") {
          errors.push({ file: relPath, message: "Preview resource identities do not match approved expanded bindings" });
          inconsistent = true;
        }
        if (preview.counts.destroys || preview.counts.replaces || preview.diagnostics.length) {
          warnings.push({
            file: relPath,
            message: "Preview requires separate review; policy clearance does not approve changes or dismiss diagnostics"
          });
        }
        for (const key of ["creates", "updates", "destroys", "replaces"]) {
          if (data.what_if_summary?.[key] !== preview.counts[key]) {
            errors.push({ file: relPath, message: `${key} does not match structured preview evidence` });
            inconsistent = true;
          }
        }
        if (preview.verdict === "BLOCKED" && deployGate !== "BLOCK") {
          errors.push({ file: relPath, message: "Structured preview contains blocking diagnostics" });
          inconsistent = true;
        }
        if ((preview.counts.unknown || preview.potentialChanges.length) && deployGate === "PROCEED") {
          errors.push({
            file: relPath,
            message: "Unknown or incomplete preview expansion cannot establish a PROCEED gate"
          });
          inconsistent = true;
        }
        if (reportedViolations !== preview.policy_violations) {
          errors.push({ file: relPath, message: "Policy violation count does not match structured preview diagnostics" });
          inconsistent = true;
        }
      }
      if (inconsistent) continue;
      if (!deployGate) {
        errors.push({ file: relPath, message: "schema v2 requires deploy_gate (PROCEED|BLOCK)" });
        continue;
      }
      if (!["PROCEED", "BLOCK"].includes(deployGate)) {
        errors.push({ file: relPath, message: `deploy_gate must be PROCEED or BLOCK, got: ${deployGate}` });
        continue;
      }
      if (!["CLEAN", "INFORMATIONAL", "BLOCKED", "FAILED"].includes(status)) {
        errors.push({ file: relPath, message: `status must be CLEAN|INFORMATIONAL|BLOCKED|FAILED, got: ${status}` });
        continue;
      }
      const isStale = envelopeStatus === "STALE";
      const invalidEnvelope = !["FRESH", "STALE"].includes(envelopeStatus);
      const invalidEvidence = invalidEnvelope || !["NONE", "INFORMATIONAL", "BLOCKING"].includes(driftSeverity) || !Array.isArray(data.policies_that_will_block_deploy) || !Number.isSafeInteger(whatIfViolations) || whatIfViolations < 0 || data.drift_signal?.accepted_by_residual_drift_policy !== void 0 && typeof data.drift_signal.accepted_by_residual_drift_policy !== "boolean";
      if (invalidEnvelope && (status !== "FAILED" || deployGate !== "BLOCK")) {
        errors.push({
          file: relPath,
          message: "Missing or invalid envelope evidence requires status=FAILED and deploy_gate=BLOCK"
        });
        continue;
      }
      const expectedStatus = status === "FAILED" || invalidEvidence ? "FAILED" : hasBlocker ? "BLOCKED" : isStale || driftSeverity === "INFORMATIONAL" && !driftAccepted ? "INFORMATIONAL" : "CLEAN";
      const expectedGate = ["FAILED", "BLOCKED"].includes(expectedStatus) || isStale ? "BLOCK" : "PROCEED";
      if (deployGate !== expectedGate || status !== expectedStatus) {
        errors.push({
          file: relPath,
          message: `deploy_gate=${deployGate}, status=${status} contradicts derivation rules (invalidEvidence=${invalidEvidence}, driftSeverity=${driftSeverity}, blockers=${blockers.length}, whatIfViolations=${whatIfViolations}, envelopeStatus=${envelopeStatus}); expected deploy_gate=${expectedGate}, status=${expectedStatus}`
        });
        continue;
      }
      passed.push({ file: relPath, schema_version: schemaVersion, deploy_gate: deployGate, status });
      continue;
    }
    if (status === "BLOCKED" && !hasBlocker) {
      errors.push({
        file: relPath,
        message: "status=BLOCKED but no blocking policies and no what-if violations (the contract contradiction)"
      });
      continue;
    }
    if ((status === "CLEAN" || deployGate === "PROCEED") && hasBlocker) {
      errors.push({
        file: relPath,
        message: "legacy result says CLEAN/PROCEED but blocking policies or what-if violations are listed"
      });
      continue;
    }
    if (status === "DRIFT") {
      warnings.push({
        file: relPath,
        message: "legacy status=DRIFT (schema v1). Regenerate against policy-precheck-v2 so deploy_gate is set deterministically."
      });
      continue;
    }
    if (!["CLEAN", "DRIFT", "BLOCKED", "FAILED"].includes(status)) {
      errors.push({ file: relPath, message: `legacy status must be CLEAN|DRIFT|BLOCKED|FAILED, got: ${status}` });
      continue;
    }
    passed.push({ file: relPath, schema_version: schemaVersion, deploy_gate: deployGate ?? null, status });
  }
  return {
    ok: errors.length === 0 && (!strict || warnings.length === 0),
    files: precheckFiles.map((f) => path2.relative(workspaceRoot, f).split(path2.sep).join("/")),
    passed,
    errors,
    warnings,
    errorCount: errors.length,
    warningCount: warnings.length
  };
}
function runCli() {
  const { values, positionals } = parseArgs2({
    allowPositionals: true,
    options: {
      strict: { type: "boolean" },
      preview: { type: "string" },
      "expected-ids": { type: "string" },
      "ignored-evidence": { type: "string" },
      tool: { type: "string", default: "bicep" },
      help: { type: "boolean" }
    }
  });
  const strict = values.strict;
  if (values.help) {
    console.log(
      "Usage: validate-policy-precheck.mjs [path-or-glob] [--strict] [--preview raw.json --expected-ids ids.json --tool bicep|terraform [--ignored-evidence bound.json]]"
    );
    process.exit(0);
  }
  const r = new Reporter("Policy Precheck Output Validator");
  r.header();
  const res = validatePolicyPrechecks({
    root: REPO_ROOT,
    patterns: positionals,
    strict,
    previewPath: values.preview ?? null,
    expectedIdsPath: values["expected-ids"] ?? null,
    ignoredEvidencePath: values["ignored-evidence"] ?? null,
    tool: values.tool ?? "bicep"
  });
  for (const p of res.passed) {
    r.tick();
    r.ok(p.file, `${p.schema_version} OK (deploy_gate=${p.deploy_gate}, status=${p.status})`);
  }
  for (const w of res.warnings) {
    r.tick();
    r.warn(w.file, w.message);
  }
  for (const e of res.errors) {
    r.tick();
    r.error(e.file, e.message);
  }
  console.log(
    `
\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
Checked: ${r.checked} | Errors: ${r.errors} | Warnings: ${r.warnings}
`
  );
  if (r.errors > 0) {
    console.error("\u274C Policy precheck contract violations detected.");
    process.exit(1);
  }
  if (strict && r.warnings > 0) {
    console.error("\u274C --strict: warnings present.");
    process.exit(1);
  }
  console.log("\u2705 Policy precheck outputs satisfy the contract.\n");
  process.exit(0);
}
if (!globalThis.__APEX_MCP_BUNDLED__ && process.argv[1] && path2.basename(process.argv[1]) === "validate-policy-precheck.mjs" && path2.resolve(process.argv[1]) === fileURLToPath2(import.meta.url)) {
  runCli();
}
export {
  validatePolicyPrechecks
};
