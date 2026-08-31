#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { fencedLineMask } from './common.mjs';

function parseArguments(argv) {
  let fileArgument;
  let repositoryArgument;
  let check = false;
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--check') check = true;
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
      console.log('Usage: node phase-plan-state.mjs <phase-checklist.md> [--repository <path>] [--check]');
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
    console.error('Usage: node phase-plan-state.mjs <phase-checklist.md> [--repository <path>] [--check]');
    process.exit(2);
  }
  const repository = repositoryArgument ? path.resolve(repositoryArgument) : undefined;
  return {
    file: path.isAbsolute(fileArgument) ? path.resolve(fileArgument) : path.resolve(repository || '.', fileArgument),
    repository,
    check,
  };
}

function headingTitle(line) {
  const match = line.match(/^##(?!#)\s+(.+?)\s*$/);
  if (!match) return undefined;
  return match[1].replace(/^\d+\.\s+/, '').replace(/\s+#+\s*$/, '').trim().toLowerCase();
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
    const title = headingTitle(line);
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
      const title = headingTitle(rawLine);
      if (title !== undefined) {
        excluded = title === 'phase plan validation' || title === 'completion evidence';
        if (excluded) continue;
      }
    }
    if (excluded) continue;
    let line = rawLine.replace(/[ \t]+$/g, '');
    line = line.replace(/^(\s*[-*]\s+)\[[ xX]\]/, '$1[ ]');
    line = line.replace(/^(\s*-\s+Evidence:)\s*.*$/i, '$1');
    output.push(line);
  }
  return `${output.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

export function planDigest(content) {
  return `sha256:${createHash('sha256').update(normalizedPlanContent(content), 'utf8').digest('hex')}`;
}

function withoutFencedBlocks(content) {
  const lines = String(content ?? '').replace(/\r\n/g, '\n').split('\n');
  const fenced = fencedLineMask(lines);
  return lines.map((line, index) => (fenced[index] ? '' : line)).join('\n');
}

export function validationField(block, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return withoutFencedBlocks(block).match(new RegExp(`^${escaped}:\\s*(.*?)\\s*$`, 'im'))?.[1];
}

export function nearValidationHeadings(content) {
  return withoutFencedBlocks(content)
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(headingTitle)
    .filter((title) => title?.startsWith('phase plan validation') && title !== 'phase plan validation');
}

export function phasePlanState(content) {
  const digest = planDigest(content);
  const blocks = validationBlocks(content);
  const block = blocks[0] ?? '';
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
  const headingIssues = blocks.length === 0 ? nearValidationHeadings(content) : [];
  const implementationReady =
    blocks.length === 1 &&
    headingIssues.length === 0 &&
    acceptedStatus &&
    digestMatches &&
    validationFieldsComplete &&
    noBlockingFindings &&
    warningsMatchStatus;
  return {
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
    implementationReady,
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
  const content = readFileSync(options.file, 'utf8');
  const state = phasePlanState(content);
  console.log('=== Phase Plan State ===');
  console.log(`file: ${options.file}`);
  console.log(`repository: ${options.repository || 'not-specified'}`);
  console.log(`status: ${state.status}`);
  console.log(`validation_block_count: ${state.blocks.length}`);
  console.log(`validation_heading_issue: ${state.headingIssues.join(', ') || 'none'}`);
  console.log(`plan_digest: ${state.digest}`);
  console.log(`recorded_plan_digest: ${state.recordedDigest}`);
  console.log(`plan_digest_matches: ${state.digestMatches}`);
  console.log(`validation_fields_complete: ${state.validationFieldsComplete}`);
  console.log(`blocking_findings: ${state.blockingFindings}`);
  console.log(`warnings_match_status: ${state.warningsMatchStatus}`);
  console.log(`implementation_ready: ${state.implementationReady}`);
  console.log('note: digest validity does not prove that specification or repository assumptions remain current.');

  if (options.check && !state.implementationReady) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main();
