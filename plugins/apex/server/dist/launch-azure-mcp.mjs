// tools/mcp-servers/apex-mcp/src/launch-azure-mcp.ts
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
var PINNED_AZURE_MCP_VERSION = "3.0.0";
var AZURE_MCP_READ_ONLY_NAMESPACES = [
  "documentation",
  "get_azure_bestpractices",
  "aks",
  "applens",
  "appservice",
  "role",
  "azurebackup",
  "azureterraform",
  "azureterraformbestpractices",
  "acr",
  "advisor",
  "bicepschema",
  "cloudarchitect",
  "compute",
  "containerapps",
  "cosmos",
  "deploy",
  "eventgrid",
  "eventhubs",
  "fileshares",
  "functionapp",
  "functions",
  "quota",
  "monitor",
  "applicationinsights",
  "mysql",
  "optimization",
  "policy",
  "postgres",
  "pricing",
  "redis",
  "resiliency",
  "resourcehealth",
  "servicebus",
  "sql",
  "storage",
  "storagesync",
  "virtualdesktop",
  "wellarchitectedframework",
  "workbooks",
  "kusto",
  "subscription_list",
  "group_list",
  "group_resource_list"
];
function buildServerStartArgs(namespaces = AZURE_MCP_READ_ONLY_NAMESPACES) {
  const args = ["server", "start", "--mode", "namespace", "--read-only"];
  for (const ns of namespaces) {
    args.push("--namespace", ns);
  }
  return args;
}
function parseExactSemver(output) {
  const m = /\b(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\b/.exec(output);
  return m ? m[1] : null;
}
function probeAzmcpVersion(binaryPath, runner = spawnSync) {
  const res = runner(binaryPath, ["--version"], {
    encoding: "utf8",
    shell: false,
    windowsHide: true,
    timeout: 1e4
  });
  if (res.error || res.status !== 0) return null;
  const text = `${res.stdout || ""}${res.stderr || ""}`.trim();
  return parseExactSemver(text);
}
function resolveAzureMcpLaunch(options = {}) {
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  const pluginDataDir = (options.pluginDataDir ?? env.APEX_PLUGIN_DATA ?? env.PLUGIN_DATA ?? "").trim();
  const checkExists = options.existsSync ?? fs.existsSync;
  const checkVersion = options.probeVersion ?? ((bin) => probeAzmcpVersion(bin));
  const startArgs = buildServerStartArgs();
  if (pluginDataDir) {
    const binName = platform === "win32" ? "azmcp.exe" : "azmcp";
    const cachedBin = path.join(path.resolve(pluginDataDir), "bin", binName);
    if (checkExists(cachedBin)) {
      const version = checkVersion(cachedBin);
      if (version === PINNED_AZURE_MCP_VERSION) {
        return {
          strategy: "cached-binary",
          command: cachedBin,
          args: startArgs,
          shell: false,
          verifiedVersion: version
        };
      }
    }
  }
  const pathBin = platform === "win32" ? "azmcp.exe" : "azmcp";
  const pathVersion = checkVersion(pathBin);
  if (pathVersion === PINNED_AZURE_MCP_VERSION) {
    return {
      strategy: "path-binary",
      command: pathBin,
      args: startArgs,
      shell: false,
      verifiedVersion: pathVersion
    };
  }
  return {
    strategy: "npx",
    command: "npx",
    args: ["-y", `@azure/mcp@${PINNED_AZURE_MCP_VERSION}`, ...startArgs],
    shell: platform === "win32",
    verifiedVersion: PINNED_AZURE_MCP_VERSION
  };
}
function launchAzureMcp() {
  const plan = resolveAzureMcpLaunch();
  process.stderr.write(
    `${JSON.stringify({ ts: (/* @__PURE__ */ new Date()).toISOString(), level: "info", message: "Launching apex-azure-mcp", strategy: plan.strategy, version: plan.verifiedVersion })}
`
  );
  const child = spawn(plan.command, plan.args, {
    stdio: "inherit",
    shell: plan.shell,
    env: process.env,
    windowsHide: true
  });
  child.on("error", (err) => {
    process.stderr.write(
      `${JSON.stringify({ ts: (/* @__PURE__ */ new Date()).toISOString(), level: "error", message: "apex-azure-mcp spawn failed", error: err.message })}
`
    );
    process.exit(1);
  });
  child.on("exit", (code, signal) => {
    if (signal) process.kill(process.pid, signal);
    process.exit(code ?? 0);
  });
}
var isBundledIntoServer = Boolean(globalThis.__APEX_MCP_BUNDLED__);
var isEntrypoint = !isBundledIntoServer && process.argv[1] !== void 0 && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
  launchAzureMcp();
}
export {
  AZURE_MCP_READ_ONLY_NAMESPACES,
  PINNED_AZURE_MCP_VERSION,
  buildServerStartArgs,
  launchAzureMcp,
  parseExactSemver,
  probeAzmcpVersion,
  resolveAzureMcpLaunch
};
