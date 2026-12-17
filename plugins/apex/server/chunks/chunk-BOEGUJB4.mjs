// tools/scripts/_lib/json.mjs
import fs from "node:fs";
import crypto from "node:crypto";
var jsonCache = /* @__PURE__ */ new Map();
function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}
function canonicalJson(value) {
  return JSON.stringify(
    value,
    (_key, item) => item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : item
  );
}
function readJsonCached(filePath) {
  if (!jsonCache.has(filePath)) {
    jsonCache.set(filePath, readJson(filePath));
  }
  return jsonCache.get(filePath);
}
function writeJson(filePath, value) {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}
`);
  jsonCache.delete(filePath);
}
function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

export {
  readJson,
  canonicalJson,
  readJsonCached,
  writeJson,
  sha256File
};
