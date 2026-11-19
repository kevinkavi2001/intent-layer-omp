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
  let closeout = false;
  let printBasis = false;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--check') check = true;
    else if (argument === '--closeout') closeout = true;
    else if (argument === '--print-basis') printBasis = true;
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
      console.log('Usage: node phase-plan-state.mjs <phase-checklist.md> [--repository <path>] [--check] [--archive | --closeout | --print-basis]');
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
    console.error('Usage: node phase-plan-state.mjs <phase-checklist.md> [--repository <path>] [--check] [--archive | --closeout | --print-basis]');
    process.exit(2);
  }
  const repository = repositoryArgument ? path.resolve(repositoryArgument) : undefined;
  if (Number(archive) + Number(closeout) + Number(printBasis) > 1 || ((closeout || printBasis) && !repository)) {
    console.error('Select one gate mode. Closeout and basis generation require --repository.');
    process.exit(2);
  }
  return {
    closeout, printBasis,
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

function completionIssues(content, matrix) {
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
  for (const [n, line] of withoutFencedBlocks(text).split('\n').entries()) {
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
      addId(definitions, firstId, current);
    }
    if (/^\s*\|/.test(line)) {
      const cells = line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(cell => cell.trim().replace(/[*`]/g, ''));
      if (/^(?:id|requirement(?: id)?|requirement\/constraint)$/i.test(cells[0])) {
        definitionTable = cells.slice(1).some(cell => /^(?:description|statement|text|behavior|rule|constraint|requirement)$/i.test(cell));
      } else if (definitionTable && requirementIds(cells[0]).includes(cells[0])) {
        addId(definitions, cells[0], current);
      }
    } else if (line.trim()) definitionTable = false;
    for (const match of line.matchAll(/<[^>]+\b(?:id|name)=["']([^"']+)["'][^>]*>/gi)) {
      index('anchor:' + match[1], current);
      if (requirementIds(match[1]).includes(match[1])) addId(definitions, match[1], current);
    }
  }
  for (const region of parents) region.end = raw.length;
  for (const [id, found] of definitions) regions.set('id:' + id, found);
  return { ...page, raw, regions, definitions, occurrences };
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

// Each semicolon-separated locator has its own owner. Accept exact heading
// and ID locators as well as module-or-path#fragment and Markdown links.
export function canonicalRowIssues(matrix, repository, checklist, specification, basis) {
  if (!matrix || !specification.exists) return [];
  const issues = [];
  const owners = new Map([[specification.rootRelative, specification.rootRelative]]);
  for (const module of specification.modules) {
    owners.set(module.moduleId, module.relativePath);
    owners.set(module.relativePath, module.relativePath);
  }
  const files = new Set(specification.canonicalFiles);
  const targets = new Map();
  const sourceOwners = new Map();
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
        if (!targets.has(owner)) targets.set(owner, canonicalPage(readFileSync(path.join(repository, owner), 'utf8')));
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
        if (basis) collectSections(page, sections, owner, label, basis);
        if (kind === 'source') for (const id of ids) {
          const identity = owner + '#' + id;
          const previous = sourceOwners.get(identity);
          if (previous && previous !== label) issues.push(`Duplicate canonical requirement ownership: ${identity} (${previous}, ${label}); use one matrix row with all required packages`);
          else sourceOwners.set(identity, label);
        }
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
  const proofIssues = completionIssues(content, matrix);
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
    lifecycle, matrix, proofIssues, matrixIssues: issues, validationConsistent,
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
    archiveConsistent: validationConsistent && lifecycle === 'completed' && !proofIssues.length,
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
  const basis = new Map();
  if (!options.repository) state.implementationReady = false;
  if (options.repository && state.lifecycle === 'active') {
    const config = loadIntentLayerConfig(options.repository);
    const spec = resolveSpecification(options.repository, config);
    const issues = canonicalRowIssues(state.matrix, options.repository, options.file, spec, basis);
    if (!spec.exists) issues.push('Missing canonical specification for this repository');
    state.matrixIssues.push(...config.warnings, ...spec.warnings, ...ownerPathIssues(options.repository, config, spec, options.file), ...issues);
    if (!options.printBasis && ['PASS', 'PASS_WITH_WARNINGS'].includes(state.status)) {
      state.matrixIssues.push(...compareBasis(state.blocks[0], basis));
    }
    state.matrixIssues.push(...exitGates(content, new Set(matrixRows(state.matrix).map(row => row[0])), false).issues);
    if (state.matrixIssues.length) state.implementationReady = false;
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
  if (options.closeout || state.lifecycle === 'completed') {
    for (const issue of state.proofIssues) console.log(`completion_issue: ${issue}`);
  }
  const closeoutReady = state.implementationReady && !state.proofIssues.length;
  if (options.closeout) console.log(`closeout_ready: ${closeoutReady}`);
  console.log(`archive_consistent: ${state.archiveConsistent}`);
  console.log(`implementation_ready: ${state.implementationReady}`);
  console.log('note: digest validity does not prove that specification or repository assumptions remain current.');

  if (options.closeout && !closeoutReady) process.exitCode = 1;
  if (options.check && !(options.archive ? state.archiveConsistent : state.implementationReady)) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main();
