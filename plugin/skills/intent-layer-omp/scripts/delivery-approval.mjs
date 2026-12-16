import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { markdownTargets, normalizeRepositoryRelativePath, withoutFencedBlocks } from './common.mjs';

const clean = value => value.replace(/[*\x60]/g, '').trim();
const stateName = value => clean(value).replace(/\.$/, '').replace(/^["']+|["']+$/g, '').trim().toLowerCase();
const states = new Set(['approved', 'conditionally ready', 'discovery draft']);

const refusedState = /^(?:draft|discovery draft|rejected|blocked|unapproved|unaccepted|not approved)\b/i;

function lifecycle(source) {
  let quotedRefusal = false;
  const text = source.replace(/^﻿/, '');
  const display = new Set();
  const canonical = new Set();
  const lines = withoutFencedBlocks(text).split(/\r?\n/);
  // YAML front matter is document metadata, and its lines are never headings. It opens on
  // the first line and holds only keys, list items and continuations up to its closing line;
  // a document that merely starts with a horizontal rule has none.
  let frontMatterEnd = -1;
  if (/^---\s*$/.test(lines[0] || '') && /^[A-Za-z_][\w.-]*\s*:/.test(lines[1] || '')) {
    const close = lines.findIndex((line, index) => index > 0 && /^(?:---|\.\.\.)\s*$/.test(line));
    if (close > 0 && lines.slice(1, close).every(line => /^(?:[A-Za-z_][\w.-]*\s*:|\s+\S|-\s)/.test(line))) frontMatterEnd = close;
  }
  const sections = new Map(markdownTargets(text).sections.map(section => [section.start, section]));
  const field = /^(?:\|\s*)?(canonical status|(?:(?:spec(?:ification)?|document)\s+)?(?:status|lifecycle(?: state)?))\s*(?::\s*|\|\s*)([^|]+?)(?:\s*\|)?$/i;
  // A section titled Approval (singular) records the document's sign-off; Approvals is left
  // to product behavior.
  const metadataTitle = /^(?:(?:(?:document|specification|spec)\s+)?(?:metadata|overview|status|lifecycle|approval|sign-?off)|(?:document|specification|spec)\s+(?:control|info(?:rmation)?))\s*$/i;
  const metadataSection = section => metadataTitle.test(clean(section.title).replace(/^\d+(?:\.\d+)*[.)]?\s+/, ''));
  let metadata = true;
  let titled = false;
  let titleChapter = true;
  for (const [index, raw] of lines.entries()) {
    const line = clean(raw).replace(/^[-*]\s+/, '');
    const match = line.match(field);
    // ATX and underlined headings count alike. A line above a `---` rule is a heading only
    // when it reads as a title: not a status field, a list or table line, a sentence, an
    // empty or commented-out line, a one- or two-dash underline, or a `Key: value` line that
    // directly follows other header text.
    let section = index > frontMatterEnd && !match ? sections.get(index) : undefined;
    if (section && !section.title.trim()) section = undefined;
    if (section && !/^ {0,3}#/.test(raw)) {
      const written = clean(raw);
      if (/^-{1,2}$/.test((lines[index + 1] || '').trim()) || /^(?:[-*+]\s|\d+[.)]\s|\|)/.test(written) || /[.!?;,]$/.test(written) ||
          (index > 0 && lines[index - 1].trim() && /^[A-Za-z][\w /-]{0,40}:\s*\S/.test(written))) section = undefined;
    }
    // Only a top-level section can hold document metadata, and its subsections inherit
    // that, so a Status subsection of a product section never speaks for the document.
    // The first H1 is the document title; its H2s are the top-level sections. A later H1
    // is a chapter, and the H2s below it are its subsections.
    if (section?.level === 1 && titled) {
      metadata = metadataSection(section);
      titleChapter = false;
    } else if (section?.level === 2 && titleChapter) metadata = metadataSection(section);
    if (section) titled = true;
    // A Status line in the body describes product behavior, not this document.
    if (metadata && line.startsWith('>')) {
      const quote = line.replace(/^(?:>\s*)+/, '').replace(/^[-*]\s+/, '').match(field);
      if (quote && refusedState.test(stateName(quote[2]))) quotedRefusal = true;
    }
    if (match && metadata) (match[1].toLowerCase() === 'canonical status' ? canonical : display).add(stateName(match[2]));
  }
  const [label] = display;
  const [mapping] = canonical;
  if (display.size > 1 || canonical.size > 1 || (mapping && (!label || !states.has(mapping) || (states.has(label) && label !== mapping)))) return 'conflict';
  const refused = refusedState.test(label || '');
  if (quotedRefusal && (mapping || label) && !refused) return 'conflict';
  if (refused) return mapping && mapping !== 'discovery draft' ? 'conflict' : 'discovery draft';
  if (mapping) return mapping;
  if (['approved for implementation', 'ready for implementation', 'implementation-ready'].includes(label)) return 'approved';
  return label || 'unrecognized';
}

function indexDocument(text) {
  const headings = markdownTargets(text).sections;
  const sections = new Map();
  const stack = [];
  const lines = text.split(/\r?\n/);
  for (const heading of headings) {
    while (stack.length && stack.at(-1).level >= heading.level) stack.pop().end = heading.start;
    const item = { ...heading, end: lines.length };
    stack.push(item);
    sections.set(item.slug, item);
  }
  return { text, sections, lines };
}

function section(document, slug) {
  const range = document.sections.get(slug);
  return range && document.lines.slice(range.start, range.end).join('\n');
}

function pin(basis, key, value) {
  if (basis) basis.set(key, { hash: createHash('sha256').update(value).digest('hex'), rows: new Set(['delivery approval']) });
}

function links(cell, rootFile, texts) {
  const result = [];
  for (const match of cell.matchAll(/\[[^\]\n]+\]\(\s*(?:<([^>]+)>|([^\s)]+))\s*\)/g)) {
    let name, slug;
    const [rawName, rawSlug, extra] = (match[1] || match[2]).split('#');
    if (!rawSlug || extra !== undefined) return [];
    try {
      name = decodeURIComponent(rawName);
      slug = decodeURIComponent(rawSlug);
    } catch { return []; }
    const file = name ? path.posix.normalize(path.posix.join(path.posix.dirname(rootFile), name)) : rootFile;
    if (!texts.get(file)?.sections.has(slug)) return [];
    result.push({ file, slug });
  }
  return result;
}

function table(document, title, columns) {
  const matches = [...document.sections.values()].filter(h => h.level === 2 && h.title === title);
  if (matches.length !== 1) return undefined;
  const body = withoutFencedBlocks(section(document, matches[0].slug)).split('\n').slice(1);
  const lines = body.filter(line => /^\s*\|/.test(line)).map(line =>
    line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(cell => cell.trim()));
  const [header, divider, ...rows] = lines;
  if (header?.map(c => clean(c).toLowerCase()).join('|') !== columns || divider?.length !== header.length ||
      !divider.every(c => /^:?-{3,}:?$/.test(c)) || rows.some(row => row.length !== header.length || row.some(c => !c))) return undefined;
  return rows;
}

function conditionalReadiness(spec, texts, phases, basis) {
  const root = spec.rootRelative;
  const metadata = withoutFencedBlocks(texts.get(root).text).split(/^\s*##\s/m, 1)[0].replace(/[*\x60]/g, '');
  const authorities = [...metadata.matchAll(/^\s*(?:[-*]\s+)?Approved by:[ \t]*(.+)$/gim)];
  if (authorities.length !== 1 || /^(?:pending|tbd|none|unknown|n\/a|\{)/i.test(authorities[0][1].trim()))
    return ['Conditional scope requires the original Approved by authority'];
  pin(basis, 'approval-authority:' + root, authorities[0][1].trim());
  const readiness = table(texts.get(root), 'implementation readiness', 'phase|readiness|acceptance|required canonical context|unresolved decisions');
  const decisions = table(texts.get(root), 'unresolved decisions', 'decision|blocks|owner|resolution trigger');
  if (!readiness || !decisions) return ['Missing or malformed Implementation Readiness or Unresolved Decisions table'];
  const settled = new Set();
  const issues = [];
  for (const row of readiness) {
    const targets = links(row[0], root, texts);
    const heading = targets.length === 1 && texts.get(targets[0].file).sections.get(targets[0].slug);
    if (!heading || heading.level !== 2 || !/^phase\s+\d+\b/i.test(heading.title)) {
      issues.push('Unresolved or ambiguous readiness phase: ' + row[0]);
      continue;
    }
    const key = targets[0].file + '#' + targets[0].slug;
    if (!phases.has(key)) continue;
    if (settled.has(key)) issues.push('Duplicate readiness row for ' + key);
    settled.add(key);
    const context = links(row[3], root, texts);
    if (clean(row[1]).toLowerCase() !== 'ready' || clean(row[2]).toLowerCase() !== 'accepted' || clean(row[4]).toLowerCase() !== 'none' || !context.length)
      issues.push('Require Ready, Accepted, resolved canonical context and no blockers for ' + key);
    pin(basis, 'readiness:' + key, JSON.stringify(row));
    for (const {file, slug} of context) pin(basis, 'approval-context:' + file + '#' + slug, section(texts.get(file), slug));
  }
  if (!phases.size) issues.push('Cannot resolve owning phase for conditional implementation');
  for (const key of phases) if (!settled.has(key)) issues.push('Missing readiness row for ' + key);
  for (const row of decisions) {
    const targets = links(row[1], root, texts);
    if (!targets.length) issues.push('Unresolved blocked phase in decision ' + row[0]);
    if (targets.some(t => phases.has(t.file + '#' + t.slug))) issues.push('Unresolved decision blocks this delivery: ' + row[0]);
  }
  return issues;
}

function decisionIssues(repository, locator, scope, basis, external, checklist, review, confirmations, supplements) {
  const match = locator?.match(/^([^#]+)#([^#\s]+)$/);
  if (!match) return ['Scope approval requires an independently verifiable affirmative decision and exact scope locator'];
  const [, name, slug] = match;
  try {
    let file;
    if (name === 'external') {
      if (!external) throw Error('supply the original --approval-record=<file> for this session');
      file = external;
    } else {
      if (!normalizeRepositoryRelativePath(name) || !/\.md$/i.test(name)) throw Error('invalid repository decision path');
      file = realpathSync(path.resolve(repository, name));
      const rel = path.relative(realpathSync(repository), file);
      if (rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) throw Error('decision is outside repository');
    }
    const record = statSync(file, { bigint: true });
    const plan = statSync(checklist, { bigint: true });
    if (realpathSync(file) === realpathSync(checklist) || (record.ino && record.ino === plan.ino && record.dev === plan.dev)) throw Error('the checklist cannot approve its own scope');
    const original = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const evidence = name === 'external' && slug === '@record' ? original : section(indexDocument(original), slug);
    if (!evidence) throw Error('missing decision heading');
    const body = withoutFencedBlocks(evidence);
    const verdicts = [...body.matchAll(/^(?:Decision|Approval):[ \t]*(.+)$/gmi)];
    const scopes = [...body.matchAll(/^Approved scope:[ \t]*(.+)$/gmi)];
    const parts = value => value.split(';').map(s => s.trim()).sort().join(';');
    if (verdicts.length || scopes.length) {
      if (verdicts.length !== 1 || !/^(approved|accepted)$/i.test(verdicts[0][1].trim()) ||
          scopes.length !== 1 || parts(scopes[0][1]) !== parts(scope || '')) throw Error('decision does not affirm this exact scope');
    } else {
      // Formal review can interpret an original nonstandard decision. Bind the complete
      // statement and its named subjects to this plan without trusting a checklist assertion.
      const paragraph = review?.quote;
      const names = (scope || '').split(';').map(s => s.trim());
      const approved = typeof paragraph === 'string' &&
        /^(?:(?:I|we)\s+(?:explicitly\s+)?(?:approve|accept)\b|(?:approved|accepted)\s+(?:scope|for implementation)\b)/i.test(paragraph.trim()) &&
        !/\b(?:not|never|unaccepted|unapproved|blocked|pending|awaiting|draft|discussion only|except|unless|conditional(?:ly)?)\b/i.test(paragraph);
      if (!approved || !body.split(/\n\s*\n/).some(block => block.trim() === paragraph.trim()) ||
          review?.source !== locator || !names.every(name => {
            const subject = review?.subjects?.[name];
            return typeof subject === 'string' && subject.trim().length > 1 && paragraph.includes(subject);
          })) throw Error('missing reviewed affirmative original decision for the assigned scope');
      // A subject mapping provided by the checklist cannot extend a root-only
      // statement to another owner. The decision itself must identify that file.
      for (const file of supplements) {
        if (!paragraph.includes(file)) throw Error('original decision does not name ' + file);
      }
    }
    pin(basis, 'approval:' + locator, evidence);
    // The record shows what was decided, never who decided it. The user confirms that part.
    confirmations.push({
      token: createHash('sha256').update(JSON.stringify(['approval', scope, locator,
        createHash('sha256').update(evidence).digest('hex'), review?.quote ?? null])).digest('hex').slice(0, 16),
      reason: 'scope approval for ' + scope + ' rests on ' + locator + ', whose authority no script can verify',
    });
    return [];
  } catch (error) { return ['Unverified scope approval: ' + error.message]; }
}

export function deliveryApproval(repository, spec, scope, approval, phases, basis, external, unowned = [], checklist, review, confirmations = []) {
  const files = spec.specificationProfile === 'explicit' && basis
    ? spec.canonicalFiles.filter(file => file === spec.rootRelative ||
      [...basis.keys()].some(key => key.startsWith(file + '#') || key.startsWith('assignment:' + file + '#')))
    : spec.canonicalFiles;
  const texts = new Map(files.map(file => [file, indexDocument(readFileSync(path.join(repository, file), 'utf8'))]));
  const statuses = new Map([...texts].map(([file, document]) => [file, lifecycle(document.text)]));
  const explicit = spec.specificationProfile === 'explicit';
  const blocked = files.filter(file => ['conflict', 'discovery draft'].includes(statuses.get(file)));
  if (blocked.length) return ['Unapproved or conflicting specification lifecycle: ' + blocked.join(', ')];
  if (spec.specificationProfile === 'modular' && new Set(statuses.values()).size > 1) {
    return ['Unapproved or conflicting specification lifecycle: ' + files.join(', ')];
  }
  if (approval && !/^[^\s#]+#[^#\s]+$/.test(approval) &&
      /\b(?:not approved|not accepted|unapproved|unaccepted|rejected|pending|blocked|awaiting (?:approval|sign-off))\b/i.test(approval))
    return ['Scope approval records a refusal or pending approval'];

  const conditional = files.filter(file => statuses.get(file) === 'conditionally ready');
  if (conditional.length) {
    if (statuses.get(spec.rootRelative) !== 'conditionally ready') {
      return ['Conditional readiness requires the matching root readiness record: ' + conditional.join(', ')];
    }
    if (unowned.length) return ['Cannot resolve owning phase for ' + unowned.join(', ')];
    const issues = conditionalReadiness(spec, texts, phases, basis);
    if (issues.length) return issues;
  }

  const needsDecision = files.filter(file => !states.has(statuses.get(file)));
  if (!needsDecision.length) return [];
  const supplements = explicit ? needsDecision.filter(file => file !== spec.rootRelative) : [];
  let required = scope;
  if (explicit) {
    // Bind sections reached through the matrix, even when the assignment names only the root.
    const subjects = new Set((scope || '').split(';').map(s => s.trim()).filter(Boolean));
    for (const file of supplements) {
      const cited = [...(basis || [])].filter(([key]) =>
        key.startsWith(file + '#') || key.startsWith('assignment:' + file + '#'));
      if (!cited.length) return ['Missing exact canonical scope for ' + file];
      for (const [key, entry] of cited) {
        if (!entry.rows.has('(phase scope)')) subjects.add(key.replace(/^assignment:/, ''));
      }
    }
    required = [...subjects].join('; ');
  }
  const issues = decisionIssues(repository, approval, required, basis, external, checklist, review, confirmations, supplements);
  return explicit ? issues.map(issue => issue + ' (' + needsDecision.join(', ') + ', required scope: ' + required + ')') : issues;
}
