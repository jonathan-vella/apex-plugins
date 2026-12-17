import {
  JSON_SCHEMA,
  load
} from "./chunk-ZFI3JRUP.mjs";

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

export {
  parseFrontmatter
};
