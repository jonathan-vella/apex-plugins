import {
  Reporter
} from "./chunk-YHEIY6VS.mjs";
import {
  projectDirFromPath,
  resolveProjectFile
} from "./chunk-N76BNZ3S.mjs";
import {
  loadSchema,
  loadValidator
} from "./chunk-SED3NVL3.mjs";
import {
  readJson,
  sha256File
} from "./chunk-BOEGUJB4.mjs";
import {
  isDirectCliInvocation
} from "./chunk-N2C5CAKV.mjs";

// tools/scripts/validate-iac-handoff.mjs
import fs2 from "node:fs";
import path2 from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { globSync } from "node:fs";
import { parseArgs } from "node:util";

// tools/scripts/_lib/workspace-containment.mjs
import fs from "node:fs";
import path from "node:path";
var WorkspaceContainmentError = class extends Error {
  constructor(message, code = "WORKSPACE_CONTAINMENT_VIOLATION") {
    super(message);
    this.name = "WorkspaceContainmentError";
    this.code = code;
  }
};
function normalizeForCompare(filePath, caseInsensitive) {
  const normalized = path.resolve(filePath);
  return caseInsensitive ? normalized.toLowerCase() : normalized;
}
function isWithinRoot(rootPath, candidatePath, caseInsensitive) {
  const rootCmp = normalizeForCompare(rootPath, caseInsensitive);
  const candCmp = normalizeForCompare(candidatePath, caseInsensitive);
  if (rootCmp === candCmp) return true;
  const rel = path.relative(rootCmp, candCmp);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}
function resolveContainedPath(workspaceRoot, targetPath, options = {}) {
  const {
    allowMissing = false,
    allowRoot = true,
    caseInsensitive = process.platform === "win32"
  } = options;
  if (typeof workspaceRoot !== "string" || workspaceRoot.trim() === "") {
    throw new WorkspaceContainmentError("workspaceRoot must be a non-empty path", "INVALID_WORKSPACE_ROOT");
  }
  if (typeof targetPath !== "string" || targetPath.trim() === "") {
    throw new WorkspaceContainmentError("targetPath must be a non-empty path", "INVALID_TARGET_PATH");
  }
  if (workspaceRoot.includes("\0") || targetPath.includes("\0")) {
    throw new WorkspaceContainmentError("Null bytes are not permitted in paths", "NULL_BYTE_PATH");
  }
  let realRoot;
  try {
    realRoot = fs.realpathSync(path.resolve(workspaceRoot));
  } catch (err) {
    throw new WorkspaceContainmentError(
      `workspaceRoot does not exist or cannot be resolved: ${workspaceRoot} (${err.message})`,
      "MISSING_WORKSPACE_ROOT"
    );
  }
  const lexicalRoot = path.resolve(workspaceRoot);
  const candidate = path.isAbsolute(targetPath) ? path.resolve(targetPath) : path.resolve(realRoot, targetPath);
  if (!isWithinRoot(realRoot, candidate, caseInsensitive) && !isWithinRoot(lexicalRoot, candidate, caseInsensitive)) {
    throw new WorkspaceContainmentError(
      `Path escapes workspace root: ${targetPath}`,
      "PATH_ESCAPES_WORKSPACE"
    );
  }
  let resolvedReal;
  if (fs.existsSync(candidate)) {
    resolvedReal = fs.realpathSync(candidate);
  } else {
    if (!allowMissing) {
      throw new WorkspaceContainmentError(
        `Target path does not exist: ${targetPath}`,
        "MISSING_TARGET_PATH"
      );
    }
    const pendingSegments = [];
    let cursor = candidate;
    while (!fs.existsSync(cursor)) {
      const parent = path.dirname(cursor);
      if (parent === cursor) {
        throw new WorkspaceContainmentError(
          `No existing ancestor found for path: ${targetPath}`,
          "NO_EXISTING_ANCESTOR"
        );
      }
      pendingSegments.unshift(path.basename(cursor));
      cursor = parent;
    }
    const realAncestor = fs.realpathSync(cursor);
    if (!isWithinRoot(realRoot, realAncestor, caseInsensitive)) {
      throw new WorkspaceContainmentError(
        `Parent symlink escapes workspace root: ${targetPath}`,
        "SYMLINK_ESCAPES_WORKSPACE"
      );
    }
    resolvedReal = path.resolve(realAncestor, ...pendingSegments);
  }
  if (!isWithinRoot(realRoot, resolvedReal, caseInsensitive)) {
    throw new WorkspaceContainmentError(
      `Resolved realpath escapes workspace root: ${targetPath}`,
      "SYMLINK_ESCAPES_WORKSPACE"
    );
  }
  const relNative = path.relative(
    normalizeForCompare(realRoot, caseInsensitive),
    normalizeForCompare(resolvedReal, caseInsensitive)
  );
  if (!allowRoot && relNative === "") {
    throw new WorkspaceContainmentError(
      `Path must be strictly inside workspace root, not the root itself: ${targetPath}`,
      "ROOT_NOT_ALLOWED"
    );
  }
  const exactRel = path.relative(realRoot, resolvedReal);
  const relativePosix = (exactRel === "" ? "." : exactRel).split(path.sep).join("/");
  return { realRoot, realPath: resolvedReal, relativePosix };
}

// tools/scripts/validate-iac-handoff.mjs
var ROOT = path2.resolve(path2.dirname(fileURLToPath(import.meta.url)), "../..");
function assertRepositoryPath(candidate, root = ROOT) {
  try {
    resolveContainedPath(root, candidate, { allowMissing: true });
  } catch {
    throw new Error("Handoff paths must remain inside the repository");
  }
}
function walkFiles(dir, files) {
  const entries = fs2.readdirSync(dir, { withFileTypes: true });
  const bicepStems = /* @__PURE__ */ new Set();
  for (const e of entries) {
    if (e.isFile() && e.name.endsWith(".bicep")) {
      bicepStems.add(e.name.slice(0, -".bicep".length));
    }
  }
  for (const entry of entries) {
    const full = path2.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Symlinks are not valid handoff inputs: ${full}`);
    if (entry.isDirectory()) {
      if (entry.name === ".terraform" || entry.name === "node_modules" || entry.name === ".git") continue;
      walkFiles(full, files);
    } else if (entry.isFile()) {
      if (entry.name.endsWith(".tfstate") || entry.name.endsWith(".tfstate.backup")) continue;
      if (entry.name === "tfplan" || entry.name.endsWith(".tfplan")) continue;
      if (entry.name.endsWith(".json")) {
        const stem = entry.name.slice(0, -".json".length);
        if (bicepStems.has(stem)) continue;
      }
      files.push(full);
    }
  }
}
function computeTreeHash(rootDir) {
  if (!fs2.existsSync(rootDir)) return null;
  if (fs2.lstatSync(rootDir).isSymbolicLink() || !fs2.statSync(rootDir).isDirectory()) {
    throw new Error("Tree root must be a regular directory");
  }
  const files = [];
  walkFiles(rootDir, files);
  if (!files.length) throw new Error("Tree root contains no source files");
  files.sort();
  const h = crypto.createHash("sha256");
  for (const f of files) {
    const rel = path2.relative(rootDir, f).split(path2.sep).join("/");
    const digest = sha256File(f);
    h.update(`${rel}\0${digest}\0`);
  }
  return { value: h.digest("hex"), file_count: files.length };
}
function checkTreeHash(data, fileRel, r, skip, root = ROOT) {
  if (skip) {
    r.info(fileRel, "(--skip-tree-hash \u2014 recompute skipped)");
    return;
  }
  const rootDir = path2.resolve(root, data.tree_hash.root);
  assertRepositoryPath(rootDir, root);
  if (!fs2.existsSync(rootDir)) {
    r.error(fileRel, `tree_hash.root not found on disk: ${data.tree_hash.root}`);
    return;
  }
  const computed = computeTreeHash(rootDir);
  if (!computed) return;
  if (computed.value !== data.tree_hash.value || computed.file_count !== data.tree_hash.file_count) {
    r.error(
      fileRel,
      `tree_hash mismatch under ${data.tree_hash.root}: declared ${data.tree_hash.value.slice(0, 12)}\u2026 actual ${computed.value.slice(0, 12)}\u2026 (files: declared ${data.tree_hash.file_count}, actual ${computed.file_count}). Deploy MUST be blocked until 06b/06t re-emits the handoff.`
    );
  }
}
function validationEvidenceErrors(data) {
  const errors = [];
  const gate = data.validation_summary?.validate_gate;
  if (gate?.exit_code !== 0) errors.push("validate_gate must record an executed successful command (exit_code=0)");
  const command = gate?.command ?? "";
  if (data.iac_tool === "Bicep") {
    const isDeployValidate = /\baz\s+deployment\s+(sub|group|mg|tenant)\s+validate\b/.test(command);
    const isRgScopedBuild = data.entrypoint?.scope === "resourceGroup" && /\b(?:az\s+)?bicep\s+build\b/.test(command);
    if (!isDeployValidate && !isRgScopedBuild) {
      errors.push("Bicep validate_gate requires Azure deployment validate (or bicep build when entrypoint.scope is resourceGroup)");
    }
  }
  if (data.iac_tool === "Terraform" && !/\bterraform\s+(?:-chdir=\S+\s+)?(?:plan|validate)\b/.test(command)) {
    errors.push("Terraform validate_gate requires the scoped plan or validate command");
  }
  if ((data.governance_attestation?.l2_summary?.mismatched ?? 0) !== 0) errors.push("L2 mismatches block handoff");
  return errors;
}
function checkValidationVerdict(data, fileRel, r) {
  for (const error of validationEvidenceErrors(data)) r.error(fileRel, error);
  const verdict = data.validation_summary?.verdict;
  if (verdict !== "APPROVED") {
    r.error(
      fileRel,
      `validation_summary.verdict is "${verdict}" \u2014 deploy must be blocked until Step 5 re-runs validate-subagent.`
    );
  }
}
function checkL1mRefHash(data, fileRel, r, root = ROOT) {
  const ref = data.governance_attestation?.l1m_ref;
  if (!ref || !ref.sha256) return;
  const fileDir = path2.dirname(path2.join(root, fileRel));
  let refPath = path2.resolve(fileDir, ref.path);
  if (!fs2.existsSync(refPath)) refPath = resolveProjectFile(projectDirFromPath(fileDir), ref.path);
  assertRepositoryPath(refPath, root);
  if (!fs2.existsSync(refPath)) {
    r.error(
      fileRel,
      `governance_attestation.l1m_ref.path not found on disk: ${ref.path}. The L1m artifact is required for the governance attestation chain \u2014 re-run Step 4 to regenerate it before Step 5 handoff can be trusted.`
    );
    return;
  }
  const actual = sha256File(refPath);
  if (actual !== ref.sha256) {
    r.error(
      fileRel,
      `governance_attestation.l1m_ref.sha256 mismatch: declared ${ref.sha256.slice(0, 12)}\u2026 actual ${actual.slice(0, 12)}\u2026`
    );
  }
}
function checkEntrypointExists(data, fileRel, r, root = ROOT) {
  const ep = data.entrypoint?.path;
  if (!ep) return;
  const epPath = path2.resolve(root, ep);
  assertRepositoryPath(epPath, root);
  const relative = path2.relative(path2.resolve(root, data.tree_hash.root), epPath);
  if (relative === ".." || relative.startsWith(`..${path2.sep}`) || path2.isAbsolute(relative)) {
    r.error(fileRel, "entrypoint.path must be inside tree_hash.root");
  }
  if (!fs2.existsSync(epPath)) {
    r.error(fileRel, `entrypoint.path not found on disk: ${ep}`);
  } else if (fs2.lstatSync(epPath).isSymbolicLink() || !(["terraform-root", "terraform-module"].includes(data.entrypoint.kind) ? fs2.statSync(epPath).isDirectory() : fs2.statSync(epPath).isFile())) {
    r.error(fileRel, "entrypoint.path must be a regular Bicep file or Terraform root directory");
  }
}
function defaultGlobs() {
  return ["agent-output/*/05-iac-handoff.json", "agent-output/*/contracts/05-iac-handoff.json"];
}
function validateIacHandoffs({ root = ROOT, patterns = [], skipTreeHash = false, schema = null } = {}) {
  const workspaceRoot = path2.resolve(root);
  const r = new Reporter("IaC Handoff Validator");
  const validate = loadValidator(loadSchema("iac-handoff.schema.json", { schema }));
  const effectivePatterns = patterns.length > 0 ? patterns : defaultGlobs();
  let files = [];
  for (const pat of effectivePatterns) {
    const matched = globSync(pat, { cwd: workspaceRoot }).map((m) => path2.resolve(workspaceRoot, m));
    files = files.concat(matched);
  }
  files = [...new Set(files)];
  if (files.length === 0) {
    if (patterns.length) throw new Error(`Explicit target matched no files: ${patterns.join(", ")}`);
    return { ok: true, files: [], errors: 0, warnings: 0, reporter: r };
  }
  for (const filePath of files) {
    const fileRel = path2.relative(workspaceRoot, filePath);
    r.tick();
    let data;
    try {
      data = readJson(filePath);
    } catch (err) {
      r.error(fileRel, `Invalid JSON: ${err.message}`);
      continue;
    }
    if (!validate(data)) {
      for (const err of validate.errors) {
        r.error(fileRel, `${err.instancePath || "/"}: ${err.message}`);
      }
      continue;
    }
    checkValidationVerdict(data, fileRel, r);
    checkTreeHash(data, fileRel, r, skipTreeHash, workspaceRoot);
    checkL1mRefHash(data, fileRel, r, workspaceRoot);
    checkEntrypointExists(data, fileRel, r, workspaceRoot);
    r.ok(
      fileRel,
      `iac-handoff (tool=${data.iac_tool}, verdict=${data.validation_summary.verdict}, ${data.governance_attestation.rows.length} attestations)`
    );
  }
  return { ok: r.errors === 0, files, errors: r.errors, warnings: r.warnings, reporter: r };
}
function main(argv = process.argv.slice(2)) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      root: { type: "string" },
      "tree-hash": { type: "string" },
      "skip-tree-hash": { type: "boolean" },
      help: { type: "boolean" }
    }
  });
  if (values.help) {
    console.log("Usage: validate-iac-handoff.mjs [path-or-glob] [--root <dir>] [--skip-tree-hash] | --tree-hash <directory>");
    return;
  }
  if (values["tree-hash"]) {
    if (positionals.length || values["skip-tree-hash"]) throw new Error("Tree-hash mode cannot validate a handoff");
    const result2 = computeTreeHash(path2.resolve(values["tree-hash"]));
    if (!result2) throw new Error("Tree root does not exist");
    console.log(JSON.stringify(result2));
    return;
  }
  const result = validateIacHandoffs({
    root: values.root || ROOT,
    patterns: positionals,
    skipTreeHash: Boolean(values["skip-tree-hash"])
  });
  result.reporter.header();
  if (result.files.length === 0) {
    result.reporter.info("(no 05-iac-handoff.json files found)");
    result.reporter.summary();
    result.reporter.exitOnError("No IaC handoff files selected");
    return;
  }
  result.reporter.summary();
  result.reporter.exitOnError("IaC handoff validation passed");
}
if (isDirectCliInvocation("validate-iac-handoff.mjs", import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

export {
  resolveContainedPath,
  computeTreeHash,
  validateIacHandoffs
};
