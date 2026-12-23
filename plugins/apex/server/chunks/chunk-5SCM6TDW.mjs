import {
  canonicalJson,
  readJson,
  sha256File
} from "./chunk-BOEGUJB4.mjs";

// tools/scripts/_lib/workspace-containment.mjs
import fs from "node:fs";
import path from "node:path";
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
function normalizeTargetPath(targetPath) {
  if (path.win32.isAbsolute(targetPath) || path.posix.isAbsolute(targetPath)) {
    return targetPath;
  }
  return targetPath.replace(/[\\/]/g, path.sep);
}
function relativeSegments(rootPath, candidatePath) {
  const relative = path.relative(rootPath, candidatePath);
  if (relative === "") return [];
  if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new WorkspaceContainmentError(
      `Path escapes workspace root: ${candidatePath}`,
      "PATH_ESCAPES_WORKSPACE"
    );
  }
  return relative.split(path.sep);
}
function inspectPathSegments(realRoot, segments, targetPath, allowMissing) {
  let cursor = realRoot;
  let realCursor = realRoot;
  const pending = [];
  let missing = false;
  for (const segment of segments) {
    cursor = path.join(cursor, segment);
    if (missing) {
      pending.push(segment);
      continue;
    }
    let metadata;
    try {
      metadata = fs.lstatSync(cursor);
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
    const resolved = fs.realpathSync(cursor);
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
    realPath: missing ? path.resolve(realCursor, ...pending) : realCursor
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
    const rootMetadata = fs.lstatSync(path.resolve(workspaceRoot));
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
    realRoot = fs.realpathSync(path.resolve(workspaceRoot));
  } catch (err) {
    throw new WorkspaceContainmentError(
      `workspaceRoot does not exist or cannot be resolved: ${workspaceRoot} (${err.message})`,
      "MISSING_WORKSPACE_ROOT"
    );
  }
  const lexicalRoot = path.resolve(workspaceRoot);
  const normalizedTarget = normalizeTargetPath(targetPath);
  const isForeignWindowsAbsolute = process.platform !== "win32" && (/^[A-Za-z]:[\\/]/.test(targetPath) || /^\\\\[^\\]/.test(targetPath));
  if (isForeignWindowsAbsolute) {
    throw new WorkspaceContainmentError(
      `Path uses an absolute path outside this platform: ${targetPath}`,
      "PATH_ESCAPES_WORKSPACE"
    );
  }
  const candidate = path.isAbsolute(normalizedTarget) ? path.resolve(normalizedTarget) : path.resolve(realRoot, normalizedTarget);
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
function atomicWriteContainedFile(workspaceRoot, targetPath, data, options = {}) {
  const target = resolveContainedPath(workspaceRoot, targetPath, { allowMissing: true });
  const relative = path.relative(target.realRoot, target.realPath);
  if (relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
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
import fs2 from "node:fs";
import path2 from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { spawnSync as spawnSync2 } from "node:child_process";
var LAYOUT_SUBDIRS = ["assets", "contracts", "reviews", "_meta"];
var KNOWN_SUBDIRS = /* @__PURE__ */ new Set([...LAYOUT_SUBDIRS, "inputs", "pricing", "previews", "scratch"]);
var SEARCH_SUBDIRS = [
  "contracts",
  "reviews",
  "_meta",
  "assets",
  path2.join("_meta", "pricing"),
  path2.join("_meta", "previews"),
  path2.join("_meta", "scratch"),
  path2.join("_meta", "inputs")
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
  const workspace = path2.resolve(root);
  return resolveContainedPath(workspace, path2.join("agent-output", project), {
    allowMissing: true,
    ...options
  });
}
function containedProjectPath(projectDir, relativePath, options = {}) {
  const pdir = projectDirFromPath(projectDir);
  validateProjectIdentifier(path2.basename(pdir));
  const workspace = path2.dirname(path2.dirname(pdir));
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
  const normalized = path2.resolve(fileOrDirPath);
  const parts = normalized.split(path2.sep);
  const aoIdx = parts.lastIndexOf("agent-output");
  if (aoIdx >= 0 && aoIdx + 1 < parts.length) {
    return parts.slice(0, aoIdx + 2).join(path2.sep) || path2.sep;
  }
  let dir = normalized;
  try {
    if (fs2.existsSync(normalized) && fs2.statSync(normalized).isFile()) {
      dir = path2.dirname(normalized);
    } else if (path2.extname(normalized)) {
      dir = path2.dirname(normalized);
    }
  } catch {
    if (path2.extname(normalized)) dir = path2.dirname(normalized);
  }
  while (KNOWN_SUBDIRS.has(path2.basename(dir))) {
    dir = path2.dirname(dir);
  }
  return dir;
}
function isLayoutV2(projectDir) {
  return fs2.existsSync(path2.join(projectDir, "_meta", "00-session-state.json")) || fs2.existsSync(path2.join(projectDir, "contracts")) || fs2.existsSync(path2.join(projectDir, "reviews"));
}
function resolveSessionStatePath(projectDir) {
  const pdir = projectDirFromPath(projectDir);
  const v2 = containedProjectPath(pdir, path2.join("_meta", "00-session-state.json"));
  const v1 = containedProjectPath(pdir, "00-session-state.json");
  if (fs2.existsSync(v2)) return v2;
  if (fs2.existsSync(v1)) return v1;
  return isLayoutV2(pdir) ? v2 : v1;
}
function resolveInSubdir(projectDir, subdir, filename) {
  const pdir = projectDirFromPath(projectDir);
  if (typeof filename !== "string" || filename !== path2.basename(filename) || /[\\/]/.test(filename)) {
    throw new Error("Artifact filename must be a single path segment");
  }
  const name = filename;
  const v2 = path2.join(pdir, subdir, name);
  const v1 = path2.join(pdir, name);
  if (fs2.existsSync(v2)) return containedProjectPath(pdir, path2.join(subdir, name));
  if (fs2.existsSync(v1)) return containedProjectPath(pdir, name);
  return containedProjectPath(pdir, isLayoutV2(pdir) ? path2.join(subdir, name) : name);
}
var POLICY_FILE = /^(?:(?:04-(?:governance-constraints|policy-feasibility)|subscription-[1-9][0-9]*)\.json|assessment-step-(?:[1-9][0-9]*|3_5)\.(?:json|md))$/;
var PRIVATE_PROJECT = PROJECT_IDENTIFIER;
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
        const workspace = fs2.realpathSync(path2.dirname(path2.dirname(pdir)));
        const stateHome = options?.stateHome || process.env.XDG_STATE_HOME || path2.join(os.homedir(), ".local", "state");
        if (!path2.isAbsolute(stateHome)) throw new Error("Private policy state home must be absolute");
        const hash = (value) => crypto.createHash("sha256").update(canonicalJson(value)).digest("hex");
        const directory = path2.join(stateHome, "apex", "policy", hash(workspace), reference);
        const inside = (parent, target2) => {
          const relative = path2.relative(parent, target2);
          return relative === "" || !relative.startsWith(`..${path2.sep}`) && relative !== ".." && !path2.isAbsolute(relative);
        };
        if (inside(workspace, path2.resolve(directory)) || fs2.realpathSync(directory) !== path2.resolve(directory)) {
          throw new Error("Private policy storage must be outside the repository without symlinks");
        }
        const scopeFile = path2.join(directory, "scope.json");
        const privateFile = (file) => {
          const metadata = fs2.lstatSync(file);
          if (!metadata.isFile() || process.platform !== "win32" && (metadata.mode & 63) !== 0) {
            throw new Error("Private policy evidence requires an owner-only regular file");
          }
        };
        privateFile(scopeFile);
        const scope = readJson(scopeFile);
        if (scope.project !== path2.basename(pdir) || scope.workspace !== hash(workspace) || hash(scope) !== record.value.scope_sha256 || scope.authorized !== true || scope.policy_read_scope !== "subscription-and-inherited" || scope.request_id !== record.request_id || scope.owner !== record.owner || JSON.stringify(scope.environments) !== JSON.stringify(record.environments)) {
          throw new Error("Private policy scope is changed or differently authorized");
        }
        const target = path2.join(directory, filename);
        if (fs2.existsSync(target)) privateFile(target);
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
function isPrivatePolicyReference(value) {
  return typeof value === "string" && value.startsWith("apex-private-policy:");
}
function resolvePrivatePolicyReference(root, reference, expectedProject) {
  const match = typeof reference === "string" && PRIVATE_POLICY_REFERENCE.exec(reference);
  if (!match || !PRIVATE_PROJECT.test(match[1]) || expectedProject && match[1] !== expectedProject) {
    throw new Error("Invalid or differently scoped private policy reference");
  }
  const projectDir = path2.join(root, "agent-output", match[1]);
  const context = privatePolicyContext(projectDir, match[3]);
  if (!context || context.reference !== match[2]) {
    throw new Error("Private policy reference does not match the current authorized scope");
  }
  return context.target;
}
function resolveDiscoverScript(root) {
  const pluginRoot = process.env.APEX_PLUGIN_ROOT || process.env.PLUGIN_ROOT;
  const trustedRoots = [
    ...pluginRoot ? [pluginRoot] : [],
    path2.resolve(import.meta.dirname, "../../.."),
    path2.resolve(import.meta.dirname, "../..")
  ];
  for (const configuredRoot of new Set(trustedRoots.map((value) => path2.resolve(value)))) {
    let trustedRoot;
    try {
      trustedRoot = resolveContainedPath(configuredRoot, ".", { allowRoot: true }).realRoot;
    } catch {
      continue;
    }
    const candidates = [
      path2.join(trustedRoot, "server", "python", "discover.py"),
      path2.join(trustedRoot, "skills", "apex-azure-governance-discovery", "scripts", "discover.py"),
      path2.join(
        trustedRoot,
        "plugins",
        "apex",
        "skills",
        "apex-azure-governance-discovery",
        "scripts",
        "discover.py"
      )
    ];
    for (const candidate of candidates) {
      if (fs2.existsSync(candidate)) {
        return { root: trustedRoot, script: resolveContainedPath(trustedRoot, candidate).realPath };
      }
    }
  }
  throw new Error(`Bundled discover.py not found for trusted private-review launch (workspace: ${root})`);
}
function isolatedPythonEnvironment() {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (key.toUpperCase().startsWith("PYTHON")) delete env[key];
  }
  return env;
}
function runPrivateGovernanceValidation({
  root,
  project,
  subscriptionId,
  resourceGroup = null,
  outputPath
}) {
  validateProjectIdentifier(project);
  const canonicalRoot = resolveContainedPath(path2.resolve(root), ".", { allowRoot: true }).realRoot;
  const trusted = resolveDiscoverScript(root);
  const script = trusted.script;
  const python = process.platform === "win32" ? "python" : "python3";
  const launcher = "import runpy,sys; trusted=sys.argv.pop(1); script=sys.argv.pop(1); sys.path.insert(0,trusted); runpy.run_path(script,run_name='__main__')";
  return spawnSync2(
    python,
    [
      "-I",
      "-S",
      "-B",
      "-c",
      launcher,
      path2.dirname(script),
      script,
      "--project",
      project,
      "--subscription",
      subscriptionId,
      ...resourceGroup ? ["--resource-group", resourceGroup] : [],
      "--out",
      outputPath,
      "--validate-only",
      "--retain-rule-evidence"
    ],
    {
      cwd: canonicalRoot,
      env: { ...isolatedPythonEnvironment(), APEX_ROOT: canonicalRoot, APEX_PLUGIN_ROOT: trusted.root },
      encoding: "utf8",
      timeout: 3e4,
      shell: false,
      windowsHide: true
    }
  );
}
function requiredPrivateReviewInputs(root, project, artifactType, artifactPath) {
  if (!["architecture", "cost-estimate", "governance-constraints", "implementation-plan", "iac-code"].includes(
    artifactType
  )) {
    return [];
  }
  if (artifactPath) {
    const relative = path2.relative(path2.join(root, "agent-output"), path2.resolve(root, artifactPath));
    if (!relative.startsWith(`..${path2.sep}`) && !path2.isAbsolute(relative)) {
      const artifactProject = relative.split(path2.sep)[0];
      if (artifactProject !== project) throw new Error("Review project differs from its primary artifact scope");
    }
  }
  validateProjectIdentifier(project);
  const projectDir = resolveProjectDirectory(root, project).realPath;
  const stateFile = resolveSessionStatePath(projectDir);
  if (!fs2.existsSync(stateFile)) return [];
  const state = readJson(stateFile);
  if (!state.decisions?.material_inputs?.azure_read_scope?.value?.scope_ref || state.decisions?.material_inputs?.policy_source?.value?.kind === "assumed-corp") {
    return [];
  }
  const context = privatePolicyContext(projectDir, "04-policy-feasibility.json");
  if (!context) throw new Error("Private policy review scope is no longer current");
  const binding = state.metadata?.policy_feasibility;
  const scopeHash = crypto.createHash("sha256").update(canonicalJson(context.record)).digest("hex");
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
      const envelopeRg = envelope.discovery_metadata?.scope?.resource_group;
      const result = runPrivateGovernanceValidation({
        root,
        project,
        subscriptionId: envelope.subscription_id,
        resourceGroup: typeof envelopeRg === "string" && envelopeRg.trim() ? envelopeRg : null,
        outputPath: file
      });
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
  validateProjectIdentifier(path2.basename(pdir));
  let rel = String(relOrName);
  const aoPrefixMatch = rel.match(/(?:^|[\\/])agent-output[\\/][^\\/]+[\\/](.+)$/);
  if (aoPrefixMatch) {
    const referencedProject = rel.match(/(?:^|[\\/])agent-output[\\/](?<project>[^\\/]+)[\\/]/)?.groups?.project;
    validateProjectIdentifier(referencedProject);
    if (referencedProject !== path2.basename(pdir)) throw new Error("Evidence reference targets a different project");
    rel = aoPrefixMatch[1];
  }
  const direct = containedProjectPath(pdir, rel);
  if (fs2.existsSync(direct)) return direct;
  for (const prefix of [
    containedProjectPath(pdir, path2.join("_meta", "inputs", rel)),
    containedProjectPath(pdir, path2.join("_meta", rel)),
    containedProjectPath(pdir, path2.join("_meta", "scratch", rel)),
    containedProjectPath(pdir, path2.join("_meta", "pricing", rel)),
    containedProjectPath(pdir, path2.join("_meta", "previews", rel))
  ]) {
    if (fs2.existsSync(prefix)) return prefix;
  }
  const name = path2.basename(rel);
  for (const sub of SEARCH_SUBDIRS) {
    const candidate = containedProjectPath(pdir, path2.join(sub, name));
    if (fs2.existsSync(candidate)) return candidate;
  }
  const rootCandidate = containedProjectPath(pdir, name);
  if (fs2.existsSync(rootCandidate)) return rootCandidate;
  return direct;
}
function projectRelativeEvidencePath(projectRoot, reference, workspaceRoot = path2.resolve(import.meta.dirname, "../../..")) {
  if (typeof reference !== "string" || !reference.trim() || reference.includes("\0")) {
    throw new Error("Evidence reference must be a nonempty path string");
  }
  const project = resolveContainedPath(path2.resolve(projectRoot), ".", { allowRoot: true }).realPath;
  let base = reference.startsWith("agent-output/") && path2.basename(path2.dirname(project)) === "agent-output" ? path2.dirname(path2.dirname(project)) : project;
  const workspaceReference = path2.resolve(workspaceRoot, reference);
  const workspaceRelative = path2.relative(project, workspaceReference);
  if (["agent-output/", "tools/", ".github/"].some((prefix) => reference.startsWith(prefix)) && workspaceRelative && workspaceRelative !== ".." && !workspaceRelative.startsWith(`..${path2.sep}`) && !path2.isAbsolute(workspaceRelative)) {
    base = workspaceRoot;
  }
  const target = resolveContainedPath(project, path2.resolve(base, reference)).realPath;
  const relative = path2.relative(project, target);
  if (!relative || relative === ".." || relative.startsWith(`..${path2.sep}`) || path2.isAbsolute(relative)) {
    throw new Error("Evidence must remain project-relative to the approved project root");
  }
  return relative.split(path2.sep).join("/");
}

export {
  resolveContainedPath,
  atomicWriteContainedFile,
  validateProjectIdentifier,
  resolveProjectDirectory,
  projectDirFromPath,
  isLayoutV2,
  resolveSessionStatePath,
  resolveContractPath,
  isPrivatePolicyReference,
  resolvePrivatePolicyReference,
  requiredPrivateReviewInputs,
  resolveProjectFile,
  projectRelativeEvidencePath
};
