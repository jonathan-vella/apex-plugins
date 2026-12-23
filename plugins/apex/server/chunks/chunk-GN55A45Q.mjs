import {
  atomicWriteContainedFile,
  resolveContainedPath,
  resolveContractPath,
  resolveProjectDirectory
} from "./chunk-5SCM6TDW.mjs";
import {
  isDirectCliInvocation
} from "./chunk-N2C5CAKV.mjs";

// tools/scripts/render-sku-manifest-md.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
var ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
function parseArgs(argv) {
  const args = { project: null, in: null, out: null, root: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--in") args.in = argv[++i];
    else if (a === "--out") args.out = argv[++i];
    else if (a === "--root") args.root = argv[++i];
    else if (!a.startsWith("--") && !args.project) args.project = a;
  }
  return args;
}
function resolvePaths(args) {
  const workspaceRoot = resolveContainedPath(path.resolve(args.root || process.cwd()), ".", { allowRoot: true }).realRoot;
  if (args.in && args.out) {
    return {
      inPath: resolveContainedPath(workspaceRoot, args.in).realPath,
      outPath: resolveContainedPath(workspaceRoot, args.out, { allowMissing: true }).realPath,
      workspaceRoot
    };
  }
  if (!args.project) {
    throw new Error("Usage: render-sku-manifest-md.mjs <project> [--root <dir>] | --in <json> --out <md>");
  }
  const projDir = resolveProjectDirectory(workspaceRoot, args.project).realPath;
  return {
    inPath: resolveContractPath(projDir, "sku-manifest.json"),
    outPath: resolveContainedPath(workspaceRoot, path.join(projDir, "sku-manifest.md"), { allowMissing: true }).realPath,
    workspaceRoot
  };
}
var CHECK = "\u2705";
var CROSS = "\u274C";
function fmtZonal(zonal) {
  if (zonal === true) return CHECK;
  if (zonal === false) return CROSS;
  return "Unknown";
}
function fmtCapacity(cap) {
  if (!cap || typeof cap !== "object") return "Unknown";
  const mode = cap.mode ?? "\u2014";
  if (mode === "autoscale") {
    const min = cap.min ?? "\u2014";
    const max = cap.max ?? "\u2014";
    const def2 = cap.default ?? "\u2014";
    return `\`${mode}: ${min}-${max} (default ${def2})\``;
  }
  const def = cap.default ?? "\u2014";
  return `\`${mode} (default ${def})\``;
}
function fmtCommitment(c) {
  if (!c || typeof c !== "object") return "Unknown";
  if (c.type === "on-demand") return "`on-demand`";
  if (c.term_years) return `\`${c.type}\` (\`${c.term_years}yr\`)`;
  return `\`${c.type}\``;
}
function fmtRegions(regions) {
  if (!Array.isArray(regions) || regions.length === 0) return "\u2014";
  return regions.map((r) => `\`${r}\``).join(", ");
}
function fmtSla(svc) {
  const target = svc.sla_target ?? "\u2014";
  const achieved = svc.sla_achieved ?? "\u2014";
  return `\`${target}\` / \`${achieved}\``;
}
function fmtRequires(svc) {
  const r = svc.requires ?? [];
  if (r.length === 0) return "\u2014";
  return r.map((x) => `\`${x}\``).join(", ");
}
function mdEscape(s) {
  if (s == null) return "";
  return String(s).replace(/\\/g, "\\\\").replace(/\|/g, "\\|");
}
function renderHeader(json) {
  return [
    `# \u{1F4E6} SKU Manifest - ${json.project}`,
    "",
    "![Artifact](https://img.shields.io/badge/Artifact-SKU%20Manifest-blue?style=for-the-badge)",
    "![Status](https://img.shields.io/badge/Status-Draft-orange?style=for-the-badge)",
    "![Schema](https://img.shields.io/badge/Schema-sku--manifest--v1-purple?style=for-the-badge)",
    "",
    "<details open>",
    "<summary><strong>\u{1F4D1} Manifest Contents</strong></summary>",
    "",
    "- [Overview](#overview)",
    "- [Environments](#environments)",
    ...(json.subscriptions ?? []).length ? ["- [Subscriptions](#subscriptions)"] : [],
    ...(json.stamps ?? []).length ? ["- [Stamps](#stamps)"] : [],
    "- [Services](#services)",
    "- [Revision History](#revision-history)",
    "- [Open Substitutions](#open-substitutions)",
    "",
    "</details>",
    "",
    `> Rendered from \`sku-manifest.json\` (rev ${json.current_revision}) by \`tools/scripts/render-sku-manifest-md.mjs\`.`,
    ">",
    "> **Do not hand-edit this file.** Mutate `sku-manifest.json` and re-run",
    "> the renderer (wired into lefthook + CI). Authoring rules:",
    "> [`.github/instructions/sku-manifest.instructions.md`](../../.github/instructions/sku-manifest.instructions.md).",
    ""
  ];
}
function renderOverview(json) {
  const envs = (json.environments ?? []).join(", ") || "\u2014";
  const serviceCount = (json.services ?? []).length;
  return [
    "## Overview",
    "",
    "| Field            | Value                                                      |",
    "| ---------------- | ---------------------------------------------------------- |",
    `| Project          | \`${json.project}\`                                        |`,
    `| Default region   | \`${json.default_region}\` (per-service \`regions[]\` inherits this) |`,
    "| Schema version   | `sku-manifest-v1`                                          |",
    `| Current revision | \`${json.current_revision}\`                               |`,
    `| Last updated     | \`${json.updated_at}\`                                     |`,
    `| Environments     | \`${envs}\` (comma-separated)                              |`,
    `| Service count    | \`${serviceCount}\`                                        |`,
    "",
    "**Scope**: creative SKU decisions only \u2014 App Service plans, VMs/VMSS, SQL,",
    "Cosmos, AKS pools, Redis, APIM, App Gateway, Storage replication tiers.",
    "",
    "**Out of scope** (do not add to `services[]`): bandwidth, Log Analytics,",
    "vnet, subnet, NSG, route table, public IP, diagnostics. See",
    "[`.github/instructions/sku-manifest.instructions.md`](../../.github/instructions/sku-manifest.instructions.md).",
    ""
  ];
}
function renderEnvironments(json) {
  const envs = json.environments ?? [];
  if (envs.length === 0) {
    return ["## Environments", "", "_No environments declared._", ""];
  }
  const lines = ["## Environments", "", "| Environment | In scope | Notes |", "| ----------- | -------- | ----- |"];
  for (const e of envs) {
    lines.push(`| \`${e}\` | ${CHECK} | \u2014 |`);
  }
  lines.push("");
  return lines;
}
function renderSubscriptions(json) {
  const subscriptions = [...json.subscriptions ?? []].sort((a, b) => a.id.localeCompare(b.id));
  if (!subscriptions.length) return [];
  return [
    "## Subscriptions",
    "",
    "| `id` | Display name | Azure subscription GUID | Role |",
    "| ---- | ------------ | ----------------------- | ---- |",
    ...subscriptions.map(
      (s) => `| \`${mdEscape(s.id)}\` | ${mdEscape(s.display_name)} | ${s.subscription_id ? `\`${mdEscape(s.subscription_id)}\`` : "\u2014"} | ${mdEscape(s.role ?? "\u2014")} |`
    ),
    ""
  ];
}
function renderStamps(json) {
  const stamps = [...json.stamps ?? []].sort((a, b) => a.id.localeCompare(b.id));
  if (!stamps.length) return [];
  return [
    "## Stamps",
    "",
    "> Each stamp deploys every service. Subscription inherits the service attribution when absent.",
    "",
    "| `id` | Label | Subscription | Environments | Regions | Service overrides | Notes |",
    "| ---- | ----- | ------------ | ------------ | ------- | ----------------- | ----- |",
    ...stamps.map((s) => {
      const environments = (s.environments?.length ? s.environments : json.environments) ?? [];
      const overrides = Object.entries(s.service_overrides ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([id, override]) => `\`${mdEscape(id)}\`: \`${mdEscape(JSON.stringify(override))}\``).join("; ");
      return `| \`${mdEscape(s.id)}\` | ${mdEscape(s.label ?? "\u2014")} | ${s.subscription ? `\`${mdEscape(s.subscription)}\`` : "Per service"} | ${fmtRegions(environments)} | ${fmtRegions(s.regions)} | ${overrides || "\u2014"} | ${mdEscape(s.notes ?? "\u2014")} |`;
    }),
    ""
  ];
}
function renderServiceRow(svc, { showObserved, showSubscription }) {
  const id = `\`${svc.id}\``;
  const service = mdEscape(svc.service ?? "\u2014");
  const size = `\`${mdEscape(svc.size ?? "\u2014")}\``;
  const capacity = fmtCapacity(svc.capacity);
  const zonal = fmtZonal(svc.zonal);
  const regions = fmtRegions(svc.regions);
  const sla = fmtSla(svc);
  const commitment = fmtCommitment(svc.commitment);
  const source = `\`${svc.source ?? "\u2014"}\``;
  const rev = `\`${svc.last_modified_rev ?? "\u2014"}\``;
  const observed = showObserved ? ` ${svc.observed_sku ? `\`${mdEscape(svc.observed_sku)}\`` : "\u2014"} |` : "";
  const subscription = showSubscription ? ` ${svc.subscription ? `\`${mdEscape(svc.subscription)}\`` : "Per stamp / unspecified"} |` : "";
  return `| ${id} | ${service} | ${size} |${observed}${subscription} ${capacity} | ${zonal} | ${regions} | ${sla} | ${commitment} | ${source} | ${rev} |`;
}
function renderServices(json) {
  const services = [...json.services ?? []].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const showObserved = services.some((s) => s.observed_sku !== void 0);
  const showSubscription = (json.subscriptions ?? []).length > 0 || services.some((s) => s.subscription !== void 0) || (json.stamps ?? []).some((s) => s.subscription !== void 0);
  const lines = [
    "## Services",
    "",
    "> Rendered from `sku-manifest.json` `services[]`. Per-environment values",
    "> reflect `environment_overrides` on top of the base entry.",
    "",
    `| \`id\` | Service | Size (base) |${showObserved ? " Observed SKU |" : ""}${showSubscription ? " Subscription |" : ""} Capacity | Zonal | Regions | SLA target / achieved | Commitment | Source | Rev |`,
    `| ---- | ------- | ----------- |${showObserved ? " ------------ |" : ""}${showSubscription ? " ------------ |" : ""} -------- | ----- | ------- | --------------------- | ---------- | ------ | --- |`
  ];
  if (services.length === 0) {
    lines.push(
      `| _none_ | \u2014 | \u2014 |${showObserved ? " \u2014 |" : ""}${showSubscription ? " \u2014 |" : ""} \u2014 | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 |`
    );
  } else {
    for (const svc of services) lines.push(renderServiceRow(svc, { showObserved, showSubscription }));
  }
  lines.push("");
  return { lines, services };
}
function renderOverrides(services) {
  const withOverrides = services.filter((s) => {
    const o = s.environment_overrides;
    return o && typeof o === "object" && Object.keys(o).length > 0;
  });
  const lines = ["### Per-environment overrides", ""];
  if (withOverrides.length === 0) {
    lines.push("_No services declare environment overrides._", "");
    return lines;
  }
  lines.push(
    "Only services with non-empty `environment_overrides` appear below.",
    "",
    "| `id` | Env | Size | Capacity | Zonal | Regions | Commitment | Notes |",
    "| ---- | --- | ---- | -------- | ----- | ------- | ---------- | ----- |"
  );
  for (const svc of withOverrides) {
    for (const env of Object.keys(svc.environment_overrides).sort()) {
      const ov = svc.environment_overrides[env];
      const size = `\`${ov.size ?? svc.size ?? "\u2014"}\``;
      const cap = fmtCapacity(ov.capacity ?? svc.capacity);
      const zonal = fmtZonal(ov.zonal ?? svc.zonal);
      const regions = fmtRegions(ov.regions ?? svc.regions);
      const commit = fmtCommitment(ov.commitment ?? svc.commitment);
      const notes = mdEscape(ov.notes ?? "\u2014");
      lines.push(`| \`${svc.id}\` | \`${env}\` | ${size} | ${cap} | ${zonal} | ${regions} | ${commit} | ${notes} |`);
    }
  }
  lines.push("");
  return lines;
}
function renderRequires(services) {
  const lines = [
    "### Feature requirements",
    "",
    "| `id` | `requires[]` | Verified at Step 4 |",
    "| ---- | ------------ | ------------------ |"
  ];
  if (services.length === 0) {
    lines.push("| _none_ | \u2014 | \u2014 |");
  } else {
    for (const svc of services) {
      lines.push(`| \`${svc.id}\` | ${fmtRequires(svc)} | ${CHECK} / ${CROSS} |`);
    }
  }
  lines.push("");
  return lines;
}
function renderCostEstimate(services) {
  const lines = [
    "### Cost estimate (USD/month)",
    "",
    "> Populated by `cost-estimate-subagent` via `manifest_writeback[]` \u2014",
    "> Architect never types prices from parametric knowledge.",
    "",
    "| `id` | `cost_estimate_monthly_usd` | Confidence |",
    "| ---- | --------------------------- | ---------- |"
  ];
  let any = false;
  for (const svc of services) {
    if (svc.cost_estimate_monthly_usd === void 0 || svc.cost_estimate_monthly_usd === null) continue;
    any = true;
    const cost = `\`$${Number(svc.cost_estimate_monthly_usd).toFixed(2)}\``;
    const conf = `\`${svc.cost_confidence ?? "\u2014"}\``;
    lines.push(`| \`${svc.id}\` | ${cost} | ${conf} |`);
  }
  if (!any) lines.push("| _none priced yet_ | \u2014 | \u2014 |");
  lines.push("");
  return lines;
}
function renderActualSkus(services) {
  const withActual = services.filter((s) => s.actual_sku !== void 0 && s.actual_sku !== null);
  if (withActual.length === 0) return [];
  const lines = [
    "### As-built actual SKUs",
    "",
    "> Populated by `08-As-Built` from deployed Azure state. Drift rows are flagged.",
    "",
    "| `id` | Env | Region | Planned `size` | `actual_sku` | Drift |",
    "| ---- | --- | ------ | -------------- | ------------ | ----- |"
  ];
  for (const svc of withActual) {
    if (typeof svc.actual_sku !== "object" || Array.isArray(svc.actual_sku)) {
      throw new Error(`services[${svc.id}].actual_sku must be an environment \u2192 region \u2192 SKU map (see schema)`);
    }
    for (const env of Object.keys(svc.actual_sku).sort()) {
      const byRegion = svc.actual_sku[env] ?? {};
      const plannedSize = svc.environment_overrides?.[env]?.size ?? svc.size;
      for (const region of Object.keys(byRegion).sort()) {
        const actualSku = byRegion[region];
        const drift = actualSku === plannedSize ? `${CHECK} match` : `\u26A0\uFE0F drift`;
        lines.push(
          `| \`${svc.id}\` | \`${env}\` | \`${region}\` | \`${mdEscape(plannedSize)}\` | \`${mdEscape(actualSku)}\` | ${drift} |`
        );
      }
    }
  }
  lines.push("");
  return lines;
}
function renderRevisions(json) {
  const lines = [
    "## Revision History",
    "",
    "> Append-only. Each row is metadata about a git commit / apex-recall checkpoint.",
    "",
    "| `rev` | Step | Agent | Created (UTC) | Summary | Changed `id`s | Commit | Checkpoint |",
    "| ----- | ---- | ----- | ------------- | ------- | ------------- | ------ | ---------- |"
  ];
  const revs = [...json.revisions ?? []].sort((a, b) => a.rev - b.rev);
  if (revs.length === 0) {
    lines.push("| _none_ | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 | \u2014 |");
  } else {
    for (const rv of revs) {
      const ids = Array.isArray(rv.changed_ids) ? rv.changed_ids.map((x) => `\`${x}\``).join(", ") : "\u2014";
      const commit = rv.commit_sha ? `\`${rv.commit_sha}\`` : "\u2014";
      const ckpt = rv.apex_recall_checkpoint ? `\`${rv.apex_recall_checkpoint}\`` : "\u2014";
      lines.push(
        `| \`${rv.rev}\` | \`${rv.step ?? "\u2014"}\` | \`${rv.agent ?? "\u2014"}\` | \`${rv.created_at ?? "\u2014"}\` | ${mdEscape(rv.summary ?? "\u2014")} | ${ids || "\u2014"} | ${commit} | ${ckpt} |`
      );
    }
  }
  lines.push("");
  return lines;
}
function renderOpenSubstitutions(json) {
  const subs = json.open_substitutions ?? [];
  const lines = [
    "## Open Substitutions",
    "",
    "> Captured at Step 6 (Deploy) when a planned SKU is unavailable due to",
    "> quota / region capacity. Mirrors `decisions.sku_overrides[]` in",
    "> `00-session-state.json`.",
    ""
  ];
  if (subs.length === 0) {
    lines.push("> **None open** \u2014 all SKUs deployed as planned.", "");
    return lines;
  }
  lines.push(
    "| `id` | Env / Region | Planned `size` | Substituted | Reason | Resolution |",
    "| ---- | ------------ | -------------- | ----------- | ------ | ---------- |"
  );
  for (const s of subs) {
    lines.push(
      `| \`${s.id}\` | \`${s.env}\` / \`${s.region}\` | \`${s.planned_size}\` | \`${s.substituted_size}\` | ${mdEscape(s.reason ?? "\u2014")} | \`${s.resolution ?? "\u2014"}\` |`
    );
  }
  lines.push("");
  return lines;
}
function renderFooter() {
  return [
    "---",
    "",
    "## References",
    "",
    "- Schema: [`tools/schemas/sku-manifest.schema.json`](../../tools/schemas/sku-manifest.schema.json)",
    "- Authoring rules: [`.github/instructions/sku-manifest.instructions.md`](../../.github/instructions/sku-manifest.instructions.md)",
    "- Renderer: `node tools/scripts/render-sku-manifest-md.mjs <project>`",
    "- Validators: `npm run validate:sku-manifest` + `npm run validate:sku-iac-coverage`",
    ""
  ];
}
function selfValidate(json, rendered) {
  const m = rendered.match(/\|\s*Current revision\s*\|\s*`(\d+)`/);
  if (!m) throw new Error("Self-check failed: rendered MD missing 'Current revision' cell");
  const renderedRev = Number(m[1]);
  if (renderedRev !== json.current_revision) {
    throw new Error(
      `Self-check failed: rendered current_revision (${renderedRev}) != JSON current_revision (${json.current_revision})`
    );
  }
}
function renderManifest(json) {
  const { lines: serviceLines, services } = renderServices(json);
  const sorted = services;
  const out = [
    ...renderHeader(json),
    ...renderOverview(json),
    ...renderEnvironments(json),
    ...renderSubscriptions(json),
    ...renderStamps(json),
    ...serviceLines,
    ...renderOverrides(sorted),
    ...renderRequires(sorted),
    ...renderCostEstimate(sorted),
    ...renderActualSkus(sorted),
    ...renderRevisions(json),
    ...renderOpenSubstitutions(json),
    ...renderFooter()
  ];
  let text = out.join("\n");
  if (!text.endsWith("\n")) text += "\n";
  return text;
}
function renderSkuManifestFile({ project = null, inPath: rawIn = null, outPath: rawOut = null, root = process.cwd() } = {}) {
  const { inPath, outPath, workspaceRoot } = resolvePaths({ project, in: rawIn, out: rawOut, root });
  if (!fs.existsSync(inPath)) {
    throw new Error(`[render-sku-manifest-md] JSON not found: ${inPath}`);
  }
  let json;
  try {
    json = JSON.parse(fs.readFileSync(inPath, "utf-8"));
  } catch (err) {
    throw new Error(`[render-sku-manifest-md] Failed to parse JSON: ${err.message}`);
  }
  const rendered = renderManifest(json);
  selfValidate(json, rendered);
  if (fs.existsSync(outPath)) {
    const existing = fs.readFileSync(outPath, "utf-8");
    if (existing === rendered) {
      return { written: false, outPath, relativeOutPath: path.relative(workspaceRoot, outPath), revision: json.current_revision, rendered };
    }
  }
  const finalOutPath = atomicWriteContainedFile(workspaceRoot, outPath, rendered, { encoding: "utf-8" }).realPath;
  return {
    written: true,
    outPath: finalOutPath,
    relativeOutPath: path.relative(workspaceRoot, finalOutPath).split(path.sep).join("/"),
    revision: json.current_revision,
    rendered
  };
}
function main(argv = process.argv.slice(2)) {
  try {
    const args = parseArgs(argv);
    const result = renderSkuManifestFile({
      project: args.project,
      inPath: args.in,
      outPath: args.out,
      root: args.root || ROOT
    });
    if (!result.written) {
      console.log(`[render-sku-manifest-md] ${result.relativeOutPath} already up-to-date`);
    } else {
      console.log(`[render-sku-manifest-md] Wrote ${result.relativeOutPath} (rev ${result.revision})`);
    }
    return 0;
  } catch (err) {
    console.error(err.message);
    return 1;
  }
}
var isCli = isDirectCliInvocation("render-sku-manifest-md.mjs", import.meta.url);
if (isCli) {
  process.exit(main());
}

export {
  selfValidate,
  renderManifest,
  renderSkuManifestFile
};
