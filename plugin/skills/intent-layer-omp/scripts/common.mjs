import { existsSync, readdirSync, readFileSync, lstatSync, realpathSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import path from 'node:path';

export const INTENT_LAYER_PLUGIN_NAME = 'intent-layer-omp';
export const INTENT_LAYER_COMMAND_PREFIX = `/${INTENT_LAYER_PLUGIN_NAME}:`;
export const INTENT_LAYER_WORKFLOW_COMMAND_NAMES = Object.freeze([
  'delegate-task',
  'intent-layer-setup',
  'intent-layer-research',
  'intent-layer-phase',
  'intent-layer-validate-phase-plan',
  'intent-layer-implement',
  'intent-layer-amend',
  'intent-layer-closeout',
  'intent-layer-update-docs',
  'intent-layer-recover',
]);
export const INTENT_LAYER_WORKFLOW_COMMANDS = Object.freeze(
  INTENT_LAYER_WORKFLOW_COMMAND_NAMES.map((name) => `${INTENT_LAYER_COMMAND_PREFIX}${name}`),
);

export const ROOT_CONTEXT_CANDIDATES = Object.freeze([
  '.omp/AGENTS.md',
  '.omp/RULES.md',
  'AGENTS.md',
  '.agents/AGENTS.md',
  '.agent/AGENTS.md',
  'CLAUDE.md',
  '.claude/CLAUDE.md',
  'GEMINI.md',
  '.gemini/GEMINI.md',
  '.github/copilot-instructions.md',
]);

export const DEFAULT_DOCUMENT_OWNERS = Object.freeze([
  'docs/AGENTS.md',
  'docs/CURRENT_TASK.md',
  'docs/DECISIONS.md',
  'docs/PROGRESS.md',
  'docs/ROADMAP.md',
  'docs/RULES.md',
  'docs/SESSION_START.md',
]);

export const SMALL_PROFILE_REQUIRED_OWNERS = Object.freeze([
  'docs/CURRENT_TASK.md',
  'docs/PROGRESS.md',
  'docs/RULES.md',
]);

export const OPTIONAL_DOCUMENT_OWNERS = Object.freeze([
  'docs/DESIGN.md',
  'docs/GLOSSARY.md',
  'docs/SCENARIOS.md',
  'docs/SPEC_INDEX.md',
]);
export const EQUIVALENT_DOCUMENT_OWNERS = Object.freeze([
  ...DEFAULT_DOCUMENT_OWNERS,
  ...OPTIONAL_DOCUMENT_OWNERS,
]);
export const INTENT_LAYER_CONFIG = '.omp/intent-layer.json';
export const KNOWN_CONFIG_KEYS = new Set([
  'profile',
  'documentProfile',
  'specificationRoot',
  'specificationFiles',
  'documentEquivalents',
  'ownerAbsenceWaivers',
  'checklists',
]);
export const DEFAULT_SPECIFICATION_ROOT = 'docs/SPEC.md';
export const KAVASH_MODULAR_PROFILE_MARKER = '<!-- kavash-spec-profile: modular -->';
export const KAVASH_MODULE_REGISTRY_HEADING = 'Specification Module Registry';
export const KAVASH_MODULE_REGISTRY_COLUMNS = Object.freeze([
  'Module ID',
  'Path',
  'Role',
  'Canonical owner',
  'Owns',
  'Depends on',
]);
export const KAVASH_MODULE_ROLES = new Set([
  'foundation',
  'domain',
  'cross-cutting',
  'delivery',
  'traceability',
]);
export const OWNER_ABSENCE_WAIVER_REASON_MIN_LENGTH = 10;
export const OWNER_ABSENCE_WAIVER_REASON_MAX_LENGTH = 240;
export const RECOGNIZED_MANAGED_BLOCKS = Object.freeze([
  Object.freeze({
    kind: 'community-routing',
    start: '<!-- gortex:communities:start -->',
    end: '<!-- gortex:communities:end -->',
  }),
]);

export const DEFAULT_IGNORED_DIRS = new Set([
  '.git',
  '.gortex',
  '.next',
  '.nuxt',
  '.output',
  '.parcel-cache',
  '.svelte-kit',
  '.turbo',
  '.vite',
  '.wxt',
  '.gradle',
  '.idea',
  '.mypy_cache',
  '.pytest_cache',
  '.ruff_cache',
  '.venv',
  '.zig-cache',
  '_build',
  '__pycache__',
  'build',
  'coverage',
  'dist',
  'logs',
  'node_modules',
  'out',
  'target',
  'vendor',
  'zig-out',
]);
export const DEPENDENCY_OWNED_DIRS = new Set(['node_modules', 'vendor']);

export const DEFAULT_IGNORED_FILES = new Set([
  'bun.lock',
  'bun.lockb',
  'Cargo.lock',
  'Gemfile.lock',
  'Package.resolved',
  'composer.lock',
  'gradle.lockfile',
  'mix.lock',
  'poetry.lock',
  'uv.lock',
  'go.sum',
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
]);

export const SOURCE_EXTENSIONS = new Set([
  '.astro',
  '.bash',
  '.c',
  '.cjs',
  '.cpp',
  '.cs',
  '.css',
  '.clj',
  '.cljc',
  '.cljs',
  '.dart',
  '.eex',
  '.ex',
  '.exs',
  '.erl',
  '.fs',
  '.fsx',
  '.gql',
  '.go',
  '.graphql',
  '.h',
  '.hpp',
  '.gd',
  '.gleam',
  '.groovy',
  '.hcl',
  '.hrl',
  '.hs',
  '.html',
  '.java',
  '.js',
  '.json',
  '.jsonc',
  '.jsx',
  '.kt',
  '.mdx',
  '.mjs',
  '.jl',
  '.lua',
  '.m',
  '.mm',
  '.nim',
  '.php',
  '.prisma',
  '.proto',
  '.py',
  '.r',
  '.rkt',
  '.rb',
  '.rs',
  '.scss',
  '.scala',
  '.sh',
  '.sql',
  '.sol',
  '.svelte',
  '.swift',
  '.toml',
  '.tf',
  '.ts',
  '.tsx',
  '.v',
  '.vb',
  '.vue',
  '.yaml',
  '.yml',
  '.zig',
]);

export function toPosix(value) {
  return value.split(path.sep).join('/');
}

export function findProjectRoot(start) {
  let current = path.resolve(start);
  let nearestGitignore;
  while (true) {
    if (existsSync(path.join(current, '.git'))) return current;
    if (!nearestGitignore && existsSync(path.join(current, '.gitignore'))) nearestGitignore = current;
    const parent = path.dirname(current);
    if (parent === current) return nearestGitignore || path.resolve(start);
    current = parent;
  }
}

function globRegex(pattern) {
  const anchored = pattern.startsWith('/');
  let body = pattern.replace(/^\//, '').replace(/\/$/, '');
  const containsSlash = body.includes('/');
  let translated = '';
  for (let index = 0; index < body.length; index += 1) {
    const character = body[index];
    if (character === '*' && body[index + 1] === '*') {
      while (body[index + 1] === '*') index += 1;
      if (body[index + 1] === '/') {
        translated += '(?:.*/)?';
        index += 1;
      } else {
        translated += '.*';
      }
    } else if (character === '*') {
      translated += '[^/]*';
    } else if (character === '?') {
      translated += '[^/]';
    } else if (character === '[') {
      let closing = index + 1;
      if (body[closing] === '!' || body[closing] === '^') closing += 1;
      if (body[closing] === ']') closing += 1;
      while (closing < body.length && body[closing] !== ']') closing += 1;
      if (closing >= body.length) {
        translated += '\\[';
      } else {
        let characterClass = body.slice(index + 1, closing);
        const negated = characterClass.startsWith('!') || characterClass.startsWith('^');
        if (negated) characterClass = characterClass.slice(1);
        characterClass = characterClass.replace(/\\/g, '\\\\');
        translated += `[${negated ? '^' : ''}${characterClass}]`;
        index = closing;
      }
    } else if (character === '\\' && index + 1 < body.length) {
      index += 1;
      translated += body[index].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    } else {
      translated += character.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
  }
  const prefix = anchored || containsSlash ? '^' : '(?:^|/)';
  return new RegExp(`${prefix}${translated}(?:/.*)?$`);
}

export function createDirectoryInventory(readDirectory = directory => readdirSync(directory, { withFileTypes: true })) {
  const cache = new Map();
  return {
    get directoriesRead() { return cache.size; },
    read(directory) {
      const key = path.resolve(directory);
      if (!cache.has(key)) {
        try { cache.set(key, readDirectory(key)); } catch { cache.set(key, []); }
      }
      return cache.get(key);
    },
  };
}

export function readGitignore(projectRoot, scopeRoot = projectRoot, { inventory = createDirectoryInventory() } = {}) {
  const rules = [];
  const ignoreFiles = new Set();
  const resolvedProjectRoot = path.resolve(projectRoot);
  const requestedScope = path.resolve(scopeRoot);
  const resolvedScopeRoot =
    requestedScope === resolvedProjectRoot || requestedScope.startsWith(`${resolvedProjectRoot}${path.sep}`)
      ? requestedScope
      : resolvedProjectRoot;

  const ignoredPaths = new Set();
  const trackedPaths = new Set();
  const trackedDirectories = new Set();
  const gitOptions = { encoding: 'utf8', windowsHide: true, timeout: 30_000, maxBuffer: 32 * 1024 * 1024 };
  const ignored = spawnSync('git', ['-C', resolvedProjectRoot, 'ls-files', '--others', '--ignored', '--exclude-standard', '--directory', '-z'], gitOptions);
  if (ignored.status === 0) {
    for (const item of ignored.stdout.split('\0').filter(Boolean)) ignoredPaths.add(toPosix(item).replace(/^\.\//, ''));
    const tracked = spawnSync('git', ['-C', resolvedProjectRoot, 'ls-files', '--cached', '-z'], gitOptions);
    if (tracked.status === 0) {
      for (const item of tracked.stdout.split('\0').filter(Boolean)) {
        const normalized = toPosix(item);
        trackedPaths.add(normalized);
        const segments = normalized.split('/');
        for (let end = 1; end < segments.length; end += 1) trackedDirectories.add(segments.slice(0, end).join('/'));
      }
      return { rules, ignoredPaths, trackedPaths, trackedDirectories, usedGit: true };
    }
  }

  function discover(directory) {
    for (const entry of inventory.read(directory)) {
      if (entry.name === '.git' || DEPENDENCY_OWNED_DIRS.has(entry.name)) continue;
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) discover(full);
      else if (entry.isFile() && entry.name === '.gitignore') ignoreFiles.add(full);
    }
  }
  let current = resolvedScopeRoot;
  while (true) {
    const candidate = path.join(current, '.gitignore');
    if (existsSync(candidate)) ignoreFiles.add(candidate);
    if (current === resolvedProjectRoot) break;
    const parent = path.dirname(current);
    const parentIsInsideProject =
      parent === resolvedProjectRoot || parent.startsWith(`${resolvedProjectRoot}${path.sep}`);
    if (parent === current || !parentIsInsideProject) break;
    current = parent;
  }
  discover(resolvedScopeRoot);

  const sortedIgnoreFiles = [...ignoreFiles].sort((left, right) => {
    const leftDepth = toPosix(path.relative(resolvedProjectRoot, left)).split('/').length;
    const rightDepth = toPosix(path.relative(resolvedProjectRoot, right)).split('/').length;
    return leftDepth - rightDepth || left.localeCompare(right);
  });
  for (const file of sortedIgnoreFiles) {
    const base = toPosix(path.relative(resolvedProjectRoot, path.dirname(file)));
    try {
      for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || (line.startsWith('#') && !line.startsWith('\\#'))) continue;
        const escapedPrefix = line.startsWith('\\!') || line.startsWith('\\#');
        const negated = !escapedPrefix && line.startsWith('!');
        const raw = escapedPrefix ? line.slice(1) : negated ? line.slice(1) : line;
        if (!raw) continue;
        rules.push({ base: base === '.' ? '' : base, negated, regex: globRegex(raw) });
      }
    } catch {
      // Keep the remaining ignore sources usable.
    }
  }

  return { rules, ignoredPaths, trackedPaths, trackedDirectories, usedGit: false };
}

export function isTrackedPath(relativePath, ignoreContext) {
  const normalized = toPosix(relativePath).replace(/^\.\//, '').replace(/\/$/, '');
  return Boolean(ignoreContext?.trackedPaths?.has(normalized) || ignoreContext?.trackedDirectories?.has(normalized));
}

export function isDependencyOwnedPath(relativePath, ignoreContext) {
  const segments = toPosix(relativePath).split('/');
  return segments.some((segment, index) => DEPENDENCY_OWNED_DIRS.has(segment) &&
    !isTrackedPath(segments.slice(0, index + 1).join('/'), ignoreContext));
}

export function isIgnored(relativePath, options = {}) {
  const normalized = toPosix(relativePath).replace(/^\.\//, '');
  const segments = normalized.split('/');
  const ignoreContext = options.gitignoreRules || { rules: [], ignoredPaths: new Set(), usedGit: false };
  const extraIgnoredDirs = new Set(options.extraIgnoredDirs || []);
  if (segments.some((segment) => segment === '.git' || extraIgnoredDirs.has(segment))) return true;
  if (!isTrackedPath(normalized, ignoreContext) && segments.some((segment) => DEFAULT_IGNORED_DIRS.has(segment))) return true;
  const name = segments.at(-1) || '';
  if (DEFAULT_IGNORED_FILES.has(name)) return true;
  if (/\.(?:min|bundle)(?:\.[a-z0-9]+)?$/i.test(name)) return true;

  let ignored = false;
  const ignoredPaths = ignoreContext.ignoredPaths || new Set();
  if (ignoredPaths.has(normalized) || ignoredPaths.has(`${normalized}/`)) return true;
  let parentEnd = normalized.lastIndexOf('/');
  while (parentEnd > 0) {
    const parent = normalized.slice(0, parentEnd);
    if (ignoredPaths.has(parent) || ignoredPaths.has(`${parent}/`)) return true;
    parentEnd = parent.lastIndexOf('/');
  }

  if (ignoreContext.usedGit) return false;
  for (const rule of ignoreContext.rules || ignoreContext) {
    if (rule.base && normalized !== rule.base && !normalized.startsWith(`${rule.base}/`)) continue;
    const local = rule.base ? normalized.slice(rule.base.length + 1) : normalized;
    if (rule.regex.test(local)) ignored = !rule.negated;
  }
  return ignored;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function stripRecognizedManagedBlocks(content) {
  let result = String(content ?? '');
  for (const block of RECOGNIZED_MANAGED_BLOCKS) {
    result = result.replace(
      new RegExp(`${escapeRegex(block.start)}[\\s\\S]*?${escapeRegex(block.end)}`, 'g'),
      '',
    );
  }
  return result;
}

export const CHANGING_STATUS_PATTERN =
  /(?:current\s+phase\s*:\s*(?!\{)|phase\s+\d+\s+(?:is\s+)?(?:complete|not started|in progress)|last reviewed:\s*\d{4}|active\s+blocker\s*:\s*(?!\{))/i;
export const SPECIFICATION_EXECUTION_HEADING_PATTERN =
  /^#{1,6}\s+(?:Current\s+(?:Execution|Implementation|Project)\s+(?:Tracking|Status)|Implementation\s+Updates(?:\s+Since\b.*)?|Progress\s+(?:Tracking|Updates)|Completed\s+(?:Work|Tasks)|Recent\s+(?:Changes|Implementation))\s*$/gim;
export const HARDCODED_ABSOLUTE_PATH_PATTERN =
  /(?:\b[A-Za-z]:[\\/][^\s`"')]+|(?<![\w/.:~-])\/(?:Users|home|workspace|tmp|opt|var|mnt|usr|etc|srv|root|bin|sbin|lib|lib64)(?:\/[^\s`"')]*|(?=[\s`"')]|$)))/g;
const DUPLICATE_CONTEXT_BACKUP_PATTERN = /(?:^|\/)AGENTS[^/]*(?:copy|backup|old|caveman)[^/]*\.md$/i;

export function containsChangingStatus(content) {
  return CHANGING_STATUS_PATTERN.test(withoutFencedBlocks(content));
}

export function hardcodedAbsolutePaths(content) {
  const paths = [];
  for (const line of String(content ?? '').split(/\r?\n/)) {
    for (const match of line.matchAll(new RegExp(HARDCODED_ABSOLUTE_PATH_PATTERN.source, 'g'))) {
      const value = match[0];
      const before = line.slice(0, match.index);
      // Slash-leading web paths and OMP commands have no filesystem identity by themselves.
      const web = /(?:\b(?:route|url|endpoint|navigate to|visit|GET|POST|PUT|PATCH|DELETE)\s*[:=]?\s*[`"']?|\]\()$/i.test(before);
      const filesystem = /\b(?:read|file|directory|filesystem|clone|path|cd|write to|stored in)\s*[:=]?\s*[`"']?$/i.test(before);
      // A system root standing alone in prose is a filesystem location. It is not one after a
      // placeholder, glob or quote, with route parameters, or on a line about web requests.
      const standalone = /(?:^|[\s`(\[])$/.test(before);
      const request = /[{}*:]/.test(value) ||
        /\b(?:routes?|urls?|uri|endpoints?|api|https?|href|fetch|requests?|navigate|visit|GET|POST|PUT|PATCH|DELETE|HEAD)\b/i.test(before);
      const system = standalone && !request && /^\/(?:etc|var|usr|opt|mnt)\/[^\s/]/.test(value);
      const home = /^\/(?:Users\/[^/]+\/|home\/[^/]+\/)/.test(value);
      if (!value.startsWith('/') || (!web && (filesystem || system || home))) paths.push(value);
    }
  }
  return paths;
}

export function specificationExecutionHeadings(content) {
  const pattern = new RegExp(
    SPECIFICATION_EXECUTION_HEADING_PATTERN.source,
    SPECIFICATION_EXECUTION_HEADING_PATTERN.flags,
  );
  return [...withoutFencedBlocks(content).matchAll(pattern)].map((match) => match[0].trim());
}

export function duplicateContextBackups(relativePaths) {
  return relativePaths.filter((file) => DUPLICATE_CONTEXT_BACKUP_PATTERN.test(file));
}

export function nestedOmpBoundaries(target, options = {}) {
  const root = path.resolve(target);
  const projectRoot = options.projectRoot || findProjectRoot(root);
  const inventory = options.inventory || createDirectoryInventory();
  const ignoreContext = options.gitignoreRules || readGitignore(projectRoot, root, { inventory });
  const boundaries = [];
  function walk(directory) {
    for (const entry of inventory.read(directory)) {
      if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
      const full = path.join(directory, entry.name);
      if (entry.name === '.git' || isDependencyOwnedPath(path.relative(projectRoot, full), ignoreContext)) continue;
      if (entry.name === '.omp') {
        if (full !== path.join(root, '.omp')) {
          let children = [];
          try {
            children = readdirSync(full);
          } catch {
            // An unreadable nested boundary is still operationally unsafe.
          }
          if (children.length > 0) boundaries.push(toPosix(path.relative(root, full)));
        }
        continue;
      }
      walk(full);
    }
  }
  walk(root);
  return boundaries;
}

function expandHomePath(value, home) {
  if (value === '~') return home;
  if (value.startsWith(`~${path.sep}`) || value.startsWith('~/') || value.startsWith('~\\')) {
    return path.join(home, value.slice(2));
  }
  return value;
}

function isValidOmpProfileName(profile) {
  // Mirrors OMP v18.1.18 packages/utils/src/dirs.ts normalizeProfileName.
  return /^[a-z0-9][a-z0-9._-]{0,63}$/.test(profile) && !profile.endsWith('.') &&
    !/^(?:CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])(?:\..*)?$/i.test(profile);
}

export function activeOmpAgentDirectory(environment = process.env, home = homedir()) {
  const configRoot = path.join(home, environment.PI_CONFIG_DIR || '.omp');
  const warnings = [];
  const profile = (environment.OMP_PROFILE !== undefined ? environment.OMP_PROFILE : environment.PI_PROFILE)?.trim();
  if (profile && profile !== 'default') {
    if (!isValidOmpProfileName(profile)) {
      warnings.push(`Invalid OMP profile: ${JSON.stringify(profile)}; using default-profile directory resolution. Correct OMP_PROFILE/PI_PROFILE and rerun to verify active-user rule checks.`);
    } else {
      return { directory: path.join(configRoot, 'profiles', profile, 'agent'), source: 'profile', warnings };
    }
  }
  const configured = environment.PI_CODING_AGENT_DIR;
  const legacyProfile = environment.PI_PROFILE?.trim();
  const inheritedProfileDirectory = legacyProfile && legacyProfile !== 'default' && isValidOmpProfileName(legacyProfile) &&
    configured === path.join(configRoot, 'profiles', legacyProfile, 'agent');
  if (configured && !inheritedProfileDirectory) {
    return { directory: path.resolve(expandHomePath(configured, home)), source: 'PI_CODING_AGENT_DIR', warnings };
  }
  return { directory: path.join(configRoot, 'agent'), source: 'default', warnings };
}

export function parseRepositoryArguments(argv, scriptName, { allowDepth = false } = {}) {
  const usage = `Usage: node ${scriptName} [repository-path]${allowDepth ? ' [depth]' : ''}`;
  const positional = [];
  for (const argument of argv) {
    if (argument === '-h' || argument === '--help') {
      console.log(usage);
      process.exit(0);
    }
    if (argument.startsWith('-') || positional.length >= (allowDepth ? 2 : 1)) {
      console.error(`Unexpected argument: ${argument}\n${usage}`);
      process.exit(2);
    }
    positional.push(argument);
  }
  const depth = Number(positional[1] ?? 3);
  if (allowDepth && (!Number.isInteger(depth) || depth < 0)) {
    console.error(`Depth must be a non-negative integer: ${positional[1]}`);
    process.exit(2);
  }
  return { target: path.resolve(positional[0] || '.'), depth };
}

function nonEmptyFile(file) {
  try {
    return statSync(file).isFile() && readFileSync(file, 'utf8').trim().length > 0;
  } catch {
    return false;
  }
}

export function ompRuleShadowing(target, options = {}) {
  const activeAgent = options.activeAgent || activeOmpAgentDirectory(options.environment, options.home);
  const findings = [];
  // Supported OMP baseline: 18.1.18. Sticky identity is scope-specific;
  // ordinary rules are keyed by extensionless basename, not RULES.md.
  for (const [name, sticky] of [
    ['RULES@project', path.join(target, '.omp', 'RULES.md')],
    ['RULES', path.join(activeAgent.directory, 'RULES.md')],
  ]) {
    if (!nonEmptyFile(sticky)) continue;
    for (const dir of [path.join(target, '.omp', 'rules'), path.join(activeAgent.directory, 'rules')]) {
      for (const extension of ['md', 'mdc']) {
        const candidate = path.join(dir, `${name}.${extension}`);
        if (!nonEmptyFile(candidate)) continue;
        const content = readFileSync(candidate, 'utf8');
        const frontmatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || '';
        if (/^enabled:[ \t]*false[ \t]*$/mi.test(frontmatter)) continue;
        findings.push(`Regular rule \`${toPosix(candidate)}\` can shadow sticky rule \`${toPosix(sticky)}\` (identity ${name}); verify effective OMP discovery before reconciliation.`);
      }
    }
  }
  return { ...activeAgent, warnings: activeAgent.warnings || [], findings };
}

function hasCurrentProgress(content) {
  const visible = withoutFencedBlocks(content).replace(/<!--[\s\S]*?(?:-->|$)/g, '');
  const meaningful = value => /[\p{L}\p{N}]/u.test(value) && !/^(?:\{[^}]*\}|tbd|pending|\[ \])$/i.test(value.trim());
  let sectionLevel = 0;
  for (const line of visible.split('\n')) {
    const text = line.trim().replace(/^(?:[-*+]\s+|\d+[.)]\s+)/, '').replace(/\*\*|__/g, '');
    if (!text) continue;
    const heading = text.match(/^(#{1,6})\s+(.+?)(?:\s+#+)?$/);
    const body = heading ? heading[2] : text;
    const label = body.match(/^Current (?:phase|focus|status)(?:\s*:\s*(.*))?$/i);
    if (label && meaningful(label[1] || '')) return true;
    if (heading) {
      const level = heading[1].length;
      if (level <= sectionLevel) sectionLevel = 0;
      if (label && !sectionLevel) sectionLevel = level;
      continue;
    }
    const row = body.match(/^\|?\s*Current (?:phase|focus|status)\s*:?\s*\|\s*([^|]*)/i);
    if (row) {
      if (meaningful(row[1])) return true;
      continue;
    }
    if (sectionLevel && !label && meaningful(body)) return true;
  }
  return false;
}

export function progressOwnerIssues(target, config) {
  const owner = resolvedDocumentOwner('docs/PROGRESS.md', config);
  const progress = path.join(target, owner);
  if (nonEmptyFile(progress) && !hasCurrentProgress(readFileSync(progress, 'utf8'))) {
    return ['Progress owner needs a nonempty Current phase, Current focus, or Current status field, table row or heading in ' + owner];
  }
  return [];
}

export function requiredSurfaceIssues(target, config, includeOwners = true) {
  const issues = [];
  const owners = ['.omp/AGENTS.md', '.omp/RULES.md',
    ...(includeOwners ? requiredDocumentOwners(config).map((owner) => resolvedDocumentOwner(owner, config)) : [])];
  for (const owner of owners) {
    if (!nonEmptyFile(path.join(target, owner))) issues.push(`Missing, unreadable, or empty required surface: ${owner}`);
  }
  const checkpoint = path.join(target, resolvedDocumentOwner('docs/CURRENT_TASK.md', config));
  if (nonEmptyFile(checkpoint)) {
    const content = withoutFencedBlocks(readFileSync(checkpoint, 'utf8'));
    const statuses = [...content.matchAll(/^Status:[ \t]*(.*)$/gm)];
    if (statuses.length !== 1 || !/^(idle|active)$/i.test(statuses[0][1].trim())) {
      issues.push('Checkpoint must contain exactly one Status: idle or Status: active field.');
    } else if (statuses[0][1].trim().toLowerCase() === 'active') {
      for (const field of ['Phase', 'Work package', 'Current step', 'Goal', 'Scope and non-goals', 'Working files', 'Decisions made', 'Validation completed', 'Blockers', 'Next exact action']) {
        const fields = content.split(/\r?\n/).filter((line) => line.startsWith(`${field}:`));
        if (fields.length !== 1 || !fields[0].slice(field.length + 1).trim()) issues.push(`Active checkpoint needs one nonempty ${field} field; use none when appropriate.`);
      }
    }
  }
  issues.push(...progressOwnerIssues(target, config));
  return issues;
}

export function managedBlockMarkerState(content) {
  const text = String(content ?? '');
  const blocks = RECOGNIZED_MANAGED_BLOCKS.map((block) => {
    const starts = text.split(block.start).length - 1;
    const ends = text.split(block.end).length - 1;
    const ordered = starts === 0 || text.indexOf(block.start) < text.indexOf(block.end);
    return { kind: block.kind, starts, ends, valid: starts === ends && starts <= 1 && ordered };
  });
  return { blocks, valid: blocks.every((block) => block.valid) };
}

export function normalizeRepositoryRelativePath(value) {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const normalized = value.trim().replace(/\\/g, '/').replace(/^\.\//, '');
  if (
    !normalized ||
    normalized === '.' ||
    normalized.startsWith('/') ||
    /^[A-Za-z]:\//.test(normalized) ||
    normalized.split('/').includes('..')
  ) {
    return undefined;
  }
  return path.posix.normalize(normalized);
}

export function loadIntentLayerConfig(target) {
  const configPath = path.join(target, INTENT_LAYER_CONFIG);
  const result = {
    documentProfile: 'full',
    profile: 'full',
    specificationRoot: DEFAULT_SPECIFICATION_ROOT,
    specificationRootConfigured: false,
    specificationFiles: [],
    documentEquivalents: {},
    checklists: [],
    ownerAbsenceWaivers: {},
    configPath,
    warnings: [],
  };
  if (!existsSync(configPath)) return result;
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(configPath, 'utf8'));
  } catch (error) {
    result.warnings.push(`Cannot parse ${INTENT_LAYER_CONFIG}: ${error instanceof Error ? error.message : String(error)}`);
    return result;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    result.warnings.push(`${INTENT_LAYER_CONFIG} must contain a JSON object.`);
    return result;
  }
  for (const key of Object.keys(parsed)) {
    if (!KNOWN_CONFIG_KEYS.has(key)) {
      result.warnings.push(
        `${INTENT_LAYER_CONFIG} contains unknown key "${key}". Known keys: ${[...KNOWN_CONFIG_KEYS].join(', ')}.`,
      );
    }
  }
  const legacyProfileValid = parsed.profile === 'full' || parsed.profile === 'small';
  const documentProfileValid = parsed.documentProfile === 'full' || parsed.documentProfile === 'small';
  if (parsed.profile !== undefined && !legacyProfileValid) {
    result.warnings.push(`${INTENT_LAYER_CONFIG} profile must be "full" or "small".`);
  }
  if (parsed.documentProfile !== undefined && !documentProfileValid) {
    result.warnings.push(`${INTENT_LAYER_CONFIG} documentProfile must be "full" or "small".`);
  }
  if (legacyProfileValid && documentProfileValid && parsed.profile !== parsed.documentProfile) {
    result.warnings.push(
      `${INTENT_LAYER_CONFIG} profile and documentProfile conflict; use documentProfile and keep any legacy profile value identical.`,
    );
  }
  if (documentProfileValid) result.documentProfile = parsed.documentProfile;
  else if (legacyProfileValid) result.documentProfile = parsed.profile;
  result.profile = result.documentProfile;

  if (parsed.specificationRoot !== undefined) {
    result.specificationRootConfigured = true;
    const normalized = normalizeRepositoryRelativePath(parsed.specificationRoot);
    if (!normalized || !/\.md$/i.test(normalized)) {
      result.warnings.push(
        `${INTENT_LAYER_CONFIG} specificationRoot must be a repository-relative Markdown path that does not traverse outside the repository.`,
      );
    } else {
      result.specificationRoot = normalized;
    }
  }

  if (parsed.specificationFiles !== undefined) {
    if (!Array.isArray(parsed.specificationFiles)) result.warnings.push('specificationFiles must be an array of additional repository-relative Markdown paths.');
    else for (const entry of parsed.specificationFiles) {
      const file = normalizeRepositoryRelativePath(entry);
      if (!file || file !== entry || /[:#\u0000-\u001f]/.test(file) || !/\.md$/i.test(file) ||
          file === result.specificationRoot || result.specificationFiles.includes(file)) {
        result.warnings.push('Invalid or duplicate specificationFiles path: ' + String(entry));
      } else result.specificationFiles.push(file);
    }
  }

  if (parsed.checklists !== undefined) {
    if (!Array.isArray(parsed.checklists)) result.warnings.push('checklists must be an array of repository-relative Markdown paths.');
    else for (const entry of parsed.checklists) {
      const file = normalizeRepositoryRelativePath(entry);
      if (!file || !/\.md$/i.test(file)) result.warnings.push(`Invalid delivery checklist path: ${entry}`);
      else if (!result.checklists.includes(file)) result.checklists.push(file);
    }
  }

  if (parsed.documentEquivalents !== undefined) {
    if (!parsed.documentEquivalents || typeof parsed.documentEquivalents !== 'object' || Array.isArray(parsed.documentEquivalents)) {
      result.warnings.push(`${INTENT_LAYER_CONFIG} documentEquivalents must be an object.`);
    } else {
      for (const [owner, replacement] of Object.entries(parsed.documentEquivalents)) {
        if (!EQUIVALENT_DOCUMENT_OWNERS.includes(owner)) {
          result.warnings.push(`Unknown document owner in ${INTENT_LAYER_CONFIG}: ${owner}`);
        } else if (typeof replacement !== 'string' || !replacement.trim()) {
          result.warnings.push(`Equivalent owner for ${owner} must be a non-empty relative path.`);
        } else if (!normalizeRepositoryRelativePath(replacement)) {
          result.warnings.push(`Equivalent owner for ${owner} must stay inside the repository: ${replacement}`);
        } else {
          result.documentEquivalents[owner] = normalizeRepositoryRelativePath(replacement);
        }
      }
    }
  }

  if (parsed.ownerAbsenceWaivers !== undefined) {
    if (
      !parsed.ownerAbsenceWaivers ||
      typeof parsed.ownerAbsenceWaivers !== 'object' ||
      Array.isArray(parsed.ownerAbsenceWaivers)
    ) {
      result.warnings.push(`${INTENT_LAYER_CONFIG} ownerAbsenceWaivers must be an object.`);
    } else {
      for (const [owner, rawReason] of Object.entries(parsed.ownerAbsenceWaivers)) {
        const reason = typeof rawReason === 'string' ? rawReason.trim() : '';
        if (!DEFAULT_DOCUMENT_OWNERS.includes(owner)) {
          result.warnings.push(`Unknown default document owner in ${INTENT_LAYER_CONFIG} ownerAbsenceWaivers: ${owner}`);
        } else if (SMALL_PROFILE_REQUIRED_OWNERS.includes(owner)) {
          result.warnings.push(`Core document owner cannot be waived: ${owner}`);
        } else if (Object.hasOwn(result.documentEquivalents, owner)) {
          result.warnings.push(`Document owner cannot have both an equivalent and an absence waiver: ${owner}`);
        } else if (
          reason.length < OWNER_ABSENCE_WAIVER_REASON_MIN_LENGTH ||
          reason.length > OWNER_ABSENCE_WAIVER_REASON_MAX_LENGTH
        ) {
          result.warnings.push(
            `Absence waiver reason for ${owner} must be ${OWNER_ABSENCE_WAIVER_REASON_MIN_LENGTH}-${OWNER_ABSENCE_WAIVER_REASON_MAX_LENGTH} characters.`,
          );
        } else {
          result.ownerAbsenceWaivers[owner] = reason;
          if (existsSync(path.join(target, owner))) {
            result.warnings.push(`Stale absence waiver: ${owner} now exists; remove its ownerAbsenceWaivers entry.`);
          }
        }
      }
    }
  }
  if (result.documentProfile === 'small' && Object.keys(result.ownerAbsenceWaivers).length > 0) {
    result.warnings.push(
      `${INTENT_LAYER_CONFIG} ownerAbsenceWaivers are only valid with the full document profile; the small document profile already makes non-core owners conditional.`,
    );
  }
  return result;
}

export function requiredDocumentOwners(config) {
  if (config.documentProfile === 'small') return SMALL_PROFILE_REQUIRED_OWNERS;
  return DEFAULT_DOCUMENT_OWNERS.filter((owner) => !Object.hasOwn(config.ownerAbsenceWaivers, owner));
}

export function resolvedDocumentOwner(owner, config) {
  return config.documentEquivalents[owner] || owner;
}

// Resolve existing ancestors for new destinations, including directory aliases.
function ownerDestination(root, name) {
  let file = path.resolve(root, name);
  const tail = [];
  while (!lstatSync(file, { throwIfNoEntry: false })) {
    tail.unshift(path.basename(file));
    file = path.dirname(file);
  }
  const physical = path.join(realpathSync(file), ...tail);
  const relative = path.relative(realpathSync(root), physical);
  if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error('outside repository or repository root');
  }
  if (tail.length === 0) {
    const info = statSync(physical, { bigint: true });
    if (!info.isFile()) throw new Error('expected a file');
    if (info.ino) return { physical, identity: `inode:${info.dev}:${info.ino}`, multipleLinks: info.nlink > 1n };
  }
  return { physical, identity: process.platform === 'win32' ? physical.toLowerCase() : physical };
}

function deliveryDocument(root, file, role, extraNames) {
  const relative = toPosix(path.relative(root, file));
  if (/^(?:README|CONTRIBUTING|LICENSE|CHANGELOG|SECURITY|NOTICE|CODE_OF_CONDUCT)\.md$/i.test(relative) || /(?:^|\/)(?:\.cursor\/rules|\.github\/instructions|\.windsurf\/rules)\//i.test(relative)) return false;
  if (extraNames.has(path.basename(file).toLowerCase()) && !(relative === role && ['docs/AGENTS.md', 'docs/RULES.md'].includes(role))) return false;
  if (!/\.md$/i.test(relative) || /(?:^|\/)(?:\.git|\.omp|\.agents?|\.codex|\.claude|commands|node_modules|vendor)\//i.test(relative)) return false;
  const basename = path.basename(file).toLowerCase();
  if (basename === 'agents.md') {
    return role === 'docs/AGENTS.md' && /(?:^|\/)(?:docs?|documentation)\/AGENTS\.md$/i.test(relative);
  }
  if (basename === 'rules.md') return role === 'docs/RULES.md';
  return !['skill.md', 'claude.md', 'gemini.md', 'copilot-instructions.md'].includes(basename);
}

export function ownerPathIssues(root, config, specification, checklist, { contextFiles = [], contextNames = [] } = {}) {
  const extraNames = new Set(contextNames.map(name => name.toLowerCase()));
  const protectedFiles = new Set();
  for (const name of contextFiles) {
    const full = path.resolve(root, name);
    protectedFiles.add(process.platform === 'win32' ? full.toLowerCase() : full);
    if (existsSync(full)) {
      const actual = realpathSync(full);
      protectedFiles.add(process.platform === 'win32' ? actual.toLowerCase() : actual);
    }
  }
  const issues = [];
  const seen = new Map();
  const rootGuides = new Set(ROOT_CONTEXT_CANDIDATES.filter(name => name !== '.omp/RULES.md'));
  const owners = [...new Set([config.specificationRoot, ...(config.specificationFiles || []), ...specification.declaredFiles])].map(name => ['specification ' + name, name]);
  for (const name of [INTENT_LAYER_CONFIG, ...ROOT_CONTEXT_CANDIDATES]) owners.push([name, name]);
  const checklists = new Set((config.checklists || []).map(name => path.resolve(root, name)));
  if (checklist) checklists.add(path.resolve(root, checklist));
  for (const file of checklists) owners.push(['delivery checklist', file]);
  for (const role of EQUIVALENT_DOCUMENT_OWNERS) {
    const destination = resolvedDocumentOwner(role, config);
    if (isDeliveryChecklist(destination)) issues.push(`Owner path collision: ${role} maps to a delivery checklist (${destination}).`);
    owners.push([role, destination]);
  }
  for (const [role, name] of owners) {
    try {
      const { physical, identity, multipleLinks } = ownerDestination(root, name);
      if (role === 'delivery checklist' || EQUIVALENT_DOCUMENT_OWNERS.includes(role)) {
        if (role === 'docs/CURRENT_TASK.md' && existsSync(physical)) {
          const text = withoutFencedBlocks(readFileSync(physical, 'utf8')).trim();
          const statuses = [...text.matchAll(/^Status:[ \t]*(.*)$/gim)];
          if (text && (statuses.length !== 1 || !/^(active|idle)$/i.test(statuses[0][1].trim()) ||
              !(/^# .*\b(?:current task|checkpoint|active task)\b/im.test(text) ||
                (/^Next exact action:/im.test(text) && /^Working files:/im.test(text))))) {
            throw new Error('expected a dedicated active or idle checkpoint; preserve unrelated content');
          }
        }
        const dedicatedGuide = ['docs/AGENTS.md', 'docs/RULES.md'].includes(role) &&
          toPosix(path.relative(realpathSync(root), physical)) === role && name === role;
        if (multipleLinks || (!dedicatedGuide && protectedFiles.has(process.platform === 'win32' ? physical.toLowerCase() : physical)) ||
            !deliveryDocument(root, path.resolve(root, name), role, extraNames) ||
            !deliveryDocument(realpathSync(root), physical, role, extraNames)) {
          throw new Error('expected a dedicated Markdown document outside reserved instruction and configuration surfaces');
        }
      }
      const previous = seen.get(identity);
      if (previous && !(rootGuides.has(role) && rootGuides.has(previous))) {
        issues.push(`Owner path collision: ${role} (${name}) shares a destination with ${previous}.`);
      } else if (!previous) {
        seen.set(identity, role);
      }
    } catch (error) {
      // Cross-host guides may point outside the project. They are lookup-only here.
      if (rootGuides.has(role) && role !== '.omp/AGENTS.md' && role !== 'AGENTS.md') continue;
      issues.push(`Unsafe owner destination for ${role} (${name}): ${error.message}`);
    }
  }
  return issues;
}

export function isOwnedRouter(file, content) {
  return file.startsWith('.omp/rules/') && /^<!-- intent-layer:router -->$/m.test(withoutFencedBlocks(content));
}

export function isDeliveryChecklist(file) {
  return /^docs\/(?:PHASE[^/]*IMPLEMENTATION(?:_CHECKLIST)?|phases\/(?:PHASE[^/]*|CHANGE-[A-Za-z0-9_-]+))\.md$/i.test(file);
}

function markdownTableCells(line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return [];
  return trimmed
    .slice(1, -1)
    .split('|')
    .map((cell) => cell.trim());
}

function inlineCodeValue(value) {
  const trimmed = value.trim();
  return trimmed.startsWith('`') && trimmed.endsWith('`') ? trimmed.slice(1, -1).trim() : trimmed;
}

export function markdownH2Title(line) {
  const match = String(line ?? '').match(/^ {0,3}##(?!#)[ \t]+(.+?)[ \t]*$/);
  return match ? match[1].replace(/[ \t]+#+[ \t]*$/, '').trim() : undefined;
}

export function normalizedMarkdownH2Title(line) {
  return markdownH2Title(line)?.replace(/^\d+\.[ \t]+/, '').trim().toLowerCase();
}

export function fencedLineMask(lines) {
  const mask = Array(lines.length).fill(false);
  let fenceCharacter;
  let fenceLength = 0;
  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(/^ {0,3}(`{3,}|~{3,})/);
    if (fenceCharacter) {
      mask[index] = true;
      if (match && match[1][0] === fenceCharacter && match[1].length >= fenceLength && !lines[index].slice(match[0].length).trim()) {
        fenceCharacter = undefined;
        fenceLength = 0;
      }
    } else if (match) {
      mask[index] = true;
      fenceCharacter = match[1][0];
      fenceLength = match[1].length;
    }
  }
  return mask;
}

export function withoutFencedBlocks(content) {
  const lines = String(content ?? '').replace(/\r\n/g, '\n').split('\n');
  const fenced = fencedLineMask(lines);
  return lines.map((line, index) => (fenced[index] ? '' : line)).join('\n');
}

// Use full tokens so FR-UI-12 cannot resolve to another domain's UI-12.
export function requirementIds(text) {
  return text.match(/\b[A-Z][A-Z0-9_]*(?:-[A-Z][A-Z0-9_]*)*-\d+[A-Za-z0-9_-]*\b/g) || [];
}

export function markdownTargets(content) {
  const visible = withoutFencedBlocks(content);
  const anchors = new Set();
  const sections = [];
  const headings = new Set();
  for (const match of visible.matchAll(/<[^>]+\b(?:id|name)=["']([^"']+)["'][^>]*>/gi)) anchors.add(match[1]);
  const slugs = new Set();
  const lines = visible.split('\n');
  for (const [index, line] of lines.entries()) {
    const atx = line.match(/^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/);
    const setext = line.trim() && /^ {0,3}(?:=+|-+)\s*$/.test(lines[index + 1] || '');
    if (!atx && !setext) continue;
    const heading = (atx ? atx[1] : line).trim().replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/<[^>]+>|`/g, '');
    headings.add(heading.toLowerCase());
    const base = heading.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\s-]/gu, '').replace(/ /g, '-');
    let slug = base;
    for (let suffix = 1; slugs.has(slug); suffix++) slug = `${base}-${suffix}`;
    slugs.add(slug);
    anchors.add(slug);
    const level = atx ? line.trimStart().match(/^#+/)[0].length : lines[index + 1].trimStart().startsWith('=') ? 1 : 2;
    sections.push({ title: heading.toLowerCase(), slug, start: index, level });
  }
  return { headings, anchors, sections, ids: new Set(requirementIds(visible)) };
}

export function hasKavashModularProfileMarker(content) {
  const lines = String(content ?? '').split(/\r?\n/);
  const fenced = fencedLineMask(lines);
  return lines.some((line, index) => !fenced[index] && line.trim() === KAVASH_MODULAR_PROFILE_MARKER);
}

export function parseKavashModuleRegistry(rootContent) {
  const lines = String(rootContent ?? '').split(/\r?\n/);
  const fenced = fencedLineMask(lines);
  const visibleLines = lines.map((line, index) => (fenced[index] ? '' : line));
  const warnings = [];
  const entries = [];
  const headingIndex = visibleLines.findIndex(
    (line) => markdownH2Title(line)?.toLowerCase() === KAVASH_MODULE_REGISTRY_HEADING.toLowerCase(),
  );
  if (headingIndex < 0) {
    warnings.push(`Modular specification root is missing the H2 "${KAVASH_MODULE_REGISTRY_HEADING}".`);
    return { entries, warnings };
  }

  let sectionEnd = lines.length;
  for (let index = headingIndex + 1; index < visibleLines.length; index += 1) {
    if (markdownH2Title(visibleLines[index]) !== undefined) {
      sectionEnd = index;
      break;
    }
  }
  const headerIndex = visibleLines
    .slice(headingIndex + 1, sectionEnd)
    .findIndex((line) => markdownTableCells(line).length > 0);
  if (headerIndex < 0) {
    warnings.push('Modular specification registry has no Markdown table.');
    return { entries, warnings };
  }
  const absoluteHeaderIndex = headingIndex + 1 + headerIndex;
  const columns = markdownTableCells(visibleLines[absoluteHeaderIndex]);
  if (
    columns.length !== KAVASH_MODULE_REGISTRY_COLUMNS.length ||
    columns.some(
      (column, index) => column.toLowerCase() !== KAVASH_MODULE_REGISTRY_COLUMNS[index].toLowerCase(),
    )
  ) {
    warnings.push(
      `Modular specification registry must use columns: ${KAVASH_MODULE_REGISTRY_COLUMNS.join(' | ')}.`,
    );
    return { entries, warnings };
  }
  const separator = markdownTableCells(visibleLines[absoluteHeaderIndex + 1] || '');
  if (
    separator.length !== columns.length ||
    separator.some((cell) => !/^:?-{3,}:?$/.test(cell))
  ) {
    warnings.push('Modular specification registry is missing a valid separator row.');
    return { entries, warnings };
  }

  const seenIds = new Set();
  const seenPaths = new Set();
  for (let index = absoluteHeaderIndex + 2; index < sectionEnd; index += 1) {
    const line = visibleLines[index];
    if (!line.trim()) continue;
    const cells = markdownTableCells(line);
    if (cells.length === 0) break;
    if (cells.length !== columns.length) {
      warnings.push(`Malformed modular specification registry row at line ${index + 1}.`);
      continue;
    }
    const moduleId = inlineCodeValue(cells[0]);
    const manifestPath = inlineCodeValue(cells[1]);
    const role = inlineCodeValue(cells[2]).toLowerCase();
    if (!/^[a-z][a-z0-9-]*$/.test(moduleId)) {
      warnings.push(`Invalid modular specification module ID at line ${index + 1}: ${moduleId || '(empty)'}`);
      continue;
    }
    if (seenIds.has(moduleId)) {
      warnings.push(`Duplicate modular specification module ID: ${moduleId}`);
      continue;
    }
    if (seenPaths.has(manifestPath)) {
      warnings.push(`Duplicate modular specification module path: ${manifestPath}`);
      continue;
    }
    if (!KAVASH_MODULE_ROLES.has(role)) {
      warnings.push(`Unknown modular specification role for ${moduleId}: ${role || '(empty)'}`);
      continue;
    }
    seenIds.add(moduleId);
    seenPaths.add(manifestPath);
    entries.push({
      moduleId,
      manifestPath,
      role,
      canonicalOwner: cells[3],
      owns: cells[4],
      dependsOn: cells[5],
      line: index + 1,
    });
  }
  if (entries.length === 0) warnings.push('Modular specification registry declares no usable modules.');
  return { entries, warnings };
}

export function resolveSpecification(target, config = loadIntentLayerConfig(target)) {
  const rootRelative = config.specificationRoot;
  const rootAbsolute = path.join(target, ...rootRelative.split('/'));
  const result = {
    rootRelative,
    rootAbsolute,
    exists: false,
    specificationProfile: 'missing',
    modules: [],
    declaredFiles: [],
    canonicalFiles: [],
    warnings: [],
    integrityScope: 'not-applicable',
  };
  if (!existsSync(rootAbsolute)) {
    if (config.specificationRootConfigured || config.specificationFiles?.length) {
      result.warnings.push(`Configured specificationRoot does not exist: ${rootRelative}`);
    }
    return result;
  }
  let rootContent;
  try {
    if (!statSync(rootAbsolute).isFile()) {
      result.warnings.push(`Configured specificationRoot is not a file: ${rootRelative}`);
      return result;
    }
    rootContent = readFileSync(rootAbsolute, 'utf8');
  } catch (error) {
    result.warnings.push(
      `Cannot read specificationRoot ${rootRelative}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return result;
  }

  result.exists = rootContent.trim().length > 0;
  if (!result.exists) {
    result.warnings.push(`Configured specificationRoot is empty: ${rootRelative}`);
    return result;
  }
  let targetReal;
  let rootReal;
  try {
    targetReal = realpathSync(target);
    rootReal = realpathSync(rootAbsolute);
  } catch (error) {
    result.exists = false;
    result.warnings.push(
      `Cannot resolve specificationRoot ${rootRelative}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return result;
  }
  if (rootReal !== targetReal && !rootReal.startsWith(`${targetReal}${path.sep}`)) {
    result.exists = false;
    result.warnings.push(`Configured specificationRoot resolves outside the repository: ${rootRelative}`);
    return result;
  }
  const hasModularMarker = hasKavashModularProfileMarker(rootContent);
  const declaresModularMetadata =
    /^\s*\*\*Specification profile:\*\*\s*Coordinated modular specification set\s*$/im.test(rootContent);
  result.specificationProfile = hasModularMarker ? 'modular' : 'unified';
  if (!hasModularMarker && declaresModularMetadata) {
    result.warnings.push(
      `Specification root declares the coordinated modular profile but lacks the exact ${KAVASH_MODULAR_PROFILE_MARKER} marker.`,
    );
  }
  result.integrityScope =
    result.specificationProfile === 'modular' ? 'intent-layer-routing-only' : 'intent-layer-unified-structure';
  result.declaredFiles.push(rootRelative);
  result.canonicalFiles.push(rootRelative);
  if (config.specificationFiles?.length) {
    if (hasModularMarker) {
      result.warnings.push('Do not combine specificationFiles with a modular registry.');
    } else {
      result.specificationProfile = 'explicit';
      result.integrityScope = 'intent-layer-explicit-set';
      const identities = new Set([ownerDestination(target, rootRelative).identity]);
      for (const name of config.specificationFiles) {
        result.declaredFiles.push(name);
        try {
          const { physical, identity } = ownerDestination(target, name);
          if (identities.has(identity)) throw Error('duplicate specification file');
          const text = readFileSync(physical, 'utf8');
          if (!text.trim() || hasKavashModularProfileMarker(text)) throw Error('empty file or conflicting modular root');
          identities.add(identity);
          result.canonicalFiles.push(name);
        } catch (error) {
          result.warnings.push('Invalid specificationFiles entry ' + name + ': ' + error.message);
        }
      }
    }
  }
  if (result.specificationProfile !== 'modular') return result;

  const registry = parseKavashModuleRegistry(rootContent);
  result.warnings.push(...registry.warnings);
  const rootDirectory = path.dirname(rootAbsolute);
  const rootDirectoryReal = realpathSync(rootDirectory);
  const resolvedModulePaths = new Set();
  for (const entry of registry.entries) {
    const normalizedManifestPath = normalizeRepositoryRelativePath(entry.manifestPath);
    if (!normalizedManifestPath || !/\.md$/i.test(normalizedManifestPath)) {
      result.warnings.push(
        `Unsafe or non-Markdown modular specification path for ${entry.moduleId}: ${entry.manifestPath}`,
      );
      continue;
    }
    const moduleAbsolute = path.resolve(rootDirectory, ...normalizedManifestPath.split('/'));
    const staysUnderRoot =
      moduleAbsolute.startsWith(`${rootDirectory}${path.sep}`) && moduleAbsolute !== rootAbsolute;
    if (!staysUnderRoot) {
      result.warnings.push(
        `Modular specification path must stay beneath the root manifest directory: ${entry.manifestPath}`,
      );
      continue;
    }
    const relativePath = toPosix(path.relative(target, moduleAbsolute));
    if (resolvedModulePaths.has(relativePath)) {
      result.warnings.push(`Duplicate resolved modular specification module path: ${relativePath}`);
      continue;
    }
    resolvedModulePaths.add(relativePath);
    const module = { ...entry, relativePath, absolutePath: moduleAbsolute };
    result.modules.push(module);
    result.declaredFiles.push(relativePath);
    if (!existsSync(moduleAbsolute)) {
      result.warnings.push(`Declared modular specification file does not exist: ${relativePath}`);
    } else if (!statSync(moduleAbsolute).isFile()) {
      result.warnings.push(`Declared modular specification path is not a file: ${relativePath}`);
    } else {
      const moduleReal = realpathSync(moduleAbsolute);
      if (!moduleReal.startsWith(`${rootDirectoryReal}${path.sep}`)) {
        result.warnings.push(`Declared modular specification path resolves outside the root directory: ${relativePath}`);
      } else {
        result.canonicalFiles.push(relativePath);
      }
    }
  }
  return result;
}

export function walkFiles(root, options = {}) {
  const absoluteRoot = path.resolve(root);
  const projectRoot = options.projectRoot || findProjectRoot(absoluteRoot);
  const inventory = options.inventory || createDirectoryInventory();
  const gitignoreRules = options.gitignoreRules || readGitignore(projectRoot, absoluteRoot, { inventory });
  const files = [];

  function walk(directory, depth) {
    if (options.maxDepth !== undefined && depth > options.maxDepth) return;
    for (const entry of inventory.read(directory)) {
      const full = path.join(directory, entry.name);
      const projectRelative = toPosix(path.relative(projectRoot, full));
      if (isIgnored(projectRelative, { gitignoreRules, extraIgnoredDirs: options.extraIgnoredDirs })) continue;
      if (entry.isDirectory()) walk(full, depth + 1);
      else if (entry.isFile()) files.push(full);
    }
  }

  walk(absoluteRoot, 0);
  return files;
}

export function fileSize(file) {
  try {
    return statSync(file).size;
  } catch {
    return 0;
  }
}

export function approximateTokens(bytes) {
  return Math.round(bytes / 4);
}

export function approximateTextTokens(content) {
  let ascii = 0;
  let nonAscii = 0;
  for (const character of String(content ?? '')) {
    if (character.codePointAt(0) <= 0x7f) ascii += 1;
    else nonAscii += 1;
  }
  return Math.round(ascii / 4 + nonAscii);
}

export function approximateFileTokens(file) {
  try {
    return approximateTextTokens(readFileSync(file, 'utf8'));
  } catch {
    return approximateTokens(fileSize(file));
  }
}

export function formatTokens(tokens) {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`;
  if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}k`;
  return String(tokens);
}

export function assertDirectory(target) {
  if (!existsSync(target) || !statSync(target).isDirectory()) {
    console.error(`Error: directory not found: ${target}`);
    process.exit(1);
  }
}
