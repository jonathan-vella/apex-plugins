#!/usr/bin/env node

// tools/scripts/record-review.mjs
import fs5 from "node:fs";
import path4 from "node:path";
import { createHash as createHash3, randomUUID } from "node:crypto";
import { isDeepStrictEqual as isDeepStrictEqual2 } from "node:util";
import { parseArgs as parseArgs2 } from "node:util";
import { fileURLToPath as fileURLToPath2 } from "node:url";

// tools/scripts/validate-challenger-findings.mjs
import fs4 from "node:fs";
import path3 from "node:path";
import { parseArgs } from "node:util";
import { createHash as createHash2 } from "node:crypto";
import { fileURLToPath } from "node:url";

// tools/scripts/_lib/review-compatibility.mjs
import fs3 from "node:fs";
import path2 from "node:path";
import { isDeepStrictEqual } from "node:util";
import { createHash } from "node:crypto";

// tools/scripts/_lib/project-paths.mjs
import fs2 from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto2 from "node:crypto";
import { spawnSync } from "node:child_process";

// tools/scripts/_lib/json.mjs
import fs from "node:fs";
import crypto from "node:crypto";
function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}
function canonicalJson(value) {
  return JSON.stringify(
    value,
    (_key, item) => item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : item
  );
}
function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

// tools/scripts/_lib/project-paths.mjs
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
var POLICY_FILE = /^(?:(?:04-(?:governance-constraints|policy-feasibility)|subscription-[1-9][0-9]*)\.json|assessment-step-(?:[1-9][0-9]*|3_5)\.(?:json|md))$/;
var PRIVATE_PROJECT = /^(?!\.{1,2}$)[A-Za-z0-9_.-]{1,100}$/;
var PRIVATE_POLICY_REFERENCE = /^apex-private-policy:\/\/([A-Za-z0-9_.-]{1,100})\/([a-f0-9]{32})\/((?:04-(?:governance-constraints|policy-feasibility)|subscription-[1-9][0-9]*)\.json|assessment-step-(?:[1-9][0-9]*|3_5)\.(?:json|md))$/;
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
        const hash = (value) => crypto2.createHash("sha256").update(canonicalJson(value)).digest("hex");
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
function isPrivatePolicyReference(value) {
  return typeof value === "string" && value.startsWith("apex-private-policy:");
}
function resolvePrivatePolicyReference(root, reference, expectedProject) {
  const match = typeof reference === "string" && PRIVATE_POLICY_REFERENCE.exec(reference);
  if (!match || !PRIVATE_PROJECT.test(match[1]) || expectedProject && match[1] !== expectedProject) {
    throw new Error("Invalid or differently scoped private policy reference");
  }
  const projectDir = path.join(root, "agent-output", match[1]);
  const context = privatePolicyContext(projectDir, match[3]);
  if (!context || context.reference !== match[2]) {
    throw new Error("Private policy reference does not match the current authorized scope");
  }
  return context.target;
}
function resolveDiscoverScript(root) {
  const pluginRoot = process.env.APEX_PLUGIN_ROOT || process.env.PLUGIN_ROOT;
  const candidates = [
    ...pluginRoot ? [
      path.join(pluginRoot, "server", "python", "discover.py"),
      path.join(pluginRoot, "skills", "apex-azure-governance-discovery", "scripts", "discover.py")
    ] : [],
    path.join(root, ".github", "skills", "apex-azure-governance-discovery", "scripts", "discover.py")
  ];
  return candidates.find((candidate) => fs2.existsSync(candidate)) ?? candidates[candidates.length - 1];
}
function requiredPrivateReviewInputs(root, project, artifactType, artifactPath) {
  if (!["architecture", "cost-estimate", "governance-constraints", "implementation-plan", "iac-code"].includes(
    artifactType
  )) {
    return [];
  }
  if (artifactPath) {
    const relative = path.relative(path.join(root, "agent-output"), path.resolve(root, artifactPath));
    if (!relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative)) {
      const artifactProject = relative.split(path.sep)[0];
      if (artifactProject !== project) throw new Error("Review project differs from its primary artifact scope");
    }
  }
  if (!PRIVATE_PROJECT.test(project)) throw new Error("Private policy review requires a valid project slug");
  const projectDir = path.join(root, "agent-output", project);
  const stateFile = resolveSessionStatePath(projectDir);
  if (!fs2.existsSync(stateFile)) return [];
  const state = readJson(stateFile);
  if (!state.decisions?.material_inputs?.azure_read_scope?.value?.scope_ref || state.decisions?.material_inputs?.policy_source?.value?.kind === "assumed-corp") {
    return [];
  }
  const context = privatePolicyContext(projectDir, "04-policy-feasibility.json");
  if (!context) throw new Error("Private policy review scope is no longer current");
  const binding = state.metadata?.policy_feasibility;
  const scopeHash = crypto2.createHash("sha256").update(canonicalJson(context.record)).digest("hex");
  if (!binding?.private || binding.read_scope !== scopeHash || !binding.snapshots || !Array.isArray(context.scope.subscription_ids) || !context.scope.subscription_ids.length || Object.keys(binding.snapshots).length !== context.scope.subscription_ids.length) {
    throw new Error("Private policy review requires current full-scope evidence binding");
  }
  const files = new Map([[binding.path, binding.sha256], ...Object.entries(binding.snapshots)]);
  if (artifactType === "governance-constraints") files.set("04-governance-constraints.json", null);
  return [...files].map(([filename, expectedHash]) => {
    const reference = `apex-private-policy://${project}/${context.reference}/${filename}`;
    const file = resolvePrivatePolicyReference(root, reference, project);
    if (artifactType === "governance-constraints" && filename === "04-governance-constraints.json") {
      const envelope = readJson(file);
      if (typeof envelope.subscription_id !== "string" || !context.scope.subscription_ids.some((id) => id.toLowerCase() === envelope.subscription_id.toLowerCase())) {
        throw new Error("Private governance rule evidence is differently scoped");
      }
      const pythonCmd = process.platform === "win32" ? "python" : "python3";
      const envelopeRg = envelope.discovery_metadata?.scope?.resource_group;
      const result = spawnSync(
        pythonCmd,
        [
          resolveDiscoverScript(root),
          "--project",
          project,
          "--subscription",
          envelope.subscription_id,
          ...typeof envelopeRg === "string" && envelopeRg.trim() ? ["--resource-group", envelopeRg] : [],
          "--out",
          file,
          "--validate-only",
          "--retain-rule-evidence"
        ],
        { cwd: root, encoding: "utf8", timeout: 3e4, shell: false, windowsHide: true }
      );
      if (result.error || result.status !== 0) {
        throw new Error("Private governance rule evidence is missing, changed or invalid; offline validation required");
      }
    }
    const actual = sha256File(file);
    if (expectedHash !== null && actual !== expectedHash) {
      throw new Error("Private policy review evidence changed; refresh its current binding");
    }
    return { path: reference, sha256: actual };
  });
}
function resolveProjectFile(projectDir, relOrName) {
  const pdir = projectDirFromPath(projectDir);
  let rel = String(relOrName);
  const aoPrefixMatch = rel.match(/(?:^|[\\/])agent-output[\\/][^\\/]+[\\/](.+)$/);
  if (aoPrefixMatch) rel = aoPrefixMatch[1];
  const direct = path.resolve(pdir, rel);
  if (fs2.existsSync(direct)) return direct;
  for (const prefix of [
    path.join(pdir, "_meta", "inputs", rel),
    path.join(pdir, "_meta", rel),
    path.join(pdir, "_meta", "scratch", rel),
    path.join(pdir, "_meta", "pricing", rel),
    path.join(pdir, "_meta", "previews", rel)
  ]) {
    if (fs2.existsSync(prefix)) return prefix;
  }
  const name = path.basename(rel);
  for (const sub of SEARCH_SUBDIRS) {
    const candidate = path.join(pdir, sub, name);
    if (fs2.existsSync(candidate)) return candidate;
  }
  const rootCandidate = path.join(pdir, name);
  if (fs2.existsSync(rootCandidate)) return rootCandidate;
  return direct;
}

// tools/scripts/_lib/review-compatibility.mjs
var GUIDANCE = ["checklists_sha", "protocol_sha", "reviewer_contract_sha", "reviewer_definition_sha"];
var snapshot = (cache) => Object.fromEntries(GUIDANCE.map((key) => [key, cache?.[key] ?? null]));
function reviewCompatibility(original, current, root = process.cwd()) {
  const registry = path2.join(root, "tools/registry/review-contract.json");
  const policy = fs3.existsSync(registry) ? JSON.parse(fs3.readFileSync(registry, "utf8")) : null;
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
  const registry = path2.join(root, "tools/registry/review-contract.json");
  if (!fs3.existsSync(registry)) return false;
  try {
    const policy = JSON.parse(fs3.readFileSync(registry, "utf8"));
    const entries = policy?.supporting_input_compatibility;
    if (!Array.isArray(entries)) return false;
    return entries.some(
      (entry) => entry.path === inputPath && entry.from_sha256 === recordedSha && entry.to_sha256 === actualSha && typeof entry.rationale === "string" && entry.rationale.trim().length > 0
    );
  } catch {
    return false;
  }
}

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

// node_modules/js-yaml/dist/js-yaml.mjs
var NOT_RESOLVED = /* @__PURE__ */ Symbol("NOT_RESOLVED");
function defineScalarTag(tagName, options) {
  return {
    tagName,
    nodeKind: "scalar",
    implicit: options.implicit ?? false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    implicitFirstChars: options.implicitFirstChars ?? null,
    resolve: options.resolve,
    identify: options.identify,
    represent: options.represent ?? ((data) => String(data)),
    representTagName: options.representTagName ?? (() => tagName)
  };
}
function defineSequenceTag(tagName, options) {
  const carrierIsResult = options.finalize === void 0;
  return {
    tagName,
    nodeKind: "sequence",
    implicit: false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    create: options.create,
    addItem: options.addItem,
    finalize: options.finalize ?? ((carrier) => carrier),
    carrierIsResult,
    identify: options.identify,
    represent: options.represent ?? ((data) => data),
    representTagName: options.representTagName ?? (() => tagName)
  };
}
function defineMappingTag(tagName, options) {
  const carrierIsResult = options.finalize === void 0;
  return {
    tagName,
    nodeKind: "mapping",
    implicit: false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    create: options.create,
    addPair: options.addPair,
    has: options.has,
    keys: options.keys,
    get: options.get,
    finalize: options.finalize ?? ((carrier) => carrier),
    carrierIsResult,
    identify: options.identify,
    represent: options.represent ?? ((data) => data),
    representTagName: options.representTagName ?? (() => tagName)
  };
}
var strTag = defineScalarTag("tag:yaml.org,2002:str", {
  resolve: (source) => source,
  identify: (data) => typeof data === "string"
});
var NULL_VALUES$1 = [
  "",
  "~",
  "null",
  "Null",
  "NULL"
];
var nullCoreTag = defineScalarTag("tag:yaml.org,2002:null", {
  implicit: true,
  implicitFirstChars: [
    "",
    "~",
    "n",
    "N"
  ],
  resolve: (source) => {
    if (NULL_VALUES$1.indexOf(source) !== -1) return null;
    return NOT_RESOLVED;
  },
  identify: (object2) => object2 === null,
  represent: () => "null"
});
var nullJsonTag = defineScalarTag("tag:yaml.org,2002:null", {
  implicit: true,
  implicitFirstChars: ["n"],
  resolve: (source, isExplicit) => {
    if (source === "null" || isExplicit && source === "") return null;
    return NOT_RESOLVED;
  },
  identify: (object2) => object2 === null,
  represent: () => "null"
});
var NULL_VALUES = [
  "",
  "~",
  "null",
  "Null",
  "NULL"
];
var nullYaml11Tag = defineScalarTag("tag:yaml.org,2002:null", {
  implicit: true,
  implicitFirstChars: [
    "",
    "~",
    "n",
    "N"
  ],
  resolve: (source) => {
    if (NULL_VALUES.indexOf(source) !== -1) return null;
    return NOT_RESOLVED;
  },
  identify: (object2) => object2 === null,
  represent: () => "null"
});
var TRUE_VALUES$2 = [
  "true",
  "True",
  "TRUE"
];
var FALSE_VALUES$2 = [
  "false",
  "False",
  "FALSE"
];
var boolCoreTag = defineScalarTag("tag:yaml.org,2002:bool", {
  implicit: true,
  implicitFirstChars: [
    "t",
    "T",
    "f",
    "F"
  ],
  resolve: (source) => {
    if (TRUE_VALUES$2.indexOf(source) !== -1) return true;
    if (FALSE_VALUES$2.indexOf(source) !== -1) return false;
    return NOT_RESOLVED;
  },
  identify: (object2) => Object.prototype.toString.call(object2) === "[object Boolean]",
  represent: (object2) => object2 ? "true" : "false"
});
var TRUE_VALUES$1 = ["true"];
var FALSE_VALUES$1 = ["false"];
var boolJsonTag = defineScalarTag("tag:yaml.org,2002:bool", {
  implicit: true,
  implicitFirstChars: ["t", "f"],
  resolve: (source) => {
    if (TRUE_VALUES$1.indexOf(source) !== -1) return true;
    if (FALSE_VALUES$1.indexOf(source) !== -1) return false;
    return NOT_RESOLVED;
  },
  identify: (object2) => Object.prototype.toString.call(object2) === "[object Boolean]",
  represent: (object2) => object2 ? "true" : "false"
});
var TRUE_VALUES = [
  "true",
  "True",
  "TRUE",
  "y",
  "Y",
  "yes",
  "Yes",
  "YES",
  "on",
  "On",
  "ON"
];
var FALSE_VALUES = [
  "false",
  "False",
  "FALSE",
  "n",
  "N",
  "no",
  "No",
  "NO",
  "off",
  "Off",
  "OFF"
];
var boolYaml11Tag = defineScalarTag("tag:yaml.org,2002:bool", {
  implicit: true,
  implicitFirstChars: [
    "y",
    "Y",
    "n",
    "N",
    "t",
    "T",
    "f",
    "F",
    "o",
    "O"
  ],
  resolve: (source) => {
    if (TRUE_VALUES.indexOf(source) !== -1) return true;
    if (FALSE_VALUES.indexOf(source) !== -1) return false;
    return NOT_RESOLVED;
  },
  identify: (object2) => Object.prototype.toString.call(object2) === "[object Boolean]",
  represent: (object2) => object2 ? "true" : "false"
});
var YAML_INTEGER_IMPLICIT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
var YAML_INTEGER_EXPLICIT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
function parseYamlInteger$2(source) {
  let value = source;
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-") sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b")) return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0o")) return sign * parseInt(value.slice(2), 8);
  if (value.startsWith("0x")) return sign * parseInt(value.slice(2), 16);
  return sign * parseInt(value, 10);
}
function resolveYamlInteger$2(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_INTEGER_EXPLICIT_PATTERN$1.test(source)) return NOT_RESOLVED;
  } else if (!YAML_INTEGER_IMPLICIT_PATTERN$1.test(source)) return NOT_RESOLVED;
  const result = parseYamlInteger$2(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
var intCoreTag = defineScalarTag("tag:yaml.org,2002:int", {
  implicit: true,
  implicitFirstChars: [
    "-",
    "+",
    ..."0123456789"
  ],
  resolve: resolveYamlInteger$2,
  identify: (object2) => Number.isInteger(object2) && !Object.is(object2, -0) && object2.toString(10).indexOf("e") < 0,
  represent: (object2) => object2.toString(10)
});
var YAML_INTEGER_IMPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^-?(?:0|[1-9][0-9]*)$");
var YAML_INTEGER_EXPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
function parseYamlInteger$1(source) {
  let value = source;
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-") sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b")) return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0o")) return sign * parseInt(value.slice(2), 8);
  if (value.startsWith("0x")) return sign * parseInt(value.slice(2), 16);
  return sign * parseInt(value, 10);
}
function resolveYamlInteger$1(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_INTEGER_EXPLICIT_PATTERN.test(source)) return NOT_RESOLVED;
  } else if (!YAML_INTEGER_IMPLICIT_PATTERN.test(source)) return NOT_RESOLVED;
  const result = parseYamlInteger$1(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
var intJsonTag = defineScalarTag("tag:yaml.org,2002:int", {
  implicit: true,
  implicitFirstChars: ["-", ..."0123456789"],
  resolve: resolveYamlInteger$1,
  identify: (object2) => Number.isInteger(object2) && !Object.is(object2, -0) && object2.toString(10).indexOf("e") < 0,
  represent: (object2) => object2.toString(10)
});
var YAML_INTEGER_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?0x[0-9a-fA-F_]+|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+|[-+]?(?:0|[1-9][0-9_]*))$");
function parseYamlInteger(source) {
  let value = source.replace(/_/g, "");
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-") sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b")) return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0x")) return sign * parseInt(value.slice(2), 16);
  if (value.includes(":")) {
    let result = 0;
    for (const part of value.split(":")) result = result * 60 + Number(part);
    return sign * result;
  }
  if (value !== "0" && value[0] === "0") return sign * parseInt(value, 8);
  return sign * parseInt(value, 10);
}
function resolveYamlInteger(source) {
  if (!YAML_INTEGER_PATTERN.test(source)) return NOT_RESOLVED;
  const result = parseYamlInteger(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
var intYaml11Tag = defineScalarTag("tag:yaml.org,2002:int", {
  implicit: true,
  implicitFirstChars: [
    "-",
    "+",
    ..."0123456789"
  ],
  resolve: resolveYamlInteger,
  identify: (object2) => Number.isInteger(object2) && !Object.is(object2, -0) && object2.toString(10).indexOf("e") < 0,
  represent: (object2) => object2.toString(10)
});
var YAML_FLOAT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
var YAML_FLOAT_SPECIAL_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
function resolveYamlFloat$2(source) {
  if (!YAML_FLOAT_PATTERN$1.test(source)) return NOT_RESOLVED;
  let value = source.toLowerCase();
  const sign = value[0] === "-" ? -1 : 1;
  if ("+-".includes(value[0])) value = value.slice(1);
  if (value === ".inf") return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  if (value === ".nan") return NaN;
  const result = sign * parseFloat(value);
  if (Number.isFinite(result) || YAML_FLOAT_SPECIAL_PATTERN$1.test(source)) return result;
  return NOT_RESOLVED;
}
function representYamlFloat$2(object2) {
  if (isNaN(object2)) return ".nan";
  if (object2 === Number.POSITIVE_INFINITY) return ".inf";
  if (object2 === Number.NEGATIVE_INFINITY) return "-.inf";
  if (Object.is(object2, -0)) return "-0.0";
  const result = object2.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
var floatCoreTag = defineScalarTag("tag:yaml.org,2002:float", {
  implicit: true,
  implicitFirstChars: [
    "-",
    "+",
    ".",
    ..."0123456789"
  ],
  resolve: resolveYamlFloat$2,
  identify: (object2) => typeof object2 === "number" && (!Number.isInteger(object2) || Object.is(object2, -0) || object2.toString(10).indexOf("e") >= 0),
  represent: representYamlFloat$2
});
var YAML_FLOAT_IMPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$");
var YAML_FLOAT_EXPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
function resolveYamlFloat$1(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_FLOAT_EXPLICIT_PATTERN.test(source)) return NOT_RESOLVED;
    let value = source.toLowerCase();
    const sign = value[0] === "-" ? -1 : 1;
    if ("+-".includes(value[0])) value = value.slice(1);
    if (value === ".inf") return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    if (value === ".nan") return NaN;
    const result2 = sign * parseFloat(value);
    return Number.isFinite(result2) ? result2 : NOT_RESOLVED;
  }
  if (!YAML_FLOAT_IMPLICIT_PATTERN.test(source)) return NOT_RESOLVED;
  const result = Number(source);
  if (Number.isFinite(result)) return result;
  return NOT_RESOLVED;
}
function representYamlFloat$1(object2) {
  if (isNaN(object2)) return ".nan";
  if (object2 === Number.POSITIVE_INFINITY) return ".inf";
  if (object2 === Number.NEGATIVE_INFINITY) return "-.inf";
  if (Object.is(object2, -0)) return "-0.0";
  const result = object2.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
var floatJsonTag = defineScalarTag("tag:yaml.org,2002:float", {
  implicit: true,
  implicitFirstChars: ["-", ..."0123456789"],
  resolve: resolveYamlFloat$1,
  identify: (object2) => typeof object2 === "number" && (!Number.isInteger(object2) || Object.is(object2, -0) || object2.toString(10).indexOf("e") >= 0),
  represent: representYamlFloat$1
});
var YAML_FLOAT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?(?:(?:[0-9][0-9_]*)?\\.[0-9_]*)(?:[eE][-+][0-9]+)?|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\\.[0-9_]*|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
var YAML_FLOAT_SPECIAL_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
function resolveYamlFloat(source) {
  if (!YAML_FLOAT_PATTERN.test(source)) return NOT_RESOLVED;
  let value = source.toLowerCase().replace(/_/g, "");
  const sign = value[0] === "-" ? -1 : 1;
  if ("+-".includes(value[0])) value = value.slice(1);
  if (value === ".inf") return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  if (value === ".nan") return NaN;
  let result = 0;
  if (value.includes(":")) {
    for (const part of value.split(":")) result = result * 60 + Number(part);
    result *= sign;
  } else result = sign * parseFloat(value);
  if (Number.isFinite(result) || YAML_FLOAT_SPECIAL_PATTERN.test(source)) return result;
  return NOT_RESOLVED;
}
function representYamlFloat(object2) {
  if (isNaN(object2)) return ".nan";
  if (object2 === Number.POSITIVE_INFINITY) return ".inf";
  if (object2 === Number.NEGATIVE_INFINITY) return "-.inf";
  if (Object.is(object2, -0)) return "-0.0";
  const result = object2.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
var floatYaml11Tag = defineScalarTag("tag:yaml.org,2002:float", {
  implicit: true,
  implicitFirstChars: [
    "-",
    "+",
    ".",
    ..."0123456789"
  ],
  resolve: resolveYamlFloat,
  identify: (object2) => typeof object2 === "number" && (!Number.isInteger(object2) || Object.is(object2, -0) || object2.toString(10).indexOf("e") >= 0),
  represent: representYamlFloat
});
var mergeTag = defineScalarTag("tag:yaml.org,2002:merge", {
  implicit: true,
  implicitFirstChars: ["<"],
  resolve: (source, isExplicit) => {
    if (source === "<<" || isExplicit && source === "") return "<<";
    return NOT_RESOLVED;
  },
  identify: () => false
});
var BASE64_PATTERN = /^[A-Za-z0-9+/]*={0,2}$/;
function resolveYamlBinary(source) {
  const input = source.replace(/\s/g, "");
  if (input.length % 4 !== 0 || !BASE64_PATTERN.test(input)) return NOT_RESOLVED;
  const binary = atob(input);
  const result = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) result[index] = binary.charCodeAt(index);
  return result;
}
function representYamlBinary(object2) {
  let binary = "";
  for (let index = 0; index < object2.length; index++) binary += String.fromCharCode(object2[index]);
  return btoa(binary);
}
var binaryTag = defineScalarTag("tag:yaml.org,2002:binary", {
  resolve: resolveYamlBinary,
  identify: (object2) => Object.prototype.toString.call(object2) === "[object Uint8Array]",
  represent: representYamlBinary
});
var YAML_DATE_REGEXP = /* @__PURE__ */ new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$");
var YAML_TIMESTAMP_REGEXP = /* @__PURE__ */ new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$");
function makeUtcDate(year, month, day, hour = 0, minute = 0, second = 0, fraction = 0) {
  const date = new Date(Date.UTC(year, month, day, hour, minute, second, fraction));
  date.setUTCFullYear(year, month, day);
  return date;
}
function resolveYamlTimestamp(source) {
  let match = YAML_DATE_REGEXP.exec(source);
  if (match === null) match = YAML_TIMESTAMP_REGEXP.exec(source);
  if (match === null) return NOT_RESOLVED;
  const year = +match[1];
  const month = +match[2] - 1;
  const day = +match[3];
  if (!match[4]) {
    const date2 = makeUtcDate(year, month, day);
    if (date2.getUTCFullYear() !== year || date2.getUTCMonth() !== month || date2.getUTCDate() !== day) return NOT_RESOLVED;
    return date2;
  }
  const hour = +match[4];
  const minute = +match[5];
  const second = +match[6];
  let fraction = 0;
  if (hour > 23 || minute > 59 || second > 59) return NOT_RESOLVED;
  if (match[7]) {
    let value = match[7].slice(0, 3);
    while (value.length < 3) value += "0";
    fraction = +value;
  }
  const date = makeUtcDate(year, month, day, hour, minute, second, fraction);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return NOT_RESOLVED;
  if (match[9]) {
    const offsetHour = +match[10];
    const offsetMinute = +(match[11] || 0);
    if (offsetHour > 23 || offsetMinute > 59) return NOT_RESOLVED;
    const offset = (offsetHour * 60 + offsetMinute) * 6e4;
    date.setTime(date.getTime() - (match[9] === "-" ? -offset : offset));
  }
  return date;
}
var timestampTag = defineScalarTag("tag:yaml.org,2002:timestamp", {
  implicit: true,
  implicitFirstChars: [..."0123456789"],
  resolve: resolveYamlTimestamp,
  identify: (object2) => object2 instanceof Date,
  represent: (object2) => object2.toISOString()
});
var seqTag = defineSequenceTag("tag:yaml.org,2002:seq", {
  create: () => [],
  addItem: (container, item) => {
    container.push(item);
  },
  identify: Array.isArray
});
function isPlainObject(data) {
  if (data === null || typeof data !== "object" || Array.isArray(data)) return false;
  const prototype = Object.getPrototypeOf(data);
  return prototype === null || prototype === Object.prototype;
}
function pick(object2, keys) {
  const result = {};
  for (const key of keys) if (object2[key] !== void 0) result[key] = object2[key];
  return result;
}
var omapTag = defineSequenceTag("tag:yaml.org,2002:omap", {
  create: () => ({
    list: [],
    seen: /* @__PURE__ */ new Set()
  }),
  addItem: (carrier, item) => {
    let key;
    if (item instanceof Map) {
      if (item.size !== 1) return "cannot resolve an ordered map item";
      key = item.keys().next().value;
    } else if (isPlainObject(item)) {
      const itemKeys = Object.keys(item);
      if (itemKeys.length !== 1) return "cannot resolve an ordered map item";
      key = itemKeys[0];
    } else return "cannot resolve an ordered map item";
    if (carrier.seen.has(key)) return "duplicate key in ordered map";
    carrier.seen.add(key);
    carrier.list.push(item);
    return "";
  },
  finalize: (carrier) => carrier.list,
  identify: () => false
});
var pairsTag = defineSequenceTag("tag:yaml.org,2002:pairs", {
  create: () => [],
  addItem: (container, item) => {
    if (item instanceof Map) {
      if (item.size !== 1) return "cannot resolve a pairs item";
      container.push(item.entries().next().value);
      return "";
    }
    if (Object.prototype.toString.call(item) !== "[object Object]") return "cannot resolve a pairs item";
    const object2 = item;
    const keys = Object.keys(object2);
    if (keys.length !== 1) return "cannot resolve a pairs item";
    container.push([keys[0], object2[keys[0]]]);
    return "";
  },
  identify: () => false
});
var mapTag = defineMappingTag("tag:yaml.org,2002:map", {
  create: () => ({}),
  identify: isPlainObject,
  represent: (o) => {
    const map = /* @__PURE__ */ new Map();
    for (const key of Object.keys(o)) map.set(key, o[key]);
    return map;
  },
  addPair: (container, key, value) => {
    if (key !== null && typeof key === "object") return "object-based map does not support complex keys";
    const normalizedKey = String(key);
    if (normalizedKey === "__proto__") Object.defineProperty(container, normalizedKey, {
      value,
      enumerable: true,
      configurable: true,
      writable: true
    });
    else container[normalizedKey] = value;
    return "";
  },
  has: (container, key) => {
    if (key !== null && typeof key === "object") return false;
    return Object.prototype.hasOwnProperty.call(container, String(key));
  },
  keys: (container) => Object.keys(container),
  get: (container, key) => {
    const normalizedKey = String(key);
    if (!Object.prototype.hasOwnProperty.call(container, normalizedKey)) return null;
    return container[normalizedKey];
  }
});
var setTag = defineMappingTag("tag:yaml.org,2002:set", {
  create: () => /* @__PURE__ */ new Set(),
  identify: (data) => data instanceof Set,
  represent: (data) => {
    const map = /* @__PURE__ */ new Map();
    for (const key of data) map.set(key, null);
    return map;
  },
  addPair: (container, key, value) => {
    if (value !== null) return "cannot resolve a set item";
    container.add(key);
    return "";
  },
  has: (container, key) => container.has(key),
  keys: (container) => container.keys(),
  get: () => null
});
function createTagDefinitionMap() {
  return {
    scalar: /* @__PURE__ */ Object.create(null),
    sequence: /* @__PURE__ */ Object.create(null),
    mapping: /* @__PURE__ */ Object.create(null)
  };
}
function createTagDefinitionListMap() {
  return {
    scalar: [],
    sequence: [],
    mapping: []
  };
}
function compileTags(tags) {
  const result = [];
  for (const tag of tags) {
    let index = result.length;
    for (let previousIndex = 0; previousIndex < result.length; previousIndex++) {
      const previous = result[previousIndex];
      if (previous.nodeKind === tag.nodeKind && previous.tagName === tag.tagName && previous.matchByTagPrefix === tag.matchByTagPrefix) {
        index = previousIndex;
        break;
      }
    }
    result[index] = tag;
  }
  return result;
}
var Schema = class Schema2 {
  tags;
  /** @internal */
  implicitScalarTags;
  /**
  * Dispatch implicit scalar resolvers by `source.charAt(0)`. Each bucket holds
  * the resolvers that may match that key, in schema order; a key absent from
  * the map uses
  * {@link Schema.implicitScalarAnyFirstChar}
  * (resolvers that declared no first-char constraint, so they apply to any
  * first character).
  */
  implicitScalarByFirstChar;
  implicitScalarAnyFirstChar;
  /**
  * The default scalar tag (`!!str`), resolved once so the composer's fallback
  * for unresolved plain scalars avoids a keyed lookup per scalar.
  *
  * @internal
  */
  defaultScalarTag;
  /**
  * The default container tags (`!!seq` / `!!map`), used by the dumper: when a
  * value is identified by its default tag, the tag is implicit and not
  * printed. Undefined if the schema does not define them (then such values
  * can't be dumped).
  *
  * @internal
  */
  defaultSequenceTag;
  /** @internal */
  defaultMappingTag;
  exact;
  prefix;
  constructor(tags) {
    const compiledTags = compileTags(tags);
    const implicitScalarTags = [];
    const exact = createTagDefinitionMap();
    const prefix = createTagDefinitionListMap();
    for (const tag of compiledTags) {
      if (tag.nodeKind === "scalar" && tag.implicit) {
        if (tag.matchByTagPrefix) throw new Error("Implicit scalar tags cannot match by tag prefix");
        implicitScalarTags.push(tag);
      }
      switch (tag.nodeKind) {
        case "scalar":
          if (tag.matchByTagPrefix) prefix.scalar.push(tag);
          else exact.scalar[tag.tagName] = tag;
          break;
        case "sequence":
          if (tag.matchByTagPrefix) prefix.sequence.push(tag);
          else exact.sequence[tag.tagName] = tag;
          break;
        case "mapping":
          if (tag.matchByTagPrefix) prefix.mapping.push(tag);
          else exact.mapping[tag.tagName] = tag;
      }
    }
    const implicitScalarAnyFirstChar = implicitScalarTags.filter((tag) => tag.implicitFirstChars === null);
    const keys = /* @__PURE__ */ new Set();
    for (const tag of implicitScalarTags) if (tag.implicitFirstChars !== null) for (const key of tag.implicitFirstChars) keys.add(key);
    const implicitScalarByFirstChar = /* @__PURE__ */ new Map();
    for (const key of keys) implicitScalarByFirstChar.set(key, implicitScalarTags.filter((tag) => tag.implicitFirstChars === null || tag.implicitFirstChars.indexOf(key) !== -1));
    const defaultScalarTag = exact.scalar["tag:yaml.org,2002:str"];
    if (!defaultScalarTag) throw new Error("schema does not define the default scalar tag (tag:yaml.org,2002:str)");
    this.tags = compiledTags;
    this.implicitScalarTags = implicitScalarTags;
    this.implicitScalarByFirstChar = implicitScalarByFirstChar;
    this.implicitScalarAnyFirstChar = implicitScalarAnyFirstChar;
    this.defaultScalarTag = defaultScalarTag;
    this.defaultSequenceTag = exact.sequence["tag:yaml.org,2002:seq"];
    this.defaultMappingTag = exact.mapping["tag:yaml.org,2002:map"];
    this.exact = exact;
    this.prefix = prefix;
  }
  /** @internal */
  lookupScalarTag(tagName) {
    const exactTag = this.exact.scalar[tagName];
    if (exactTag) return exactTag;
    for (const tag of this.prefix.scalar) if (tagName.startsWith(tag.tagName)) return tag;
  }
  /** @internal */
  lookupSequenceTag(tagName) {
    const exactTag = this.exact.sequence[tagName];
    if (exactTag) return exactTag;
    for (const tag of this.prefix.sequence) if (tagName.startsWith(tag.tagName)) return tag;
  }
  /** @internal */
  lookupMappingTag(tagName) {
    const exactTag = this.exact.mapping[tagName];
    if (exactTag) return exactTag;
    for (const tag of this.prefix.mapping) if (tagName.startsWith(tag.tagName)) return tag;
  }
  /** @internal */
  resolveImplicitScalarTag(source) {
    const candidates = this.implicitScalarByFirstChar.get(source.charAt(0)) ?? this.implicitScalarAnyFirstChar;
    for (const tag2 of candidates) {
      const value = tag2.resolve(source, false, tag2.tagName);
      if (value !== NOT_RESOLVED) return {
        value,
        tag: tag2
      };
    }
    const tag = this.defaultScalarTag;
    return {
      value: tag.resolve(source, false, tag.tagName),
      tag
    };
  }
  /**
  * Creates a new schema with the specified tags added. If a tag already
  * exists, it is replaced by the specified tag.
  *
  * @example
  *
  * ```javascript
  * import { CORE_SCHEMA, mergeTag, realMapTag } from 'js-yaml'
  *
  * const schema = CORE_SCHEMA.withTags(mergeTag, realMapTag)
  * ```
  */
  withTags(...tags) {
    let flatTags = [];
    for (const tag of tags) flatTags = flatTags.concat(tag);
    return new Schema2([...this.tags, ...flatTags]);
  }
};
var FAILSAFE_SCHEMA = new Schema([
  strTag,
  seqTag,
  mapTag
]);
var JSON_SCHEMA = new Schema([
  ...FAILSAFE_SCHEMA.tags,
  nullJsonTag,
  boolJsonTag,
  intJsonTag,
  floatJsonTag
]);
var CORE_SCHEMA = new Schema([
  ...FAILSAFE_SCHEMA.tags,
  nullCoreTag,
  boolCoreTag,
  intCoreTag,
  floatCoreTag
]);
var YAML11_SCHEMA = new Schema([
  ...FAILSAFE_SCHEMA.tags,
  nullYaml11Tag,
  boolYaml11Tag,
  intYaml11Tag,
  floatYaml11Tag,
  timestampTag,
  mergeTag,
  binaryTag,
  omapTag,
  pairsTag,
  setTag
]);
var DUMP_SCHEMA = YAML11_SCHEMA.withTags({
  ...intYaml11Tag,
  resolve: (source, isExplicit, tagName) => {
    const result = intYaml11Tag.resolve(source, isExplicit, tagName);
    return result === NOT_RESOLVED ? intCoreTag.resolve(source, isExplicit, tagName) : result;
  }
}, {
  ...floatYaml11Tag,
  resolve: (source, isExplicit, tagName) => {
    const result = floatYaml11Tag.resolve(source, isExplicit, tagName);
    return result === NOT_RESOLVED ? floatCoreTag.resolve(source, isExplicit, tagName) : result;
  }
});
var realMapTag = defineMappingTag("tag:yaml.org,2002:map", {
  create: () => /* @__PURE__ */ new Map(),
  addPair: (container, key, value) => {
    container.set(key, value);
    return "";
  },
  has: (container, key) => container.has(key),
  keys: (container) => container.keys(),
  get: (container, key) => container.get(key),
  identify: (data) => data instanceof Map || isPlainObject(data),
  represent: (data) => {
    if (data instanceof Map) return data;
    const map = /* @__PURE__ */ new Map();
    const obj = data;
    for (const key of Object.keys(obj)) map.set(key, obj[key]);
    return map;
  }
});
function normalizeKey(key) {
  if (Array.isArray(key)) {
    const array = Array.prototype.slice.call(key);
    for (let index = 0; index < array.length; index++) {
      if (Array.isArray(array[index])) return null;
      if (typeof array[index] === "object" && Object.prototype.toString.call(array[index]) === "[object Object]") array[index] = "[object Object]";
    }
    return String(array);
  }
  if (typeof key === "object" && Object.prototype.toString.call(key) === "[object Object]") return "[object Object]";
  return String(key);
}
var legacyMapTag = defineMappingTag("tag:yaml.org,2002:map", {
  create: () => ({}),
  identify: isPlainObject,
  represent: (o) => {
    const map = /* @__PURE__ */ new Map();
    for (const key of Object.keys(o)) map.set(key, o[key]);
    return map;
  },
  addPair: (container, key, value) => {
    const normalizedKey = normalizeKey(key);
    if (normalizedKey === null) return "nested arrays are not supported inside keys";
    if (normalizedKey === "__proto__") Object.defineProperty(container, normalizedKey, {
      value,
      enumerable: true,
      configurable: true,
      writable: true
    });
    else container[normalizedKey] = value;
    return "";
  },
  has: (container, key) => {
    const normalizedKey = normalizeKey(key);
    return normalizedKey !== null && Object.prototype.hasOwnProperty.call(container, normalizedKey);
  },
  keys: (container) => Object.keys(container),
  get: (container, key) => {
    const normalizedKey = String(key);
    if (!Object.prototype.hasOwnProperty.call(container, normalizedKey)) return null;
    return container[normalizedKey];
  }
});
var DEFAULT_SNIPPET_OPTIONS = {
  maxLength: 79,
  indent: 1,
  linesBefore: 3,
  linesAfter: 2
};
function getLine(buffer, lineStart, lineEnd, position, maxLineLength) {
  let head = "";
  let tail = "";
  const maxHalfLength = Math.floor(maxLineLength / 2) - 1;
  if (position - lineStart > maxHalfLength) {
    head = " ... ";
    lineStart = position - maxHalfLength + head.length;
  }
  if (lineEnd - position > maxHalfLength) {
    tail = " ...";
    lineEnd = position + maxHalfLength - tail.length;
  }
  return {
    str: head + buffer.slice(lineStart, lineEnd).replace(/\t/g, "\u2192") + tail,
    pos: position - lineStart + head.length
  };
}
function padStart(string, max) {
  return " ".repeat(Math.max(max - string.length, 0)) + string;
}
function makeSnippet(mark, options) {
  if (!mark.buffer) return null;
  const opts = {
    ...DEFAULT_SNIPPET_OPTIONS,
    ...options
  };
  const re = /\r?\n|\r|\0/g;
  const lineStarts = [0];
  const lineEnds = [];
  let match;
  let foundLineNo = -1;
  while (match = re.exec(mark.buffer)) {
    lineEnds.push(match.index);
    lineStarts.push(match.index + match[0].length);
    if (mark.position <= match.index && foundLineNo < 0) foundLineNo = lineStarts.length - 2;
  }
  if (foundLineNo < 0) foundLineNo = lineStarts.length - 1;
  let result = "";
  const lineNoLength = Math.min(mark.line + opts.linesAfter, lineEnds.length).toString().length;
  const maxLineLength = opts.maxLength - (opts.indent + lineNoLength + 3);
  for (let i = 1; i <= opts.linesBefore; i++) {
    if (foundLineNo - i < 0) break;
    const line2 = getLine(mark.buffer, lineStarts[foundLineNo - i], lineEnds[foundLineNo - i], mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo - i]), maxLineLength);
    result = `${" ".repeat(opts.indent)}${padStart((mark.line - i + 1).toString(), lineNoLength)} | ${line2.str}
${result}`;
  }
  const line = getLine(mark.buffer, lineStarts[foundLineNo], lineEnds[foundLineNo], mark.position, maxLineLength);
  result += `${" ".repeat(opts.indent)}${padStart((mark.line + 1).toString(), lineNoLength)} | ${line.str}
`;
  result += `${"-".repeat(opts.indent + lineNoLength + 3 + line.pos)}^
`;
  for (let i = 1; i <= opts.linesAfter; i++) {
    if (foundLineNo + i >= lineEnds.length) break;
    const line2 = getLine(mark.buffer, lineStarts[foundLineNo + i], lineEnds[foundLineNo + i], mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo + i]), maxLineLength);
    result += `${" ".repeat(opts.indent)}${padStart((mark.line + i + 1).toString(), lineNoLength)} | ${line2.str}
`;
  }
  return result.replace(/\n$/, "");
}
function formatError(exception, compact) {
  let where = "";
  if (!exception.mark) return exception.reason;
  if (exception.mark.name) where += `in "${exception.mark.name}" `;
  where += `(${exception.mark.line + 1}:${exception.mark.column + 1})`;
  if (!compact && exception.mark.snippet) where += `

${exception.mark.snippet}`;
  return `${exception.reason} ${where}`;
}
var YAMLException = class YAMLException2 extends Error {
  reason;
  mark;
  /**
  * Optional `mark` contains source snippet data. Usually, use
  * {@link YAMLException.throwAt} instead of passing it directly.
  */
  constructor(reason, mark) {
    super();
    this.name = "YAMLException";
    this.reason = reason;
    this.mark = mark;
    this.message = formatError(this, false);
    if (Error.captureStackTrace) Error.captureStackTrace(this, this.constructor);
  }
  /**
  * Returns the formatted error, omitting the source snippet in compact mode.
  */
  toString(compact) {
    return `${this.name}: ${formatError(this, compact)}`;
  }
  /**
  * Builds a YAMLException with a source snippet and throws it. `source` is
  * the raw input text; `position` is an offset into it.
  */
  static throwAt(source, position, message, filename = "") {
    let line = 0;
    let lineStart = 0;
    for (let index = 0; index < position; index++) {
      const ch = source.charCodeAt(index);
      if (ch === 10) {
        line++;
        lineStart = index + 1;
      } else if (ch === 13) {
        line++;
        if (source.charCodeAt(index + 1) === 10) index++;
        lineStart = index + 1;
      }
    }
    const mark = {
      name: filename,
      buffer: source,
      position,
      line,
      column: position - lineStart
    };
    mark.snippet = makeSnippet(mark);
    throw new YAMLException2(message, mark);
  }
};
var EVENT_ID = {
  DOCUMENT: 1,
  SEQUENCE: 2,
  MAPPING: 3,
  SCALAR: 4,
  ALIAS: 5,
  POP: 6
};
var SCALAR_STYLE = {
  PLAIN: 1,
  SINGLE_QUOTED: 2,
  DOUBLE_QUOTED: 3,
  LITERAL_BLOCK: 4,
  FOLDED_BLOCK: 5
};
var COLLECTION_STYLE = {
  BLOCK: 1,
  FLOW: 2
};
var CHOMPING_MODE = {
  CLIP: 1,
  STRIP: 2,
  KEEP: 3
};
var NO_RANGE$3 = -1;
function simpleEscapeSequence(c) {
  switch (c) {
    case 48:
      return "\0";
    case 97:
      return "\x07";
    case 98:
      return "\b";
    case 116:
      return "	";
    case 9:
      return "	";
    case 110:
      return "\n";
    case 118:
      return "\v";
    case 102:
      return "\f";
    case 114:
      return "\r";
    case 101:
      return "\x1B";
    case 32:
      return " ";
    case 34:
      return '"';
    case 47:
      return "/";
    case 92:
      return "\\";
    case 78:
      return "\x85";
    case 95:
      return "\xA0";
    case 76:
      return "\u2028";
    case 80:
      return "\u2029";
    default:
      return "";
  }
}
var simpleEscapeCheck = new Array(256);
var simpleEscapeMap = new Array(256);
for (let i = 0; i < 256; i++) {
  simpleEscapeCheck[i] = simpleEscapeSequence(i) ? 1 : 0;
  simpleEscapeMap[i] = simpleEscapeSequence(i);
}
function charFromCodepoint(c) {
  if (c <= 65535) return String.fromCharCode(c);
  return String.fromCharCode((c - 65536 >> 10) + 55296, (c - 65536 & 1023) + 56320);
}
function fromHexCode$1(c) {
  if (c >= 48 && c <= 57) return c - 48;
  return (c | 32) - 97 + 10;
}
function escapedHexLen$1(c) {
  if (c === 120) return 2;
  if (c === 117) return 4;
  return 8;
}
function skipFoldedBreaks(input, position, end) {
  let breaks = 0;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 10) {
      breaks++;
      position++;
    } else if (ch === 13) {
      breaks++;
      position++;
      if (input.charCodeAt(position) === 10) position++;
    } else if (ch === 32 || ch === 9) position++;
    else break;
  }
  return {
    position,
    breaks
  };
}
function foldedBreaks(count) {
  if (count === 1) return " ";
  return "\n".repeat(count - 1);
}
function getPlainValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9) captureEnd = position;
    }
  }
  return result + input.slice(captureStart, captureEnd);
}
function getSingleQuotedValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 39) {
      result += input.slice(captureStart, position) + "'";
      position += 2;
      captureStart = captureEnd = position;
    } else if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9) captureEnd = position;
    }
  }
  return result + input.slice(captureStart, end);
}
function getDoubleQuotedValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 92) {
      result += input.slice(captureStart, position);
      position++;
      const escaped = input.charCodeAt(position);
      if (escaped === 10 || escaped === 13) position = skipFoldedBreaks(input, position, end).position;
      else if (escaped < 256 && simpleEscapeCheck[escaped]) {
        result += simpleEscapeMap[escaped];
        position++;
      } else {
        let hexLength = escapedHexLen$1(escaped);
        let hexResult = 0;
        for (; hexLength > 0; hexLength--) {
          position++;
          const digit = fromHexCode$1(input.charCodeAt(position));
          hexResult = (hexResult << 4) + digit;
        }
        result += charFromCodepoint(hexResult);
        position++;
      }
      captureStart = captureEnd = position;
    } else if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9) captureEnd = position;
    }
  }
  return result + input.slice(captureStart, end);
}
function getBlockValue(input, start, end, indent, chomping, folded) {
  const textIndent = indent < 0 ? 0 : indent;
  const region = input.slice(start, end).replace(/\r\n?/g, "\n");
  const lines = region === "" ? [] : (region.endsWith("\n") ? region.slice(0, -1) : region).split("\n");
  let result = "";
  let didReadContent = false;
  let emptyLines = 0;
  let atMoreIndented = false;
  for (const line of lines) {
    let column = 0;
    while (column < textIndent && line.charCodeAt(column) === 32) column++;
    if (indent < 0 || column >= line.length) {
      emptyLines++;
      continue;
    }
    const content = line.slice(textIndent);
    const first = content.charCodeAt(0);
    if (folded) {
      if (first === 32 || first === 9) {
        atMoreIndented = true;
        result += "\n".repeat(didReadContent ? 1 + emptyLines : emptyLines);
      } else if (atMoreIndented) {
        atMoreIndented = false;
        result += "\n".repeat(emptyLines + 1);
      } else if (emptyLines === 0) {
        if (didReadContent) result += " ";
      } else result += "\n".repeat(emptyLines);
    } else result += "\n".repeat(didReadContent ? 1 + emptyLines : emptyLines);
    result += content;
    didReadContent = true;
    emptyLines = 0;
  }
  if (chomping === CHOMPING_MODE.KEEP) result += "\n".repeat(didReadContent ? 1 + emptyLines : emptyLines);
  else if (chomping !== CHOMPING_MODE.STRIP) {
    if (didReadContent) result += "\n";
  }
  return result;
}
function getScalarValue(input, scalar) {
  if (scalar.valueStart === NO_RANGE$3) return "";
  const { valueStart, valueEnd } = scalar;
  if (scalar.fast) return input.slice(valueStart, valueEnd);
  switch (scalar.style) {
    case SCALAR_STYLE.SINGLE_QUOTED:
      return getSingleQuotedValue(input, valueStart, valueEnd);
    case SCALAR_STYLE.DOUBLE_QUOTED:
      return getDoubleQuotedValue(input, valueStart, valueEnd);
    case SCALAR_STYLE.LITERAL_BLOCK:
      return getBlockValue(input, valueStart, valueEnd, scalar.indent, scalar.chomping, false);
    case SCALAR_STYLE.FOLDED_BLOCK:
      return getBlockValue(input, valueStart, valueEnd, scalar.indent, scalar.chomping, true);
    default:
      return getPlainValue(input, valueStart, valueEnd);
  }
}
var DEFAULT_TAG_HANDLERS = Object.assign(/* @__PURE__ */ Object.create(null), {
  "!": "!",
  "!!": "tag:yaml.org,2002:"
});
var TAG_SUFFIX_CHARS = "-#;/?:@&=+$_.~*'()";
var TAG_URI_CHARS = TAG_SUFFIX_CHARS + "!,[]";
function tagPercentDecode(source) {
  let result = "";
  let index = 0;
  while (index < source.length) {
    if (source.charCodeAt(index) !== 37) {
      result += source[index++];
      continue;
    }
    let ch = parseInt(source.slice(index + 1, index + 3), 16);
    index += 3;
    if (ch >= 192) {
      let remaining = ch < 224 ? 1 : ch < 240 ? 2 : 3;
      ch &= (1 << 6 - remaining) - 1;
      while (remaining-- > 0) {
        ch = ch << 6 | parseInt(source.slice(index + 1, index + 3), 16) & 63;
        index += 3;
      }
    }
    if (ch < 65536) result += String.fromCharCode(ch);
    else {
      ch -= 65536;
      result += String.fromCharCode(55296 | ch >> 10, 56320 | ch & 1023);
    }
  }
  return result;
}
function tagNameFull(rawTag, tagHandlers) {
  if (rawTag.startsWith("!<") && rawTag.endsWith(">")) return tagPercentDecode(rawTag.slice(2, -1));
  const handleEnd = rawTag.indexOf("!", 1);
  const handle = handleEnd === -1 ? "!" : rawTag.slice(0, handleEnd + 1);
  return tagPercentDecode(tagHandlers?.[handle] ?? DEFAULT_TAG_HANDLERS[handle] ?? handle) + tagPercentDecode(rawTag.slice(handle.length));
}
var NO_RANGE$2 = -1;
var MERGE_TAG_NAME = "tag:yaml.org,2002:merge";
var DEFAULT_CONSTRUCTOR_OPTIONS = {
  filename: "",
  schema: CORE_SCHEMA,
  json: false,
  maxTotalMergeKeys: 1e4,
  maxAliases: -1
};
function eventPosition$1(event) {
  if ("tagStart" in event && event.tagStart !== NO_RANGE$2) return event.tagStart;
  if ("anchorStart" in event && event.anchorStart !== NO_RANGE$2) return event.anchorStart;
  if ("valueStart" in event && event.valueStart !== NO_RANGE$2) return event.valueStart;
  if ("start" in event) return event.start;
  return 0;
}
function throwError$1(state, message) {
  YAMLException.throwAt(state.source, state.position, message, state.filename);
}
function finalizeCollection(state, position, tag, carrier) {
  try {
    return tag.finalize(carrier);
  } catch (error) {
    if (error instanceof YAMLException) throw error;
    YAMLException.throwAt(state.source, position, error instanceof Error ? error.message : String(error), state.filename);
  }
}
function constructScalar(state, event) {
  const source = getScalarValue(state.source, event);
  const rawTag = event.tagStart === NO_RANGE$2 ? "" : state.source.slice(event.tagStart, event.tagEnd);
  const strTag2 = state.schema.defaultScalarTag;
  if (rawTag !== "") {
    if (rawTag === "!") return {
      value: source,
      tag: strTag2
    };
    const tagName = tagNameFull(rawTag, state.tagHandlers);
    const scalarTag = state.schema.lookupScalarTag(tagName);
    if (scalarTag) {
      const result = scalarTag.resolve(source, true, tagName);
      if (result === NOT_RESOLVED) throwError$1(state, `cannot resolve a node with !<${tagName}> explicit tag`);
      return {
        value: result,
        tag: scalarTag
      };
    }
    const collectionTagDef = state.schema.lookupMappingTag(tagName) ?? state.schema.lookupSequenceTag(tagName);
    if (collectionTagDef) {
      if (source !== "") throwError$1(state, `cannot resolve a node with !<${tagName}> explicit tag`);
      const carrier = collectionTagDef.create(tagName);
      return {
        value: collectionTagDef.carrierIsResult ? carrier : finalizeCollection(state, state.position, collectionTagDef, carrier),
        tag: collectionTagDef
      };
    }
    throwError$1(state, `unknown scalar tag !<${tagName}>`);
  }
  if (event.style === SCALAR_STYLE.PLAIN) return state.schema.resolveImplicitScalarTag(source);
  return {
    value: strTag2.resolve(source, false, strTag2.tagName),
    tag: strTag2
  };
}
function collectionTagName(state, event, defaultTagName) {
  const rawTag = event.tagStart === NO_RANGE$2 ? "" : state.source.slice(event.tagStart, event.tagEnd);
  return rawTag === "" || rawTag === "!" ? defaultTagName : tagNameFull(rawTag, state.tagHandlers);
}
function isMappingTag(tag) {
  return tag.nodeKind === "mapping";
}
function chargeMergeWork(state) {
  state.totalMergeKeys++;
  if (state.maxTotalMergeKeys !== -1 && state.totalMergeKeys > state.maxTotalMergeKeys) throwError$1(state, `merge keys exceeded maxTotalMergeKeys (${state.maxTotalMergeKeys})`);
}
function mergeKeys(state, frame, source, sourceTag) {
  chargeMergeWork(state);
  for (const sourceKey of sourceTag.keys(source)) {
    chargeMergeWork(state);
    if (frame.tag.has(frame.value, sourceKey)) continue;
    const err = frame.tag.addPair(frame.value, sourceKey, sourceTag.get(source, sourceKey));
    if (err) throwError$1(state, err);
    frame.overridable ??= /* @__PURE__ */ new Set();
    frame.overridable.add(sourceKey);
  }
}
function mergeSource(state, frame, source, sourceTag) {
  state.position = frame.keyPosition;
  if (isMappingTag(sourceTag)) mergeKeys(state, frame, source, sourceTag);
  else if (sourceTag.nodeKind === "sequence" && Array.isArray(source)) {
    if (source.length > 100) throwError$1(state, "abnormal merge sequence size");
    for (const element of source) {
      const elementTag = state.nodeTags.get(element);
      if (!elementTag) throwError$1(state, "cannot merge mappings; the provided source object is unacceptable");
      mergeKeys(state, frame, element, elementTag);
    }
  } else throwError$1(state, "cannot merge mappings; the provided source object is unacceptable");
}
function addMappingValue(state, frame, key, value, tag) {
  state.position = frame.keyPosition;
  if (frame.keyIsMerge) {
    mergeSource(state, frame, value, tag);
    return;
  }
  if (!state.json && frame.tag.has(frame.value, key) && !frame.overridable?.has(key)) throwError$1(state, "duplicated mapping key");
  const err = frame.tag.addPair(frame.value, key, value);
  if (err) throwError$1(state, err);
  frame.overridable?.delete(key);
}
function addValue(state, value, tag) {
  const frame = state.frames[state.frames.length - 1];
  if (frame.kind === "document") {
    frame.value = value;
    frame.hasValue = true;
  } else if (frame.kind === "sequence") {
    if (isMappingTag(tag)) state.nodeTags.set(value, tag);
    const err = frame.tag.addItem(frame.value, value, frame.index++);
    if (err) throwError$1(state, err);
  } else if (frame.hasKey) {
    const key = frame.key;
    frame.key = void 0;
    frame.hasKey = false;
    addMappingValue(state, frame, key, value, tag);
  } else {
    frame.key = value;
    frame.keyPosition = state.position;
    frame.hasKey = true;
    frame.keyIsMerge = tag.tagName === MERGE_TAG_NAME;
  }
}
function storeAnchor(state, event, value, tag, isValueFinal) {
  if (event.anchorStart !== NO_RANGE$2) {
    const anchor = {
      value,
      tag,
      isValueFinal
    };
    state.anchors.set(state.source.slice(event.anchorStart, event.anchorEnd), anchor);
    return anchor;
  }
  return null;
}
function constructFromEvents(events, options) {
  const state = {
    ...DEFAULT_CONSTRUCTOR_OPTIONS,
    ...options,
    events,
    documents: [],
    eventIndex: 0,
    position: 0,
    frames: [],
    anchors: /* @__PURE__ */ new Map(),
    nodeTags: /* @__PURE__ */ new Map(),
    tagHandlers: /* @__PURE__ */ Object.create(null),
    totalMergeKeys: 0,
    aliasCount: 0
  };
  while (state.eventIndex < state.events.length) {
    const event = state.events[state.eventIndex++];
    state.position = eventPosition$1(event);
    switch (event.type) {
      case EVENT_ID.DOCUMENT:
        state.anchors = /* @__PURE__ */ new Map();
        state.nodeTags = /* @__PURE__ */ new Map();
        state.aliasCount = 0;
        state.tagHandlers = /* @__PURE__ */ Object.create(null);
        for (const directive of event.directives) if (directive.kind === "tag") state.tagHandlers[directive.handle] = directive.prefix;
        state.frames.push({
          kind: "document",
          position: state.position,
          value: void 0,
          hasValue: false
        });
        break;
      case EVENT_ID.SCALAR: {
        const { value, tag } = constructScalar(state, event);
        storeAnchor(state, event, value, tag, true);
        addValue(state, value, tag);
        break;
      }
      case EVENT_ID.SEQUENCE: {
        const tagName = collectionTagName(state, event, "tag:yaml.org,2002:seq");
        const tag = state.schema.lookupSequenceTag(tagName);
        if (!tag) throwError$1(state, `unknown sequence tag !<${tagName}>`);
        const value = tag.create(tagName);
        const anchor = storeAnchor(state, event, value, tag, tag.carrierIsResult);
        state.frames.push({
          kind: "sequence",
          position: state.position,
          value,
          tag,
          anchor,
          index: 0
        });
        break;
      }
      case EVENT_ID.MAPPING: {
        const tagName = collectionTagName(state, event, "tag:yaml.org,2002:map");
        const tag = state.schema.lookupMappingTag(tagName);
        if (!tag) throwError$1(state, `unknown mapping tag !<${tagName}>`);
        const value = tag.create(tagName);
        const anchor = storeAnchor(state, event, value, tag, tag.carrierIsResult);
        state.frames.push({
          kind: "mapping",
          position: state.position,
          value,
          tag,
          anchor,
          key: void 0,
          keyPosition: state.position,
          hasKey: false,
          keyIsMerge: false,
          overridable: null
        });
        break;
      }
      case EVENT_ID.ALIAS: {
        if (state.maxAliases !== -1 && ++state.aliasCount > state.maxAliases) throwError$1(state, `aliases exceeded maxAliases (${state.maxAliases})`);
        const name = state.source.slice(event.anchorStart, event.anchorEnd);
        const anchor = state.anchors.get(name);
        if (!anchor) throwError$1(state, `unidentified alias "${name}"`);
        if (!anchor.isValueFinal) throwError$1(state, `recursive alias "${name}" is not supported for tag ${anchor.tag.tagName} because it uses finalize()`);
        addValue(state, anchor.value, anchor.tag);
        break;
      }
      case EVENT_ID.POP: {
        const frame = state.frames.pop();
        if (frame.kind === "mapping" && frame.hasKey) {
          state.position = frame.keyPosition;
          throwError$1(state, "incomplete mapping pair in event stream");
        }
        if (frame.kind === "document") state.documents.push(frame.value);
        else {
          const value = frame.tag.carrierIsResult ? frame.value : finalizeCollection(state, frame.position, frame.tag, frame.value);
          if (frame.anchor) {
            frame.anchor.value = value;
            frame.anchor.isValueFinal = true;
          }
          addValue(state, value, frame.tag);
        }
        break;
      }
    }
  }
  return state.documents;
}
var NO_RANGE$1 = -1;
var HAS_OWN = Object.prototype.hasOwnProperty;
var CONTEXT_FLOW_IN = 1;
var CONTEXT_FLOW_OUT = 2;
var CONTEXT_BLOCK_IN = 3;
var CONTEXT_BLOCK_OUT = 4;
var PATTERN_NON_PRINTABLE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
var PATTERN_FLOW_INDICATORS = /[,\[\]{}]/;
var PATTERN_TAG_HANDLE = /^(?:!|!!|![0-9A-Za-z-]+!)$/;
var NS_URI_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$,_.!~*'()\[\]])`;
var NS_TAG_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$.~*'()_])`;
var PATTERN_TAG_URI = new RegExp(`^(?:${NS_URI_CHAR})*$`);
var PATTERN_TAG_SUFFIX = new RegExp(`^(?:${NS_TAG_CHAR})+$`);
var PATTERN_TAG_PREFIX = new RegExp(`^(?:!(?:${NS_URI_CHAR})*|${NS_TAG_CHAR}(?:${NS_URI_CHAR})*)$`);
var DEFAULT_PARSER_OPTIONS = {
  filename: "",
  maxDepth: 100
};
function addDocumentEvent(state, explicitStart, explicitEnd) {
  state.events.push({
    type: EVENT_ID.DOCUMENT,
    explicitStart,
    explicitEnd,
    directives: state.directives
  });
}
function addSequenceEvent(state, start, anchorStart, anchorEnd, tagStart, tagEnd, style) {
  state.events.push({
    type: EVENT_ID.SEQUENCE,
    start,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style
  });
}
function addMappingEvent(state, start, anchorStart, anchorEnd, tagStart, tagEnd, style) {
  state.events.push({
    type: EVENT_ID.MAPPING,
    start,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style
  });
}
function insertFlowPairMappingEvent(state, snapshot2) {
  state.events.splice(snapshot2.eventsLength, 0, {
    type: EVENT_ID.MAPPING,
    start: snapshot2.position,
    anchorStart: NO_RANGE$1,
    anchorEnd: NO_RANGE$1,
    tagStart: NO_RANGE$1,
    tagEnd: NO_RANGE$1,
    style: COLLECTION_STYLE.FLOW
  });
}
function addScalarEvent(state, valueStart, valueEnd, anchorStart, anchorEnd, tagStart, tagEnd, style, chomping = CHOMPING_MODE.CLIP, indent = -1, fast = false) {
  state.events.push({
    type: EVENT_ID.SCALAR,
    valueStart,
    valueEnd,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style,
    chomping,
    indent,
    fast
  });
}
function addAliasEvent(state, anchorStart, anchorEnd) {
  state.events.push({
    type: EVENT_ID.ALIAS,
    anchorStart,
    anchorEnd
  });
}
function addPopEvent(state) {
  state.events.push({ type: EVENT_ID.POP });
}
function addEmptyScalarEvent(state) {
  addScalarEvent(state, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, SCALAR_STYLE.PLAIN);
}
function emptyProperties() {
  return {
    anchorStart: NO_RANGE$1,
    anchorEnd: NO_RANGE$1,
    tagStart: NO_RANGE$1,
    tagEnd: NO_RANGE$1
  };
}
function snapshotState(state) {
  return {
    position: state.position,
    line: state.line,
    lineStart: state.lineStart,
    lineIndent: state.lineIndent,
    firstTabInLine: state.firstTabInLine,
    eventsLength: state.events.length
  };
}
function restoreState(state, snapshot2) {
  state.position = snapshot2.position;
  state.line = snapshot2.line;
  state.lineStart = snapshot2.lineStart;
  state.lineIndent = snapshot2.lineIndent;
  state.firstTabInLine = snapshot2.firstTabInLine;
  state.events.length = snapshot2.eventsLength;
}
function throwError(state, message) {
  YAMLException.throwAt(state.input.slice(0, state.length), state.position, message, state.filename);
}
function isEol(c) {
  return c === 10 || c === 13;
}
function isWhiteSpace(c) {
  return c === 9 || c === 32;
}
function isWsOrEol(c) {
  return isWhiteSpace(c) || isEol(c);
}
function isWsOrEolOrEnd(c) {
  return c === 0 || isWsOrEol(c);
}
function isFlowIndicator(c) {
  return c === 44 || c === 91 || c === 93 || c === 123 || c === 125;
}
function fromDecimalCode(c) {
  return c >= 48 && c <= 57 ? c - 48 : -1;
}
function fromHexCode(c) {
  if (c >= 48 && c <= 57) return c - 48;
  const lc = c | 32;
  if (lc >= 97 && lc <= 102) return lc - 97 + 10;
  return -1;
}
function escapedHexLen(c) {
  if (c === 120) return 2;
  if (c === 117) return 4;
  if (c === 85) return 8;
  return 0;
}
function isSimpleEscape(c) {
  return c === 48 || c === 97 || c === 98 || c === 116 || c === 9 || c === 110 || c === 118 || c === 102 || c === 114 || c === 101 || c === 32 || c === 34 || c === 47 || c === 92 || c === 78 || c === 95 || c === 76 || c === 80;
}
function consumeLineBreak(state) {
  if (state.input.charCodeAt(state.position) === 10) state.position++;
  else {
    state.position++;
    if (state.input.charCodeAt(state.position) === 10) state.position++;
  }
  state.line++;
  state.lineStart = state.position;
  state.lineIndent = 0;
  state.firstTabInLine = -1;
}
function skipSeparationSpace(state, allowComments) {
  let lineBreaks = 0;
  let ch = state.input.charCodeAt(state.position);
  let hasSeparation = state.position === state.lineStart || isWsOrEol(state.input.charCodeAt(state.position - 1));
  while (ch !== 0) {
    while (isWhiteSpace(ch)) {
      hasSeparation = true;
      if (ch === 9 && state.firstTabInLine === -1) state.firstTabInLine = state.position;
      ch = state.input.charCodeAt(++state.position);
    }
    if (allowComments && hasSeparation && ch === 35) do
      ch = state.input.charCodeAt(++state.position);
    while (!isEol(ch) && ch !== 0);
    if (!isEol(ch)) break;
    consumeLineBreak(state);
    lineBreaks++;
    hasSeparation = true;
    ch = state.input.charCodeAt(state.position);
    while (ch === 32) {
      state.lineIndent++;
      ch = state.input.charCodeAt(++state.position);
    }
  }
  return lineBreaks;
}
function testDocumentSeparator(state, position = state.position) {
  const ch = state.input.charCodeAt(position);
  if ((ch === 45 || ch === 46) && ch === state.input.charCodeAt(position + 1) && ch === state.input.charCodeAt(position + 2)) {
    const following = state.input.charCodeAt(position + 3);
    return following === 0 || isWsOrEol(following);
  }
  return false;
}
function skipByteOrderMark(state) {
  if (state.position === state.lineStart && state.input.charCodeAt(state.position) === 65279) {
    state.position++;
    state.lineStart = state.position;
  }
}
function testDocumentBoundary(state) {
  if (state.position !== state.lineStart) return false;
  if (testDocumentSeparator(state)) return true;
  if (state.input.charCodeAt(state.position) !== 65279) return false;
  const snapshot2 = snapshotState(state);
  skipByteOrderMark(state);
  skipSeparationSpace(state, true);
  const ch = state.input.charCodeAt(state.position);
  const result = state.position === state.lineStart && (ch === 37 || ch === 45 && testDocumentSeparator(state));
  restoreState(state, snapshot2);
  return result;
}
function skipUntilLineEnd(state) {
  let ch = state.input.charCodeAt(state.position);
  while (ch !== 0 && !isEol(ch)) ch = state.input.charCodeAt(++state.position);
}
function checkPrintable(state, start, end) {
  const match = PATTERN_NON_PRINTABLE.exec(state.input.slice(start, end));
  if (match !== null) {
    state.position = start + match.index + match[0].length - 1;
    throwError(state, "the stream contains non-printable characters");
  }
}
function readTagProperty(state, props, inFlow) {
  if (state.input.charCodeAt(state.position) !== 33) return false;
  if (props.tagStart !== NO_RANGE$1) throwError(state, "duplication of a tag property");
  const start = state.position;
  let isVerbatim = false;
  let isNamed = false;
  let tagHandle = "!";
  let ch = state.input.charCodeAt(++state.position);
  if (ch === 60) {
    isVerbatim = true;
    ch = state.input.charCodeAt(++state.position);
  } else if (ch === 33) {
    isNamed = true;
    tagHandle = "!!";
    ch = state.input.charCodeAt(++state.position);
  }
  let suffixStart = state.position;
  let tagName;
  if (isVerbatim) {
    while (ch !== 0 && ch !== 62) ch = state.input.charCodeAt(++state.position);
    if (ch !== 62) throwError(state, "unexpected end of the stream within a verbatim tag");
    tagName = state.input.slice(suffixStart, state.position);
    state.position++;
  } else {
    while (ch !== 0 && !isWsOrEol(ch) && !(inFlow && isFlowIndicator(ch))) {
      if (ch === 33) {
        if (!isNamed) {
          tagHandle = state.input.slice(suffixStart - 1, state.position + 1);
          if (!PATTERN_TAG_HANDLE.test(tagHandle)) throwError(state, "named tag handle cannot contain such characters");
          isNamed = true;
          suffixStart = state.position + 1;
        } else throwError(state, "tag suffix cannot contain exclamation marks");
      }
      ch = state.input.charCodeAt(++state.position);
    }
    tagName = state.input.slice(suffixStart, state.position);
    if (PATTERN_FLOW_INDICATORS.test(tagName)) throwError(state, "tag suffix cannot contain flow indicator characters");
  }
  if (tagName && !(isVerbatim ? PATTERN_TAG_URI.test(tagName) : PATTERN_TAG_SUFFIX.test(tagName))) throwError(state, `tag name cannot contain such characters: ${tagName}`);
  if (!isVerbatim && tagHandle !== "!" && tagHandle !== "!!" && !HAS_OWN.call(state.tagHandlers, tagHandle)) throwError(state, `undeclared tag handle "${tagHandle}"`);
  props.tagStart = start;
  props.tagEnd = state.position;
  return true;
}
function readAnchorProperty(state, props) {
  if (state.input.charCodeAt(state.position) !== 38) return false;
  if (props.anchorStart !== NO_RANGE$1) throwError(state, "duplication of an anchor property");
  state.position++;
  const start = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)) && !isFlowIndicator(state.input.charCodeAt(state.position))) state.position++;
  if (state.position === start) throwError(state, "name of an anchor node must contain at least one character");
  props.anchorStart = start;
  props.anchorEnd = state.position;
  return true;
}
function readAlias(state, props) {
  if (state.input.charCodeAt(state.position) !== 42) return false;
  if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) throwError(state, "alias node should not have any properties");
  state.position++;
  const start = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)) && !isFlowIndicator(state.input.charCodeAt(state.position))) state.position++;
  if (state.position === start) throwError(state, "name of an alias node must contain at least one character");
  addAliasEvent(state, start, state.position);
  return true;
}
function readFlowScalarBreak(state, nodeIndent) {
  skipSeparationSpace(state, false);
  if (state.lineIndent < nodeIndent) throwError(state, "deficient indentation");
}
function readSingleQuotedScalar(state, nodeIndent, props) {
  if (state.input.charCodeAt(state.position) !== 39) return false;
  state.position++;
  const start = state.position;
  let simple = true;
  while (state.input.charCodeAt(state.position) !== 0) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 39) {
      if (state.input.charCodeAt(state.position + 1) === 39) {
        simple = false;
        state.position += 2;
        continue;
      }
      const end = state.position;
      state.position++;
      addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.SINGLE_QUOTED, CHOMPING_MODE.CLIP, -1, simple);
      return true;
    }
    if (isEol(ch)) {
      simple = false;
      readFlowScalarBreak(state, nodeIndent);
    } else if (state.position === state.lineStart && testDocumentSeparator(state)) throwError(state, "unexpected end of the document within a single quoted scalar");
    else if (ch !== 9 && ch < 32) throwError(state, "expected valid JSON character");
    else state.position++;
  }
  throwError(state, "unexpected end of the stream within a single quoted scalar");
}
function readDoubleQuotedScalar(state, nodeIndent, props) {
  if (state.input.charCodeAt(state.position) !== 34) return false;
  state.position++;
  const start = state.position;
  let simple = true;
  while (state.input.charCodeAt(state.position) !== 0) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 34) {
      const end = state.position;
      state.position++;
      addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.DOUBLE_QUOTED, CHOMPING_MODE.CLIP, -1, simple);
      return true;
    }
    if (ch === 92) {
      simple = false;
      const escaped = state.input.charCodeAt(++state.position);
      if (isEol(escaped)) readFlowScalarBreak(state, nodeIndent);
      else if (isSimpleEscape(escaped)) state.position++;
      else {
        let hexLength = escapedHexLen(escaped);
        if (hexLength === 0) throwError(state, "unknown escape sequence");
        while (hexLength-- > 0) {
          state.position++;
          if (fromHexCode(state.input.charCodeAt(state.position)) < 0) throwError(state, "expected hexadecimal character");
        }
        state.position++;
      }
    } else if (isEol(ch)) {
      simple = false;
      readFlowScalarBreak(state, nodeIndent);
    } else if (state.position === state.lineStart && testDocumentSeparator(state)) throwError(state, "unexpected end of the document within a double quoted scalar");
    else if (ch !== 9 && ch < 32) throwError(state, "expected valid JSON character");
    else state.position++;
  }
  throwError(state, "unexpected end of the stream within a double quoted scalar");
}
function readBlockScalar(state, parentIndent, props) {
  const ch = state.input.charCodeAt(state.position);
  let chomping = CHOMPING_MODE.CLIP;
  let indent = -1;
  let detectedIndent = false;
  if (ch !== 124 && ch !== 62) return false;
  const style = ch === 124 ? SCALAR_STYLE.LITERAL_BLOCK : SCALAR_STYLE.FOLDED_BLOCK;
  state.position++;
  while (state.input.charCodeAt(state.position) !== 0) {
    const current = state.input.charCodeAt(state.position);
    const digit = fromDecimalCode(current);
    if (current === 43 || current === 45) {
      if (chomping !== CHOMPING_MODE.CLIP) throwError(state, "repeat of a chomping mode identifier");
      chomping = current === 43 ? CHOMPING_MODE.KEEP : CHOMPING_MODE.STRIP;
      state.position++;
    } else if (digit >= 0) {
      if (digit === 0) throwError(state, "bad explicit indentation width of a block scalar; it cannot be less than one");
      if (detectedIndent) throwError(state, "repeat of an indentation width identifier");
      indent = parentIndent + digit - 1;
      detectedIndent = true;
      state.position++;
    } else break;
  }
  let hadWhitespace = false;
  while (isWhiteSpace(state.input.charCodeAt(state.position))) {
    hadWhitespace = true;
    state.position++;
  }
  if (hadWhitespace && state.input.charCodeAt(state.position) === 35) skipUntilLineEnd(state);
  if (isEol(state.input.charCodeAt(state.position))) consumeLineBreak(state);
  else if (state.input.charCodeAt(state.position) !== 0) throwError(state, "a line break is expected");
  let contentIndent = detectedIndent ? indent : -1;
  let maxLeadingIndent = 0;
  const valueStart = state.position;
  let valueEnd = state.position;
  while (state.input.charCodeAt(state.position) !== 0) {
    const linePosition = state.position;
    let column = 0;
    while (state.input.charCodeAt(linePosition + column) === 32) column++;
    const first = state.input.charCodeAt(linePosition + column);
    if (first === 0) {
      if (contentIndent >= 0) {
        if (column > contentIndent) valueEnd = linePosition + column;
      } else if (column > 0) valueEnd = linePosition + column;
      break;
    }
    if (testDocumentBoundary(state)) break;
    if (!detectedIndent && contentIndent === -1 && isEol(first)) maxLeadingIndent = Math.max(maxLeadingIndent, column);
    if (!detectedIndent && contentIndent === -1 && !isEol(first)) {
      if (first === 9 && column < parentIndent) {
        state.position = linePosition + column;
        throwError(state, "tab characters must not be used in indentation");
      }
      if (column >= parentIndent && column < maxLeadingIndent) {
        state.position = linePosition + column;
        throwError(state, "bad indentation of a mapping entry");
      }
    }
    if (contentIndent === -1 && first !== 0 && !isEol(first) && column < parentIndent) {
      state.lineIndent = column;
      state.position = linePosition + column;
      break;
    }
    if (!detectedIndent && first !== 0 && !isEol(first) && contentIndent === -1) contentIndent = column;
    const requiredIndent = contentIndent === -1 ? parentIndent + 1 : contentIndent;
    if (first !== 0 && !isEol(first) && column < requiredIndent) {
      state.lineIndent = column;
      state.position = linePosition + column;
      break;
    }
    skipUntilLineEnd(state);
    valueEnd = state.position;
    if (isEol(state.input.charCodeAt(state.position))) {
      consumeLineBreak(state);
      valueEnd = state.position;
    }
  }
  checkPrintable(state, valueStart, valueEnd);
  addScalarEvent(state, valueStart, valueEnd, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, style, chomping, contentIndent);
  return true;
}
function canStartPlainScalar(state, nodeContext) {
  const ch = state.input.charCodeAt(state.position);
  const inFlow = nodeContext === CONTEXT_FLOW_IN;
  if (ch === 0 || isWsOrEol(ch) || ch === 35 || ch === 38 || ch === 42 || ch === 33 || ch === 124 || ch === 62 || ch === 39 || ch === 34 || ch === 37 || ch === 64 || ch === 96 || isFlowIndicator(ch)) return false;
  if (ch === 63 || ch === 45) {
    const following = state.input.charCodeAt(state.position + 1);
    if (isWsOrEolOrEnd(following) || inFlow && isFlowIndicator(following)) return false;
  }
  return true;
}
function readPlainScalar(state, nodeIndent, nodeContext, props) {
  if (!canStartPlainScalar(state, nodeContext)) return false;
  const start = state.position;
  let end = state.position;
  let ch = state.input.charCodeAt(state.position);
  const inFlow = nodeContext === CONTEXT_FLOW_IN;
  let multiline = false;
  while (ch !== 0) {
    if (testDocumentBoundary(state)) break;
    if (ch === 58) {
      const following = state.input.charCodeAt(state.position + 1);
      if (isWsOrEolOrEnd(following) || inFlow && isFlowIndicator(following)) break;
    } else if (ch === 35) {
      if (isWsOrEol(state.input.charCodeAt(state.position - 1))) break;
    } else if (inFlow && isFlowIndicator(ch)) break;
    else if (isEol(ch)) {
      const savedPosition = state.position;
      const savedLine = state.line;
      const savedLineStart = state.lineStart;
      const savedLineIndent = state.lineIndent;
      skipSeparationSpace(state, false);
      if (state.lineIndent >= nodeIndent) {
        multiline = true;
        ch = state.input.charCodeAt(state.position);
        continue;
      }
      state.position = savedPosition;
      state.line = savedLine;
      state.lineStart = savedLineStart;
      state.lineIndent = savedLineIndent;
      break;
    }
    if (!isWhiteSpace(ch)) end = state.position + 1;
    ch = state.input.charCodeAt(++state.position);
  }
  if (end === start) return false;
  checkPrintable(state, start, end);
  addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.PLAIN, CHOMPING_MODE.CLIP, -1, !multiline);
  return true;
}
function skipFlowSeparationSpace(state, nodeIndent) {
  const startLine = state.line;
  skipSeparationSpace(state, true);
  if (state.line > startLine && state.lineIndent < nodeIndent || state.firstTabInLine !== -1 && state.lineIndent < nodeIndent) throwError(state, "deficient indentation");
}
function readFlowCollection(state, nodeIndent, props) {
  const ch = state.input.charCodeAt(state.position);
  const isMapping = ch === 123;
  const start = state.position;
  let readNext = true;
  if (ch !== 91 && ch !== 123) return false;
  const terminator = isMapping ? 125 : 93;
  if (isMapping) addMappingEvent(state, start, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, COLLECTION_STYLE.FLOW);
  else addSequenceEvent(state, start, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, COLLECTION_STYLE.FLOW);
  state.position++;
  while (state.input.charCodeAt(state.position) !== 0) {
    skipFlowSeparationSpace(state, nodeIndent);
    let ch2 = state.input.charCodeAt(state.position);
    if (ch2 === terminator) {
      state.position++;
      addPopEvent(state);
      return true;
    } else if (!readNext) throwError(state, "missed comma between flow collection entries");
    else if (ch2 === 44) throwError(state, "expected the node content, but found ','");
    let isPair = false;
    let isExplicitPair = false;
    if (ch2 === 63 && isWsOrEol(state.input.charCodeAt(state.position + 1))) {
      isPair = isExplicitPair = true;
      state.position += 1;
      skipFlowSeparationSpace(state, nodeIndent);
    }
    const entryLine = state.line;
    const entryStart = snapshotState(state);
    const keyWasRead = parseNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
    skipFlowSeparationSpace(state, nodeIndent);
    ch2 = state.input.charCodeAt(state.position);
    if ((isMapping || isExplicitPair || state.line === entryLine) && ch2 === 58) {
      isPair = true;
      state.position++;
      skipFlowSeparationSpace(state, nodeIndent);
      if (!isMapping) {
        insertFlowPairMappingEvent(state, entryStart);
        if (!keyWasRead) addEmptyScalarEvent(state);
      } else if (!keyWasRead) addEmptyScalarEvent(state);
      if (!parseNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true)) addEmptyScalarEvent(state);
      skipFlowSeparationSpace(state, nodeIndent);
      if (!isMapping) addPopEvent(state);
    } else if (isMapping && isPair) {
      if (!keyWasRead) addEmptyScalarEvent(state);
      addEmptyScalarEvent(state);
    } else if (isMapping) addEmptyScalarEvent(state);
    else if (isPair) {
      insertFlowPairMappingEvent(state, entryStart);
      if (!keyWasRead) addEmptyScalarEvent(state);
      addEmptyScalarEvent(state);
      addPopEvent(state);
    }
    ch2 = state.input.charCodeAt(state.position);
    if (ch2 === 44) {
      readNext = true;
      state.position++;
    } else readNext = false;
  }
  throwError(state, "unexpected end of the stream within a flow collection");
}
function readBlockSequence(state, nodeIndent, props) {
  if (state.firstTabInLine !== -1 || state.input.charCodeAt(state.position) !== 45 || !isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) return false;
  addSequenceEvent(state, state.position, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, COLLECTION_STYLE.BLOCK);
  while (state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) {
    if (state.firstTabInLine !== -1) {
      state.position = state.firstTabInLine;
      throwError(state, "tab characters must not be used in indentation");
    }
    const entryLine = state.line;
    state.position++;
    const hadBreak = skipSeparationSpace(state, true) > 0;
    if (state.firstTabInLine !== -1 && state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) throwError(state, "bad indentation of a sequence entry");
    if (hadBreak && state.lineIndent <= nodeIndent) addEmptyScalarEvent(state);
    else parseNode(state, nodeIndent, CONTEXT_BLOCK_IN, false, true);
    skipSeparationSpace(state, true);
    if (state.lineIndent < nodeIndent || state.position >= state.length) break;
    if (state.lineIndent > nodeIndent) throwError(state, "bad indentation of a sequence entry");
    if (state.line === entryLine && state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) throwError(state, "bad indentation of a sequence entry");
  }
  addPopEvent(state);
  return true;
}
function readBlockMapping(state, nodeIndent, flowIndent, props) {
  let atExplicitKey = false;
  let detected = false;
  let mappingOpened = false;
  let pendingExplicitKey = false;
  if (state.firstTabInLine !== -1) return false;
  let ch = state.input.charCodeAt(state.position);
  while (ch !== 0) {
    if (!atExplicitKey && state.firstTabInLine !== -1) {
      state.position = state.firstTabInLine;
      throwError(state, "tab characters must not be used in indentation");
    }
    const following = state.input.charCodeAt(state.position + 1);
    const entryLine = state.line;
    if ((ch === 63 || ch === 58) && isWsOrEolOrEnd(following)) {
      if (!mappingOpened) {
        addMappingEvent(state, state.position, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, COLLECTION_STYLE.BLOCK);
        mappingOpened = true;
      }
      if (ch === 63) {
        if (atExplicitKey) addEmptyScalarEvent(state);
        detected = true;
        atExplicitKey = true;
      } else if (atExplicitKey) atExplicitKey = false;
      else {
        addEmptyScalarEvent(state);
        detected = true;
        atExplicitKey = false;
      }
      state.position += 1;
      pendingExplicitKey = true;
    } else {
      if (atExplicitKey) {
        addEmptyScalarEvent(state);
        atExplicitKey = false;
      }
      const beforeKey = snapshotState(state);
      if (!parseNode(state, flowIndent, CONTEXT_FLOW_OUT, false, true)) break;
      if (state.line === entryLine) {
        ch = state.input.charCodeAt(state.position);
        while (isWhiteSpace(ch)) ch = state.input.charCodeAt(++state.position);
        if (ch === 58) {
          ch = state.input.charCodeAt(++state.position);
          if (!isWsOrEolOrEnd(ch)) throwError(state, "a whitespace character is expected after the key-value separator within a block mapping");
          if (!mappingOpened) {
            state.events.splice(beforeKey.eventsLength, 0, {
              type: EVENT_ID.MAPPING,
              start: beforeKey.position,
              anchorStart: props.anchorStart,
              anchorEnd: props.anchorEnd,
              tagStart: props.tagStart,
              tagEnd: props.tagEnd,
              style: COLLECTION_STYLE.BLOCK
            });
            mappingOpened = true;
          }
          detected = true;
          atExplicitKey = false;
          pendingExplicitKey = false;
        } else if (detected) throwError(state, "expected ':' after a mapping key");
        else {
          if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) {
            restoreState(state, beforeKey);
            return false;
          }
          return true;
        }
      } else if (detected) throwError(state, "can not read a block mapping entry; a multiline key may not be an implicit key");
      else {
        if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) {
          restoreState(state, beforeKey);
          return false;
        }
        return true;
      }
    }
    if (parseNode(state, nodeIndent, CONTEXT_BLOCK_OUT, true, pendingExplicitKey)) pendingExplicitKey = false;
    if (!atExplicitKey) {
      if (pendingExplicitKey) {
        addEmptyScalarEvent(state);
        pendingExplicitKey = false;
      }
    }
    skipSeparationSpace(state, true);
    ch = state.input.charCodeAt(state.position);
    if ((state.line === entryLine || state.lineIndent > nodeIndent) && ch !== 0) throwError(state, "bad indentation of a mapping entry");
    else if (state.lineIndent < nodeIndent) break;
  }
  if (!detected) return false;
  if (atExplicitKey) addEmptyScalarEvent(state);
  if (mappingOpened) addPopEvent(state);
  return true;
}
function parseNode(state, parentIndent, nodeContext, allowToSeek, allowCompact, allowPropertyMapping = true) {
  if (state.depth >= state.maxDepth) throwError(state, `nesting exceeded maxDepth (${state.maxDepth})`);
  state.depth++;
  let indentStatus = 1;
  let atNewLine = false;
  let hasContent = false;
  let propertyStart = null;
  const props = emptyProperties();
  let allowBlockScalars = nodeContext === CONTEXT_BLOCK_OUT || nodeContext === CONTEXT_BLOCK_IN;
  let allowBlockCollections = allowBlockScalars;
  const allowBlockStyles = allowBlockScalars;
  if (allowToSeek && skipSeparationSpace(state, true)) {
    atNewLine = true;
    if (state.lineIndent > parentIndent) indentStatus = 1;
    else if (state.lineIndent === parentIndent) indentStatus = 0;
    else indentStatus = -1;
  }
  if (indentStatus === 1) while (true) {
    const ch = state.input.charCodeAt(state.position);
    const propertyState = snapshotState(state);
    if (atNewLine && indentStatus !== 1 && (ch === 33 || ch === 38)) break;
    if (atNewLine && allowBlockStyles && (props.tagStart !== NO_RANGE$1 || props.anchorStart !== NO_RANGE$1) && (ch === 33 || ch === 38)) {
      const fallbackState = snapshotState(state);
      const flowIndent = parentIndent + 1;
      if (readBlockMapping(state, state.position - state.lineStart, flowIndent, props) && state.events[fallbackState.eventsLength]?.type === EVENT_ID.MAPPING) {
        state.depth--;
        return true;
      }
      restoreState(state, fallbackState);
    }
    if (atNewLine && (ch === 33 && props.tagStart !== NO_RANGE$1 || ch === 38 && props.anchorStart !== NO_RANGE$1)) break;
    if (!readTagProperty(state, props, nodeContext === CONTEXT_FLOW_IN) && !readAnchorProperty(state, props)) break;
    if (propertyStart === null) propertyStart = propertyState;
    if (skipSeparationSpace(state, true)) {
      atNewLine = true;
      allowBlockCollections = allowBlockStyles;
      if (state.lineIndent > parentIndent) indentStatus = 1;
      else if (state.lineIndent === parentIndent) indentStatus = 0;
      else indentStatus = -1;
    } else allowBlockCollections = false;
  }
  if (allowBlockCollections) allowBlockCollections = atNewLine || allowCompact;
  if (indentStatus === 1 || nodeContext === CONTEXT_BLOCK_OUT) {
    const flowIndent = nodeContext === CONTEXT_FLOW_IN || nodeContext === CONTEXT_FLOW_OUT ? parentIndent : parentIndent + 1;
    const blockIndent = state.position - state.lineStart;
    if (indentStatus === 1) {
      if (allowBlockCollections && (readBlockSequence(state, blockIndent, props) || readBlockMapping(state, blockIndent, flowIndent, props)) || readFlowCollection(state, flowIndent, props)) hasContent = true;
      else {
        const ch = state.input.charCodeAt(state.position);
        if (propertyStart !== null && allowPropertyMapping && allowBlockStyles && !allowBlockCollections && ch !== 124 && ch !== 62) {
          const fallbackState = snapshotState(state);
          const propertyIndent = propertyStart.position - propertyStart.lineStart;
          restoreState(state, propertyStart);
          if (readBlockMapping(state, propertyIndent, flowIndent, emptyProperties()) && state.events[fallbackState.eventsLength]?.type === EVENT_ID.MAPPING) hasContent = true;
          else restoreState(state, fallbackState);
        }
        if (!hasContent && (allowBlockScalars && readBlockScalar(state, flowIndent, props) || readSingleQuotedScalar(state, flowIndent, props) || readDoubleQuotedScalar(state, flowIndent, props) || readAlias(state, props) || readPlainScalar(state, flowIndent, nodeContext, props))) hasContent = true;
      }
    } else if (indentStatus === 0) hasContent = allowBlockCollections && readBlockSequence(state, blockIndent, props);
  }
  allowBlockScalars = allowBlockScalars && !hasContent;
  if (!hasContent && (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1 || allowBlockScalars)) {
    addScalarEvent(state, NO_RANGE$1, NO_RANGE$1, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, SCALAR_STYLE.PLAIN);
    hasContent = true;
  }
  state.depth--;
  return hasContent || props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1;
}
function readDirective(state) {
  if (state.lineIndent > 0 || state.input.charCodeAt(state.position) !== 37) return false;
  state.position++;
  const nameStart = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position))) state.position++;
  const name = state.input.slice(nameStart, state.position);
  const args = [];
  if (name.length === 0) throwError(state, "directive name must not be less than one character in length");
  while (state.input.charCodeAt(state.position) !== 0 && !isEol(state.input.charCodeAt(state.position))) {
    while (isWhiteSpace(state.input.charCodeAt(state.position))) state.position++;
    if (state.input.charCodeAt(state.position) === 35 || isEol(state.input.charCodeAt(state.position)) || state.input.charCodeAt(state.position) === 0) break;
    const start = state.position;
    while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position))) state.position++;
    args.push(state.input.slice(start, state.position));
  }
  if (isEol(state.input.charCodeAt(state.position))) consumeLineBreak(state);
  if (name === "YAML") {
    if (state.directives.some((directive) => directive.kind === "yaml")) throwError(state, "duplication of %YAML directive");
    if (args.length !== 1) throwError(state, "YAML directive accepts exactly one argument");
    const match = /^([0-9]+)\.([0-9]+)$/.exec(args[0]);
    if (match === null) throwError(state, "ill-formed argument of the YAML directive");
    if (parseInt(match[1], 10) !== 1) throwError(state, "unacceptable YAML version of the document");
    state.directives.push({
      kind: "yaml",
      version: args[0]
    });
  } else if (name === "TAG") {
    if (args.length !== 2) throwError(state, "TAG directive accepts exactly two arguments");
    const [handle, prefix] = args;
    if (!PATTERN_TAG_HANDLE.test(handle)) throwError(state, "ill-formed tag handle (first argument) of the TAG directive");
    if (HAS_OWN.call(state.tagHandlers, handle)) throwError(state, `there is a previously declared suffix for "${handle}" tag handle`);
    if (!PATTERN_TAG_PREFIX.test(prefix)) throwError(state, "ill-formed tag prefix (second argument) of the TAG directive");
    state.tagHandlers[handle] = prefix;
    state.directives.push({
      kind: "tag",
      handle,
      prefix
    });
  }
  return true;
}
function readDocument(state) {
  state.directives = [];
  state.tagHandlers = /* @__PURE__ */ Object.create(null);
  let hasDirectives = false;
  skipSeparationSpace(state, true);
  while (readDirective(state)) {
    hasDirectives = true;
    skipSeparationSpace(state, true);
  }
  let explicitStart = false;
  let explicitEnd = false;
  let allowCompact = true;
  if (state.lineIndent === 0 && state.input.charCodeAt(state.position) === 45 && state.input.charCodeAt(state.position + 1) === 45 && state.input.charCodeAt(state.position + 2) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 3))) {
    explicitStart = true;
    const markerLine = state.line;
    state.position += 3;
    skipSeparationSpace(state, true);
    allowCompact = state.line > markerLine;
  } else if (hasDirectives) throwError(state, "directives end mark is expected");
  const documentEventIndex = state.events.length;
  if (!explicitStart && state.position === state.lineStart && state.input.charCodeAt(state.position) === 46 && testDocumentSeparator(state)) {
    state.position += 3;
    skipSeparationSpace(state, true);
    return;
  }
  addDocumentEvent(state, explicitStart, false);
  if (!parseNode(state, state.lineIndent - 1, CONTEXT_BLOCK_OUT, false, allowCompact, allowCompact)) addEmptyScalarEvent(state);
  skipSeparationSpace(state, true);
  if (state.position === state.lineStart && testDocumentSeparator(state)) {
    explicitEnd = state.input.charCodeAt(state.position) === 46;
    if (explicitEnd) {
      const markerLine = state.line;
      state.position += 3;
      skipSeparationSpace(state, true);
      if (state.line === markerLine && state.position < state.length) throwError(state, "end of the stream or a document separator is expected");
    }
  }
  const documentEvent = state.events[documentEventIndex];
  if (documentEvent?.type === EVENT_ID.DOCUMENT) documentEvent.explicitEnd = explicitEnd;
  addPopEvent(state);
  if (!explicitEnd && state.position < state.length && !testDocumentBoundary(state)) throwError(state, "end of the stream or a document separator is expected");
}
function parseEvents(input, options) {
  const length = input.length;
  const state = {
    ...DEFAULT_PARSER_OPTIONS,
    ...options,
    input: `${input}\0`,
    length,
    position: 0,
    line: 0,
    lineStart: 0,
    lineIndent: 0,
    firstTabInLine: -1,
    depth: 0,
    directives: [],
    tagHandlers: /* @__PURE__ */ Object.create(null),
    events: []
  };
  const nullpos = input.indexOf("\0");
  if (nullpos !== -1) YAMLException.throwAt(input, nullpos, "null byte is not allowed in input", state.filename);
  while (state.position < state.length) {
    skipByteOrderMark(state);
    skipSeparationSpace(state, true);
    if (state.position >= state.length) break;
    const documentStart = state.position;
    readDocument(state);
    if (state.position === documentStart)
      throwError(state, "can not read a document");
  }
  return state.events;
}
var DEFAULT_LOAD_OPTIONS = {
  ...DEFAULT_PARSER_OPTIONS,
  ...DEFAULT_CONSTRUCTOR_OPTIONS
};
function loadDocuments(input, options = {}) {
  const opts = {
    ...DEFAULT_LOAD_OPTIONS,
    ...options
  };
  const source = String(input);
  const PARSER_OPT_KEYS = Object.keys(DEFAULT_PARSER_OPTIONS);
  const CONSTRUCTOR_OPT_KEYS = Object.keys(DEFAULT_CONSTRUCTOR_OPTIONS);
  return constructFromEvents(parseEvents(source, pick(opts, PARSER_OPT_KEYS)), {
    ...pick(opts, CONSTRUCTOR_OPT_KEYS),
    source
  });
}
function load(input, options) {
  const documents = loadDocuments(input, options);
  if (documents.length === 0) throw new YAMLException("expected a document, but the input is empty");
  if (documents.length === 1) return documents[0];
  throw new YAMLException("expected a single document in the stream, but found more");
}
function hasBit(mask, bit) {
  return (mask & 1 << bit) !== 0;
}
var DEFAULT_SCALAR_STYLE_RULES = {
  applyQuoteFlowKeysOption,
  doubleQuoteForInvisibles,
  doubleQuoteWhitespaceOnly,
  applyForceQuotesOption,
  tryLongOrMultilineAsBlock,
  quoteInvalidPlain,
  fallbackToDoubleQuoted
};
function _preferredQuotedStyle(layout) {
  if (layout.presenterOptions.quoteStyle === "single" && hasBit(layout.allowedStylesMask, SCALAR_STYLE.SINGLE_QUOTED)) return SCALAR_STYLE.SINGLE_QUOTED;
  return SCALAR_STYLE.DOUBLE_QUOTED;
}
function applyQuoteFlowKeysOption(layout) {
  if (!layout.presenterOptions.quoteFlowKeys) return;
  if (!layout.isKey || !layout.flowOnly || layout.style !== SCALAR_STYLE.PLAIN) return;
  layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
function doubleQuoteForInvisibles(layout) {
  if (layout.style === SCALAR_STYLE.PLAIN && /[\t\x7F-\xA0\u2028\u2029\uFEFF\uFFFE\uFFFF]/.test(layout.node.value)) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
function doubleQuoteWhitespaceOnly(layout) {
  if (layout.style === SCALAR_STYLE.PLAIN && /^\s+$/.test(layout.node.value)) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
function applyForceQuotesOption(layout) {
  if (!layout.presenterOptions.forceQuotes) return;
  if (layout.isKey || layout.style !== SCALAR_STYLE.PLAIN) return;
  if (layout.node.tag !== layout.presenterOptions.schema.defaultScalarTag.tagName) return;
  layout.style = layout.node.value.includes("\n") ? SCALAR_STYLE.DOUBLE_QUOTED : _preferredQuotedStyle(layout);
}
function tryLongOrMultilineAsBlock(layout) {
  if (layout.style !== SCALAR_STYLE.PLAIN || layout.isKey) return;
  const value = layout.node.value;
  const multiline = value.indexOf("\n") !== -1;
  if (!hasBit(layout.allowedStylesMask, SCALAR_STYLE.LITERAL_BLOCK)) {
    if (multiline) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
    return;
  }
  const w = layout.presenterOptions.lineWidth;
  if (w === -1) {
    if (multiline) layout.style = SCALAR_STYLE.LITERAL_BLOCK;
    return;
  }
  const availableWidth = Math.max(Math.min(w, 40), w - layout.shiftOfContent);
  let position = 0;
  let shouldFold = false;
  while (position <= value.length) {
    let lineEnd = value.length;
    const nextLineBreak = value.indexOf("\n", position);
    if (nextLineBreak !== -1) lineEnd = nextLineBreak;
    const line = value.slice(position, lineEnd);
    if (line.length > availableWidth && line[0] !== " " && / [^ \t]/.test(line)) shouldFold = true;
    if (nextLineBreak === -1) break;
    position = nextLineBreak + 1;
  }
  if (shouldFold) layout.style = SCALAR_STYLE.FOLDED_BLOCK;
  else if (multiline) layout.style = SCALAR_STYLE.LITERAL_BLOCK;
}
function quoteInvalidPlain(layout) {
  if (layout.style === SCALAR_STYLE.PLAIN && !hasBit(layout.allowedStylesMask, SCALAR_STYLE.PLAIN)) layout.style = _preferredQuotedStyle(layout);
}
function fallbackToDoubleQuoted(layout) {
  if (!hasBit(layout.allowedStylesMask, layout.style)) layout.style = SCALAR_STYLE.DOUBLE_QUOTED;
}
var SRC_C_PRINTABLE = "[\\x09\\x0A\\x0D\\x20-\\x7E\\x85\\xA0-\\uD7FF\\uE000-\\uFFFD\\u{10000}-\\u{10FFFF}]";
var SRC_B_CHAR = "[\\n\\r]";
var SRC_C_BYTE_ORDER_MARK = "\\uFEFF";
var SRC_S_WHITE = "[ \\t]";
var SRC_NB_CHAR = `(?:(?!(?:${SRC_B_CHAR}|${SRC_C_BYTE_ORDER_MARK}))${SRC_C_PRINTABLE})`;
var SRC_NS_CHAR = `(?:(?!${SRC_S_WHITE})${SRC_NB_CHAR})`;
var SRC_NB_JSON = "[\\x09\\x20-\\uD7FF\\uE000-\\uFFFF\\u{10000}-\\u{10FFFF}]";
var SRC_C_INDICATOR = "[-?:,\\[\\]{}#&*!|>'\"%@`]";
var SRC_C_FLOW_INDICATOR = "[,\\[\\]{}]";
var SRC_NS_PLAIN_SAFE_FLOW_OUT = SRC_NS_CHAR;
var SRC_NS_PLAIN_SAFE_FLOW_IN = `(?:(?!${SRC_C_FLOW_INDICATOR})${SRC_NS_CHAR})`;
var SRC_NS_PLAIN_FIRST_FLOW_OUT = `(?:(?:(?!${SRC_C_INDICATOR})${SRC_NS_CHAR})|[?:-](?=${SRC_NS_PLAIN_SAFE_FLOW_OUT}))`;
var SRC_NS_PLAIN_FIRST_FLOW_IN = `(?:(?:(?!${SRC_C_INDICATOR})${SRC_NS_CHAR})|[?:-](?=${SRC_NS_PLAIN_SAFE_FLOW_IN}))`;
var SRC_NS_PLAIN_CHAR_FLOW_OUT = `(?:(?:(?![:#])${SRC_NS_PLAIN_SAFE_FLOW_OUT})|:(?=${SRC_NS_PLAIN_SAFE_FLOW_OUT}))#*`;
var SRC_NS_PLAIN_CHAR_FLOW_IN = `(?:(?:(?![:#])${SRC_NS_PLAIN_SAFE_FLOW_IN})|:(?=${SRC_NS_PLAIN_SAFE_FLOW_IN}))#*`;
var SRC_NB_NS_PLAIN_IN_LINE_FLOW_OUT = `(?:${SRC_S_WHITE}*${SRC_NS_PLAIN_CHAR_FLOW_OUT})*`;
var SRC_NB_NS_PLAIN_IN_LINE_FLOW_IN = `(?:${SRC_S_WHITE}*${SRC_NS_PLAIN_CHAR_FLOW_IN})*`;
var SRC_NS_PLAIN_ONE_LINE_FLOW_OUT = `${SRC_NS_PLAIN_FIRST_FLOW_OUT}#*${SRC_NB_NS_PLAIN_IN_LINE_FLOW_OUT}`;
var SRC_NS_PLAIN_ONE_LINE_FLOW_IN = `${SRC_NS_PLAIN_FIRST_FLOW_IN}#*${SRC_NB_NS_PLAIN_IN_LINE_FLOW_IN}`;
var SRC_NS_PLAIN_ONE_LINE_BLOCK_KEY = SRC_NS_PLAIN_ONE_LINE_FLOW_OUT;
var SRC_NS_PLAIN_ONE_LINE_FLOW_KEY = SRC_NS_PLAIN_ONE_LINE_FLOW_IN;
var SRC_S_NS_PLAIN_NEXT_LINE_FLOW_OUT = `\\n+${SRC_NS_PLAIN_CHAR_FLOW_OUT}${SRC_NB_NS_PLAIN_IN_LINE_FLOW_OUT}`;
var SRC_S_NS_PLAIN_NEXT_LINE_FLOW_IN = `\\n+${SRC_NS_PLAIN_CHAR_FLOW_IN}${SRC_NB_NS_PLAIN_IN_LINE_FLOW_IN}`;
var SRC_NS_PLAIN_MULTI_LINE_FLOW_OUT = `${SRC_NS_PLAIN_ONE_LINE_FLOW_OUT}(?:${SRC_S_NS_PLAIN_NEXT_LINE_FLOW_OUT})*`;
var SRC_NS_PLAIN_MULTI_LINE_FLOW_IN = `${SRC_NS_PLAIN_ONE_LINE_FLOW_IN}(?:${SRC_S_NS_PLAIN_NEXT_LINE_FLOW_IN})*`;
var NS_PLAIN_FLOW_OUT = new RegExp(`^(?:${SRC_NS_PLAIN_MULTI_LINE_FLOW_OUT})$`, "u");
var NS_PLAIN_FLOW_IN = new RegExp(`^(?:${SRC_NS_PLAIN_MULTI_LINE_FLOW_IN})$`, "u");
var NS_PLAIN_BLOCK_KEY = new RegExp(`^(?:${SRC_NS_PLAIN_ONE_LINE_BLOCK_KEY})$`, "u");
var NS_PLAIN_FLOW_KEY = new RegExp(`^(?:${SRC_NS_PLAIN_ONE_LINE_FLOW_KEY})$`, "u");
var NB_SINGLE_ONE_LINE = new RegExp(`^(?:${SRC_NB_JSON})*$`, "u");
var NB_SINGLE_MULTI_LINE = new RegExp(`^(?:${SRC_NB_JSON}|\\n)*$`, "u");
var BLOCK_SCALAR_CONTENT = new RegExp(`^(?:${SRC_NB_CHAR}|\\n)*$`, "u");
var DEFAULT_PRESENTER_OPTIONS = {
  indent: 2,
  seqNoIndent: false,
  seqInlineFirst: true,
  lineWidth: 80,
  flowBracketPadding: false,
  flowSkipCommaSpace: false,
  flowSkipColonSpace: false,
  quoteFlowKeys: false,
  quoteStyle: "single",
  forceQuotes: false,
  scalarStyleRules: Object.keys(DEFAULT_SCALAR_STYLE_RULES).map((name) => Reflect.get(DEFAULT_SCALAR_STYLE_RULES, name)),
  tagBeforeAnchor: false
};
var DEFAULT_DUMP_OPTIONS = {
  ...DEFAULT_PRESENTER_OPTIONS,
  schema: DUMP_SCHEMA,
  skipInvalid: false,
  noRefs: false,
  flowLevel: -1,
  sortKeys: false,
  transform: () => {
  }
};
var EVENT_DOCUMENT = EVENT_ID.DOCUMENT;
var EVENT_SEQUENCE = EVENT_ID.SEQUENCE;
var EVENT_MAPPING = EVENT_ID.MAPPING;
var EVENT_SCALAR = EVENT_ID.SCALAR;
var EVENT_ALIAS = EVENT_ID.ALIAS;
var EVENT_POP = EVENT_ID.POP;
var SCALAR_STYLE_PLAIN = SCALAR_STYLE.PLAIN;
var SCALAR_STYLE_SINGLE_QUOTED = SCALAR_STYLE.SINGLE_QUOTED;
var SCALAR_STYLE_DOUBLE_QUOTED = SCALAR_STYLE.DOUBLE_QUOTED;
var SCALAR_STYLE_LITERAL_BLOCK = SCALAR_STYLE.LITERAL_BLOCK;
var SCALAR_STYLE_FOLDED_BLOCK = SCALAR_STYLE.FOLDED_BLOCK;
var COLLECTION_STYLE_BLOCK = COLLECTION_STYLE.BLOCK;
var COLLECTION_STYLE_FLOW = COLLECTION_STYLE.FLOW;
var CHOMPING_CLIP = CHOMPING_MODE.CLIP;
var CHOMPING_STRIP = CHOMPING_MODE.STRIP;
var CHOMPING_KEEP = CHOMPING_MODE.KEEP;

// tools/scripts/_lib/parse-frontmatter.mjs
var FRONTMATTER = /^---\r?\n((?:[^\r\n]*(?:\r?\n))*?)---(?:\r?\n|$)/;
function parseFrontmatter(content) {
  const match = content.match(FRONTMATTER);
  if (!match) return null;
  if (!match[1].trim()) return {};
  const parsed = load(match[1], { schema: JSON_SCHEMA });
  if (parsed == null) return {};
  if (typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new TypeError("Frontmatter must be a YAML mapping");
  }
  const entries = Object.entries(parsed).map(([key, value]) => [key.toLowerCase(), value]);
  if (new Set(entries.map(([key]) => key)).size !== entries.length) {
    throw new TypeError("Frontmatter keys must be unique ignoring case");
  }
  return Object.fromEntries(entries);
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
  const name = path3.basename(String(inputPath));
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
    const pRoot = path3.resolve(pluginRoot);
    if (relative.startsWith(".github/skills/")) {
      candidates.push(path3.resolve(pRoot, relative.slice(".github/".length)));
    } else if (relative.startsWith(".github/agents/_subagents/")) {
      candidates.push(path3.resolve(pRoot, "com.github.copilot/agents", path3.basename(relative)));
    } else if (relative.startsWith("tools/scripts/")) {
      candidates.push(path3.resolve(pRoot, "server/scripts", relative.slice("tools/scripts/".length)));
    } else if (relative.startsWith("tools/schemas/")) {
      candidates.push(path3.resolve(pRoot, "server/schemas", relative.slice("tools/schemas/".length)));
    }
    candidates.push(path3.resolve(pRoot, relative));
  }
  candidates.push(path3.resolve(root, relative));
  for (const candidate of candidates) {
    if (fs4.existsSync(candidate)) return candidate;
  }
  return candidates[0];
}
function cacheInputs(artifactPath, root = process.cwd(), reviewer) {
  const mode = reviewerMode(reviewer);
  const read = (relative) => fs4.readFileSync(resolvePluginAsset(relative, root));
  const hash = (bytes) => createHash2("sha256").update(bytes).digest("hex");
  let artifact = isPrivatePolicyReference(artifactPath) ? resolvePrivatePolicyReference(root, artifactPath) : path3.resolve(root, artifactPath);
  if (!fs4.existsSync(artifact)) {
    const pdir = projectDirFromPath(artifact);
    if (isLayoutV2(pdir)) {
      artifact = resolveProjectFile(pdir, artifactPath);
    }
  }
  const entries = [];
  const ignored = /* @__PURE__ */ new Set([".git", ".terraform", "node_modules", ".venv", "__pycache__"]);
  const visit = (target) => {
    const stat = fs4.lstatSync(target);
    if (stat.isSymbolicLink()) throw new Error(`Review artifacts cannot contain symlinks: ${target}`);
    if (stat.isDirectory()) {
      for (const name of fs4.readdirSync(target).sort()) {
        if (!ignored.has(name)) visit(path3.join(target, name));
      }
    } else if (stat.isFile()) {
      entries.push([path3.relative(artifact, target).split(path3.sep).join("/"), hash(fs4.readFileSync(target))]);
    } else throw new Error(`Unsupported review artifact: ${target}`);
  };
  visit(artifact);
  if (!entries.length) throw new Error("Review artifact directory contains no files");
  const artifactSha = fs4.lstatSync(artifact).isDirectory() ? hash(JSON.stringify(entries)) : entries[0][1];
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
  const project = execution?.project_name ?? path3.basename(projectDirFromPath(path3.resolve(root, doc.challenged_artifact)));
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
          const resolved = isPrivatePolicyReference(input.path) ? resolvePrivatePolicyReference(root, input.path, project) : path3.resolve(root, input.path);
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
  if (!fs4.existsSync(dir)) return acc;
  for (const entry of fs4.readdirSync(dir, { withFileTypes: true })) {
    const full = path3.join(dir, entry.name);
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
  let effectiveRoot = path3.resolve(workspaceRoot);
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
    if (values.root !== void 0) effectiveRoot = path3.resolve(values.root);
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
        const draft = JSON.parse(fs4.readFileSync(values["finding-ids"], "utf8"));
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
          const stat = fs4.statSync(target);
          if (target === values.root && !stat.isDirectory()) {
            throw new Error("--root must be a directory");
          }
          if (stat.isFile()) {
            files.add(path3.resolve(target));
          } else if (stat.isDirectory()) {
            for (const file of walk(target)) files.add(path3.resolve(file));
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
      raw = fs4.readFileSync(file, "utf-8");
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
if (!globalThis.__APEX_MCP_BUNDLED__ && process.argv[1] && path3.basename(process.argv[1]) === "validate-challenger-findings.mjs" && path3.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(runValidator());
}

// tools/scripts/record-review.mjs
var nonempty = (value) => typeof value === "string" && value.trim().length > 0;
var object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
var ACTIVE_REVIEW_LENSES = /* @__PURE__ */ new Set([
  "comprehensive",
  "security-governance",
  "architecture-reliability",
  "cost-feasibility",
  "governance-reconciliation"
]);
var ACTIVE_ARTIFACT_TYPES = /* @__PURE__ */ new Set([
  "requirements",
  "architecture",
  "implementation-plan",
  "governance-constraints",
  "cost-estimate",
  "iac-code",
  "design-adr",
  "deployment-preview"
]);
var requireEvidence = (condition, message) => {
  if (!condition) throw new Error(message);
};
function exactly(events, type) {
  const matches = events.filter((event) => event.type === type);
  requireEvidence(matches.length === 1, `Exactly one ${type} is required`);
  return matches[0];
}
function isCompleteReviewEntry(entry) {
  if (!object(entry)) return false;
  if (Object.keys(entry).some((key) => key !== key.trim())) return false;
  return entry.schema_version === "1.0" && nonempty(entry.challenged_artifact) && ACTIVE_ARTIFACT_TYPES.has(entry.artifact_type) && ACTIVE_REVIEW_LENSES.has(entry.review_focus) && Number.isInteger(entry.pass_number) && entry.pass_number > 0 && ["APPROVED", "NEEDS_REVISION", "BLOCKED"].includes(entry.overall_assessment) && Array.isArray(entry.findings) && (!Object.hasOwn(entry, "cache_inputs") || object(entry.cache_inputs));
}
function isCompleteReviewDoc(doc) {
  if (!object(doc)) return false;
  if (Array.isArray(doc.batch_results)) {
    return doc.batch_results.length > 0 && doc.batch_results.every(isCompleteReviewEntry);
  }
  return isCompleteReviewEntry(doc);
}
function parseReviewJson(content) {
  requireEvidence(nonempty(content), "Final JSON response is empty");
  const trimmed = content.trim();
  try {
    const parsed = JSON.parse(trimmed);
    requireEvidence(object(parsed), "Final response must be a JSON object");
    return parsed;
  } catch {
  }
  const candidates = [];
  const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi;
  for (const match of trimmed.matchAll(fenceRegex)) {
    try {
      const parsed = JSON.parse(match[1].trim());
      if (object(parsed)) candidates.push(parsed);
    } catch {
    }
  }
  if (candidates.length === 0) {
    let depth = 0;
    let start = -1;
    let inString = false;
    let escaped = false;
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === "{") {
        if (depth === 0) start = i;
        depth++;
      } else if (ch === "}" && depth > 0) {
        depth--;
        if (depth === 0 && start !== -1) {
          try {
            const parsed = JSON.parse(trimmed.slice(start, i + 1));
            if (object(parsed)) candidates.push(parsed);
          } catch {
          }
          start = -1;
        }
      }
    }
  }
  if (candidates.length > 1) {
    const complete = candidates.filter(isCompleteReviewDoc);
    if (complete.length === 1) return complete[0];
  }
  requireEvidence(
    candidates.length === 1,
    candidates.length > 1 ? "Final response must contain one unambiguous JSON review object" : "Final response must be one raw JSON object without Markdown fences or prose"
  );
  return candidates[0];
}
function stripHexWhitespace(value) {
  if (typeof value !== "string") return value;
  const compact = value.replace(/\s+/g, "");
  return /^[0-9a-f]{64}$/i.test(compact) ? compact : value;
}
function normalizeReviewDoc(doc, input, root) {
  const entries = Array.isArray(doc.batch_results) ? doc.batch_results : [doc];
  for (const entry of entries) {
    if (!object(entry)) continue;
    if (nonempty(entry.challenged_artifact) && nonempty(input?.artifact_path) && path4.resolve(root, entry.challenged_artifact) === path4.resolve(root, input.artifact_path)) {
      entry.challenged_artifact = input.artifact_path;
    }
    if (object(input?.cache_inputs) && !Object.hasOwn(entry, "cache_inputs")) {
      entry.cache_inputs = structuredClone(input.cache_inputs);
    } else if (object(entry.cache_inputs)) {
      for (const [k, v] of Object.entries(entry.cache_inputs)) {
        if (/(?:_sha|_hash)$/.test(k) && typeof v === "string") {
          entry.cache_inputs[k] = stripHexWhitespace(v);
        }
      }
    }
    if (Array.isArray(input?.supporting_inputs) && !Object.hasOwn(entry, "supporting_inputs")) {
      entry.supporting_inputs = structuredClone(input.supporting_inputs);
    } else if (Array.isArray(entry.supporting_inputs)) {
      for (const item of entry.supporting_inputs) {
        if (object(item) && typeof item.sha256 === "string") {
          item.sha256 = stripHexWhitespace(item.sha256);
        }
      }
    }
    if (!Array.isArray(entry.findings)) continue;
    for (const finding of entry.findings) {
      if (!object(finding)) continue;
      if (typeof finding.traces_to === "string") {
        finding.traces_to = finding.traces_to.trim() ? [finding.traces_to] : [];
      }
      if (object(finding.suggested_fix) && nonempty(finding.suggested_fix.artifact_path) && nonempty(input?.artifact_path) && path4.resolve(root, finding.suggested_fix.artifact_path) === path4.resolve(root, input.artifact_path)) {
        finding.suggested_fix.artifact_path = input.artifact_path;
      }
      if (nonempty(finding.category) && nonempty(finding.claim) && nonempty(finding.artifact_section)) {
        finding.id = findingId(finding);
      }
    }
    for (const [field, severity] of [
      ["must_fix_count", "must_fix"],
      ["should_fix_count", "should_fix"],
      ["suggestion_count", "suggestion"]
    ]) {
      entry[field] = entry.findings.filter((finding) => object(finding) && finding.severity === severity).length;
    }
  }
}
function parseLeadingJsonObject(text) {
  const trimmed = String(text ?? "").trimStart();
  if (!trimmed.startsWith("{")) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        const parsed = JSON.parse(trimmed.slice(0, i + 1));
        return object(parsed) ? parsed : null;
      }
    }
  }
  return null;
}
function parseReviewEnvelopeHeader(prompt) {
  if (typeof prompt !== "string") return null;
  const inlineMatch = prompt.match(/^APEX_REVIEW\r?\n/);
  if (inlineMatch) {
    try {
      const parsed = parseLeadingJsonObject(prompt.slice(inlineMatch[0].length));
      return parsed ? { kind: "inline", payload: parsed } : null;
    } catch {
      return null;
    }
  }
  const fileMatch = prompt.match(/^APEX_REVIEW_FILE\r?\n/);
  if (fileMatch) {
    try {
      const parsed = parseLeadingJsonObject(prompt.slice(fileMatch[0].length));
      return parsed ? { kind: "file", payload: parsed } : null;
    } catch {
      return null;
    }
  }
  return null;
}
function matchesRequest(prompt, requestId) {
  const header = parseReviewEnvelopeHeader(prompt);
  return Boolean(header && header.payload.request_id === requestId);
}
function loadVerifiedReviewFileEnvelope(envelope, root) {
  const allowedKeys = /* @__PURE__ */ new Set([
    "request_id",
    "project_name",
    "step",
    "review_depth",
    "request_path",
    "request_sha256",
    "private_inputs"
  ]);
  for (const key of Object.keys(envelope)) {
    requireEvidence(allowedKeys.has(key), `Unsupported APEX_REVIEW_FILE field: ${key}`);
  }
  requireEvidence(
    nonempty(envelope.request_id) && nonempty(envelope.project_name) && nonempty(envelope.step) && ["default", "deep"].includes(envelope.review_depth) && nonempty(envelope.request_path) && /^[a-f0-9]{64}$/.test(envelope.request_sha256 ?? ""),
    "APEX_REVIEW_FILE requires request_id, project_name, step, review_depth, request_path, and 64-hex request_sha256"
  );
  const resolvedRoot = path4.resolve(root);
  const realRoot = fs5.realpathSync(root);
  let normalizedRequestPath = String(envelope.request_path).trim();
  if (path4.isAbsolute(normalizedRequestPath)) {
    const candidate = path4.resolve(normalizedRequestPath);
    const relFromResolved = path4.relative(resolvedRoot, candidate);
    const relFromReal = path4.relative(realRoot, candidate);
    const rel = relFromResolved !== "" && !relFromResolved.startsWith("..") && !path4.isAbsolute(relFromResolved) ? relFromResolved : relFromReal;
    requireEvidence(
      rel !== "" && !rel.startsWith("..") && !path4.isAbsolute(rel),
      "APEX_REVIEW_FILE request_path must be a normalized workspace-relative path"
    );
    normalizedRequestPath = rel.split(path4.sep).join("/");
  } else {
    normalizedRequestPath = normalizedRequestPath.replace(/\\/g, "/");
  }
  requireEvidence(
    !path4.isAbsolute(normalizedRequestPath) && !normalizedRequestPath.includes("\\") && !normalizedRequestPath.split("/").some((part) => ["", ".", ".."].includes(part)),
    "APEX_REVIEW_FILE request_path must be a normalized workspace-relative path"
  );
  let cursor = realRoot;
  for (const part of normalizedRequestPath.split("/")) {
    cursor = path4.join(cursor, part);
    const stat = fs5.lstatSync(cursor);
    requireEvidence(!stat.isSymbolicLink(), "APEX_REVIEW_FILE request_path must not traverse symlinks");
  }
  requireEvidence(fs5.statSync(cursor).isFile(), "APEX_REVIEW_FILE request_path must be a regular file");
  const rawBytes = fs5.readFileSync(cursor);
  const actualSha = createHash3("sha256").update(rawBytes).digest("hex");
  requireEvidence(
    actualSha === envelope.request_sha256,
    "APEX_REVIEW_FILE request_sha256 does not match current request file bytes"
  );
  const input = JSON.parse(rawBytes.toString("utf8"));
  requireEvidence(object(input), "Saved review request file must contain one JSON object");
  requireEvidence(
    nonempty(input.project_name) && cursor.startsWith(`${path4.join(realRoot, "agent-output", input.project_name, "_meta")}${path4.sep}`),
    "APEX_REVIEW_FILE request_path must reside under agent-output/<project_name>/_meta/"
  );
  requireEvidence(
    input.request_id === envelope.request_id && input.project_name === envelope.project_name && input.step === envelope.step && input.review_depth === envelope.review_depth,
    "APEX_REVIEW_FILE header fields differ from the saved review request"
  );
  requireEvidence(
    !Object.hasOwn(input, "private_inputs"),
    "Saved review request must not persist literal private_inputs"
  );
  if (envelope.private_inputs !== void 0) {
    input.private_inputs = structuredClone(envelope.private_inputs);
  }
  return input;
}
function resolveReviewer(events, requestId) {
  const dispatches = events.filter((event) => {
    if (event.type !== "tool.execution_start" || event.data?.toolName !== "task") return false;
    const args = event.data.arguments;
    return isRecordedReviewer(args?.agent_type) && matchesRequest(args.prompt, requestId);
  });
  if (dispatches.length === 0) {
    const requests = events.filter(
      (event) => event.type === "user.message" && matchesRequest(event.data?.content, requestId)
    );
    const starts2 = events.filter(
      (event) => event.type === "subagent.started" && isRecordedReviewer(event.data?.agentName) && event.data?.executionMode === "sync" && event.data?.resumable === false && nonempty(event.agentId) && nonempty(event.data?.toolCallId) && requests.some((request) => request.agentId === event.agentId)
    );
    requireEvidence(
      requests.length === 1 && starts2.length === 1,
      "Request ID must identify exactly one review dispatch in --events"
    );
    return { workerId: starts2[0].agentId, parentId: starts2[0].data.parentId ?? "root" };
  }
  requireEvidence(dispatches.length === 1, "Request ID must identify exactly one review dispatch in --events");
  const dispatch = dispatches[0];
  const starts = events.filter(
    (event) => event.type === "subagent.started" && event.data?.toolCallId === dispatch.data.toolCallId && event.data?.agentName === dispatch.data.arguments.agent_type && nonempty(event.agentId)
  );
  requireEvidence(starts.length === 1, "Review dispatch must identify exactly one worker");
  return { workerId: starts[0].agentId, parentId: dispatch.agentId ?? "root" };
}
function parseEvents2(eventsPath, { allowTrailingPartial = false } = {}) {
  requireEvidence(path4.isAbsolute(eventsPath), "--events must be an absolute native events.jsonl path");
  const rawLines = fs5.readFileSync(eventsPath, "utf8").split(/\r?\n/);
  const nonEmpty = rawLines.filter((line) => line.trim());
  const events = [];
  for (const [index, line] of nonEmpty.entries()) {
    try {
      const event = JSON.parse(line);
      requireEvidence(object(event), "not an event object");
      events.push(event);
    } catch (error) {
      if (allowTrailingPartial && index === nonEmpty.length - 1 && rawLines.at(-1)?.trim() === line.trim()) break;
      throw new Error(`Invalid event record ${index + 1}: ${error.message}`, { cause: error });
    }
  }
  return events;
}
function hasRequestCandidate(events, requestId) {
  const hasDispatch = events.some((event) => {
    if (event.type !== "tool.execution_start" || event.data?.toolName !== "task") return false;
    const args = event.data.arguments;
    return isRecordedReviewer(args?.agent_type) && matchesRequest(args.prompt, requestId);
  });
  if (hasDispatch) return true;
  const requests = events.filter(
    (event) => event.type === "user.message" && matchesRequest(event.data?.content, requestId)
  );
  return requests.length > 0 && events.some(
    (event) => event.type === "subagent.started" && isRecordedReviewer(event.data?.agentName) && event.data?.executionMode === "sync" && event.data?.resumable === false && nonempty(event.agentId) && nonempty(event.data?.toolCallId) && requests.some((request) => request.agentId === event.agentId)
  );
}
function resolveEventsFromDir(eventsDir, requestId, { allowTrailingPartial = true } = {}) {
  requireEvidence(
    nonempty(eventsDir) && path4.isAbsolute(eventsDir) && !eventsDir.split(/[\\/]/).includes(".."),
    "--events-dir must be a normalized absolute directory path"
  );
  requireEvidence(nonempty(requestId), "--events-dir requires --request-id");
  const dirStat = fs5.lstatSync(eventsDir);
  requireEvidence(!dirStat.isSymbolicLink() && dirStat.isDirectory(), "--events-dir must be a real directory");
  const candidates = [];
  const direct = path4.join(eventsDir, "events.jsonl");
  if (fs5.existsSync(direct)) {
    const stat = fs5.lstatSync(direct);
    requireEvidence(!stat.isSymbolicLink(), "Symlinked events.jsonl in --events-dir is forbidden");
    if (stat.isFile()) candidates.push(direct);
  }
  const entries = fs5.readdirSync(eventsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  requireEvidence(entries.length <= 2e3, "--events-dir exceeds bounded session scan limit");
  for (const entry of entries) {
    if (entry.name === "events.jsonl") continue;
    const childPath = path4.join(eventsDir, entry.name);
    const childStat = fs5.lstatSync(childPath);
    if (childStat.isSymbolicLink()) continue;
    if (!childStat.isDirectory()) continue;
    const nested = path4.join(childPath, "events.jsonl");
    try {
      const nestedStat = fs5.lstatSync(nested);
      requireEvidence(!nestedStat.isSymbolicLink(), "Symlinked nested events.jsonl in --events-dir is forbidden");
      if (nestedStat.isFile()) candidates.push(nested);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  const matches = [];
  for (const candidate of candidates) {
    const parsed = parseEvents2(candidate, { allowTrailingPartial });
    if (hasRequestCandidate(parsed, requestId)) matches.push(candidate);
  }
  requireEvidence(
    matches.length === 1,
    matches.length > 1 ? `Ambiguous request ID ${requestId} matched multiple session logs in --events-dir` : `Request ID ${requestId} was not found in --events-dir`
  );
  return matches[0];
}
function resolveRootHookDispatch(events, call) {
  const preStarts = events.filter(
    (event) => event.type === "hook.start" && event.data?.hookType === "preToolUse" && (event.agentId ?? "root") === "root" && Array.isArray(event.data?.input?.toolCalls) && event.data.input.toolCalls.some((item) => item?.id === call)
  );
  const preStart = exactly(preStarts, "hook.start");
  const toolCalls = preStart.data.input.toolCalls.filter((item) => item?.id === call);
  requireEvidence(
    toolCalls.length === 1 && nonempty(preStart.data?.hookInvocationId),
    "Exactly one preToolUse toolCall record is required"
  );
  const preEnds = events.filter(
    (event) => event.type === "hook.end" && event.data?.hookType === "preToolUse" && (event.agentId ?? "root") === "root" && event.data?.hookInvocationId === preStart.data.hookInvocationId
  );
  const preEnd = exactly(preEnds, "hook.end");
  const postStarts = events.filter(
    (event) => event.type === "hook.start" && event.data?.hookType === "postToolUse" && (event.agentId ?? "root") === "root" && event.data?.input?.toolCallId === call
  );
  const postStart = exactly(postStarts, "hook.start");
  requireEvidence(nonempty(postStart.data?.hookInvocationId), "postToolUse hookInvocationId is required");
  const postEnds = events.filter(
    (event) => event.type === "hook.end" && event.data?.hookType === "postToolUse" && (event.agentId ?? "root") === "root" && event.data?.hookInvocationId === postStart.data.hookInvocationId
  );
  const postEnd = exactly(postEnds, "hook.end");
  const callSpec = toolCalls[0];
  requireEvidence(
    preEnd.data?.success === true && postEnd.data?.success === true && callSpec?.name === "task" && postStart.data?.input?.toolName === "task" && isDeepStrictEqual2(postStart.data?.input?.toolArgs, callSpec.args) && postStart.data?.input?.toolResult?.resultType === "success",
    "Root hook dispatch and completion must match one successful task invocation"
  );
  return {
    args: callSpec.args,
    dispatchEvents: [preStart, preEnd, postStart, postEnd],
    orderedBounds: [preStart, preEnd, postStart, postEnd]
  };
}
function extractReview(events, workerId, parentId, { root = process.cwd() } = {}) {
  requireEvidence(
    nonempty(workerId) && nonempty(parentId) && workerId !== parentId && workerId !== "root",
    "Exact distinct worker and parent identities are required"
  );
  const worker = events.filter((event) => event.agentId === workerId);
  const start = exactly(worker, "subagent.started");
  const configured = exactly(worker, "subagent.configured");
  const completed = exactly(worker, "subagent.completed");
  const reviewer = start.data?.agentName;
  const call = start.data?.toolCallId;
  const effectiveParent = start.data?.parentId ?? (parentId === "root" && start.data?.resumable === false ? "root" : void 0);
  const oneShotConfig = object(configured.data) && (configured.data.multiTurn !== true || start.data?.executionMode === "sync" && start.data?.resumable === false);
  requireEvidence(
    nonempty(call) && isRecordedReviewer(reviewer) && start.data.executionMode === "sync" && effectiveParent === parentId && oneShotConfig && completed.data?.toolCallId === call && nonempty(completed.timestamp) && Number.isFinite(Date.parse(completed.timestamp)),
    "Attributed one-shot configuration, identity, parent, or completion is invalid"
  );
  const linked = events.filter((event) => event.data?.toolCallId === call);
  requireEvidence(
    exactly(linked, "subagent.started") === start && exactly(linked, "subagent.completed") === completed,
    "Dispatch must identify exactly one worker and completion"
  );
  const hasNativeTaskEvents = linked.some(
    (event) => event.type === "tool.execution_start" || event.type === "tool.execution_complete"
  );
  let args;
  let dispatch;
  let finished;
  let rootHookBounds = null;
  let parentBoundaryEvents;
  if (hasNativeTaskEvents || parentId !== "root") {
    dispatch = exactly(linked, "tool.execution_start");
    finished = exactly(linked, "tool.execution_complete");
    args = dispatch.data.arguments;
    requireEvidence(
      dispatch.data.toolName === "task" && (dispatch.agentId ?? "root") === parentId && object(args) && args.agent_type === reviewer && (!Object.hasOwn(args, "mode") || args.mode === "sync") && !["model", "reasoning_effort", "context_tier"].some((key) => Object.hasOwn(args, key)) && (finished.agentId ?? "root") === parentId && finished.data.success === true,
      "Exactly one successful matching parent task dispatch without caller overrides is required"
    );
    parentBoundaryEvents = [finished];
  } else {
    requireEvidence(
      start.data?.parentId === void 0 && start.data?.resumable === false,
      "Root buffered review dispatch requires one-shot root subagent telemetry"
    );
    const rootHook = resolveRootHookDispatch(events, call);
    args = rootHook.args;
    rootHookBounds = rootHook.orderedBounds;
    parentBoundaryEvents = rootHook.dispatchEvents;
    requireEvidence(
      object(args) && args.agent_type === reviewer && (!Object.hasOwn(args, "mode") || args.mode === "sync") && !["model", "reasoning_effort", "context_tier"].some((key) => Object.hasOwn(args, key)),
      "Exactly one successful matching parent task dispatch without caller overrides is required"
    );
  }
  const envelopeHeader = parseReviewEnvelopeHeader(args.prompt);
  requireEvidence(
    Boolean(envelopeHeader),
    "Task prompt must be APEX_REVIEW or APEX_REVIEW_FILE followed by one JSON object"
  );
  const input = envelopeHeader.kind === "file" ? loadVerifiedReviewFileEnvelope(envelopeHeader.payload, root) : envelopeHeader.payload;
  requireEvidence(object(input), "Review input must be an object");
  requireEvidence(
    nonempty(input.request_id) && nonempty(input.step) && ["default", "deep"].includes(input.review_depth),
    "Review request_id, step and review_depth must be explicit"
  );
  const user = exactly(worker, "user.message");
  const turns = [];
  const turnIds = /* @__PURE__ */ new Set();
  let active;
  for (const event of worker) {
    const data = event.data ?? {};
    if (event.type === "assistant.turn_start") {
      requireEvidence(
        !active && nonempty(data.turnId) && !turnIds.has(data.turnId) && data.interactionId === user.data?.interactionId && data.parentToolCallId === call,
        "Worker turns require unique linked identities without overlap"
      );
      turnIds.add(data.turnId);
      active = { start: event, responses: [] };
      turns.push(active);
    } else if (["assistant.message", "assistant.turn_end"].includes(event.type)) {
      requireEvidence(
        active && data.turnId === active.start.data.turnId && (event.type === "assistant.message" ? data.parentToolCallId === void 0 || data.parentToolCallId === call : data.parentToolCallId === call) && (event.type === "assistant.message" ? data.interactionId === user.data?.interactionId : data.interactionId === void 0 || data.interactionId === user.data?.interactionId),
        "Worker interaction lacks exact linked identity or final response"
      );
      if (event.type === "assistant.message") active.responses.push(event);
      else {
        requireEvidence(active.responses.length > 0, "Completed worker turn lacks an assistant response");
        active.end = event;
        active = void 0;
      }
    }
  }
  requireEvidence(turns.length > 0 && !active, "Worker interaction has missing or incomplete turns");
  const turnStart = turns[0].start;
  const responses = worker.filter((event) => event.type === "assistant.message");
  const rawFinals = responses.filter(
    (event) => !event.data?.toolRequests || Array.isArray(event.data.toolRequests) && !event.data.toolRequests.length
  );
  const finals = rawFinals.length > 1 ? rawFinals.filter((event) => nonempty(event.data?.content)) : rawFinals;
  requireEvidence(finals.length === 1, "Exactly one unambiguous final assistant response is required");
  const response = finals[0];
  requireEvidence(
    user.data?.content === args.prompt && nonempty(user.data.source) && nonempty(user.data.parentAgentTaskId) && nonempty(user.data.interactionId) && nonempty(user.data.turnId) && turnStart.data.turnId === user.data.turnId && responses.every(
      (event) => event.data.toolRequests === void 0 || Array.isArray(event.data.toolRequests) && event.data.toolRequests.every((request) => object(request))
    ),
    "Worker interaction lacks exact linked identity or final response"
  );
  const ordered = [
    start,
    configured,
    user,
    ...turns.flatMap((turn) => [turn.start, ...turn.responses, turn.end]),
    completed
  ];
  const parentOrdered = rootHookBounds ? events.indexOf(rootHookBounds[0]) < events.indexOf(rootHookBounds[1]) && events.indexOf(rootHookBounds[1]) < events.indexOf(start) && events.indexOf(completed) < events.indexOf(rootHookBounds[2]) && events.indexOf(rootHookBounds[2]) < events.indexOf(rootHookBounds[3]) : events.indexOf(dispatch) < events.indexOf(finished);
  requireEvidence(
    ordered.every((event, index) => index === 0 || events.indexOf(ordered[index - 1]) < events.indexOf(event)) && parentOrdered && responses.at(-1) === response,
    "Dispatch, complete worker interaction, and completion must be ordered"
  );
  const delegate = (name) => typeof name === "string" && /(?:^|[./_-])(task|write_agent|create_session|send_message)$/.test(name);
  requireEvidence(
    !events.some((event) => event.type === "subagent.started" && event.data?.parentId === workerId) && !worker.some(
      (event) => delegate(event.data?.toolName) || event.data?.toolRequests?.some(
        (request) => delegate(request.name ?? request.toolName ?? request.function?.name)
      )
    ),
    "Nested delegation is not allowed"
  );
  for (const event of [...worker, ...parentBoundaryEvents]) {
    if (event.type === "tool.execution_complete" && event !== finished) continue;
    requireEvidence(
      !/(?:^|[._])(?:error|failed|cancelled|aborted)$/.test(event.type) && event.data?.success !== false && !event.data?.error && !event.data?.isError && !event.data?.result?.isError && !["failed", "cancelled", "aborted", "error"].includes(event.data?.status),
      "Review execution contains an error or failed operation"
    );
  }
  const toolEvents = worker.filter(
    (event) => ["tool.execution_start", "tool.execution_complete", "external_tool.requested", "external_tool.completed"].includes(
      event.type
    )
  );
  const recoveredReads = /* @__PURE__ */ new Set();
  let correctedPrivateRead;
  for (const event of toolEvents) {
    const turn = turns.find(
      (candidate) => events.indexOf(candidate.start) < events.indexOf(event) && events.indexOf(event) < events.indexOf(candidate.end)
    );
    requireEvidence(
      turn && (event.data?.turnId === void 0 || event.data.turnId === turn.start.data.turnId) && (event.data?.interactionId === void 0 || event.data.interactionId === user.data.interactionId) && (event.data?.parentToolCallId === void 0 || event.data.parentToolCallId === call),
      "Worker tool activity must be linked to its completed turn"
    );
    const external = event.type.startsWith("external_tool.");
    const linkedTool = worker.filter((candidate) => candidate.data?.toolCallId === event.data?.toolCallId);
    const toolStart = exactly(linkedTool, external ? "external_tool.requested" : "tool.execution_start");
    const toolFinish = exactly(linkedTool, external ? "external_tool.completed" : "tool.execution_complete");
    const successful = (finish) => finish.data?.success === true && !finish.data.error && !finish.data.isError && !finish.data.result?.isError;
    let recovered = false;
    if (!external && !successful(toolFinish)) {
      const readPath = toolStart.data?.arguments?.path;
      const message = toolFinish.data?.error?.message ?? toolFinish.data?.result?.message;
      const errorCode = toolFinish.data?.error?.code ?? toolFinish.data?.result?.code;
      const privateInput = nonempty(readPath) && path4.isAbsolute(readPath) && Array.isArray(input.private_inputs) && input.private_inputs.find(
        (entry) => object(entry) && isPrivatePolicyReference(entry.reference) && nonempty(entry.read_path) && path4.isAbsolute(entry.read_path) && readPath === path4.join(path4.dirname(path4.dirname(entry.read_path)), path4.basename(entry.read_path))
      );
      const privateCorrection = privateInput && (errorCode === void 0 || ["failure", "ENOENT"].includes(errorCode)) && [
        "File not found",
        `File not found: ${readPath}`,
        `Path ${readPath} does not exist. Please provide a valid path.`,
        `ENOENT: no such file or directory, open '${readPath}'`
      ].includes(message) && (correctedPrivateRead === void 0 || correctedPrivateRead === toolFinish.data.toolCallId);
      const retryPath = privateCorrection ? privateInput.read_path : readPath;
      const previewRetryPath = Array.isArray(input.private_inputs) && nonempty(readPath) ? input.private_inputs.find((entry) => object(entry) && entry.read_path === readPath)?.preview_read_path ?? null : null;
      const isSearchTool = ["rg", "grep"].includes(toolStart.data?.toolName);
      const searchScope = toolStart.data?.arguments?.paths ?? toolStart.data?.arguments?.path ?? null;
      const validSearchScope = searchScope === null || nonempty(searchScope) || Array.isArray(searchScope) && searchScope.length > 0 && searchScope.every(nonempty);
      const recoveredView = toolStart.data?.toolName === "view" && nonempty(readPath) && (message === "view_range out of bounds" || /^File too large\b/i.test(String(message ?? "")) || privateCorrection) && worker.some(
        (retry) => retry.type === "tool.execution_start" && retry.data?.toolName === "view" && (retry.data?.arguments?.path === retryPath || nonempty(previewRetryPath) && retry.data?.arguments?.path === previewRetryPath) && events.indexOf(retry) > events.indexOf(toolFinish) && worker.some(
          (finish) => finish.type === "tool.execution_complete" && finish.data?.toolCallId === retry.data.toolCallId && successful(finish) && events.indexOf(finish) > events.indexOf(retry) && events.indexOf(finish) < events.indexOf(response)
        )
      );
      const recoveredSearch = isSearchTool && validSearchScope && typeof message === "string" && /^(?:rg:\s*)?regex parse error\b/i.test(message.trim()) && worker.some(
        (retry) => retry.type === "tool.execution_start" && ["rg", "grep"].includes(retry.data?.toolName) && isDeepStrictEqual2(retry.data?.arguments?.paths ?? retry.data?.arguments?.path ?? null, searchScope) && events.indexOf(retry) > events.indexOf(toolFinish) && worker.some(
          (finish) => finish.type === "tool.execution_complete" && finish.data?.toolCallId === retry.data.toolCallId && successful(finish) && events.indexOf(finish) > events.indexOf(retry) && events.indexOf(finish) < events.indexOf(response)
        )
      );
      recovered = Boolean(recoveredView || recoveredSearch);
      if (recovered) {
        recoveredReads.add(toolFinish.data.toolCallId);
        if (privateCorrection) correctedPrivateRead = toolFinish.data.toolCallId;
      }
    }
    requireEvidence(
      nonempty(event.data?.toolCallId) && events.indexOf(turn.start) < events.indexOf(toolStart) && events.indexOf(toolStart) < events.indexOf(toolFinish) && events.indexOf(toolFinish) < events.indexOf(turn.end) && (successful(toolFinish) || recovered),
      "Worker tool calls must complete successfully"
    );
  }
  const doc = parseReviewJson(response.data?.content);
  if (reviewer === STRUCTURED_REVIEWER && doc?.status === "FAILED") {
    requireEvidence(nonempty(doc.stage) && nonempty(doc.error), "Reviewer execution failure requires stage and error");
    throw new Error(`Reviewer execution failed at ${doc.stage}: ${doc.error}`);
  }
  requireEvidence(
    object(doc) && !Object.hasOwn(doc, "review_execution"),
    "Expected raw review JSON without provenance"
  );
  return {
    input,
    doc,
    execution: {
      reviewer,
      worker_id: workerId,
      parent_id: parentId,
      tool_call_id: call,
      completed_at: completed.timestamp,
      request_id: input.request_id,
      step: input.step,
      review_depth: input.review_depth,
      project_name: input.project_name,
      ...recoveredReads.size ? { recovered_read_calls: [...recoveredReads] } : {}
    }
  };
}
function outputPath(root, project, output) {
  requireEvidence(nonempty(project) && /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(project), "Invalid project_name");
  requireEvidence(nonempty(output), "Missing output path");
  requireEvidence(!output.split(/[\\/]/).includes(".."), "Output traversal is forbidden");
  const resolved = path4.resolve(root, output);
  const projectRoot = path4.join(root, "agent-output", project);
  requireEvidence(
    resolved.startsWith(`${projectRoot}${path4.sep}`) && resolved.endsWith(".json"),
    "Output must be JSON within agent-output/<project_name>/"
  );
  const relative = path4.relative(root, resolved);
  let current = root;
  for (const part of relative.split(path4.sep)) {
    current = path4.join(current, part);
    try {
      requireEvidence(!fs5.lstatSync(current).isSymbolicLink(), "Output symlink escape is forbidden");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  requireEvidence(fs5.statSync(path4.dirname(resolved)).isDirectory(), "Output directory must already exist");
  return resolved;
}
function preflightReviewRequest(input, root = process.cwd()) {
  requireEvidence(object(input), "Review request must be an object");
  requireEvidence(
    /^[A-Za-z0-9_-]{1,100}$/.test(input.request_id ?? "") && ["1", "2", "3", "3_5", "3.5", "4", "5", "6"].includes(input.step) && ["default", "deep"].includes(input.review_depth),
    "Review request_id, step and review_depth must be explicit"
  );
  for (const key of ["artifact_path", "project_name", "artifact_type", "output_path"]) {
    requireEvidence(nonempty(input[key]), `Missing review input ${key}`);
  }
  requireEvidence(ACTIVE_ARTIFACT_TYPES.has(input.artifact_type), "Unsupported review artifact type");
  requireEvidence(
    typeof input.overwrite === "boolean" && (input.prior_findings === null || Array.isArray(input.prior_findings)) && (input.prior_findings === null || input.prior_findings.every(object)) && object(input.cache_inputs),
    "Review requires explicit overwrite, prior_findings and cache_inputs"
  );
  requireEvidence(
    !(Object.hasOwn(input, "batch_lenses") && Object.hasOwn(input, "lenses")),
    "Only one batch lens list is allowed"
  );
  const batch = Object.hasOwn(input, "batch_lenses") || Object.hasOwn(input, "lenses");
  const lenses = batch ? input.lenses ?? input.batch_lenses : [{ review_focus: input.review_focus, pass_number: input.pass_number }];
  requireEvidence(
    Array.isArray(lenses) && lenses.length > 0 && (!batch || !Object.hasOwn(input, "review_focus") && !Object.hasOwn(input, "pass_number")) && lenses.every(
      (lens) => object(lens) && ACTIVE_REVIEW_LENSES.has(lens.review_focus) && Number.isInteger(lens.pass_number) && lens.pass_number > 0
    ) && new Set(lenses.map((lens) => `${lens.review_focus}:${lens.pass_number}`)).size === lenses.length,
    "Review lenses and pass numbers must be explicit and unambiguous"
  );
  const target = outputPath(root, input.project_name, input.output_path);
  requireEvidence(
    !isPrivatePolicyReference(input.artifact_path),
    "Private policy evidence must be supporting input; the review primary remains the public summary"
  );
  const artifact = path4.resolve(root, input.artifact_path);
  requireEvidence(
    artifact.startsWith(`${path4.resolve(root)}${path4.sep}`) && !input.artifact_path.split(/[\\/]/).includes("..") && target !== artifact && !target.startsWith(`${artifact}${path4.sep}`),
    "Review artifact must remain in the workspace and output cannot be a reviewed input"
  );
  requireEvidence(!fs5.existsSync(target) || input.overwrite === true, "Output exists without explicit overwrite:true");
  const expectedCache = cacheInputs(input.artifact_path, root, input.cache_inputs.reviewer);
  const cacheCompat = reviewCompatibility(input.cache_inputs, expectedCache, root);
  requireEvidence(
    input.cache_inputs.reviewer === STRUCTURED_REVIEWER && (cacheCompat === "exact" || cacheCompat === "editorial-compatible"),
    "Dispatched cache snapshot does not match current artifact or reviewer contract bytes"
  );
  const privateInputs = [];
  if (input.supporting_inputs !== void 0) {
    requireEvidence(
      Array.isArray(input.supporting_inputs) && input.supporting_inputs.length > 0,
      "Invalid supporting inputs"
    );
    const seen = /* @__PURE__ */ new Set();
    for (const support of input.supporting_inputs) {
      requireEvidence(
        object(support) && nonempty(support.path) && /^[a-f0-9]{64}$/.test(support.sha256 ?? ""),
        "Invalid supporting input record"
      );
      const privateInput = isPrivatePolicyReference(support.path);
      const resolved = privateInput ? resolvePrivatePolicyReference(root, support.path, input.project_name) : path4.resolve(root, support.path);
      const mutableProblem = mutableInputProblem(support.path);
      requireEvidence(!mutableProblem, mutableProblem);
      requireEvidence(
        (privateInput || resolved.startsWith(`${path4.resolve(root)}${path4.sep}`)) && !support.path.split(/[\\/]/).includes("..") && !seen.has(resolved) && resolved !== target,
        "Supporting input must be unique, immutable and within the workspace"
      );
      seen.add(resolved);
      requireEvidence(
        cacheInputs(support.path, root, input.cache_inputs.reviewer).artifact_sha === support.sha256,
        "supporting bytes changed"
      );
      if (privateInput) {
        const previewPath = resolved.endsWith(".json") ? resolved.replace(/\.json$/, ".preview.md") : null;
        let previewEntry = {};
        if (previewPath && fs5.existsSync(previewPath)) {
          const pStat = fs5.lstatSync(previewPath);
          requireEvidence(
            !pStat.isSymbolicLink() && pStat.isFile() && (process.platform === "win32" || (pStat.mode & 63) === 0),
            "Private policy preview must be an owner-only regular file"
          );
          previewEntry = {
            preview_read_path: previewPath,
            preview_sha256: createHash3("sha256").update(fs5.readFileSync(previewPath)).digest("hex")
          };
        }
        privateInputs.push({
          reference: support.path,
          read_path: resolved,
          ...previewEntry
        });
      }
    }
  }
  for (const expected of requiredPrivateReviewInputs(
    root,
    input.project_name,
    input.artifact_type,
    input.artifact_path
  )) {
    requireEvidence(
      input.supporting_inputs?.some((support) => support.path === expected.path && support.sha256 === expected.sha256),
      "Required private policy evidence must be frozen in supporting inputs"
    );
  }
  if (input.private_inputs !== void 0) {
    requireEvidence(
      isDeepStrictEqual2(input.private_inputs, privateInputs),
      "Transient private read mapping must exactly match canonical preflight inputs"
    );
  }
  return {
    lenses,
    batch,
    output: target,
    attempt_inputs: [input.artifact_path, ...(input.supporting_inputs ?? []).map((support) => support.path)],
    ...privateInputs.length ? { private_inputs: privateInputs } : {}
  };
}
function checkReview(input, doc, root) {
  const { lenses, batch } = preflightReviewRequest(input, root);
  const expectedCache = cacheInputs(input.artifact_path, root, input.cache_inputs.reviewer);
  const cacheCompat = reviewCompatibility(input.cache_inputs, expectedCache, root);
  requireEvidence(
    isRecordedReviewer(input.cache_inputs.reviewer) && input.cache_inputs.reviewer === doc.review_execution?.reviewer && (cacheCompat === "exact" || cacheCompat === "editorial-compatible"),
    "Dispatched cache snapshot does not match current artifact or reviewer contract bytes"
  );
  const entries = batch ? doc.batch_results : [doc];
  requireEvidence(
    Array.isArray(entries) && entries.length === lenses.length && (batch || !Object.hasOwn(doc, "batch_results")),
    "Returned review does not match requested batch"
  );
  for (const [index, entry] of entries.entries()) {
    requireEvidence(
      object(entry) && !Object.hasOwn(entry, "batch_results") && (!batch || !Object.hasOwn(entry, "review_execution")) && entry.challenged_artifact === input.artifact_path && entry.artifact_type === input.artifact_type && entry.review_focus === lenses[index].review_focus && entry.pass_number === lenses[index].pass_number && isDeepStrictEqual2(entry.cache_inputs, input.cache_inputs) && isDeepStrictEqual2(entry.supporting_inputs, input.supporting_inputs),
      "Returned artifact, lens, pass, cache snapshot or supporting inputs differ from dispatch"
    );
    for (const key of ["request_id", "step", "review_depth", "project_name"]) {
      requireEvidence(!Object.hasOwn(entry, key) || entry[key] === input[key], `Returned ${key} differs from dispatch`);
    }
  }
  const errors = validateReview(doc, { root, verifyCurrent: true });
  requireEvidence(errors.length === 0, errors.join("\n"));
}
function hasFlushedParentCompletion(events, start) {
  const call = start.data.toolCallId;
  if (["tool.execution_start", "tool.execution_complete"].every(
    (type) => events.some((event) => event.type === type && event.data?.toolCallId === call)
  )) {
    return true;
  }
  if (start.data?.parentId !== void 0) return false;
  const postStart = events.find(
    (event) => event.type === "hook.start" && event.data?.hookType === "postToolUse" && (event.agentId ?? "root") === "root" && event.data?.input?.toolCallId === call && nonempty(event.data?.hookInvocationId)
  );
  return Boolean(
    postStart && events.some(
      (event) => event.type === "hook.end" && event.data?.hookType === "postToolUse" && event.data?.hookInvocationId === postStart.data.hookInvocationId
    )
  );
}
function loadEventsWithFlushWait(eventsPath, workerId, { allowTrailingPartial = false } = {}) {
  let events = parseEvents2(eventsPath, { allowTrailingPartial });
  const start = events.find(
    (event) => event.agentId === workerId && event.type === "subagent.started" && event.data?.executionMode === "sync" && event.data?.resumable === false && nonempty(event.data?.toolCallId)
  );
  const sleepBuf = new Int32Array(new SharedArrayBuffer(4));
  const deadline = Date.now() + 25e3;
  if (start) {
    while ((!events.some((event) => event.agentId === workerId && event.type === "subagent.completed") || !hasFlushedParentCompletion(events, start)) && Date.now() < deadline) {
      Atomics.wait(sleepBuf, 0, 0, 500);
      events = parseEvents2(eventsPath, { allowTrailingPartial: true });
    }
  }
  while (allowTrailingPartial && Date.now() < deadline) {
    try {
      return parseEvents2(eventsPath, { allowTrailingPartial: false });
    } catch {
      Atomics.wait(sleepBuf, 0, 0, 200);
    }
  }
  return parseEvents2(eventsPath, { allowTrailingPartial: false });
}
function recordReview({
  events: eventsPath,
  eventsDir,
  workerId,
  parentId,
  requestId,
  output,
  root = process.cwd(),
  refreshContractCache = false
}) {
  requireEvidence(!refreshContractCache, "Review metadata cannot be refreshed after dispatch");
  requireEvidence(!(nonempty(eventsPath) && nonempty(eventsDir)), "Supply either --events or --events-dir, not both");
  if (nonempty(eventsDir)) {
    eventsPath = resolveEventsFromDir(eventsDir, requestId, { allowTrailingPartial: true });
  }
  requireEvidence(nonempty(eventsPath), "Explicit --events is required; newest-session discovery is not supported");
  root = fs5.realpathSync(root);
  const events = parseEvents2(eventsPath, { allowTrailingPartial: nonempty(eventsDir) });
  if (requestId !== void 0) {
    requireEvidence(nonempty(requestId), "Request ID must be nonempty");
    const resolved = resolveReviewer(events, requestId);
    requireEvidence(workerId === void 0 || workerId === resolved.workerId, "Worker differs from request ID");
    requireEvidence(parentId === void 0 || parentId === resolved.parentId, "Parent differs from request ID");
    workerId = resolved.workerId;
    parentId = resolved.parentId;
  }
  requireEvidence(nonempty(workerId) && nonempty(parentId), "Supply --request-id or both --worker-id and --parent-id");
  const ready = loadEventsWithFlushWait(eventsPath, workerId, { allowTrailingPartial: nonempty(eventsDir) });
  if (nonempty(eventsDir)) {
    requireEvidence(
      resolveEventsFromDir(eventsDir, requestId, { allowTrailingPartial: false }) === eventsPath,
      "Session log identity changed or became ambiguous while waiting for native records"
    );
  }
  if (requestId !== void 0) {
    const resolved = resolveReviewer(ready, requestId);
    requireEvidence(
      resolved.workerId === workerId && resolved.parentId === parentId,
      "Review identity changed while waiting for native records"
    );
  }
  const { input, doc, execution } = extractReview(ready, workerId, parentId, { root });
  requireEvidence(
    execution.reviewer === STRUCTURED_REVIEWER,
    "New recordings require rubber-duck; historical challenger-review-subagent receipts are read-only compatibility"
  );
  normalizeReviewDoc(doc, input, root);
  const target = outputPath(root, input.project_name, output);
  requireEvidence(
    outputPath(root, input.project_name, input.output_path) === target,
    "--output must equal dispatched output_path"
  );
  const artifact = path4.resolve(root, input.artifact_path);
  requireEvidence(
    target !== artifact && !target.startsWith(`${artifact}${path4.sep}`),
    "Output cannot be a reviewed input"
  );
  const before = fs5.existsSync(target) ? fs5.readFileSync(target) : null;
  requireEvidence(before === null || input.overwrite === true, "Output exists without explicit overwrite:true");
  doc.review_execution = execution;
  checkReview(input, doc, root);
  const scratch = path4.join(path4.dirname(target), `.${path4.basename(target)}.${randomUUID()}.scratch`);
  try {
    fs5.writeFileSync(scratch, `${JSON.stringify(doc, null, 2)}
`, { flag: "wx" });
    checkReview(input, JSON.parse(fs5.readFileSync(scratch, "utf8")), root);
    outputPath(root, input.project_name, output);
    const current = fs5.existsSync(target) ? fs5.readFileSync(target) : null;
    requireEvidence(isDeepStrictEqual2(current, before), "Output changed while recording review");
    if (input.overwrite) fs5.renameSync(scratch, target);
    else {
      fs5.linkSync(scratch, target);
      fs5.unlinkSync(scratch);
    }
  } finally {
    if (fs5.existsSync(scratch)) fs5.unlinkSync(scratch);
  }
  return { output: target, review_execution: execution };
}
function runRecorder(argv = process.argv.slice(2)) {
  try {
    const { values } = parseArgs2({
      args: argv,
      options: {
        events: { type: "string" },
        "events-dir": { type: "string" },
        "worker-id": { type: "string" },
        "parent-id": { type: "string" },
        "request-id": { type: "string" },
        output: { type: "string" },
        preflight: { type: "boolean" },
        request: { type: "string" },
        help: { type: "boolean" }
      }
    });
    if (values.help) {
      console.log(
        "Usage: record-review.mjs (--events /absolute/events.jsonl | --events-dir /absolute/session-state) --output PATH (--request-id ID | --worker-id ID --parent-id root|ID)\nRead-only preflight: record-review.mjs --preflight --request request.json"
      );
      return 0;
    }
    if (values.preflight) {
      requireEvidence(
        nonempty(values.request) && !["events", "events-dir", "output", "worker-id", "parent-id", "request-id"].some((key) => values[key]),
        "Preflight requires only --preflight --request"
      );
      const rawBytes = fs5.readFileSync(values.request);
      const input = JSON.parse(rawBytes.toString("utf8"));
      const result = preflightReviewRequest(input);
      let fileEnvelope;
      if (!Object.hasOwn(input, "private_inputs")) {
        try {
          const realCwd = fs5.realpathSync(process.cwd());
          const relRequest = path4.relative(realCwd, path4.resolve(realCwd, values.request)).replaceAll(path4.sep, "/");
          const candidate = {
            request_id: input.request_id,
            project_name: input.project_name,
            step: input.step,
            review_depth: input.review_depth,
            request_path: relRequest,
            request_sha256: createHash3("sha256").update(rawBytes).digest("hex")
          };
          loadVerifiedReviewFileEnvelope(candidate, realCwd);
          fileEnvelope = candidate;
        } catch {
          fileEnvelope = void 0;
        }
      }
      console.log(
        JSON.stringify({
          request_id: input.request_id,
          status: "preflight_passed",
          attempt_inputs: result.attempt_inputs,
          ...fileEnvelope ? { review_file_envelope: fileEnvelope } : {},
          permission_granted: false
        })
      );
      return 0;
    }
    requireEvidence(values.request === void 0, "--request requires --preflight");
    requireEvidence(nonempty(values.output), "Missing --output");
    requireEvidence(
      nonempty(values.events) || nonempty(values["events-dir"]),
      "Missing --events (or --events-dir with --request-id)"
    );
    console.log(
      JSON.stringify(
        recordReview({
          events: values.events,
          eventsDir: values["events-dir"],
          workerId: values["worker-id"],
          parentId: values["parent-id"],
          requestId: values["request-id"],
          output: values.output
        }),
        null,
        2
      )
    );
    return 0;
  } catch (error) {
    console.error(`Review recording failed: ${error.message}`);
    return 1;
  }
}
if (!globalThis.__APEX_MCP_BUNDLED__ && process.argv[1] && path4.basename(process.argv[1]) === "record-review.mjs" && path4.resolve(process.argv[1]) === fileURLToPath2(import.meta.url)) {
  process.exitCode = runRecorder();
}
export {
  extractReview,
  normalizeReviewDoc,
  parseReviewEnvelopeHeader,
  parseReviewJson,
  preflightReviewRequest,
  recordReview,
  resolveEventsFromDir,
  runRecorder
};
/*! Bundled license information:

js-yaml/dist/js-yaml.mjs:
  (*! js-yaml 5.5.0 https://github.com/nodeca/js-yaml @license MIT *)
*/
