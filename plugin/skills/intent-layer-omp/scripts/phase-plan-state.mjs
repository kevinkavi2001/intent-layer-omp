#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  fencedLineMask,
  markdownTargets,
  loadIntentLayerConfig,
  ownerPathIssues,
  resolveSpecification,
  requirementIds,
  normalizedMarkdownH2Title,
  withoutFencedBlocks,
} from './common.mjs';

import { phaseReferenceState } from './context-freshness.mjs';

function parseArguments(argv) {
  let fileArgument;
  let repositoryArgument;
  let check = false;
  let archive = false;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--check') check = true;
    else if (argument === '--archive') archive = true;
    else if (argument === '--repository') {
      repositoryArgument = argv[index + 1];
      if (!repositoryArgument) {
        console.error('--repository requires a directory path.');
        process.exit(2);
      }
      index += 1;
    } else if (argument.startsWith('--repository=')) {
      repositoryArgument = argument.slice('--repository='.length);
      if (!repositoryArgument) {
        console.error('--repository requires a directory path.');
        process.exit(2);
      }
    } else if (argument === '-h' || argument === '--help') {
      console.log('Usage: node phase-plan-state.mjs <phase-checklist.md> [--repository <path>] [--check] [--archive]');
      process.exit(0);
    } else if (argument.startsWith('-')) {
      console.error(`Unknown option: ${argument}`);
      process.exit(2);
    } else if (fileArgument === undefined) fileArgument = argument;
    else {
      console.error(`Unexpected argument: ${argument}`);
      process.exit(2);
    }
  }
  if (!fileArgument) {
    console.error('Phase checklist path is required.');
    console.error('Usage: node phase-plan-state.mjs <phase-checklist.md> [--repository <path>] [--check] [--archive]');
    process.exit(2);
  }
  const repository = repositoryArgument ? path.resolve(repositoryArgument) : undefined;
  return {
    file: path.isAbsolute(fileArgument) ? path.resolve(fileArgument) : path.resolve(repository || '.', fileArgument),
    repository,
    check,
    archive,
  };
}

export function validationBlocks(content) {
  const lines = String(content ?? '').replace(/\r\n/g, '\n').split('\n');
  const fenced = fencedLineMask(lines);
  const blocks = [];
  let collected;
  let inside = false;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (fenced[index]) {
      if (inside) collected.push(line);
      continue;
    }
    const title = normalizedMarkdownH2Title(line);
    if (title !== undefined) {
      if (inside) blocks.push(collected.join('\n'));
      inside = title === 'phase plan validation';
      collected = inside ? [] : undefined;
      continue;
    }
    if (inside) collected.push(line);
  }
  if (inside) blocks.push(collected.join('\n'));
  return blocks;
}

export function validationBlock(content) {
  return validationBlocks(content)[0] ?? '';
}

export function normalizedPlanContent(content) {
  const lines = String(content ?? '').replace(/\r\n/g, '\n').split('\n');
  const fenced = fencedLineMask(lines);
  const output = [];
  let excluded = false;
  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    if (!fenced[index]) {
      const title = normalizedMarkdownH2Title(rawLine);
      if (title !== undefined) {
        excluded = title === 'phase plan validation' || title === 'completion evidence';
        if (excluded) continue;
      }
    }
    if (excluded) continue;
    if (fenced[index]) {
      output.push(rawLine);
      continue;
    }
    let line = rawLine.replace(/[ \t]+$/g, '');
    line = line.replace(/^(\s*[-*]\s+)\[[ xX]\]/, '$1[ ]');
    line = line.replace(/^(\s*-\s+Evidence:)\s*.*$/i, '$1');
    if (line || (output.length && output.at(-1) !== '')) output.push(line);
  }
  if (output.at(-1) === '') output.pop();
  return `${output.join('\n')}\n`;
}

export function planDigest(content) {
  return `sha256:${createHash('sha256').update(normalizedPlanContent(content), 'utf8').digest('hex')}`;
}

export function validationField(block, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = [...withoutFencedBlocks(block).matchAll(new RegExp(`^${escaped}:[ \\t]*(.*?)[ \\t]*$`, 'gim'))];
  return matches.length === 1 ? matches[0][1] : undefined;
}

export const VALIDATION_FIELDS = Object.freeze([
  'Status', 'Validated plan digest', 'Specification basis', 'Repository evidence basis',
  'Blocking findings', 'Non-blocking warnings', 'Validated at', 'Revalidation triggers',
]);

export function validationFieldIssues(block) {
  const lines = withoutFencedBlocks(block).split(/\r?\n/);
  return VALIDATION_FIELDS.flatMap((name) => {
    const matches = lines.filter((line) => line.toLowerCase().startsWith(`${name.toLowerCase()}:`));
    if (matches.length !== 1) return [`${name}: expected one field, found ${matches.length}`];
    return matches[0].slice(name.length + 1).trim() ? [] : [`${name}: empty value`];
  });
}

export function nearValidationHeadings(content) {
  return withoutFencedBlocks(content)
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(normalizedMarkdownH2Title)
    .filter((title) => title?.startsWith('phase plan validation') && title !== 'phase plan validation');
}

function h2Section(content, expectedTitle) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const visibleLines = withoutFencedBlocks(content).split('\n');
  const collected = [];
  let inside = false;
  for (let index = 0; index < lines.length; index += 1) {
    const title = normalizedMarkdownH2Title(visibleLines[index]);
    if (title !== undefined) {
      if (inside) break;
      inside = title === expectedTitle.toLowerCase();
      continue;
    }
    if (inside) collected.push(visibleLines[index]);
  }
  return inside || collected.length > 0 ? collected.join('\n') : undefined;
}

export function matrixRows(section) {
  if (!section) return [];
  return section
    .split(/\r?\n/)
    .filter((line) => /^\s*\|/.test(line))
    .map((line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((cell) => cell.trim()))
    .filter((cells) => cells[0] !== 'Requirement/constraint' && !cells.every((cell) => /^:?-{3,}:?$/.test(cell)));
}

function matrixIssues(matrix, visibleContent) {
  if (matrix === undefined) return ['Missing requirement implementation matrix'];
  const warnings = [];
  const columns = ['Requirement/constraint', 'Exact canonical source', 'Required closure', 'Current repository evidence', 'Planned target', 'Verification', 'Work package/disposition'];
  const header = matrix.split('\n').find(line => /^\s*\|/.test(line)) || '';
  const names = header.trim().replace(/^\||\|$/g, '').split('|').map(name => name.trim());
  for (const column of columns) {
    if (!names.includes(column)) warnings.push(`Phase requirement matrix lacks column "${column}"`);
  }
  if (names.length !== columns.length || columns.some((column, index) => column !== names[index])) {
    warnings.push('Phase requirement matrix has missing, reordered, or unexpected columns');
  }
  const matrixCount = visibleContent.split('\n').filter(line => normalizedMarkdownH2Title(line) === 'requirement implementation matrix').length;
  if (matrixCount !== 1) warnings.push('Expected exactly one requirement implementation matrix');
  const rows = matrixRows(matrix);
  const matrixLabels = new Set();
  const matrixEntries = [];
  if (rows.length === 0) warnings.push(`Phase requirement matrix has no implementation rows`);
  for (const row of rows) {
    const label = row[0] || '(unlabeled row)';
    if (row.length !== 7) {
      warnings.push(`Phase requirement matrix row must have seven fields (${label})`);
      continue;
    }
    if (!row[0] || !row[1] || !row[3] || !row[4]) warnings.push(`Phase matrix row lacks a label, source, current evidence, or planned target (${label})`);
    if (!row[2] || /^(?:pending|tbd|unknown)$/i.test(row[2])) {
      warnings.push(`Phase requirement matrix row lacks required closure (${label})`);
    }
    if (!row[5] || /^(?:pending|tbd|unknown|none)$/i.test(row[5])) {
      warnings.push(`Phase requirement matrix row lacks verification evidence (${label})`);
    }
    if (matrixLabels.has(label)) warnings.push(`Phase requirement matrix has duplicate row label (${label})`);
    matrixLabels.add(label);
    const packageIds = row[6].match(/\bWP-[A-Z0-9._-]+\b/gi) ?? [];
    const noChange = row[6].match(/\b(?:no[- ]change|not applicable|n\/a)\b/i);
    if (packageIds.length === 0 && !noChange) {
      warnings.push(`Phase requirement matrix row has no work-package or no-change disposition (${label})`);
    } else if (packageIds.length === 0 && noChange) {
      const reason = row[6].replace(noChange[0], '').replace(/^[\s:;,.()\-]+|[\s:;,.()\-]+$/g, '');
      if (reason.length < 5) warnings.push(`Phase requirement matrix no-change disposition lacks evidence (${label})`);
    }
    matrixEntries.push({ label, packageIds });
    for (const packageId of packageIds) {
      const escaped = packageId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (!new RegExp(`^ {0,3}###\\s+${escaped}(?::|\\s|$)`, 'im').test(visibleContent)) {
        warnings.push(`Phase requirement matrix has orphan work-package disposition ${packageId} (${label})`);
      }
    }
  }
  const workPackageSections = [...visibleContent.matchAll(/^ {0,3}###\s+(WP-[A-Z0-9._-]+)(?::|\s|$)([\s\S]*?)(?=^ {0,3}###\s+|^ {0,3}##\s+|(?![\s\S]))/gim)];
  const workPackageRows = new Map();
  const workPackageIds = new Set();
  const matrixEntriesByLabel = new Map(matrixEntries.map((entry) => [entry.label, entry]));
  for (const match of workPackageSections) {
    const packageId = match[1].toUpperCase();
    if (workPackageIds.has(packageId)) warnings.push(`Phase checklist has duplicate work-package ID (${match[1]})`);
    workPackageIds.add(packageId);
    const mapping = match[2].match(/^\s*-\s+Requirement rows:\s*(\S.*)$/im)?.[1]?.trim();
    if (!mapping) {
      warnings.push(`Phase work package has no requirement-row mapping (${match[1]})`);
      continue;
    }
    const labels = mapping.split(/[,;]/).map((label) => label.trim()).filter(Boolean);
    workPackageRows.set(match[1].toUpperCase(), new Set(labels));
    for (const label of labels) {
      if (!matrixLabels.has(label)) {
        warnings.push(`Phase work package maps unknown requirement row ${label} (${match[1]})`);
        continue;
      }
      const assignedPackages = matrixEntriesByLabel.get(label)?.packageIds.map((packageId) => packageId.toUpperCase()) ?? [];
      if (!assignedPackages.includes(match[1].toUpperCase())) {
        warnings.push(`Phase work package maps row ${label} not assigned to it by the matrix (${match[1]})`);
      }
    }
  }
  for (const entry of matrixEntries) {
    for (const packageId of entry.packageIds) {
      const mappedRows = workPackageRows.get(packageId.toUpperCase());
      if (mappedRows && !mappedRows.has(entry.label)) {
        warnings.push(`Phase matrix row ${entry.label} is not mapped back from ${packageId}`);
      }
    }
  }
  return warnings;
}

// Each semicolon-separated locator has its own owner. Accept exact heading
// and ID locators as well as module-or-path#fragment and Markdown links.
export function canonicalRowIssues(matrix, repository, checklist, specification) {
  if (!matrix || !specification.exists) return [];
  const issues = [];
  const owners = new Map([[specification.rootRelative, specification.rootRelative]]);
  for (const module of specification.modules) {
    owners.set(module.moduleId, module.relativePath);
    owners.set(module.relativePath, module.relativePath);
  }
  const files = new Set(specification.canonicalFiles);
  const targets = new Map();
  for (const [label, source, closure] of matrixRows(matrix)) {
    for (const [kind, cell] of [['source', source], ['closure', closure]]) {
      if (!cell) continue;
      if (kind === 'closure' && /^(?:none|n\/a)\s*[-:]\s*\S/i.test(cell)) continue;
      for (const locator of cell.split(/\s*;\s*/)) {
        const clean = locator.replace(/`/g, '').trim();
        const link = clean.match(/^\[[^\]]*\]\(([^)\s]+)#([^)\s]+)\)$/);
        const compact = clean.match(/^([^\s#]+)#([^\s#]+)$/);
        let owner;
        let anchor;
        if (link || compact) {
          const [, name, fragment] = link || compact;
          if (link) {
            let decoded;
            try { decoded = decodeURIComponent(name); } catch { decoded = name; }
            owner = path.relative(repository, path.resolve(path.dirname(checklist), decoded)).split(path.sep).join('/');
          } else {
            owner = owners.get(name);
          }
          anchor = fragment;
        } else {
          const words = [...clean.split(/[\s,()]+/), ...Array.from(locator.matchAll(/`([^`]+)`/g), match => match[1])];
          const mentioned = [...new Set(words.map(word => owners.get(word)).filter(Boolean))];
          if (mentioned.length === 1) owner = mentioned[0];
          else if (!mentioned.length && specification.specificationProfile === 'unified' && !clean.includes('.md')) owner = specification.rootRelative;
        }
        const failure = () => issues.push(`Unresolved canonical ${kind} for ${label}: ${locator}`);
        if (!files.has(owner)) { failure(); continue; }
        if (!targets.has(owner)) targets.set(owner, markdownTargets(readFileSync(path.join(repository, owner), 'utf8')));
        const page = targets.get(owner);
        if (anchor) {
          try { anchor = decodeURIComponent(anchor); } catch { failure(); continue; }
          if (!page.anchors.has(anchor) && !page.ids.has(anchor)) failure();
          continue;
        }
        const headings = [...locator.matchAll(/\bheading\s+`([^`]+)`/gi)].map(match => match[1].toLowerCase());
        const ids = requirementIds(locator.replace(/\bheading\s+`[^`]+`/gi, ''));
        if ((!ids.length && !headings.length) || ids.some(id => !page.ids.has(id)) || headings.some(title => !page.headings.has(title))) failure();
      }
    }
  }
  return issues;
}

export function phasePlanState(content) {
  const digest = planDigest(content);
  const blocks = validationBlocks(content);
  const block = blocks[0] ?? '';
  const fieldIssues = validationFieldIssues(block);
  const status = validationField(block, 'Status') || 'MISSING';
  const recordedDigest = validationField(block, 'Validated plan digest') || 'MISSING';
  const specificationBasis = validationField(block, 'Specification basis') || 'MISSING';
  const repositoryEvidenceBasis = validationField(block, 'Repository evidence basis') || 'MISSING';
  const blockingFindings = validationField(block, 'Blocking findings') || 'MISSING';
  const nonBlockingWarnings = validationField(block, 'Non-blocking warnings') || 'MISSING';
  const validatedAt = validationField(block, 'Validated at') || 'MISSING';
  const revalidationTriggers = validationField(block, 'Revalidation triggers') || 'MISSING';
  const isPending = (value) => /^(?:MISSING|pending|tbd|unknown)$/i.test(value.trim());
  const acceptedStatus = status === 'PASS' || status === 'PASS_WITH_WARNINGS';
  const digestMatches = recordedDigest === digest;
  const validationFieldsComplete = [
    specificationBasis,
    repositoryEvidenceBasis,
    blockingFindings,
    nonBlockingWarnings,
    validatedAt,
    revalidationTriggers,
  ].every((value) => !isPending(value));
  const noBlockingFindings = /^none\.?$/i.test(blockingFindings.trim());
  const warningsMatchStatus =
    (status === 'PASS' && /^none\.?$/i.test(nonBlockingWarnings.trim())) ||
    (status === 'PASS_WITH_WARNINGS' && !/^none\.?$/i.test(nonBlockingWarnings.trim()) && !isPending(nonBlockingWarnings));
  const headingIssues = nearValidationHeadings(content);
  const lifecycle = phaseReferenceState(content).lifecycle;
  const matrix = h2Section(content, 'requirement implementation matrix');
  const issues = matrixIssues(matrix, withoutFencedBlocks(content));
  const validationConsistent =
    blocks.length === 1 &&
    headingIssues.length === 0 &&
    fieldIssues.length === 0 &&
    acceptedStatus &&
    digestMatches &&
    validationFieldsComplete &&
    noBlockingFindings &&
    warningsMatchStatus && issues.length === 0;
  return {
    lifecycle, matrix, matrixIssues: issues, validationConsistent,
    digest,
    blocks,
    status,
    recordedDigest,
    specificationBasis,
    repositoryEvidenceBasis,
    validationFieldsComplete,
    blockingFindings,
    nonBlockingWarnings,
    validatedAt,
    revalidationTriggers,
    warningsMatchStatus,
    digestMatches,
    headingIssues,
    fieldIssues,
    implementationReady: validationConsistent && lifecycle === 'active',
    archiveConsistent: validationConsistent && lifecycle === 'completed',
  };
}

function main() {
  const options = parseArguments(process.argv.slice(2));
  if (!existsSync(options.file) || !statSync(options.file).isFile()) {
    console.error(`Phase checklist not found: ${options.file}`);
    process.exit(2);
  }
  if (options.repository && (!existsSync(options.repository) || !statSync(options.repository).isDirectory())) {
    console.error(`Repository directory not found: ${options.repository}`);
    process.exit(2);
  }
  if (options.repository) {
    const relative = path.relative(realpathSync(options.repository), realpathSync(options.file));
    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
      console.error(`Phase checklist is outside the specified repository: ${options.file}`);
      process.exit(2);
    }
  }
  const content = readFileSync(options.file, 'utf8');
  const state = phasePlanState(content);
  if (options.repository && state.lifecycle === 'active') {
    const config = loadIntentLayerConfig(options.repository);
    const spec = resolveSpecification(options.repository, config);
    const issues = canonicalRowIssues(state.matrix, options.repository, options.file, spec);
    if (!spec.exists) issues.push('Missing canonical specification for this repository');
    state.matrixIssues.push(...config.warnings, ...spec.warnings, ...ownerPathIssues(options.repository, config, spec, options.file), ...issues);
    if (state.matrixIssues.length) state.implementationReady = false;
  }
  console.log('=== Phase Plan State ===');
  console.log(`file: ${options.file}`);
  console.log(`repository: ${options.repository || 'not-specified'}`);
  console.log(`status: ${state.status}`);
  console.log(`validation_block_count: ${state.blocks.length}`);
  console.log(`validation_heading_issue: ${state.headingIssues.join(', ') || 'none'}`);
  console.log(`validation_field_issues: ${state.fieldIssues.join('; ') || 'none'}`);
  console.log(`plan_digest: ${state.digest}`);
  console.log(`recorded_plan_digest: ${state.recordedDigest}`);
  console.log(`plan_digest_matches: ${state.digestMatches}`);
  console.log(`validation_fields_complete: ${state.validationFieldsComplete}`);
  console.log(`blocking_findings: ${state.blockingFindings}`);
  console.log(`warnings_match_status: ${state.warningsMatchStatus}`);
  console.log(`phase_lifecycle: ${state.lifecycle}`);
  for (const issue of state.matrixIssues) console.log(`matrix_issue: ${issue}`);
  console.log(`archive_consistent: ${state.archiveConsistent}`);
  console.log(`implementation_ready: ${state.implementationReady}`);
  console.log('note: digest validity does not prove that specification or repository assumptions remain current.');

  if (options.check && !(options.archive ? state.archiveConsistent : state.implementationReady)) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main();
