import {
  AVM_BICEP_PATH_SOURCE,
  SEMVER_SOURCE,
  classifyPin,
  resolveLatest
} from "./chunk-N5R2IP57.mjs";
import {
  Reporter
} from "./chunk-YHEIY6VS.mjs";
import {
  isDirectCliInvocation
} from "./chunk-N2C5CAKV.mjs";

// tools/scripts/validate-plan-avm-pins.mjs
import fs from "node:fs";
import path from "node:path";
var ROOT = path.resolve(process.env.APEX_ROOT || process.cwd());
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
  const root = path.join(ROOT, "agent-output");
  if (!fs.existsSync(root)) return out;
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const candidate = path.join(root, entry.name, "04-implementation-plan.md");
    if (fs.existsSync(candidate)) out.push(candidate);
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
  const rel = path.relative(ROOT, planPath);
  r.tick();
  if (!fs.existsSync(planPath)) {
    r.error(rel, `Plan markdown not found at ${planPath}`);
    return;
  }
  const text = fs.readFileSync(planPath, "utf-8");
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
async function validatePlanAvmPins({ root = ROOT, patterns = [], mode = "freeze", allowNetwork = true } = {}) {
  const workspaceRoot = path.resolve(root);
  if (!["local", "ci", "freeze"].includes(mode)) {
    throw new Error(`mode must be local|ci|freeze (got ${mode})`);
  }
  const plans = Array.isArray(patterns) && patterns.length > 0 ? patterns.map((p) => path.isAbsolute(p) ? path.resolve(p) : path.resolve(workspaceRoot, p)) : (() => {
    const out = [];
    const aoRoot = path.join(workspaceRoot, "agent-output");
    if (!fs.existsSync(aoRoot)) return out;
    for (const entry of fs.readdirSync(aoRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const candidate = path.join(aoRoot, entry.name, "04-implementation-plan.md");
      if (fs.existsSync(candidate)) out.push(candidate);
    }
    return out;
  })();
  const errors = [];
  const infos = [];
  const passed = [];
  for (const planPath of plans) {
    const rel = path.relative(workspaceRoot, planPath).split(path.sep).join("/");
    if (!fs.existsSync(planPath)) {
      errors.push({ file: rel, message: `Plan markdown not found at ${planPath}` });
      continue;
    }
    const text = fs.readFileSync(planPath, "utf-8");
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
    files: plans.map((p) => path.relative(workspaceRoot, p).split(path.sep).join("/")),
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
if (isDirectCliInvocation("validate-plan-avm-pins.mjs", import.meta.url)) {
  main().catch((err) => {
    console.error(err.stack ?? err);
    process.exit(2);
  });
}

export {
  validatePlanAvmPins
};
