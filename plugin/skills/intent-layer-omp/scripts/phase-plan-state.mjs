#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import {
  fencedLineMask,
  markdownTargets,
  normalizeRepositoryRelativePath,
  loadIntentLayerConfig,
  ownerPathIssues,
  resolveSpecification,
  requirementIds,
  normalizedMarkdownH2Title,
  withoutFencedBlocks,
} from './common.mjs';

import { deliveryApproval } from './delivery-approval.mjs';
import { checklistHistory, unchangedSinceCompletion, revisionText, matchesTestedSnapshot, planFieldLines, phaseReferenceState, revisionAvailable, safePlannedPath } from './context-freshness.mjs';

function parseArguments(argv) {
  let fileArgument;
  let repositoryArgument;
  let check = false;
  let archive = false;
  let closeout = false;
  let approvalRecord;
  const confirmed = new Set();
  let printBasis = false;
  let printSeal = false;
  let printProof = false;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--check') check = true;
    else if (argument === '--closeout') closeout = true;
    else if (argument === '--print-basis') printBasis = true;
    else if (argument === '--print-seal') printSeal = true;
    else if (argument === '--print-proof-basis') printProof = true;
    else if (argument.startsWith('--approval-record=') && argument.slice(18)) approvalRecord = path.resolve(argument.slice(18));
    else if (/^--user-confirmed=[a-f0-9]{16}$/.test(argument)) confirmed.add(argument.slice(17));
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
      console.log('Usage: node phase-plan-state.mjs <phase-checklist.md> [--repository <path>] [--approval-record=<file>] [--user-confirmed=<token> ...] [--check] [--archive | --closeout | --print-basis | --print-proof-basis | --print-seal]');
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
    console.error('Usage: node phase-plan-state.mjs <phase-checklist.md> [--repository <path>] [--approval-record=<file>] [--user-confirmed=<token> ...] [--check] [--archive | --closeout | --print-basis | --print-proof-basis | --print-seal]');
    process.exit(2);
  }
  const repository = repositoryArgument ? path.resolve(repositoryArgument) : undefined;
  if ([archive, closeout, printBasis, printProof, printSeal].filter(Boolean).length > 1 || ((closeout || printBasis || printProof || printSeal) && !repository)) {
    console.error('Select one gate mode. Closeout and basis generation require --repository.');
    process.exit(2);
  }
  return {
    closeout, printBasis, printProof, printSeal, approvalRecord, confirmed,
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

function matrixIssues(matrix, visibleContent, annotationReview) {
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
    // Only the historical audit can request a second pass with annotations.
    // Keep the full row label and ID exact, and still check both directions.
    if (annotationReview) {
      for (const [index, label] of labels.entries()) {
        if (matrixLabels.has(label)) continue;
        const base = label.replace(/\(([\w.:-]+)\s+[-\u2013\u2014]\s+[^()]+\)$/, '($1)');
        if (!matrixLabels.has(base)) continue;
        annotationReview.push(packageId + ': ' + label);
        labels[index] = base;
      }
    }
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

function exitGates(content, planned, requireChecked) {
  const issues = [];
  if (withoutFencedBlocks(content).split('\n').filter(line => normalizedMarkdownH2Title(line) === 'exit criteria').length > 1) {
    issues.push('Duplicate exit criteria sections');
  }
  const gates = h2Section(content, 'exit criteria') || '';
  const entries = gates.split('\n').filter(line => line.trim());
  if (!entries.length) issues.push('No explicit exit criteria; identify every mandatory gate before validation');
  const gateIds = new Set();
  for (const line of entries) {
    const gate = line.match(/^\s*[-*]\s+\[([ xX])\]\s+([\w.-]+):\s+(.+)$/);
    if (!gate || !concrete(gate[3])) {
      issues.push('Expected exit criterion: - [ ] GATE-ID: observable criterion');
      continue;
    }
    if (gateIds.has(gate[2]) || planned.has(gate[2])) issues.push(`Duplicate gate or requirement ID: ${gate[2]}`);
    gateIds.add(gate[2]);
    if (requireChecked && gate[1] === ' ') issues.push(`Unchecked exit criterion: ${gate[2]}`);
  }
  return { gateIds, issues };
}

function sha256(value) {
  return 'sha256:' + createHash('sha256').update(value).digest('hex');
}

function jsonField(text, name) {
  try { return JSON.parse(validationField(text, name)); } catch { return undefined; }
}

function normalizedPaths(list) {
  if (!Array.isArray(list) || list.some(name => typeof name !== 'string' ||
    /[:\u0000-\u001f]/.test(name) || normalizeRepositoryRelativePath(name) !== name)) return undefined;
  const identities = list.map(name => process.platform === 'win32' ? name.toLowerCase() : name);
  return new Set(identities).size === list.length ? [...list].sort() : undefined;
}

function prerequisitePaths(plan) {
  if (!/^Prerequisite checklists:/im.test(plan)) return [];
  return normalizedPaths(jsonField(plan, 'Prerequisite checklists'));
}

function testedInputs(proof) {
  const scope = jsonField(proof, 'Tested inputs');
  const paths = normalizedPaths(scope?.paths);
  const deleted = normalizedPaths(scope?.deleted ?? []);
  if (!paths || !deleted || (!paths.length && !deleted.length) || !normalizedPaths([...paths, ...deleted])) return undefined;
  if (scope.excluded === undefined) return { paths, deleted };
  if (!scope.excluded || typeof scope.excluded !== 'object' || Array.isArray(scope.excluded)) return undefined;
  const names = Object.keys(scope.excluded).sort();
  if (!normalizedPaths([...paths, ...deleted, ...names]) ||
      names.some(name => typeof scope.excluded[name] !== 'string' || !concrete(scope.excluded[name]))) return undefined;
  return { paths, deleted, excluded: Object.fromEntries(names.map(name => [name, scope.excluded[name]])) };
}

const evidenceCommitPattern = /^(?:[a-f\d]{7,40}|[a-f\d]{64})$/i;

function baselineIssue({ baselineRevision, baselineDeclarations }, plan, repository) {
  if (!baselineDeclarations) return;
  if (baselineDeclarations > 1) return 'Duplicate Baseline revision declarations. Keep only one in the plan body';
  if (baselineRevision === undefined || !/^Baseline revision:/im.test(plan)) {
    return 'Record Baseline revision: once in the plan body, outside validation and proof';
  }
  if (evidenceCommitPattern.test(baselineRevision)) {
    if (repository && !revisionAvailable(repository, baselineRevision)) {
      return 'Baseline revision is not an available Git commit: ' + baselineRevision;
    }
    return;
  }
  const unavailable = baselineRevision.match(/^unavailable(?:\s*[-:]\s*(.+)|\s+\((.+)\))$/i);
  const reason = (unavailable?.[1] ?? unavailable?.[2])?.trim();
  if (!concrete(reason) || /^<.*>$/.test(reason) || !/[\p{L}\p{N}]/u.test(reason)) {
    return 'Baseline revision requires a Git commit or unavailable - <specific reason>';
  }
}

function evidenceRevisionIssues(repository, content) {
  const { revision } = phaseReferenceState(content);
  if (evidenceCommitPattern.test(revision || '') && !revisionAvailable(repository, revision)) {
    return ['Evidence revision is not an available Git commit: ' + revision];
  }
  return [];
}

function proofBasis(content, inputs, inputDigest) {
  const proof = h2Section(content, 'completion evidence');
  const hashes = jsonField(validationBlock(content), 'Canonical section hashes');
  if (!inputs || !/^sha256:[a-f\d]{64}$/.test(inputDigest || '') ||
    !hashes || typeof hashes !== 'object' || Array.isArray(hashes) || !Object.keys(hashes).length) return undefined;
  const { revision, baselineRevision } = phaseReferenceState(content);
  return sha256(JSON.stringify({
    plan: planDigest(content),
    ...(validationField(normalizedPlanContent(content), 'Delivery format') === 'v3'
      ? { validatedAt: validationField(validationBlock(content), 'Validated at') } : {}),
    sections: Object.keys(hashes).sort().map(name => [name, hashes[name]]),
    revision, baselineRevision, inputs, inputDigest,
    verificationContext: validationField(proof, 'Verification context'),
    rows: matrixRows(proof),
    packageEvidence: [...withoutFencedBlocks(content).matchAll(/^[ \t]*-[ \t]+Evidence:[ \t]*(.*)$/gim)]
      .map(match => match[1].trim()),
    impact: ['Integrated spec impact', 'Applied amendment', 'Amendment approval', 'Revalidated plan digest'].map(name => validationField(proof, name)),
  }));
}

const impactSurfaces = [
  'Canonical requirements and affected origins',
  'Actual consumers and shared contracts',
  'Stored data and external contracts',
  'Open delivery plans and future dependencies',
];

function affectedDeliveries(plan) {
  const entries = jsonField(plan, 'Affected closed deliveries');
  if (!Array.isArray(entries) || entries.some(item => typeof item !== 'string') ||
      new Set(entries).size !== entries.length) return undefined;
  const paths = [];
  for (const entry of entries) {
    const historical = entry.match(/^pre-adoption: (.+)$/);
    if (historical) {
      if (!concrete(historical[1]) || /[\r\n|]/.test(entry)) return undefined;
    } else {
      if (!/\.md$/i.test(entry)) return undefined;
      paths.push(entry);
    }
  }
  return normalizedPaths(paths) && { entries, paths };
}

function impactIssues(plan, affected, file) {
  const followUp = /^CHANGE-/i.test(path.basename(file || '')) || /^#\s+CHANGE-/im.test(plan);
  const table = h2Section(plan, 'follow-up impact');
  if (!followUp && !affected?.entries.length && table === undefined) return [];
  if (plan.split('\n').filter(line => normalizedMarkdownH2Title(line) === 'follow-up impact').length !== 1) {
    return ['Require one Follow-up impact section for this delivery'];
  }
  const [header, ...rows] = matrixRows(table);
  const columns = ['Surface', 'Current evidence', 'Change or regression check', 'Delivery disposition'];
  if (header?.join('|') !== columns.join('|') || rows.length !== impactSurfaces.length ||
      impactSurfaces.some(surface => !rows.some(row => row[0] === surface && row.length === 4))) {
    return ['Follow-up impact requires all four surfaces, current evidence, regression checks and dispositions'];
  }
  const issues = [];
  for (const row of rows) {
    for (let i = 1; i < columns.length; i++) {
      const required = row[0] === impactSurfaces[0] && i === 1;
      if (required ? !concrete(row[i]) : !proofMethod(row[i])) {
        issues.push('Follow-up impact, ' + row[0] + ', ' + columns[i] +
          (required ? ': cite the affected origins and their supporting evidence' : ': give evidence or N/A - specific reason'));
      }
    }
  }
  if (issues.length) return issues;
  const origins = rows.find(row => row[0] === impactSurfaces[0])[1];
  const entries = affected?.entries || [];
  const missing = entries.filter(entry => !origins.includes(entry));
  if (missing.length) return missing.map(entry => 'Missing origin in Follow-up impact: ' + entry);
  const evidence = [...entries].sort((a, b) => b.length - a.length)
    .reduce((text, entry) => text.replaceAll(entry, ''), origins);
  return concrete(evidence.replace(/[\x60,;:\s]+/g, ' ').trim()) ? [] : ['Missing supporting evidence for affected origins'];
}

function deliveryPlanIssues(plan, affected, file) {
  const issues = impactIssues(plan, affected, file);
  if (validationField(plan, 'Delivery format') !== 'v3') issues.push('Require one Delivery format: v3 in the plan');
  if (!affected) issues.push('Affected closed deliveries must be one JSON array of distinct checklist paths or pre-adoption descriptions');
  if (/^[ \t]*(?:\+|\d+[.)])[ \t]+\[[ xX]\](?:\s|$)/m.test(plan)) {
    issues.push('Unsupported checkbox marker: use - [ ] or * [ ] throughout the plan');
  }
  for (const [, id, body] of plan.matchAll(/^ {0,3}###\s+(WP-[\w.-]+)[^\n]*\n([\s\S]*?)(?=^ {0,3}#{1,3}\s|(?![\s\S]))/gim)) {
    const fields = new Map();
    for (const part of planFieldLines(body.split('\n'))) {
      if (!part) continue;
      const name = part.name === 'target/non-goals' ? 'target' : part.name;
      if (!fields.has(name)) fields.set(name, []);
      const values = fields.get(name);
      if (part.first) values.push([]);
      if (part.value) values.at(-1).push(part.value);
    }
    for (const name of ['Target', 'Change', 'Acceptance', 'Tests', 'Focused validation']) {
      const values = fields.get(name.toLowerCase()) || [];
      const valid = name === 'Tests' ? proofMethod : concrete;
      if (values.length !== 1 || !valid(values[0].join(' ').replace(/\x60/g, ''))) {
        issues.push(id + ' requires one concrete ' + (name === 'Target' ? 'Target/non-goals' : name) + ' field');
      }
    }
  }
  return issues;
}

function validDay(value) {
  if (!/^\d{4}-\d\d-\d\d$/.test(value || '')) return false;
  const day = Date.parse(value);
  return Number.isFinite(day) && new Date(day).toISOString().slice(0, 10) === value;
}

// Older validation records allowed a timestamp as well as a calendar day.
function validationDay(value, legacy) {
  if (validDay(value)) return value;
  if (legacy && validDay(value?.slice(0, 10)) &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/i.test(value) &&
      Number.isFinite(Date.parse(value))) return new Date(value).toISOString().slice(0, 10);
}

function contradictsPass(value) {
  const text = (value || '').replace(/^PASS:\s*/i, '').trim();
  // Normalize ratios first so the denominator of "0 / 10 failed" is not a failure count.
  const summary = text.replace(/\b(\d+)\s*\/\s*\d+\s+(?:tests?\s+)?failed\b/gi, '$1 tests failed');
  if (/^(?:fail(?:ed)?|blocked|error|failure)(?:$|\s*[:;,.!]|\s+-)/i.test(text) ||
      /^blocked\s+(?:waiting|by|on|pending)\b/i.test(text)) return true;
  if (/(?:^|\s)[1-9]\d*\s+(?:tests?\s+(?:failed|failures?)\b|failed\s+tests?\b)/i.test(summary)) return true;
  // "failed 3 times then locked" and "3 failed logins" describe product behavior.
  return /(?:^fail(?:ed)?\s+[1-9]\d*|(?:^|\s)[1-9]\d*\s+(?:failed|failures?))(?=\s*(?:$|[,;:.!?/)]|\b(?:of|out\s+of|and)\b))/i.test(summary);
}

function outcomeIssues(content, validatedAt, { legacy = false, frozen = false, today } = {}) {
  const issues = [];
  const start = validationDay(validatedAt, legacy);
  const calendar = today ? ' (UTC today: ' + today + ')' : '';
  if (!start || (today && start > today)) issues.push('Invalid or future Validated at date' + calendar);
  const provenIds = new Set();
  const rows = matrixRows(h2Section(content, 'completion evidence'));
  for (const [id, observed, auto, manual, , date] of rows.slice(1)) {
    if (!legacy && provenIds.has(id)) issues.push('Duplicate proof row: ' + id);
    provenIds.add(id);
    const outcomes = [auto, manual].map(value => value?.match(/^(PASS:|N\/A -)\s+(.+)$/));
    // v3 seals predate the prose checks. Verify their outcome format, dates,
    // proof basis and seal without reinterpreting historic observations.
    if (!frozen && ([auto, manual].some(contradictsPass) || (legacy && contradictsPass(observed)))) {
      issues.push('Failure or blocked evidence contradicts PASS: ' + id);
    } else if (!legacy && (!outcomes.some(match => match?.[1] === 'PASS:') ||
        outcomes.some(match => !match || !concrete(match[2])))) {
      issues.push('Invalid proof outcome for ' + id + ': require PASS: observation or N/A - reason and at least one passing method');
    }
    if (!validDay(date) || date < start) issues.push('Proof needs a valid date on or after Validated at' + calendar + ': ' + id);
    else if (today && date > today) issues.push('Proof date is in the future' + calendar + ': ' + id);
  }
  return issues;
}

function coverageIssues(repository, content, inputs, referenceOnly) {
  const plan = withoutFencedBlocks(normalizedPlanContent(content));
  const identity = name => process.platform === 'win32' ? name.toLowerCase() : name;
  const covered = new Set([...inputs.paths, ...inputs.deleted].map(identity));
  const candidates = new Map();
  const required = new Set();
  const nonGoals = new Set();
  const references = new Map();
  const issues = [];
  function collect(field, optional = false) {
    // Recognize literal paths without evaluating commands in the plan.
    const refs = [...field.matchAll(/\x60([^\x60]+)\x60|\]\(([^)]+)\)/g)].map(m => m[1] || m[2]);
    for (const token of field.split(/[\s,;\x60"'()[\]]+/)) {
      if (/[\\/]|\.[\w-]+(?:$|[:#])/.test(token)) refs.push(token);
    }
    for (const ref of refs) {
      const name = normalizeRepositoryRelativePath(ref.replace(/(?:#.*|:\d+(?::\d+)?)$/, ''));
      if (!name || /[:\u0000-\u001f]/.test(name)) continue;
      const key = identity(name);
      candidates.set(key, name);
      if (optional) nonGoals.add(key);
      else required.add(key);
    }
  }
  for (const row of matrixRows(h2Section(plan, 'requirement implementation matrix'))) {
    for (const field of row.slice(4, 6)) collect(field);
  }
  let optional = false;
  for (const part of planFieldLines(plan.split('\n'))) {
    if (!part) continue;
    if (part.name === 'reference only') {
      const name = part.value.match(/^\x60([^\x60]+)\x60$/)?.[1];
      if (!name || !normalizedPaths([name])) issues.push('Reference only requires one repository-relative file in backticks per line');
      else references.set(identity(name), name);
      continue;
    }
    if (part.first) optional = /^non-goals?$/.test(part.name);
    if (part.name === 'target/non-goals' || part.name === 'target') {
      const split = part.value.split(/\bnon-goals?\s*:/i);
      collect(split.shift(), optional);
      if (split.length) {
        optional = true;
        collect(split.join(' '), true);
      }
    } else collect(part.value, optional);
  }

  const excluded = Object.keys(inputs.excluded || {});
  for (const name of excluded) {
    covered.add(identity(name));
    if (!nonGoals.has(identity(name)) || required.has(identity(name))) {
      issues.push('Only an explicit non-goal with no required use can be excluded: ' + name);
    }
  }
  for (const [key, name] of references) {
    if (covered.has(key)) continue;
    if (required.has(key)) issues.push('Reference only file also has a required use. Include it in Tested inputs: ' + name);
    else {
      referenceOnly.push(name);
      covered.add(key);
    }
  }
  const { baselineRevision } = phaseReferenceState(content);
  const unchanged = [...excluded, ...referenceOnly];
  if (!issues.length && unchanged.length && evidenceCommitPattern.test(baselineRevision || '') &&
      !matchesTestedSnapshot(repository, baselineRevision, unchanged)) {
    issues.push('Excluded non-goals and reference-only files must match the recorded baseline');
  }
  for (const [key, name] of candidates) {
    if (covered.has(key)) continue;
    const file = path.resolve(repository, name);
    try {
      if (safePlannedPath(repository, file) && statSync(file, { throwIfNoEntry: false })?.isFile()) {
        issues.push('Tested inputs omit planned file: ' + name);
      }
    } catch (error) {
      issues.push('Cannot verify planned input ' + name + ': ' + error.message);
    }
  }
  return issues;
}

function currentProof(repository, content, modern) {
  const proof = h2Section(content, 'completion evidence');
  const inputs = testedInputs(proof);
  if (!inputs) return { issues: ['Record Tested inputs as JSON with distinct tested and deleted paths and a specific reason for each optional excluded path'] };
  if (!modern && inputs.excluded) return { issues: ['Legacy recovery cannot add tested-input exclusions'] };
  const issues = evidenceRevisionIssues(repository, content);
  const referenceOnly = [];
  if (modern) issues.push(...coverageIssues(repository, content, inputs, referenceOnly));
  const { revision, baselineRevision } = phaseReferenceState(content);
  if (!issues.length && evidenceCommitPattern.test(revision || '') &&
    !matchesTestedSnapshot(repository, revision, inputs.paths, { baseline: baselineRevision, deleted: inputs.deleted })) {
    issues.push('Evidence revision does not match the listed tested inputs');
  }
  if (issues.length) return { issues };
  try {
    const hashes = [];
    for (const name of [...inputs.paths, ...inputs.deleted]) {
      const file = path.resolve(repository, name);
      const stat = lstatSync(file, { throwIfNoEntry: false });
      if (!safePlannedPath(repository, file)) throw Error('unsafe path ' + name);
      if (inputs.deleted.includes(name)) {
        if (stat) throw Error('recorded deletion still exists: ' + name);
      } else {
        if (!stat?.isFile()) throw Error('expected an existing regular file: ' + name);
        hashes.push([name, sha256(readFileSync(file))]);
      }
    }
    // Fingerprint untested context separately so drift invalidates open proof.
    const untestedHash = name => {
      const file = path.resolve(repository, name);
      if (!safePlannedPath(repository, file) || !lstatSync(file, { throwIfNoEntry: false })?.isFile()) {
        throw Error('expected a regular, repository-local excluded or reference-only file: ' + name);
      }
      return [name, sha256(readFileSync(file))];
    };
    const excluded = Object.keys(inputs.excluded || {}).map(untestedHash);
    const references = referenceOnly.map(untestedHash);
    const digest = sha256(JSON.stringify({
      hashes, deleted: inputs.deleted, ...(excluded.length ? { excluded } : {}), ...(references.length ? { references } : {}),
    }));
    const basis = proofBasis(content, inputs, digest);
    if (!basis) return { issues: ['Proof basis requires current canonical section hashes'] };
    const untested = [...excluded, ...references].map(([name]) => name);
    const manualReview = untested.length && !evidenceCommitPattern.test(baselineRevision || '') ? untested : undefined;
    return { digest, basis, issues: [], manualReview };
  } catch (error) {
    return { issues: ['Cannot fingerprint tested inputs: ' + error.message] };
  }
}

function relatedChecklistIssues(paths, role, { repository, checklist, config, specification, evidence, notices, migration, confirmations }) {
  if (!paths) return []; // Invalid field syntax is already a plan issue.
  const origin = role === 'affected_origin';
  const label = origin ? 'affected' : 'prerequisite';
  const issues = [];
  for (const name of paths) {
    const file = path.resolve(repository, name);
    if (ownerPathIssues(repository, config, specification, file).length) {
      issues.push('Unsafe ' + label + ' checklist: ' + name);
      continue;
    }
    if (!existsSync(file)) {
      issues.push('Missing ' + label + ' checklist: ' + name);
      continue;
    }
    if (path.relative(realpathSync(checklist), realpathSync(file)) === '') {
      issues.push('A delivery cannot ' + (origin ? 'correct' : 'require') + ' its own checklist: ' + name);
      continue;
    }
    const content = readFileSync(file, 'utf8');
    const archive = phasePlanState(content, name);
    if (origin && archive.lifecycle !== 'completed') {
      issues.push(name + ': Phase lifecycle must be completed (found ' + archive.lifecycle + ')');
      continue;
    }
    const history = checklistHistory(repository, file);
    if (!archive.modern && archive.lifecycle === 'completed' && !/^Archive seal:/im.test(withoutFencedBlocks(content))) {
      const legacy = legacyArchive(repository, file, name, content, archive, history, evidence?.[name], migration?.[name], role);
      if (legacy.issue) issues.push(name + ': ' + legacy.issue);
      else if (legacy.confirmation) confirmations.push(legacy.confirmation);
      else notices.push(role + ': ' + name + ': legacy (unsealed), verified 2.4.0-dev.2 closeout');
      continue;
    }
    if (!archive.archiveConsistent ||
      historyIssues(content, history.completed).length || evidenceRevisionIssues(repository, content).length) {
      issues.push(origin ? name + ': Invalid archive seal, closeout evidence or Git history'
        : 'Prerequisite must have a completed checklist with valid closeout evidence: ' + name);
    }
  }
  return issues;
}

function dev2DependencyPin(repository, history) {
  const manifest = revisionText(repository, history.revision, path.join(repository, 'package.json'));
  try {
    const {dependencies, devDependencies} = JSON.parse(manifest);
    const versions = [dependencies?.['intent-layer-omp'], devDependencies?.['intent-layer-omp']].filter(Boolean);
    return versions.length > 0 && versions.every(v => v === '2.4.0-dev.2');
  } catch { return false; }
}

export function legacyMatrixReview(repository, file, content, state, history) {
  if (state.modern || state.lifecycle !== 'completed' || state.validationBlockIssue ||
      !state.matrixIssues.length || state.matrixIssues.length !== state.matrixIssueCount ||
      /^Archive seal:/im.test(withoutFencedBlocks(content))) return [];
  const notes = [];
  const remaining = matrixIssues(state.matrix, withoutFencedBlocks(normalizedPlanContent(content)), notes);
  if (remaining.length || !notes.length || !unchangedSinceCompletion(repository, file, history) ||
      dev2DependencyPin(repository, history) || evidenceRevisionIssues(repository, content).length) return [];
  return notes;
}

function legacyArchive(repository, file, name, content, archive, history, evidenceFile, decision, role) {
  const origin = role === 'affected_origin';
  if (!unchangedSinceCompletion(repository, file, history)) return { issue: 'Cannot establish unchanged first completed Git revision' };
  let pinned = dev2DependencyPin(repository, history);
  if (!pinned && typeof evidenceFile === 'string' && normalizeRepositoryRelativePath(evidenceFile) === evidenceFile) {
    const log = revisionText(repository, history.revision, path.join(repository,evidenceFile));
    const record = log && withoutFencedBlocks(log);
    pinned = Boolean(record && validationField(record,'Plugin version') === '2.4.0-dev.2' &&
      validationField(record,'Checklist') === history.name && validationField(record,'Validated plan digest') === archive.digest &&
      validationField(record,'Closeout result') === 'PASS');
  }
  // A historical origin identifies the work being corrected. Only a dependency
  // or a verified dev.2 closeout must also satisfy the dev.2 delivery format.
  if (pinned || !origin) {
    const failures = completionIssues(content, archive.matrix, true);
    if (!archive.validationConsistent || failures.length) {
      return { issue: 'Legacy closeout evidence incomplete: ' + (failures[0] || 'invalid plan validation or digest') };
    }
  } else if (archive.validationBlockIssue) {
    return { issue: 'Invalid legacy validation block: ' + archive.validationBlockIssue };
  }
  const problems = evidenceRevisionIssues(repository,content);
  if (pinned || problems.length) return { issue: problems[0] };
  // Without closeout-era version evidence the remaining uncertainty is a decision for
  // the user. Approval for historical attribution cannot authorize a dependency.
  const revision = typeof decision?.revision === 'string' ? decision.revision.trim().toLowerCase() : '';
  const acceptedBy = typeof decision?.['accepted by'] === 'string' ? decision['accepted by'].trim() : '';
  if (!/^[a-f0-9]{7,64}$/.test(revision) || !history.revision.startsWith(revision) || !concrete(acceptedBy)) {
    if (origin) return { issue: 'Legacy affected origin has an intact validation block and is unchanged since first completion at ' +
      history.revision + '. Historical closeout proof is unverified. A Legacy migration decision for this revision is required in the follow-up plan' };
    return { issue: 'Legacy-compatible, origin unverified: its original closeout checks pass and Git shows it unchanged since first completion at ' +
      history.revision + '. Provide the closeout-era version pin or Legacy closeout evidence path, or record a Legacy migration decision for that revision in the dependent plan' };
  }
  return { confirmation: {
    token: createHash('sha256').update(JSON.stringify(['legacy', role, name, history.revision, sha256(content), acceptedBy])).digest('hex').slice(0, 16),
    reason: origin
      ? 'legacy affected origin ' + name + ' has intact validation and is unchanged since ' + history.revision.slice(0, 12) +
        '. Historical closeout proof is unverified. Accepted as an origin only by ' + acceptedBy
      : 'legacy prerequisite ' + name + ' passes its original closeout checks and is unchanged since ' + history.revision.slice(0, 12) +
        ', but the plugin version that closed it is unverified; migration accepted by ' + acceptedBy,
    notice: role + ': ' + name + ': legacy (unsealed), accepted by a user-confirmed migration decision' +
      (origin ? ' for historical attribution only' : ''),
  } };
}

function completionIssues(content, matrix, legacy = false) {
  const visible = withoutFencedBlocks(content);
  const planned = new Set(matrixRows(matrix).map(row => row[0]));
  const issues = [];
  if (visible.split('\n').filter(line => normalizedMarkdownH2Title(line) === 'completion evidence').length !== 1) {
    issues.push('Expected exactly one completion evidence section');
  }
  let section;
  for (const [index, line] of visible.split('\n').entries()) {
    section = normalizedMarkdownH2Title(line) ?? section;
    if (section === 'phase plan validation' || section === 'completion evidence') continue;
    const unchecked = line.match(/^\s*[-*+]\s+\[ \]\s+(.+)$/);
    if (unchecked) issues.push(`Unchecked mandatory checklist item at line ${index + 1}: ${unchecked[1]}`);
  }
  for (const wp of visible.matchAll(/^ {0,3}###\s+(WP-[\w.-]+)[^\n]*\n([\s\S]*?)(?=^ {0,3}#{1,3}\s|(?![\s\S]))/gim)) {
    if (!/^\s*[-*]\s+\[x\]/im.test(wp[2]) || /^\s*[-*]\s+\[ \]/m.test(wp[2])) issues.push(`Unchecked work package: ${wp[1]}`);
    const evidence = [...wp[2].matchAll(/^[ \t]*-[ \t]+Evidence:[ \t]*(.*)$/gim)];
    if (evidence.length !== 1 || !concrete(evidence[0][1])) issues.push(`Missing or ambiguous work-package evidence: ${wp[1]}`);
  }
  const { gateIds, issues: gateIssues } = exitGates(content, planned, true);
  issues.push(...gateIssues);
  const expected = new Set([...planned, ...gateIds]);
  const proven = new Set();
  const proof = h2Section(content, 'completion evidence');
  if (!legacy) {
    const seal = validationField(proof, 'Archive seal');
    const { lifecycle, revision } = phaseReferenceState(content);
    if (lifecycle === 'active' && seal !== 'pending') {
      issues.push('Closeout requires one pending Archive seal field before freezing evidence');
    }
    if (!evidenceCommitPattern.test(revision || '') &&
        !concrete(revision?.match(/^unavailable\s*[-:]\s*(.+)$/i)?.[1])) {
      issues.push('Completed evidence requires an immutable Evidence revision or unavailable - <specific reason>');
    }
    if (validationField(proof, 'Integrated spec impact') !== 'NO_AMENDMENT') {
      issues.push('Integrated spec impact must be NO_AMENDMENT against current approved intent');
    }
    const amendment = validationField(proof, 'Applied amendment');
    if (amendment !== 'none') {
      if (!/^AMEND-[\w.-]+\s+\S/i.test(amendment || '') ||
          validationField(validationBlock(content), 'Validated amendment') !== amendment ||
          !concrete(validationField(proof, 'Amendment approval')) ||
          validationField(proof, 'Revalidated plan digest') !== planDigest(content)) {
        issues.push('Record applied amendment ID and revision, original approval locator and revalidated plan digest (or Applied amendment: none)');
      }
    } else if (concrete(validationField(validationBlock(content), 'Validated amendment'))) {
      issues.push('Applied amendment must match the amendment recorded at formal revalidation');
    }
  }
  const columns = ['Requirement/gate', 'Implemented or no-change evidence', 'Automated proof', 'Smoke/manual proof', 'Result', 'Date'];
  const rows = matrixRows(proof);
  if (rows.shift()?.join('|') !== columns.join('|')) issues.push('Missing or malformed completion evidence table');
  for (const [id, observed, auto, manual, result, date, ...extra] of rows) {
    const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? Date.parse(date) : NaN;
    const failure = !expected.has(id) || extra.length || !concrete(observed) ||
      !proofMethod(auto) || !proofMethod(manual) || !/^PASS$/i.test(result || '') ||
      (!concrete(auto) && !concrete(manual)) ||
      !Number.isFinite(parsedDate) || new Date(parsedDate).toISOString().slice(0, 10) !== date;
    if (failure) issues.push(`Invalid completion proof: ${id}`);
    else proven.add(id);
  }
  for (const id of expected) if (!proven.has(id)) issues.push(`Missing completion proof: ${id}`);
  return issues;
}

export function archiveSeal(content) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const masked = fencedLineMask(lines);
  let section;
  const indices = [];
  for (const [index, line] of lines.entries()) {
    if (masked[index]) continue;
    section = normalizedMarkdownH2Title(line) ?? section;
    if (section === 'completion evidence' && /^Archive seal:/i.test(line)) indices.push(index);
  }
  if (indices.length !== 1) return undefined;
  lines[indices[0]] = 'Archive seal:';
  const proof = h2Section(content, 'completion evidence');
  if (validationField(normalizedPlanContent(content), 'Delivery format') === 'v3') return 'v3:' + sha256('v3\n' + lines.join('\n'));
  const version = /^Proof basis:/im.test(withoutFencedBlocks(proof || '')) ? 'v2:' : 'v1:';
  return version + sha256(lines.join('\n'));
}

function archivedProofMatches(content, proof) {
  const basis = proofBasis(content, testedInputs(proof), validationField(proof, 'Tested input digest'));
  return Boolean(basis && validationField(proof, 'Proof basis') === basis);
}

export function historyIssues(content, committed) {
  if (!committed || !phaseReferenceState(committed).completed) return [];
  if (committed.replace(/\r\n/g, '\n') === content?.replace(/\r\n/g, '\n')) return [];
  // A closeout may have been committed between setting lifecycle and inserting its seal.
  const pending = validationField(h2Section(committed, 'completion evidence'), 'Archive seal') === 'pending';
  const expected = archiveSeal(committed);
  if (content !== undefined && pending && expected && archiveSeal(content) === expected &&
      validationField(h2Section(content, 'completion evidence'), 'Archive seal') === expected) return [];
  return ['Committed completed checklist has changed or been reopened; preserve its archive and use a follow-up'];
}

function concrete(value) {
  return Boolean(value?.trim()) && !/^(?:[-?]+|pending\b|tbd\b|unknown\b|none\b|n\/a\b|skipped\b|fail(?:ed)?$|not (?:run|tested|applicable)\b|\{)/i.test(value.trim());
}

function proofMethod(value) {
  const exemption = value?.match(/^N\/A\s*[-:]\s*(.+)$/i);
  return exemption ? concrete(exemption[1]) : concrete(value);
}

function canonicalPage(text) {
  const page = markdownTargets(text);
  const raw = text.replace(/\r\n/g, '\n').split('\n');
  const preamble = { slug: '@preamble', start: 0, end: page.sections[0]?.start ?? raw.length };
  const regions = new Map();
  const definitions = new Map();
  const statements = new Map();
  const anchors = [];
  const occurrences = new Map();
  const headingAt = new Map(page.sections.map(section => [section.start, section]));
  let current = preamble;
  const parents = [];
  function index(key, region) {
    if (!regions.has(key)) regions.set(key, new Set());
    regions.get(key).add(region);
  }
  const addId = (map, id, region) => {
    if (!map.has(id)) map.set(id, new Set());
    map.get(id).add(region);
  };
  let definitionTable = false;
  const visible = withoutFencedBlocks(text).split('\n');
  const define = (id, line, region) => {
    if (!statements.has(id)) statements.set(id, new Map());
    statements.get(id).set(line, region);
    addId(definitions, id, region);
  };
  for (const [n, line] of visible.entries()) {
    if (headingAt.has(n)) {
      current = headingAt.get(n);
      while (parents.length && parents.at(-1).level >= current.level) parents.pop().end = n;
      parents.push(current);
      index('heading:' + current.title, current);
      index('anchor:' + current.slug, current);
    }
    for (const id of requirementIds(line)) addId(occurrences, id, current);
    // A mention in prose or a traceability table is not a definition. Accept
    // ID-led headings/items, explicit anchors, and statement-bearing ID tables.
    const plain = line.replace(/^\s*(?:#{1,6}\s+|(?:[-*+]|\d+[.)])\s+)?/, '')
      .replace(/^(?:<[^>]+>\s*)+/, '').replace(/[*`]/g, '');
    const firstId = requirementIds(plain)[0];
    if (firstId && plain.startsWith(firstId) && /^(?:$|\s|[.:\-])/.test(plain.slice(firstId.length))) {
      define(firstId, n, current);
    }
    if (/^\s*\|/.test(line)) {
      const cells = line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(cell => cell.trim().replace(/[*`]/g, ''));
      if (/^(?:id|requirement(?: id)?|requirement\/constraint)$/i.test(cells[0])) {
        definitionTable = cells.slice(1).some(cell => /^(?:description|statement|text|behavior|rule|constraint|requirement)$/i.test(cell));
      } else if (definitionTable && requirementIds(cells[0]).includes(cells[0])) {
        define(cells[0], n, current);
      }
    } else if (line.trim()) definitionTable = false;
    for (const match of line.matchAll(/<[^>]+\b(?:id|name)=["']([^"']+)["'][^>]*>/gi)) {
      anchors.push({ id: match[1], line: n, region: current });
    }
  }
  for (const { id, line, region } of anchors) {
    const requirement = requirementIds(id).includes(id);
    const lines = statements.get(id);
    let next = line + 1;
    while (next < visible.length && !visible[next].trim()) next++;
    const attached = lines?.get(line) ?? lines?.get(next);
    const anchorRegion = attached ?? region;
    index('anchor:' + id, anchorRegion);
    if (requirement && !attached) define(id, line, region);
  }
  for (const region of parents) region.end = raw.length;
  for (const [id, found] of definitions) regions.set('id:' + id, found);
  const duplicateIds = [...statements].filter(([, lines]) => lines.size > 1).map(([id]) => id);
  return { ...page, raw, regions, definitions, occurrences, duplicateIds };
}

function collectSections(page, sections, owner, label, basis) {
  for (const region of sections) {
    const name = owner + '#' + region.slug;
    if (!basis.has(name)) {
      const bytes = page.raw.slice(region.start, region.end).join('\n');
      basis.set(name, { hash: createHash('sha256').update(bytes).digest('hex'), rows: new Set() });
    }
    basis.get(name).rows.add(label);
  }
  return true;
}

function resolveSections(page, headings, ids) {
  const selected = [];
  for (const heading of headings) {
    const found = page.regions.get('heading:' + heading);
    if (found?.size !== 1) return undefined;
    selected.push([...found][0]);
  }
  const scopes = [...selected];
  for (const id of ids) {
    // An exact heading can disambiguate an unfamiliar ID format used in that
    // section. Unqualified IDs must name a definition, never a mere reference.
    const found = page.definitions.get(id) ?? (headings.length ? page.occurrences.get(id) : undefined);
    const scoped = [...(found ?? [])].filter(region => !scopes.length || scopes.some(parent => region.start >= parent.start && region.start < parent.end));
    if (scoped.length !== 1) return undefined;
    selected.push(scoped[0]);
  }
  return selected.length ? [...new Set(selected)] : undefined;
}

export function compareBasis(block, current) {
  let recorded;
  try { recorded = JSON.parse(validationField(block, 'Canonical section hashes')); } catch { /* Unpinned legacy plan. */ }
  if (!recorded || Array.isArray(recorded) || typeof recorded !== 'object') return ['Canonical section hashes missing or invalid; formally revalidate this open plan'];
  const issues = [];
  for (const [name, { hash, rows }] of current) {
    if (recorded[name] !== hash) issues.push(`Canonical section changed or unpinned: ${name} (review rows ${[...rows].join(', ')})`);
  }
  for (const name of Object.keys(recorded)) if (!current.has(name)) issues.push(`Obsolete canonical section pin: ${name}`);
  return issues;
}

const assignmentDeclaration = /^\s*(?:[-*]\s+)?Assigned (?:requirements?|requirement IDs|constraints|headings):[ \t]*(.+)$/gim;

const idRange = /^((?:[A-Z][A-Z0-9_]*-)+)(\d+)\s*(?:[Tt][Hh][Rr][Oo][Uu][Gg][Hh]|[Tt][Hh][Rr][Uu]|[Tt][Oo]|\.{2,3}|[–—]|\s-\s)\s*\1(\d+)$/;

// One declaration lists exact IDs or module/path#heading locators. Commas, semicolons,
// "and", "&", a final period and parenthetical notes separate or annotate entries. A note
// that carves something out ("except REQ-3") changes the list, so that declaration stays
// as written and is reported. With `known`, the set of requirement IDs the specification
// mentions (or a function returning it), a range such as "REQ-1 through REQ-5" names its
// two endpoints and every known ID between them; numbering gaps are not invented.
export function assignmentTokens(text, known) {
  const plain = text.replace(/`/g, '');
  if (/\((?=[^)]*\b(?:except|excluding|excludes?|without|not|but|minus|other than)\b)[^)]*\)/i.test(plain)) return [plain.trim()];
  return plain.replace(/\([^)]*\)/g, ' ')
    .split(/\s*(?:[,;&]|\band\b(?!-))\s*/i).map(token => token.trim().replace(/\.$/, '').trim()).filter(Boolean)
    .flatMap(token => {
      const range = known && token.match(idRange);
      if (!range) return [token];
      const [, prefix, first, last] = range;
      const start = Number(first);
      const end = Number(last);
      const padded = first.length === last.length;
      const zeroLed = digits => digits.length > 1 && digits.startsWith('0');
      // A reversed, oversized or inconsistently zero-padded range stays as written and is reported.
      if (start >= end || end - start > 999 || (!padded && (zeroLed(first) || zeroLed(last)))) return [token];
      const ids = typeof known === 'function' ? known() : known;
      if (!(ids instanceof Set)) return [token];
      // So does one that spans a suffixed ID such as REQ-2a: whether it belongs is unclear.
      for (const id of ids) {
        const suffixed = id.startsWith(prefix) && id.slice(prefix.length).match(/^(\d+)\D/);
        if (suffixed && Number(suffixed[1]) >= start && Number(suffixed[1]) <= end) return [token];
      }
      const named = [];
      for (let number = start; number <= end; number++) {
        const id = prefix + (padded ? String(number).padStart(first.length, '0') : String(number));
        if (number === start || number === end || ids.has(id)) named.push(id);
      }
      return named;
    });
}

function tableCells(line) {
  return line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(cell => cell.trim());
}

const dividerCell = /^:?-{3,}:?$/;
const phaseLink = /\[[^\]\n]*\]\(\s*<?([^)\s>#]*)#([^)\s>]+)>?\s*\)/g;
const plainCell = value => value.replace(/\[([^\]\n]*)\]\([^)\n]*\)/g, '$1').replace(/[*`]/g, '').trim();

// A Kavash Requirement Traceability table is the canonical requirement-to-phase
// assignment: one row per declared ID. A phase cell that does not resolve completely
// assigns nothing. `listed` names every ID the table mentions, resolved or not.
function traceabilityAssignments(specification, repository, numbered) {
  const assignments = new Map();
  const listed = new Set();
  const files = specification.specificationProfile === 'modular'
    ? specification.modules.filter(module => module.role === 'traceability').map(module => module.relativePath)
    : specification.canonicalFiles;
  const byNumber = new Map();
  for (const [phase, number] of numbered) byNumber.set(number, [...(byNumber.get(number) || []), phase]);
  for (const file of files) {
    let text;
    // Specification resolution already reports a declared module that cannot be read.
    try { text = readFileSync(path.join(repository, file), 'utf8'); } catch { continue; }
    const page = markdownTargets(text);
    const lines = withoutFencedBlocks(text).split('\n');
    const headings = page.sections.filter(item => item.level === 2 && item.title === 'requirement traceability');
    if (headings.length !== 1) continue;
    const next = page.sections.find(item => item.start > headings[0].start && item.level <= 2);
    // Keep reading past a blank line or a repeated header inside the section.
    const rows = lines.slice(headings[0].start + 1, next ? next.start : lines.length)
      .filter(line => /^\s*\|/.test(line)).map(tableCells);
    if (rows.length < 2) continue;
    const header = rows[0].map(cell => plainCell(cell).toLowerCase());
    const phaseColumn = header.indexOf('phase');
    if (!['requirement/outcome', 'requirement'].includes(header[0]) || phaseColumn < 1) continue;
    if (!rows[1].every(cell => dividerCell.test(cell))) continue;
    for (const cells of rows.slice(2)) {
      if (cells.length !== header.length || cells.every(cell => dividerCell.test(cell)) ||
          cells.map(cell => plainCell(cell).toLowerCase()).join('|') === header.join('|')) continue;
      const ids = [...new Set(requirementIds(plainCell(cells[0])))];
      if (ids.length !== 1) continue;
      listed.add(ids[0]);
      const cell = cells[phaseColumn];
      const phases = new Set();
      let resolved = true;
      for (const [, name, fragment] of cell.matchAll(phaseLink)) {
        let target;
        try {
          target = (name ? path.posix.normalize(path.posix.join(path.posix.dirname(file), decodeURIComponent(name))) : file) +
            '#' + decodeURIComponent(fragment);
        } catch { target = undefined; }
        if (numbered.has(target)) phases.add(target); else resolved = false;
      }
      // Phases may also be named in plain text, beside links or instead of them.
      const plain = cell.replace(phaseLink, ' ').replace(/[*`]/g, '').trim();
      const bare = /^\d+(?:\.\d+)?$/.test(plain);
      const numbers = bare ? [plain] : Array.from(plain.matchAll(/\bphase\s+(\d+(?:\.\d+)?)\b/gi), match => match[1]);
      if (!bare && plain.replace(/\bphase\s+\d+(?:\.\d+)?\b/gi, '').replace(/[\s,;&]|\band\b/gi, '')) resolved = false;
      for (const number of numbers) {
        const matches = byNumber.get(number) || [];
        if (matches.length === 1) phases.add(matches[0]); else resolved = false;
      }
      if (assignments.has(ids[0])) { assignments.get(ids[0]).ambiguous = true; continue; }
      assignments.set(ids[0], { phases: resolved ? phases : new Set(), file,
        hash: createHash('sha256').update(JSON.stringify(cells)).digest('hex') });
    }
  }
  for (const [id, entry] of assignments) if (entry.ambiguous || !entry.phases.size) assignments.delete(id);
  return { assignments, listed };
}

// Kavash phases place assignments under In scope / Out of scope labels, so the
// position of a quoted line can carry the affirmation or the exclusion. Walking back
// from the line, list items and wrapped text belong to the block; the first other
// line is its label, and only an exact In scope label affirms.
function scopeLabel(lines, index) {
  for (let cursor = index - 1; cursor >= 0; cursor--) {
    const raw = lines[cursor];
    if (!raw.trim()) continue;
    const item = raw.match(/^\s*(?:[-*+]|\d+[.)])\s+(.*)$/);
    const text = (item ? item[1] : raw).replace(/[*_`#>]/g, '').trim();
    const labelItem = item && (/:$/.test(text) || /^\*\*[^*]+\*\*$/.test(item[1].trim()));
    if (item && !labelItem) continue;
    if (!item && /^\s+\S/.test(raw) && !/:$/.test(text)) continue;
    const label = text.replace(/:$/, '').trim().toLowerCase();
    if (label === 'in scope') return 'in';
    if (/^(?:out of scope|not in scope|non-goals?|exclu\w*|deferred)\b/.test(label)) return 'out';
    return undefined;
  }
  return undefined;
}

// Each semicolon-separated locator has its own owner. Accept exact heading
// and ID locators as well as module-or-path#fragment and Markdown links.
export function canonicalRowIssues(matrix, repository, checklist, specification, basis, scopeSource, scopeReview) {
  if (!matrix || !specification.exists) return [];
  const issues = [];
  const owners = new Map(specification.canonicalFiles.map(file => [file, file]));
  for (const module of specification.modules) {
    owners.set(module.moduleId, module.relativePath);
    owners.set(module.relativePath, module.relativePath);
  }
  const files = new Set(specification.canonicalFiles);
  const targets = new Map();
  const sourceOwners = new Map();
  const assignedIds = new Set();
  const tracedIds = new Set();
  const proseIds = new Set();
  const assignments = new Set();
  const assignmentSections = new Map();
  const sources = [];
  const phases = new Set();
  const phasePattern = /^phase\s+(\d+(?:\.\d+)?)\b/i;
  const phaseKey = (owner, section) => owner + '#' + section.slug;
  const phaseForScope = new Map();
  let specifiedIds;
  // Every requirement ID the canonical specification mentions anywhere.
  const specified = () => {
    if (!specifiedIds) {
      specifiedIds = new Set();
      for (const file of specification.canonicalFiles) {
        // Specification resolution already reports a declared file that cannot be read.
        try {
          for (const found of requirementIds(withoutFencedBlocks(readFileSync(path.join(repository, file), 'utf8')))) specifiedIds.add(found);
        } catch { /* reported elsewhere */ }
      }
    }
    return specifiedIds;
  };
  let scopeLocators = 0;
  let structuredAssignments = 0;
  let tracedScope = false;
  const rows = matrixRows(matrix);
  if (scopeSource) rows.push(['(phase scope)', scopeSource]);
  for (const [label, source, closure] of rows) {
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
        if (label === '(phase scope)') scopeLocators++;
        const failure = () => issues.push(`Unresolved canonical ${kind} for ${label}: ${locator}`);
        if (!files.has(owner)) { failure(); continue; }
        if (!targets.has(owner)) {
          const page = canonicalPage(readFileSync(path.join(repository, owner), 'utf8'));
          targets.set(owner, page);
          for (const id of page.duplicateIds) issues.push(`Ambiguous canonical requirement definitions: ${owner}#${id}`);
        }
        const page = targets.get(owner);
        let sections;
        let ids;
        if (anchor) {
          try { anchor = decodeURIComponent(anchor); } catch { failure(); continue; }
          const key = page.anchors.has(anchor) ? 'anchor:' + anchor : 'id:' + anchor;
          const found = page.regions.get(key);
          if (found?.size === 1) sections = [...found];
          ids = requirementIds(anchor).includes(anchor) ? [anchor] : [];
          if (!ids.length && sections?.length) {
            const title = sections[0].title || '';
            const headingId = requirementIds(title.toUpperCase())[0];
            if (headingId && title.toUpperCase().startsWith(headingId)) ids = [headingId];
          }
        } else {
          const headings = [...locator.matchAll(/\bheading\s+`([^`]+)`/gi)].map(match => match[1].toLowerCase());
          ids = requirementIds(locator.replace(/\bheading\s+`[^`]+`/gi, ''));
          sections = resolveSections(page, headings, ids);
        }
        if (!sections?.length) { failure(); continue; }
        if (label === '(phase scope)') {
          const locatorIds = new Set();
          let hasDeclarations = false;
          for (const region of sections) {
            const scope = withoutFencedBlocks(page.raw.slice(region.start, region.end).join('\n'));
            const key = phaseKey(owner, region);
            const prior = assignmentSections.get(key);
            const selectedIds = new Set([...(prior?.ids || []), ...ids]);
            const assignment = { scope, ids: selectedIds, whole: !ids.length || prior?.whole, declared: prior?.declared || false };
            assignmentSections.set(key, assignment);
            for (const line of scope.matchAll(assignmentDeclaration)) {
              hasDeclarations = assignment.declared = true;
              const tokens = assignmentTokens(line[1], specified);
              // A declaration that names nothing usable is never an empty assignment.
              if (!tokens.length) issues.push('Ambiguous assignment declaration in ' + key + ': ' + line[1].trim());
              for (const token of tokens) {
                if (requirementIds(token).includes(token)) locatorIds.add(token);
                else if (/^[^\s#]+#[^\s#]+$/.test(token)) {
                  const [name, slug] = token.split('#');
                  assignments.add((owners.get(name) || name) + '#' + slug);
                } else issues.push('Ambiguous assignment declaration in ' + key + ': ' + token);
              }
            }
            // A bounded affirmative list also commits the phase to every named ID.
            // More complex prose still needs a reviewed assignment for each row.
            for (const line of scope.split('\n')) {
              const listed = line.match(/^\s*(?:[-*]\s+)?(?:this (?:phase|delivery)|phase \d+(?:\.\d+)?) (?:includes|implements|owns)\s+(.+?)\.?\s*$/i);
              if (!listed) continue;
              const tokens = listed[1].replace(/[\x60]/g, '').split(/\s*(?:,\s*(?:and\s+)?|\s+and\s+)\s*/i);
              if (tokens.every(token => requirementIds(token).includes(token))) {
                for (const id of tokens) proseIds.add(id);
              }
            }
            const enclosing = page.sections.find(item => item.level === 2 && phasePattern.test(item.title) &&
              item.start <= region.start && item.end > region.start);
            if (enclosing) phaseForScope.set(key, new Set([phaseKey(owner, enclosing)]));
          }
          if (hasDeclarations) structuredAssignments++;
          for (const id of locatorIds) assignedIds.add(id);
        }
        if (kind === 'source' && label !== '(phase scope)') sources.push({ label, owner, sections, ids });
        if (basis) collectSections(page, sections, owner, label, basis);
        if (kind === 'source' && label !== '(phase scope)') for (const id of ids) {
          const identity = owner + '#' + id;
          const previous = sourceOwners.get(identity);
          if (previous && previous !== label) issues.push(`Duplicate canonical requirement ownership: ${identity} (${previous}, ${label}); use one matrix row with all required packages`);
          else sourceOwners.set(identity, label);
        }
      }
    }
  }
  if (scopeReview && scopeSource) {
    scopeReview.owningPhases = phases;
    scopeReview.reviewIssues = [];
    const coveredHeadings = new Set();
    const numbered = new Map();
    const idOwners = new Map();
    const own = (id, phase) => idOwners.set(id, new Set([...(idOwners.get(id) || []), phase]));
    // Specification resolution already reports a declared module that cannot be read.
    const deliveryFiles = (specification.specificationProfile === 'modular'
      ? specification.modules.filter(module => module.role === 'delivery').map(module => module.relativePath)
      : specification.canonicalFiles).filter(file => targets.has(file) ||
        statSync(path.join(repository, file), { throwIfNoEntry: false })?.isFile());
    for (const file of deliveryFiles) {
      if (!targets.has(file)) targets.set(file, canonicalPage(readFileSync(path.join(repository,file),'utf8')));
      for (const h of targets.get(file).sections.filter(item => item.level === 2 && phasePattern.test(item.title))) {
        numbered.set(phaseKey(file, h), phasePattern.exec(h.title)[1]);
      }
    }
    for (const file of deliveryFiles) {
      const page = targets.get(file);
      for (const h of page.sections.filter(item => item.level === 2 && phasePattern.test(item.title))) {
        const phase = phaseKey(file, h);
        const declarations = withoutFencedBlocks(page.raw.slice(h.start,h.end).join('\n'));
        for (const line of declarations.matchAll(assignmentDeclaration)) {
          const tokens = assignmentTokens(line[1], specified);
          for (const token of tokens) if (requirementIds(token).includes(token)) own(token, phase);
          for (const [key, scope] of assignmentSections) {
            const identities = scope.ids.size ? [...scope.ids] : [key];
            const qualified = tokens.map(t => {
              const [owner, slug] = t.split('#');
              return slug ? (owners.get(owner) || owner) + '#' + slug : t;
            });
            if (qualified.includes(key) || identities.every(id => qualified.includes(id))) {
              if (!phaseForScope.has(key)) phaseForScope.set(key,new Set());
              phaseForScope.get(key).add(phase);
            }
          }
        }
      }
    }
    const { assignments: traced, listed } = traceabilityAssignments(specification, repository, numbered);
    for (const [id, entry] of traced) for (const phase of entry.phases) own(id, phase);
    for (const [key, scope] of assignmentSections) {
      if (!scope.ids.size || ![...scope.ids].every(id => traced.has(id))) continue;
      if (!phaseForScope.has(key)) phaseForScope.set(key, new Set());
      for (const id of scope.ids) for (const phase of traced.get(id).phases) phaseForScope.get(key).add(phase);
    }
    const phaseIssues = [];
    scopeReview.unownedScope = [];
    if (scopeReview.deliveryNumber) {
      for (const [key, number] of numbered) {
        if (number === scopeReview.deliveryNumber && !assignmentSections.has(key))
          phaseIssues.push('Numbered delivery requires its canonical phase assignment: ' + key);
      }
    }
    for (const key of assignmentSections.keys()) {
      const owners = [...(phaseForScope.get(key) || [])].filter(phase => numbered.has(phase));
      if (!owners.length) scopeReview.unownedScope.push(key);
      else for (const phase of owners) {
        phases.add(phase);
        if (scopeReview.deliveryNumber && numbered.get(phase) !== scopeReview.deliveryNumber)
          phaseIssues.push('Scope source belongs to a different numbered phase: ' + key);
      }
    }
    if (scopeReview.deliveryNumber && [...numbered.values()].includes(scopeReview.deliveryNumber) &&
        scopeReview.unownedScope.length) phaseIssues.push('Unassigned source for numbered delivery: ' + scopeReview.unownedScope.join(', '));
    // Traceability rows that assign work to this delivery are part of its basis.
    for (const [id, entry] of traced) {
      if (![...entry.phases].some(phase => phases.has(phase))) continue;
      if (basis) basis.set('assignment:' + entry.file + '#' + id, { hash: entry.hash, rows: new Set(['requirement traceability']) });
      if ([...entry.phases].some(phase => phases.has(phase) && assignmentSections.get(phase)?.whole)) tracedIds.add(id);
    }
    for (const id of proseIds) {
      if (![...sourceOwners.keys()].some(owner => owner.endsWith('#' + id)))
        scopeReview.reviewIssues.push('Affirmative phase assignment has no exact matrix source for ' + id);
    }
    for (const {label, owner, sections, ids} of sources) {
      const keys = sections.map(s => phaseKey(owner, s));
      const declared = keys.every(key => assignments.has(key));
      if (declared) keys.forEach(key => coveredHeadings.add(key));
      if (declared || (ids.length && ids.every(id => assignedIds.has(id)))) continue;
      if (keys.every(key => {
        const assignment = assignmentSections.get(key);
        return assignment && !assignment.declared && (assignment.whole || (ids.length && ids.every(id => assignment.ids.has(id))));
      })) continue;
      // A canonical owner for every ID settles the row: this delivery or another phase.
      if (ids.length && ids.every(id => idOwners.has(id))) {
        if (ids.every(id => [...idOwners.get(id)].some(phase => assignmentSections.get(phase)?.whole))) continue;
        if (!ids.every(id => [...idOwners.get(id)].some(phase => phases.has(phase)))) {
          issues.push('Matrix source outside declared delivery assignment: ' + label);
          continue;
        }
      }
      const review = scopeReview.assignmentReviews?.[label];
      const origin = assignmentSections.get(review?.source);
      if ((assignedIds.size || assignments.size) && (!origin || origin.declared)) {
        issues.push('Matrix source outside declared delivery assignment: ' + label);
        continue;
      }
      const quote = typeof review?.quote === 'string' ? review.quote.trim() : '';
      const scopeLines = origin ? origin.scope.split('\n') : [];
      // Complete IDs only: REQ-1 is not named by REQ-10, nor by its section title.
      const quoted = requirementIds(quote);
      const named = ids.length ? ids.every(id => quoted.includes(id))
        : sections.every(s => new RegExp('(?<![\\w-])' + s.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w-])', 'i').test(quote));
      // Every place the line occurs counts: one occurrence under an exclusion refuses it.
      const positions = scopeLines.flatMap((line, index) => line.trim() === quote ? [scopeLabel(scopeLines, index) || 'none'] : []);
      const affirmed = Boolean(quote) && positions.length > 0 && !positions.includes('out') && (positions.includes('in') ||
        /\b(?:assigned|includes?|implements?|deliver(?:s|able)?|in scope|must implement|owns)\b/i.test(quote));
      if (!origin || !affirmed || !named ||
          /\b(?:non-goals?|exclude\w*|defer\w*|out of scope|do not|must not|never|not|only for discussion)\b/i.test(quote) ||
          !keys.every(key => Array.isArray(review.targets) && review.targets.includes(key))) {
        scopeReview.reviewIssues.push('Missing affirmative reviewed assignment for ' + label);
      }
    }
    for (const key of assignments) if (!coveredHeadings.has(key)) issues.push('Assigned heading has no matrix row: ' + key);
    issues.push(...phaseIssues);
    // A whole phase is as explicit as a declaration only when the table assigns work to it
    // and lists every requirement ID its own text mentions.
    tracedScope = assignmentSections.size > 0 && [...assignmentSections].every(([key, scope]) =>
      scope.declared || (scope.whole && phases.has(key) && [...traced.values()].some(entry => entry.phases.has(key)) &&
        requirementIds(scope.scope).every(id => listed.has(id))));
  }
  if (scopeReview) scopeReview.scopeCoverage = scopeLocators && (structuredAssignments === scopeLocators || tracedScope)
    ? 'declared assignments checked' : 'semantic review required';
  for (const id of tracedIds) if (!assignedIds.has(id)) assignedIds.add(id);
  for (const id of assignedIds) {
    if (![...sourceOwners.keys()].some(owner => owner.endsWith('#' + id))) {
      issues.push(`Canonical phase assignment has no exact matrix source for ${id}`);
    }
  }
  return issues;
}

export function activeScopeIssues(content, state, repository, specification, checklist, basis) {
  const issues = [];
  const plan = normalizedPlanContent(content);
  const source = validationField(plan, 'Scope source');
  if (!source) issues.push('Missing independent canonical Scope source for this delivery');
  const expected = (validationField(plan, 'Scope rows') || '').split(',').map(s => s.trim()).filter(Boolean);
  const labels = matrixRows(state.matrix).map(row => row[0]);
  if (!expected.length || expected.length !== new Set(expected).size ||
      expected.length !== labels.length || labels.some(label => !expected.includes(label))) {
    issues.push('Scope rows from the approved assignment must match the matrix exactly');
  }
  state.assignmentReviews = jsonField(validationBlock(content), 'Reviewed assignments');
  state.deliveryNumber = plan.match(/^#\s+phase\s+(\d+(?:\.\d+)?)\b/im)?.[1];
  state.scopeCoverage = 'semantic review required';
  issues.push(...canonicalRowIssues(state.matrix, repository, checklist, specification, basis, source, state));
  if (specification.exists) issues.push(...deliveryApproval(repository, specification, source,
    validationField(plan, 'Scope approval')?.replace(/`/g, '').trim(), state.owningPhases || new Set(), basis, state.approvalRecord, state.unownedScope, checklist,
    jsonField(validationBlock(content), 'Approval review'), state.confirmations ||= []));
  return issues;
}

export function phasePlanState(content, file = '', { closing = false, repository } = {}) {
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
  const phase = phaseReferenceState(content);
  const { lifecycle } = phase;
  const matrix = h2Section(content, 'requirement implementation matrix');
  const visiblePlan = withoutFencedBlocks(normalizedPlanContent(content));
  const issues = matrixIssues(matrix, visiblePlan);
  const matrixIssueCount = issues.length;
  for (const section of ['completion evidence', 'phase plan validation']) {
    if (/^ {0,3}###\s+WP-[\w.-]+/im.test(h2Section(content, section) || '')) issues.push(`Work-package definition inside excluded ${section} section`);
  }
  const proof = h2Section(content, 'completion evidence');
  const seal = validationField(proof, 'Archive seal');
  const modern = /^(?:Delivery format|Affected closed deliveries):/im.test(visiblePlan) || /^v3:/i.test(seal || '');
  const migrationNeeded = !modern && lifecycle === 'active';
  const frozen = lifecycle === 'completed' && /^v3:sha256:[a-f\d]{64}$/.test(seal || '');
  const today = lifecycle === 'active' || (closing && !frozen) ? new Date().toISOString().slice(0, 10) : undefined;
  const baselineProblem = modern && !frozen ? baselineIssue(phase, visiblePlan, repository) : undefined;
  if (baselineProblem) issues.push(baselineProblem);
  const affected = affectedDeliveries(visiblePlan);
  if (modern) {
    issues.push(...deliveryPlanIssues(visiblePlan, affected, file));
    if (acceptedStatus && (!validDay(validatedAt) || (today && validatedAt > today))) {
      issues.push('Validated at must be a real YYYY-MM-DD date' + (today ? ' no later than today (UTC): ' + today : ''));
    }
    if (/^(?:Delivery format|Affected closed deliveries):/im.test(withoutFencedBlocks(block + '\n' + (proof || '')))) {
      issues.push('Put delivery metadata in the plan body only');
    }
  }
  const prerequisites = prerequisitePaths(visiblePlan);
  if (!prerequisites) issues.push('Prerequisite checklists must be one JSON array of distinct repository-relative paths');
  if (/^Prerequisite checklists:/im.test(withoutFencedBlocks(block + '\n' + (proof || '')))) {
    issues.push('Put Prerequisite checklists in the plan, outside validation and completion evidence');
  }
  if (lifecycle === 'active' && seal && seal !== 'pending') issues.push('Active checklist has an archive seal');
  const proofIssues = completionIssues(content, matrix);
  // Historical verification is independent of the verifier's clock and time zone.
  const recovering = closing && !modern && lifecycle === 'completed' && seal === 'pending';
  if (modern || recovering) proofIssues.push(...outcomeIssues(content, validatedAt, {
    legacy: recovering, frozen, today: closing ? today : undefined,
  }));
  let validationBlockIssue;
  if (blocks.length !== 1) validationBlockIssue = 'Expected one validation block, found ' + blocks.length;
  else if (headingIssues.length) validationBlockIssue = 'Invalid validation heading: ' + headingIssues[0];
  else if (fieldIssues.length) validationBlockIssue = fieldIssues[0];
  else if (!acceptedStatus) validationBlockIssue = 'Unaccepted validation status: ' + status;
  else if (!digestMatches) validationBlockIssue = 'Validated plan digest does not match plan content';
  else if (!validationFieldsComplete) validationBlockIssue = 'Incomplete validation fields';
  else if (!noBlockingFindings) validationBlockIssue = 'Blocking findings must be none';
  else if (!warningsMatchStatus) validationBlockIssue = 'Non-blocking warnings do not match validation status';
  const validationConsistent = !validationBlockIssue && issues.length === 0;
  return {
    validationBlockIssue, matrixIssueCount,
    modern, migrationNeeded, affected, lifecycle, today, baselineProblem, matrix, proofIssues, matrixIssues: issues, validationConsistent, prerequisites,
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
    implementationReady: modern && validationConsistent && lifecycle === 'active',
    archiveConsistent: validationConsistent && lifecycle === 'completed' && !proofIssues.length &&
      Boolean(seal && seal === archiveSeal(content)) &&
      (seal.startsWith('v1:') || archivedProofMatches(content, proof)),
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
  const closing = options.closeout || options.printProof || options.printSeal;
  const state = phasePlanState(content, options.file, { closing, repository: options.repository });
  if (state.migrationNeeded) {
    state.matrixIssues.push('Migrate this open plan to Delivery format: v3, declare Affected closed deliveries and revalidate before use');
  }
  if (options.printSeal && !state.modern) {
    const proof = h2Section(content, 'completion evidence');
    if (state.lifecycle !== 'completed' || validationField(proof, 'Archive seal') !== 'pending' ||
        !archivedProofMatches(content, proof)) {
      state.proofIssues.push('Legacy recovery requires a completed checklist with a pending seal and its original matching v2 proof basis');
    }
  }
  state.approvalRecord = options.approvalRecord;
  state.confirmations = [];
  // The plugin's OMP extension marks the host process it runs in; this helper is its child.
  const confirmationGate = process.env.INTENT_LAYER_CONFIRMATION_GATE === 'omp';
  const reportConfirmations = write => {
    for (const { token, reason } of state.confirmations) {
      write(`${options.confirmed.has(token) ? 'confirmation_supplied' : 'confirmation_required'}: ${token} ${reason}`);
    }
    if (state.confirmations.length) write(`confirmation_gate: ${confirmationGate ? 'active' : 'not detected'}`);
  };
  const basis = new Map();
  const notices = [];
  const history = options.repository ? checklistHistory(options.repository, options.file) : { status: 'not checked (specify --repository)' };
  const archiveIssues = historyIssues(content, history.completed);
  if (archiveIssues.length) {
    state.matrixIssues.push(...archiveIssues);
    state.implementationReady = state.archiveConsistent = false;
  }
  if (!options.repository) state.implementationReady = false;
  if (options.repository && state.lifecycle === 'completed') {
    const revisionIssues = evidenceRevisionIssues(options.repository, content);
    state.proofIssues.push(...revisionIssues);
    if (revisionIssues.length) state.archiveConsistent = false;
  }
  if (options.repository && (state.lifecycle === 'active' || options.printSeal)) {
    const config = loadIntentLayerConfig(options.repository);
    const spec = resolveSpecification(options.repository, config);
    const issues = activeScopeIssues(content, state, options.repository, spec, options.file, basis);
    if (!spec.exists) issues.push('Missing canonical specification for this repository');
    state.matrixIssues.push(...config.warnings, ...spec.warnings, ...ownerPathIssues(options.repository, config, spec, options.file), ...issues);
    if (!options.printBasis && ['PASS', 'PASS_WITH_WARNINGS'].includes(state.status)) {
      state.matrixIssues.push(...compareBasis(state.blocks[0], basis));
    }
    state.matrixIssues.push(...exitGates(content, new Set(matrixRows(state.matrix).map(row => row[0])), false).issues);
    if (!options.printBasis) {
      state.matrixIssues.push(...(state.reviewIssues || []));
      // A dual-role checklist must meet the stricter prerequisite rules.
      const origins = state.affected?.paths.filter(name => !state.prerequisites?.includes(name));
      const plan = normalizedPlanContent(content);
      const related = {
        repository: options.repository, checklist: options.file, config, specification: spec, notices,
        evidence: jsonField(plan, 'Legacy closeout evidence'), migration: jsonField(plan, 'Legacy migration decision'),
        confirmations: state.confirmations,
      };
      state.matrixIssues.push(...relatedChecklistIssues(origins, 'affected_origin', related)
        .map(issue => 'Affected closed delivery: ' + issue));
      state.matrixIssues.push(...relatedChecklistIssues(state.prerequisites, 'prerequisite', related));
      for (const { token, reason, notice } of state.confirmations) {
        if (!options.confirmed.has(token)) {
          state.matrixIssues.push('User confirmation required (' + token + '): ' + reason + '. ' + (confirmationGate
            ? 'Tell the user what this confirms, then rerun with --user-confirmed=' + token + '; OMP asks the user to approve that call'
            : 'No OMP confirmation gate is active here, so obtain the user\'s explicit confirmation in the conversation first, then rerun with --user-confirmed=' + token));
        } else if (notice) notices.push(notice);
      }
    }
    if (state.matrixIssues.length) state.implementationReady = false;
  }
  if (closing) {
    const current = state.baselineProblem ? { issues: [] } : currentProof(options.repository, content, state.modern);
    if (current.manualReview) {
      const write = options.printProof || options.printSeal ? console.error : console.log;
      write('manual_review: No Git baseline. Verify these files were unchanged against pre-work evidence: ' +
        current.manualReview.join(', '));
    }
    state.proofIssues.push(...current.issues);
    const proof = h2Section(content, 'completion evidence');
    if (options.printProof) {
      if (!state.implementationReady || state.proofIssues.length) {
        reportConfirmations(console.error);
        console.error(['Cannot record proof basis; require current validated scope and complete observed proof.',
          ...state.matrixIssues, ...state.proofIssues].join('\n'));
        process.exitCode = 1;
      } else {
        console.log('Tested input digest: ' + current.digest);
        console.log('Proof basis: ' + current.basis);
      }
      return;
    }
    if (current.basis && (validationField(proof, 'Tested input digest') !== current.digest ||
      validationField(proof, 'Proof basis') !== current.basis)) {
      state.proofIssues.push('Closeout proof is missing or stale for the current plan, canonical sections, or tested inputs');
    }
  }
  if (options.printSeal) {
    const seal = archiveSeal(content);
    const recorded = validationField(h2Section(content, 'completion evidence'), 'Archive seal');
    if (state.lifecycle !== 'completed' || !state.validationConsistent || state.proofIssues.length || state.matrixIssues.length || !seal || recorded !== 'pending') {
      reportConfirmations(console.error);
      console.error(['Cannot seal archive; require current validated scope, completed lifecycle, proven rows, resolved impact and one pending Archive seal field.', ...state.proofIssues, ...state.matrixIssues].join('\n'));
      process.exitCode = 1;
    } else console.log('Archive seal: ' + seal);
    return;
  }
  if (options.printBasis) {
    if (state.lifecycle !== 'active' || state.matrixIssues.length || !basis.size) {
      console.error(['Cannot pin canonical sections', ...state.matrixIssues].join('\n'));
      process.exitCode = 1;
    } else {
      console.log('Canonical section hashes: ' + JSON.stringify(Object.fromEntries([...basis].map(([name, entry]) => [name, entry.hash]))));
    }
    return;
  }
  console.log('=== Phase Plan State ===');
  if (state.today) console.log('utc_today: ' + state.today);
  for (const notice of notices) console.log(notice);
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
  console.log(`checklist_history: ${history.status}`);
  if (state.scopeCoverage) console.log(`canonical_scope_coverage: ${state.scopeCoverage}`);
  reportConfirmations(console.log);
  for (const issue of state.matrixIssues) console.log(`matrix_issue: ${issue}`);
  if (options.closeout || state.lifecycle === 'completed') {
    for (const issue of state.proofIssues) console.log(`completion_issue: ${issue}`);
    if (state.lifecycle === 'completed' && !state.archiveConsistent) console.log('archive_verification: failed or legacy/unsealed; preserve original and check historical revision');
  }
  const closeoutReady = state.implementationReady && !state.proofIssues.length;
  if (options.closeout) console.log(`closeout_ready: ${closeoutReady}`);
  console.log(`archive_consistent: ${state.archiveConsistent}`);
  console.log(`implementation_ready: ${state.implementationReady}`);
  console.log('note: digest validity does not prove that specification or repository assumptions remain current.');

  if (options.closeout && !closeoutReady) process.exitCode = 1;
  if (options.check && !(options.archive ? state.archiveConsistent : state.implementationReady)) process.exitCode = 1;
}

if (process.argv[1] && existsSync(process.argv[1]) && path.relative(realpathSync(process.argv[1]), realpathSync(new URL(import.meta.url))) === '') main();
