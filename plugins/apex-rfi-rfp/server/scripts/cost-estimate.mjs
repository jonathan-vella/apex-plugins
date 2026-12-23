#!/usr/bin/env node

// tools/scripts/cost-estimate.mjs
import { createHash as createHash3, randomUUID as randomUUID3 } from "node:crypto";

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

// tools/scripts/cost-estimate.mjs
import fs7 from "node:fs";
import path7 from "node:path";
import { parseArgs as parseArgs3 } from "node:util";

// tools/scripts/_lib/project-paths.mjs
import fs4 from "node:fs";
import path3 from "node:path";
import os from "node:os";
import crypto from "node:crypto";

// tools/scripts/_lib/json.mjs
import fs2 from "node:fs";
function readJson(filePath) {
  return JSON.parse(fs2.readFileSync(filePath, "utf8"));
}
function canonicalJson(value) {
  return JSON.stringify(
    value,
    (_key, item) => item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : item
  );
}

// tools/scripts/_lib/workspace-containment.mjs
import fs3 from "node:fs";
import path2 from "node:path";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
var WorkspaceContainmentError = class extends Error {
  constructor(message, code = "WORKSPACE_CONTAINMENT_VIOLATION") {
    super(message);
    this.name = "WorkspaceContainmentError";
    this.code = code;
  }
};
function normalizeForCompare(filePath, caseInsensitive) {
  const normalized = path2.resolve(filePath);
  return caseInsensitive ? normalized.toLowerCase() : normalized;
}
function isWithinRoot(rootPath, candidatePath, caseInsensitive) {
  const rootCmp = normalizeForCompare(rootPath, caseInsensitive);
  const candCmp = normalizeForCompare(candidatePath, caseInsensitive);
  if (rootCmp === candCmp) return true;
  const rel = path2.relative(rootCmp, candCmp);
  return rel !== "" && !rel.startsWith("..") && !path2.isAbsolute(rel);
}
function normalizeTargetPath(targetPath) {
  if (path2.win32.isAbsolute(targetPath) || path2.posix.isAbsolute(targetPath)) {
    return targetPath;
  }
  return targetPath.replace(/[\\/]/g, path2.sep);
}
function relativeSegments(rootPath, candidatePath) {
  const relative = path2.relative(rootPath, candidatePath);
  if (relative === "") return [];
  if (relative === ".." || relative.startsWith(`..${path2.sep}`) || path2.isAbsolute(relative)) {
    throw new WorkspaceContainmentError(
      `Path escapes workspace root: ${candidatePath}`,
      "PATH_ESCAPES_WORKSPACE"
    );
  }
  return relative.split(path2.sep);
}
function inspectPathSegments(realRoot, segments, targetPath, allowMissing) {
  let cursor = realRoot;
  let realCursor = realRoot;
  const pending = [];
  let missing = false;
  for (const segment of segments) {
    cursor = path2.join(cursor, segment);
    if (missing) {
      pending.push(segment);
      continue;
    }
    let metadata;
    try {
      metadata = fs3.lstatSync(cursor);
    } catch (err) {
      if (allowMissing && err.code === "ENOENT") {
        missing = true;
        pending.push(segment);
        continue;
      }
      throw err;
    }
    if (metadata.isSymbolicLink()) {
      throw new WorkspaceContainmentError(
        `Symbolic links and junctions are not permitted in workspace paths: ${targetPath}`,
        "LINKED_WORKSPACE_PATH"
      );
    }
    const resolved = fs3.realpathSync(cursor);
    if (!isWithinRoot(realRoot, resolved, process.platform === "win32")) {
      throw new WorkspaceContainmentError(
        `Resolved path escapes workspace root: ${targetPath}`,
        "SYMLINK_ESCAPES_WORKSPACE"
      );
    }
    realCursor = resolved;
  }
  return {
    missing,
    realPath: missing ? path2.resolve(realCursor, ...pending) : realCursor
  };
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
  try {
    const rootMetadata = fs3.lstatSync(path2.resolve(workspaceRoot));
    if (rootMetadata.isSymbolicLink()) {
      throw new WorkspaceContainmentError(
        `workspaceRoot must not be a symbolic link or junction: ${workspaceRoot}`,
        "LINKED_WORKSPACE_PATH"
      );
    }
  } catch (err) {
    if (err instanceof WorkspaceContainmentError) throw err;
    throw new WorkspaceContainmentError(
      `workspaceRoot does not exist or cannot be resolved: ${workspaceRoot} (${err.message})`,
      "MISSING_WORKSPACE_ROOT"
    );
  }
  let realRoot;
  try {
    realRoot = fs3.realpathSync(path2.resolve(workspaceRoot));
  } catch (err) {
    throw new WorkspaceContainmentError(
      `workspaceRoot does not exist or cannot be resolved: ${workspaceRoot} (${err.message})`,
      "MISSING_WORKSPACE_ROOT"
    );
  }
  const lexicalRoot = path2.resolve(workspaceRoot);
  const normalizedTarget = normalizeTargetPath(targetPath);
  const isForeignWindowsAbsolute = process.platform !== "win32" && (/^[A-Za-z]:[\\/]/.test(targetPath) || /^\\\\[^\\]/.test(targetPath));
  if (isForeignWindowsAbsolute) {
    throw new WorkspaceContainmentError(
      `Path uses an absolute path outside this platform: ${targetPath}`,
      "PATH_ESCAPES_WORKSPACE"
    );
  }
  const candidate = path2.isAbsolute(normalizedTarget) ? path2.resolve(normalizedTarget) : path2.resolve(realRoot, normalizedTarget);
  if (!isWithinRoot(realRoot, candidate, caseInsensitive) && !isWithinRoot(lexicalRoot, candidate, caseInsensitive)) {
    throw new WorkspaceContainmentError(
      `Path escapes workspace root: ${targetPath}`,
      "PATH_ESCAPES_WORKSPACE"
    );
  }
  const candidateRelative = isWithinRoot(realRoot, candidate, caseInsensitive) ? relativeSegments(realRoot, candidate) : relativeSegments(lexicalRoot, candidate);
  let inspected;
  try {
    inspected = inspectPathSegments(realRoot, candidateRelative, targetPath, allowMissing);
  } catch (err) {
    if (err instanceof WorkspaceContainmentError) throw err;
    const code = err && typeof err === "object" && "code" in err ? err.code : null;
    if (!allowMissing && (code === "ENOENT" || code === "ENOTDIR")) {
      throw new WorkspaceContainmentError(
        `Target path does not exist: ${targetPath}`,
        "MISSING_TARGET_PATH"
      );
    }
    throw err;
  }
  const resolvedReal = inspected.realPath;
  if (!isWithinRoot(realRoot, resolvedReal, caseInsensitive)) {
    throw new WorkspaceContainmentError(
      `Resolved realpath escapes workspace root: ${targetPath}`,
      "SYMLINK_ESCAPES_WORKSPACE"
    );
  }
  const relNative = path2.relative(
    normalizeForCompare(realRoot, caseInsensitive),
    normalizeForCompare(resolvedReal, caseInsensitive)
  );
  if (!allowRoot && relNative === "") {
    throw new WorkspaceContainmentError(
      `Path must be strictly inside workspace root, not the root itself: ${targetPath}`,
      "ROOT_NOT_ALLOWED"
    );
  }
  const exactRel = path2.relative(realRoot, resolvedReal);
  const relativePosix = (exactRel === "" ? "." : exactRel).split(path2.sep).join("/");
  return { realRoot, realPath: resolvedReal, relativePosix };
}
function atomicWriteContainedFile(workspaceRoot, targetPath, data, options = {}) {
  const target = resolveContainedPath(workspaceRoot, targetPath, { allowMissing: true });
  const relative = path2.relative(target.realRoot, target.realPath);
  if (relative.startsWith(`..${path2.sep}`) || path2.isAbsolute(relative)) {
    throw new WorkspaceContainmentError(`Output path escapes workspace: ${targetPath}`);
  }
  const posixLauncher = [
    "import os,stat,sys",
    "root=sys.argv[1]",
    "relative=sys.argv[2].split(os.sep)",
    "mode=int(sys.argv[3],8)",
    "flags=os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW",
    "root_fd=os.open(root,flags)",
    "parent_fd=root_fd",
    "temp=None",
    "try:",
    " for component in relative[:-1]:",
    "  try: next_fd=os.open(component,flags,dir_fd=parent_fd)",
    "  except FileNotFoundError:",
    "   os.mkdir(component,mode=0o755,dir_fd=parent_fd)",
    "   next_fd=os.open(component,flags,dir_fd=parent_fd)",
    "  if parent_fd != root_fd: os.close(parent_fd)",
    "  parent_fd=next_fd",
    " temp='.'+relative[-1]+'.'+sys.argv[4]+'.tmp'",
    " fd=os.open(temp,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,mode,dir_fd=parent_fd)",
    " try:",
    "  data=sys.stdin.buffer.read()",
    "  while data:",
    "   written=os.write(fd,data)",
    "   data=data[written:]",
    "  os.fsync(fd)",
    " finally: os.close(fd)",
    " try: info=os.stat(relative[-1],dir_fd=parent_fd,follow_symlinks=False)",
    " except FileNotFoundError: info=None",
    " if info is not None and not stat.S_ISREG(info.st_mode): raise OSError('Output target must be a regular file')",
    " os.replace(temp,relative[-1],src_dir_fd=parent_fd,dst_dir_fd=parent_fd)",
    " os.fsync(parent_fd)",
    "finally:",
    " if temp is not None:",
    "  try: os.unlink(temp,dir_fd=parent_fd)",
    "  except FileNotFoundError: pass",
    " if parent_fd != root_fd: os.close(parent_fd)",
    " os.close(root_fd)"
  ];
  const windowsLauncher = [
    "import ctypes,os,stat,sys",
    "root=os.path.abspath(sys.argv[1])",
    "parts=sys.argv[2].split(os.sep)",
    "target=os.path.abspath(os.path.join(root,*parts))",
    "if os.path.commonpath([root,target]) != root: raise OSError('Output path escapes workspace')",
    "parent=os.path.dirname(target)",
    "os.makedirs(parent,exist_ok=True)",
    "kernel32=ctypes.windll.kernel32",
    "kernel32.CreateFileW.restype=ctypes.c_void_p",
    "kernel32.GetFileAttributesW.restype=ctypes.c_uint32",
    "kernel32.GetLongPathNameW.restype=ctypes.c_uint32",
    "def normalize_windows_path(value):",
    " value=value.removeprefix('\\\\\\\\?\\\\')",
    " if value.startswith('UNC\\\\'): value='\\\\\\\\'+value[4:]",
    " buffer=ctypes.create_unicode_buffer(32768)",
    " length=kernel32.GetLongPathNameW(value,buffer,len(buffer))",
    " return os.path.normcase(os.path.abspath(buffer.value if length else value))",
    "attributes=kernel32.GetFileAttributesW(parent)",
    "if attributes == 0xFFFFFFFF or attributes & 0x400: raise OSError('Output parent is missing or linked')",
    "handle=kernel32.CreateFileW(parent,0x80000000,0x00000003,None,3,0x02000000|0x00200000,None)",
    "if handle == ctypes.c_void_p(-1).value: raise OSError(ctypes.get_last_error(),'Cannot pin output parent')",
    "temp=None",
    "try:",
    " buffer=ctypes.create_unicode_buffer(32768)",
    " length=kernel32.GetFinalPathNameByHandleW(handle,buffer,len(buffer),0)",
    " if not length: raise OSError(ctypes.get_last_error(),'Cannot resolve pinned output parent')",
    " if normalize_windows_path(buffer.value) != normalize_windows_path(parent): raise OSError('Output parent changed while opening')",
    " temp=os.path.join(parent,'.'+os.path.basename(target)+'.'+sys.argv[4]+'.tmp')",
    " fd=os.open(temp,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_BINARY,int(sys.argv[3],8))",
    " try:",
    "  data=sys.stdin.buffer.read()",
    "  while data:",
    "   written=os.write(fd,data)",
    "   data=data[written:]",
    "  os.fsync(fd)",
    " finally: os.close(fd)",
    " target_attributes=kernel32.GetFileAttributesW(target)",
    " if target_attributes != 0xFFFFFFFF and target_attributes & 0x400: raise OSError('Output target cannot be a link')",
    " try: info=os.stat(target,follow_symlinks=False)",
    " except FileNotFoundError: info=None",
    " if info is not None and not stat.S_ISREG(info.st_mode): raise OSError('Output target must be a regular file')",
    " os.replace(temp,target)",
    "finally:",
    " if temp is not None:",
    "  try: os.unlink(temp)",
    "  except FileNotFoundError: pass",
    " kernel32.CloseHandle(handle)"
  ];
  const launcher = (process.platform === "win32" ? windowsLauncher : posixLauncher).join("\n");
  const bytes = Buffer.isBuffer(data) ? data : Buffer.from(data, options.encoding ?? "utf8");
  const python = process.env.APEX_PYTHON || (process.platform === "win32" ? "python" : "python3");
  const result = spawnSync(
    python,
    ["-I", "-S", "-B", "-c", launcher, target.realRoot, relative, (options.mode ?? 438).toString(8), randomUUID()],
    {
      input: bytes,
      encoding: null,
      windowsHide: true,
      env: Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith("PYTHON")))
    }
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new WorkspaceContainmentError(
      `Pinned atomic write failed for ${targetPath}: ${(result.stderr ?? Buffer.alloc(0)).toString("utf8").trim()}`,
      "ATOMIC_WRITE_FAILED"
    );
  }
  return resolveContainedPath(workspaceRoot, target.realPath);
}

// tools/scripts/_lib/project-paths.mjs
var LAYOUT_SUBDIRS = ["assets", "contracts", "reviews", "_meta"];
var KNOWN_SUBDIRS = /* @__PURE__ */ new Set([...LAYOUT_SUBDIRS, "inputs", "pricing", "previews", "scratch"]);
var SEARCH_SUBDIRS = [
  "contracts",
  "reviews",
  "_meta",
  "assets",
  path3.join("_meta", "pricing"),
  path3.join("_meta", "previews"),
  path3.join("_meta", "scratch"),
  path3.join("_meta", "inputs")
];
var PROJECT_IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,98}[A-Za-z0-9_-]$|^[A-Za-z0-9]$/;
function validateProjectIdentifier(project) {
  if (typeof project !== "string" || !PROJECT_IDENTIFIER.test(project)) {
    throw new Error(
      "Invalid project identifier: expected 1-100 ASCII letters, digits, underscores, dots, or hyphens, starting with a letter or digit and not ending in a dot"
    );
  }
  return project;
}
function resolveProjectDirectory(root, project, options = {}) {
  validateProjectIdentifier(project);
  const workspace = path3.resolve(root);
  return resolveContainedPath(workspace, path3.join("agent-output", project), {
    allowMissing: true,
    ...options
  });
}
function containedProjectPath(projectDir, relativePath, options = {}) {
  const pdir = projectDirFromPath(projectDir);
  validateProjectIdentifier(path3.basename(pdir));
  const workspace = path3.dirname(path3.dirname(pdir));
  const canonicalProject = resolveContainedPath(workspace, pdir, {
    allowMissing: false,
    allowRoot: true
  }).realPath;
  return resolveContainedPath(canonicalProject, relativePath, {
    allowMissing: true,
    ...options
  }).realPath;
}
function projectDirFromPath(fileOrDirPath) {
  const normalized = path3.resolve(fileOrDirPath);
  const parts = normalized.split(path3.sep);
  const aoIdx = parts.lastIndexOf("agent-output");
  if (aoIdx >= 0 && aoIdx + 1 < parts.length) {
    return parts.slice(0, aoIdx + 2).join(path3.sep) || path3.sep;
  }
  let dir = normalized;
  try {
    if (fs4.existsSync(normalized) && fs4.statSync(normalized).isFile()) {
      dir = path3.dirname(normalized);
    } else if (path3.extname(normalized)) {
      dir = path3.dirname(normalized);
    }
  } catch {
    if (path3.extname(normalized)) dir = path3.dirname(normalized);
  }
  while (KNOWN_SUBDIRS.has(path3.basename(dir))) {
    dir = path3.dirname(dir);
  }
  return dir;
}
function isLayoutV2(projectDir) {
  return fs4.existsSync(path3.join(projectDir, "_meta", "00-session-state.json")) || fs4.existsSync(path3.join(projectDir, "contracts")) || fs4.existsSync(path3.join(projectDir, "reviews"));
}
function resolveSessionStatePath(projectDir) {
  const pdir = projectDirFromPath(projectDir);
  const v2 = containedProjectPath(pdir, path3.join("_meta", "00-session-state.json"));
  const v1 = containedProjectPath(pdir, "00-session-state.json");
  if (fs4.existsSync(v2)) return v2;
  if (fs4.existsSync(v1)) return v1;
  return isLayoutV2(pdir) ? v2 : v1;
}
function resolveInSubdir(projectDir, subdir, filename) {
  const pdir = projectDirFromPath(projectDir);
  if (typeof filename !== "string" || filename !== path3.basename(filename) || /[\\/]/.test(filename)) {
    throw new Error("Artifact filename must be a single path segment");
  }
  const name = filename;
  const v2 = path3.join(pdir, subdir, name);
  const v1 = path3.join(pdir, name);
  if (fs4.existsSync(v2)) return containedProjectPath(pdir, path3.join(subdir, name));
  if (fs4.existsSync(v1)) return containedProjectPath(pdir, name);
  return containedProjectPath(pdir, isLayoutV2(pdir) ? path3.join(subdir, name) : name);
}
var POLICY_FILE = /^(?:(?:04-(?:governance-constraints|policy-feasibility)|subscription-[1-9][0-9]*)\.json|assessment-step-(?:[1-9][0-9]*|3_5)\.(?:json|md))$/;
function privatePolicyContext(projectDir, filename, options = {}) {
  if (POLICY_FILE.test(filename)) {
    const pdir = projectDirFromPath(projectDir);
    const stateFile = resolveSessionStatePath(pdir);
    if (fs4.existsSync(stateFile)) {
      const state = readJson(stateFile);
      const record = state.decisions?.material_inputs?.azure_read_scope;
      if (record?.value?.scope_ref) {
        const reference = record.value.scope_ref;
        if (!/^[a-f0-9]{32}$/.test(reference)) throw new Error("Invalid private policy scope reference");
        const workspace = fs4.realpathSync(path3.dirname(path3.dirname(pdir)));
        const stateHome = options?.stateHome || process.env.XDG_STATE_HOME || path3.join(os.homedir(), ".local", "state");
        if (!path3.isAbsolute(stateHome)) throw new Error("Private policy state home must be absolute");
        const hash = (value) => crypto.createHash("sha256").update(canonicalJson(value)).digest("hex");
        const directory = path3.join(stateHome, "apex", "policy", hash(workspace), reference);
        const inside = (parent, target2) => {
          const relative = path3.relative(parent, target2);
          return relative === "" || !relative.startsWith(`..${path3.sep}`) && relative !== ".." && !path3.isAbsolute(relative);
        };
        if (inside(workspace, path3.resolve(directory)) || fs4.realpathSync(directory) !== path3.resolve(directory)) {
          throw new Error("Private policy storage must be outside the repository without symlinks");
        }
        const scopeFile = path3.join(directory, "scope.json");
        const privateFile = (file) => {
          const metadata = fs4.lstatSync(file);
          if (!metadata.isFile() || process.platform !== "win32" && (metadata.mode & 63) !== 0) {
            throw new Error("Private policy evidence requires an owner-only regular file");
          }
        };
        privateFile(scopeFile);
        const scope = readJson(scopeFile);
        if (scope.project !== path3.basename(pdir) || scope.workspace !== hash(workspace) || hash(scope) !== record.value.scope_sha256 || scope.authorized !== true || scope.policy_read_scope !== "subscription-and-inherited" || scope.request_id !== record.request_id || scope.owner !== record.owner || JSON.stringify(scope.environments) !== JSON.stringify(record.environments)) {
          throw new Error("Private policy scope is changed or differently authorized");
        }
        const target = path3.join(directory, filename);
        if (fs4.existsSync(target)) privateFile(target);
        return { target, reference, scope, state, record };
      }
    }
  }
  return null;
}
function resolveContractPath(projectDir, filename, options = {}) {
  if (["04-governance-constraints.json", "04-policy-feasibility.json"].includes(filename)) {
    const context = privatePolicyContext(projectDir, filename, options);
    if (context) return context.target;
  }
  return resolveInSubdir(projectDir, "contracts", filename);
}
function resolveProjectFile(projectDir, relOrName) {
  const pdir = projectDirFromPath(projectDir);
  validateProjectIdentifier(path3.basename(pdir));
  let rel = String(relOrName);
  const aoPrefixMatch = rel.match(/(?:^|[\\/])agent-output[\\/][^\\/]+[\\/](.+)$/);
  if (aoPrefixMatch) {
    const referencedProject = rel.match(/(?:^|[\\/])agent-output[\\/](?<project>[^\\/]+)[\\/]/)?.groups?.project;
    validateProjectIdentifier(referencedProject);
    if (referencedProject !== path3.basename(pdir)) throw new Error("Evidence reference targets a different project");
    rel = aoPrefixMatch[1];
  }
  const direct = containedProjectPath(pdir, rel);
  if (fs4.existsSync(direct)) return direct;
  for (const prefix of [
    containedProjectPath(pdir, path3.join("_meta", "inputs", rel)),
    containedProjectPath(pdir, path3.join("_meta", rel)),
    containedProjectPath(pdir, path3.join("_meta", "scratch", rel)),
    containedProjectPath(pdir, path3.join("_meta", "pricing", rel)),
    containedProjectPath(pdir, path3.join("_meta", "previews", rel))
  ]) {
    if (fs4.existsSync(prefix)) return prefix;
  }
  const name = path3.basename(rel);
  for (const sub of SEARCH_SUBDIRS) {
    const candidate = containedProjectPath(pdir, path3.join(sub, name));
    if (fs4.existsSync(candidate)) return candidate;
  }
  const rootCandidate = containedProjectPath(pdir, name);
  if (fs4.existsSync(rootCandidate)) return rootCandidate;
  return direct;
}

// tools/scripts/fetch-retail-price-evidence.mjs
import { lstatSync, readFileSync, existsSync, readdirSync } from "node:fs";
import path5 from "node:path";
import { createHash as createHash2 } from "node:crypto";
import { parseArgs } from "node:util";

// tools/scripts/_lib/pricing-evidence.mjs
import fs5 from "node:fs";
import os2 from "node:os";
import path4 from "node:path";
import { createHash, randomUUID as randomUUID2 } from "node:crypto";
import { fileURLToPath as fileURLToPath2 } from "node:url";
var PRICING_ROOT = path4.resolve(path4.dirname(fileURLToPath2(import.meta.url)), "../../..");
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
      fs5.renameSync(src, dst);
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
  const fd = fs5.openSync(directory, "r");
  try {
    fs5.fsyncSync(fd);
  } catch (error) {
    if (!["EINVAL", "EPERM", "EBADF"].includes(error?.code)) throw error;
  } finally {
    fs5.closeSync(fd);
  }
}
function safePath(target) {
  const resolved = path4.resolve(target);
  let current = path4.parse(resolved).root;
  for (const part of resolved.slice(current.length).split(path4.sep)) {
    current = path4.join(current, part);
    try {
      if (fs5.lstatSync(current).isSymbolicLink()) throw new Error("Pricing paths must not contain symlinks");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  return resolved;
}
function resolvePricingWorkspacePath(target, cwd = process.cwd()) {
  const directory = path4.resolve(cwd);
  const reference = target.replaceAll("\\", "/");
  if (path4.isAbsolute(target)) return path4.normalize(target);
  if (reference.startsWith("agent-output/")) {
    let ancestor = directory;
    while (path4.dirname(ancestor) !== ancestor) {
      if (path4.basename(ancestor) === "agent-output") return path4.resolve(path4.dirname(ancestor), target);
      ancestor = path4.dirname(ancestor);
    }
  }
  if (!path4.isAbsolute(target) && (directory === PRICING_ROOT || directory.startsWith(`${PRICING_ROOT}${path4.sep}`)) && /^(tools|\.github)\//.test(reference))
    return path4.resolve(PRICING_ROOT, target);
  return path4.resolve(directory, target);
}
function readSnapshot(target, reader, cwd = process.cwd()) {
  const filename = safePath(resolvePricingWorkspacePath(target, cwd));
  if (reader) {
    const bytes = Buffer.from(reader(target));
    return { path: filename, reference: target, bytes, sha256: sha256(bytes), reader, cwd };
  }
  const fd = fs5.openSync(filename, fs5.constants.O_RDONLY | fs5.constants.O_NOFOLLOW);
  try {
    if (!fs5.fstatSync(fd).isFile()) throw new Error("Pricing input must be a regular file");
    const bytes = fs5.readFileSync(fd);
    return { path: filename, bytes, sha256: sha256(bytes) };
  } finally {
    fs5.closeSync(fd);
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
  fs5.mkdirSync(path4.dirname(filename), { recursive: true });
  const staging = `${filename}.${randomUUID2()}.pending`;
  const fd = fs5.openSync(staging, "wx", 384);
  try {
    fs5.writeFileSync(fd, bytes);
    fs5.fsyncSync(fd);
    fs5.closeSync(fd);
    fs5.linkSync(staging, filename);
    syncDirectory(path4.dirname(filename));
  } catch (error) {
    try {
      fs5.closeSync(fd);
    } catch {
    }
    throw error;
  } finally {
    fs5.unlinkSync(staging);
  }
}
function evidenceDirectoryPath(output) {
  const parent = path4.dirname(path4.resolve(output));
  const target = path4.basename(parent) === "pricing-evidence" ? parent : path4.join(parent, "pricing-evidence");
  return safePath(target);
}
function evidenceDirectory(output) {
  const directory = evidenceDirectoryPath(output);
  fs5.mkdirSync(directory, { recursive: true });
  return directory;
}
function acquirePricingLock(target) {
  const filename = safePath(target);
  let fd;
  try {
    fd = fs5.openSync(filename, "wx", 384);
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
    const recovery = fs5.openSync(recoveryPath, "wx", 384);
    try {
      if (readSnapshot(filename).sha256 !== snapshot.sha256)
        throw new Error("Pricing lock ownership changed", { cause: error });
      fs5.unlinkSync(filename);
      fd = fs5.openSync(filename, "wx", 384);
    } finally {
      fs5.closeSync(recovery);
      fs5.unlinkSync(recoveryPath);
    }
  }
  const owner = {
    schema_version: "pricing-lock-v1",
    pid: process.pid,
    token: randomUUID2(),
    created_at: (/* @__PURE__ */ new Date()).toISOString()
  };
  fs5.writeFileSync(fd, JSON.stringify(owner));
  fs5.fsyncSync(fd);
  return { fd, filename, token: owner.token };
}
function releasePricingLock(lock) {
  if (process.platform === "win32") {
    let shouldUnlink = false;
    try {
      const owner = JSON.parse(readSnapshot(lock.filename).bytes);
      shouldUnlink = owner.schema_version === "pricing-lock-v1" && owner.token === lock.token && owner.pid === process.pid;
    } finally {
      fs5.closeSync(lock.fd);
    }
    if (shouldUnlink) {
      try {
        fs5.unlinkSync(lock.filename);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
    return;
  }
  try {
    const owner = JSON.parse(readSnapshot(lock.filename).bytes);
    if (owner.schema_version === "pricing-lock-v1" && owner.token === lock.token && owner.pid === process.pid)
      fs5.unlinkSync(lock.filename);
  } finally {
    fs5.closeSync(lock.fd);
  }
}
function withLedger(output, operation) {
  const directory = evidenceDirectory(output);
  const filename = path4.join(directory, "request-ledger.json");
  const lock = `${filename}.lock`;
  const ownership = acquirePricingLock(lock);
  try {
    const ledger = fs5.existsSync(filename) ? JSON.parse(readSnapshot(filename).bytes) : { schema_version: "pricing-request-ledger-v1", attempts: [] };
    if (ledger.schema_version !== "pricing-request-ledger-v1" || !Array.isArray(ledger.attempts))
      throw new Error("Invalid pricing request ledger");
    const result = operation(ledger, directory);
    const staging = `${filename}.${randomUUID2()}.pending`;
    const fd = fs5.openSync(staging, "wx", 384);
    try {
      fs5.writeFileSync(fd, `${JSON.stringify(ledger, null, 2)}
`);
      fs5.fsyncSync(fd);
    } catch (error) {
      try {
        fs5.closeSync(fd);
      } catch {
      }
      try {
        fs5.unlinkSync(staging);
      } catch {
      }
      throw error;
    }
    fs5.closeSync(fd);
    try {
      renameSyncAtomic(staging, filename);
    } catch (error) {
      try {
        fs5.unlinkSync(staging);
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
      const retryableError = previous.state === "error" && ([408, 429, 500, 502, 503, 504].includes(previous.http_status) || previous.failure_stage === "fetch" || isFailedOffloadNoticeAttempt(previous, cwd));
      const maxRetriesForSource = source === "direct" && ([408, 429, 500, 502, 503, 504].includes(previous.http_status) || previous.failure_stage === "fetch") ? 2 : 1;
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
function resolveBatchQueryPath(directory, callId, rawQueryPath, cwd) {
  if (rawQueryPath) {
    const resolved = safePath(path4.isAbsolute(rawQueryPath) ? rawQueryPath : path4.resolve(cwd, rawQueryPath));
    const norm = (p) => process.platform === "win32" ? p.toLowerCase() : p;
    const dirPrefix = norm(directory.endsWith(path4.sep) ? directory : `${directory}${path4.sep}`);
    if (!norm(resolved).startsWith(dirPrefix)) {
      throw new Error(`Batch query path must remain inside pricing evidence directory: ${rawQueryPath}`);
    }
    return resolved;
  }
  const safeId = callId.replace(/[^A-Za-z0-9_.-]/g, "_").replace(/^\.+/, "") || "query";
  return safePath(path4.join(directory, `${safeId}-query.json`));
}
var DISPATCH_FILTER_FIELDS = [
  "serviceName",
  "armRegionName",
  "armSkuName",
  "productName",
  "skuName",
  "meterName",
  "priceType"
];
function parseConjunctiveFilterClauses(filter) {
  if (typeof filter !== "string" || !filter.trim() || filter.length > 500 || [...filter].some((c) => c.charCodeAt(0) < 32)) {
    throw new Error("Invalid query field: filter");
  }
  const parsed = {};
  for (const rawClause of filter.split(/\s+and\s+/i)) {
    const clause = rawClause.trim();
    const match = clause.match(/^([A-Za-z][A-Za-z0-9]*)\s+eq\s+'((?:''|[^'])*)'$/i);
    if (!match) {
      throw new Error(`Unsupported or unsafe OData filter clause: ${clause}`);
    }
    const [, field, rawVal] = match;
    if (!DISPATCH_FILTER_FIELDS.includes(field)) {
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
function buildCanonicalDispatchParameters(query) {
  if (!query || typeof query !== "object" || Array.isArray(query)) {
    throw new Error("query must be an object");
  }
  const effective = {};
  for (const field of DISPATCH_FILTER_FIELDS) {
    if (typeof query[field] === "string" && query[field].trim()) {
      effective[field] = query[field].trim();
    }
  }
  if (Object.hasOwn(query, "filter") && query.filter !== void 0) {
    const parsedFilter = parseConjunctiveFilterClauses(query.filter);
    for (const [field, value] of Object.entries(parsedFilter)) {
      if (Object.hasOwn(effective, field) && effective[field] !== value) {
        throw new Error(`Query field '${field}' contradicts filter clause`);
      }
      effective[field] = value;
    }
  }
  const filter = DISPATCH_FILTER_FIELDS.filter((field) => Object.hasOwn(effective, field)).map((field) => `${field} eq '${effective[field].replaceAll("'", "''")}'`).join(" and ");
  const currency = typeof query.currencyCode === "string" && query.currencyCode.trim() ? query.currencyCode.trim() : "USD";
  return {
    canonicalFilter: filter,
    dispatchParameters: { currency, filter }
  };
}
function prepareQueriesBatch({
  output,
  items,
  source = "mcp",
  remaining_requests = 20,
  request_binding_path,
  cwd = process.cwd()
}) {
  if (!Array.isArray(items) || items.length === 0)
    throw new Error("prepare_queries requires a non-empty queries array");
  if (!["mcp", "direct"].includes(source))
    throw new Error("Unsupported pricing query source");
  const normalizedBatchItems = items.map((item) => {
    if (!item || typeof item !== "object") throw new Error("Each batch query entry must be an object");
    if (!item.call_id || typeof item.call_id !== "string" || !item.call_id.trim())
      throw new Error("Each batch query entry requires a non-empty call_id");
    if (!item.query || typeof item.query !== "object" || Array.isArray(item.query))
      throw new Error(`Batch query '${item.call_id}' requires a query object`);
    const { dispatchParameters } = buildCanonicalDispatchParameters(item.query);
    return { ...item, dispatch_parameters: dispatchParameters };
  });
  const seenCallIds = /* @__PURE__ */ new Set();
  const seenQueryHashes = /* @__PURE__ */ new Set();
  for (const item of normalizedBatchItems) {
    if (seenCallIds.has(item.call_id)) throw new Error(`Duplicate call_id in batch: '${item.call_id}'`);
    seenCallIds.add(item.call_id);
    const qh = digestObject(item.query);
    if (seenQueryHashes.has(qh)) throw new Error(`Duplicate query in batch for call_id '${item.call_id}'`);
    seenQueryHashes.add(qh);
  }
  return withLedger(output, (ledger, directory) => {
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
    const planned = [];
    const seenQueryPaths = /* @__PURE__ */ new Set();
    const normPath = (p) => process.platform === "win32" ? p.toLowerCase() : p;
    let newReservations = 0;
    for (const item of normalizedBatchItems) {
      const query_hash = digestObject(item.query);
      const query_path = resolveBatchQueryPath(directory, item.call_id, item.query_path ?? null, cwd);
      const pathKey = normPath(query_path);
      if (seenQueryPaths.has(pathKey)) {
        throw new Error(`Duplicate resolved query_path in batch for '${item.call_id}': ${query_path}`);
      }
      seenQueryPaths.add(pathKey);
      if (fs5.existsSync(query_path)) {
        const existingQuery = JSON.parse(readSnapshot(query_path, void 0, cwd).bytes);
        if (digestObject(existingQuery) !== query_hash) {
          throw new Error(`Existing query file content conflict at ${query_path}`);
        }
      }
      const existing = ledger.attempts.find((attempt) => attempt.call_id === item.call_id);
      if (existing) {
        if (existing.query_hash !== query_hash || existing.source !== source || binding && (existing.request_binding_path !== binding.request_binding_path || existing.request_binding_sha256 !== binding.request_binding_sha256)) {
          throw new Error(`Call identity or authoritative request binding conflict for '${item.call_id}'`);
        }
        planned.push({ item, query_hash, query_path, existing });
        continue;
      }
      const prior = ledger.attempts.filter((attempt) => attempt.query_hash === query_hash && attempt.source === source);
      if (prior.length) {
        const previous = prior.at(-1);
        const retryableError = previous.state === "error" && ([408, 429, 500, 502, 503, 504].includes(previous.http_status) || isFailedOffloadNoticeAttempt(previous, cwd));
        if (!item.retry_of || previous.call_id !== item.retry_of || prior.length !== 1 || !retryableError) {
          throw new Error(
            `Unchanged query already reserved for '${item.call_id}'; replay evidence or resolve its existing reservation`
          );
        }
      }
      newReservations += 1;
      planned.push({ item, query_hash, query_path, existing: null });
    }
    if (ledger.attempts.length + ledger.external_requests_used + newReservations > maxBudget) {
      throw new Error("Shared pricing request budget exhausted");
    }
    const createdFiles = [];
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const results = [];
    const portablePath = (filename) => path4.relative(cwd, filename).replaceAll(path4.sep, "/");
    try {
      for (const entry of planned) {
        if (!fs5.existsSync(entry.query_path)) {
          writeExclusive(entry.query_path, `${JSON.stringify(entry.item.query, null, 2)}
`);
          createdFiles.push(entry.query_path);
        }
      }
    } catch (error) {
      for (const f of createdFiles) {
        try {
          fs5.unlinkSync(f);
        } catch {
        }
      }
      throw error;
    }
    for (const entry of planned) {
      let attempt;
      let dispatch = false;
      if (entry.existing) {
        attempt = entry.existing;
        if (attempt.state === "planned") {
          attempt.state = "issued";
          attempt.issued_at = now;
          dispatch = true;
        }
      } else {
        attempt = {
          call_id: entry.item.call_id,
          source,
          query: entry.item.query,
          query_hash: entry.query_hash,
          state: "issued",
          planned_at: now,
          issued_at: now,
          ...entry.item.retry_of ? { retry_of: entry.item.retry_of } : {},
          ...binding
        };
        ledger.attempts.push(attempt);
        dispatch = true;
      }
      results.push({
        call_id: attempt.call_id,
        query_path: portablePath(entry.query_path),
        dispatch,
        dispatch_parameters: entry.item.dispatch_parameters,
        attempt: structuredClone(attempt)
      });
    }
    return {
      prepared: results,
      dispatchable_call_ids: results.filter((r) => r.dispatch).map((r) => r.call_id),
      already_issued_call_ids: results.filter((r) => !r.dispatch).map((r) => r.call_id),
      counts: ledgerCounts(ledger),
      remaining_requests: Math.max(0, maxBudget - ledger.attempts.length - ledger.external_requests_used)
    };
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
function decodePricingResponse(bytes) {
  const buffer = Buffer.from(bytes);
  const text = buffer.toString("utf8");
  if (!Buffer.from(text, "utf8").equals(buffer)) throw new Error("Invalid native response UTF-8 bytes");
  let value = JSON.parse(text);
  for (let depth = 0; depth < 6; depth++) {
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error("Invalid pricing response wrapper");
    if (value.isError || value.error || value.status !== void 0 && value.status !== 200)
      throw new Error("Native pricing response reports an error");
    if (value.truncated || value.isTruncated || value.partial || value.hasMore || value.NextPageLink)
      throw new Error("Incomplete pricing response");
    if (Array.isArray(value.Items)) return value.Items;
    if (Array.isArray(value.prices)) return value.prices;
    if (Array.isArray(value.results)) return value.results;
    if (Array.isArray(value.data)) return value.data;
    if (value.results) {
      value = value.results;
      continue;
    }
    if (value.result) {
      value = value.result;
      continue;
    }
    if (Array.isArray(value.content)) {
      const texts = value.content.filter((part) => part.type === "text");
      if (texts.length !== 1 || value.content.length !== 1) throw new Error("Ambiguous native response content");
      value = JSON.parse(texts[0].text);
      continue;
    }
    throw new Error("Unsupported pricing response wrapper");
  }
  throw new Error("Pricing response wrapper nesting exceeds limit");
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
    if (value.status !== void 0 || value.results || Array.isArray(value.Items) || Array.isArray(value.prices) || Array.isArray(value.data))
      return value;
    throw new Error("Unsupported native pricing failure envelope");
  }
  throw new Error("Native pricing envelope nesting exceeds limit");
}
var METER_FIELDS = [
  "meterId",
  "meterName",
  "serviceName",
  "productName",
  "skuName",
  "armSkuName",
  "armRegionName",
  "currencyCode",
  "type",
  "unitOfMeasure",
  "tierMinimumUnits",
  "effectiveStartDate",
  "retailPrice"
];
function normalizeMeter(row) {
  const normalized = { ...row, armRegionName: row.armRegionName ?? row.region, type: row.type ?? row.priceType };
  if (normalized.tierMinimumUnits === void 0 && /^(1\s*\/?\s*)?hours?$/i.test(row.unitOfMeasure ?? ""))
    normalized.tierMinimumUnits = null;
  for (const field of METER_FIELDS) {
    if (["retailPrice", "tierMinimumUnits"].includes(field)) {
      if (field === "tierMinimumUnits" && normalized[field] === null && /^(1\s*\/?\s*)?hours?$/i.test(row.unitOfMeasure ?? ""))
        continue;
      if (typeof normalized[field] !== "number" || !Number.isFinite(normalized[field]) || normalized[field] < 0)
        throw new Error(`Missing or invalid native meter ${field}`);
    } else if (typeof normalized[field] !== "string" || !normalized[field] && !["armRegionName", "armSkuName"].includes(field)) {
      throw new Error(`Missing native meter ${field}`);
    }
  }
  if (!Number.isFinite(Date.parse(normalized.effectiveStartDate))) throw new Error("Invalid meter effective date");
  const base = Object.fromEntries(METER_FIELDS.map((field) => [field, normalized[field]]));
  if (normalized.type === "Reservation" && typeof row.reservationTerm === "string" && row.reservationTerm.trim()) {
    base.reservationTerm = row.reservationTerm.trim();
  }
  return base;
}
var OFFLOAD_NOTICE_RE = /^Output too large to read at once \([^)]+\)\. Saved to:\s*([^\r\n]+)/;
function isContainedTempOffloadFile(candidatePath) {
  if (typeof candidatePath !== "string" || !candidatePath.trim()) return null;
  try {
    const resolved = path4.resolve(candidatePath.trim());
    if (!fs5.existsSync(resolved)) return null;
    const realTarget = fs5.realpathSync(resolved);
    const realTmp = fs5.realpathSync(os2.tmpdir());
    const norm = (p) => process.platform === "win32" ? p.toLowerCase() : p;
    const tmpPrefix = norm(realTmp.endsWith(path4.sep) ? realTmp : `${realTmp}${path4.sep}`);
    if (!norm(realTarget).startsWith(tmpPrefix)) return null;
    if (!fs5.statSync(realTarget).isFile()) return null;
    if (!/copilot-tool-output/i.test(path4.basename(realTarget))) return null;
    return realTarget;
  } catch {
    return null;
  }
}
function parseOffloadPath(text) {
  if (typeof text !== "string") return null;
  const match = OFFLOAD_NOTICE_RE.exec(text);
  return match ? match[1].trim() : null;
}
function resolveOffloadedContent(content) {
  const offloadPath = parseOffloadPath(content);
  if (!offloadPath) return content;
  const safeTmp = isContainedTempOffloadFile(offloadPath);
  if (!safeTmp) return content;
  return fs5.readFileSync(safeTmp, "utf8");
}
function discoverEventFiles(eventsDir) {
  const resolved = path4.resolve(eventsDir || path4.join(os2.homedir(), ".copilot", "session-state"));
  if (!fs5.existsSync(resolved)) throw new Error(`Events directory does not exist: ${resolved}`);
  const stat = fs5.statSync(resolved);
  if (stat.isFile()) return [{ file: resolved, mtimeMs: stat.mtimeMs }];
  const found = [];
  const direct = path4.join(resolved, "events.jsonl");
  if (fs5.existsSync(direct) && fs5.statSync(direct).isFile()) {
    found.push({ file: direct, mtimeMs: fs5.statSync(direct).mtimeMs });
  }
  for (const entry of fs5.readdirSync(resolved, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const candidate = path4.join(resolved, entry.name, "events.jsonl");
    if (fs5.existsSync(candidate)) {
      const s = fs5.statSync(candidate);
      if (s.isFile()) found.push({ file: candidate, mtimeMs: s.mtimeMs });
    }
  }
  return found.sort((a, b) => b.mtimeMs - a.mtimeMs);
}
function matchesPricingQuery(content, toolArgs, query, { requireArgs = false } = {}) {
  if (!query || typeof query !== "object") return true;
  const params = toolArgs?.parameters ?? toolArgs ?? null;
  if (requireArgs && (!params || typeof params !== "object")) return false;
  const p = params && typeof params === "object" ? params : {};
  const filterStr = typeof p.filter === "string" ? p.filter : "";
  const filterLower = filterStr.toLowerCase();
  const hasArg = (val) => typeof val === "string" && val.trim().length > 0;
  const matchField = (expectedRaw, dedicatedVal, { allowFilter = true } = {}) => {
    const expected = String(expectedRaw).toLowerCase();
    const hasDedicated = hasArg(dedicatedVal);
    const dedicatedMatch = hasDedicated && dedicatedVal.trim().toLowerCase() === expected;
    const filterMatch = allowFilter && Boolean(filterLower) && filterLower.includes(expected);
    if (hasDedicated && !dedicatedMatch) return false;
    if (requireArgs) return dedicatedMatch || filterMatch;
    if (filterLower && !hasDedicated && !filterMatch) return false;
    return true;
  };
  if (query.currencyCode) {
    const expected = String(query.currencyCode).toUpperCase();
    const hasCur = hasArg(p.currency);
    const inFilter = Boolean(filterLower) && filterLower.includes(expected.toLowerCase());
    if (hasCur && p.currency.trim().toUpperCase() !== expected) return false;
    if (requireArgs && !hasCur && !inFilter) return false;
  }
  if (query.priceType) {
    const expected = String(query.priceType).toLowerCase();
    const hasPt = hasArg(p["price-type"]);
    const inFilter = Boolean(filterLower) && filterLower.includes(expected);
    if (hasPt && p["price-type"].trim().toLowerCase() !== expected) return false;
    if (requireArgs && !hasPt && !inFilter) return false;
  }
  if (query.serviceName && !matchField(query.serviceName, p.service)) return false;
  if (query.armRegionName && !matchField(query.armRegionName, p.region)) return false;
  if (query.armSkuName && !matchField(query.armSkuName, p.sku)) return false;
  if (query.skuName && !matchField(query.skuName, null)) return false;
  if (query.productName && !matchField(query.productName, null)) return false;
  if (query.meterName && !matchField(query.meterName, null)) return false;
  if (query.filter) {
    const normFilter = (s) => String(s).trim().replace(/\s+/g, " ").toLowerCase();
    if (filterLower) {
      let canonicalFilterLower = null;
      try {
        canonicalFilterLower = normFilter(buildCanonicalDispatchParameters(query).canonicalFilter);
      } catch {
        canonicalFilterLower = null;
      }
      const actualLower = normFilter(filterStr);
      if (actualLower !== normFilter(query.filter) && actualLower !== canonicalFilterLower) return false;
    } else if (requireArgs) {
      return false;
    }
  }
  try {
    const parsed = JSON.parse(content);
    const rows = parsed?.results?.prices ?? (Array.isArray(parsed?.results) ? parsed.results : void 0) ?? parsed?.prices ?? parsed?.data ?? parsed?.Items;
    if (Array.isArray(rows) && rows.length > 0) {
      const rowMatches = (row) => {
        if (query.serviceName && row.serviceName && row.serviceName !== query.serviceName) return false;
        const rowRegion = row.armRegionName ?? row.region;
        if (query.armRegionName && rowRegion && rowRegion !== query.armRegionName) return false;
        if (query.currencyCode && row.currencyCode && row.currencyCode !== query.currencyCode) return false;
        if (query.armSkuName && row.armSkuName && row.armSkuName.toLowerCase() !== String(query.armSkuName).toLowerCase())
          return false;
        if (query.skuName && row.skuName && row.skuName.toLowerCase() !== String(query.skuName).toLowerCase())
          return false;
        if (query.productName && row.productName && row.productName.toLowerCase() !== String(query.productName).toLowerCase())
          return false;
        if (query.meterName && row.meterName && row.meterName.toLowerCase() !== String(query.meterName).toLowerCase())
          return false;
        return true;
      };
      if (!rows.some(rowMatches)) return false;
    }
  } catch {
  }
  return true;
}
function extractPricingResponseFromEvents({
  eventsDir,
  nativeCallId = null,
  query = null,
  issuedAt = null,
  strictQueryMatch = false
} = {}) {
  const files = discoverEventFiles(eventsDir);
  if (!files.length) throw new Error("No events.jsonl files found under events directory");
  const minTs = issuedAt && Number.isFinite(Date.parse(issuedAt)) ? Date.parse(issuedAt) - 5e3 : -Infinity;
  let best = null;
  for (const { file } of files) {
    const raw = fs5.readFileSync(file, "utf8");
    const callMeta = /* @__PURE__ */ new Map();
    for (const line of raw.split(/\r?\n/)) {
      if (!line) continue;
      if (!line.includes("tool.execution_complete") && !line.includes("pricing")) continue;
      let ev;
      try {
        ev = JSON.parse(line);
      } catch {
        continue;
      }
      if (ev.type === "hook.start" && ev.data?.input?.toolCallId) {
        callMeta.set(ev.data.input.toolCallId, {
          toolName: ev.data.input.toolName ?? "",
          toolArgs: ev.data.input.toolArgs ?? null
        });
      } else if (ev.type === "tool.execution_start" && ev.data?.toolCallId) {
        callMeta.set(ev.data.toolCallId, {
          toolName: ev.data.toolName ?? "",
          toolArgs: ev.data.arguments ?? ev.data.toolArgs ?? null
        });
      } else if (ev.type === "tool.execution_complete" && ev.data?.toolCallId) {
        const callId = ev.data.toolCallId;
        const rawContent = ev.data?.result?.content;
        if (typeof rawContent !== "string" || !rawContent.length) continue;
        const content = resolveOffloadedContent(rawContent);
        const meta = callMeta.get(callId);
        if (nativeCallId) {
          if (callId === nativeCallId) {
            if (strictQueryMatch) {
              const isPricingTool2 = Boolean(meta?.toolName && /pricing/i.test(meta.toolName));
              if (!isPricingTool2) {
                throw new Error(
                  `Native call ID '${nativeCallId}' is missing pricing tool metadata (toolName=${meta?.toolName ?? "unknown"})`
                );
              }
              if (query && !matchesPricingQuery(content, meta?.toolArgs, query, { requireArgs: true })) {
                throw new Error(
                  `Native call ID '${nativeCallId}' arguments or response do not match canonical query`
                );
              }
            }
            return { native_call_id: callId, content, event_file: file, timestamp: ev.timestamp ?? ev.occurredAt ?? null };
          }
          continue;
        }
        const isPricingTool = Boolean(meta?.toolName && /pricing/i.test(meta.toolName));
        if (!isPricingTool) continue;
        const evTs = Date.parse(ev.timestamp ?? ev.occurredAt ?? "");
        if (Number.isFinite(evTs) && evTs < minTs) continue;
        if (!matchesPricingQuery(content, meta?.toolArgs, query)) continue;
        if (!best || Number.isFinite(evTs) && evTs >= best.ts) {
          best = {
            native_call_id: callId,
            content,
            event_file: file,
            timestamp: ev.timestamp ?? ev.occurredAt ?? null,
            ts: Number.isFinite(evTs) ? evTs : 0
          };
        }
      }
    }
    if (best) return best;
  }
  throw new Error(
    nativeCallId ? `No tool.execution_complete event found for native call ID '${nativeCallId}'` : "No matching pricing tool.execution_complete event found in events directory"
  );
}
function captureMcpResponse({
  output,
  query,
  call_id,
  native_call_id = call_id,
  response_path,
  response_bytes = null,
  cwd = process.cwd()
}) {
  if (typeof native_call_id !== "string" || !native_call_id.trim())
    throw new Error("Actual native call identity is required");
  const snapshot = response_bytes !== null ? (() => {
    const bytes = Buffer.isBuffer(response_bytes) ? response_bytes : Buffer.from(String(response_bytes), "utf8");
    return { path: null, bytes, sha256: sha256(bytes) };
  })() : readSnapshot(response_path);
  const directory = evidenceDirectory(output);
  const filename = path4.join(directory, `${snapshot.sha256}.raw`);
  const attempt = withLedger(output, (ledger) => {
    const entry = ledger.attempts.find((item) => item.call_id === call_id);
    if (!entry || entry.source !== "mcp" || entry.query_hash !== digestObject(query) || !entry.issued_at)
      throw new Error("Matching issued native query reservation required");
    if (ledger.attempts.some((item) => item.call_id !== call_id && item.native_call_id === native_call_id))
      throw new Error("Native tool call is already captured under another reservation");
    return structuredClone(entry);
  });
  if (attempt.request_binding_path && readSnapshot(attempt.request_binding_path, void 0, cwd).sha256 !== attempt.request_binding_sha256)
    throw new Error("Immutable preflight request binding changed before capture");
  let recoveredFromOffloadSha256 = null;
  let upgradedNativeCallId = false;
  if (attempt.evidence_path) {
    const saved = JSON.parse(readSnapshot(attempt.evidence_path, void 0, cwd).bytes);
    if (saved.response_sha256 === snapshot.sha256 && saved.native_call_id === native_call_id) {
      return saved;
    }
    if (saved.response_sha256 === snapshot.sha256 && saved.native_call_id === call_id && native_call_id !== call_id) {
      upgradedNativeCallId = true;
    } else {
      const isRecoverableOffloadNotice = saved.status === "FAILED" && saved.failure === "INVALID_OR_ERROR_RESPONSE" && saved.native_call_id === native_call_id && saved.raw_path && (() => {
        try {
          const savedRaw = readSnapshot(saved.raw_path, void 0, cwd).bytes.toString("utf8");
          return Boolean(parseOffloadPath(savedRaw));
        } catch {
          return false;
        }
      })();
      if (!isRecoverableOffloadNotice) {
        throw new Error("Native call identity cannot capture different bytes");
      }
      recoveredFromOffloadSha256 = saved.response_sha256;
    }
  }
  if (fs5.existsSync(filename)) {
    if (readSnapshot(filename).sha256 !== snapshot.sha256) throw new Error("Existing evidence hash conflict");
  } else writeExclusive(filename, snapshot.bytes);
  let rows = [];
  let status = "FAILED";
  let failure = null;
  try {
    rows = decodePricingResponse(snapshot.bytes);
    status = rows.length ? "COMPLETE" : "EMPTY";
  } catch {
    failure = "INVALID_OR_ERROR_RESPONSE";
  }
  const evidencePath = path4.join(directory, `${digestObject({ call_id, query })}.json`);
  const portablePath = (filename2) => path4.relative(cwd, filename2).replaceAll(path4.sep, "/");
  const evidence = {
    schema_version: "pricing-response-evidence-v1",
    status,
    source: "mcp",
    provenance: "caller-supplied-native-call",
    call_id,
    native_call_id,
    ...attempt.request_binding_path ? {
      request_binding_path: attempt.request_binding_path,
      request_binding_sha256: attempt.request_binding_sha256
    } : {},
    query,
    query_hash: digestObject(query),
    queried_at: attempt.issued_at,
    captured_at: (/* @__PURE__ */ new Date()).toISOString(),
    evidence_path: portablePath(evidencePath),
    raw_path: portablePath(filename),
    response_sha256: snapshot.sha256,
    normalized_rows: rows,
    meter_rows: rows.flatMap((row) => {
      try {
        const meter = normalizeMeter(row);
        return [{ row_sha256: digestObject(meter), meter }];
      } catch {
        return [];
      }
    }),
    failure,
    ...recoveredFromOffloadSha256 ? { recovered_from_offload_notice_sha256: recoveredFromOffloadSha256 } : {}
  };
  if (fs5.existsSync(evidencePath)) {
    const saved = JSON.parse(readSnapshot(evidencePath).bytes);
    if (recoveredFromOffloadSha256 && saved.response_sha256 === recoveredFromOffloadSha256 || upgradedNativeCallId && saved.response_sha256 === evidence.response_sha256 && saved.native_call_id === call_id) {
      if (upgradedNativeCallId) evidence.captured_at = saved.captured_at;
      const staging = `${evidencePath}.${randomUUID2()}.pending`;
      writeExclusive(staging, `${JSON.stringify(evidence, null, 2)}
`);
      renameSyncAtomic(staging, evidencePath);
      syncDirectory(path4.dirname(evidencePath));
    } else if (saved.response_sha256 !== evidence.response_sha256 || saved.query_hash !== evidence.query_hash || saved.call_id !== call_id || saved.native_call_id !== native_call_id) {
      throw new Error("Existing capture must be preserved");
    } else {
      evidence.captured_at = saved.captured_at;
    }
  } else writeExclusive(evidencePath, `${JSON.stringify(evidence, null, 2)}
`);
  let http_status;
  try {
    http_status = capturedPricingEnvelope(snapshot.bytes).status;
  } catch {
  }
  updateAttempt(output, call_id, {
    state: status === "FAILED" ? "error" : "completed",
    issued_confirmed: true,
    native_call_id,
    evidence_path: portablePath(evidencePath),
    response_sha256: snapshot.sha256,
    http_status
  });
  return evidence;
}
function captureMcpResponseFromEvents({
  output,
  query,
  call_id,
  events_dir = null,
  native_call_id = null,
  cwd = process.cwd()
}) {
  const attempt = withLedger(output, (ledger) => {
    const entry = ledger.attempts.find((item) => item.call_id === call_id);
    if (!entry || entry.source !== "mcp" || entry.query_hash !== digestObject(query) || !entry.issued_at)
      throw new Error("Matching issued native query reservation required");
    return structuredClone(entry);
  });
  const extracted = extractPricingResponseFromEvents({
    eventsDir: events_dir,
    nativeCallId: native_call_id,
    query,
    issuedAt: attempt.issued_at,
    strictQueryMatch: Boolean(native_call_id)
  });
  return captureMcpResponse({
    output,
    query,
    call_id,
    native_call_id: extracted.native_call_id,
    response_bytes: Buffer.from(extracted.content, "utf8"),
    cwd
  });
}
function captureMcpResponsesBatch({ output, items, events_dir = null, cwd = process.cwd() }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("capture_responses requires a non-empty captures array");
  }
  const seenCallIds = /* @__PURE__ */ new Set();
  const seenNativeCallIds = /* @__PURE__ */ new Set();
  for (const item of items) {
    if (!item || typeof item !== "object") throw new Error("Each capture entry must be an object");
    if (!item.call_id || typeof item.call_id !== "string" || !item.call_id.trim()) {
      throw new Error("Each capture entry requires a non-empty call_id");
    }
    if (!item.native_call_id || typeof item.native_call_id !== "string" || !item.native_call_id.trim()) {
      throw new Error(`Batch capture for '${item.call_id}' requires an exact native_call_id`);
    }
    if (!item.query || typeof item.query !== "object" || Array.isArray(item.query)) {
      throw new Error(`Batch capture for '${item.call_id}' requires a query object`);
    }
    if (seenCallIds.has(item.call_id)) throw new Error(`Duplicate call_id in capture batch: '${item.call_id}'`);
    seenCallIds.add(item.call_id);
    if (seenNativeCallIds.has(item.native_call_id)) {
      throw new Error(`Duplicate native_call_id in capture batch: '${item.native_call_id}'`);
    }
    seenNativeCallIds.add(item.native_call_id);
  }
  const captured = [];
  const failed = [];
  for (const item of items) {
    try {
      let evidence;
      if (item.response_path) {
        const snap = readSnapshot(item.response_path);
        const rawText = snap.bytes.toString("utf8");
        if (!matchesPricingQuery(rawText, null, item.query)) {
          throw new Error(`Response file for '${item.call_id}' does not match canonical query`);
        }
        if (events_dir && fs5.existsSync(events_dir)) {
          const extracted = extractPricingResponseFromEvents({
            eventsDir: events_dir,
            nativeCallId: item.native_call_id,
            query: item.query,
            strictQueryMatch: true
          });
          if (sha256(Buffer.from(extracted.content, "utf8")) !== snap.sha256) {
            throw new Error(`Response file hash for '${item.call_id}' does not match native call '${item.native_call_id}'`);
          }
        }
        evidence = captureMcpResponse({
          output,
          query: item.query,
          call_id: item.call_id,
          native_call_id: item.native_call_id,
          response_path: item.response_path,
          cwd
        });
      } else {
        evidence = captureMcpResponseFromEvents({
          output,
          query: item.query,
          call_id: item.call_id,
          events_dir,
          native_call_id: item.native_call_id,
          cwd
        });
      }
      if (evidence.status === "FAILED") {
        failed.push({ call_id: item.call_id, native_call_id: item.native_call_id, evidence, error: evidence.failure ?? "FAILED" });
      } else {
        captured.push({ call_id: item.call_id, native_call_id: item.native_call_id, evidence });
      }
    } catch (error) {
      failed.push({ call_id: item.call_id, native_call_id: item.native_call_id, error: error.message });
    }
  }
  return { ok: failed.length === 0, captured, failed };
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
    const ledgerReference = path4.join(path4.dirname(attempt.evidence_path), "request-ledger.json");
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
      const prices = attempt.response?.results?.prices ?? (Array.isArray(attempt.response?.results) ? attempt.response.results : void 0) ?? (Array.isArray(attempt.response?.data) ? attempt.response.data : void 0);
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
      const emptyRows = attempt.response?.results?.prices ?? (Array.isArray(attempt.response?.results) ? attempt.response.results : void 0) ?? (Array.isArray(attempt.response?.data) ? attempt.response.data : void 0);
      const emptyPricingGet = attempt.response?.status === 200 && Array.isArray(emptyRows) && emptyRows.length === 0;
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
  const ledgerPath = path5.join(evidenceDir, "request-ledger.json");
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
          readSnapshot(path5.resolve(cwd, ledgerEntry.evidence_path)).bytes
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
        const durable = JSON.parse(readSnapshot(path5.resolve(cwd, issued.evidence_path)).bytes);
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
    ledger_path: path5.relative(cwd, path5.join(evidenceDir, "request-ledger.json")).replaceAll(path5.sep, "/"),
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
          const failedReplay = JSON.parse(readSnapshot(path5.resolve(cwd, reservation.evidence_path)).bytes);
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
        const replay = reservation.state === "completed" ? JSON.parse(readSnapshot(path5.resolve(cwd, reservation.evidence_path)).bytes) : null;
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
          const pagePath = path5.join(evidenceDir, `${callId}.page.json`);
          if (!replay) writeExclusive(pagePath, `${JSON.stringify(pageRecord, null, 2)}
`);
          attempt.evidence_path = path5.relative(cwd, pagePath).replaceAll(path5.sep, "/");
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
    assertSnapshots(failureSnapshots.filter((snapshot) => path5.basename(snapshot.path) !== "request-ledger.json"));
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
            const candidateFile = path5.join(evidenceDir, entry);
            try {
              const doc = JSON.parse(readSnapshot(candidateFile).bytes);
              if (doc?.schema_version === "retail-price-evidence-v1" && doc?.status === "COMPLETE" && Array.isArray(doc.pages) && doc.pages.length > 0 && doc.request_binding_path === candidateAttempt.request_binding_path && digestObject(doc.query) === requestQueryDigest && Array.isArray(doc.attempts) && doc.attempts.some((a) => a.call_id === candidateAttempt.call_id && a.state === "completed")) {
                priorCompletedDirect = candidateAttempt;
                priorBundlePath = path5.relative(cwd, candidateFile).replaceAll("\\", "/");
                break;
              }
            } catch {
            }
          }
          if (priorCompletedDirect && priorBundlePath) {
            try {
              const priorBinding = JSON.parse(
                readSnapshot(path5.resolve(cwd, priorCompletedDirect.request_binding_path)).bytes
              );
              const currentBinding = JSON.parse(readSnapshot(path5.resolve(cwd, requestBinding)).bytes);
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
if (isDirectCliInvocation("fetch-retail-price-evidence.mjs", import.meta.url)) process.exit(await main());

// tools/scripts/_lib/retail-catalog.mjs
var ENDPOINT2 = "https://prices.azure.com/api/retail/prices";
var FILTERS2 = ["serviceName", "armSkuName", "armRegionName", "productName", "skuName", "meterName", "priceType"];
var QUERY_KEYS2 = [...FILTERS2, "currencyCode"];
var CACHE_TTL_MS = 24 * 60 * 60 * 1e3;
function validateCatalogQuery(query, options = {}) {
  if (!query || typeof query !== "object" || Array.isArray(query)) {
    throw new Error("query must be an object");
  }
  for (const [key, value] of Object.entries(query)) {
    if (!QUERY_KEYS2.includes(key) || typeof value !== "string" || value.length > 200 || [...value].some((c) => c.charCodeAt(0) < 32)) {
      throw new Error(`Invalid catalog query field: ${key}`);
    }
  }
  const allowedPriceTypes = options.allowReservation ? ["Consumption", "Reservation"] : ["Consumption"];
  if (!query.serviceName?.trim() || !allowedPriceTypes.includes(query.priceType) || !/^[A-Z]{3}$/.test(query.currencyCode ?? "")) {
    throw new Error("Explicit serviceName, valid priceType, and 3-letter currencyCode are required");
  }
}
function buildRetailCatalogUrl(query, options = {}) {
  validateCatalogQuery(query, options);
  const url = new URL(ENDPOINT2);
  url.searchParams.set(
    "$filter",
    FILTERS2.filter((key) => Object.hasOwn(query, key)).map((key) => `${key} eq '${query[key].replaceAll("'", "''")}'`).join(" and ")
  );
  url.searchParams.set("currencyCode", query.currencyCode);
  return url;
}
function validateCatalogPage(body, query) {
  if (!body || typeof body !== "object" || !Array.isArray(body.Items)) {
    throw new Error("Invalid Retail Prices API payload");
  }
  if (body.BillingCurrency !== query.currencyCode) {
    throw new Error("Returned currency differs from requested currency");
  }
  if (body.NextPageLink !== null && typeof body.NextPageLink !== "string") {
    throw new Error("Missing pagination termination metadata");
  }
  for (const row of body.Items) {
    if (!row || typeof row !== "object") throw new Error("Invalid meter row");
    if (row.currencyCode !== query.currencyCode || row.type !== query.priceType) {
      throw new Error("Returned meter currency or priceType differs from query");
    }
    if (typeof row.retailPrice !== "number" || !Number.isFinite(row.retailPrice) || row.retailPrice < 0) {
      throw new Error("Invalid retailPrice");
    }
    if (typeof row.tierMinimumUnits !== "number" || !Number.isFinite(row.tierMinimumUnits) || row.tierMinimumUnits < 0) {
      throw new Error("Missing or invalid tierMinimumUnits");
    }
    for (const key of ["meterId", "productName", "skuName", "meterName", "unitOfMeasure", "effectiveStartDate"]) {
      if (typeof row[key] !== "string" || !row[key]) throw new Error(`Missing meter field: ${key}`);
    }
    for (const key of FILTERS2.filter((k) => k !== "priceType" && Object.hasOwn(query, k))) {
      if (row[key] !== query[key]) throw new Error(`Returned meter does not match ${key}`);
    }
  }
}
function validateCatalogNextPageLink(link, query, previousUrl, previousItemsCount, options = {}) {
  const initial = buildRetailCatalogUrl(query, options);
  const candidate = new URL(link);
  const prior = new URL(previousUrl);
  const priorSkip = Number(prior.searchParams.get("$skip") ?? 0);
  const nextSkipRaw = candidate.searchParams.get("$skip") ?? "";
  const priorTop = prior.searchParams.get("$top");
  const nextTop = candidate.searchParams.get("$top");
  if (candidate.origin !== initial.origin || candidate.pathname !== initial.pathname || candidate.username || candidate.password || candidate.hash || candidate.searchParams.get("$filter") !== initial.searchParams.get("$filter") || candidate.searchParams.get("currencyCode") !== query.currencyCode || [...candidate.searchParams.keys()].some((k) => !["$filter", "currencyCode", "$skip", "$top"].includes(k)) || [...candidate.searchParams.keys()].some((k) => candidate.searchParams.getAll(k).length !== 1) || !/^\d+$/.test(nextSkipRaw) || Number(nextSkipRaw) <= priorSkip || Number.isInteger(previousItemsCount) && previousItemsCount > 0 && Number(nextSkipRaw) !== priorSkip + previousItemsCount || priorTop !== nextTop || nextTop !== null && !/^\d+$/.test(nextTop)) {
    throw new Error("Unsafe, discontinuous, or query-changing pagination link");
  }
  return candidate;
}

// tools/scripts/render-sku-manifest-md.mjs
import fs6 from "node:fs";
import path6 from "node:path";
import { fileURLToPath as fileURLToPath3 } from "node:url";
var ROOT = path6.resolve(path6.dirname(fileURLToPath3(import.meta.url)), "../..");
function parseArgs2(argv) {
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
  const workspaceRoot = resolveContainedPath(path6.resolve(args.root || process.cwd()), ".", { allowRoot: true }).realRoot;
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
    outPath: resolveContainedPath(workspaceRoot, path6.join(projDir, "sku-manifest.md"), { allowMissing: true }).realPath,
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
  if (!fs6.existsSync(inPath)) {
    throw new Error(`[render-sku-manifest-md] JSON not found: ${inPath}`);
  }
  let json;
  try {
    json = JSON.parse(fs6.readFileSync(inPath, "utf-8"));
  } catch (err) {
    throw new Error(`[render-sku-manifest-md] Failed to parse JSON: ${err.message}`);
  }
  const rendered = renderManifest(json);
  selfValidate(json, rendered);
  if (fs6.existsSync(outPath)) {
    const existing = fs6.readFileSync(outPath, "utf-8");
    if (existing === rendered) {
      return { written: false, outPath, relativeOutPath: path6.relative(workspaceRoot, outPath), revision: json.current_revision, rendered };
    }
  }
  const finalOutPath = atomicWriteContainedFile(workspaceRoot, outPath, rendered, { encoding: "utf-8" }).realPath;
  return {
    written: true,
    outPath: finalOutPath,
    relativeOutPath: path6.relative(workspaceRoot, finalOutPath).split(path6.sep).join("/"),
    revision: json.current_revision,
    rendered
  };
}
function main2(argv = process.argv.slice(2)) {
  try {
    const args = parseArgs2(argv);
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
  process.exit(main2());
}

// tools/scripts/cost-estimate.mjs
var MAX_SHARED_REQUESTS = 20;
var PORTFOLIO_SHARED_REQUESTS = 60;
var HOURS_PER_MONTH = 730;
var DAYS_PER_MONTH = 365 / 12;
function maxRequestsFor(obj) {
  return obj?.budget_tier === "portfolio" || obj?.request_snapshot?.budget_tier === "portfolio" ? PORTFOLIO_SHARED_REQUESTS : MAX_SHARED_REQUESTS;
}
var ALLOWED_DATA_SOURCES = /* @__PURE__ */ new Set([
  "Azure MCP pricing_get",
  "Azure MCP pricing_get + Azure Retail Prices API (direct fallback)",
  "Azure Retail Prices API (direct fallback)",
  "Azure Retail Prices API"
]);
var VARIABLE_SERVICE_NAMES = /* @__PURE__ */ new Set(["Key Vault", "Log Analytics", "Azure DNS"]);
function serviceRecipe(line) {
  const service = String(line.service_name).toLowerCase().replace(/^azure /, "");
  if (service === "managed disks" || /managed disks/i.test(line.product_name ?? "")) return null;
  if (/^(bandwidth|data transfer)$/.test(service)) return ["egress_gb"];
  if (/^(private link|private endpoint|private endpoints|virtual network private link)$/.test(service) || service === "virtual network" && /private (link|endpoint)/i.test(`${line.product_name ?? ""} ${line.meter_name ?? ""}`)) {
    const entries = Array.isArray(line.usage) ? line.usage : line.usage ? [line.usage] : [];
    const hasProcessedGb = entries.some((entry) => entry?.dimension === "processed_gb" || Object.hasOwn(entry ?? {}, "processed_gb"));
    const hasDirectional = entries.some(
      (entry) => entry?.dimension === "ingress_gb" || entry?.dimension === "egress_gb" || Object.hasOwn(entry ?? {}, "ingress_gb") || Object.hasOwn(entry ?? {}, "egress_gb")
    );
    return hasProcessedGb && !hasDirectional ? ["hours", "processed_gb"] : ["hours", "ingress_gb", "egress_gb"];
  }
  if (service === "virtual network" && /peering/i.test(`${line.product_name ?? ""} ${line.meter_name ?? ""}`))
    return ["ingress_gb", "egress_gb"];
  if (/^(public ip|public ip address|public ip addresses|publicipaddresses)$/.test(service) || service === "virtual network" && /(?:(?:public|static|egress)[-\s_]*ip\b|ip address)/i.test(
    `${line.product_name ?? ""} ${line.sku ?? ""} ${line.meter_name ?? ""} ${line.name ?? ""}`
  ))
    return ["hours"];
  if (/^(storage|storage account|storage accounts)$/.test(service)) {
    return /\bhot\b/i.test(line.sku ?? "") ? ["capacity_gb", "read_operations", "write_operations"] : ["capacity_gb", "read_operations", "write_operations", "egress_gb"];
  }
  if (/cosmos/.test(service))
    return /serverless/i.test(line.sku) ? ["request_units", "storage_gb"] : ["provisioned_ru", "storage_gb"];
  if (service === "nat gateway") return ["hours", "processed_gb"];
  if (service === "firewall") return ["hours", "processed_gb"];
  if (service === "application gateway") {
    return /(?:standard|waf)_?v2/i.test(line.sku ?? "") ? ["hours", "cu_hours"] : ["hours", "processed_gb"];
  }
  if (/^(?:database for )?(?:postgresql|mysql)$/.test(service)) return ["hours", "storage_gb"];
  if (service === "service bus") {
    if (/\bpremium\b/i.test(line.sku)) return null;
    if (/\bstandard\b/i.test(line.sku)) return ["hours", "operations"];
    if (/\bbasic\b/i.test(line.sku)) return ["operations"];
    return void 0;
  }
  if (service === "container apps") {
    if (/consumption|standard/i.test(line.sku)) return ["vcpu_seconds", "gib_seconds", "requests"];
    if (/\b(?:dedicated|d\d+|e\d+)\b/i.test(line.sku)) return null;
    return void 0;
  }
  if (service === "site recovery") return ["protected_instances"];
  if (service === "backup") return ["protected_instances", "vault_storage_gb"];
  if (/^(vpn gateway|virtual network gateways?)$/.test(service)) return null;
  if (service === "expressroute") return /gateway/i.test(line.product_name ?? "") ? null : ["circuits"];
  if (/^(cloud hsm|payment hsm|microsoft azure payment hsm)$/.test(service)) return null;
  if (service === "load balancer") return ["hours"];
  if (/^(email|communication services email)$/.test(service)) return ["emails"];
  if (service === "data factory") return ["activity_runs", "diu_hours"];
  if (/^(synapse analytics|microsoft fabric)$/.test(service)) return null;
  if (service === "virtual machines licenses") return null;
  if (service === "virtual network") return void 0;
  if (/^(front door|front door service)$/.test(service)) return ["hours", "requests", "egress_gb"];
  if (/^(foundry models|openai|cognitive services)$/.test(service)) return ["input_tokens", "output_tokens"];
  if (/^(private )?dns(?: zones?)?$/.test(service)) return ["zones", "queries"];
  if (service === "sql database" && /serverless/i.test(line.sku)) return ["vcore_seconds", "storage_gb"];
  if (service === "key vault" && /hsm pool/i.test(line.product_name ?? "")) return null;
  if (/^(key vault|log analytics(?: workspace)?|monitor)$/.test(service)) return [];
  if (/^(app service(?: plan)?|virtual machines?|sql database|sql managed instance|bastion|container registry|managed redis|redis cache|cache for redis)$/.test(
    service
  ))
    return null;
  return void 0;
}
var ALLOWED_REQUEST_LINE_KEYS = /* @__PURE__ */ new Set([
  "name",
  "label",
  "service_name",
  "sku",
  "region",
  "quantity",
  "usage",
  "meter_name",
  "upper_bound_ok",
  "notes",
  "subscription",
  "resource_id",
  "charge_id",
  "commitment",
  "product_name",
  "sku_name",
  "billing_region",
  "native_unit",
  "meter_applicability",
  "operating_system",
  "license",
  "redundancy",
  "hours_per_month",
  "ri_breakeven_verified"
]);
function validateBillableDimensions(line, purpose) {
  if (purpose === "rate-quote") {
    if (!String(line.service_name ?? "").trim()) return [`${line.name}: service_name is required`];
    return typeof line.meter_applicability === "string" && line.meter_applicability.trim() && typeof line.native_unit === "string" && line.native_unit.trim() ? [] : [`${line.name}: rate-quote requires meter_applicability and native_unit, not guessed monthly usage`];
  }
  const recipe = serviceRecipe(line);
  if (recipe === void 0) return [`${line.name}: unsupported service recipe; explicit billing-input gap`];
  const errors = validateUsageEntry(line.name, line.service_name, line.sku, line.usage, line.quantity, line.hours_per_month);
  if (Object.hasOwn(line, "pricing_context")) {
    errors.push(
      `${line.name}: pricing_context is unverifiable from native retail evidence; remove 'pricing_context' and put freeform context in 'notes'`
    );
  }
  if (line.source_kind !== "manifest" && line.input_semantics && typeof line.input_semantics === "object") {
    for (const key of Object.keys(line.input_semantics)) {
      if (key === "pricing_context" || ALLOWED_REQUEST_LINE_KEYS.has(key)) continue;
      errors.push(`${line.name}: unsupported request key '${key}'; remove it or move freeform context to 'notes'`);
    }
  }
  const serviceLower = String(line.service_name ?? "").toLowerCase().replace(/^azure /, "");
  const usageList = Array.isArray(line.usage) ? line.usage : line.usage ? [line.usage] : [];
  const hasDim = (dim) => usageList.some((entry) => entry?.dimension === dim || Object.hasOwn(entry ?? {}, dim));
  if (serviceLower === "application gateway" && /(?:standard|waf)_?v2/i.test(line.sku ?? "")) {
    if (hasDim("processed_gb")) {
      errors.push(
        `${line.name}: Application Gateway v2 (${line.sku}) does not have a separate Data Processed (GB) meter; remove 'processed_gb' and bill via 'hours' + 'cu_hours'`
      );
    }
    if (hasDim("capacity_units") && !hasDim("cu_hours")) {
      errors.push(
        `${line.name}: Application Gateway v2 bills Capacity Units per 1/Hour; replace average 'capacity_units' with explicit 'cu_hours' (avg_CUs * hours_per_month, unit: 'cu_hours')`
      );
    }
  }
  const isFixedMonthlyDisk = (serviceLower === "managed disks" || /managed disks/i.test(line.product_name ?? "")) && /^(?:E|P|S)\d+/i.test(String(line.sku ?? "").trim()) && !/ultra|v2/i.test(`${line.sku ?? ""} ${line.product_name ?? ""}`);
  if (isFixedMonthlyDisk && hasDim("capacity_gb")) {
    errors.push(
      `${line.name}: fixed-size Managed Disk SKU '${line.sku}' is billed flat per 1/Month, not per GB; remove 'capacity_gb' and use months: 1 or omit usage`
    );
  }
  if (!recipe?.length) return errors;
  const usage = Array.isArray(line.usage) ? line.usage : [line.usage];
  for (const dimension of recipe) {
    const item = usage.find((entry) => entry?.dimension === dimension || Object.hasOwn(entry ?? {}, dimension));
    const value = item?.dimension === dimension ? item.amount : item?.[dimension];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value === 0 && item?.zero_usage_confirmed !== true)
      errors.push(`${line.name}: requires known billable dimension '${dimension}' (explicit confirmed zero allowed)`);
  }
  return errors;
}
function retainPricingSemantics(item) {
  return {
    input_semantics: structuredClone(item),
    subscription: item.subscription ?? null,
    ...Object.fromEntries(
      [
        "subscription",
        "resource_id",
        "charge_id",
        "commitment",
        "product_name",
        "sku_name",
        "billing_region",
        "native_unit",
        "meter_applicability",
        "operating_system",
        "license",
        "redundancy",
        "pricing_context",
        "hours_per_month",
        "ri_breakeven_verified"
      ].filter((key) => item[key] !== void 0).map((key) => [key, structuredClone(item[key])])
    )
  };
}
var SERVICE_QUERY_GROUP_ALIASES = /* @__PURE__ */ new Map([
  ["azure storage", "Storage"],
  ["storage", "Storage"],
  ["storage account", "Storage"],
  ["storage accounts", "Storage"],
  ["azure storage account", "Storage"],
  ["azure storage accounts", "Storage"],
  ["managed disks", "Storage"],
  ["azure managed disks", "Storage"],
  ["app service", "Azure App Service"],
  ["azure app service", "Azure App Service"],
  ["app service plan", "Azure App Service"],
  ["azure app service plan", "Azure App Service"],
  ["container registry", "Container Registry"],
  ["azure container registry", "Container Registry"],
  ["application gateway", "Application Gateway"],
  ["azure application gateway", "Application Gateway"],
  ["virtual machines", "Virtual Machines"],
  ["azure virtual machines", "Virtual Machines"],
  ["nat gateway", "NAT Gateway"],
  ["azure nat gateway", "NAT Gateway"],
  ["virtual network nat", "NAT Gateway"],
  ["site recovery", "Azure Site Recovery"],
  ["azure site recovery", "Azure Site Recovery"],
  ["cloud hsm", "Azure Cloud HSM"],
  ["azure cloud hsm", "Azure Cloud HSM"],
  ["payment hsm", "Microsoft Azure Payment HSM"],
  ["azure payment hsm", "Microsoft Azure Payment HSM"],
  ["communication services email", "Email"],
  ["azure key vault", "Key Vault"],
  ["key vault", "Key Vault"],
  ["azure log analytics", "Log Analytics"],
  ["log analytics", "Log Analytics"],
  ["log analytics workspace", "Log Analytics"],
  ["azure log analytics workspace", "Log Analytics"],
  ["dns", "Azure DNS"],
  ["azure dns", "Azure DNS"],
  ["dns zone", "Azure DNS"],
  ["dns zones", "Azure DNS"],
  ["private dns", "Azure DNS"],
  ["azure private dns", "Azure DNS"],
  ["private dns zone", "Azure DNS"],
  ["private dns zones", "Azure DNS"],
  ["azure private dns zone", "Azure DNS"],
  ["azure private dns zones", "Azure DNS"],
  ["cosmos db", "Azure Cosmos DB"],
  ["azure cosmos db", "Azure Cosmos DB"],
  ["private link", "Virtual Network"],
  ["azure private link", "Virtual Network"],
  ["private endpoint", "Virtual Network"],
  ["private endpoints", "Virtual Network"],
  ["azure private endpoint", "Virtual Network"],
  ["azure private endpoints", "Virtual Network"],
  ["virtual network private link", "Virtual Network"],
  ["virtual network", "Virtual Network"],
  ["public ip", "Virtual Network"],
  ["public ip address", "Virtual Network"],
  ["public ip addresses", "Virtual Network"],
  ["publicipaddresses", "Virtual Network"],
  ["azure public ip", "Virtual Network"],
  ["azure public ip addresses", "Virtual Network"],
  ["virtual machine", "Virtual Machines"],
  ["virtual machines", "Virtual Machines"],
  ["azure front door", "Azure Front Door Service"],
  ["azure front door service", "Azure Front Door Service"],
  ["azure openai", "Foundry Models"],
  ["microsoft foundry models", "Foundry Models"],
  ["foundry models", "Foundry Models"]
]);
function normalizeQueryGroupService(serviceName) {
  const key = String(serviceName ?? "").trim().toLowerCase();
  return SERVICE_QUERY_GROUP_ALIASES.get(key) ?? String(serviceName ?? "").trim();
}
function normalizeStorageProductName(productName, serviceName) {
  if (!productName) return productName;
  if (normalizeQueryGroupService(serviceName) === "Storage" && /^storage\s*v2$/i.test(String(productName).trim())) {
    return "Blob Storage";
  }
  return productName;
}
function serviceMatchesLine(row, lineServiceName) {
  const lineGroup = normalizeQueryGroupService(lineServiceName);
  const rowGroup = normalizeQueryGroupService(row?.serviceName);
  if (rowGroup === lineGroup) return true;
  if (lineGroup === "NAT Gateway" && rowGroup === "Virtual Network") {
    return /\bnat\b/i.test(`${row?.productName ?? ""} ${row?.meterName ?? ""}`);
  }
  return false;
}
function hasEgressUsage(line) {
  const entries = Array.isArray(line?.usage) ? line.usage : line?.usage ? [line.usage] : [];
  return entries.some((entry) => entry?.dimension === "egress_gb" || Object.hasOwn(entry ?? {}, "egress_gb"));
}
function meterMatchesRequest(requestedMeter, nativeMeter) {
  if (!requestedMeter) return true;
  if (nativeMeter === requestedMeter) return true;
  if (String(requestedMeter).includes(";")) {
    return String(requestedMeter).split(";").map((part) => part.trim()).filter(Boolean).includes(nativeMeter);
  }
  return false;
}
function skuMatchesNative(requestedSku, row, serviceName) {
  if ([row?.skuName, row?.armSkuName].includes(requestedSku)) return true;
  const req = String(requestedSku ?? "").trim();
  const nativeSku = String(row?.skuName ?? "").trim();
  const nativeArm = String(row?.armSkuName ?? "").trim();
  const svc = normalizeQueryGroupService(serviceName || row?.serviceName || "");
  if (!req || !nativeSku && !nativeArm) return false;
  if (svc === "Storage") {
    const m = /^(Standard|Premium)_(LRS|GRS|ZRS|GZRS|RAGRS|RAGZRS)$/i.exec(req);
    if (m) {
      const tier = m[1].toLowerCase();
      const red = m[2].toUpperCase().replace(/^RA/, "RA-");
      const nativeLower = nativeSku.toLowerCase();
      const tierOk = tier === "premium" ? nativeLower.includes("premium") : !nativeLower.includes("premium");
      const redTokens = nativeSku.toUpperCase().split(/[^A-Z0-9-]+/).filter(Boolean);
      const redOk = redTokens.includes(m[2].toUpperCase()) || redTokens.includes(red);
      return tierOk && redOk;
    }
  }
  if (svc === "Key Vault") {
    if (/^standard\b/i.test(req) && nativeSku === "Standard") return true;
    if (/^premium\b/i.test(req) && nativeSku === "Premium") return true;
  }
  if (svc === "Log Analytics") {
    if (/^(?:pergb2018|pay-as-you-go|analytics logs)/i.test(req) && /^(?:per gb|pay-as-you-go|analytics logs|pergb2018)$/i.test(nativeSku))
      return true;
  }
  if (svc === "Virtual Network") {
    if (/^(?:standard\s+)?private\s+(?:endpoint|link)$/i.test(req) && nativeSku === "Standard") return true;
  }
  if (svc === "Azure DNS") {
    if (/^private(?:\s+dns)?(?:\s+zones?)?$/i.test(req) && nativeSku === "Private") return true;
    if (/^public(?:\s+dns)?(?:\s+zones?)?$/i.test(req) && nativeSku === "Public") return true;
  }
  if (svc === "Azure Monitor") {
    if (/metric\s+alerts?/i.test(req) && /^(?:metric alerts|standard|alerts)$/i.test(nativeSku)) return true;
    if (/log\s+alerts?/i.test(req) && /^(?:log alerts|standard|alerts)$/i.test(nativeSku)) return true;
  }
  if (svc === "Azure Container Apps") {
    if (/^consumption$/i.test(req) && nativeSku === "Standard") return true;
  }
  if (svc === "Application Gateway") {
    const prod = String(row?.productName ?? "").trim();
    if (/^waf_?v2$/i.test(req) && prod === "Application Gateway WAF v2" && nativeSku === "Standard") return true;
    if (/^standard_?v2$/i.test(req) && prod === "Application Gateway Standard v2" && nativeSku === "Standard") return true;
    if (/^basic_?v2$/i.test(req) && prod === "Application Gateway Basic v2" && nativeSku === "Basic") return true;
  }
  if (svc === "Azure Cosmos DB") {
    const prod = String(row?.productName ?? "").trim();
    const meter = String(row?.meterName ?? "").trim();
    if (/^serverless$/i.test(req) && nativeSku === "RUs" && (prod === "Azure Cosmos DB serverless" || prod === "Azure Cosmos DB" && meter === "Data Stored")) {
      return true;
    }
  }
  return false;
}
function isCompanionBandwidthEgress(input, component, applicableUsage, row) {
  const dim = component?.usage_dimension ?? applicableUsage?.dimension;
  return dim === "egress_gb" && normalizeQueryGroupService(row?.serviceName) === "Bandwidth";
}
function round6(value) {
  return Math.round((Number(value) + Number.EPSILON) * 1e6) / 1e6;
}
function resolveWorkspacePath(targetPath, cwd = process.cwd()) {
  if (typeof targetPath !== "string" || !targetPath.trim()) {
    throw new Error("Path must be a non-empty string");
  }
  return resolvePricingWorkspacePath(targetPath, cwd);
}
function assertNotSymlink(filePath, label) {
  try {
    const stat = fs7.lstatSync(filePath);
    if (stat.isSymbolicLink()) {
      throw new Error(`${label} must not be a symbolic link: ${filePath}`);
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
function mergeSparseService(baseService, envOverride = {}, stampOverride = {}) {
  const mergedCapacity = {
    ...baseService.capacity ?? {},
    ...envOverride.capacity ?? {},
    ...stampOverride.capacity ?? {}
  };
  const mergedCommitment = {
    ...baseService.commitment ?? {},
    ...envOverride.commitment ?? {},
    ...stampOverride.commitment ?? {}
  };
  return {
    ...baseService,
    ...envOverride,
    ...stampOverride,
    capacity: mergedCapacity,
    commitment: mergedCommitment
  };
}
function expandManifestServices(manifest, manifestUsage = {}) {
  if (!manifest || typeof manifest !== "object" || !Array.isArray(manifest.services)) {
    throw new Error("Manifest must contain a services[] array");
  }
  const topEnvs = Array.isArray(manifest.environments) && manifest.environments.length > 0 ? manifest.environments : ["dev"];
  const stamps = Array.isArray(manifest.stamps) && manifest.stamps.length > 0 ? manifest.stamps : [null];
  const expanded = [];
  for (const service of manifest.services) {
    if (!service.id || !service.service || !service.size) {
      throw new Error(`Manifest service entry is missing id, service, or size: ${JSON.stringify(service)}`);
    }
    const usageSpec = manifestUsage[service.id] ?? null;
    for (const stamp of stamps) {
      const stampEnvs = stamp && Array.isArray(stamp.environments) && stamp.environments.length > 0 ? stamp.environments : topEnvs;
      const stampSvcOverride = stamp?.service_overrides?.[service.id] ?? {};
      for (const env of stampEnvs) {
        const envOverride = service.environment_overrides?.[env] ?? {};
        const effective = mergeSparseService(service, envOverride, stampSvcOverride);
        const effectiveUsage = usageSpec ?? effective.usage ?? null;
        if (["observed-current", "user-pin"].includes(effective.source) && (effective.capacity?.default === void 0 || !effective.commitment?.type)) {
          throw new Error(
            `${effective.source === "user-pin" ? "User-pinned" : "Observed"} service '${service.id}' requires explicit capacity.default and commitment.type before pricing; unknown values cannot default to one instance or on-demand`
          );
        }
        const regions = stamp && Array.isArray(stamp.regions) && stamp.regions.length > 0 ? stamp.regions : Array.isArray(effective.regions) && effective.regions.length > 0 ? effective.regions : manifest.default_region ? [manifest.default_region] : [];
        if (regions.length === 0) {
          throw new Error(`Manifest service '${service.id}' has no effective deployment region`);
        }
        const quantity = Number(effective.capacity?.default ?? 1);
        if (!Number.isFinite(quantity) || quantity <= 0) {
          throw new Error(`Manifest service '${service.id}' in '${env}' has invalid capacity.default`);
        }
        for (const region of regions) {
          const stampLabel = stamp?.id ? `, ${stamp.id}` : "";
          expanded.push({
            ...retainPricingSemantics(effective),
            name: `${service.id} (${env}${stampLabel}, ${region})`,
            manifest_service_id: service.id,
            source_kind: "manifest",
            environment: env,
            stamp: stamp?.id ?? null,
            subscription: stamp?.subscription ?? effective.subscription ?? null,
            service_name: effective.service,
            sku: effective.size,
            region,
            quantity,
            commitment: effective.commitment ?? { type: "on-demand" },
            usage: effectiveUsage,
            meter_name: effective.meter_name ?? effectiveUsage?.meter_name ?? null,
            upper_bound_ok: Boolean(effectiveUsage?.upper_bound_ok)
          });
        }
      }
    }
  }
  return expanded;
}
function validateUsageEntry(lineName, serviceName, sku, usage, quantity = 1, hoursPerMonth = HOURS_PER_MONTH) {
  const problems = [];
  const items = Array.isArray(usage) ? usage : usage && typeof usage === "object" ? [usage] : [];
  if (items.length === 0) {
    if (VARIABLE_SERVICE_NAMES.has(serviceName) || /^(azure )?(key vault|log analytics(?: workspace)?|(?:private )?dns(?: zones?)?)$/i.test(serviceName)) {
      problems.push(`${lineName}: variable-usage service '${serviceName}' requires explicit usage`);
    }
    if (serviceName === "Azure Monitor" && /alert/i.test(`${sku} ${lineName}`)) {
      problems.push(`${lineName}: Azure Monitor alert line requires explicit usage and evaluation_frequency`);
    }
    return problems;
  }
  for (const [idx, item] of items.entries()) {
    const label = items.length > 1 ? `${lineName}.usage[${idx}]` : `${lineName}.usage`;
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      problems.push(`${label}: usage entry must be an object`);
      continue;
    }
    for (const [key, value] of Object.entries(item)) {
      if ([
        "scope",
        "unit",
        "dimension",
        "evaluation_frequency",
        "zero_usage_confirmed",
        "meter_name",
        "upper_bound_ok"
      ].includes(key))
        continue;
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
        problems.push(`${label}: '${key}' must be an explicit finite nonnegative number, not unknown/null`);
    }
    if (Object.hasOwn(item, "amount")) {
      const amount = item.amount;
      if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0 || amount === 0 && !item.zero_usage_confirmed) {
        problems.push(`${label}: usage amount must be a positive number (or 0 with zero_usage_confirmed: true)`);
      }
      if (typeof item.unit !== "string" || !item.unit.trim()) {
        problems.push(`${label}: usage unit is required (e.g. 'GB', '10K', '1M', 'monitored-resources')`);
      }
    } else {
      const numericMetrics = Object.entries(item).filter(
        ([k, v]) => ![
          "scope",
          "unit",
          "dimension",
          "evaluation_frequency",
          "billable_days_per_month",
          "zero_usage_confirmed",
          "meter_name",
          "upper_bound_ok"
        ].includes(k) && typeof v === "number" && Number.isFinite(v) && v >= 0
      );
      const hasPositive = numericMetrics.some(([, v]) => v > 0) || Boolean(item.zero_usage_confirmed);
      if (numericMetrics.length === 0 || !hasPositive) {
        problems.push(`${label}: usage object must specify amount+unit or positive numeric usage metrics`);
      }
    }
    if (item.scope !== "per-instance" && item.scope !== "aggregate") {
      problems.push(`${label}: usage scope must be 'per-instance' or 'aggregate'`);
    }
    const normSvc = normalizeQueryGroupService(serviceName);
    if (normSvc === "Log Analytics") {
      const retVal = item.dimension === "retention_days" ? item.amount : item.retention_days;
      if (retVal !== void 0 && typeof retVal === "number" && retVal > 31) {
        problems.push(
          `${label}: Log Analytics retention beyond 31 included days is billed per retained GB-month ('Data Retention' meter) \u2014 specify retained GB via 'capacity_gb' rather than raw 'retention_days'`
        );
      }
    }
    if (items.length === 1 && !Object.hasOwn(item, "amount") && item.scope === "aggregate" && Number(quantity) > 1 && typeof item.hours === "number" && item.hours === Number(hoursPerMonth ?? HOURS_PER_MONTH)) {
      const otherKeys = Object.keys(item).filter(
        (k) => ![
          "hours",
          "scope",
          "unit",
          "dimension",
          "evaluation_frequency",
          "billable_days_per_month",
          "zero_usage_confirmed",
          "meter_name",
          "upper_bound_ok"
        ].includes(k)
      );
      if (otherKeys.length > 0) {
        problems.push(
          `${label}: single-object usage with scope='aggregate' and quantity=${quantity} sets hours=${item.hours} (1 instance-month instead of ${Number(quantity) * item.hours} aggregate hours) alongside aggregate metrics (${otherKeys.join(", ")}) \u2014 pass an array [{"dimension":"hours","amount":${item.hours},"unit":"hours","scope":"per-instance"}, ...] or set aggregate hours=${Number(quantity) * item.hours}`
        );
      }
    }
    if (serviceName === "Azure Monitor" && /alert/i.test(`${sku} ${lineName}`)) {
      if (typeof item.evaluation_frequency !== "string" || !item.evaluation_frequency.trim()) {
        problems.push(`${label}: alert usage must specify evaluation_frequency (e.g. '1m', '5m', '10m', '15m')`);
      }
    }
  }
  return problems;
}
function assessmentPricingContext(input, mode, lines) {
  if (input.assessment_basis === void 0) return {};
  const basis = input.assessment_basis;
  if (mode !== "resource_list" || !basis || basis.cost_view !== "Retail" || !["period", "normalization", "tax", "licensing"].every(
    (key) => typeof basis[key] === "string" && basis[key].trim()
  ) || !Array.isArray(input.assumptions) || input.assumptions.length === 0 || !input.assumptions.every((item) => typeof item === "string" && item.trim()) || !lines.every(
    (line) => ["resource_id", "charge_id"].every((key) => typeof line[key] === "string" && line[key].trim())
  )) {
    throw new Error("Assessment pricing requires resource_list identities, explicit retail basis and assumptions");
  }
  return { assessment_basis: structuredClone(basis), assumptions: [...input.assumptions] };
}
function normalizeCostRequest(rawRequest, options = {}) {
  const cwd = options.cwd ?? process.cwd();
  if (!rawRequest || typeof rawRequest !== "object" || Array.isArray(rawRequest)) {
    throw new Error("Cost request must be a JSON object");
  }
  const primaryModes = ["resource_list", "manifest_path", "candidate_sets"].filter(
    (key) => Object.hasOwn(rawRequest, key)
  );
  if (primaryModes.length !== 1) {
    throw new Error(
      `Exactly one primary input mode (resource_list, manifest_path, or candidate_sets) is required; got ${primaryModes.length}`
    );
  }
  const mode = primaryModes[0];
  const purpose = rawRequest.purpose ?? "monthly-estimate";
  if (!["monthly-estimate", "rate-quote"].includes(purpose))
    throw new Error("purpose must be monthly-estimate or rate-quote");
  if (typeof rawRequest.project_name !== "string" || !rawRequest.project_name.trim()) {
    throw new Error("project_name is required");
  }
  if (typeof rawRequest.region !== "string" || !rawRequest.region.trim()) {
    throw new Error("region is required");
  }
  if (typeof rawRequest.output_path !== "string" || !rawRequest.output_path.trim()) {
    throw new Error("output_path is required");
  }
  const currency = rawRequest.currency ?? "USD";
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error(`Invalid currency code: ${currency}`);
  }
  const overwrite = Boolean(rawRequest.overwrite);
  const outputPath = resolveWorkspacePath(rawRequest.output_path, cwd);
  const draftPath = `${outputPath}.tmp`;
  const budgetTier = rawRequest.budget_tier === "portfolio" ? "portfolio" : "standard";
  const maxRequests = budgetTier === "portfolio" ? PORTFOLIO_SHARED_REQUESTS : MAX_SHARED_REQUESTS;
  const remainingRequests = Number(rawRequest.recovery?.remaining_requests ?? maxRequests);
  let manifestPath = null;
  let manifestServiceIds = [];
  let lines = [];
  if (mode === "manifest_path") {
    manifestPath = resolveWorkspacePath(rawRequest.manifest_path, cwd);
    if (!options.readManifestFile && !fs7.existsSync(manifestPath)) {
      const pdir = projectDirFromPath(manifestPath);
      if (isLayoutV2(pdir)) manifestPath = resolveContractPath(pdir, path7.basename(manifestPath));
    }
    const manifest = JSON.parse(
      options.readManifestFile ? Buffer.from(options.readManifestFile(manifestPath)).toString("utf8") : fs7.readFileSync(manifestPath, "utf8")
    );
    manifestServiceIds = manifest.services.map((s) => s.id);
    const manifestIdSet = new Set(manifestServiceIds);
    const expanded = expandManifestServices(manifest, rawRequest.manifest_usage ?? {});
    const supplemental = Array.isArray(rawRequest.supplemental_resources) ? rawRequest.supplemental_resources : [];
    const seenSupplemental = /* @__PURE__ */ new Set();
    for (const sup of supplemental) {
      if (!sup || typeof sup !== "object" || !sup.name || !sup.service_name || !sup.sku) {
        throw new Error(`Each supplemental_resources entry requires name, service_name, and sku`);
      }
      if (manifestIdSet.has(sup.name)) {
        throw new Error(`Supplemental resource '${sup.name}' collides with manifest service id '${sup.name}'`);
      }
      if (seenSupplemental.has(sup.name)) {
        throw new Error(`Duplicate supplemental resource name: '${sup.name}'`);
      }
      seenSupplemental.add(sup.name);
      lines.push({
        ...retainPricingSemantics(sup),
        name: sup.name,
        source_kind: "supplemental",
        service_name: sup.service_name,
        sku: sup.sku,
        region: sup.region ?? rawRequest.region,
        quantity: Number(sup.quantity ?? 1),
        usage: sup.usage ?? null,
        meter_name: sup.meter_name ?? null,
        upper_bound_ok: Boolean(sup.upper_bound_ok)
      });
    }
    lines = [...expanded, ...lines];
  } else if (mode === "resource_list") {
    if (!Array.isArray(rawRequest.resource_list) || rawRequest.resource_list.length === 0) {
      throw new Error("resource_list must be a non-empty array");
    }
    lines = rawRequest.resource_list.map((item, idx) => ({
      ...retainPricingSemantics(item),
      name: item.name ?? `${item.service_name}-${idx + 1}`,
      source_kind: "resource_list",
      service_name: item.service_name,
      sku: item.sku,
      region: item.region ?? rawRequest.region,
      quantity: Number(item.quantity ?? 1),
      usage: item.usage ?? null,
      meter_name: item.meter_name ?? null,
      upper_bound_ok: Boolean(item.upper_bound_ok),
      ...Object.fromEntries(
        ["resource_id", "charge_id"].filter((key) => item[key] !== void 0).map((key) => [key, item[key]])
      )
    }));
  } else {
    if (!Array.isArray(rawRequest.candidate_sets) || rawRequest.candidate_sets.length === 0) {
      throw new Error("candidate_sets must be a non-empty array");
    }
    const seenDecisions = /* @__PURE__ */ new Set();
    for (const set of rawRequest.candidate_sets) {
      if (typeof set.decision_id !== "string" || !set.decision_id.trim() || !Array.isArray(set.candidates) || set.candidates.length === 0 || seenDecisions.has(set.decision_id)) {
        throw new Error("Each candidate_sets entry requires decision_id and a non-empty candidates[] array");
      }
      seenDecisions.add(set.decision_id);
      const seenLabels = /* @__PURE__ */ new Set();
      for (const candidate of set.candidates) {
        if (typeof candidate.label !== "string" || !candidate.label.trim() || seenLabels.has(candidate.label))
          throw new Error("Each decision requires unique non-empty candidate labels");
        seenLabels.add(candidate.label);
        lines.push({
          ...retainPricingSemantics(candidate),
          name: candidate.label,
          decision_id: set.decision_id,
          source_kind: "candidate",
          service_name: candidate.service_name,
          sku: candidate.sku,
          region: candidate.region ?? rawRequest.region,
          quantity: Number(candidate.quantity ?? 1),
          usage: candidate.usage ?? null,
          meter_name: candidate.meter_name ?? null,
          upper_bound_ok: Boolean(candidate.upper_bound_ok)
        });
      }
    }
  }
  let estimatedQueryGroupCount;
  if (rawRequest.query_coalescing === "service-region") {
    const coalesced = /* @__PURE__ */ new Map();
    for (const line of lines) {
      const k = digestObject({
        service: normalizeQueryGroupService(line.service_name),
        region: line.billing_region ?? line.region,
        currency,
        commitment: line.commitment?.type ?? "on-demand"
      });
      if (!coalesced.has(k)) coalesced.set(k, /* @__PURE__ */ new Set());
      coalesced.get(k).add(line.sku);
    }
    estimatedQueryGroupCount = [...coalesced.values()].reduce((acc, skus) => acc + Math.ceil(skus.size / 10), 0);
  } else {
    const queryGroups = new Set(
      lines.map(
        (line) => digestObject({
          service: normalizeQueryGroupService(line.service_name),
          sku: line.sku,
          region: line.region,
          meter: line.meter_name,
          currency,
          product: line.product_name,
          native_unit: line.native_unit,
          commitment: line.commitment,
          pricing_context: line.pricing_context,
          operating_system: line.operating_system,
          license: line.license,
          redundancy: line.redundancy,
          sku_name: line.sku_name,
          billing_region: line.billing_region
        })
      )
    );
    estimatedQueryGroupCount = queryGroups.size;
  }
  return {
    mode,
    purpose,
    project_name: rawRequest.project_name.trim(),
    region: rawRequest.region.trim(),
    currency,
    output_path: outputPath,
    draft_path: draftPath,
    manifest_path: manifestPath,
    manifest_writeback: purpose === "monthly-estimate" && mode === "manifest_path" ? rawRequest.manifest_writeback !== false : false,
    manifest_service_ids: manifestServiceIds,
    overwrite,
    budget_tier: budgetTier,
    remaining_requests: remainingRequests,
    estimated_query_groups: estimatedQueryGroupCount,
    lines,
    recovery: rawRequest.recovery ?? null,
    ...assessmentPricingContext(rawRequest, mode, lines)
  };
}
function validateCostRequest(rawRequest, options = {}) {
  const unresolved = [];
  let normalized;
  try {
    normalized = normalizeCostRequest(rawRequest, options);
  } catch (error) {
    return { ok: false, normalized: null, unresolved_items: [error.message] };
  }
  safePath(normalized.output_path);
  safePath(normalized.draft_path);
  if (normalized.manifest_path) safePath(normalized.manifest_path);
  if (fs7.existsSync(normalized.output_path) && !normalized.overwrite && !normalized.recovery) {
    unresolved.push(`output_path already exists and overwrite is false: ${normalized.output_path}`);
  }
  if (fs7.existsSync(normalized.draft_path) && !normalized.recovery?.draft_path) {
    unresolved.push(
      `Stale temporary draft already exists (preserve or clear before running): ${normalized.draft_path}`
    );
  }
  const maxReqs = maxRequestsFor(normalized);
  if (!Number.isInteger(normalized.remaining_requests) || normalized.remaining_requests < 1 || normalized.remaining_requests > maxReqs) {
    unresolved.push(`remaining_requests must be an integer between 1 and ${maxReqs}`);
  } else if (normalized.estimated_query_groups > normalized.remaining_requests) {
    unresolved.push(
      `Estimated distinct query groups (${normalized.estimated_query_groups}) exceed remaining request budget (${normalized.remaining_requests})`
    );
  }
  for (const line of normalized.lines) {
    if (!line.service_name || !line.sku || !line.region) {
      unresolved.push(`${line.name}: service_name, sku, and region are required`);
    }
    if (!Number.isFinite(line.quantity) || line.quantity <= 0) {
      unresolved.push(`${line.name}: quantity must be a positive number`);
    }
    if (line.subscription !== null && line.subscription !== void 0 && (typeof line.subscription !== "string" || !line.subscription.trim()))
      unresolved.push(`${line.name}: subscription must be a non-empty logical name or null`);
    unresolved.push(...validateBillableDimensions(line, normalized.purpose));
  }
  return {
    ok: unresolved.length === 0,
    normalized,
    unresolved_items: unresolved
  };
}
function computeTieredCharge(totalUnits, tierBands, { excludeFreeGrant = false } = {}) {
  if (!Array.isArray(tierBands) || tierBands.length === 0) {
    throw new Error("tier_bands must be a non-empty array");
  }
  const sorted = [...tierBands].sort((a, b) => Number(a.tierMinimumUnits) - Number(b.tierMinimumUnits));
  if (Number(sorted[0].tierMinimumUnits) !== 0) {
    throw new Error("tier_bands must start at tierMinimumUnits = 0");
  }
  for (let i = 1; i < sorted.length; i++) {
    if (Number(sorted[i].tierMinimumUnits) <= Number(sorted[i - 1].tierMinimumUnits)) {
      throw new Error("tier_bands must have strictly increasing tierMinimumUnits");
    }
  }
  const firstPaidBand = excludeFreeGrant ? sorted.find((band) => Number(band.retailPrice) > 0) : null;
  const origin = firstPaidBand ? Number(firstPaidBand.tierMinimumUnits) : 0;
  const effectiveEnd = origin + totalUnits;
  let cost = 0;
  for (let i = 0; i < sorted.length; i++) {
    const start = Math.max(Number(sorted[i].tierMinimumUnits), origin);
    const end = i + 1 < sorted.length ? Number(sorted[i + 1].tierMinimumUnits) : Infinity;
    const rate = Number(sorted[i].retailPrice);
    if (!Number.isFinite(rate) || rate < 0) {
      throw new Error("tier_bands retailPrice must be a nonnegative number");
    }
    if (effectiveEnd > start && end > start) {
      const unitsInBand = Math.min(effectiveEnd, end) - start;
      cost += unitsInBand * rate;
    }
  }
  return cost;
}
function computeComponentCost(component, defaultQuantity = 1, options = {}) {
  const quantity = Number(component.quantity ?? defaultQuantity);
  if (options.allowZeroQuantity && quantity === 0 && !component.reservation_term) return 0;
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error(
      component.reservation_term ? "Prepaid Reservation commitment remains payable; cannot zero out reserved quantity" : "Component quantity must be a positive number"
    );
  }
  const unit = (component.unit_of_measure ?? component.unitOfMeasure ?? "1 Hour").trim();
  const usageAmount = component.usage_amount ?? component.usage?.amount;
  const scope = component.usage_scope ?? component.usage?.scope ?? "per-instance";
  const multiplier = scope === "aggregate" ? 1 : quantity;
  const freeGrant = Number(component.free_grant_units ?? 0);
  for (const key of ["usage_amount", "hours_per_month", "billable_days", "free_grant_units"]) {
    if (Object.hasOwn(component, key) && (typeof component[key] !== "number" || !Number.isFinite(component[key]) || component[key] < 0))
      throw new Error(`${key} must be an explicit finite nonnegative number`);
  }
  if (component.confirmed_zero === true) {
    if (component.reservation_term) {
      throw new Error("confirmed_zero component is not allowed for reservation commitments");
    }
    if (usageAmount !== 0 || component.retail_price !== void 0 && component.retail_price !== 0) {
      throw new Error("confirmed_zero component must have usage_amount === 0 and retail_price === 0");
    }
    return 0;
  }
  if (component.reservation_term) {
    const months = component.reservation_term === "3 Years" ? 36 : component.reservation_term === "1 Year" ? 12 : null;
    if (!months) throw new Error(`Unsupported reservation_term '${component.reservation_term}'`);
    const rate2 = Number(component.retail_price ?? component.retailPrice);
    if (!Number.isFinite(rate2) || rate2 < 0) throw new Error("Invalid native reservation rate");
    return rate2 / months * quantity;
  }
  if (component.unit_conversion) {
    const conversion = component.unit_conversion;
    if (typeof usageAmount !== "number" || !Number.isFinite(usageAmount) || usageAmount < 0 || typeof conversion.units_per_native_unit !== "number" || !Number.isFinite(conversion.units_per_native_unit) || conversion.units_per_native_unit <= 0 || !["aggregate", "per-instance"].includes(scope))
      throw new Error("Explicit usage and native unit conversion required");
    const units = usageAmount * multiplier / conversion.units_per_native_unit;
    if (component.tier_bands)
      return computeTieredCharge(units, component.tier_bands, {
        excludeFreeGrant: component.exclude_free_tier_grant === true
      });
    const rate2 = component.retail_price;
    if (typeof rate2 !== "number" || !Number.isFinite(rate2) || rate2 < 0) throw new Error("Invalid native rate");
    return units * rate2;
  }
  const isMillionUnit = /^(?:1m\b|1,000,000(?!,\d))/i;
  const isTenThousandUnit = /^(?:10k\b|10,000(?!,\d))/i;
  const isThousandUnit = /^(?:1k\b|1,000(?!,\d))/i;
  if (Array.isArray(component.tier_bands) && component.tier_bands.length > 0) {
    if (!Number.isFinite(Number(usageAmount)) || Number(usageAmount) < 0) {
      throw new Error(`Tiered component requires finite usage_amount`);
    }
    const rawUnits = Math.max(0, Number(usageAmount) * multiplier - freeGrant);
    const unitScale = isTenThousandUnit.test(unit) ? 1e4 : isThousandUnit.test(unit) ? 1e3 : isMillionUnit.test(unit) ? 1e6 : 1;
    return computeTieredCharge(rawUnits / unitScale, component.tier_bands, {
      excludeFreeGrant: component.exclude_free_tier_grant === true
    });
  }
  const rate = Number(component.retail_price ?? component.retailPrice ?? component.hourly_rate);
  if (!Number.isFinite(rate) || rate < 0) {
    throw new Error(`Component rate must be a nonnegative number`);
  }
  if (component.reservation_term) {
    const months = component.reservation_term === "3 Years" ? 36 : component.reservation_term === "1 Year" ? 12 : null;
    if (!months) throw new Error(`Unsupported reservation_term '${component.reservation_term}'`);
    return rate / months * quantity;
  }
  if (/^(1\s*\/?\s*)?hours?$/i.test(unit)) {
    const hours = Number(component.hours_per_month ?? HOURS_PER_MONTH);
    return rate * hours * quantity;
  }
  if (/^1\s*(gi?b\s*)?seconds?$/i.test(unit)) {
    if (!Number.isFinite(Number(usageAmount)) || Number(usageAmount) < 0) {
      throw new Error(`Unit '${unit}' requires explicit usage_amount`);
    }
    return rate * Math.max(0, Number(usageAmount) * multiplier - freeGrant);
  }
  if (/^(1\s*\/\s*)?days?$/i.test(unit)) {
    const days = Number(component.billable_days ?? DAYS_PER_MONTH);
    return rate * days * quantity;
  }
  if (/^(1\s*\/\s*)?months?$/i.test(unit)) {
    const units = usageAmount !== void 0 && usageAmount !== null ? Number(usageAmount) * multiplier : quantity;
    return rate * Math.max(0, units - freeGrant);
  }
  if (/^(1\s*)?gb(\s*\/\s*month)?$/i.test(unit)) {
    if (!Number.isFinite(Number(usageAmount)) || Number(usageAmount) < 0) {
      throw new Error(`Unit '${unit}' requires explicit usage_amount`);
    }
    return rate * Math.max(0, Number(usageAmount) * multiplier - freeGrant);
  }
  if (isThousandUnit.test(unit)) {
    if (!Number.isFinite(Number(usageAmount)) || Number(usageAmount) < 0) {
      throw new Error(`Unit '${unit}' requires explicit usage_amount`);
    }
    const billableOps = Math.max(0, Number(usageAmount) * multiplier - freeGrant);
    return rate * (billableOps / 1e3);
  }
  if (isTenThousandUnit.test(unit)) {
    if (!Number.isFinite(Number(usageAmount)) || Number(usageAmount) < 0) {
      throw new Error(`Unit '${unit}' requires explicit usage_amount`);
    }
    const billableOps = Math.max(0, Number(usageAmount) * multiplier - freeGrant);
    return rate * (billableOps / 1e4);
  }
  if (isMillionUnit.test(unit)) {
    if (!Number.isFinite(Number(usageAmount)) || Number(usageAmount) < 0) {
      throw new Error(`Unit '${unit}' requires explicit usage_amount`);
    }
    const billableOps = Math.max(0, Number(usageAmount) * multiplier - freeGrant);
    return rate * (billableOps / 1e6);
  }
  if (unit === "1" && component.unit_interpretation === "per-unit-month") {
    const units = usageAmount !== void 0 && usageAmount !== null ? Number(usageAmount) * multiplier : quantity;
    return rate * Math.max(0, units - freeGrant);
  }
  throw new Error(`Unsupported or ambiguous unitOfMeasure '${unit}'`);
}
function calculateLineCost(line, options = {}) {
  if (!line || typeof line !== "object") throw new Error("Resource line must be an object");
  const hasReservationComponent = Boolean(line.reservation_term) || Array.isArray(line.components) && line.components.some((comp) => Boolean(comp?.reservation_term));
  if (options.allowZeroQuantity && line.quantity === 0 && !hasReservationComponent) return 0;
  if (Array.isArray(line.components) && line.components.length > 0) {
    const total = line.components.reduce(
      (sum, comp) => sum + computeComponentCost(comp, line.quantity ?? 1, options),
      0
    );
    return round6(total);
  }
  if (line.unit_of_measure || line.unitOfMeasure || line.retail_price !== void 0 || line.tier_bands) {
    return round6(computeComponentCost(line, line.quantity ?? 1, options));
  }
  if (line.monthly_cost !== void 0 && line.monthly_cost !== null) {
    const val = Number(line.monthly_cost);
    if (!Number.isFinite(val) || val < 0) throw new Error(`Invalid monthly_cost on '${line.name}'`);
    return round6(val);
  }
  return null;
}
function comparableLineUsage(line) {
  const numeric = (value) => {
    if (value === void 0 || value === null) return null;
    const text = String(value);
    if (!/^\d+(?:\.\d+)?$/.test(text)) throw new Error("Invalid comparable consumption input");
    const [whole, fraction = ""] = text.split(".");
    const decimal = fraction.replace(/0+$/, "");
    return `${BigInt(whole)}${decimal ? `.${decimal}` : ""}`;
  };
  const stable = (value) => {
    if (Array.isArray(value))
      return value.map(stable).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    if (value && typeof value === "object")
      return Object.fromEntries(
        Object.keys(value).sort().map((key) => [key, stable(value[key])])
      );
    return typeof value === "number" || typeof value === "string" && /^\d+(?:\.\d+)?$/.test(value) ? numeric(value) : value;
  };
  const project = (component, quantity, region) => ({
    region: (component.region ?? region).toLowerCase(),
    billing_region: component.billing_region?.toLowerCase() ?? null,
    quantity: numeric(component.quantity ?? quantity),
    unit: (component.unit_of_measure ?? component.unitOfMeasure ?? component.usage?.unit ?? "1 Hour").trim().toLowerCase().replace(/^1\s+/, "").replace(/\s+/g, " ").replace(/^(hours?|days?|months?)$/, (unit) => unit.replace(/s$/, "")),
    usage_amount: numeric(component.usage_amount ?? component.usage?.amount),
    usage_scope: component.usage_scope ?? component.usage?.scope ?? "per-instance",
    usage_dimension: component.usage_dimension ?? null,
    unit_conversion: component.unit_conversion ? {
      usage_unit: component.unit_conversion.usage_unit,
      native_unit: component.unit_conversion.native_unit,
      units_per_native_unit: numeric(component.unit_conversion.units_per_native_unit)
    } : null,
    usage: component.usage === void 0 ? null : stable(component.usage),
    hours_per_month: numeric(component.hours_per_month ?? HOURS_PER_MONTH),
    billable_days: numeric(component.billable_days ?? DAYS_PER_MONTH),
    unit_interpretation: component.unit_interpretation ?? null,
    components: (component.components ?? []).map((item) => project(item, component.quantity ?? quantity, component.region ?? region)).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
  });
  return {
    ...project(line, 1, line.region),
    calculation_basis: line.calculation_basis ? project(line.calculation_basis, line.quantity, line.region) : null
  };
}
function pricingRequestSnapshot(normalized) {
  return Object.fromEntries(
    [
      "purpose",
      "mode",
      "project_name",
      "region",
      "currency",
      ...normalized.budget_tier === "portfolio" ? ["budget_tier"] : [],
      "lines",
      "assessment_basis",
      "assumptions"
    ].filter((key) => normalized[key] !== void 0).map((key) => [key, structuredClone(normalized[key])])
  );
}
function bindCostRequest(rawRequest, { requestPath, cwd = process.cwd() } = {}) {
  if (!requestPath) throw new Error("Original requestPath is required for immutable preflight binding");
  const source = readSnapshot(resolveWorkspacePath(requestPath, cwd));
  if (stableJson(JSON.parse(source.bytes)) !== stableJson(rawRequest))
    throw new Error("Preflight input differs from the original request file");
  const normalized = normalizeCostRequest(rawRequest, { cwd });
  const request_snapshot = pricingRequestSnapshot(normalized);
  const sourceFiles = normalized.manifest_path ? [readSnapshot(normalized.manifest_path)] : [];
  if (digestObject(pricingRequestSnapshot(normalizeCostRequest(rawRequest, { cwd }))) !== digestObject(request_snapshot))
    throw new Error("Manifest changed during request binding");
  assertSnapshots([source, ...sourceFiles]);
  const portable = (filename2) => path7.relative(cwd, filename2).replaceAll(path7.sep, "/");
  const binding = {
    schema_version: "pricing-request-binding-v1",
    request_path: portable(source.path),
    request_source_sha256: source.sha256,
    request_source_base64: source.bytes.toString("base64"),
    request_sha256: digestObject(request_snapshot),
    request_snapshot,
    source_files: sourceFiles.map((snapshot) => ({
      path: portable(snapshot.path),
      sha256: snapshot.sha256,
      original_base64: snapshot.bytes.toString("base64")
    }))
  };
  const filename = path7.join(
    evidenceDirectory(normalized.output_path),
    `request-${source.sha256.slice(0, 16)}-${binding.request_sha256.slice(0, 16)}.json`
  );
  const bytes = `${JSON.stringify(binding, null, 2)}
`;
  let bindingDigest = sha256(bytes);
  if (fs7.existsSync(filename)) {
    const existing = readSnapshot(filename);
    if (existing.sha256 !== bindingDigest) {
      const saved = JSON.parse(existing.bytes);
      const { request_source_base64: _savedBytes, ...savedCore } = saved;
      const { request_source_base64: _newBytes, ...newCore } = binding;
      if (stableJson(savedCore) !== stableJson(newCore) || saved.request_source_base64 !== void 0 && sha256(Buffer.from(saved.request_source_base64, "base64")) !== source.sha256)
        throw new Error("Existing request binding must be preserved");
      bindingDigest = existing.sha256;
    }
  } else writeExclusive(filename, bytes);
  withLedger(normalized.output_path, () => void 0);
  return {
    request_binding_path: portable(filename),
    request_binding_sha256: bindingDigest,
    request_snapshot,
    request_sha256: binding.request_sha256
  };
}
function validateOriginalRequest(estimate, catalogs, options, errors) {
  if (!options.requestPath) {
    errors.push("Independent original requestPath is required for authoritative validation");
    return;
  }
  const snapshots = options.snapshots;
  const readSource = (reference) => options.readRequestFile ? readSnapshot(reference, options.readRequestFile, options.cwd) : readSnapshot(resolveWorkspacePath(reference, options.cwd));
  const readEvidence = (reference) => options.readEvidenceFile ? readSnapshot(reference, options.readEvidenceFile, options.cwd) : readSnapshot(resolveWorkspacePath(reference, options.cwd));
  const original = readSource(options.requestPath);
  snapshots.push(original);
  const rawRequest = JSON.parse(original.bytes);
  const derivedReference = path7.join(
    path7.dirname(rawRequest.output_path),
    "pricing-evidence",
    `request-${original.sha256.slice(0, 16)}-${estimate.request_sha256.slice(0, 16)}.json`
  );
  const legacyReference = path7.join(
    path7.dirname(rawRequest.output_path),
    "pricing-evidence",
    `request-${original.sha256}-${estimate.request_sha256}.json`
  );
  const toRelativeRef = (ref) => path7.isAbsolute(ref) ? path7.relative(options.cwd, ref).replaceAll(path7.sep, "/") : ref;
  const bindingReference = options.requestBindingPath ?? toRelativeRef(derivedReference);
  let currentSnapshot;
  try {
    currentSnapshot = readEvidence(bindingReference);
  } catch (cause) {
    if (!options.requestBindingPath) {
      try {
        currentSnapshot = readEvidence(toRelativeRef(legacyReference));
      } catch {
        throw new Error("Original request/preflight binding differs or is missing", { cause });
      }
    } else {
      throw new Error("Original request/preflight binding differs or is missing", { cause });
    }
  }
  snapshots.push(currentSnapshot);
  const current = JSON.parse(currentSnapshot.bytes);
  const archives = (binding) => (binding.source_files ?? []).map((source) => {
    const bytes = Buffer.from(source.original_base64 ?? "", "base64");
    if (sha256(bytes) !== source.sha256) throw new Error("Original manifest backup is unverified");
    return { source, bytes };
  });
  const normalizedArchive = (raw, binding) => {
    const files = archives(binding);
    const normalized = normalizeCostRequest(raw, {
      cwd: options.cwd,
      readManifestFile: files.length === 1 ? () => files[0].bytes : void 0
    });
    return pricingRequestSnapshot(normalized);
  };
  if (current.schema_version !== "pricing-request-binding-v1" || current.request_source_sha256 !== original.sha256 || resolveWorkspacePath(current.request_path, options.cwd) !== resolveWorkspacePath(options.requestPath, options.cwd) || current.request_sha256 !== estimate.request_sha256 || stableJson(current.request_snapshot) !== stableJson(estimate.request_snapshot) || digestObject(normalizedArchive(rawRequest, current)) !== current.request_sha256)
    throw new Error("Original request/preflight binding differs; existing evidence cannot be rebound");
  for (const { source, bytes } of archives(current)) {
    const snapshot = readSource(source.path);
    snapshots.push(snapshot);
    if (snapshot.sha256 !== source.sha256) {
      const stripNonBillingMetadata = (manifest) => {
        const copy = { ...manifest };
        delete copy.updated_at;
        delete copy.current_revision;
        delete copy.revisions;
        delete copy.sku_allowlist_snapshot;
        copy.services = Array.isArray(manifest.services) ? manifest.services.map((service) => {
          const svc = { ...service };
          delete svc.cost_estimate_monthly_usd;
          delete svc.cost_estimated_at;
          delete svc.iac_logical_names;
          delete svc.last_modified_rev;
          delete svc.notes;
          delete svc.actual_sku;
          if (svc.environment_overrides && typeof svc.environment_overrides === "object") {
            const envOut = {};
            for (const [envKey, ov] of Object.entries(svc.environment_overrides)) {
              if (ov && typeof ov === "object") {
                const ovCopy = { ...ov };
                delete ovCopy.notes;
                envOut[envKey] = ovCopy;
              } else {
                envOut[envKey] = ov;
              }
            }
            svc.environment_overrides = envOut;
          }
          return svc;
        }) : manifest.services;
        return copy;
      };
      if (stableJson(stripNonBillingMetadata(JSON.parse(bytes))) !== stableJson(stripNonBillingMetadata(JSON.parse(snapshot.bytes))))
        throw new Error("Original manifest billing inputs changed after preflight");
    }
  }
  const currentLedgerReference = path7.join(path7.dirname(bindingReference), "request-ledger.json");
  const currentLedgerSnapshot = readEvidence(currentLedgerReference);
  snapshots.push(currentLedgerSnapshot);
  const currentLedger = JSON.parse(currentLedgerSnapshot.bytes);
  if (currentLedger.schema_version !== "pricing-request-ledger-v1" || !Array.isArray(currentLedger.attempts))
    throw new Error("Current calculation requires a durable request ledger");
  for (const { evidence, ledgerInfo, historical } of catalogs.values()) {
    const references = [evidence];
    if (evidence.schema_version === "retail-price-evidence-v1") {
      for (const failure of evidence.mcp_failure.attempts) {
        const snapshot = readEvidence(failure.evidence_path);
        snapshots.push(snapshot);
        references.push(JSON.parse(snapshot.bytes));
      }
    }
    for (const capture of references) {
      if (!capture.request_binding_path || !capture.request_binding_sha256)
        throw new Error("Captured provenance lacks its original immutable request binding");
      const bindingSnapshot = readEvidence(capture.request_binding_path);
      snapshots.push(bindingSnapshot);
      if (bindingSnapshot.sha256 !== capture.request_binding_sha256)
        throw new Error("Immutable original request binding hash mismatch");
      const binding = JSON.parse(bindingSnapshot.bytes);
      if (binding.schema_version !== "pricing-request-binding-v1" || digestObject(binding.request_snapshot) !== binding.request_sha256)
        throw new Error("Historical collection request binding is invalid");
      if (historical) {
        if (binding.request_sha256 === current.request_sha256 || binding.request_source_sha256 === current.request_source_sha256)
          throw new Error("Same-attempt evidence cannot be relabelled as a historical import");
        const bytes = binding.request_source_base64 ? Buffer.from(binding.request_source_base64, "base64") : readSource(binding.request_path).bytes;
        if (sha256(bytes) !== binding.request_source_sha256 || digestObject(normalizedArchive(JSON.parse(bytes), binding)) !== binding.request_sha256)
          throw new Error("Historical collection original request is unverified");
      } else if (capture.request_binding_sha256 !== currentSnapshot.sha256 || bindingSnapshot.path !== currentSnapshot.path) {
        const sameEvidenceDir = path7.dirname(bindingSnapshot.path) === path7.dirname(currentSnapshot.path);
        const sameNormalizedRequest = binding.request_sha256 === current.request_sha256 && stableJson(binding.request_snapshot) === stableJson(current.request_snapshot);
        let priorSourceVerified = false;
        if (sameEvidenceDir && sameNormalizedRequest) {
          const priorBytes = binding.request_source_base64 ? Buffer.from(binding.request_source_base64, "base64") : readSource(binding.request_path).bytes;
          priorSourceVerified = sha256(priorBytes) === binding.request_source_sha256 && digestObject(normalizedArchive(JSON.parse(priorBytes), binding)) === binding.request_sha256;
        }
        if (!priorSourceVerified) {
          throw new Error(
            "Original request/preflight binding differs; existing evidence cannot be rebound without an explicit historical import"
          );
        }
      }
    }
    const attemptIds = evidence.source === "mcp" ? [evidence.call_id] : evidence.source === "cache" ? [] : evidence.attempts.map((attempt) => attempt.call_id);
    for (const id of attemptIds) {
      const attempt = ledgerInfo.ledger.attempts.find((entry) => entry.call_id === id);
      if (attempt.request_binding_path !== evidence.request_binding_path || attempt.request_binding_sha256 !== evidence.request_binding_sha256)
        throw new Error("Reservation request binding differs from captured provenance");
    }
  }
  return {
    path: currentSnapshot.path,
    sha256: currentSnapshot.sha256,
    binding: current,
    ledgerInfo: { path: currentLedgerSnapshot.path, ledger: currentLedger }
  };
}
function currentTimestamp(value, options, label, errors) {
  const timestamp = Date.parse(value);
  const now = new Date(options.now ?? Date.now()).getTime();
  if (!Number.isFinite(timestamp) || timestamp > now || now - timestamp > (options.ttlDays ?? 30) * 864e5)
    errors.push(`${label}: evidence timestamp is invalid, stale or future-dated`);
}
function validateNativeConversion(conversion) {
  const native = conversion.native_unit;
  const usage = conversion.usage_unit;
  let scale;
  if (native === usage) scale = 1;
  else if (/^(1\s*\/?\s*)?hours?$/i.test(native) && ["hours", "cu_hours"].includes(usage)) scale = 1;
  else if (/^1\s*seconds?$/i.test(native) && usage === "vcpu_seconds") scale = 1;
  else if (/^1\s*gi?b\s*seconds?$/i.test(native) && usage === "gib_seconds") scale = 1;
  else if (/^(1\s*\/\s*)?days?$/i.test(native) && usage === "days") scale = 1;
  else if (/^(1\s*\/\s*)?months?$/i.test(native) && ["months", "protected_instances", "circuits", "zones", "monitored_resources", "monitored-resources", "alert_rules", "time_series", "resources"].includes(usage))
    scale = 1;
  else if (/^(1\s*)?GB(\s*\/\s*Month)?$/.test(native) && ["GB", "capacity_gb", "storage_gb", "vault_storage_gb", "ingress_gb", "egress_gb", "processed_gb", "ingested_gb", "ingestion_gb"].includes(usage))
    scale = 1;
  else if (/^(1\s*)?TB(\s*\/\s*Month)?$/.test(native) && ["TB", "capacity_tb"].includes(usage)) scale = 1;
  else if (/^100\s*TB(\s*\/\s*Month)?$/i.test(native) && usage === "GB") scale = 102400;
  else if (/^1\s*PB(\s*\/\s*Month)?$/i.test(native) && usage === "GB") scale = 1048576;
  else if (native === "1") scale = 1;
  else if (["operations", "requests", "queries", "tokens", "request_units", "emails", "activity_runs"].includes(usage)) {
    if (/^(?:1K\b|1,?000(?!,?\d))/i.test(native)) scale = 1e3;
    else if (/^(?:10K\b|10,?000(?!,?\d))/i.test(native)) scale = 1e4;
    else if (/^(?:1M\b|1,?000,?000(?!,?\d))/i.test(native)) scale = 1e6;
  }
  if (scale === void 0 || scale !== conversion.units_per_native_unit)
    throw new Error("Unverified or contradictory native unit conversion; use native units or a rate quote");
}
function loadExactEvidence(entries, options, errors) {
  const catalogs = /* @__PURE__ */ new Map();
  const snapshots = options.snapshots ?? [];
  const read = (reference) => options.readEvidenceFile ? readSnapshot(reference, options.readEvidenceFile, options.cwd) : readSnapshot(resolveWorkspacePath(reference, options.cwd));
  for (const entry of entries ?? []) {
    try {
      const filename = resolveWorkspacePath(entry.evidence_path, options.cwd);
      if (entry.provenance !== void 0 && entry.provenance !== "historical-import")
        throw new Error("Unsupported evidence import provenance tag");
      if (catalogs.has(filename)) throw new Error("Duplicate evidence reference");
      const snapshot = read(entry.evidence_path);
      snapshots.push(snapshot);
      const evidence = JSON.parse(snapshot.bytes);
      let ledgerInfo = null;
      if (evidence.status !== "COMPLETE") throw new Error("Incomplete/unverified evidence response");
      const rows = [];
      if (evidence.schema_version === "pricing-response-evidence-v1") {
        if (evidence.source !== "mcp" || evidence.provenance !== "caller-supplied-native-call" || !evidence.call_id || !evidence.native_call_id || evidence.query_hash !== digestObject(evidence.query))
          throw new Error("Missing native query/call provenance");
        const raw = read(evidence.raw_path);
        snapshots.push(raw);
        if (path7.dirname(raw.path) !== path7.dirname(snapshot.path))
          throw new Error("Raw evidence escaped evidence directory");
        if (raw.sha256 !== evidence.response_sha256) throw new Error("Raw evidence SHA-256 mismatch");
        const decoded = decodePricingResponse(raw.bytes);
        if (stableJson(decoded) !== stableJson(evidence.normalized_rows))
          throw new Error("Normalized result differs from original bytes");
        rows.push(...decoded);
        currentTimestamp(evidence.queried_at, options, filename, errors);
        const ledgerSnapshot = read(path7.join(path7.dirname(entry.evidence_path), "request-ledger.json"));
        snapshots.push(ledgerSnapshot);
        const ledger = JSON.parse(ledgerSnapshot.bytes);
        ledgerInfo = { path: ledgerSnapshot.path, ledger };
        const attempt = ledger.attempts?.find((item) => item.call_id === evidence.call_id);
        if (attempt?.state !== "completed" || attempt.query_hash !== evidence.query_hash || attempt.response_sha256 !== evidence.response_sha256 || attempt.native_call_id !== evidence.native_call_id || attempt.issued_at !== evidence.queried_at || resolveWorkspacePath(attempt.evidence_path, options.cwd) !== filename)
          throw new Error("Native capture lacks matching completed ledger reservation");
        currentTimestamp(evidence.captured_at, options, "captured_at", errors);
        if (Date.parse(evidence.captured_at) < Date.parse(evidence.queried_at))
          throw new Error("Capture timestamp predates native issue");
        if (ledger.attempts.length + (ledger.external_requests_used ?? 0) > maxRequestsFor(ledger))
          throw new Error("Shared request budget exceeded");
      } else if (evidence.schema_version === "retail-price-evidence-v1") {
        if (!evidence.ledger_path) throw new Error("Missing durable direct request ledger");
        const failureSnapshots = verifyCapturedFailure(
          evidence.mcp_failure,
          options.readEvidenceFile,
          options.cwd,
          evidence.ledger_path
        );
        snapshots.push(...failureSnapshots);
        const queryOpts = {
          allowReservation: Boolean(options.allowReservation && evidence.query?.priceType === "Reservation")
        };
        validateFailure(
          {
            query: evidence.query,
            allow_reservation: queryOpts.allowReservation,
            mcp_failure: failureSnapshots.failure
          },
          { now: Date.parse(evidence.pages?.[0]?.queried_at), allowReservation: queryOpts.allowReservation }
        );
        const ledgerSnapshot = read(evidence.ledger_path);
        snapshots.push(ledgerSnapshot);
        const ledger = JSON.parse(ledgerSnapshot.bytes);
        ledgerInfo = { path: ledgerSnapshot.path, ledger };
        if (!Array.isArray(evidence.pages) || !evidence.pages.length || !Array.isArray(evidence.attempts) || evidence.requests_used !== evidence.attempts.length || evidence.attempts.length < evidence.pages.length)
          throw new Error("Incomplete direct evidence pages");
        for (const directAttempt of evidence.attempts) {
          const ledgerAttempt = ledger.attempts?.find((item) => item.call_id === directAttempt?.call_id);
          if (!ledgerAttempt || ledgerAttempt.source !== "direct" || !ledgerAttempt.issued_confirmed || ledgerAttempt.state !== directAttempt.state || !ledgerAttempt.evidence_path)
            throw new Error("Direct attempt lacks durable ledger provenance");
          const attemptSnapshot = read(ledgerAttempt.evidence_path);
          snapshots.push(attemptSnapshot);
          const durableAttempt = JSON.parse(attemptSnapshot.bytes);
          if (sha256(rawPageBytes(durableAttempt)) !== durableAttempt.response_sha256)
            throw new Error("Durable direct attempt page SHA-256 mismatch");
          if (directAttempt.state !== "completed" && !(directAttempt.state === "error" && [429, 503].includes(directAttempt.http_status)))
            throw new Error("Direct evidence contains non-retryable failed attempt");
        }
        const completedAttempts = evidence.attempts.filter((item) => item.state === "completed");
        if (completedAttempts.length !== evidence.pages.length)
          throw new Error("Direct completed attempts do not match evidence pages");
        for (const [index, page] of evidence.pages.entries()) {
          if (sha256(rawPageBytes(page)) !== page.response_sha256) throw new Error("Raw page SHA-256 mismatch");
          const parsed = JSON.parse(page.raw_response);
          validatePage(parsed, evidence.query);
          if (parsed.NextPageLink !== null)
            validateNextPageLink(parsed.NextPageLink, evidence.query, page.url, queryOpts);
          if (index === 0 && page.url !== retailQueryUrl(evidence.query, queryOpts).href)
            throw new Error("Direct page query differs from request");
          const attempt = completedAttempts[index];
          const issued = ledger.attempts?.find((item) => item.call_id === attempt?.call_id);
          if (attempt?.state !== "completed" || issued?.state !== "completed" || issued.source !== "direct" || issued.query?.page_url !== page.url || issued.issued_at !== page.queried_at || issued.query_hash !== digestObject({ ...evidence.query, page_url: page.url }))
            throw new Error("Direct page lacks completed durable request provenance");
          const pageSnapshot = read(issued.evidence_path);
          snapshots.push(pageSnapshot);
          const durablePage = JSON.parse(pageSnapshot.bytes);
          if (durablePage.response_sha256 !== page.response_sha256 || durablePage.raw_response !== page.raw_response || rawPageBytes(durablePage).compare(rawPageBytes(page)) !== 0)
            throw new Error("Direct page differs from durably captured response");
          if (parsed.BillingCurrency !== evidence.query.currencyCode || !Object.hasOwn(parsed, "NextPageLink") || (index === evidence.pages.length - 1 ? parsed.NextPageLink !== null : parsed.NextPageLink !== evidence.pages[index + 1].url))
            throw new Error("Incomplete direct evidence pagination");
          rows.push(...parsed.Items);
          currentTimestamp(page.queried_at, options, filename, errors);
        }
      } else if (evidence.schema_version === "retail-catalog-evidence-v1") {
        if (!evidence.ledger_path) throw new Error("Missing durable catalog request ledger");
        const queryOpts = {
          allowReservation: Boolean(options.allowReservation && evidence.query?.priceType === "Reservation")
        };
        const ledgerSnapshot = read(evidence.ledger_path);
        snapshots.push(ledgerSnapshot);
        const ledger = JSON.parse(ledgerSnapshot.bytes);
        ledgerInfo = { path: ledgerSnapshot.path, ledger };
        if (!Array.isArray(evidence.pages) || !evidence.pages.length) {
          throw new Error("Incomplete retail catalog evidence pages");
        }
        if (evidence.source === "cache") {
          if (evidence.cached !== true || evidence.requests_used !== 0) {
            throw new Error("Cached catalog evidence must report cached=true and requests_used=0");
          }
          const cacheAttempt = ledger.attempts?.find(
            (item) => item.source === "cache" && item.state === "completed" && item.query_hash === evidence.query_hash && item.request_binding_sha256 === evidence.request_binding_sha256
          );
          if (!cacheAttempt) throw new Error("Cached catalog evidence lacks durable ledger provenance");
        } else if (evidence.source === "direct") {
          if (!Array.isArray(evidence.attempts) || evidence.requests_used !== evidence.attempts.length || evidence.attempts.length < evidence.pages.length) {
            throw new Error("Incomplete direct catalog evidence attempts");
          }
          for (const directAttempt of evidence.attempts) {
            const ledgerAttempt = ledger.attempts?.find((item) => item.call_id === directAttempt?.call_id);
            const isPreResponseFetchError = directAttempt?.state === "error" && ledgerAttempt?.state === "error" && ledgerAttempt?.failure_stage === "fetch" && !ledgerAttempt?.evidence_path;
            if (!ledgerAttempt || ledgerAttempt.source !== "direct" || !ledgerAttempt.issued_confirmed || ledgerAttempt.state !== directAttempt.state || !ledgerAttempt.evidence_path && !isPreResponseFetchError) {
              throw new Error("Direct catalog attempt lacks durable ledger provenance");
            }
            if (!isPreResponseFetchError) {
              const attemptSnapshot = read(ledgerAttempt.evidence_path);
              snapshots.push(attemptSnapshot);
              const durableAttempt = JSON.parse(attemptSnapshot.bytes);
              if (sha256(rawPageBytes(durableAttempt)) !== durableAttempt.response_sha256) {
                throw new Error("Durable catalog attempt page SHA-256 mismatch");
              }
            }
          }
        } else {
          throw new Error("Unsupported retail-catalog-evidence-v1 source");
        }
        const expectedInitialUrl = buildRetailCatalogUrl(evidence.query, queryOpts).href;
        for (const [index, page] of evidence.pages.entries()) {
          if (sha256(rawPageBytes(page)) !== page.response_sha256) throw new Error("Raw catalog page SHA-256 mismatch");
          const parsed = JSON.parse(page.raw_response);
          validateCatalogPage(parsed, evidence.query);
          if (index === 0 && page.url !== expectedInitialUrl) {
            throw new Error("Catalog page 0 URL differs from canonical query");
          }
          if (index < evidence.pages.length - 1) {
            if (parsed.NextPageLink !== evidence.pages[index + 1].url) {
              throw new Error("Incomplete catalog evidence pagination chain");
            }
            validateCatalogNextPageLink(parsed.NextPageLink, evidence.query, page.url, parsed.Items.length, queryOpts);
          } else if (parsed.NextPageLink !== null) {
            throw new Error("Incomplete catalog evidence pagination (missing terminal null NextPageLink)");
          }
          rows.push(...parsed.Items);
          currentTimestamp(page.queried_at, options, filename, errors);
        }
      } else throw new Error("Unsupported evidence schema");
      const isMcpCapture = evidence.schema_version === "pricing-response-evidence-v1";
      const meters = [];
      const skippedRawRows = [];
      for (const rawRow of rows) {
        if (isMcpCapture) {
          const rowType = rawRow?.type ?? rawRow?.priceType;
          if (rowType && rowType !== evidence.query.priceType) {
            skippedRawRows.push(rawRow);
            continue;
          }
          try {
            meters.push(normalizeMeter(rawRow));
          } catch (normErr) {
            if (/Missing or invalid native meter tierMinimumUnits/.test(normErr.message)) {
              skippedRawRows.push(rawRow);
              continue;
            }
            throw normErr;
          }
        } else {
          meters.push(normalizeMeter(rawRow));
        }
      }
      if (!meters.length) throw new Error("No meter evidence");
      for (const meter of meters) {
        currentTimestamp(evidence.queried_at ?? evidence.pages[0].queried_at, options, filename, errors);
        if (Date.parse(meter.effectiveStartDate) > new Date(options.now ?? Date.now()).getTime())
          throw new Error("Meter effective date is in the future");
        for (const key of [
          "serviceName",
          "armSkuName",
          "armRegionName",
          "productName",
          "skuName",
          "meterName",
          "currencyCode"
        ]) {
          if (Object.hasOwn(evidence.query, key) && evidence.query[key] !== meter[key])
            throw new Error(`Evidence row contradicts query ${key}`);
        }
        if (meter.type !== evidence.query.priceType) throw new Error("Evidence priceType mismatch");
      }
      if (ledgerInfo?.ledger.schema_version !== "pricing-request-ledger-v1")
        throw new Error("Invalid durable request ledger schema");
      const outboundLedgerCount = ledgerInfo.ledger.attempts.filter((a) => a.source !== "cache").length;
      if (outboundLedgerCount + (ledgerInfo.ledger.external_requests_used ?? 0) > maxRequestsFor(ledgerInfo.ledger))
        throw new Error("Collection ledger exceeds the shared pricing budget");
      catalogs.set(filename, {
        meters,
        skippedRawRows,
        evidence,
        ledgerInfo,
        historical: entry.provenance === "historical-import"
      });
    } catch (error) {
      errors.push(`Evidence: ${error.message}`);
    }
  }
  return catalogs;
}
function validateLinkedPricing(estimate, options, errors, quote = false) {
  const request = estimate.request_snapshot;
  if (!request || estimate.request_sha256 !== digestObject(request) || !Array.isArray(request.lines) || !request.lines.length) {
    errors.push("Current normalized request_snapshot and request_sha256 are required");
    return;
  }
  if (request.purpose !== (quote ? "rate-quote" : "monthly-estimate") || ["project_name", "region", "currency"].some((key) => request[key] !== estimate[key]))
    errors.push("Estimate/request identity or purpose mismatch");
  if (!["resource_list", "manifest_path", "candidate_sets"].includes(request.mode))
    errors.push("Invalid original request mode");
  if (request.lines.some(
    (line) => !line || ["name", "service_name", "sku", "region"].some((key) => typeof line[key] !== "string" || !line[key].trim()) || typeof line.quantity !== "number" || !Number.isFinite(line.quantity) || line.quantity <= 0
  ))
    errors.push("Normalized request lines require explicit identity and positive finite quantity");
  const catalogs = loadExactEvidence(
    estimate.evidence,
    { ...options, allowReservation: estimate.schema_version === "cost-estimate-v2.2" },
    errors
  );
  const authority = validateOriginalRequest(estimate, catalogs, options, errors);
  if (estimate.selection_binding_path || estimate.selection_binding_sha256) {
    try {
      if (!estimate.selection_binding_path || !estimate.selection_binding_sha256) {
        throw new Error("selection_binding_path and selection_binding_sha256 must both be present");
      }
      const selSnap = readSnapshot(resolveWorkspacePath(estimate.selection_binding_path, options.cwd));
      if (selSnap.sha256 !== estimate.selection_binding_sha256) {
        throw new Error("Selection binding SHA-256 mismatch");
      }
      const selDoc = JSON.parse(selSnap.bytes);
      if (selDoc?.schema_version !== "pricing-selection-binding-v1" || selDoc?.request_sha256 !== estimate.request_sha256) {
        throw new Error("Selection binding does not match current request_sha256");
      }
    } catch (selErr) {
      errors.push(`Selection binding invalid: ${selErr.message}`);
    }
  }
  const used = /* @__PURE__ */ new Set();
  const seen = /* @__PURE__ */ new Set();
  const aggregateTierGroups = /* @__PURE__ */ new Set();
  let hasNonZeroComponent = false;
  for (const resource of Array.isArray(estimate.resources) ? estimate.resources : []) {
    if (!resource || typeof resource !== "object") {
      errors.push("Missing, duplicate or unrequested pricing resource");
      continue;
    }
    const input = request.lines.find(
      (line) => line.name === resource.name && line.decision_id === resource.decision_id && (line.resource_id ?? null) === (resource.resource_id ?? null) && (line.charge_id ?? null) === (resource.charge_id ?? null)
    );
    if (!input || seen.has(input)) {
      errors.push("Missing, duplicate or unrequested pricing resource");
      continue;
    }
    seen.add(input);
    for (const key of ["service_name", "sku", "region", "quantity", "subscription", "resource_id", "charge_id"]) {
      if ((resource[key] ?? null) !== (input[key] ?? null)) errors.push(`${resource.name}: request ${key} differs`);
    }
    errors.push(...validateBillableDimensions(input, request.purpose));
    const basis = quote ? resource : resource.calculation_basis;
    if (!basis || !quote && basis.request_line_sha256 !== digestObject(input)) {
      errors.push(`${resource.name}: retained calculation basis/request coverage is required`);
      continue;
    }
    if (!quote && ["name", "service_name", "sku", "region", "quantity"].some((key) => basis[key] !== resource[key]))
      errors.push(`${resource.name}: calculation basis differs from resource`);
    if (Array.isArray(basis.components) && basis.components.length > 0 && (Object.hasOwn(basis, "reservation_term") || Object.hasOwn(basis, "ri_breakeven_verified"))) {
      errors.push(`${resource.name}: reservation fields belong on individual components, not parent calculation_basis`);
      continue;
    }
    const components = basis.components?.length ? basis.components : [basis];
    const covered = /* @__PURE__ */ new Set();
    const duplicated = /* @__PURE__ */ new Set();
    for (const component of components) {
      try {
        if (component.confirmed_zero === true) {
          if (quote) throw new Error("confirmed_zero component is not allowed in rate-quote mode");
          if (input.commitment?.type === "reservation" || Object.hasOwn(component, "reservation_term"))
            throw new Error(
              "confirmed_zero component is not allowed for reservation commitments; prepaid commitments remain payable"
            );
          if (component.evidence_ref !== void 0)
            throw new Error("confirmed_zero component must not carry evidence_ref");
          if (component.usage_amount !== 0 || component.retail_price !== void 0 && component.retail_price !== 0)
            throw new Error("confirmed_zero component must have usage_amount === 0 and retail_price === 0");
          const usage2 = Array.isArray(input.usage) ? input.usage : input.usage ? [input.usage] : [];
          const dimension2 = component.usage_dimension;
          let usageIndex2 = component.usage_index;
          if (usageIndex2 !== void 0 && (!Number.isInteger(usageIndex2) || usageIndex2 < 0 || usageIndex2 >= usage2.length))
            throw new Error("Component usage_index does not identify a requested usage entry");
          if (usage2.length > 1 && (!Number.isInteger(usageIndex2) || usageIndex2 < 0 || usageIndex2 >= usage2.length))
            throw new Error("Multiple usage entries require an explicit usage_index for every component");
          if (usage2.length === 1) usageIndex2 = 0;
          const declared2 = usage2[usageIndex2];
          if (!declared2 || declared2.zero_usage_confirmed !== true)
            throw new Error("confirmed_zero component requires declared zero usage with zero_usage_confirmed: true");
          if (dimension2 && declared2.dimension !== dimension2 && !Object.hasOwn(declared2, dimension2))
            throw new Error("Component usage dimension does not identify its requested usage entry");
          const amount2 = declared2.dimension === dimension2 || !dimension2 ? declared2.amount : declared2[dimension2];
          if (amount2 !== 0 || declared2.scope !== component.usage_scope)
            throw new Error("confirmed_zero component contradicts declared usage");
          covered.add(`${usageIndex2}:${Object.hasOwn(declared2, "amount") ? "amount" : dimension2}`);
          computeComponentCost(component, input.quantity);
          continue;
        }
        hasNonZeroComponent = true;
        const ref = component.evidence_ref;
        if (!ref?.evidence_path || !Array.isArray(ref.row_sha256) || !ref.row_sha256.length)
          throw new Error("Component requires evidence_ref {evidence_path,row_sha256:[]}");
        const filename = resolveWorkspacePath(ref.evidence_path, options.cwd);
        const catalog = catalogs.get(filename);
        if (!catalog) throw new Error("Component references undeclared/unverified evidence");
        used.add(filename);
        const selected = ref.row_sha256.map((digest) => {
          const matches = catalog.meters.filter((row) => digestObject(row) === digest);
          if (matches.length !== 1) throw new Error("Selected meter row is absent or ambiguous");
          return matches[0];
        });
        if (new Set(ref.row_sha256).size !== ref.row_sha256.length) throw new Error("Duplicate selected row");
        const identity = (row) => stableJson({
          ...Object.fromEntries(
            METER_FIELDS.filter((key) => !["retailPrice", "tierMinimumUnits"].includes(key)).map((key) => [
              key,
              row[key]
            ])
          ),
          ...row.reservationTerm ? { reservationTerm: row.reservationTerm } : {}
        });
        const first = selected[0];
        if (selected.some((row) => identity(row) !== identity(first)))
          throw new Error("Tier rows have incompatible native identities");
        const usageEntriesEarly = Array.isArray(input.usage) ? input.usage : input.usage ? [input.usage] : [];
        const applicableUsageEarly = usageEntriesEarly[usageEntriesEarly.length === 1 ? 0 : component.usage_index];
        const isCompanionBw = isCompanionBandwidthEgress(input, component, applicableUsageEarly, first);
        const expectedProduct = normalizeStorageProductName(input.product_name, input.service_name);
        if (!isCompanionBw && expectedProduct && expectedProduct !== first.productName)
          throw new Error("Selected native product contradicts request");
        if (!isCompanionBw && input.meter_name && !meterMatchesRequest(input.meter_name, first.meterName))
          throw new Error("Selected native meter contradicts request");
        for (const [field, native] of [
          ["sku_name", "skuName"],
          ["billing_region", "armRegionName"],
          ["native_unit", "unitOfMeasure"]
        ]) {
          if (Object.hasOwn(input, field) && input[field] !== first[native])
            throw new Error(`Selected native ${native} contradicts requested ${field}`);
        }
        const isV22 = estimate.schema_version === "cost-estimate-v2.2";
        const isV22Reservation = isV22 && input.commitment?.type === "reservation";
        const expectedPriceType = isV22Reservation ? "Reservation" : "Consumption";
        const expectedReservationTerm = isV22Reservation ? input.commitment?.term === "3-year" ? "3 Years" : input.commitment?.term === "1-year" ? "1 Year" : null : null;
        if (!isV22Reservation && (Object.hasOwn(component, "reservation_term") || Object.hasOwn(component, "ri_breakeven_verified")))
          throw new Error(
            "Component reservation_term and ri_breakeven_verified are forbidden without a bound v2.2 reservation commitment"
          );
        const isBaseVmComputeProduct = normalizeQueryGroupService(first.serviceName) === "Virtual Machines" && /^Virtual Machines\b/i.test(first.productName) && !/\b(windows|cloud services)\b/i.test(first.productName);
        const isAhbWindows = isV22 && input.license === "ahb-windows";
        if (Object.hasOwn(input, "operating_system")) {
          const osLower = typeof input.operating_system === "string" ? input.operating_system.trim().toLowerCase() : "";
          const osVerified = isAhbWindows ? osLower === "windows" && isBaseVmComputeProduct : osLower === "windows" ? /\bwindows\b/i.test(first.productName) : osLower === "linux" ? /\blinux\b/i.test(first.productName) || isBaseVmComputeProduct : false;
          if (!osVerified)
            throw new Error("Requested operating_system is unverifiable from the selected native product");
        }
        if (!isV22) {
          if (Object.hasOwn(input, "license") || Object.hasOwn(input, "pricing_context") || Object.hasOwn(input, "commitment") && !["on-demand", "pay-as-you-go"].includes(input.commitment?.type))
            throw new Error(
              "Requested licensing/pricing context/commitment is unverifiable from native Consumption evidence"
            );
        } else {
          if (Object.hasOwn(input, "pricing_context"))
            throw new Error("Requested pricing_context is unverifiable from native retail evidence");
          if (Object.hasOwn(input, "license")) {
            if (!["ahb-windows", "sa-passive-dr"].includes(input.license))
              throw new Error("Unsupported v2.2 license mode; use ahb-windows or sa-passive-dr");
            if (input.license === "ahb-windows" && !isBaseVmComputeProduct)
              throw new Error("ahb-windows requires a Virtual Machines base compute meter without Windows surcharge");
          }
          if (Object.hasOwn(input, "commitment")) {
            const cType = input.commitment?.type;
            if (!["on-demand", "pay-as-you-go", "reservation"].includes(cType))
              throw new Error("Unsupported commitment.type");
            if (cType === "reservation") {
              if (!expectedReservationTerm || first.reservationTerm !== expectedReservationTerm || component.reservation_term !== expectedReservationTerm)
                throw new Error("Reservation commitment requires matching 1-year/3-year native reservationTerm");
            }
          }
        }
        const usageEntries = Array.isArray(input.usage) ? input.usage : input.usage ? [input.usage] : [];
        const applicableUsage = usageEntries[usageEntries.length === 1 ? 0 : component.usage_index];
        const companionBandwidth = isCompanionBandwidthEgress(input, component, applicableUsage, first);
        if (!companionBandwidth && Object.hasOwn(input, "redundancy") && ![first.productName, first.skuName, first.armSkuName].some(
          (value) => value.toLowerCase().split(/[^a-z0-9]+/).includes(String(input.redundancy).toLowerCase())
        ))
          throw new Error("Requested redundancy is unverifiable from native identity");
        const explicitSelectionMatch = Boolean(estimate.selection_binding_sha256 && component.selected_meter_identity) && component.selected_meter_identity === identity(first);
        const applicable = catalog.meters.filter(
          (row) => (companionBandwidth ? normalizeQueryGroupService(row.serviceName) === "Bandwidth" : serviceMatchesLine(row, input.service_name) && skuMatchesNative(input.sku, row, input.service_name)) && row.type === expectedPriceType && (!expectedReservationTerm || row.reservationTerm === expectedReservationTerm) && row.unitOfMeasure === first.unitOfMeasure && row.armRegionName === first.armRegionName && (companionBandwidth || !expectedProduct || row.productName === expectedProduct) && (companionBandwidth || meterMatchesRequest(input.meter_name, row.meterName)) && (!applicableUsage?.meter_name || row.meterName === applicableUsage.meter_name) && (!explicitSelectionMatch || identity(row) === component.selected_meter_identity)
        );
        if (new Set(applicable.map(identity)).size > 1)
          throw new Error("Ambiguous native product/meter applicability; request must select exact product/meter");
        const allBands = catalog.meters.filter((row) => identity(row) === identity(first));
        if (allBands.length !== selected.length) throw new Error("All evidenced tier bands must be selected");
        const conflictingSkipped = (catalog.skippedRawRows ?? []).some((rawRow) => {
          if (!rawRow || typeof rawRow !== "object") return false;
          const rowType = rawRow.type ?? rawRow.priceType;
          const rowRegion = rawRow.armRegionName ?? rawRow.region;
          if (rowType !== expectedPriceType || rowRegion !== first.armRegionName) return false;
          const exactSameMeter = rawRow.serviceName === first.serviceName && rawRow.productName === first.productName && rawRow.skuName === first.skuName && rawRow.meterName === first.meterName;
          if (exactSameMeter) return true;
          const potentiallyApplicable = !companionBandwidth && serviceMatchesLine(rawRow, input.service_name) && skuMatchesNative(input.sku, rawRow, input.service_name) && rawRow.unitOfMeasure === first.unitOfMeasure && (!expectedProduct || rawRow.productName === expectedProduct) && meterMatchesRequest(input.meter_name, rawRow.meterName) && (!applicableUsage?.meter_name || rawRow.meterName === applicableUsage.meter_name);
          return potentiallyApplicable;
        });
        if (conflictingSkipped) {
          throw new Error(
            "Selected meter has additional unparsed/missing-tier or potentially applicable rows in MCP evidence; supply exact product/meter selectors or use direct Retail API fallback"
          );
        }
        const duplicateKey = `${identity(first)}|${component.usage_index ?? 0}|${component.usage_dimension ?? "amount"}`;
        if (duplicated.has(duplicateKey)) throw new Error("Duplicate representations would double count a meter");
        duplicated.add(duplicateKey);
        const compUsageAmount = component.usage_amount ?? component.usage?.amount;
        if (!quote && component.usage_scope === "aggregate" && selected.length > 1 && compUsageAmount !== 0) {
          const group = identity(first);
          if (aggregateTierGroups.has(group))
            throw new Error(
              "Aggregate tiered billing group cannot split free bands across components; consolidate usage or prove independent billing scopes"
            );
          aggregateTierGroups.add(group);
        }
        if (!companionBandwidth && (!serviceMatchesLine(first, input.service_name) || !skuMatchesNative(input.sku, first, input.service_name)) || first.currencyCode !== estimate.currency || first.type !== expectedPriceType || component.billing_region !== first.armRegionName || (component.unit_of_measure ?? component.unitOfMeasure) !== first.unitOfMeasure)
          throw new Error("Component native service/SKU/billing region/currency/type/unit mismatch");
        if (component.product_name !== first.productName || component.meter_id !== first.meterId || component.effective_start_date !== first.effectiveStartDate)
          throw new Error("Component native product/meter/effective date mismatch");
        if (first.armRegionName && first.armRegionName !== "Global" && first.armRegionName !== (input.billing_region ?? input.region))
          throw new Error("Billing region does not apply to deployment region");
        if (first.tierMinimumUnits === null) {
          if (selected.length !== 1 || component.tier_bands || component.tier_metadata_status !== "not-applicable-fixed-hourly" || component.retail_price !== first.retailPrice)
            throw new Error("Missing tier metadata is allowed only for a documented single fixed-hourly meter");
        } else if (selected.length > 1 || first.tierMinimumUnits !== 0 || component.tier_bands) {
          if (Object.hasOwn(component, "retail_price"))
            throw new Error("Tiered components cannot also declare a separate flat rate");
          const actual = selected.map(({ tierMinimumUnits, retailPrice }) => ({ tierMinimumUnits, retailPrice })).sort((a, b) => a.tierMinimumUnits - b.tierMinimumUnits);
          const declared2 = [...component.tier_bands ?? []].sort((a, b) => a.tierMinimumUnits - b.tierMinimumUnits);
          if (stableJson(actual) !== stableJson(declared2)) throw new Error("Native tier/rate mismatch");
          if (component.exclude_free_tier_grant === true && (typeof component.free_grant_exclusion_reason !== "string" || !component.free_grant_exclusion_reason.trim())) {
            throw new Error("exclude_free_tier_grant requires a non-empty free_grant_exclusion_reason");
          }
          computeTieredCharge(0, actual, { excludeFreeGrant: component.exclude_free_tier_grant === true });
        } else if (component.retail_price !== first.retailPrice) throw new Error("Native rate mismatch");
        if (quote) {
          if (input.native_unit !== first.unitOfMeasure)
            throw new Error("Quoted native unit differs from request applicability");
          continue;
        }
        const conversion = component.unit_conversion;
        if (!conversion || conversion.native_unit !== first.unitOfMeasure || !conversion.usage_unit || !conversion.reason || component.free_grant_units)
          throw new Error("Explicit labelled native unit conversion required; grants must be evidenced tiers");
        validateNativeConversion(conversion);
        if (component.quantity !== void 0 && component.quantity !== input.quantity)
          throw new Error("Component quantity contradicts request");
        const usage = Array.isArray(input.usage) ? input.usage : input.usage ? [input.usage] : [];
        const dimension = component.usage_dimension;
        let usageIndex = component.usage_index;
        if (usageIndex !== void 0 && (!Number.isInteger(usageIndex) || usageIndex < 0 || usageIndex >= usage.length))
          throw new Error("Component usage_index does not identify a requested usage entry");
        if (usage.length > 1 && (!Number.isInteger(usageIndex) || usageIndex < 0 || usageIndex >= usage.length))
          throw new Error("Multiple usage entries require an explicit usage_index for every component");
        if (usage.length === 1) usageIndex = 0;
        const declared = usage[usageIndex];
        if (declared && dimension && declared.dimension !== dimension && !Object.hasOwn(declared, dimension))
          throw new Error("Component usage dimension does not identify its requested usage entry");
        const amount = declared?.dimension === dimension || !dimension ? declared?.amount : declared?.[dimension];
        if (declared) {
          if (declared.meter_name && declared.meter_name !== first.meterName)
            throw new Error("Usage entry meter applicability contradicts native evidence");
          if (amount !== component.usage_amount || declared.scope !== component.usage_scope || declared.unit && declared.unit !== conversion.usage_unit)
            throw new Error("Calculation usage contradicts request");
          covered.add(`${usageIndex}:${Object.hasOwn(declared, "amount") ? "amount" : dimension}`);
        } else {
          const implicitHourly = serviceRecipe(input) === null && component.usage_amount === (input.hours_per_month ?? HOURS_PER_MONTH) && conversion.usage_unit === "hours" && /^(1\s*\/?\s*)?hours?$/i.test(first.unitOfMeasure) && conversion.units_per_native_unit === 1 && component.usage_scope === "per-instance";
          const implicitMonthly = serviceRecipe(input) === null && input.hours_per_month === void 0 && component.usage_amount === 1 && conversion.usage_unit === "months" && /^(1\s*\/\s*)?months?$/i.test(first.unitOfMeasure) && conversion.units_per_native_unit === 1 && component.usage_scope === "per-instance";
          if (!implicitHourly && !implicitMonthly) throw new Error("Calculation lacks exact request usage coverage");
        }
        const isCapacityUnitHour = conversion.usage_unit === "cu_hours" || dimension === "cu_hours";
        const isHourlyUnit = !isCapacityUnitHour && (conversion.usage_unit === "hours" || /^(1\s*\/?\s*)?hours?$/i.test(first.unitOfMeasure));
        const declaredHours = declared && isHourlyUnit ? amount : void 0;
        if (declaredHours !== void 0 && input.hours_per_month !== void 0 && declaredHours !== input.hours_per_month)
          throw new Error("Requested hours_per_month contradicts declared hourly usage");
        const effectiveHours = declaredHours ?? input.hours_per_month ?? (isHourlyUnit ? component.usage_amount : HOURS_PER_MONTH);
        if (Object.hasOwn(component, "hours_per_month") && component.hours_per_month !== effectiveHours)
          throw new Error("Component hours_per_month contradicts bound request or matched hourly usage");
        if (Object.hasOwn(component, "ri_breakeven_verified") && component.ri_breakeven_verified !== Boolean(input.ri_breakeven_verified))
          throw new Error("Component ri_breakeven_verified contradicts bound request");
        if (isV22Reservation && effectiveHours < HOURS_PER_MONTH && input.ri_breakeven_verified !== true)
          throw new Error(
            "Cold-standby (<730h/mo) resource cannot apply Reservation without bound ri_breakeven_verified"
          );
        computeComponentCost(component, input.quantity);
      } catch (error) {
        errors.push(`${resource.name}: ${error.message}`);
      }
    }
    if (!quote) {
      for (const dimension of serviceRecipe(input) ?? []) {
        const usage = Array.isArray(input.usage) ? input.usage : input.usage ? [input.usage] : [];
        if (!usage.some((entry, index) => covered.has(`${index}:${entry.dimension === dimension ? "amount" : dimension}`)))
          errors.push(`${resource.name}: missing calculation for ${dimension}`);
      }
      const isLogAnalyticsLine = normalizeQueryGroupService(input.service_name) === "Log Analytics";
      const requestedUsage = Array.isArray(input.usage) ? input.usage : input.usage ? [input.usage] : [];
      for (const [index, entry] of requestedUsage.entries()) {
        if (isLogAnalyticsLine && entry.dimension === "retention_days" && typeof entry.amount === "number" && entry.amount <= 31) {
          continue;
        }
        const dimensions = Object.hasOwn(entry, "amount") ? ["amount"] : Object.entries(entry).filter(
          ([key, value]) => typeof value === "number" && key !== "billable_days_per_month" && !(isLogAnalyticsLine && key === "retention_days" && value <= 31)
        ).map(([key]) => key);
        for (const dimension of dimensions)
          if (!covered.has(`${index}:${dimension}`))
            errors.push(`${resource.name}: missing calculation coverage for usage[${index}].${dimension}`);
      }
      if (input.usage && !covered.size) errors.push(`${resource.name}: missing usage calculation coverage`);
      try {
        const calculated = calculateLineCost(basis);
        if (calculated === null || !Number.isFinite(calculated) || calculated !== resource.monthly_cost)
          errors.push(`${resource.name}: monthly cost contradicts deterministic calculation basis`);
      } catch (error) {
        errors.push(`${resource.name}: ${error.message}`);
      }
    }
  }
  if (!catalogs.size && (quote || !Array.isArray(estimate.resources) || estimate.resources.length === 0 || hasNonZeroComponent)) {
    errors.push("Every COMPLETE result requires exact captured evidence");
  }
  if (seen.size !== request.lines.length) errors.push("Incomplete request/resource coverage");
  if (used.size !== catalogs.size) errors.push("Unreferenced pricing evidence");
  const evidenceCalls = [...catalogs.values()].filter((catalog) => !catalog.historical).reduce((sum, { evidence }) => sum + (evidence.source === "mcp" ? 1 : evidence.requests_used), 0);
  if (Number(estimate.mcp_calls_used) + Number(estimate.direct_api_calls_used ?? 0) < evidenceCalls)
    errors.push("Issued request counts contradict captured evidence");
  const historicalScopes = new Set(
    [...catalogs.values()].filter((catalog) => catalog.historical).map(({ ledgerInfo }) => ledgerInfo.path)
  );
  const ledgers = new Map(
    [...catalogs.values()].filter((catalog) => !catalog.historical).map(({ ledgerInfo }) => [ledgerInfo.path, ledgerInfo.ledger])
  );
  if (authority) ledgers.set(authority.ledgerInfo.path, authority.ledgerInfo.ledger);
  const allAttempts = [...ledgers.entries()].flatMap(
    ([filename, ledger]) => historicalScopes.has(filename) ? ledger.attempts.filter(
      (attempt) => !attempt.issued_confirmed || !attempt.request_binding_sha256 || attempt.request_binding_sha256 === authority?.sha256
    ) : ledger.attempts
  );
  const external = [...ledgers.entries()].reduce(
    (sum, [filename, ledger]) => sum + (historicalScopes.has(filename) ? 0 : ledger.external_requests_used ?? 0),
    0
  );
  const mcpIssued = allAttempts.filter((attempt) => attempt.source === "mcp" && attempt.issued_confirmed).length;
  const directIssued = allAttempts.filter((attempt) => attempt.source === "direct" && attempt.issued_confirmed).length;
  const unknown = allAttempts.filter((attempt) => !attempt.issued_confirmed).length;
  if (Number(estimate.mcp_calls_used) < mcpIssued || Number(estimate.direct_api_calls_used ?? 0) < directIssued || Number(estimate.mcp_calls_used) + Number(estimate.direct_api_calls_used ?? 0) !== mcpIssued + directIssued + external)
    errors.push("Published issued-call accounting must match the durable ledger");
  if ((estimate.unknown_request_reservations ?? 0) !== unknown || [...ledgers.values()].some(
    (ledger) => ledger.attempts.filter((a) => a.source !== "cache").length + (ledger.external_requests_used ?? 0) > maxRequestsFor(ledger)
  ))
    errors.push("Unknown reservations and conservative request budget must match the durable ledger");
  if ([...catalogs.values()].some(({ evidence }) => evidence.schema_version === "retail-price-evidence-v1") && typeof estimate.data_source === "string" && !estimate.data_source.includes("direct fallback"))
    errors.push("Direct pricing evidence must identify direct fallback in data_source");
}
function validateRateQuote(quote, options = {}) {
  const errors = [];
  const snapshots = options.snapshots ?? [];
  if (!quote || typeof quote !== "object" || Array.isArray(quote))
    return { ok: false, errors: ["Rate quote must be an object"] };
  if (quote?.schema_version !== "retail-rate-quote-v1" || quote.purpose !== "rate-quote" || !["COMPLETE", "FAILED"].includes(quote.status))
    errors.push("Invalid rate-quote contract");
  if (["monthly_total", "yearly_total", "manifest_writeback"].some((key) => Object.hasOwn(quote ?? {}, key)))
    errors.push("Rate quote cannot carry monthly totals or manifest writeback");
  if (!Array.isArray(quote?.resources) || !Array.isArray(quote?.unresolved_items))
    errors.push("Quote resources/unresolved_items required");
  if (quote?.resources?.some((resource) => Object.hasOwn(resource, "monthly_cost")))
    errors.push("Rate quote resources cannot contain monthly costs");
  if (![quote?.mcp_calls_used, quote?.direct_api_calls_used ?? 0].every(
    (count) => Number.isInteger(count) && count >= 0
  ) || (quote?.mcp_calls_used ?? 0) + (quote?.direct_api_calls_used ?? 0) > maxRequestsFor(quote))
    errors.push("Invalid rate-quote shared request accounting");
  if (!/^[A-Z]{3}$/.test(quote.currency ?? "") || !ALLOWED_DATA_SOURCES.has(quote.data_source))
    errors.push("Quote currency and explicit supported data_source are required");
  if (quote?.status === "COMPLETE") {
    if (quote.unresolved_items?.length) errors.push("COMPLETE quote has unresolved inputs");
    currentTimestamp(quote.queried_at, options, "queried_at", errors);
    try {
      validateLinkedPricing(quote, { cwd: process.cwd(), ...options, snapshots }, errors, true);
    } catch (error) {
      errors.push(`Invalid linked quote evidence: ${error.message}`);
    }
  } else if (!quote?.unresolved_items?.length) errors.push("FAILED quote must identify unresolved items");
  try {
    assertSnapshots(snapshots);
  } catch (error) {
    errors.push(error.message);
  }
  return { ok: !errors.length, errors };
}
function validateEvidenceReferences(estimate, cwd) {
  const errors = [];
  const entries = estimate.retail_api_evidence;
  if (!Array.isArray(entries) || entries.length === 0) return errors;
  for (const [idx, entry] of entries.entries()) {
    const label = `retail_api_evidence[${idx}]`;
    if (!entry || typeof entry !== "object") {
      errors.push(`${label}: must be an object`);
      continue;
    }
    if (typeof entry.evidence_path !== "string" || !entry.evidence_path.trim()) {
      errors.push(`${label}: evidence_path is required`);
      continue;
    }
    if (!Array.isArray(entry.resource_names) || entry.resource_names.length === 0) {
      errors.push(`${label}: resource_names must be a non-empty array`);
    }
    if (!Array.isArray(entry.selected_meters) || entry.selected_meters.length === 0) {
      errors.push(`${label}: selected_meters must be a non-empty array`);
    }
    if (typeof entry.calculation !== "string" || !entry.calculation.trim()) {
      errors.push(`${label}: calculation is required`);
    }
    let evidenceFile = resolveWorkspacePath(entry.evidence_path, cwd);
    if (!fs7.existsSync(evidenceFile)) {
      const pdir = projectDirFromPath(evidenceFile);
      if (isLayoutV2(pdir)) evidenceFile = resolveProjectFile(pdir, entry.evidence_path);
    }
    if (!fs7.existsSync(evidenceFile)) {
      errors.push(`${label}: evidence file does not exist: ${entry.evidence_path}`);
      continue;
    }
    try {
      const payload = JSON.parse(fs7.readFileSync(evidenceFile, "utf8"));
      if (payload.schema_version !== "retail-price-evidence-v1" || !Array.isArray(payload.pages)) {
        errors.push(`${label}: invalid retail-price-evidence-v1 structure in ${entry.evidence_path}`);
        continue;
      }
      const catalogMeterIds = /* @__PURE__ */ new Set();
      for (const page of payload.pages) {
        const digest = createHash3("sha256").update(String(page.raw_response ?? "")).digest("hex");
        if (digest !== page.response_sha256) {
          errors.push(`${label}: SHA-256 mismatch in ${entry.evidence_path}`);
        }
        const parsedPage = JSON.parse(page.raw_response);
        for (const item of parsedPage.Items ?? []) {
          if (item.meterId) catalogMeterIds.add(item.meterId);
        }
      }
      for (const selected of entry.selected_meters ?? []) {
        if (!selected.meterId || !catalogMeterIds.has(selected.meterId)) {
          errors.push(`${label}: selected meterId '${selected.meterId}' not found in ${entry.evidence_path}`);
        }
      }
    } catch (error) {
      errors.push(`${label}: failed to parse evidence file ${entry.evidence_path}: ${error.message}`);
    }
  }
  return errors;
}
function validateEstimate(estimate, options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const errors = [];
  const warnings = [];
  const snapshots = options.snapshots ?? [];
  if (!estimate || typeof estimate !== "object" || Array.isArray(estimate)) {
    return { ok: false, errors: ["Estimate must be a JSON object"], warnings };
  }
  if (estimate.schema_version === "retail-rate-quote-v1" || estimate.purpose === "rate-quote")
    return { ok: false, errors: ["Rate quote is not a monthly estimate"], warnings };
  if (!options.legacyAudit && !["cost-estimate-v2", "cost-estimate-v2.2"].includes(estimate.schema_version))
    errors.push(
      "Authoritative estimates require cost-estimate-v2 or cost-estimate-v2.2; use explicit legacy-audit for historical data"
    );
  if (!options.legacyAudit && estimate.purpose !== "monthly-estimate")
    errors.push("Authoritative monthly estimates require purpose monthly-estimate");
  for (const field of [
    "status",
    "project_name",
    "region",
    "currency",
    "resources",
    "optimization_notes",
    "savings_status",
    "savings_reason",
    "eligible_strategies",
    "data_source",
    "queried_at",
    "confidence",
    "unresolved_items",
    "mcp_calls_used",
    "budget_exceeded"
  ]) {
    if (!Object.hasOwn(estimate, field)) {
      errors.push(`Missing required field: ${field}`);
    }
  }
  if (errors.length > 0) return { ok: false, errors, warnings };
  if (estimate.status !== "COMPLETE" && estimate.status !== "FAILED") {
    errors.push(`status must be 'COMPLETE' or 'FAILED' (never 'PARTIAL'); got '${estimate.status}'`);
  }
  if (!["High", "Medium", "Low"].includes(estimate.confidence)) {
    errors.push(`confidence must be 'High', 'Medium', or 'Low'; got '${estimate.confidence}'`);
  }
  if (estimate.status === "COMPLETE" && estimate.confidence === "Low") {
    errors.push("COMPLETE estimate must never have Low confidence");
  }
  if (!ALLOWED_DATA_SOURCES.has(estimate.data_source)) {
    errors.push(`Unsupported data_source: '${estimate.data_source}'`);
  }
  if (!/^[A-Z]{3}$/.test(estimate.currency ?? "")) {
    errors.push(`Invalid currency: '${estimate.currency}'`);
  }
  if (!Number.isFinite(Date.parse(estimate.queried_at))) {
    errors.push(`queried_at must be a valid ISO-8601 timestamp`);
  }
  if (!options.legacyAudit) currentTimestamp(estimate.queried_at, options, "queried_at", errors);
  const mcpCalls = estimate.mcp_calls_used;
  const directCalls = estimate.direct_api_calls_used ?? 0;
  const maxCeiling = maxRequestsFor(estimate);
  if (!Number.isInteger(mcpCalls) || mcpCalls < 0 || !Number.isInteger(directCalls) || directCalls < 0) {
    errors.push("mcp_calls_used and direct_api_calls_used must be nonnegative integers");
  } else if (mcpCalls + directCalls > maxCeiling) {
    errors.push(`Total requests (${mcpCalls} MCP + ${directCalls} direct) exceed ceiling of ${maxCeiling}`);
  }
  if (!Array.isArray(estimate.resources)) {
    errors.push("resources must be an array");
    return { ok: false, errors, warnings };
  }
  try {
    assessmentPricingContext(estimate, "resource_list", estimate.resources);
  } catch (error) {
    errors.push(error.message);
  }
  let hasUpperBound = false;
  for (const [idx, res] of estimate.resources.entries()) {
    const label = `resources[${idx}] (${res?.name ?? "unnamed"})`;
    if (!res || typeof res !== "object") {
      errors.push(`${label}: must be an object`);
      continue;
    }
    for (const req of ["name", "service_name", "sku", "region", "quantity", "notes"]) {
      if (res[req] === void 0 || res[req] === null || res[req] === "") {
        errors.push(`${label}: missing required field '${req}'`);
      }
    }
    if (!Number.isFinite(Number(res.quantity)) || Number(res.quantity) <= 0) {
      errors.push(`${label}: quantity must be a positive number`);
    }
    if (res.monthly_cost !== null && res.monthly_cost !== void 0) {
      if (!Number.isFinite(Number(res.monthly_cost)) || Number(res.monthly_cost) < 0) {
        errors.push(`${label}: monthly_cost must be a finite nonnegative number or null`);
      }
    } else if (estimate.status === "COMPLETE") {
      errors.push(`${label}: monthly_cost cannot be null when status is COMPLETE`);
    }
    if (res.estimate_kind === "upper_bound" || /\bupper[- ]bound\b/i.test(res.notes ?? "")) {
      hasUpperBound = true;
    }
    if (options.legacyAudit && /closest published (catalog )?meter/i.test(res.notes ?? "")) {
      warnings.push(`${label}: uses 'closest published meter' substitution assumption in notes`);
    }
  }
  if (hasUpperBound && estimate.confidence === "High") {
    errors.push("Estimate containing an upper-bound line cannot report High confidence");
  }
  const isCandidateMode = options.legacyAudit ? Array.isArray(estimate.decisions) && estimate.decisions.length > 0 : estimate.request_snapshot?.mode === "candidate_sets";
  if (estimate.status === "COMPLETE") {
    if (!options.legacyAudit) {
      try {
        validateLinkedPricing(estimate, { cwd, ...options, snapshots }, errors);
      } catch (error) {
        errors.push(`Invalid linked estimate evidence: ${error.message}`);
      }
    }
    if (!Array.isArray(estimate.unresolved_items) || estimate.unresolved_items.length > 0) {
      errors.push("COMPLETE estimate must have an empty unresolved_items[] array");
    }
    if (estimate.budget_exceeded === true) {
      errors.push("COMPLETE estimate cannot have budget_exceeded = true");
    }
    if (isCandidateMode) {
      if (!options.legacyAudit) {
        const requested = /* @__PURE__ */ new Map();
        for (const line of estimate.request_snapshot?.lines ?? []) {
          if (!requested.has(line.decision_id)) requested.set(line.decision_id, []);
          requested.get(line.decision_id).push(line.name);
        }
        const decisions = estimate.decisions ?? [];
        if (!Array.isArray(decisions) || decisions.length !== requested.size || decisions.some(
          (decision) => !decision || !Array.isArray(decision.candidates) || decision.candidates.some((candidate) => !candidate || typeof candidate.label !== "string")
        ) || new Set(decisions.map((decision) => decision.decision_id)).size !== requested.size)
          errors.push("Candidate decisions must exactly cover every requested decision");
        else
          for (const decision of decisions) {
            const names = requested.get(decision.decision_id);
            const labels = decision.candidates?.map((candidate) => candidate.label) ?? [];
            if (!names || stableJson([...names].sort()) !== stableJson([...labels].sort()) || new Set(labels).size !== labels.length)
              errors.push(`decisions[${decision.decision_id}]: exact requested candidate coverage is required`);
          }
      }
      if (Number(estimate.monthly_total) !== 0 || Number(estimate.yearly_total) !== 0) {
        errors.push("candidate_sets mode must report monthly_total = 0 and yearly_total = 0");
      }
      for (const decision of Array.isArray(estimate.decisions) ? estimate.decisions : []) {
        const candidates = Array.isArray(decision?.candidates) ? decision.candidates : [];
        if (!decision || !Array.isArray(decision.candidates)) {
          errors.push("Each decision requires a candidates array");
          continue;
        }
        if (candidates.some((candidate) => !candidate || typeof candidate.label !== "string")) {
          errors.push("Each candidate requires an explicit label");
          continue;
        }
        if (!options.legacyAudit) {
          for (const candidate of candidates) {
            const resource = estimate.resources.find(
              (line) => line.name === candidate.label && line.decision_id === decision.decision_id
            );
            if (!resource || candidate.monthly_cost !== resource.monthly_cost)
              errors.push(`decisions[${decision.decision_id}]: candidate cost lacks verified resource coverage`);
          }
        }
        const completeCandidates = candidates.filter(
          (c) => Number.isFinite(Number(c.monthly_cost)) && c.estimate_kind !== "upper_bound"
        );
        if (completeCandidates.length === 0) {
          errors.push(
            `decisions[${decision.decision_id}]: COMPLETE candidate_sets decision requires resolved candidates`
          );
          continue;
        }
        const sorted = [...completeCandidates].sort((a, b) => {
          const diff = Number(a.monthly_cost) - Number(b.monthly_cost);
          if (Math.abs(diff) > 1e-6) return diff;
          return String(a.label).localeCompare(String(b.label));
        });
        if (decision.winner_label !== sorted[0].label) {
          errors.push(
            `decisions[${decision.decision_id}]: winner_label '${decision.winner_label}' does not match lowest complete candidate '${sorted[0].label}'`
          );
        }
      }
    } else {
      if (!options.legacyAudit && estimate.decisions?.length)
        errors.push("Non-candidate requests cannot publish candidate decisions");
      const sum = round6(estimate.resources.reduce((acc, r) => acc + Number(r.monthly_cost ?? 0), 0));
      const monthly = Number(estimate.monthly_total);
      const yearly = Number(estimate.yearly_total);
      if (!Number.isFinite(monthly) || Math.abs(sum - monthly) > 1e-5) {
        errors.push(`monthly_total (${estimate.monthly_total}) does not equal sum of resources (${sum})`);
      }
      if (!Number.isFinite(yearly) || Math.abs(yearly - monthly * 12) > 1e-4) {
        errors.push(
          `yearly_total (${estimate.yearly_total}) does not equal monthly_total * 12 (${round6(monthly * 12)})`
        );
      }
    }
  } else if (estimate.status === "FAILED") {
    if (!Array.isArray(estimate.unresolved_items) || estimate.unresolved_items.length === 0) {
      errors.push("FAILED estimate must list at least one entry in unresolved_items[]");
    }
    if (!options.legacyAudit && (estimate.monthly_total !== null || estimate.yearly_total !== null))
      errors.push("FAILED estimates cannot publish success-shaped totals; monthly_total/yearly_total must be null");
  }
  if (options.legacyAudit && Array.isArray(estimate.retail_api_evidence) && estimate.retail_api_evidence.length > 0) {
    if (!estimate.data_source.includes("direct fallback")) {
      errors.push("Estimate with retail_api_evidence[] must identify direct fallback in data_source");
    }
    if (options.verifyEvidenceFiles !== false) {
      errors.push(...validateEvidenceReferences(estimate, cwd));
    }
  }
  if (!options.legacyAudit) {
    try {
      assertSnapshots(snapshots);
    } catch (error) {
      errors.push(error.message);
    }
  }
  return { ok: errors.length === 0, errors, warnings };
}
function matchManifestServiceId(resource, serviceIds) {
  if (resource.source_kind === "supplemental") return null;
  if (resource.manifest_service_id && serviceIds.has(resource.manifest_service_id)) {
    return resource.manifest_service_id;
  }
  const name = String(resource.name ?? "");
  if (serviceIds.has(name)) return name;
  for (const id of serviceIds) {
    if (name.startsWith(`${id} (`) || name.startsWith(`${id}-`)) {
      return id;
    }
  }
  return null;
}
function buildCompactSummary(estimate, outputPath, cwd = process.cwd()) {
  const relPath = outputPath.startsWith(`${cwd}${path7.sep}`) ? path7.relative(cwd, outputPath).replaceAll("\\", "/") : outputPath;
  if (estimate.purpose === "rate-quote")
    return [
      `RATE QUOTE ${estimate.status}`,
      `file_path: ${relPath}`,
      `status: ${estimate.status}`,
      `currency: ${estimate.currency}`,
      `resource_count: ${estimate.resources.length}`,
      `unresolved_items: ${estimate.unresolved_items.length}`
    ].join("\n");
  const lines = [
    `COST ESTIMATE ${estimate.status}`,
    `file_path: ${relPath}`,
    `status: ${estimate.status}`,
    `region: ${estimate.region}`,
    `currency: ${estimate.currency}`,
    `monthly_total: ${estimate.monthly_total}`,
    `yearly_total: ${estimate.yearly_total}`,
    `resource_count: ${estimate.resources.length}`,
    `unresolved_items: ${estimate.unresolved_items.length}`,
    `savings_status: ${estimate.savings_status}`,
    `confidence: ${estimate.confidence}`,
    `mcp_calls_used: ${estimate.mcp_calls_used}/${maxRequestsFor(estimate)}`,
    `budget_exceeded: ${Boolean(estimate.budget_exceeded)}`
  ];
  return lines.join("\n");
}
function publishEstimate(options = {}) {
  const resolvedOptions = { ...options };
  if (options.manifestPath) {
    let manifestPath = resolveWorkspacePath(options.manifestPath, options.cwd);
    if (!fs7.existsSync(manifestPath)) {
      const pdir = projectDirFromPath(manifestPath);
      if (isLayoutV2(pdir)) manifestPath = resolveContractPath(pdir, path7.basename(manifestPath));
    }
    resolvedOptions.manifestPath = manifestPath;
  }
  const targets = [resolvedOptions.outputPath, ...resolvedOptions.manifestPath ? [resolvedOptions.manifestPath] : []].map((target) => resolveWorkspacePath(target, options.cwd)).sort();
  const locks = [];
  try {
    for (const target of targets) {
      safePath(target);
      fs7.mkdirSync(path7.dirname(target), { recursive: true });
      const lock = `${target}.pricing-lock`;
      locks.push(acquirePricingLock(lock));
    }
    return publishLocked(resolvedOptions);
  } finally {
    for (const lock of locks.reverse()) releasePricingLock(lock);
  }
}
function recoverPublication(outputPath, draftPath, manifestPath, options) {
  const cwd = options.cwd ?? process.cwd();
  const journalPath = `${outputPath}.publication.json`;
  if (!fs7.existsSync(journalPath)) return null;
  const journal = JSON.parse(readSnapshot(journalPath).bytes);
  const allowed = new Set(manifestPath ? [manifestPath, path7.join(path7.dirname(manifestPath), "sku-manifest.md")] : []);
  if (journal.schema_version !== "pricing-publication-v1" || journal.output_path !== outputPath || !Array.isArray(journal.entries) || journal.entries.some((item) => !allowed.has(item.target)))
    throw new Error("Publication recovery scope differs; preserve the existing journal");
  if (fs7.existsSync(draftPath) && readSnapshot(draftPath).sha256 !== journal.draft_sha256)
    throw new Error("Publication recovery requires the unchanged original draft");
  if (fs7.existsSync(outputPath)) {
    const snapshot = readSnapshot(outputPath);
    if (snapshot.sha256 !== journal.output_sha256 || journal.entries.some((item) => readSnapshot(item.target).sha256 !== item.staged_sha256))
      throw new Error("Interrupted publication conflicts with current files; preserve journal");
    const estimate = JSON.parse(snapshot.bytes);
    const validation = validateEstimate(estimate, { ...options, cwd, legacyAudit: false });
    if (!validation.ok) throw new Error(`Interrupted publication evidence is invalid: ${validation.errors.join("; ")}`);
    fs7.unlinkSync(journalPath);
    return { estimate, summary: buildCompactSummary(estimate, outputPath, cwd) };
  }
  for (const item of journal.entries) {
    const current = fs7.existsSync(item.target) ? readSnapshot(item.target) : null;
    if (current?.sha256 === item.original_sha256 || !current && !item.original_sha256) continue;
    if (current?.sha256 !== item.staged_sha256)
      throw new Error("Interrupted publication target changed externally; preserve journal");
    if (item.original_sha256) {
      const bytes = Buffer.from(item.original_base64, "base64");
      if (sha256(bytes) !== item.original_sha256) throw new Error("Publication recovery backup hash mismatch");
      const rollback = `${item.target}.${randomUUID3()}.rollback`;
      writeExclusive(rollback, bytes);
      renameSyncAtomic(rollback, item.target);
    } else fs7.unlinkSync(item.target);
  }
  fs7.unlinkSync(journalPath);
  return null;
}
function publishLocked(options) {
  const cwd = options.cwd ?? process.cwd();
  const draftPath = resolveWorkspacePath(options.draftPath, cwd);
  const outputPath = resolveWorkspacePath(options.outputPath, cwd);
  let manifestPath = options.manifestPath ? resolveWorkspacePath(options.manifestPath, cwd) : null;
  if (manifestPath && !fs7.existsSync(manifestPath)) {
    const pdir = projectDirFromPath(manifestPath);
    if (isLayoutV2(pdir)) manifestPath = resolveContractPath(pdir, path7.basename(manifestPath));
  }
  const recovered = recoverPublication(outputPath, draftPath, manifestPath, options);
  if (recovered) return recovered;
  assertNotSymlink(draftPath, "draftPath");
  assertNotSymlink(outputPath, "outputPath");
  if (manifestPath) assertNotSymlink(manifestPath, "manifestPath");
  if (!fs7.existsSync(draftPath)) {
    throw new Error(`Draft file does not exist: ${draftPath}`);
  }
  if (fs7.existsSync(outputPath)) {
    const err = new Error(
      `refuse_on_exists: ${outputPath} already exists; preserve evidence and select a new publication path`
    );
    err.code = "REFUSE_ON_EXISTS";
    throw err;
  }
  const draftSnapshot = readSnapshot(draftPath);
  const estimate = JSON.parse(draftSnapshot.bytes);
  const snapshots = [draftSnapshot];
  if (estimate.purpose === "rate-quote") {
    if (manifestPath) throw new Error("Rate quote cannot write a manifest");
    const validation2 = validateRateQuote(estimate, { ...options, cwd, snapshots });
    if (!validation2.ok) throw new Error(`Rate quote validation failed: ${validation2.errors.join("; ")}`);
    assertSnapshots(snapshots);
    writeExclusive(outputPath, `${JSON.stringify(estimate, null, 2)}
`);
    if (readSnapshot(draftPath).sha256 === draftSnapshot.sha256) fs7.unlinkSync(draftPath);
    return { estimate, summary: buildCompactSummary(estimate, outputPath, cwd) };
  }
  const calcErrors = [];
  if (Array.isArray(estimate.resources)) {
    for (const [rIdx, res] of estimate.resources.entries()) {
      const label = res?.name ?? `resources[${rIdx}]`;
      if (!res || typeof res !== "object") {
        calcErrors.push(`${label}: resource entry must be an object`);
        continue;
      }
      if (Array.isArray(res.components) || res.unit_of_measure || res.tier_bands) {
        res.calculation_basis = structuredClone(res);
        if (Array.isArray(res.components) && res.components.length > 0) {
          let lineTotal = 0;
          let lineFailed = false;
          for (const [cIdx, comp] of res.components.entries()) {
            try {
              lineTotal += computeComponentCost(comp, res.quantity ?? 1);
            } catch (err) {
              lineFailed = true;
              calcErrors.push(`${label}.components[${cIdx}]: ${err.message}`);
            }
          }
          if (!lineFailed) res.monthly_cost = round6(lineTotal);
        } else {
          try {
            res.monthly_cost = calculateLineCost(res);
          } catch (err) {
            calcErrors.push(`${label}: ${err.message}`);
          }
        }
        delete res.components;
        delete res.unit_of_measure;
        delete res.tier_bands;
      } else if (res.monthly_cost !== null && res.monthly_cost !== void 0) {
        res.monthly_cost = round6(res.monthly_cost);
      }
    }
  }
  const validResources = Array.isArray(estimate.resources) ? estimate.resources.filter((r) => r && typeof r === "object") : [];
  const isCandidateMode = estimate.request_snapshot?.mode === "candidate_sets";
  if (isCandidateMode) {
    estimate.monthly_total = 0;
    estimate.yearly_total = 0;
  } else if (estimate.status === "COMPLETE") {
    const sum = round6(validResources.reduce((acc, r) => acc + Number(r.monthly_cost ?? 0), 0));
    estimate.monthly_total = sum;
    estimate.yearly_total = round6(sum * 12);
  } else {
    estimate.monthly_total = null;
    estimate.yearly_total = null;
  }
  let manifest = null;
  let manifestSnapshot = null;
  if (manifestPath && estimate.status === "COMPLETE" && calcErrors.length === 0) {
    if (estimate.currency !== "USD") throw new Error("USD manifest writeback requires USD evidence");
    manifestSnapshot = readSnapshot(manifestPath);
    snapshots.push(manifestSnapshot);
    manifest = JSON.parse(manifestSnapshot.bytes);
    const serviceIds = new Set((manifest.services ?? []).map((s) => s.id));
    const totalsByService = /* @__PURE__ */ new Map();
    for (const res of validResources) {
      const matchedId = matchManifestServiceId(res, serviceIds);
      if (!matchedId) continue;
      totalsByService.set(matchedId, round6((totalsByService.get(matchedId) ?? 0) + Number(res.monthly_cost)));
    }
    estimate.manifest_writeback = [...totalsByService.entries()].map(([id, cost]) => ({
      id,
      cost_estimate_monthly_usd: cost,
      cost_estimated_at: estimate.queried_at
    }));
  }
  const validation = validateEstimate(estimate, { ...options, cwd, snapshots, legacyAudit: false });
  const combinedErrors = [...calcErrors, ...validation.ok ? [] : validation.errors];
  if (combinedErrors.length > 0) {
    throw new Error(`Estimate validation failed: ${combinedErrors.join("; ")}`);
  }
  const staged = [];
  const committed = [];
  const journalPath = `${outputPath}.publication.json`;
  let ownsJournal = false;
  let outputCommitted = false;
  const stage = (target, bytes, original = null) => {
    const filename = `${target}.${randomUUID3()}.pending`;
    writeExclusive(filename, bytes);
    const item = { target, filename, bytes, original };
    staged.push(item);
    return item;
  };
  try {
    if (manifest && Array.isArray(estimate.manifest_writeback) && options.manifestWriteback !== false) {
      const writebackMap = new Map(estimate.manifest_writeback.map((w) => [w.id, w]));
      for (const service of manifest.services ?? []) {
        const wb = writebackMap.get(service.id);
        if (wb) {
          service.cost_estimate_monthly_usd = wb.cost_estimate_monthly_usd;
          service.cost_estimated_at = wb.cost_estimated_at;
        }
      }
      const manifestStage = stage(manifestPath, `${JSON.stringify(manifest, null, 2)}
`, manifestSnapshot);
      if (options.renderMarkdown === true) {
        const manifestMdPath = path7.join(path7.dirname(manifestPath), "sku-manifest.md");
        {
          safePath(manifestMdPath);
          const originalMd = fs7.existsSync(manifestMdPath) ? readSnapshot(manifestMdPath) : null;
          if (originalMd) snapshots.push(originalMd);
          const markdownStage = `${manifestMdPath}.${randomUUID3()}.pending`;
          try {
            const renderedText = renderManifest(manifest);
            selfValidate(manifest, renderedText);
            fs7.writeFileSync(markdownStage, renderedText, "utf8");
          } catch (err) {
            if (fs7.existsSync(markdownStage)) fs7.unlinkSync(markdownStage);
            throw new Error(`Manifest Markdown render failed; publication not committed (${err.message})`);
          }
          staged.push({
            target: manifestMdPath,
            filename: markdownStage,
            bytes: readSnapshot(markdownStage).bytes,
            original: originalMd
          });
        }
      }
    }
    assertSnapshots(snapshots);
    const outputBytes = `${JSON.stringify(estimate, null, 2)}
`;
    writeExclusive(
      journalPath,
      `${JSON.stringify(
        {
          schema_version: "pricing-publication-v1",
          output_path: outputPath,
          output_sha256: sha256(outputBytes),
          draft_sha256: draftSnapshot.sha256,
          entries: staged.map((item) => ({
            target: item.target,
            staged_sha256: sha256(item.bytes),
            original_sha256: item.original?.sha256 ?? null,
            original_base64: item.original?.bytes.toString("base64") ?? null
          }))
        },
        null,
        2
      )}
`
    );
    ownsJournal = true;
    for (const item of staged) {
      if (item.original) {
        assertSnapshots([item.original]);
        renameSyncAtomic(item.filename, item.target);
      } else {
        fs7.linkSync(item.filename, item.target);
        fs7.unlinkSync(item.filename);
      }
      committed.push(item);
    }
    assertSnapshots(snapshots.filter((snapshot) => !committed.some((item) => item.target === snapshot.path)));
    writeExclusive(outputPath, outputBytes);
    outputCommitted = true;
    if (readSnapshot(draftPath).sha256 === draftSnapshot.sha256) fs7.unlinkSync(draftPath);
    fs7.unlinkSync(journalPath);
    ownsJournal = false;
  } catch (error) {
    if (outputCommitted) throw error;
    for (const item of committed.reverse()) {
      if (readSnapshot(item.target).sha256 !== sha256(item.bytes)) continue;
      if (item.original) {
        const rollback = `${item.target}.${randomUUID3()}.rollback`;
        writeExclusive(rollback, item.original.bytes);
        renameSyncAtomic(rollback, item.target);
      } else fs7.unlinkSync(item.target);
    }
    if (ownsJournal && !fs7.existsSync(outputPath)) fs7.unlinkSync(journalPath);
    throw error;
  } finally {
    for (const item of staged) if (fs7.existsSync(item.filename)) fs7.unlinkSync(item.filename);
  }
  const summary = buildCompactSummary(estimate, outputPath, cwd);
  return { estimate, summary };
}
function calculateScenarios(estimate, scenarios, options = {}) {
  const { cwd = process.cwd(), now = /* @__PURE__ */ new Date(), ttlDays = 30 } = options;
  const validation = validateEstimate(estimate, {
    ...options,
    cwd,
    verifyEvidenceFiles: true,
    now,
    ttlDays,
    legacyAudit: false
  });
  if (!validation.ok || estimate.status !== "COMPLETE")
    throw new Error(`Current complete evidence required: ${validation.errors.join("; ")}`);
  const queried = Date.parse(estimate.queried_at);
  const age = now.getTime() - queried;
  if (!Number.isFinite(queried) || !Number.isInteger(ttlDays) || ttlDays <= 0 || age < 0 || age > ttlDays * 864e5)
    throw new Error("Scenario meter evidence is stale or future-dated");
  if (!scenarios || typeof scenarios !== "object" || Array.isArray(scenarios) || !Object.keys(scenarios).length)
    throw new Error("Named scenario overrides are required");
  const names = new Set(estimate.resources.map((resource) => resource.name));
  if (names.size !== estimate.resources.length) throw new Error("Scenario resource names must be unique");
  const isV22 = estimate.schema_version === "cost-estimate-v2.2";
  const allowedOverrideKeys = isV22 ? ["quantity", "usage_amount", "hours_per_month", "dimensions", "month1_factor"] : ["quantity", "usage_amount"];
  const results = {};
  for (const [scenario, overrides] of Object.entries(scenarios)) {
    if (!overrides || typeof overrides !== "object" || Array.isArray(overrides))
      throw new Error(`Invalid scenario ${scenario}`);
    if (Object.keys(overrides).some((name) => !names.has(name))) throw new Error("Scenario names an unpriced resource");
    const resources = estimate.resources.map((resource) => {
      const override = overrides[resource.name] ?? {};
      if (Object.keys(override).some((key) => !allowedOverrideKeys.includes(key)))
        throw new Error("Scenario cannot change SKU, meter, price, region or commitment");
      const basis = resource.calculation_basis;
      if (!basis && Object.keys(override).length)
        throw new Error("Scenario recalculation requires retained meter calculation inputs");
      if (basis && (["name", "service_name", "sku", "region", "quantity"].some((key) => basis[key] !== resource[key]) || calculateLineCost(basis) !== resource.monthly_cost))
        throw new Error("Retained calculation basis differs from the verified resource");
      if (!Object.keys(override).length) return { name: resource.name, monthly_cost: resource.monthly_cost };
      const reqLine = estimate.request_snapshot?.lines?.find((l) => l.name === resource.name);
      const isReservedLine = reqLine?.commitment?.type === "reservation" || Boolean(basis?.reservation_term) || Boolean(basis?.components?.some((c) => Boolean(c?.reservation_term)));
      if (isReservedLine && (override.quantity !== void 0 && override.quantity < resource.quantity || override.hours_per_month !== void 0 || override.usage_amount !== void 0)) {
        throw new Error(
          "Prepaid Reservation commitment remains payable; model a separate purchase scenario instead of deallocating reserved lines"
        );
      }
      const line = structuredClone(basis);
      if (override.quantity !== void 0 && line.components?.some((component) => Object.hasOwn(component, "quantity")))
        throw new Error("Component-specific quantities require an explicit pricing request");
      let month1Factor = 1;
      for (const key of Object.keys(override)) {
        if (key === "dimensions") {
          if (!override.dimensions || typeof override.dimensions !== "object" || Array.isArray(override.dimensions))
            throw new Error("Scenario dimensions must be a map of dimension -> finite nonnegative number");
          if (!Array.isArray(line.components))
            throw new Error("Dimension overrides require componentized calculation_basis");
          for (const [dim, val] of Object.entries(override.dimensions)) {
            if (typeof val !== "number" || !Number.isFinite(val) || val < 0)
              throw new Error("Scenario dimension values must be explicit finite nonnegative numbers");
            const matched = line.components.filter((c) => c.usage_dimension === dim);
            if (!matched.length) throw new Error(`Scenario dimension '${dim}' does not match any component`);
            for (const comp of matched) comp.usage_amount = val;
          }
          continue;
        }
        if (key === "month1_factor") {
          const factor = override.month1_factor;
          if (typeof factor !== "number" || !Number.isFinite(factor) || factor < 0 || factor > 1)
            throw new Error("Scenario month1_factor must be between 0 and 1");
          month1Factor = factor;
          continue;
        }
        if (typeof override[key] !== "number" || !Number.isFinite(override[key]) || override[key] < 0 || !isV22 && key === "quantity" && override[key] === 0)
          throw new Error("Scenario quantity/usage must be explicit finite nonnegative numbers");
        if (key === "hours_per_month") {
          if (Array.isArray(line.components)) {
            for (const comp of line.components) {
              comp.hours_per_month = override[key];
              if (comp.unit_conversion?.usage_unit === "hours") comp.usage_amount = override[key];
            }
          } else {
            line.hours_per_month = override[key];
            if (line.unit_conversion?.usage_unit === "hours") line.usage_amount = override[key];
          }
        } else if (key === "usage_amount" && Array.isArray(line.components)) {
          if (line.components.length !== 1)
            throw new Error("Multi-meter usage requires a new explicit pricing request");
          line.components[0].usage_amount = override[key];
        } else line[key] = override[key];
      }
      const monthly2 = round6(calculateLineCost(line, { allowZeroQuantity: isV22 }) * month1Factor);
      if (!Number.isFinite(monthly2)) throw new Error("Scenario calculation is unresolved");
      return { name: resource.name, monthly_cost: monthly2 };
    });
    const monthly = round6(resources.reduce((sum, resource) => sum + resource.monthly_cost, 0));
    results[scenario] = { resources, monthly_total: monthly, yearly_total: round6(monthly * 12) };
  }
  const baselineName = options.baselineScenario;
  if (baselineName && results[baselineName]) {
    const baseMonthly = results[baselineName].monthly_total;
    for (const [scenario, entry] of Object.entries(results)) {
      if (scenario === baselineName) continue;
      entry.savings_vs_baseline = round6(baseMonthly - entry.monthly_total);
      entry.savings_pct = baseMonthly > 0 ? round6((baseMonthly - entry.monthly_total) / baseMonthly * 100) : 0;
    }
  }
  return {
    status: "COMPARISON_ONLY",
    currency: estimate.currency,
    queried_at: estimate.queried_at,
    source_digest: createHash3("sha256").update(JSON.stringify(estimate)).digest("hex"),
    mcp_calls_used: 0,
    direct_api_calls_used: 0,
    scenarios: results
  };
}
function assertQueryAppliesToPreflight(preflight, query) {
  const expectedServices = [...new Set(preflight.normalized.lines.map((line) => normalizeQueryGroupService(line.service_name)))];
  if (!query || typeof query !== "object" || !String(query.serviceName ?? "").trim()) {
    throw new Error(
      `Query must apply to the preflight request: missing canonical 'serviceName' (expected canonical keys: serviceName, armRegionName, currencyCode, priceType; preflight services: ${expectedServices.join(", ")})`
    );
  }
  const queryGroup = normalizeQueryGroupService(query.serviceName);
  const serviceMatches = preflight.normalized.lines.filter((line) => {
    const lineGroup = normalizeQueryGroupService(line.service_name);
    return lineGroup === queryGroup || queryGroup === "Virtual Network" && lineGroup === "NAT Gateway" || queryGroup === "Bandwidth" && hasEgressUsage(line);
  });
  if (serviceMatches.length === 0) {
    throw new Error(
      `Query must apply to the preflight request: serviceName '${query.serviceName}' (group '${queryGroup}') does not match any preflight line (expected one of: ${expectedServices.join(", ")})`
    );
  }
  const regionMatches = serviceMatches.filter(
    (line) => !query.armRegionName || query.armRegionName === (line.billing_region ?? line.region) || query.armRegionName === "Global"
  );
  if (regionMatches.length === 0) {
    const expectedRegions = [...new Set(serviceMatches.map((line) => line.billing_region ?? line.region))];
    throw new Error(
      `Query must apply to the preflight request: armRegionName '${query.armRegionName}' does not match preflight regions (${expectedRegions.join(", ")}) for '${query.serviceName}'`
    );
  }
  const matchingLines = regionMatches.filter((line) => {
    const lineGroup = normalizeQueryGroupService(line.service_name);
    if (query.armSkuName && lineGroup === queryGroup) {
      return query.armSkuName === line.sku || skuMatchesNative(line.sku, { skuName: query.armSkuName, armSkuName: query.armSkuName }, query.serviceName);
    }
    return true;
  });
  if (matchingLines.length === 0) {
    const expectedSkus = [...new Set(regionMatches.map((line) => line.sku))];
    throw new Error(
      `Query must apply to the preflight request: armSkuName '${query.armSkuName}' does not match preflight SKUs (${expectedSkus.join(", ")}) for '${query.serviceName}'`
    );
  }
  if (query.currencyCode !== preflight.normalized.currency) {
    throw new Error(
      `Query must apply to the preflight request: currencyCode '${query.currencyCode ?? ""}' does not match preflight currency '${preflight.normalized.currency}' (use canonical key 'currencyCode')`
    );
  }
  const expectedPriceTypes = new Set(
    matchingLines.map((line) => line.commitment?.type === "reservation" ? "Reservation" : "Consumption")
  );
  if (!["Consumption", "Reservation"].includes(query.priceType) || !expectedPriceTypes.has(query.priceType)) {
    throw new Error(
      `Query must apply to the preflight request: priceType '${query.priceType ?? ""}' is not allowed for '${query.serviceName}' (expected canonical 'priceType': ${[...expectedPriceTypes].join(" or ")})`
    );
  }
}
function executePricingQueryBatch({
  requestPath,
  outputPath,
  items,
  cwd = process.cwd()
}) {
  if (!requestPath || !outputPath) {
    throw new Error("prepare_queries requires requestPath and outputPath");
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("prepare_queries requires a non-empty queries array");
  }
  const resolvedRequest = resolveWorkspacePath(requestPath, cwd);
  const output = resolveWorkspacePath(outputPath, cwd);
  const raw = JSON.parse(readSnapshot(resolvedRequest, void 0, cwd).bytes);
  const preflight = validateCostRequest(raw, { cwd });
  if (!preflight.ok) throw new Error(`Preflight failed: ${preflight.unresolved_items.join("; ")}`);
  if (path7.dirname(output) !== path7.dirname(preflight.normalized.output_path))
    throw new Error("Output must share request evidence directory");
  const normalizedItems = items.map((entry) => {
    if (!entry || typeof entry !== "object") throw new Error("Each batch query entry must be an object");
    const call_id = entry.callId ?? entry.call_id;
    const query = entry.query;
    const query_path = entry.queryPath ?? entry.query_path ?? null;
    const retry_of = entry.retryOf ?? entry.retry_of ?? null;
    if (!query || typeof query !== "object" || Array.isArray(query)) {
      throw new Error(`Batch query '${call_id ?? ""}' requires a query object`);
    }
    assertQueryAppliesToPreflight(preflight, query);
    return { call_id, query, query_path, retry_of };
  });
  const binding = bindCostRequest(raw, { requestPath: resolvedRequest, cwd });
  return prepareQueriesBatch({
    output,
    items: normalizedItems,
    request_binding_path: binding.request_binding_path,
    remaining_requests: preflight.normalized.remaining_requests,
    cwd
  });
}
function executePricingQueryLifecycle({
  mode,
  requestPath,
  queryPath,
  outputPath,
  callId,
  retryOf = void 0,
  nativeCallId = void 0,
  responsePath = void 0,
  eventsDir = void 0,
  cwd = process.cwd()
}) {
  if (!["reserve-query", "issue-query", "capture-response"].includes(mode)) {
    throw new Error(`Unsupported pricing query lifecycle mode: ${mode}`);
  }
  if (!requestPath || !queryPath || !outputPath || !callId) {
    throw new Error("Capture lifecycle requires --request --query --output --call-id");
  }
  const resolvedRequest = resolveWorkspacePath(requestPath, cwd);
  const resolvedQuery = resolveWorkspacePath(queryPath, cwd);
  const output = resolveWorkspacePath(outputPath, cwd);
  const raw = JSON.parse(readSnapshot(resolvedRequest, void 0, cwd).bytes);
  const preflight = validateCostRequest(raw, { cwd });
  if (!preflight.ok) throw new Error(`Preflight failed: ${preflight.unresolved_items.join("; ")}`);
  const query = JSON.parse(readSnapshot(resolvedQuery, void 0, cwd).bytes);
  if (path7.dirname(output) !== path7.dirname(preflight.normalized.output_path))
    throw new Error("Output must share request evidence directory");
  assertQueryAppliesToPreflight(preflight, query);
  const binding = bindCostRequest(raw, { requestPath: resolvedRequest, cwd });
  const reservation = reserveQuery({
    output,
    query,
    call_id: callId,
    request_binding_path: binding.request_binding_path,
    retry_of: retryOf,
    remaining_requests: preflight.normalized.remaining_requests,
    cwd
  });
  if (mode === "reserve-query") return reservation;
  if (mode === "issue-query") {
    return updateAttempt(output, callId, { state: "issued", issued_at: (/* @__PURE__ */ new Date()).toISOString() });
  }
  if (eventsDir) {
    return captureMcpResponseFromEvents({
      output,
      query,
      call_id: callId,
      events_dir: eventsDir,
      native_call_id: nativeCallId ?? null,
      cwd
    });
  }
  if (!responsePath)
    throw new Error("capture-response requires --response actual-response-file or --events-dir events-dir");
  if (!nativeCallId)
    throw new Error("capture-response requires --native-call-id from the actual native invocation");
  return captureMcpResponse({
    output,
    query,
    call_id: callId,
    native_call_id: nativeCallId,
    response_path: resolveWorkspacePath(responsePath, cwd),
    cwd
  });
}
async function main3(argv = process.argv.slice(2)) {
  try {
    const subcommand = argv[0] && !argv[0].startsWith("--") ? argv[0] : null;
    const rawArgs = subcommand ? argv.slice(1) : argv;
    const { values } = parseArgs3({
      args: rawArgs,
      options: {
        preflight: { type: "boolean" },
        publish: { type: "boolean" },
        validate: { type: "boolean" },
        "legacy-audit": { type: "boolean" },
        input: { type: "string" },
        request: { type: "string" },
        draft: { type: "string" },
        output: { type: "string" },
        manifest: { type: "string" },
        query: { type: "string" },
        response: { type: "string" },
        "call-id": { type: "string" },
        "native-call-id": { type: "string" },
        "events-dir": { type: "string" },
        "original-request": { type: "string" },
        "retry-of": { type: "string" },
        overwrite: { type: "boolean" },
        "render-markdown": { type: "boolean" },
        help: { type: "boolean" }
      }
    });
    const mode = subcommand ?? (values.preflight ? "preflight" : values.publish ? "publish" : values.validate ? "validate" : "help");
    if (values.help || mode === "help") {
      console.log(
        "Usage:\n  node tools/scripts/cost-estimate.mjs preflight --request REQUEST.json\n  node tools/scripts/cost-estimate.mjs publish --draft DRAFT.json.tmp --output OUTPUT.json --request ORIGINAL_REQUEST.json [--manifest sku-manifest.json] [--render-markdown]\n  node tools/scripts/cost-estimate.mjs validate --input OUTPUT.json --request ORIGINAL_REQUEST.json\n  node tools/scripts/cost-estimate.mjs validate --input HISTORICAL.json --legacy-audit\n  node tools/scripts/cost-estimate.mjs validate-quote --input QUOTE.json --request ORIGINAL_REQUEST.json\n  node tools/scripts/cost-estimate.mjs scenarios --input ESTIMATE.json --request SCENARIOS.json --original-request ORIGINAL_REQUEST.json\n  node tools/scripts/cost-estimate.mjs reserve-query|issue-query|capture-response --request REQUEST.json --query QUERY.json --output OUTPUT.json --call-id RESERVATION_ID [--response ACTUAL_RESPONSE_FILE --native-call-id ACTUAL_NATIVE_ID | --events-dir EVENTS_DIR [--native-call-id ACTUAL_NATIVE_ID]] [--retry-of PRIOR_ID]"
      );
      return 0;
    }
    if (mode === "validate-quote") {
      if (!values.input) throw new Error("validate-quote requires --input");
      const quote = JSON.parse(readSnapshot(resolveWorkspacePath(values.input)).bytes);
      const result = validateRateQuote(quote, { requestPath: values.request });
      console.log(JSON.stringify(result, null, 2));
      return result.ok ? 0 : 1;
    }
    if (["reserve-query", "issue-query", "capture-response"].includes(mode)) {
      const result = executePricingQueryLifecycle({
        mode,
        requestPath: values.request,
        queryPath: values.query,
        outputPath: values.output,
        callId: values["call-id"],
        retryOf: values["retry-of"],
        nativeCallId: values["native-call-id"],
        responsePath: values.response,
        eventsDir: values["events-dir"],
        cwd: process.cwd()
      });
      console.log(JSON.stringify(result, null, 2));
      return result.status === "FAILED" ? 1 : 0;
    }
    if (mode === "scenarios") {
      if (!values.input || !values.request)
        throw new Error("scenarios requires --input estimate.json --request scenarios.json");
      const estimate = JSON.parse(fs7.readFileSync(resolveWorkspacePath(values.input), "utf8"));
      const scenarios = JSON.parse(fs7.readFileSync(resolveWorkspacePath(values.request), "utf8"));
      console.log(
        JSON.stringify(calculateScenarios(estimate, scenarios, { requestPath: values["original-request"] }), null, 2)
      );
      return 0;
    }
    if (mode === "preflight") {
      const reqArg = values.request ?? values.input;
      if (!reqArg) throw new Error("--request (or --input) is required for preflight");
      const reqPath = resolveWorkspacePath(reqArg);
      const raw = JSON.parse(fs7.readFileSync(reqPath, "utf8"));
      const res = validateCostRequest(raw);
      const binding = res.ok ? bindCostRequest(raw, { requestPath: reqPath }) : null;
      console.log(
        JSON.stringify(
          {
            status: res.ok ? "PREFLIGHT_OK" : "PREFLIGHT_FAILED",
            mode: res.normalized?.mode ?? null,
            purpose: res.normalized?.purpose ?? null,
            request_snapshot: res.normalized ? pricingRequestSnapshot(res.normalized) : null,
            request_sha256: res.normalized ? digestObject(pricingRequestSnapshot(res.normalized)) : null,
            request_binding_path: binding?.request_binding_path ?? null,
            request_binding_sha256: binding?.request_binding_sha256 ?? null,
            line_count: res.normalized?.lines.length ?? 0,
            estimated_query_groups: res.normalized?.estimated_query_groups ?? 0,
            unresolved_items: res.unresolved_items
          },
          null,
          2
        )
      );
      return res.ok ? 0 : 1;
    }
    if (mode === "validate") {
      if (!values.input) throw new Error("--input is required for validate");
      const target = resolveWorkspacePath(values.input);
      const est = JSON.parse(fs7.readFileSync(target, "utf8"));
      const res = validateEstimate(est, { legacyAudit: Boolean(values["legacy-audit"]), requestPath: values.request });
      console.log(JSON.stringify({ ok: res.ok, errors: res.errors, warnings: res.warnings }, null, 2));
      return res.ok ? 0 : 1;
    }
    if (mode === "publish") {
      if (!values.draft || !values.output) {
        throw new Error("--draft and --output are required for publish");
      }
      const { summary } = publishEstimate({
        draftPath: values.draft,
        outputPath: values.output,
        manifestPath: values.manifest ?? null,
        overwrite: Boolean(values.overwrite),
        renderMarkdown: Boolean(values["render-markdown"]),
        requestPath: values.request
      });
      console.log(summary);
      return 0;
    }
    throw new Error(`Unknown subcommand: ${mode}`);
  } catch (error) {
    console.error(`Cost estimate helper FAILED: ${error.message}`);
    return 1;
  }
}
if (isDirectCliInvocation("cost-estimate.mjs", import.meta.url)) {
  process.exit(await main3());
}
export {
  bindCostRequest,
  buildCompactSummary,
  calculateLineCost,
  calculateScenarios,
  captureMcpResponse,
  captureMcpResponseFromEvents,
  captureMcpResponsesBatch,
  comparableLineUsage,
  computeComponentCost,
  executePricingQueryBatch,
  executePricingQueryLifecycle,
  extractPricingResponseFromEvents,
  isContainedTempOffloadFile,
  main3 as main,
  meterMatchesRequest,
  normalizeCostRequest,
  normalizeQueryGroupService,
  normalizeStorageProductName,
  prepareQueriesBatch,
  pricingRequestSnapshot,
  publishEstimate,
  resolveWorkspacePath,
  round6,
  serviceMatchesLine,
  serviceRecipe,
  skuMatchesNative,
  validateCostRequest,
  validateEstimate,
  validateRateQuote
};
