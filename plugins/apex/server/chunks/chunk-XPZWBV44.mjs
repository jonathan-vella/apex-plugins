import {
  Reporter
} from "./chunk-YHEIY6VS.mjs";
import {
  loadValidator,
  resolveSchemaPath
} from "./chunk-SED3NVL3.mjs";
import {
  readJson
} from "./chunk-BOEGUJB4.mjs";
import {
  isDirectCliInvocation
} from "./chunk-N2C5CAKV.mjs";

// tools/scripts/validate-environment-manifest.mjs
import path from "node:path";
import crypto from "node:crypto";
import { globSync } from "node:fs";
var ROOT = path.resolve(process.env.APEX_ROOT || process.cwd());
var SCHEMA_PATH = resolveSchemaPath("environment-manifest.schema.json");
function hashPrefix(value) {
  if (!value) return value;
  return `sha256:${crypto.createHash("sha256").update(value).digest("hex").slice(0, 12)}\u2026`;
}
function redactManifest(data) {
  const rules = data.redaction_rules ?? { redact_object_ids: true, redact_emails: true };
  const out = JSON.parse(JSON.stringify(data));
  for (const [envName, env] of Object.entries(out.environments ?? {})) {
    if (rules.redact_subscription_id) env.subscription_id = hashPrefix(env.subscription_id);
    if (rules.redact_object_ids !== false) {
      if (env.deployer_object_id) env.deployer_object_id = hashPrefix(env.deployer_object_id);
      if (env.kv_admin_object_id) env.kv_admin_object_id = hashPrefix(env.kv_admin_object_id);
      for (const [k, v] of Object.entries(env.existing_app_reg_object_ids ?? {})) {
        env.existing_app_reg_object_ids[k] = hashPrefix(v);
      }
      for (const [k, v] of Object.entries(env.principal_ids ?? {})) {
        env.principal_ids[k] = hashPrefix(v);
      }
    }
    if (rules.redact_emails !== false && Array.isArray(env.alert_emails)) {
      env.alert_emails = env.alert_emails.map((e) => hashPrefix(e));
    }
    out.environments[envName] = env;
  }
  return out;
}
function defaultGlobs() {
  return ["agent-output/*/04-environment-manifest.json", "agent-output/*/contracts/04-environment-manifest.json"];
}
function validateEnvironmentManifests({ root = ROOT, patterns = [], redact = false, quiet = false } = {}) {
  const workspaceRoot = path.resolve(root);
  const validate = loadValidator(SCHEMA_PATH);
  const explicit = Array.isArray(patterns) && patterns.length > 0;
  const activePatterns = explicit ? patterns : defaultGlobs();
  const errors = [];
  const results = [];
  let files = [];
  for (const pat of activePatterns) {
    const matched = globSync(pat, { cwd: workspaceRoot }).map((m) => path.resolve(workspaceRoot, m));
    if (explicit && matched.length === 0) {
      errors.push({ file: pat, message: "Explicit target matched no files; use an artifact path" });
    }
    files = files.concat(matched);
  }
  files = [...new Set(files)];
  for (const filePath of files) {
    const fileRel = path.relative(workspaceRoot, filePath).split(path.sep).join("/");
    let data;
    try {
      data = readJson(filePath);
    } catch (err) {
      errors.push({ file: fileRel, message: `Invalid JSON: ${err.message}` });
      continue;
    }
    if (!validate(data)) {
      for (const err of validate.errors) {
        errors.push({ file: fileRel, message: `${err.instancePath || "/"}: ${err.message}` });
      }
      continue;
    }
    const envs = Object.keys(data.environments ?? {});
    if (envs.length === 0) {
      errors.push({ file: fileRel, message: "environments must contain at least one environment entry" });
      continue;
    }
    let envErrors = 0;
    for (const [envName, env] of Object.entries(data.environments ?? {})) {
      for (const reqField of ["subscription_id", "tenant_id", "primary_region"]) {
        if (typeof env?.[reqField] !== "string" || !env[reqField].trim()) {
          errors.push({ file: fileRel, message: `environments.${envName}.${reqField} must be a non-empty string` });
          envErrors++;
        }
      }
    }
    if (envErrors > 0) continue;
    results.push({
      file: fileRel,
      environments: envs,
      ...redact ? { redacted: redactManifest(data) } : {}
    });
  }
  return {
    ok: errors.length === 0,
    files: files.map((f) => path.relative(workspaceRoot, f).split(path.sep).join("/")),
    results,
    errors,
    errorCount: errors.length,
    quiet
  };
}
function main() {
  const r = new Reporter("Environment Manifest Validator");
  r.header();
  const rawArgs = process.argv.slice(2);
  if (rawArgs.includes("--help")) {
    console.log(
      "Usage: validate-environment-manifest.mjs [artifact-path-or-glob ...] [--redact]\nNo paths: scan project manifests."
    );
    return;
  }
  const redact = rawArgs.includes("--redact");
  const args = rawArgs.filter((a) => a !== "--redact");
  const res = validateEnvironmentManifests({ root: ROOT, patterns: args, redact });
  if (res.files.length === 0 && res.errors.length === 0) {
    r.info("(no 04-environment-manifest.json files found)");
    r.summary();
    r.exitOnError("No environment manifests selected");
    return;
  }
  for (const item of res.results) {
    r.tick();
    r.ok(item.file, `environment-manifest (${item.environments.length} envs: ${item.environments.join(", ")})`);
    if (redact && item.redacted) {
      console.log(JSON.stringify(item.redacted, null, 2));
    }
  }
  for (const err of res.errors) {
    r.tick();
    r.error(err.file, err.message);
  }
  r.summary();
  r.exitOnError("Environment manifest validation passed");
}
if (isDirectCliInvocation("validate-environment-manifest.mjs", import.meta.url)) {
  main();
}

export {
  validateEnvironmentManifests
};
