#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  approximateTextTokens,
  assertDirectory,
  containsChangingStatus,
  createDirectoryInventory,
  DEFAULT_DOCUMENT_OWNERS,
  DEFAULT_IGNORED_DIRS,
  duplicateContextBackups,
  fencedLineMask,
  fileSize,
  findProjectRoot,
  hardcodedAbsolutePaths,
  INTENT_LAYER_WORKFLOW_COMMANDS,
  managedBlockMarkerState,
  markdownTargets,
  INTENT_LAYER_CONFIG,
  isIgnored,
  isDependencyOwnedPath,
  isTrackedPath,
  loadIntentLayerConfig,
  nestedOmpBoundaries,
  normalizedMarkdownH2Title,
  ompRuleShadowing,
  ownerPathIssues,
  isDeliveryChecklist,
  isOwnedRouter,
  OPTIONAL_DOCUMENT_OWNERS,
  readGitignore,
  requiredDocumentOwners,
  requiredSurfaceIssues,
  progressOwnerIssues,
  resolveSpecification,
  resolvedDocumentOwner,
  ROOT_CONTEXT_CANDIDATES,
  specificationExecutionHeadings,
  stripRecognizedManagedBlocks,
  toPosix,
  walkFiles,
  withoutFencedBlocks,
} from './common.mjs';
import { activeScopeIssues, compareBasis, historyIssues, legacyMatrixReview, phasePlanState } from './phase-plan-state.mjs';
import { missingArchiveIssues, checklistHistory, historicalIgnoredPaths, ignoredGuidePaths, inspectCommands, phaseReferenceLines, phaseReferenceState, revisionAvailable, revisionContains, revisionText, safePlannedPath } from './context-freshness.mjs';

const usage = 'Usage: node validate-context.mjs [repository-path] [--strict] [--verbose] [--owners-only] [--context-file=<path>] [--context-name=<basename>] [--approval-record=<file>] [--checklist=<path>] [--plan-write] [--available-route=<URI>|--missing-route=<URI> ...]';

function parseArguments(argv) {
  let targetArgument;
  let strict = false;
  let verbose = false;
  let ownersOnly = false;
  let planWrite = false;
  let checklist;
  const routeResults = new Map();
  const contextFiles = [];
  const contextNames = [];
  let approvalRecord;
  for (const argument of argv) {
    if (argument === '--strict') strict = true;
    else if (argument === '--verbose') verbose = true;
    else if (argument.startsWith('--context-file=') && argument.slice(15)) contextFiles.push(argument.slice(15));
    else if (/^--context-name=[^/\\\\]+$/.test(argument)) contextNames.push(argument.slice(15));
    else if (argument.startsWith('--approval-record=') && argument.slice(18)) approvalRecord = path.resolve(argument.slice(18));
    else if (argument.startsWith('--checklist=') && argument.length > '--checklist='.length) checklist = argument.slice('--checklist='.length);
    else if (/^--(?:available|missing)-route=/.test(argument)) {
      const [, status, route] = argument.match(/^--(available|missing)-route=(.*)$/);
      if (!/^(?:skill|rule):\/\/[\w@.:~-]+(?:\/[\w@.:~-]+)*$/.test(route) || (routeResults.has(route) && routeResults.get(route) !== status)) {
        console.error(`Invalid or conflicting OMP route result: ${argument}`);
        process.exit(2);
      }
      routeResults.set(route, status);
    } else if (argument === '--owners-only') ownersOnly = true;
    else if (argument === '--plan-write') planWrite = true;
    else if (argument === '-h' || argument === '--help') {
      console.log(usage);
      process.exit(0);
    } else if (argument.startsWith('-')) {
      console.error(`Unknown option: ${argument}`);
      console.error(usage);
      process.exit(2);
    } else if (targetArgument === undefined) targetArgument = argument;
    else {
      console.error(`Unexpected argument: ${argument}`);
      console.error(usage);
      process.exit(2);
    }
  }
  if (planWrite && (!ownersOnly || !checklist)) {
    console.error('--plan-write requires --owners-only and --checklist=<path>.');
    process.exit(2);
  }
  return { target: path.resolve(targetArgument || '.'), strict, verbose, ownersOnly, planWrite, checklist, routeResults, contextFiles, contextNames, approvalRecord };
}

const parsedArguments = parseArguments(process.argv.slice(2));
const target = parsedArguments.target;
const strict = parsedArguments.strict;
assertDirectory(target);
const projectRoot = findProjectRoot(target);
const intentConfig = loadIntentLayerConfig(target);
const specification = resolveSpecification(target, intentConfig);

const ownershipIssues = ownerPathIssues(target, intentConfig, specification, parsedArguments.checklist, parsedArguments);
if (parsedArguments.ownersOnly) {
  console.log('utc_today: ' + new Date().toISOString().slice(0, 10));
  const issues = [...intentConfig.warnings, ...specification.warnings, ...ownershipIssues];
  if (!issues.length) issues.push(...progressOwnerIssues(target, intentConfig));
  if (!issues.length && parsedArguments.checklist) {
    const file = path.resolve(target, parsedArguments.checklist);
    const content = existsSync(file) ? readFileSync(file, 'utf8') : undefined;
    const history = checklistHistory(target, file);
    console.log(`checklist_history: ${history.status}`);
    const lifecycle = content === undefined ? 'missing' : phaseReferenceState(content).lifecycle;
    console.log(`checklist_lifecycle: ${lifecycle}`);
    issues.push(...historyIssues(content, history.completed));
    if (parsedArguments.planWrite && lifecycle === 'completed') issues.push('Completed checklists are immutable; use a follow-up');
  }
  console.log('owner_destinations_safe: ' + (issues.length === 0));
  for (const issue of issues) console.error(issue);
  process.exit(issues.length ? 1 : 0);
}

function relative(file) {
  return toPosix(path.relative(target, file));
}

function read(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}

function readSurface(relativePath) {
  const content = read(path.join(target, relativePath));
  return relativePath === 'AGENTS.md' ? stripRecognizedManagedBlocks(content) : content;
}

function hasExactSpecificationLocator(content) {
  return (
    /\bheadings?\b[^`\n]{0,24}`[^`\n]+`/i.test(content) ||
    /\brequirement(?:\s+IDs?)?\b[^\n]{0,40}\b[A-Z][A-Z0-9_]{1,15}-\d+\b/.test(content)
  );
}

const inventory = createDirectoryInventory();
const gitignoreRules = readGitignore(projectRoot, target, { inventory });
const allFiles = walkFiles(target, { projectRoot, gitignoreRules, inventory });
const allRelative = allFiles.map(relative);
const localAgents = allRelative.filter((file) => file.endsWith('/AGENTS.md') && !file.startsWith('.omp/') && file !== '.codex/AGENTS.md');
const selectedChecklists = new Set(intentConfig.checklists);
if (parsedArguments.checklist) selectedChecklists.add(relative(path.resolve(target, parsedArguments.checklist)));
const phaseFiles = allRelative.filter(file => selectedChecklists.has(file) || isDeliveryChecklist(file));
const deliveryFileNames = new Set([
  ...DEFAULT_DOCUMENT_OWNERS.map((owner) => resolvedDocumentOwner(owner, intentConfig)),
  ...OPTIONAL_DOCUMENT_OWNERS.map((owner) => resolvedDocumentOwner(owner, intentConfig)),
]);
const deliveryFiles = allRelative.filter((file) => deliveryFileNames.has(file) || phaseFiles.includes(file));
const specFiles = specification.canonicalFiles;
const routingSurfaces = allRelative.filter(
  (file) =>
    file === '.omp/AGENTS.md' ||
    file === '.omp/RULES.md' ||
    file === 'AGENTS.md' ||
    localAgents.includes(file) ||
    file.startsWith('.omp/rules/') ||
    file.startsWith('.omp/commands/') ||
    file.startsWith('.omp/agents/'),
);
const active = [...new Set([...routingSurfaces, ...deliveryFiles])];

const errors = [...ownershipIssues];
const warnings = [];
const budgetAdvisories = [];
const unverified = [];
const unverifiedEvidence = new Set();
const historicalGroups = new Map();
if (parsedArguments.strict) {
  const { issues, limits } = missingArchiveIssues(target, selectedChecklists);
  errors.push(...issues);
  limits.forEach(limit => unverifiedEvidence.add(limit));
}
for (const file of selectedChecklists) {
  if (!phaseFiles.includes(file)) errors.push(`Delivery checklist unavailable to audit: ${file}`);
}
warnings.push(...intentConfig.warnings);
warnings.push(...specification.warnings);
const generatedRoots = new Set(DEFAULT_IGNORED_DIRS);
const stableSurfaces = new Set([
  '.omp/AGENTS.md',
  '.omp/RULES.md',
  'docs/AGENTS.md',
  'docs/ROADMAP.md',
  'docs/RULES.md',
  'docs/SESSION_START.md',
  ...OPTIONAL_DOCUMENT_OWNERS,
]);
for (const owner of [
  'docs/AGENTS.md',
  'docs/ROADMAP.md',
  'docs/RULES.md',
  'docs/SESSION_START.md',
  ...OPTIONAL_DOCUMENT_OWNERS,
]) {
  stableSurfaces.add(resolvedDocumentOwner(owner, intentConfig));
}
const knownRootProjectFiles = new Set([
  '.editorconfig',
  'build.gradle',
  'build.gradle.kts',
  'build.sbt',
  'build.zig',
  'build.zig.zon',
  'build.xml',
  'bunfig.toml',
  'cargo.toml',
  'cmakelists.txt',
  'composer.json',
  'deno.json',
  'deno.jsonc',
  'deps.edn',
  'dockerfile',
  'flake.nix',
  'gemfile',
  'gleam.toml',
  'go.mod',
  'go.work',
  'justfile',
  'makefile',
  'meson.build',
  'mix.exs',
  'module.bazel',
  'package.json',
  'package.swift',
  'pom.xml',
  'project.clj',
  'pubspec.yaml',
  'pyproject.toml',
  'rebar.config',
  'requirements.txt',
  'rust-toolchain.toml',
  'rustfmt.toml',
  'settings.gradle',
  'settings.gradle.kts',
  'taskfile.yaml',
  'taskfile.yml',
  'workspace',
]);

function looksLikeRootProjectFile(value) {
  const basename = value.split('/').at(-1)?.toLowerCase() || '';
  return (
    knownRootProjectFiles.has(basename) ||
    /^(?:dockerfile(?:\..+)?|requirements[^/]*\.txt|tsconfig(?:\.[^/]+)?\.json)$/i.test(basename) ||
    /\.(?:csproj|fsproj|sln|vbproj)$/i.test(basename)
  );
}

if (!read(path.join(target, '.omp/AGENTS.md')).trim()) errors.push('Missing or empty `.omp/AGENTS.md` root context.');

const compatibilityRoot = read(path.join(target, 'AGENTS.md'));
const markerState = managedBlockMarkerState(compatibilityRoot);
if (!markerState.valid) {
  errors.push('Root AGENTS.md has unmatched or duplicate recognized external managed-block markers.');
}

const duplicateBackups = duplicateContextBackups(allRelative);
for (const file of duplicateBackups) errors.push(`Duplicate or backup context node: ${file}`);

const nestedOmp = nestedOmpBoundaries(target, { projectRoot, gitignoreRules, inventory });
for (const directory of nestedOmp) errors.push(`Nested non-empty OMP project boundary: ${directory}/`);

function markdownLinkDestinations(content) {
  const destinations = [];
  for (const match of content.matchAll(/\]\([ \t]*/g)) {
    const start = match.index + match[0].length;
    let end = start;
    if (content[start] === '<') {
      end = content.indexOf('>', start + 1);
      if (end === -1) continue;
      destinations.push(content.slice(start + 1, end));
      continue;
    }
    let depth = 0;
    for (; end < content.length; end += 1) {
      const char = content[end];
      if (char === '\\' && end + 1 < content.length) { end += 1; continue; }
      if (char === '(') depth += 1;
      else if (char === ')') { if (depth === 0) break; depth -= 1; }
      else if (/\s/.test(char) && depth === 0) break;
    }
    if (depth === 0 && end > start) destinations.push(content.slice(start, end).replace(/\\([\\()])/g, '$1'));
  }
  return destinations;
}

function referenceLabel(label) {
  return label.replace(/\\([\[\]\\])/g, '$1').trim().replace(/\s+/g, ' ').toLowerCase();
}

function markdownReferenceDefinitions(content) {
  const definitions = new Map();
  for (const match of withoutFencedBlocks(content).matchAll(/^ {0,3}\[([^\]\n]+)\]:[ \t]*(?:\n[ \t]*)?([^\n]+)$/gm)) {
    const label = referenceLabel(match[1]);
    // Reuse inline destination parsing for angle brackets, spaces and titles.
    const destination = markdownLinkDestinations(`](${match[2]})`)[0];
    if (label && destination !== undefined && !definitions.has(label)) definitions.set(label, destination);
  }
  return definitions;
}

function markdownReferenceLinks(content, definitions, file, used = new Set(), reportUndefined = true) {
  const destinations = [];
  // References printed in code spans are examples, not active links.
  const text = content.replace(/(`+)[\s\S]*?\1(?!`)/g, '');
  const resolve = (rawLabel, required) => {
    const label = referenceLabel(rawLabel);
    if (definitions.has(label)) {
      used.add(label);
      destinations.push(definitions.get(label));
    } else if (required && reportUndefined) errors.push(`Undefined Markdown reference in ${file}: ${rawLabel}`);
  };
  // Resolve at usage sites so planned and baseline scopes survive indirection.
  const withoutDefinitions = text.replace(/^ {0,3}\[([^\]\n]+)\]:[^\n]*$/gm, '');
  const withoutFullReferences = withoutDefinitions.replace(/(?<!\\)\[([^\]\n]+)\][ \t]*\[([^\]\n]*)\]/g, (_link, text, label) => {
    resolve(label || text, true);
    return '';
  });
  for (const match of withoutFullReferences.matchAll(/(?<!\\)\[([^\]\n]+)\](?!\()/g)) resolve(match[1], false);
  return destinations;
}

let externalRuleTokens = 0;
const fragmentTargets = new Map();
const missingHistoricalPaths = new Map();
const missingGuidePaths = [];

// Match only the clause immediately introducing this code span. A nearby
// output declaration must not waive an input on the same line.
function guidePathRole(prefix) {
  const clause = prefix.split(/[\n|.!?;]/).at(-1).trim().replace(/^[-*+]\s+/, '');
  const label = clause.replace(/^(\*\*|__)([^*_]+)\1(:?)$/, '$2$3');
  if (/^local prerequisite:$/i.test(label)) return 'local';
  if (/^generated output:$/i.test(label) ||
      /^(?:the )?(?:script|command|task|tool|build|generator) (?:writes(?: only)? (?:to|into)|creates|generates)$/i.test(clause)) return 'generated';
}

for (const file of active) {
  const content = readSurface(file);
  const phase = phaseFiles.includes(file) ? phaseReferenceState(content) : undefined;
  const guide = !phase && /(?:^|\/)(?:AGENTS|RULES)\.md$/.test(file);
  const referenceLines = phase ? phaseReferenceLines(content) : [{ text: withoutFencedBlocks(content), planned: false }];
  const referenceDefinitions = markdownReferenceDefinitions(content);
  const usedReferences = new Set();
  markdownReferenceLinks(withoutFencedBlocks(content), referenceDefinitions, file, usedReferences);
  for (const [label, destination] of referenceDefinitions) {
    if (!usedReferences.has(label)) referenceLines.push({ text: '', links: [destination], planned: false });
  }
  const inspectableContent = withoutFencedBlocks(content);
  if (routingSurfaces.includes(file)) {
    for (const line of inspectableContent.split(/\r?\n/)) {
      for (const match of line.matchAll(/\b(?:skill|rule):\/\/[\w@.:~-]+(?:\/[\w@.:~-]+)*/g)) {
        const route = match[0].replace(/[.:]+$/, '');
        const status = parsedArguments.routeResults.get(route);
        if (!status) unverifiedEvidence.add(`Unverified OMP route in ${file}: ${route} (check effective cwd, profile and role)`);
        else if (status === 'missing') {
          const message = `Unavailable OMP route in ${file}: ${route}`;
          if (/^\s*(?:[-*]\s+)?Optional routes?:/i.test(line)) unverifiedEvidence.add(message + ' (optional)');
          else if (!errors.includes(message)) errors.push(message);
        }
      }
    }
  }
  for (const match of hardcodedAbsolutePaths(inspectableContent))
    errors.push(`Hardcoded absolute path in ${file}: ${match}`);

  const historicalAvailable = phase?.completed && revisionAvailable(target, phase.revision);
  const baselineAvailable = phase?.baselineRevision && revisionAvailable(target, phase.baselineRevision);
  if (phase?.completed && !historicalAvailable) unverifiedEvidence.add(`Historical evidence revision unavailable: ${file}`);
  if (phase?.baselineRevision && !baselineAvailable) unverifiedEvidence.add(`Baseline revision unavailable: ${file}`);
  for (const { text: referenceText, planned, baseline, links } of referenceLines) {
    const referenceRevision = baseline && baselineAvailable ? phase.baselineRevision : historicalAvailable ? phase.revision : undefined;
    const historicalUnknown = phase?.completed && !historicalAvailable && !referenceRevision;
    const referenceExists = (candidate) => referenceRevision
      ? revisionContains(target, referenceRevision, candidate)
      : historicalUnknown || existsSync(candidate);
    const markdownLinks = links || [...markdownLinkDestinations(referenceText), ...markdownReferenceLinks(referenceText, referenceDefinitions, file, usedReferences, false)];
    for (const link of markdownLinks) {
      if (!link || link.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(link)) continue;
      const withoutAnchor = link.split('#')[0];
      if (/[{}<>]/.test(withoutAnchor)) continue;
      let decoded = withoutAnchor;
      try { decoded = decodeURIComponent(withoutAnchor); } catch { /* Keep literal malformed escapes inspectable. */ }
      const resolved = decoded ? path.resolve(path.dirname(path.join(target, file)), decoded) : path.join(target, file);
      if (planned) {
        if (!safePlannedPath(target, resolved)) errors.push(`Unsafe planned path in ${file}: ${link}`);
      } else if (!referenceExists(resolved)) {
        errors.push(`Broken relative Markdown link in ${file}: ${link}`);
      } else if (link.includes('#') && /\.md$/i.test(resolved) && !historicalUnknown && safePlannedPath(target, resolved)) {
        const key = JSON.stringify([referenceRevision, resolved]);
        if (!fragmentTargets.has(key)) {
          const body = referenceRevision ? revisionText(target, referenceRevision, resolved) : read(resolved);
          fragmentTargets.set(key, body === undefined ? undefined : markdownTargets(body).anchors);
        }
        let fragment = link.slice(link.indexOf('#') + 1);
        try { fragment = decodeURIComponent(fragment); } catch { /* Report the invalid fragment. */ }
        if (fragment && !fragmentTargets.get(key)?.has(fragment)) errors.push(`Broken Markdown fragment in ${file}: ${link}`);
      }
    }

    for (const span of referenceText.matchAll(/`([^`\n]+)`/g)) {
      const value = span[1].trim();
      const withoutAnchor = value.split('#')[0].replace(/[.,;:]$/, '');
      if (!withoutAnchor || /\s|[*?{}<>$|]/.test(withoutAnchor)) continue;
      if (/^[a-z][a-z0-9+.-]*:/i.test(withoutAnchor)) continue;
      if (withoutAnchor.startsWith('/')) continue; // Absolute files were checked in context above.
      const contextDirectory = path.dirname(path.join(target, file));
      const role = guide && guidePathRole(referenceText.slice(Math.max(0, span.index - 128), span.index));
      const firstSegment = withoutAnchor.replace(/^\.\//, '').split('/')[0];
      const knownDirectory = [target, contextDirectory].some((base) => existsSync(path.join(base, firstSegment)));
      const looksLikePath =
        withoutAnchor.startsWith('./') ||
        withoutAnchor.startsWith('../') ||
        withoutAnchor.endsWith('/') ||
        (withoutAnchor.includes('/') && (knownDirectory || /\.[a-z][a-z0-9_-]*$/i.test(withoutAnchor))) ||
        looksLikeRootProjectFile(withoutAnchor);
      // An explicit local prerequisite may document a bare ignored filename.
      // Do not promote unknown names or ordinary dotted terms to stale paths.
      const advisoryOnly = !looksLikePath && role === 'local' && !withoutAnchor.includes('/');
      if (!looksLikePath && !advisoryOnly) continue;
      if (generatedRoots.has(firstSegment) && !planned) continue;
      const candidates =
        withoutAnchor.startsWith('./') || withoutAnchor.startsWith('../')
          ? [path.resolve(contextDirectory, withoutAnchor)]
          : [path.resolve(target, withoutAnchor), path.resolve(contextDirectory, withoutAnchor)];
      if (planned) {
        if (!candidates.some((candidate) => safePlannedPath(target, candidate))) errors.push(`Unsafe planned path in ${file}: ${value}`);
      } else if (!candidates.some((candidate) => referenceExists(candidate))) {
        const failure = `Stale backticked path in ${file}: ${value}`;
        if (phase?.completed && referenceRevision && !(baseline && phase.baselineRevision && !baselineAvailable)) {
          // Only the intended location can justify an exclusion. A bare path is
          // project-relative. Explicit ./ and ../ paths are checklist-relative.
          if (!missingHistoricalPaths.has(referenceRevision)) missingHistoricalPaths.set(referenceRevision, []);
          missingHistoricalPaths.get(referenceRevision).push({ file, value, candidate: candidates[0], failure });
        } else {
          if (role && gitignoreRules.usedGit && candidates.every(candidate => safePlannedPath(target, candidate) &&
              !isTrackedPath(toPosix(path.relative(projectRoot, candidate)), gitignoreRules))) {
            missingGuidePaths.push({
              file, value, role, failure, advisoryOnly,
              localDirectory: /^[^/]+\/$/.test(withoutAnchor),
              candidates: withoutAnchor.endsWith('/') ? candidates.map(name => name + '/') : candidates,
            });
          } else if (!advisoryOnly) errors.push(failure);
        }
      }
    }

  }

  // Count externally managed text too; ownership exclusions are not token exclusions.
  const tokens = approximateTextTokens(read(path.join(target, file)));
  if (file.startsWith('.omp/rules/') && !isOwnedRouter(file, content)) externalRuleTokens += tokens;
  const budget =
    file === '.omp/AGENTS.md'
      ? 2_000
      : file === '.omp/RULES.md'
        ? 700
        : isOwnedRouter(file, content)
          ? 1_500
          : file.endsWith('/AGENTS.md') || file === 'AGENTS.md'
            ? 4_000
            : undefined;
  if (budget && tokens > budget)
    budgetAdvisories.push(`${file} uses an estimated ${tokens} tokens (${tokens - budget} over the suggested budget of ${budget}).`);

  if (
    (stableSurfaces.has(file) || isOwnedRouter(file, content)) &&
    containsChangingStatus(content)
  ) {
    warnings.push(`Changing project status may be duplicated in stable surface: ${file}`);
  }
}

for (const [revision, missing] of missingHistoricalPaths) {
  const ignored = historicalIgnoredPaths(target, revision, new Set(missing.map(entry => entry.candidate)));
  for (const { file, value, candidate, failure } of missing) {
    if (ignored.has(candidate)) {
      unverifiedEvidence.add(`Unverified historical path in ${file}: ${value} (Git-ignored at ${revision}, verify separately)`);
    } else errors.push(failure);
  }
}

if (missingGuidePaths.length) {
  const ignored = ignoredGuidePaths(target, missingGuidePaths);
  for (const entry of missingGuidePaths) {
    const { file, role, value, failure, advisoryOnly } = entry;
    if (!ignored.has(entry)) {
      if (!advisoryOnly) errors.push(failure);
    } else if (role === 'local') unverifiedEvidence.add('Local prerequisite missing in ' + file + ': ' + value + ' (provision before use)');
    else unverifiedEvidence.add('Generated output absent in ' + file + ': ' + value + ' (check local prerequisites before running)');
  }
}

function commandContent(content) {
  let fence;
  let example = false;
  return String(content).split(/\r?\n/).map((line) => {
    if (!fence) {
      const opening = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
      if (!opening) return line;
      fence = opening[1];
      example = /(?:^|\s)example(?:\s|$)/i.test(opening[2]);
      return example ? '' : line;
    }
    const closing = new RegExp(`^ {0,3}${fence[0]}{${fence.length},}[ \\t]*$`).test(line);
    const result = example ? '' : line;
    if (closing) { fence = undefined; example = false; }
    return result;
  }).join('\n');
}

function mechanicallyExplicitCommandTexts(content, file) {
  const lines = commandContent(content ?? '').split('\n');
  const fenced = fencedLineMask(lines);
  const candidates = new Set();
  let fencedDirectory;
  const add = (value) => {
    let normalized = String(value ?? '').trim().replace(/[.,;:]+$/, '').trim();
    if (normalized.startsWith('`') && normalized.endsWith('`')) {
      normalized = normalized.slice(1, -1).trim();
    }
    if (normalized) candidates.add(normalized);
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (fenced[index]) {
      if (/^ {0,3}(?:`{3,}|~{3,})/.test(line)) { fencedDirectory = undefined; continue; }
      const directory = line.trim().match(/^cd\s+(.+)$/);
      if (directory) {
        // A single directory change is inspectable; complex shell state is not.
        fencedDirectory = fencedDirectory ? `${fencedDirectory} && ${line.trim()}` : line.trim();
      } else add(fencedDirectory ? `${fencedDirectory} && ${line.trim()}` : line);
      continue;
    }
    fencedDirectory = undefined;

    let hasInlineCommand = false;
    for (const match of line.matchAll(/`([^`\n]+)`/g)) {
      add(match[1]);
      hasInlineCommand = true;
    }
    const prompt = line.match(/^\s*(?:[-*+]\s+)?\$\s+(.+?)\s*$/);
    if (prompt) add(prompt[1]);
    if (!hasInlineCommand) {
      const cue = line.match(
        /^\s*(?:(?:[-*+]\s+)|(?:\d+[.)]\s+))?(?:run|use|execute|invoke|validate with|check with)\s+(.+?)\s*$/i,
      );
      if (cue) {
        // Bare prose is ambiguous after a task-runner cue. Preserve concise
        // "Run make target" lines; require code markup for additional arguments.
        const candidate = cue[1].replace(/[.,;:]+$/, '').trim();
        const runner = candidate.match(/^(make|gmake|just)(?:\s+(.*))?$/);
        if (!runner || !runner[2] || /^[\w./:-]+$/.test(runner[2])) add(candidate);
        else unverified.push(`Ambiguous task-runner prose in ${file}: ${candidate}; use inline code or a command fence for executable arguments.`);
      }
    }
  }
  return [...candidates];
}

const commandEntries = active.flatMap((file) => {
  const content = readSurface(file);
  // Frozen evidence is verified against its revision, not today's task runners.
  if (phaseFiles.includes(file) && phaseReferenceState(content).completed) return [];
  const current = phaseFiles.includes(file) ? phaseReferenceLines(content, { commands: true })
    .map(part => part.planned || part.baseline ? '' : part.text).join('\n') : content;
  return mechanicallyExplicitCommandTexts(current, file).map((command) => ({ file, command }));
});
const commandAudit = inspectCommands(target, commandEntries, allFiles);
errors.push(...commandAudit.errors);
unverified.push(...commandAudit.unverified);

for (const file of active.filter((item) => item.startsWith('.omp/rules/') || item.startsWith('.omp/commands/') || item.startsWith('.omp/agents/'))) {
  const content = readSurface(file);
  const frontmatterMatch = content.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---(?:[ \t]*\r?\n|$)/);
  const frontmatter = frontmatterMatch?.[1] || '';
  if (file.startsWith('.omp/agents/')) {
    if (frontmatterMatch && !content.slice(frontmatterMatch[0].length).trim()) {
      warnings.push(`Project agent lacks nonempty body instructions: ${file}`);
    }
    for (const field of ['name', 'description']) {
      const value = frontmatter.match(new RegExp(`^${field}:[ \\t]*(.*)$`, 'mi'))?.[1]?.trim();
      const blockScalar = value && /^[>|][-+]?\d?$/.test(value);
      const hasBlockValue = blockScalar && new RegExp(`^${field}:[^\\n]*\\n(?:[ \\t]*\\n)*[ \\t]+\\S`, 'mi').test(frontmatter);
      if (!value || /^(?:''|""|null|~)$/i.test(value) || value.startsWith('#') || (blockScalar && !hasBlockValue)) {
        warnings.push(`Project agent lacks a nonempty frontmatter ${field}: ${file}`);
      }
    }
  }
  if ((!file.startsWith('.omp/rules/') || isOwnedRouter(file, content)) && !/^\s*description\s*:/mi.test(frontmatter)) {
    warnings.push(`On-demand surface lacks a frontmatter description: ${file}`);
  }
  if (isOwnedRouter(file, content) && /^\s*alwaysApply\s*:\s*true\s*$/mi.test(frontmatter)) {
    warnings.push(`Routing rule must not use alwaysApply because its full body would load every turn: ${file}`);
  }
}

const normalizedLines = new Map();
for (const file of routingSurfaces) {
  for (const rawLine of readSurface(file).split(/\r?\n/)) {
    const line = rawLine.trim().replace(/\s+/g, ' ');
    if (line.length < 100 || /^[-|#`]/.test(line) || !/[a-z]/i.test(line)) continue;
    if (!normalizedLines.has(line)) normalizedLines.set(line, new Set());
    normalizedLines.get(line).add(file);
  }
}
for (const [line, files] of normalizedLines) {
  if (files.size > 1)
    warnings.push(`Substantial instruction line is duplicated in ${[...files].join(', ')}: ${line.slice(0, 120)}`);
}

function findGeneratedNodes(directory) {
  for (const entry of inventory.read(directory)) {
    const full = path.join(directory, entry.name);
    if (entry.name === '.git' || isDependencyOwnedPath(path.relative(projectRoot, full), gitignoreRules)) continue;
    if (entry.isDirectory()) findGeneratedNodes(full);
    else if (entry.isFile() && entry.name === 'AGENTS.md') {
      const rel = relative(full);
      const projectRelative = toPosix(path.relative(projectRoot, full));
      if (isIgnored(projectRelative, { gitignoreRules })) {
        errors.push(`Context node is inside generated or ignored output: ${rel}`);
      }
    }
  }
}
findGeneratedNodes(target);

const rootContent = read(path.join(target, '.omp/AGENTS.md'));
const rulesContent = read(path.join(target, '.omp/RULES.md'));
const ruleShadowing = ompRuleShadowing(target);
warnings.push(...ruleShadowing.findings);
warnings.push(...ruleShadowing.warnings);
const hasSpecFirstSystem = specification.exists;
errors.push(...requiredSurfaceIssues(target, intentConfig, hasSpecFirstSystem));
const guidanceLines = withoutFencedBlocks(rootContent).split(/\r?\n/).filter(line =>
  /\b(?:read|consult|see|follow|load|use)\b/i.test(line));
for (const name of ['AGENTS.md', '.agents/AGENTS.md', '.agent/AGENTS.md']) {
  const guide = name === 'AGENTS.md' ? compatibilityRoot : read(path.join(target, name));
  const label = name === 'AGENTS.md' ? 'standalone AGENTS.md' : name;
  const rootRoutes = guidanceLines.filter(line => name === 'AGENTS.md'
    ? /\b(?:standalone(?: root)?|repository[- ]root|root(?:-level)?)\s+\x60?(?:\.\/)?AGENTS\.md\b|\]\(\.\.\/AGENTS\.md(?:#[^)]*)?\)/i.test(line)
    : line.includes(name));
  if (guide.trim() && guide.trim() !== rootContent.trim() && !/^\s*(?:#.*\n+)?(?:See|Read) [`]?\.omp\/AGENTS\.md[`]?.?\s*$/i.test(guide) && rootContent.trim()) {
    if (!rootRoutes.length) warnings.push('OMP root shadows ' + label + '; route its needed human or provider-managed guidance explicitly and verify effective loading.');
    else {
      const graph = /\b(?:gortex|code[- ]graph|graph)\b/i;
      const memory = /\b(?:hindsight|durable memory|memory provider|memory tools?)\b/i;
      const generalRoute = rootRoutes.some(line => !graph.test(line) && !memory.test(line) && !/managed (?:block|region)/i.test(line));
      if (!generalRoute) for (const [name, pattern] of [['graph', graph], ['memory', memory]]) {
        if (pattern.test(stripRecognizedManagedBlocks(guide)) && !rootRoutes.some(line => pattern.test(line))) {
          warnings.push(`Check the explicit ${name} route to human-authored guidance in shadowed ${label}.`);
        }
      }
    }
  }
}

for (const [defaultOwner, equivalentOwner] of Object.entries(intentConfig.documentEquivalents)) {
  const equivalentPath = path.join(target, equivalentOwner);
  if (!existsSync(equivalentPath)) {
    warnings.push(`Declared equivalent owner does not exist for ${defaultOwner}: ${equivalentOwner}`);
  }
  if (equivalentOwner !== defaultOwner && existsSync(path.join(target, defaultOwner))) {
    warnings.push(`Both default and declared equivalent owner exist; reconcile duplicate ownership: ${defaultOwner}, ${equivalentOwner}`);
  }
  const docsRouter = resolvedDocumentOwner('docs/AGENTS.md', intentConfig);
  const routingText = `${rootContent}\n${read(path.join(target, docsRouter))}`;
  if (existsSync(equivalentPath) && !routingText.includes(equivalentOwner)) {
    warnings.push(`Declared equivalent owner is not routed from root/docs ownership maps: ${equivalentOwner}`);
  }
}

for (const specFile of specFiles) {
  const content = read(path.join(target, specFile));
  if (specificationExecutionHeadings(content).length > 0) {
    errors.push(`Approved specification contains execution-status section: ${specFile}`);
  }
  if (
    specification.specificationProfile === 'unified' &&
    specFile === specification.rootRelative &&
    fileSize(path.join(target, specFile)) >= 20_000 &&
    !existsSync(path.join(target, resolvedDocumentOwner('docs/SPEC_INDEX.md', intentConfig)))
  ) {
    warnings.push(`Comprehensive specification lacks targeted navigation index: ${specFile}`);
  }
}

if (hasSpecFirstSystem) {
  for (const defaultOwner of requiredDocumentOwners(intentConfig)) {
    const file = resolvedDocumentOwner(defaultOwner, intentConfig);
    if (!existsSync(path.join(target, file))) {
      warnings.push(
        `Spec-first ${intentConfig.documentProfile} document profile is missing canonical owner: ${file} (default role: ${defaultOwner})`,
      );
    }
  }

  if (!rootContent.includes(specification.rootRelative)) {
    warnings.push(`Root context does not route the canonical specification root: ${specification.rootRelative}`);
  }
  if (!/(?:immutable|read-only).{0,100}spec|spec.{0,100}(?:immutable|read-only)/is.test(rootContent)) {
    warnings.push('Root context does not clearly protect the approved specification as immutable/read-only.');
  }
  if (!/(?:authorized|approved).{0,60}amendment|amendment.{0,60}(?:authorized|approved)/i.test(rootContent + rulesContent)) {
    warnings.push('Root/sticky context does not route specification changes through authorized amendment.');
  }

  for (const route of INTENT_LAYER_WORKFLOW_COMMANDS) {
    if (!rootContent.includes(route)) warnings.push(`Root context does not route required Intent Layer workflow: ${route}`);
  }
  const specificationIndexOwner = resolvedDocumentOwner('docs/SPEC_INDEX.md', intentConfig);
  if (existsSync(path.join(target, specificationIndexOwner)) && !rootContent.includes(specificationIndexOwner)) {
    warnings.push(`Root context does not route targeted specification loading through \`${specificationIndexOwner}\`.`);
  }
}

const checkpointOwner = resolvedDocumentOwner('docs/CURRENT_TASK.md', intentConfig);
const checkpointFile = path.join(target, checkpointOwner);
if (existsSync(checkpointFile) && read(checkpointFile).split(/\r?\n/).length >= 100) {
  warnings.push(`Volatile task checkpoint is not fewer than 100 lines: ${checkpointOwner}`);
}

const progressOwner = resolvedDocumentOwner('docs/PROGRESS.md', intentConfig);
const progressFile = path.join(target, progressOwner);
if (existsSync(progressFile)) {
  const progressContent = read(progressFile);
  const checklistRows = [...progressContent.matchAll(/^\s*[-*]\s+\[[ xX]\]/gm)].length;
  const datedHeadings = [...progressContent.matchAll(/^#{2,6}\s+\d{4}-\d{2}-\d{2}\b/gm)].length;
  if (checklistRows > 5) warnings.push('Progress owner appears to duplicate a detailed phase checklist.');
  if (datedHeadings > 3 || progressContent.split(/\r?\n/).length > 250) {
    warnings.push('Progress owner appears to contain chronology; move history outside routine loading.');
  }
}

const roadmapOwner = resolvedDocumentOwner('docs/ROADMAP.md', intentConfig);
const roadmapFile = path.join(target, roadmapOwner);
if (
  existsSync(roadmapFile) &&
  /\|\s*(?:complete|completed|in progress|not started|blocked)\s*\|/i.test(read(roadmapFile))
) {
  warnings.push('Roadmap appears to duplicate current phase status; current state belongs in progress owner.');
}

for (const phaseFile of phaseFiles) {
  const content = read(path.join(target, phaseFile));
  const planState = phasePlanState(content, phaseFile, { repository: target });
  if (planState.baselineProblem && (!planState.matrix || !planState.blocks.length)) {
    warnings.push(planState.baselineProblem + ': ' + phaseFile);
  }
  if (planState.migrationNeeded) unverifiedEvidence.add('Migrate and revalidate before next use: ' + phaseFile);
  const history = checklistHistory(target, path.join(target, phaseFile));
  errors.push(...historyIssues(content, history.completed).map(issue => `${phaseFile}: ${issue}`));
  if (history.status !== 'available') unverifiedEvidence.add(`Checklist history ${history.status}: ${phaseFile}`);
  if (!['active', 'completed'].includes(planState.lifecycle)) {
    const message = `Unknown delivery lifecycle: ${phaseFile}; resolve historical ownership before use`;
    if (planState.matrix || planState.blocks.length) warnings.push(message);
    else unverifiedEvidence.add(message);
  }
  // Legacy plans have no row-level locators. Archived plans use historical evidence.
  if (!planState.matrix && planState.lifecycle !== 'completed') {
    if (specification.specificationProfile === 'modular') {
      const moduleMention = specification.modules.some(
        (module) => content.includes(module.moduleId) || content.includes(module.relativePath),
      );
      const exactLocator = hasExactSpecificationLocator(content);
      if (!moduleMention || !exactLocator) {
        warnings.push(
          `Modular phase checklist must cite a declared module ID or path plus an exact heading or requirement ID: ${phaseFile}`,
        );
      }
    } else if (!/(?:SPEC|specification).{0,80}(?:section|heading|requirement|version|status)/is.test(content)) {
      warnings.push(`Phase checklist lacks clear specification traceability: ${phaseFile}`);
    }
  }
  if (!/\bAcceptance\b/i.test(content) || !/\bEvidence\b/i.test(content)) {
    warnings.push(`Phase checklist lacks acceptance or evidence structure: ${phaseFile}`);
  }

  const matrix = planState.matrix;
  if (matrix && planState.lifecycle !== 'completed') {
    planState.approvalRecord = parsedArguments.approvalRecord;
    const pins = new Map();
    warnings.push(...activeScopeIssues(content, planState, target, specification, path.join(target, phaseFile), pins));
    if (['PASS', 'PASS_WITH_WARNINGS'].includes(planState.status)) warnings.push(...(planState.reviewIssues || []));
    for (const { reason } of planState.confirmations || []) {
      unverifiedEvidence.add(`User confirmation required before implementation of ${phaseFile}: ${reason}`);
    }
    if (planState.scopeCoverage === 'semantic review required') {
      unverifiedEvidence.add(`Canonical assignment coverage requires semantic review: ${phaseFile}`);
    }
    if (['PASS', 'PASS_WITH_WARNINGS'].includes(planState.status)) {
      for (const issue of compareBasis(planState.blocks[0], pins)) {
        if (issue.startsWith('Canonical section hashes missing')) unverifiedEvidence.add(`${phaseFile}: ${issue}`);
        else warnings.push(`${phaseFile}: ${issue}`);
      }
    }
  }
  if (planState.lifecycle === 'completed') {
    if (!planState.archiveConsistent) {
      if (/^Archive seal:[ \t]*(?!pending[ \t]*$)\S+/mi.test(withoutFencedBlocks(content))) errors.push(`Invalid sealed archive: ${phaseFile}`);
      else if (/^Archive seal:[ \t]*pending[ \t]*$/mi.test(withoutFencedBlocks(content))) {
        unverifiedEvidence.add('Pending ' + (planState.modern ? 'v3' : 'legacy') + ' seal, verify the interrupted closeout before finishing: ' + phaseFile);
      } else if (planState.modern) errors.push('Missing v3 archive seal: ' + phaseFile);
      else unverifiedEvidence.add(`Legacy/unsealed archive: ${phaseFile}; retain its original bytes`);
    }
    const gaps = new Set(planState.proofIssues);
    if (!parsedArguments.verbose && gaps.size > 1 && !planState.modern && !/^Archive seal:/im.test(withoutFencedBlocks(content))) {
      historicalGroups.set(phaseFile, gaps.size);
    } else {
      for (const issue of gaps) unverifiedEvidence.add(`Historical closeout gap in ${phaseFile}: ${issue}`);
    }
  }
  for (const issue of planState.fieldIssues) {
    if (planState.blocks.length) warnings.push(`Invalid phase validation field in ${phaseFile}: ${issue}`);
  }
  const validation = planState.blocks[0];
  if (planState.blocks.length > 1) {
    warnings.push(`Phase checklist must contain exactly one formal validation block: ${phaseFile}`);
  }
  if (planState.headingIssues.length > 0) {
    warnings.push(`Phase plan validation heading must be the exact H2 "Phase plan validation": ${phaseFile}`);
  }
  if ((matrix === undefined) !== (validation === undefined)) {
    warnings.push(`Phase checklist must keep its requirement matrix and formal validation block together: ${phaseFile}`);
  }
  if (matrix !== undefined && validation !== undefined) {
    const annotations = legacyMatrixReview(target, path.join(target, phaseFile), content, planState, history);
    if (annotations.length) {
      for (const note of annotations) unverifiedEvidence.add('Legacy matrix annotation in ' + phaseFile + ': ' + note);
    } else warnings.push(...planState.matrixIssues.map(issue => `${issue}: ${phaseFile}`));
    for (const [field, value] of [
      ['Status', planState.status],
      ['Validated plan digest', planState.recordedDigest],
      ['Specification basis', planState.specificationBasis],
      ['Repository evidence basis', planState.repositoryEvidenceBasis],
      ['Blocking findings', planState.blockingFindings],
      ['Non-blocking warnings', planState.nonBlockingWarnings],
      ['Validated at', planState.validatedAt],
      ['Revalidation triggers', planState.revalidationTriggers],
    ]) {
      if (value === 'MISSING') {
        warnings.push(`Phase plan validation block lacks field "${field}": ${phaseFile}`);
      }
    }
    const status = planState.status;
    if (status && !['NOT_VALIDATED', 'PASS', 'PASS_WITH_WARNINGS', 'FAIL'].includes(status)) {
      warnings.push(`Phase plan validation status is invalid (${status}): ${phaseFile}`);
    }
    if ((status === 'PASS' || status === 'PASS_WITH_WARNINGS') && !/^sha256:[a-f0-9]{64}$/.test(planState.recordedDigest)) {
      warnings.push(`Passing phase plan validation lacks a SHA-256 plan digest: ${phaseFile}`);
    }
    if ((status === 'PASS' || status === 'PASS_WITH_WARNINGS') && !planState.validationConsistent && !annotations.length) {
      warnings.push('Passing phase validation is not internally consistent: ' + phaseFile);
    }
    if ((status === 'PASS' || status === 'PASS_WITH_WARNINGS') && !planState.digestMatches) {
      warnings.push(`Passing phase plan validation digest does not match normalized plan content: ${phaseFile}`);
    }
  }
}

for (const defaultOwner of ['docs/SCENARIOS.md', 'docs/GLOSSARY.md']) {
  const file = resolvedDocumentOwner(defaultOwner, intentConfig);
  if (!existsSync(path.join(target, file))) continue;
  const content = read(path.join(target, file));
  if (!/\bSPEC(?:IFICATION)?\b/i.test(content) && !content.includes(specification.rootRelative)) {
    warnings.push(`${file} does not clearly point to the canonical specification.`);
  }
  if (specification.specificationProfile === 'modular') {
    const moduleMention = specification.modules.some(
      (module) => content.includes(module.moduleId) || content.includes(module.relativePath),
    );
    if (!moduleMention || !hasExactSpecificationLocator(content)) {
      warnings.push(`${file} must use module ID or path plus heading or requirement traceability for modular specifications.`);
    }
  }
}

if (/\/intent-layer-omp:delegate-task\b|agent:\/\/|history:\/\/|tasks\[\]|task\.maxConcurrency/i.test(rulesContent)) {
  warnings.push('Sticky `.omp/RULES.md` contains delegation mechanics; keep one short route in `.omp/AGENTS.md` instead.');
}

for (const localAgent of localAgents) {
  const localFile = path.join(target, localAgent);
  let routed = rootContent.includes(localAgent);
  let parent = path.dirname(localFile);
  while (!routed && parent.startsWith(target) && parent !== target) {
    parent = path.dirname(parent);
    const parentNode = path.join(parent, 'AGENTS.md');
    if (parentNode !== localFile && existsSync(parentNode)) {
      const relativeFromParent = toPosix(path.relative(parent, localFile));
      routed = read(parentNode).includes(relativeFromParent) || read(parentNode).includes(localAgent);
    }
  }
  if (!routed && !/ancestor[^\n]{0,100}AGENTS\.md|AGENTS\.md[^\n]{0,100}ancestor/i.test(rootContent)) warnings.push(`Local context node is not routed from the OMP root or a parent node: ${localAgent}`);
}

console.log('=== OMP Context Validation ===');
console.log(`target: ${target}`);
console.log(`strict: ${strict}`);
console.log(`document_profile: ${intentConfig.documentProfile}`);
console.log(`specification_root: ${specification.rootRelative}`);
console.log(`specification_profile: ${specification.specificationProfile}`);
console.log(`specification_files: ${specification.declaredFiles.length}`);
console.log(`specification_files_checked: ${specification.canonicalFiles.length}`);
console.log(`specification_integrity_scope: ${specification.integrityScope}`);
console.log('kavash_validation: not_run_by_intent_layer');
console.log(`owner_absence_waivers: ${Object.keys(intentConfig.ownerAbsenceWaivers).length}`);
console.log(`ignore_engine: ${gitignoreRules.usedGit ? 'git' : 'nested-gitignore-fallback'}`);
console.log(`active_omp_agent_directory_source: ${ruleShadowing.source}`);
console.log(`sticky_rule_shadowing_findings: ${ruleShadowing.findings.length}`);
const alternateRoots = ROOT_CONTEXT_CANDIDATES.filter(file =>
  !['.omp/AGENTS.md', '.omp/RULES.md', 'AGENTS.md'].includes(file) && existsSync(path.join(target, file))
);
if (alternateRoots.length) console.log(`other_root_context_candidates: ${alternateRoots.join(', ')} (verify applicable provider routes in the effective session)`);
console.log(`external_rule_source_tokens: ${externalRuleTokens}`);
console.log(`active_context_files_checked: ${active.length}`);
console.log(`errors: ${errors.length}`);
for (const issue of errors) console.log(`  ERROR: ${issue}`);
console.log(`warnings: ${warnings.length}`);
for (const issue of warnings) console.log(`  WARN: ${issue}`);
console.log(`budget_advisories: ${budgetAdvisories.length}`);
for (const issue of budgetAdvisories) console.log(`  ADVISORY: ${issue}`);
const groupedCount = [...historicalGroups.values()].reduce((sum, count) => sum + count, 0);
console.log(`unverified_evidence: ${unverifiedEvidence.size + groupedCount}`);
for (const issue of unverifiedEvidence) console.log(`  REVIEW: ${issue}`);
if (groupedCount) {
  console.log(`historical_closeout_details: ${groupedCount} grouped below (use --verbose for individual findings)`);
  for (const [file, count] of historicalGroups) console.log(`  REVIEW: Historical closeout gaps in ${file}: ${count}`);
}
console.log(`unverified_commands: ${unverified.length}`);
for (const issue of unverified) console.log(`  REVIEW: ${issue}`);
console.log('context_budget_scope: raw repository files only; inspect effective OMP prompt for imports, provider guidance, memory, skills, and loaded references');
console.log('semantic_review_required: true');
console.log(
  'note: structural and freshness checks cannot prove semantic truth; verify ownership and claims against code and canonical docs.',
);

if (errors.length > 0 || (strict && warnings.length > 0)) process.exitCode = 1;
