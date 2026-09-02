#!/usr/bin/env node
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import {
  approximateFileTokens,
  assertDirectory,
  fileSize,
  findProjectRoot,
  formatTokens,
  isIgnored,
  loadIntentLayerConfig,
  readGitignore,
  resolveSpecification,
  ROOT_CONTEXT_CANDIDATES,
  SOURCE_EXTENSIONS,
  toPosix,
} from './common.mjs';

const target = path.resolve(process.argv[2] || '.');
const maxDepthArgument = process.argv[3] || '3';
const maxDepth = Number(maxDepthArgument);
if (!Number.isInteger(maxDepth) || maxDepth < 0) {
  console.error(`Depth must be a non-negative integer: ${maxDepthArgument}`);
  process.exit(2);
}
assertDirectory(target);

const projectRoot = findProjectRoot(target);
const gitignoreRules = readGitignore(projectRoot, target);
const intentConfig = loadIntentLayerConfig(target);
const specification = resolveSpecification(target, intentConfig);
const extraIgnoredDirs = new Set(['.omp']);
const boundaryFiles = new Set([
  'BUILD.bazel',
  'CMakeLists.txt',
  'Cargo.toml',
  'Gemfile',
  'Justfile',
  'MODULE.bazel',
  'Makefile',
  'Package.swift',
  'WORKSPACE',
  'build.gradle',
  'build.gradle.kts',
  'build.sbt',
  'composer.json',
  'deno.json',
  'deno.jsonc',
  'deps.edn',
  'gleam.toml',
  'go.mod',
  'go.work',
  'justfile',
  'mix.exs',
  'package.json',
  'pnpm-workspace.yaml',
  'pom.xml',
  'project.clj',
  'pubspec.yaml',
  'pyproject.toml',
  'requirements.txt',
  'rust-toolchain.toml',
  'settings.gradle',
  'settings.gradle.kts',
  'turbo.json',
]);

function isBoundaryFile(name) {
  return (
    boundaryFiles.has(name) ||
    /\.(?:csproj|fsproj|sln|vbproj)$/i.test(name)
  );
}

function relative(file) {
  return toPosix(path.relative(target, file)) || '.';
}

function ignored(file) {
  return isIgnored(toPosix(path.relative(projectRoot, file)), { gitignoreRules, extraIgnoredDirs });
}

function listDirectories(directory, depth = 0, output = []) {
  if (depth > maxDepth) return output;
  let entries = [];
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch {
    return output;
  }
  output.push(directory);
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory() && !ignored(full)) listDirectories(full, depth + 1, output);
  }
  return output;
}

function scan(directory, recursive = true) {
  const result = { bytes: 0, files: 0, boundaries: [], agents: [] };
  function visit(current) {
    let entries = [];
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (ignored(full)) continue;
      if (entry.isDirectory()) {
        if (recursive) visit(full);
      }
      else if (entry.isFile()) {
        if (SOURCE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
          result.files += 1;
          result.bytes += fileSize(full);
          result.tokens = (result.tokens || 0) + approximateFileTokens(full);
        }
        if (isBoundaryFile(entry.name)) result.boundaries.push(relative(full));
        if (entry.name === 'AGENTS.md') result.agents.push(relative(full));
      }
    }
  }
  visit(directory);
  return result;
}

const semanticNames = new Set([
  'api',
  'app',
  'apps',
  'client',
  'crates',
  'cmd',
  'core',
  'domain',
  'internal',
  'include',
  'lib',
  'packages',
  'modules',
  'pkg',
  'server',
  'services',
  'src',
  'tests',
  'spec',
  'test',
  'web',
  'workers',
]);
const summaries = listDirectories(target)
  .map((directory) => {
    const direct = scan(directory, false);
    const inclusive = scan(directory, true);
    const tokens = direct.tokens || 0;
    const signals = [];
    if (tokens >= 20_000) signals.push('large-source-volume');
    if (direct.boundaries.length > 0) signals.push('package-boundary');
    if (semanticNames.has(path.basename(directory).toLowerCase())) signals.push('possible-semantic-boundary');
    if (direct.agents.length > 0) signals.push('existing-node');

    let recommendation = 'parent context likely sufficient';
    if (direct.agents.length > 0) recommendation = 'audit existing node for unique contracts';
    else if (
      signals.includes('package-boundary') ||
      (tokens >= 20_000 && signals.includes('possible-semantic-boundary'))
    ) {
      recommendation = 'inspect responsibility before proposing a node';
    }
    return { directory: relative(directory), direct, inclusive, tokens, signals, recommendation };
  })
  .filter((item) => item.inclusive.files > 0 || item.signals.length > 0)
  .sort((a, b) => b.tokens - a.tokens || b.direct.files - a.direct.files)
  .slice(0, 30);

const existing = ROOT_CONTEXT_CANDIDATES.filter((file) => existsSync(path.join(target, file)));
for (const item of summaries) {
  const candidate = path.join(target, item.directory, 'AGENTS.md');
  if (existsSync(candidate)) existing.push(relative(candidate));
}

console.log('=== OMP Intent Layer Structure Analysis ===');
console.log(`target: ${target}`);
console.log(
  'scope: repository source volume after common generated, ignored, vendor, dependency, and lockfile exclusions',
);
console.log('warning: source-token estimates are not prompt-load estimates and cannot prove a context node is needed');
console.log('');
console.log('## Existing context files');
for (const file of [...new Set(existing)].sort()) console.log(`- ${file}`);
if (existing.length === 0) console.log('- none');
console.log('');
console.log('## Boundary hints');
console.log('| Directory | Direct source tokens | Direct files | Inclusive source tokens | Inclusive files | Signals | Recommendation |');
console.log('|---|---:|---:|---:|---:|---|---|');
for (const item of summaries) {
  console.log(
    `| \`${item.directory}\` | ~${formatTokens(item.tokens)} | ${item.direct.files} | ~${formatTokens(item.inclusive.tokens || 0)} | ${item.inclusive.files} | ${item.signals.join(', ') || '-'} | ${item.recommendation} |`,
  );
}
console.log('');
console.log('## Specification routing');
console.log(`- Root: \`${specification.rootRelative}\``);
console.log(`- Profile: ${specification.specificationProfile}`);
console.log(`- Declared files: ${specification.declaredFiles.length}`);
console.log(`- Integrity scope: ${specification.integrityScope}`);
for (const warning of specification.warnings) console.log(`- Warning: ${warning}`);
console.log('');
console.log('## Next review');
console.log(
  existing.includes('.omp/AGENTS.md')
    ? '- Audit the root map for portability, stable content, and manual local-node routing.'
    : '- Consider one `.omp/AGENTS.md` at the repository root.',
);
if (specification.exists) {
  console.log(
    '- Reconcile spec-first owners: docs map, index, roadmap, current snapshot, checkpoint, recovery, detailed rules, decisions, scenarios/glossary when useful, phase convention, and non-routine history.',
  );
  console.log(
    '- Protect the approved unified specification or every file in the approved modular set from execution-status edits; amendment is a separate authorized workflow.',
  );
}
console.log('- Create or keep a local node only after confirming distinct responsibility or hidden contracts.');
console.log('- Never create an intent node inside an ignored or generated directory.');
