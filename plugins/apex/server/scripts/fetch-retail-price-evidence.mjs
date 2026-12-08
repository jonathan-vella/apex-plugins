// tools/scripts/fetch-retail-price-evidence.mjs
import { lstatSync, readFileSync, existsSync, readdirSync } from "node:fs";
import path2 from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";
import { createHash as createHash2 } from "node:crypto";
import { parseArgs } from "node:util";

// tools/scripts/_lib/pricing-evidence.mjs
import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
var PRICING_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
var sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
var stableJson = (value) => JSON.stringify(
  value,
  (_, item) => item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(
    Object.keys(item).sort().map((key) => [key, item[key]])
  ) : item
);
var digestObject = (value) => sha256(stableJson(value));
function rawPageBytes(page) {
  const bytes = page.raw_response_base64 === void 0 ? Buffer.from(page.raw_response, "utf8") : Buffer.from(page.raw_response_base64, "base64");
  if (page.raw_response_base64 !== void 0 && bytes.toString("base64") !== page.raw_response_base64 || bytes.toString("utf8") !== page.raw_response)
    throw new Error("Raw page byte encoding mismatch");
  return bytes;
}
var SLEEP_BUF = new Int32Array(new SharedArrayBuffer(4));
function renameSyncAtomic(src, dst, maxAttempts = 8) {
  let lastErr;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      fs.renameSync(src, dst);
      return;
    } catch (error) {
      lastErr = error;
      if (process.platform !== "win32" || !["EPERM", "EACCES", "EBUSY"].includes(error?.code)) {
        throw error;
      }
      Atomics.wait(SLEEP_BUF, 0, 0, Math.min(200, 15 * (attempt + 1)));
    }
  }
  throw lastErr;
}
function syncDirectory(directory) {
  if (process.platform === "win32") return;
  const fd = fs.openSync(directory, "r");
  try {
    fs.fsyncSync(fd);
  } catch (error) {
    if (!["EINVAL", "EPERM", "EBADF"].includes(error?.code)) throw error;
  } finally {
    fs.closeSync(fd);
  }
}
function safePath(target) {
  const resolved = path.resolve(target);
  let current = path.parse(resolved).root;
  for (const part of resolved.slice(current.length).split(path.sep)) {
    current = path.join(current, part);
    try {
      if (fs.lstatSync(current).isSymbolicLink()) throw new Error("Pricing paths must not contain symlinks");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  return resolved;
}
function resolvePricingWorkspacePath(target, cwd = process.cwd()) {
  const directory = path.resolve(cwd);
  const reference = target.replaceAll("\\", "/");
  if (path.isAbsolute(target)) return path.normalize(target);
  if (reference.startsWith("agent-output/")) {
    let ancestor = directory;
    while (path.dirname(ancestor) !== ancestor) {
      if (path.basename(ancestor) === "agent-output") return path.resolve(path.dirname(ancestor), target);
      ancestor = path.dirname(ancestor);
    }
  }
  if (!path.isAbsolute(target) && (directory === PRICING_ROOT || directory.startsWith(`${PRICING_ROOT}${path.sep}`)) && /^(tools|\.github)\//.test(reference))
    return path.resolve(PRICING_ROOT, target);
  return path.resolve(directory, target);
}
function readSnapshot(target, reader, cwd = process.cwd()) {
  const filename = safePath(resolvePricingWorkspacePath(target, cwd));
  if (reader) {
    const bytes = Buffer.from(reader(target));
    return { path: filename, reference: target, bytes, sha256: sha256(bytes), reader, cwd };
  }
  const fd = fs.openSync(filename, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try {
    if (!fs.fstatSync(fd).isFile()) throw new Error("Pricing input must be a regular file");
    const bytes = fs.readFileSync(fd);
    return { path: filename, bytes, sha256: sha256(bytes) };
  } finally {
    fs.closeSync(fd);
  }
}
function assertSnapshots(snapshots) {
  for (const snapshot of snapshots) {
    if (readSnapshot(snapshot.reference ?? snapshot.path, snapshot.reader, snapshot.cwd).sha256 !== snapshot.sha256)
      throw new Error("Pricing source changed during validation");
  }
}
function writeExclusive(target, bytes) {
  const filename = safePath(target);
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  const staging = `${filename}.${randomUUID()}.pending`;
  const fd = fs.openSync(staging, "wx", 384);
  try {
    fs.writeFileSync(fd, bytes);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fs.linkSync(staging, filename);
    syncDirectory(path.dirname(filename));
  } catch (error) {
    try {
      fs.closeSync(fd);
    } catch {
    }
    throw error;
  } finally {
    fs.unlinkSync(staging);
  }
}
function evidenceDirectoryPath(output) {
  const parent = path.dirname(path.resolve(output));
  const target = path.basename(parent) === "pricing-evidence" ? parent : path.join(parent, "pricing-evidence");
  return safePath(target);
}
function evidenceDirectory(output) {
  const directory = evidenceDirectoryPath(output);
  fs.mkdirSync(directory, { recursive: true });
  return directory;
}
function acquirePricingLock(target) {
  const filename = safePath(target);
  let fd;
  try {
    fd = fs.openSync(filename, "wx", 384);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    const snapshot = readSnapshot(filename);
    let owner2;
    try {
      owner2 = JSON.parse(snapshot.bytes);
    } catch (cause) {
      throw new Error("Unrecognized pricing lock; preserve it for owner recovery", { cause });
    }
    if (owner2.schema_version !== "pricing-lock-v1" || !Number.isInteger(owner2.pid) || owner2.pid <= 0 || !owner2.token)
      throw new Error("Invalid pricing lock owner; existing file preserved", { cause: error });
    try {
      process.kill(owner2.pid, 0);
      throw new Error("Pricing operation already has a live owner", { cause: error });
    } catch (probe) {
      if (probe.code !== "ESRCH") throw probe;
    }
    const recoveryPath = `${filename}.recover`;
    const recovery = fs.openSync(recoveryPath, "wx", 384);
    try {
      if (readSnapshot(filename).sha256 !== snapshot.sha256)
        throw new Error("Pricing lock ownership changed", { cause: error });
      fs.unlinkSync(filename);
      fd = fs.openSync(filename, "wx", 384);
    } finally {
      fs.closeSync(recovery);
      fs.unlinkSync(recoveryPath);
    }
  }
  const owner = {
    schema_version: "pricing-lock-v1",
    pid: process.pid,
    token: randomUUID(),
    created_at: (/* @__PURE__ */ new Date()).toISOString()
  };
  fs.writeFileSync(fd, JSON.stringify(owner));
  fs.fsyncSync(fd);
  return { fd, filename, token: owner.token };
}
function releasePricingLock(lock) {
  if (process.platform === "win32") {
    let shouldUnlink = false;
    try {
      const owner = JSON.parse(readSnapshot(lock.filename).bytes);
      shouldUnlink = owner.schema_version === "pricing-lock-v1" && owner.token === lock.token && owner.pid === process.pid;
    } finally {
      fs.closeSync(lock.fd);
    }
    if (shouldUnlink) {
      try {
        fs.unlinkSync(lock.filename);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
    return;
  }
  try {
    const owner = JSON.parse(readSnapshot(lock.filename).bytes);
    if (owner.schema_version === "pricing-lock-v1" && owner.token === lock.token && owner.pid === process.pid)
      fs.unlinkSync(lock.filename);
  } finally {
    fs.closeSync(lock.fd);
  }
}
function withLedger(output, operation) {
  const directory = evidenceDirectory(output);
  const filename = path.join(directory, "request-ledger.json");
  const lock = `${filename}.lock`;
  const ownership = acquirePricingLock(lock);
  try {
    const ledger = fs.existsSync(filename) ? JSON.parse(readSnapshot(filename).bytes) : { schema_version: "pricing-request-ledger-v1", attempts: [] };
    if (ledger.schema_version !== "pricing-request-ledger-v1" || !Array.isArray(ledger.attempts))
      throw new Error("Invalid pricing request ledger");
    const result = operation(ledger, directory);
    const staging = `${filename}.${randomUUID()}.pending`;
    const fd = fs.openSync(staging, "wx", 384);
    try {
      fs.writeFileSync(fd, `${JSON.stringify(ledger, null, 2)}
`);
      fs.fsyncSync(fd);
    } catch (error) {
      try {
        fs.closeSync(fd);
      } catch {
      }
      try {
        fs.unlinkSync(staging);
      } catch {
      }
      throw error;
    }
    fs.closeSync(fd);
    try {
      renameSyncAtomic(staging, filename);
    } catch (error) {
      try {
        fs.unlinkSync(staging);
      } catch {
      }
      throw error;
    }
    syncDirectory(directory);
    return result;
  } finally {
    releasePricingLock(ownership);
  }
}
function isFailedOffloadNoticeAttempt(attempt, cwd) {
  if (!attempt?.evidence_path || attempt.state !== "error") return false;
  try {
    const saved = JSON.parse(readSnapshot(attempt.evidence_path, void 0, cwd).bytes);
    if (saved.status !== "FAILED" || saved.failure !== "INVALID_OR_ERROR_RESPONSE" || !saved.raw_path) return false;
    const savedRaw = readSnapshot(saved.raw_path, void 0, cwd).bytes.toString("utf8");
    return Boolean(parseOffloadPath(savedRaw));
  } catch {
    return false;
  }
}
function reserveQuery({
  output,
  query,
  call_id,
  source = "mcp",
  retry_of = null,
  remaining_requests = 20,
  request_binding_path,
  cwd = process.cwd()
}) {
  if (!call_id || typeof call_id !== "string" || !["mcp", "direct"].includes(source))
    throw new Error("Native call identity and supported source are required");
  return withLedger(output, (ledger) => {
    let binding;
    let maxBudget = 20;
    if (request_binding_path) {
      const snapshot = readSnapshot(request_binding_path, void 0, cwd);
      const record = JSON.parse(snapshot.bytes);
      if (record.schema_version !== "pricing-request-binding-v1" || digestObject(record.request_snapshot) !== record.request_sha256)
        throw new Error("Invalid immutable preflight request binding");
      binding = { request_binding_path, request_binding_sha256: snapshot.sha256 };
      if (record.request_snapshot?.budget_tier === "portfolio") maxBudget = 60;
    }
    if (ledger.budget_tier === "portfolio") maxBudget = 60;
    else if (maxBudget === 60) ledger.budget_tier = "portfolio";
    if (!Number.isInteger(remaining_requests) || remaining_requests < 1 || remaining_requests > maxBudget)
      throw new Error("Invalid remaining pricing request allowance");
    ledger.external_requests_used ??= maxBudget - remaining_requests;
    const query_hash = digestObject(query);
    const existing = ledger.attempts.find((attempt2) => attempt2.call_id === call_id);
    if (existing) {
      if (existing.query_hash !== query_hash || existing.source !== source || binding && (existing.request_binding_path !== binding.request_binding_path || existing.request_binding_sha256 !== binding.request_binding_sha256))
        throw new Error("Call identity or authoritative request binding conflict");
      return structuredClone(existing);
    }
    const prior = ledger.attempts.filter((attempt2) => attempt2.query_hash === query_hash && attempt2.source === source);
    if (prior.length) {
      const previous = prior.at(-1);
      const retryableError = previous.state === "error" && ([408, 429, 500, 502, 503, 504].includes(previous.http_status) || isFailedOffloadNoticeAttempt(previous, cwd));
      const maxRetriesForSource = source === "direct" && [429, 503].includes(previous.http_status) ? 2 : 1;
      if (!retry_of || previous.call_id !== retry_of || prior.length > maxRetriesForSource || !retryableError)
        throw new Error("Unchanged query already reserved; replay evidence or resolve its existing reservation");
    }
    const outboundCount = ledger.attempts.filter((a) => a.source !== "cache").length;
    if (outboundCount + ledger.external_requests_used >= maxBudget)
      throw new Error("Shared pricing request budget exhausted");
    const attempt = {
      call_id,
      source,
      query,
      query_hash,
      state: "planned",
      planned_at: (/* @__PURE__ */ new Date()).toISOString(),
      ...retry_of ? { retry_of } : {},
      ...binding
    };
    ledger.attempts.push(attempt);
    return structuredClone(attempt);
  });
}
function updateAttempt(output, callId, changes) {
  return withLedger(output, (ledger) => {
    const attempt = ledger.attempts.find((entry) => entry.call_id === callId);
    if (!attempt) throw new Error("Query must be reserved before issue/capture");
    if (changes.state === "issued" && attempt.state !== "planned") throw new Error("Query already issued");
    Object.assign(attempt, changes);
    return structuredClone(attempt);
  });
}
function ledgerCounts(ledger) {
  const outbound = ledger.attempts.filter((attempt) => attempt.source !== "cache");
  return {
    issued_requests: outbound.filter((attempt) => attempt.issued_confirmed).length,
    unknown_reservations: outbound.filter((attempt) => !attempt.issued_confirmed).length,
    reserved_requests: outbound.length,
    cache_imports: ledger.attempts.filter((attempt) => attempt.source === "cache").length
  };
}
function capturedPricingEnvelope(bytes) {
  const buffer = Buffer.from(bytes);
  const text = buffer.toString("utf8");
  if (!Buffer.from(text, "utf8").equals(buffer)) throw new Error("Invalid native response UTF-8 bytes");
  let value = JSON.parse(text);
  for (let depth = 0; depth < 6; depth++) {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid native pricing envelope");
    if (Array.isArray(value.content)) {
      if (value.content.length !== 1 || value.content[0]?.type !== "text")
        throw new Error("Ambiguous native pricing response content");
      value = JSON.parse(value.content[0].text);
      continue;
    }
    if (value.result) {
      value = value.result;
      continue;
    }
    if (value.status !== void 0 || value.results || Array.isArray(value.Items) || Array.isArray(value.prices))
      return value;
    throw new Error("Unsupported native pricing failure envelope");
  }
  throw new Error("Native pricing envelope nesting exceeds limit");
}
var OFFLOAD_NOTICE_RE = /^Output too large to read at once \([^)]+\)\. Saved to:\s*([^\r\n]+)/;
function parseOffloadPath(text) {
  if (typeof text !== "string") return null;
  const match = OFFLOAD_NOTICE_RE.exec(text);
  return match ? match[1].trim() : null;
}
function verifyCapturedFailure(failure, readEvidenceFile, cwd = process.cwd(), expectedLedgerPath) {
  const snapshots = [];
  const derivedAttempts = [];
  let latestQueriedAt = -Infinity;
  for (const attempt of failure?.attempts ?? []) {
    if (!attempt.evidence_path) throw new Error("Fallback requires exact captured native failure evidence");
    const read = (reference) => readSnapshot(reference, readEvidenceFile, cwd);
    const metadata = read(attempt.evidence_path);
    snapshots.push(metadata);
    const capture = JSON.parse(metadata.bytes);
    if (capture.schema_version !== "pricing-response-evidence-v1" || capture.source !== "mcp" || capture.provenance !== "caller-supplied-native-call" || !capture.call_id || !capture.native_call_id || capture.query_hash !== digestObject(capture.query))
      throw new Error("Invalid captured native failure provenance");
    const isCompleteMcpFailureKind = failure.kind === "missing_tier_metadata" || failure.kind === "single_non_hourly_missing_tier_metadata";
    if (failure.kind === "empty_result" && capture.status !== "EMPTY" || isCompleteMcpFailureKind && capture.status !== "COMPLETE" || failure.kind !== "empty_result" && !isCompleteMcpFailureKind && capture.status !== "FAILED")
      throw new Error("Captured native result does not establish the claimed failure kind");
    const raw = read(capture.raw_path);
    snapshots.push(raw);
    if (raw.sha256 !== capture.response_sha256) throw new Error("Captured failure byte hash mismatch");
    const envelope = capturedPricingEnvelope(raw.bytes);
    if (attempt.response !== void 0 && stableJson(JSON.parse(raw.bytes)) !== stableJson(attempt.response) && stableJson(envelope) !== stableJson(attempt.response) || (attempt.query !== void 0 || attempt.parameters !== void 0) && digestObject(attempt.query ?? attempt.parameters) !== capture.query_hash)
      throw new Error("Fallback failure differs from actual captured native response/query");
    const ledgerReference = path.join(path.dirname(attempt.evidence_path), "request-ledger.json");
    if (expectedLedgerPath && resolvePricingWorkspacePath(ledgerReference, cwd) !== resolvePricingWorkspacePath(expectedLedgerPath, cwd))
      throw new Error("Native failure and direct fallback must share one request ledger scope");
    const ledgerSnapshot = read(ledgerReference);
    snapshots.push(ledgerSnapshot);
    const ledger = JSON.parse(ledgerSnapshot.bytes);
    const issued = ledger.attempts?.find((item) => item.call_id === capture.call_id);
    if (!issued?.issued_at || issued.query_hash !== capture.query_hash || issued.native_call_id !== capture.native_call_id || issued.response_sha256 !== capture.response_sha256 || issued.issued_at !== capture.queried_at || !["completed", "error"].includes(issued.state))
      throw new Error("Captured failure lacks matching issued ledger entry");
    const queried = Date.parse(capture.queried_at);
    if (!Number.isFinite(queried) || !Number.isFinite(Date.parse(capture.captured_at)) || Date.parse(capture.captured_at) < queried || queried > Date.now() || Date.parse(capture.captured_at) > Date.now())
      throw new Error("Captured failure timestamps are invalid or future-dated");
    latestQueriedAt = Math.max(latestQueriedAt, queried);
    const canonicalQuery = Object.hasOwn(capture.query, "serviceName") && Object.hasOwn(capture.query, "currencyCode") && Object.hasOwn(capture.query, "priceType");
    const nativeStatus = envelope.status ?? issued.http_status;
    if (attempt.http_status !== void 0 && attempt.http_status !== nativeStatus)
      throw new Error(
        "Claimed HTTP status contradicts captured native response; authentication failures cannot authorize fallback"
      );
    derivedAttempts.push({
      evidence_path: attempt.evidence_path,
      ...canonicalQuery ? { query: capture.query } : { parameters: capture.query },
      response: envelope,
      ...nativeStatus === void 0 ? {} : { http_status: nativeStatus },
      ...failure.kind === "transient_exhausted" ? {
        error: typeof envelope.message === "string" ? envelope.message : typeof envelope.error === "string" ? envelope.error : "Captured retryable native pricing failure"
      } : {}
    });
  }
  if (!snapshots.length) throw new Error("Captured MCP failure is required");
  snapshots.failure = {
    ...failure,
    recorded_at: failure.recorded_at ?? new Date(latestQueriedAt).toISOString(),
    captured_recorded_at: new Date(latestQueriedAt).toISOString(),
    attempts: derivedAttempts
  };
  return snapshots;
}

// tools/scripts/fetch-retail-price-evidence.mjs
var ENDPOINT = "https://prices.azure.com/api/retail/prices";
var FILTERS = ["serviceName", "armSkuName", "armRegionName", "productName", "skuName", "meterName", "priceType"];
var QUERY_KEYS = [...FILTERS, "currencyCode"];
var SERVICE_FAMILY_PARSER_KINDS = /* @__PURE__ */ new Set([
  "service_family_unsupported",
  "mcp_catalog_parser_error",
  "mcp_deserialization_error"
]);
var AI_SERVICE_ALIASES = /* @__PURE__ */ new Set(["Foundry Models", "Azure OpenAI", "Cognitive Services"]);
function isServiceFamilyParserError(attempt) {
  const response = attempt?.response ?? attempt;
  if (!response || typeof response !== "object") return false;
  const status = response.status ?? attempt?.http_status;
  const errType = response.results?.type ?? response.type ?? attempt?.type ?? "";
  const errMessage = [response.message, response.results?.message, response.error, attempt?.error].filter((part) => typeof part === "string").join("\n");
  return status === 400 && (errType === "ArgumentOutOfRangeException" || /ArgumentOutOfRangeException/i.test(errMessage)) && /Unknown ServiceFamily value/i.test(errMessage);
}
function parseStrictOdataFilter(filter) {
  if (typeof filter !== "string" || !filter.trim() || filter.length > 500 || [...filter].some((c) => c.charCodeAt(0) < 32)) {
    throw new Error("Invalid query field: filter");
  }
  const clauses = filter.split(/\s+and\s+/i);
  const parsed = {};
  for (const rawClause of clauses) {
    const clause = rawClause.trim();
    const match = clause.match(/^([A-Za-z][A-Za-z0-9]*)\s+eq\s+'((?:''|[^'])*)'$/i);
    if (!match) {
      throw new Error(`Unsupported or unsafe OData filter clause: ${clause}`);
    }
    const [, field, rawVal] = match;
    if (!FILTERS.includes(field)) {
      throw new Error(`Unsupported OData filter field: ${field}`);
    }
    const value = rawVal.replaceAll("''", "'");
    if (Object.hasOwn(parsed, field) && parsed[field] !== value) {
      throw new Error(`Contradictory OData filter field: ${field}`);
    }
    parsed[field] = value;
  }
  return parsed;
}
function normalizeCapturedAttemptQuery(attemptQuery, options = {}) {
  if (!attemptQuery || typeof attemptQuery !== "object" || Array.isArray(attemptQuery)) {
    throw new Error("query must be an object");
  }
  const effective = {};
  for (const [key, value] of Object.entries(attemptQuery)) {
    if (key === "filter") continue;
    effective[key] = value;
  }
  if (Object.hasOwn(attemptQuery, "filter")) {
    const filterFields = parseStrictOdataFilter(attemptQuery.filter);
    for (const [field, value] of Object.entries(filterFields)) {
      if (Object.hasOwn(effective, field) && effective[field] !== value) {
        throw new Error(`Captured query field '${field}' contradicts filter clause`);
      }
      effective[field] = value;
    }
  }
  validateQuery(effective, options);
  return effective;
}
function validateQuery(query, options = {}) {
  if (!query || typeof query !== "object" || Array.isArray(query)) throw new Error("query must be an object");
  for (const [key, value] of Object.entries(query)) {
    if (!QUERY_KEYS.includes(key) || typeof value !== "string" || value.length > 200 || [...value].some((character) => character.charCodeAt(0) < 32)) {
      throw new Error(`Invalid query field: ${key}`);
    }
  }
  const allowedPriceTypes = options.allowReservation ? ["Consumption", "Reservation"] : ["Consumption"];
  if (!query.serviceName?.trim() || !allowedPriceTypes.includes(query.priceType) || !/^[A-Z]{3}$/.test(query.currencyCode ?? "")) {
    throw new Error("Explicit serviceName, Consumption priceType and currencyCode are required");
  }
}
function retailQueryUrl(query, options = {}) {
  validateQuery(query, options);
  const url = new URL(ENDPOINT);
  url.searchParams.set(
    "$filter",
    FILTERS.filter((key) => Object.hasOwn(query, key)).map((key) => `${key} eq '${query[key].replaceAll("'", "''")}'`).join(" and ")
  );
  url.searchParams.set("currencyCode", query.currencyCode);
  return url;
}
function validateFailure(request, options = {}) {
  const allowReservation = Boolean(options.allowReservation ?? request.allow_reservation);
  const queryOpts = { allowReservation };
  validateQuery(request.query, queryOpts);
  const expectedPriceType = request.query.priceType;
  const failure = request.mcp_failure;
  if (!failure || !Array.isArray(failure.attempts) || failure.attempts.length === 0) {
    throw new Error("Documented MCP failure attempts are required");
  }
  const now = options.now ?? Date.now();
  const timestamp = Date.parse(failure.recorded_at);
  if (!Number.isFinite(now) || !Number.isFinite(timestamp) || timestamp > now || now - timestamp > 24 * 60 * 60 * 1e3) {
    throw new Error("MCP failure evidence must be current (within 24 hours, not future-dated)");
  }
  if (failure.captured_recorded_at !== void 0) {
    const captured = Date.parse(failure.captured_recorded_at);
    if (!Number.isFinite(captured) || captured > now || now - captured > 24 * 60 * 60 * 1e3)
      throw new Error("Actual captured native failure must be current (within 24 hours, not future-dated)");
  }
  let matching = false;
  for (const attempt of failure.attempts) {
    if (SERVICE_FAMILY_PARSER_KINDS.has(failure.kind)) {
      if (!isServiceFamilyParserError(attempt)) {
        throw new Error(
          "Service-family parser fallback requires a status-400 ArgumentOutOfRangeException ('Unknown ServiceFamily value') from pricing_get"
        );
      }
      const rawParams = attempt?.query ?? attempt?.parameters;
      if (!rawParams || typeof rawParams !== "object" || Array.isArray(rawParams)) {
        throw new Error("MCP failure attempt must include query or parameters");
      }
      const currency = rawParams.currencyCode ?? rawParams.currency;
      const priceType = rawParams.priceType ?? rawParams["price-type"];
      if (currency !== request.query.currencyCode || priceType !== expectedPriceType) {
        throw new Error(`MCP evidence must target the same ${expectedPriceType} priceType and currency`);
      }
      const filterText = typeof rawParams.filter === "string" ? rawParams.filter : "";
      const filterService = filterText.match(/serviceName\s+eq\s+'([^']+)'/)?.[1];
      const service = rawParams.serviceName ?? rawParams.service ?? filterService;
      if (!AI_SERVICE_ALIASES.has(request.query.serviceName) || service && service !== request.query.serviceName && !(AI_SERVICE_ALIASES.has(service) && AI_SERVICE_ALIASES.has(request.query.serviceName))) {
        throw new Error("MCP evidence must target the same service and currency");
      }
      const regionMatch = filterText ? filterText.match(/armRegionName\s+eq\s+'([^']+)'/) : null;
      const attemptRegion = rawParams.armRegionName ?? rawParams.region ?? regionMatch?.[1];
      if (attemptRegion && request.query.armRegionName && attemptRegion !== request.query.armRegionName) {
        throw new Error("MCP evidence must target the same region");
      }
      for (const field of ["productName", "skuName", "meterName", "armSkuName"]) {
        const filterVal = filterText ? filterText.match(new RegExp(`${field}\\s+eq\\s+'([^']+)'`))?.[1] : void 0;
        const attemptVal = rawParams[field] ?? filterVal;
        if (attemptVal && request.query[field] && attemptVal !== request.query[field]) {
          throw new Error(`MCP evidence field '${field}' does not match request.query`);
        }
      }
      matching = true;
      continue;
    }
    if (failure.kind === "missing_tier_metadata" || failure.kind === "single_non_hourly_missing_tier_metadata") {
      const rawParams = attempt?.query ?? attempt?.parameters;
      if (!rawParams || typeof rawParams !== "object" || Array.isArray(rawParams)) {
        throw new Error("MCP failure attempt must include query or parameters");
      }
      if (attempt.query) {
        const effectiveAttemptQuery2 = normalizeCapturedAttemptQuery(attempt.query, queryOpts);
        if (effectiveAttemptQuery2.serviceName !== request.query.serviceName || effectiveAttemptQuery2.currencyCode !== request.query.currencyCode || effectiveAttemptQuery2.priceType !== expectedPriceType) {
          throw new Error(`MCP evidence must target the same service, ${expectedPriceType} priceType, and currency`);
        }
        for (const key of ["armRegionName", "armSkuName", "productName", "skuName", "meterName"]) {
          if (effectiveAttemptQuery2[key] && effectiveAttemptQuery2[key] !== request.query[key]) {
            throw new Error(`MCP evidence query field '${key}' does not match request.query`);
          }
        }
      } else {
        const currency = rawParams.currencyCode ?? rawParams.currency;
        const priceType = rawParams.priceType ?? rawParams["price-type"];
        if (currency !== request.query.currencyCode || priceType !== expectedPriceType) {
          throw new Error(`MCP evidence must target the same ${expectedPriceType} priceType and currency`);
        }
      }
      const prices = attempt.response?.results?.prices;
      const matchingRows = Array.isArray(prices) ? prices.filter(
        (r) => r && typeof r === "object" && r.serviceName === request.query.serviceName && (!request.query.armRegionName || !r.region || r.region === request.query.armRegionName) && (!request.query.armSkuName || r.armSkuName === request.query.armSkuName) && (!request.query.productName || r.productName === request.query.productName) && (!request.query.skuName || r.skuName === request.query.skuName) && (!request.query.meterName || r.meterName === request.query.meterName) && Number.isFinite(r.retailPrice)
      ) : [];
      if (failure.kind === "single_non_hourly_missing_tier_metadata") {
        const singleNonHourlyUnpaged = Array.isArray(prices) && prices.length < 100 && matchingRows.length === 1 && Boolean(request.query.productName && request.query.skuName && request.query.meterName) && typeof matchingRows[0].unitOfMeasure === "string" && matchingRows[0].unitOfMeasure.trim().length > 0 && !/^(1\s*\/?\s*)?hours?$/i.test(matchingRows[0].unitOfMeasure) && !Object.hasOwn(matchingRows[0], "tierMinimumUnits");
        if (attempt.response?.status !== 200 || attempt.response?.error || attempt.response?.isError || !singleNonHourlyUnpaged) {
          throw new Error(
            "Single-non-hourly missing-tier-metadata fallback requires an unpaged (<100 rows) status-200 pricing_get response with 1 exact non-hourly meter omitting tierMinimumUnits"
          );
        }
      } else {
        const distinctPrices = new Set(matchingRows.map((r) => r.retailPrice));
        const omitsTierMinimum = matchingRows.length >= 2 && matchingRows.every((r) => !Object.hasOwn(r, "tierMinimumUnits"));
        if (attempt.response?.status !== 200 || attempt.response?.error || attempt.response?.isError || !omitsTierMinimum || distinctPrices.size < 2) {
          throw new Error(
            "Missing-tier-metadata fallback requires a status-200 pricing_get response with multiple rate rows that omit tierMinimumUnits"
          );
        }
      }
      matching = true;
      continue;
    }
    const effectiveAttemptQuery = normalizeCapturedAttemptQuery(attempt.query, queryOpts);
    if (effectiveAttemptQuery.serviceName !== request.query.serviceName || effectiveAttemptQuery.currencyCode !== request.query.currencyCode || effectiveAttemptQuery.priceType !== expectedPriceType) {
      throw new Error(`MCP evidence must target the same service, ${expectedPriceType} priceType, and currency`);
    }
    if (retailQueryUrl(effectiveAttemptQuery, queryOpts).href === retailQueryUrl(request.query, queryOpts).href)
      matching = true;
    const response = attempt.response?.result ?? attempt.response;
    if (failure.kind === "empty_result") {
      const emptyPricingGet = attempt.response?.status === 200 && Array.isArray(attempt.response?.results?.prices) && attempt.response.results.prices.length === 0;
      const emptyRetailPage = Array.isArray(response?.Items) && response.Items.length === 0 && response.Count === 0 && response.NextPageLink === null;
      if (attempt.response?.error || attempt.response?.isError || response?.error || !response || !(emptyPricingGet || emptyRetailPage)) {
        throw new Error("Empty-result fallback requires actual empty, exhausted MCP responses");
      }
    } else if (failure.kind === "transient_exhausted") {
      const nativeStatus = attempt.response?.status ?? attempt.response?.http_status;
      if (![408, 429, 500, 502, 503, 504].includes(attempt.http_status) || nativeStatus !== void 0 && nativeStatus !== attempt.http_status || typeof attempt.error !== "string" || !attempt.error.trim()) {
        throw new Error("Transient fallback requires recorded retryable HTTP errors, not authentication failures");
      }
    } else throw new Error("Unsupported MCP failure kind");
  }
  if (!matching) throw new Error("Direct query must match a recorded failed MCP query");
  if (failure.kind === "transient_exhausted" && failure.attempts.length !== 2) {
    throw new Error("Transient failure requires original attempt and the single exhausted retry");
  }
}
function validatePage(page, query) {
  if (!page || !Array.isArray(page.Items) || page.BillingCurrency !== query.currencyCode || !Object.hasOwn(page, "NextPageLink") || page.NextPageLink !== null && typeof page.NextPageLink !== "string") {
    throw new Error("Malformed or wrong-currency retail response");
  }
  for (const row of page.Items) {
    if (!row || typeof row !== "object" || row.currencyCode !== query.currencyCode || row.type !== query.priceType || !Number.isFinite(row.retailPrice) || row.retailPrice < 0 || !Number.isFinite(row.tierMinimumUnits) || row.tierMinimumUnits < 0) {
      throw new Error("Invalid retail meter value or currency/type");
    }
    for (const key of ["meterId", "productName", "skuName", "meterName", "unitOfMeasure", "effectiveStartDate"]) {
      if (typeof row[key] !== "string" || !row[key]) throw new Error(`Missing meter field: ${key}`);
    }
    for (const key of FILTERS.filter((key2) => key2 !== "priceType" && Object.hasOwn(query, key2))) {
      if (row[key] !== query[key]) throw new Error(`Returned meter does not match ${key}`);
    }
  }
}
function validateNextPageLink(link, query, previous, options = {}) {
  const initial = retailQueryUrl(query, options);
  const candidate = new URL(link);
  const prior = new URL(previous);
  if (candidate.origin !== initial.origin || candidate.pathname !== initial.pathname || candidate.username || candidate.password || candidate.hash || candidate.searchParams.get("$filter") !== initial.searchParams.get("$filter") || candidate.searchParams.get("currencyCode") !== query.currencyCode || [...candidate.searchParams.keys()].some((key) => !["$filter", "currencyCode", "$skip", "$top"].includes(key)) || [...candidate.searchParams.keys()].some((key) => candidate.searchParams.getAll(key).length !== 1) || !/^\d+$/.test(candidate.searchParams.get("$skip") ?? "") || Number(candidate.searchParams.get("$skip")) <= Number(prior.searchParams.get("$skip") ?? 0) || candidate.searchParams.has("$top") && !/^\d+$/.test(candidate.searchParams.get("$top")))
    throw new Error("Unsafe or query-changing pagination link");
  return candidate;
}
async function fetchRetailEvidence(request, fetcher = fetch, options = {}) {
  const allowReservation = Boolean(request.allow_reservation);
  const queryOpts = { allowReservation };
  const minDelayMs = Number(options.minDelayMs ?? (fetcher === fetch ? 400 : 0));
  const initial = retailQueryUrl(request.query, queryOpts);
  const cwd = options.cwd ?? process.cwd();
  const output = options.outputPath ?? request.output_path;
  if (!output) throw new Error("Durable output_path is required before issuing a direct request");
  safePath(output);
  const evidenceDir = evidenceDirectoryPath(output);
  const ledgerPath = path2.join(evidenceDir, "request-ledger.json");
  const failureSnapshots = verifyCapturedFailure(request.mcp_failure, void 0, cwd, ledgerPath);
  let failureReferenceTime = Date.now();
  if (existsSync(ledgerPath)) {
    const ledger = JSON.parse(readSnapshot(ledgerPath).bytes);
    const prior = ledger.attempts?.find(
      (attempt) => attempt.source === "direct" && attempt.state === "completed" && attempt.query?.page_url === initial.href && attempt.query_hash === digestObject({ ...request.query, page_url: initial.href })
    );
    if (prior && Date.parse(failureSnapshots.failure.recorded_at) <= Date.parse(prior.issued_at))
      failureReferenceTime = Date.parse(prior.issued_at);
  }
  validateFailure(
    { ...request, mcp_failure: failureSnapshots.failure },
    { now: failureReferenceTime, allowReservation }
  );
  const sharedLedger = JSON.parse(readSnapshot(ledgerPath).bytes);
  const ledgerTier = sharedLedger.budget_tier === "portfolio" ? "portfolio" : "standard";
  if (request.budget_tier === "portfolio" && ledgerTier !== "portfolio") {
    throw new Error("Fallback request cannot escalate a standard ledger to portfolio budget_tier");
  }
  const ledgerCap = ledgerTier === "portfolio" ? 60 : 20;
  if (!Number.isInteger(request.remaining_requests) || request.remaining_requests < 1 || request.remaining_requests > ledgerCap) {
    throw new Error(`remaining_requests must reflect 1-${ledgerCap} unused requests in the shared pricing budget`);
  }
  const limit = Math.min(4, request.remaining_requests);
  if (!Number.isInteger(sharedLedger.external_requests_used ?? 0) || (sharedLedger.external_requests_used ?? 0) < 0 || sharedLedger.attempts.length + (sharedLedger.external_requests_used ?? 0) > ledgerCap)
    throw new Error("Invalid or exhausted shared pricing request accounting");
  const nativeCaptures = failureSnapshots.flatMap((snapshot) => {
    try {
      const record = JSON.parse(snapshot.bytes);
      return record.schema_version === "pricing-response-evidence-v1" ? [record] : [];
    } catch {
      return [];
    }
  });
  const requestBinding = nativeCaptures[0]?.request_binding_path;
  if (nativeCaptures.some(
    (capture) => capture.request_binding_path !== requestBinding || capture.request_binding_sha256 !== nativeCaptures[0]?.request_binding_sha256
  ))
    throw new Error("Fallback attempts must belong to the same immutable original request");
  if (existsSync(output)) {
    const saved = JSON.parse(readSnapshot(output).bytes);
    if (saved.status === "COMPLETE" && digestObject(saved.query) === digestObject(request.query)) {
      const savedFailure = verifyCapturedFailure(saved.mcp_failure, void 0, cwd, ledgerPath);
      validateFailure(
        { query: saved.query, allow_reservation: allowReservation, mcp_failure: savedFailure.failure },
        { now: Date.parse(saved.pages?.[0]?.queried_at), allowReservation }
      );
      if (saved.request_binding_path !== requestBinding || saved.request_binding_sha256 !== nativeCaptures[0]?.request_binding_sha256)
        throw new Error("Saved direct evidence belongs to a different original request binding");
      if (!Array.isArray(saved.attempts) || !saved.pages.length || saved.requests_used !== saved.attempts.length)
        throw new Error("Saved evidence incomplete");
      for (const savedAttempt of saved.attempts) {
        const ledgerEntry = sharedLedger.attempts.find((entry) => entry.call_id === savedAttempt?.call_id);
        if (!ledgerEntry || ledgerEntry.source !== "direct" || !ledgerEntry.issued_confirmed || ledgerEntry.state !== savedAttempt.state || !ledgerEntry.evidence_path)
          throw new Error("Saved attempt lacks durable ledger provenance");
        const durableAttemptPage = JSON.parse(
          readSnapshot(path2.resolve(cwd, ledgerEntry.evidence_path)).bytes
        );
        if (createHash2("sha256").update(rawPageBytes(durableAttemptPage)).digest("hex") !== durableAttemptPage.response_sha256)
          throw new Error("Saved durable attempt byte hash mismatch");
        if (savedAttempt.state !== "completed" && !(savedAttempt.state === "error" && [429, 503].includes(savedAttempt.http_status)))
          throw new Error("Saved evidence contains non-retryable failed attempt");
      }
      const completedAttempts = saved.attempts.filter((a) => a.state === "completed");
      if (completedAttempts.length !== saved.pages.length) throw new Error("Saved evidence page/attempt mismatch");
      for (const [index, page] of saved.pages.entries()) {
        if (createHash2("sha256").update(rawPageBytes(page)).digest("hex") !== page.response_sha256)
          throw new Error("Saved evidence byte hash mismatch");
        const parsed = JSON.parse(page.raw_response);
        validatePage(parsed, request.query);
        if (index === 0 && page.url !== initial.href) throw new Error("Saved evidence query URL mismatch");
        if (index < saved.pages.length - 1 && parsed.NextPageLink !== saved.pages[index + 1].url)
          throw new Error("Saved evidence pagination chain mismatch");
        if (parsed.NextPageLink !== null) validateNextPageLink(parsed.NextPageLink, request.query, page.url, queryOpts);
        const issued = sharedLedger.attempts.find((attempt) => attempt.call_id === completedAttempts[index]?.call_id);
        if (issued?.state !== "completed" || issued.source !== "direct" || issued.query?.page_url !== page.url || issued.issued_at !== page.queried_at)
          throw new Error("Saved page is not a completed durable request");
        const durable = JSON.parse(readSnapshot(path2.resolve(cwd, issued.evidence_path)).bytes);
        if (createHash2("sha256").update(rawPageBytes(durable)).digest("hex") !== page.response_sha256)
          throw new Error("Saved page differs from current durable raw evidence");
        if (index === saved.pages.length - 1 && parsed.NextPageLink !== null)
          throw new Error("Saved evidence incomplete");
        const age = Date.now() - Date.parse(page.queried_at);
        if (!Number.isFinite(age) || age < 0 || age > 30 * 864e5) throw new Error("Saved evidence stale");
      }
      return { ...saved, requests_issued_this_run: 0 };
    }
    throw new Error("Existing evidence must be preserved");
  }
  const evidence = {
    schema_version: "retail-price-evidence-v1",
    status: "IN_PROGRESS",
    data_source: "Azure Retail Prices API (direct fallback)",
    query: request.query,
    mcp_failure: { ...request.mcp_failure, recorded_at: failureSnapshots.failure.recorded_at },
    requests_used: 0,
    pages: [],
    attempts: [],
    ledger_path: path2.relative(cwd, path2.join(evidenceDir, "request-ledger.json")).replaceAll(path2.sep, "/"),
    ...requestBinding ? { request_binding_path: requestBinding, request_binding_sha256: nativeCaptures[0].request_binding_sha256 } : {}
  };
  const pages = [];
  const seen = /* @__PURE__ */ new Set();
  let next = initial;
  let stage = "reservation";
  try {
    while (next) {
      stage = "budget";
      if (evidence.requests_used >= limit)
        throw new Error("Pagination exceeds remaining budget or four-page fallback limit");
      stage = "pagination";
      if (seen.has(next.href)) throw new Error("Repeated pagination URL");
      seen.add(next.href);
      const baseCallId = `direct-${digestObject({ query: request.query, page_url: next.href })}`;
      const maxRetryPasses = options.retryTransient === true ? 1 : 0;
      let pageBody = null;
      for (let retryPass = 0; retryPass <= maxRetryPasses; retryPass++) {
        if (retryPass > 0) {
          stage = "budget";
          if (evidence.requests_used >= limit)
            throw new Error("Retry exceeds remaining budget or four-request fallback limit");
        }
        const callId = retryPass === 0 ? baseCallId : `${baseCallId}-retry-${retryPass}`;
        const retryOf = retryPass === 0 ? void 0 : baseCallId;
        stage = "reservation";
        const reservation = reserveQuery({
          output,
          query: { ...request.query, page_url: next.href },
          call_id: callId,
          retry_of: retryOf,
          source: "direct",
          request_binding_path: requestBinding,
          remaining_requests: request.remaining_requests,
          cwd
        });
        const issued = (/* @__PURE__ */ new Date()).toISOString();
        if (retryPass === 0 && maxRetryPasses > 0 && reservation.state === "error" && [429, 503].includes(reservation.http_status) && reservation.evidence_path) {
          const failedReplay = JSON.parse(readSnapshot(path2.resolve(cwd, reservation.evidence_path)).bytes);
          if (createHash2("sha256").update(rawPageBytes(failedReplay)).digest("hex") !== failedReplay.response_sha256)
            throw new Error("Saved direct page hash mismatch");
          evidence.requests_used++;
          evidence.attempts.push({
            call_id: callId,
            url: next.href,
            state: "error",
            http_status: reservation.http_status,
            issued_at: reservation.issued_at ?? issued,
            evidence_path: reservation.evidence_path
          });
          continue;
        }
        if (!["planned", "completed"].includes(reservation.state))
          throw new Error("Previously issued/failed direct query cannot be repeated");
        const replay = reservation.state === "completed" ? JSON.parse(readSnapshot(path2.resolve(cwd, reservation.evidence_path)).bytes) : null;
        if (replay && createHash2("sha256").update(rawPageBytes(replay)).digest("hex") !== replay.response_sha256)
          throw new Error("Saved direct page hash mismatch");
        if (replay) {
          const age = Date.now() - Date.parse(replay.queried_at);
          if (!Number.isFinite(age) || age < 0 || age > 30 * 864e5) throw new Error("Saved direct page stale");
        }
        if (!replay) updateAttempt(output, callId, { state: "issued", issued_at: issued });
        evidence.requests_used++;
        const attempt = {
          call_id: callId,
          url: next.href,
          state: "issued",
          ...retryOf ? { retry_of: retryOf } : {},
          issued_at: reservation.issued_at ?? issued
        };
        evidence.attempts.push(attempt);
        stage = "fetch";
        let response;
        let raw;
        try {
          if (!replay && pages.length > 0 && retryPass === 0 && minDelayMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, minDelayMs));
          }
          evidence.requests_issued_this_run = (evidence.requests_issued_this_run ?? 0) + (replay ? 0 : 1);
          response = replay ? { ok: true, status: 200, arrayBuffer: async () => rawPageBytes(replay) } : await fetcher(next, { redirect: "error", signal: AbortSignal.timeout(15e3) });
          attempt.http_status = response.status ?? 200;
          stage = "http";
          const rawBytes = response.arrayBuffer ? Buffer.from(await response.arrayBuffer()) : Buffer.from(await response.text(), "utf8");
          raw = rawBytes.toString("utf8");
          const pageRecord = {
            url: next.href,
            queried_at: replay?.queried_at ?? issued,
            response_sha256: createHash2("sha256").update(rawBytes).digest("hex"),
            raw_response: raw,
            raw_response_base64: rawBytes.toString("base64")
          };
          evidence.pages.push(pageRecord);
          const pagePath = path2.join(evidenceDir, `${callId}.page.json`);
          if (!replay) writeExclusive(pagePath, `${JSON.stringify(pageRecord, null, 2)}
`);
          attempt.evidence_path = path2.relative(cwd, pagePath).replaceAll(path2.sep, "/");
          if (!replay && retryPass < maxRetryPasses && (response.status === 429 || response.status === 503)) {
            attempt.state = "error";
            updateAttempt(output, callId, {
              state: "error",
              issued_confirmed: true,
              failure_stage: stage,
              http_status: response.status,
              evidence_path: attempt.evidence_path
            });
            const retryAfterHeader = response.headers?.get?.("retry-after");
            const waitMs = Math.min(
              5e3,
              Number.isFinite(Number(retryAfterHeader)) && Number(retryAfterHeader) >= 0 ? Number(retryAfterHeader) * 1e3 : 1e3
            );
            if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
            continue;
          }
          if (!response.ok) throw new Error(`Retail API HTTP ${response.status}; no direct-API retry`);
          stage = "decode";
          if (Buffer.byteLength(raw) > 10 * 1024 * 1024) throw new Error("Retail response exceeds evidence size limit");
          if (!Buffer.from(raw, "utf8").equals(rawBytes)) throw new Error("Invalid retail response UTF-8 bytes");
          pageBody = JSON.parse(raw);
          stage = "validation";
          validatePage(pageBody, request.query);
          pages.push({
            url: next.href,
            queried_at: pageRecord.queried_at,
            response_sha256: createHash2("sha256").update(rawBytes).digest("hex"),
            raw_response: raw,
            raw_response_base64: rawBytes.toString("base64")
          });
          attempt.state = "completed";
          updateAttempt(output, callId, {
            state: "completed",
            issued_confirmed: true,
            completed_at: (/* @__PURE__ */ new Date()).toISOString(),
            evidence_path: attempt.evidence_path,
            http_status: attempt.http_status
          });
          break;
        } catch (error) {
          attempt.state = "error";
          updateAttempt(output, callId, {
            state: "error",
            issued_confirmed: true,
            failure_stage: stage,
            http_status: response?.status,
            ...attempt.evidence_path ? { evidence_path: attempt.evidence_path } : {}
          });
          throw error;
        }
      }
      if (pageBody.NextPageLink === null) break;
      next = validateNextPageLink(pageBody.NextPageLink, request.query, next, queryOpts);
    }
    if (!pages.some((page) => JSON.parse(page.raw_response).Items.length)) throw new Error("No retail meters returned");
    evidence.status = "COMPLETE";
    evidence.pages = pages;
    assertSnapshots(failureSnapshots.filter((snapshot) => path2.basename(snapshot.path) !== "request-ledger.json"));
    verifyCapturedFailure(request.mcp_failure, void 0, cwd, ledgerPath);
    writeExclusive(output, `${JSON.stringify(evidence, null, 2)}
`);
    return evidence;
  } catch (cause) {
    evidence.status = "FAILED";
    let priorCompletedDirect = null;
    let priorBundlePath = null;
    let sameNormalizedRequest = false;
    if (stage === "reservation") {
      try {
        const targetQueryHash = digestObject({ ...request.query, page_url: initial.href });
        const requestQueryDigest = digestObject(request.query);
        const candidateAttempt = sharedLedger?.attempts?.find(
          (attempt) => attempt.source === "direct" && attempt.state === "completed" && attempt.query_hash === targetQueryHash && attempt.request_binding_path !== requestBinding
        ) ?? null;
        if (candidateAttempt && existsSync(evidenceDir)) {
          for (const entry of readdirSync(evidenceDir)) {
            if (!entry.endsWith(".json") || entry.endsWith(".failure.json") || entry === "request-ledger.json") continue;
            const candidateFile = path2.join(evidenceDir, entry);
            try {
              const doc = JSON.parse(readSnapshot(candidateFile).bytes);
              if (doc?.schema_version === "retail-price-evidence-v1" && doc?.status === "COMPLETE" && Array.isArray(doc.pages) && doc.pages.length > 0 && doc.request_binding_path === candidateAttempt.request_binding_path && digestObject(doc.query) === requestQueryDigest && Array.isArray(doc.attempts) && doc.attempts.some((a) => a.call_id === candidateAttempt.call_id && a.state === "completed")) {
                priorCompletedDirect = candidateAttempt;
                priorBundlePath = path2.relative(cwd, candidateFile).replaceAll("\\", "/");
                break;
              }
            } catch {
            }
          }
          if (priorCompletedDirect && priorBundlePath) {
            try {
              const priorBinding = JSON.parse(
                readSnapshot(path2.resolve(cwd, priorCompletedDirect.request_binding_path)).bytes
              );
              const currentBinding = JSON.parse(readSnapshot(path2.resolve(cwd, requestBinding)).bytes);
              sameNormalizedRequest = Boolean(priorBinding?.request_sha256) && priorBinding.request_sha256 === currentBinding?.request_sha256;
            } catch {
              sameNormalizedRequest = false;
            }
          }
        }
      } catch {
        priorCompletedDirect = null;
        priorBundlePath = null;
      }
    }
    const priorReuseHint = priorCompletedDirect && priorBundlePath ? sameNormalizedRequest ? `Identical direct query already completed under a same-input prior request binding (call_id: '${priorCompletedDirect.call_id}', evidence: '${priorBundlePath}'). Reuse '${priorBundlePath}' directly in estimate.evidence[] without provenance: "historical-import".` : `Identical direct query already completed under a prior request binding (call_id: '${priorCompletedDirect.call_id}', evidence: '${priorBundlePath}'). Reuse '${priorBundlePath}' with provenance: "historical-import" in estimate.evidence[] instead of re-fetching.` : null;
    evidence.failure = {
      code: priorReuseHint ? "PRIOR_DIRECT_EVIDENCE_EXISTS" : "RETAIL_EVIDENCE_FAILED",
      stage,
      ...cause?.code ? { os_error_code: String(cause.code) } : {},
      diagnostic: priorReuseHint ?? "Direct pricing request failed; inspect preserved evidence locally",
      ...priorCompletedDirect && priorBundlePath ? { prior_call_id: priorCompletedDirect.call_id, prior_evidence_path: priorBundlePath } : {}
    };
    evidence.ledger_counts = withLedger(output, (ledger) => {
      evidence.requests_used = ledger.attempts.filter((attempt) => {
        if (attempt.source !== "direct" || !attempt.issued_confirmed) return false;
        const { page_url: _page, ...query } = attempt.query;
        return digestObject(query) === digestObject(request.query);
      }).length;
      return ledgerCounts(ledger);
    });
    const failurePath = `${output}.failure.json`;
    if (!existsSync(failurePath)) writeExclusive(failurePath, `${JSON.stringify(evidence, null, 2)}
`);
    const httpStatus = evidence.attempts.at(-1)?.http_status;
    const error = new Error(
      priorReuseHint ? `Retail evidence failed at ${stage}: ${priorReuseHint}` : `Retail evidence failed at ${stage}${Number.isInteger(httpStatus) ? ` (HTTP ${httpStatus})` : ""}`
    );
    error.cause = { code: cause.code ?? "RETAIL_REQUEST_FAILED" };
    error.result = evidence;
    throw error;
  }
}
async function main(args = process.argv.slice(2)) {
  try {
    const { values } = parseArgs({
      args,
      options: {
        request: { type: "string" },
        output: { type: "string" },
        "retry-transient": { type: "boolean" },
        help: { type: "boolean" }
      }
    });
    if (values.help) {
      console.log(
        "Usage: node tools/scripts/fetch-retail-price-evidence.mjs --request REQUEST.json --output NEW-EVIDENCE.json [--retry-transient]\nRequires query, current mcp_failure {kind, recorded_at, attempts}, remaining_requests.\nPublic Consumption prices only; no auth, no redirects; optional single --retry-transient for HTTP 429/503; max four pages, 15s/page.\nWrites evidence exclusively after complete validation; never overwrites or calculates an estimate."
      );
      return 0;
    }
    if (!values.request || !values.output) throw new Error("--request and --output are required");
    try {
      lstatSync(values.output);
      throw new Error("Output already exists; preserve prior evidence and select a new path");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    const evidence = await fetchRetailEvidence(JSON.parse(readFileSync(values.request, "utf8")), fetch, {
      outputPath: values.output,
      retryTransient: Boolean(values["retry-transient"])
    });
    console.log(
      JSON.stringify({ status: "EVIDENCE_READY", file_path: values.output, requests_used: evidence.requests_used })
    );
    return 0;
  } catch (error) {
    const failure = error.result?.failure;
    console.error(
      JSON.stringify({
        status: "FAILED",
        code: failure?.code ?? "PREFLIGHT_FAILED",
        stage: failure?.stage ?? "preflight",
        requests_used: error.result?.requests_used ?? 0,
        ledger_counts: error.result?.ledger_counts,
        ...failure?.prior_call_id ? { prior_call_id: failure.prior_call_id } : {},
        ...failure?.prior_evidence_path ? { prior_evidence_path: failure.prior_evidence_path } : {},
        diagnostic: failure?.diagnostic ?? "Retail fallback failed; preserve the durable ledger and inspect local evidence"
      })
    );
    return 1;
  }
}
if (!globalThis.__APEX_MCP_BUNDLED__ && process.argv[1] && path2.basename(process.argv[1]) === "fetch-retail-price-evidence.mjs" && path2.resolve(process.argv[1]) === fileURLToPath2(import.meta.url)) process.exit(await main());
export {
  fetchRetailEvidence,
  main,
  normalizeCapturedAttemptQuery,
  retailQueryUrl,
  validateFailure,
  validateNextPageLink,
  validatePage
};
