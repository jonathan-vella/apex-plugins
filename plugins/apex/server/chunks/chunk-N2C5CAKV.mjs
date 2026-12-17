// tools/scripts/_lib/cli-entry.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
function isDirectCliInvocation(scriptFilename, metaUrl) {
  if (globalThis.__APEX_MCP_BUNDLED__ || !process.argv[1]) return false;
  if (path.basename(process.argv[1]) !== scriptFilename) return false;
  const resolvedArgv = fs.existsSync(process.argv[1]) ? fs.realpathSync(process.argv[1]) : path.resolve(process.argv[1]);
  const metaPath = fileURLToPath(metaUrl);
  const resolvedMeta = fs.existsSync(metaPath) ? fs.realpathSync(metaPath) : path.resolve(metaPath);
  if (resolvedArgv === resolvedMeta) return true;
  return path.basename(path.dirname(resolvedMeta)) === "chunks" && path.resolve(path.dirname(resolvedMeta), "..", "scripts", scriptFilename) === resolvedArgv;
}

export {
  isDirectCliInvocation
};
