import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { normalizedMarkdownH2Title, withoutFencedBlocks } from './common.mjs';

// Explicit metadata avoids treating incidental prose saying "completed" as an archive.
export function phaseReferenceState(content) {
  const visible = withoutFencedBlocks(content);
  let section = '';
  const completion = visible.split(/\r?\n/).filter((line) => {
    const heading = normalizedMarkdownH2Title(line);
    if (heading !== undefined) section = heading;
    return section === 'completion evidence';
  }).join('\n');
  const field = (text, name) => {
    const matches = [...text.matchAll(new RegExp(`^${name}:[ \\t]*(.*)$`, 'gmi'))];
    return matches.length === 1 ? matches[0][1].trim() : undefined;
  };
  const lifecycle = field(completion, 'Phase lifecycle')?.toLowerCase() || 'unknown';
  const completed = lifecycle === 'completed';
  const revision = field(completion, 'Evidence revision');
  const baselineRevision = field(visible, 'Baseline revision');
  // Keep the original field value for archive hashes. Count malformed labels
  // separately so an open plan cannot silently fall back to no baseline.
  const baselineDeclarations = (visible.match(/^[ \t]*(?:[-*+][ \t]+)?Baseline[ \t]+revision[ \t]*(?:[:=]|$)/gim) || []).length;
  return { completed, lifecycle, revision, baselineRevision, baselineDeclarations };
}

function git(target, args, options = {}) {
  return spawnSync('git', ['-C', target, ...args], {
    windowsHide: true, encoding: 'utf8', timeout: 30_000, maxBuffer: 64 * 1024 * 1024, ...options,
  });
}

const snapshots = new Map();

// Check the reachable history of this checklist, even when HEAD itself was
// reopened. Start with the original completion so a later seal cannot replace it.
export function checklistHistory(target, file) {
  const top = git(target, ['rev-parse', '--show-toplevel', '--is-shallow-repository']);
  if (top.status !== 0) return { status: 'unavailable' };
  const [root, shallow] = top.stdout.trimEnd().split(/\r?\n/);
  const relative = path.relative(root, file).split(path.sep).join('/');
  if (!relative || relative === '..' || relative.startsWith('../') || path.isAbsolute(relative)) {
    return { status: 'unavailable' };
  }
  if (git(root, ['rev-parse', '--verify', 'HEAD']).status !== 0) return { status: 'unavailable' };
  let status = shallow === 'true' ? 'incomplete (shallow Git history)' : 'available';
  const locations = [{ name: relative, tip: 'HEAD' }];
  const renames = git(root, ['--literal-pathspecs', 'log', '--follow', '--diff-filter=R', '--name-status',
    '--format=%x00%H', '-z', 'HEAD', '--', relative]);
  if (renames.status !== 0) status = 'incomplete (unreadable Git history)';
  // A prior path is relevant only on the older side of its recorded rename.
  for (const part of (renames.stdout || '').split('\0\0')) {
    const [revision, change, from, to] = part.replace(/^\0/, '').split('\0');
    if (!/^\nR\d+$/.test(change || '') || to !== locations.at(-1).name) continue;
    locations.push({ name: from, tip: revision + '^' });
  }
  for (const { name, tip } of locations.reverse()) {
    const log = git(root, ['--literal-pathspecs', 'log', '--full-history', '--topo-order', '--reverse',
      '--format=%H', '-z', tip, '--', name]);
    if (log.status !== 0) { status = 'incomplete (unreadable Git history)'; continue; }
    const revisions = log.stdout.split('\0').filter(Boolean);
    for (let start = 0; start < revisions.length; start += 64) {
      const batch = revisions.slice(start, start + 64);
      const requests = batch.map(revision => revision + ':' + name);
      const result = git(root, ['cat-file', '--batch', '-Z'], { encoding: null, input: requests.join('\0') + '\0' });
      if (result.status !== 0) {
        // Older Git and oversized batches retain bounded per-object lookup.
        for (const revision of batch) {
          const entry = git(root, ['--literal-pathspecs', 'ls-tree', '-z', revision, '--', name]);
          if (entry.status !== 0) { status = 'incomplete (unreadable Git history)'; continue; }
          const oid = entry.stdout.match(/^\d+ blob ([a-f\d]+)\t/)?.[1];
          if (!oid) continue;
          const blob = git(root, ['cat-file', 'blob', oid]);
          if (blob.status !== 0) { status = 'incomplete (unreadable Git history)'; continue; }
          if (phaseReferenceState(blob.stdout).completed) return { status, completed: blob.stdout, revision, name };
        }
        continue;
      }
      let offset = 0;
      for (const revision of batch) {
        const end = result.stdout.indexOf(0, offset);
        if (end < offset) return { status: 'incomplete (unreadable Git history)' };
        const header = result.stdout.toString('utf8', offset, end);
        offset = end + 1;
        if (header.endsWith(' missing')) continue;
        const info = header.match(/^[a-f\d]+ (\w+) (\d+)$/);
        if (!info) return { status: 'incomplete (unreadable Git history)' };
        const next = offset + Number(info[2]);
        if (result.stdout[next] !== 0) return { status: 'incomplete (unreadable Git history)' };
        if (info[1] === 'blob') {
          const content = result.stdout.toString('utf8', offset, next);
          if (phaseReferenceState(content).completed) return { status, completed: content, revision, name };
        }
        offset = next + 1;
      }
    }
  }
  return { status };
}

// Include absent files in a full audit, including a completed custom delivery
// whose registration was removed with it. Follow actual Git renames forward.
export function missingArchiveIssues(target, registered = []) {
  const top = git(target, ['rev-parse', '--show-toplevel']);
  if (top.status !== 0) return { issues: [], limits: ['Checklist history unavailable'] };
  const root = top.stdout.trimEnd();
  const changes = git(root, ['log', '--reverse', '--topo-order', '--full-history', '-m', '--format=', '--name-status', '-z', '-M', '--diff-filter=DR', 'HEAD']);
  const pending = git(root, ['diff', '--name-status', '-z', '-M', '--diff-filter=DR', 'HEAD']);
  const limits = new Set();
  const origins = new Set([...registered].map(name => path.relative(root, path.resolve(target,name)).split(path.sep).join('/')));
  const redirects = new Map();
  const renamedFrom = new Map();
  const issues = [];
  for (const result of [changes, pending]) {
    if (result.status !== 0) { limits.add('Checklist deletion history incomplete'); continue; }
    const fields = result.stdout.split('\0');
    for (let i = 0; i < fields.length - 1;) {
      const code = fields[i++].trim();
      const name = fields[i++];
      if (!name) break;
      if (/\.md$/i.test(name)) origins.add(name);
      if (code.startsWith('R')) {
        const renamed = fields[i++];
        redirects.set(name, renamed);
        renamedFrom.set(renamed, [...(renamedFrom.get(renamed) || []), name]);
      } else redirects.delete(name);
    }
  }
  if (git(root, ['rev-parse', '--is-shallow-repository']).stdout.trim() === 'true') limits.add('Checklist deletion history incomplete (shallow Git history)');
  // One history pass names every Markdown path that ever recorded a completed lifecycle,
  // so unrelated deleted documents cost nothing. If it fails, inspect each path as before.
  // Search the root commit and attribute-excluded files too, whatever the repository configures.
  const recorded = git(root, ['log', '--full-history', '-m', '--root', '--text', '--format=', '--name-only', '-z', '-i',
    '-G', '^Phase lifecycle:.*completed', 'HEAD', '--', ':(glob,icase)**/*.md']);
  const completedEver = recorded.status === 0
    ? new Set(recorded.stdout.split('\0').map(name => name.trim()).filter(Boolean)) : undefined;
  const lineage = name => {
    const names = new Set([name]);
    for (const current of names) for (const earlier of renamedFrom.get(current) || []) names.add(earlier);
    return [...names];
  };
  for (const name of origins) {
    const original = path.join(root,name);
    if (statSync(original, {throwIfNoEntry: false})?.isFile() || !safePlannedPath(target, original)) continue;
    if (completedEver && !lineage(name).some(earlier => completedEver.has(earlier))) continue;
    const history = checklistHistory(root, original);
    if (history.status !== 'available') limits.add('Checklist history ' + history.status + ': ' + name);
    if (!history.completed) continue;
    const seen = new Set();
    let dest = name;
    while (redirects.has(dest) && !seen.has(dest)) { seen.add(dest); dest = redirects.get(dest); }
    const file = path.join(root,dest);
    if (dest !== name && existsSync(file) && safePlannedPath(target,file) && statSync(file).isFile() &&
        readFileSync(file,'utf8').replace(/\r\n/g,'\n') === history.completed.replace(/\r\n/g,'\n')) continue;
    issues.push('Deleted or replaced completed checklist: ' + name +
      (history.revision ? ' (first completed in Git at ' + history.revision.slice(0, 12) + ':' + history.name + ')' : ''));
  }
  return { issues, limits: [...limits] };
}

export function unchangedSinceCompletion(target, file, history) {
  if (history.status !== 'available' || !history.revision || !history.completed) return false;
  const changes = git(target, ['--literal-pathspecs', 'log', '--follow', '-m', '--format=', '--raw', '--no-abbrev',
    '-z', history.revision + '..HEAD', '--', path.relative(target, file).split(path.sep).join('/')]);
  if (changes.status !== 0) return false;
  const fields = changes.stdout.split('\0');
  for (let i = 0; i < fields.length - 1;) {
    const row = fields[i++].trim().match(/^:\d+ \d+ ([a-f\d]+) ([a-f\d]+) (R100)$/);
    if (!row || row[1] !== row[2]) return false;
    i += 2;
  }
  return history.completed.replace(/\r\n/g,'\n') === readFileSync(file,'utf8').replace(/\r\n/g,'\n');
}

function snapshot(target, revision) {
  if (!/^(?:[a-f0-9]{7,40}|[a-f0-9]{64})$/i.test(revision || '')) return undefined;
  const key = JSON.stringify([target, revision]);
  if (snapshots.has(key)) return snapshots.get(key);
  const top = git(target, ['rev-parse', '--show-toplevel']);
  const tree = git(target, ['ls-tree', '-r', '-t', '-z', '--name-only', '--full-tree', `${revision}^{commit}`]);
  const result = top.status === 0 && tree.status === 0
    ? { root: path.resolve(top.stdout.trimEnd()), paths: new Set(tree.stdout.split('\0').filter(Boolean)) }
    : undefined;
  snapshots.set(key, result);
  return result;
}

export function revisionAvailable(target, revision) {
  return Boolean(snapshot(target, revision));
}

export function revisionContains(target, revision, file) {
  const tree = snapshot(target, revision);
  return Boolean(tree?.paths.has(path.relative(tree.root, file).split(path.sep).join('/')));
}

export function revisionText(target, revision, file) {
  if (!revisionContains(target, revision, file)) return undefined;
  const tree = snapshot(target, revision);
  const relative = path.relative(tree.root, file).split(path.sep).join('/');
  const result = git(target, ['show', `${revision}:${relative}`]);
  return result.status === 0 ? result.stdout : undefined;
}

// Audit only. An absent key cannot be cleared. A present key was never
// tracked at this revision or in its ancestry; its value is the ignore match.
function inspectMissingPaths(target, revision, files) {
  const tree = snapshot(target, revision);
  const results = new Map();
  if (!tree) return results;
  const names = new Map();
  const rules = new Set();
  for (const file of files) {
    const local = path.relative(target, file);
    const name = path.relative(tree.root, file).split(path.sep).join('/');
    if (!local || local === '..' || local.startsWith('..' + path.sep) || path.isAbsolute(local) ||
        tree.paths.has(name) || /[:\\\x00-\x1f]/.test(name) ||
        name.split('/').some(part => !part || /^\.git$/i.test(part) || /[. ]$/.test(part))) continue;
    // Keep file and directory probes separate even when they resolve to
    // the same pathname. Git applies directory-only rules to the latter.
    names.set(file.endsWith('/') ? name + '/' : name, file);
    for (let dir = path.posix.dirname(name); ; dir = path.posix.dirname(dir)) {
      const rule = path.posix.join(dir, '.gitignore');
      if (tree.paths.has(rule)) rules.add(rule);
      if (dir === path.posix.dirname(dir)) break;
    }
  }
  if (!rules.size) return results;

  // Git has no --revision option for check-ignore. Give it just the applicable
  // committed rules, without the user's index, global excludes or info/exclude.
  const listed = git(tree.root, ['--literal-pathspecs', 'ls-tree', '-z', revision, '--', ...rules]);
  if (listed.status !== 0) return results;
  let scratch;
  try {
    scratch = mkdtempSync(path.join(tmpdir(), 'intent-ignore-'));
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
    env.GIT_CONFIG_NOSYSTEM = '1';
    env.GIT_CONFIG_GLOBAL = path.join(scratch, 'no-global-config');
    if (git(scratch, ['init', '-q', '--template='], { env }).status !== 0) return results;
    for (const entry of listed.stdout.split('\0').filter(Boolean)) {
      const match = entry.match(/^100(?:644|755) blob ([a-f0-9]+)\t(.+)$/);
      if (!match || !rules.delete(match[2])) return results;
      const blob = git(tree.root, ['cat-file', 'blob', match[1]], { encoding: null });
      if (blob.status !== 0) return results;
      const destination = path.join(scratch, match[2]);
      mkdirSync(path.dirname(destination), { recursive: true });
      writeFileSync(destination, blob.stdout, { flag: 'wx' });
    }
    if (rules.size) return results;
    const probes = [...names.keys()];
    const matches = git(scratch, ['-c', 'core.ignoreCase=false', '-c', 'core.excludesFile=no-global-excludes',
      'check-ignore', '--no-index', '--stdin', '-z'], { env, input: probes.join('\0') + '\0' });
    if (matches.status !== 0 || matches.stderr) return results;
    const matched = new Set(matches.stdout.split('\0').filter(name => names.has(name)));
    if (!matched.size) return results;
    const shallow = git(tree.root, ['rev-parse', '--is-shallow-repository']);
    if (shallow.status !== 0 || shallow.stdout.trim() !== 'false') return results;
    // Check all interpretations, including unignored alternatives, for
    // deletions and renames in one history walk per revision.
    const paths = new Set(probes.map(name => name.replace(/\/$/, '')));
    const deleted = git(tree.root, ['--literal-pathspecs', 'log', '--full-history', '-m', '--no-renames',
      '--diff-filter=D', '--format=', '--name-only', '-z', revision, '--', ...paths]);
    if (deleted.status !== 0) return results;
    for (const file of deleted.stdout.split('\0')) {
      for (let name = file; name && name !== '.'; name = path.posix.dirname(name)) {
        names.delete(name);
        names.delete(name + '/');
      }
    }
    for (const [name, file] of names) results.set(file, matched.has(name));
  } catch {
    return new Map();
  } finally {
    if (scratch) rmSync(scratch, { recursive: true, force: true, maxRetries: 3 });
  }
  return results;
}

export function historicalIgnoredPaths(target, revision, files) {
  const results = inspectMissingPaths(target, revision, files);
  return new Set([...results].filter(([, ignored]) => ignored).map(([file]) => file));
}

export function ignoredGuidePaths(target, references) {
  const head = git(target, ['rev-parse', '--verify', 'HEAD']);
  if (head.status !== 0) return new Set();
  const results = inspectMissingPaths(target, head.stdout.trim(), references.flatMap(ref => ref.candidates));
  return new Set(references.filter(({ candidates, advisoryOnly, localDirectory }) => {
    if (!candidates.every(file => results.has(file))) return false;
    // A bare prerequisite can add a note only. A single directory such as
    // .temp/ must match at the guide. Ambiguous longer paths need all matches.
    if (advisoryOnly) return candidates.some(file => results.get(file));
    if (localDirectory) return results.get(candidates.at(-1));
    return candidates.every(file => results.get(file));
  }));
}

// Run immediately after the checks, against the explicit inputs those checks exercised.
export function matchesTestedSnapshot(target, revision, paths, { baseline, deleted = [] } = {}) {
  const all = [...paths, ...deleted];
  if (!all.length || !revisionAvailable(target, revision)) return false;
  if (all.some(file => !file || path.isAbsolute(file) || !safePlannedPath(target, path.resolve(target, file)))) return false;
  const tree = snapshot(target, revision);
  for (const name of paths) {
    const relative = path.relative(tree.root, path.resolve(target, name)).split(path.sep).join('/');
    if (relative && !tree.paths.has(relative)) return false;
  }
  if (deleted.length) {
    if (!revisionAvailable(target, baseline) || git(target, ['merge-base', '--is-ancestor', baseline, revision]).status !== 0) return false;
    for (const name of deleted) {
      const file = path.resolve(target, name);
      if (lstatSync(file, { throwIfNoEntry: false }) || revisionContains(target, revision, file) || !revisionContains(target, baseline, file)) return false;
    }
  }
  const args = ['--', ...all];
  // Git may skip content comparisons for assume-unchanged or sparse entries.
  const flags = git(target, ['--literal-pathspecs', 'ls-files', '-v', '-z', ...args]);
  if (flags.status !== 0 || flags.stdout.split('\0').some(entry => /^[a-zS] /.test(entry))) return false;
  const diff = git(target, ['--literal-pathspecs', 'diff', '--quiet', '--no-ext-diff', revision, ...args]);
  const extra = git(target, ['--literal-pathspecs', 'ls-files', '--others', '-z', ...args]);
  return diff.status === 0 && extra.status === 0 && extra.stdout === '';
}

if (process.argv[1] && existsSync(process.argv[1]) && path.relative(realpathSync(process.argv[1]), realpathSync(new URL(import.meta.url))) === '') {
  const [target, revision, ...args] = process.argv.slice(2);
  let baseline;
  const paths = [];
  const deleted = [];
  let literal = false;
  let invalid = false;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (!literal && arg === '--') literal = true;
    else if (!literal && arg === '--baseline') {
      if (baseline || !args[index + 1]) invalid = true;
      baseline = args[++index];
    } else if (!literal && arg === '--deleted') {
      if (!args[index + 1]) invalid = true;
      deleted.push(args[++index]);
    } else if (!literal && arg.startsWith('--')) invalid = true;
    else paths.push(arg);
  }
  if (!target || target === '--help' || !revision || invalid || (!paths.length && !deleted.length) || Boolean(baseline) !== Boolean(deleted.length)) {
    console.log('Usage: node context-freshness.mjs <repository> <evidence-commit> [tested-relative-path ...] [--baseline <commit> --deleted <path> ...]');
    process.exitCode = target === '--help' ? 0 : 2;
  } else {
    const matches = matchesTestedSnapshot(path.resolve(target), revision, paths, { baseline, deleted });
    console.log(`tested_snapshot_matches: ${matches}`);
    if (!matches) process.exitCode = 1;
  }
}

// The same field boundaries apply to validation, coverage and freshness checks.
// Keep one entry per source line so evidence outside the field stays current.
export function planFieldLines(lines) {
  let field;
  return lines.map(line => {
    // A reference is one labelled line, never an exemption for later siblings.
    const reference = line.match(/^([ \t]*)(?:-[ \t]+)?Reference only:[ \t]*(.*)$/i);
    if (reference) {
      const nested = field && reference[1].length > field.indent;
      if (!nested || ['change', 'acceptance'].includes(field.name)) {
        if (!nested) field = undefined;
        return { name: 'reference only', first: true, value: reference[2].trim() };
      }
    }
    const match = line.match(/^([ \t]*)-[ \t]+(Target(?:\/non-goals)?|Planned target|File ownership|Non-goals?|Tests|Focused validation|Change|Acceptance):[ \t]*(.*)$/i);
    if (match) {
      field = { name: match[2].toLowerCase(), indent: match[1].length };
      return { name: field.name, first: true, value: match[3].trim() };
    }
    if (!line.trim()) return undefined;
    if (!field || line.length - line.trimStart().length <= field.indent || /^\s*#{1,6}\s/.test(line)) {
      field = undefined;
      return undefined;
    }
    const value = line.trim().replace(/^(?:[-*+]|\d+[.)])(?:\s+|$)/, '');
    return { name: field.name, first: false, value };
  });
}

export function phaseReferenceLines(content, { commands = false } = {}) {
  const lines = withoutFencedBlocks(content).split(/\r?\n/);
  let section = '';
  const fields = planFieldLines(lines);
  const raw = commands ? content.split(/\r?\n/) : [];
  return lines.map((line, index) => {
    const heading = normalizedMarkdownH2Title(line);
    if (heading !== undefined) section = heading;
    if (section === 'requirement implementation matrix' && /^\s*\|/.test(line)) {
      const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/);
      return [
        { text: cells.slice(0, 3).join('|'), planned: false },
        { text: cells[3] || '', planned: false, baseline: true },
        { text: cells.slice(4, 6).join('|'), planned: true },
        { text: cells.slice(6).join('|'), planned: false },
      ];
    }
    if (fields[index]?.name === 'reference only') return [{ text: line, planned: false, baseline: true }];
    const planned = Boolean(fields[index]);
    const baseline = section === 'entry conditions and baseline' || /^Repository evidence basis:/i.test(line);
    if (planned && ['change', 'acceptance'].includes(fields[index].name)) {
      // An explicitly cited input or evidence path must already exist even on a planned line.
      const pieces = line.split(/((?:\b(?:existing|current|baseline)\s+(?:file|path|evidence|source)(?:\s*:\s*|\s+))(?:\x60[^\x60\n]+\x60|\[[^\]\n]+\]\([^)]+\)))/gi);
      return pieces.map((text, index) => ({ text, planned: index % 2 === 0, baseline }));
    }
    return [{ text: commands ? raw[index] : line, planned, baseline }];
  }).flat();
}

export function safePlannedPath(target, candidate) {
  const inside = (root, file) => {
    const relative = path.relative(root, file);
    return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
  };
  if (!inside(target, candidate)) return false;
  let ancestor = candidate;
  while (!existsSync(ancestor)) {
    const parent = path.dirname(ancestor);
    if (parent === ancestor) return false;
    ancestor = parent;
  }
  try { return inside(realpathSync(target), realpathSync(ancestor)); } catch { return false; }
}

// Inspect known command forms without running project-defined tasks or pretending
// to parse a complete shell language. Unknown selectors/forms stay unverified.
export function inspectCommands(target, entries, files = []) {
  const errors = [];
  const unverified = [];
  const read = (file) => readFileSync(file, 'utf8');
  const packageFiles = files.filter((file) => path.basename(file) === 'package.json');
  for (const { file, command } of entries) {
    try {
      let cwd = target;
      let text = command.trim().replace(/^\$\s+/, '');
      const cd = text.match(/^cd\s+(?:"([^"]+)"|'([^']+)'|([^\s;&]+))\s*&&\s*(.+)$/);
      if (cd) { cwd = path.resolve(target, cd[1] || cd[2] || cd[3]); text = cd[4]; }
      if (/^cd\s/.test(text)) {
        unverified.push(`Command requires semantic review in ${file}: ${command}`);
        continue;
      }
      const tokens = (text.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((token) => token.replace(/^(['"])(.*)\1$/, '$2'));
      const kind = tokens.shift();
      if (!/^(npm|pnpm|yarn|bun|cargo|make|gmake|just)$/.test(kind || '')) {
        if (/^(?:(?:\.\/|\.\\)?(?:gradlew(?:\.bat)?|gradle|mvnw?(?:\.cmd)?)|pytest|dotnet|go|ctest|cmake|tox|uv|python[\d.]*\s+-m\s+pytest)(?:\s|$)/i.test(text)) {
          unverified.push('Command requires semantic review in ' + file + ': ' + command);
        }
        continue;
      }
      const unknown = () => unverified.push(`Command requires semantic review in ${file}: ${command}`);
      if (/[;&|`$]/.test(text)) { unknown(); continue; }
      let manifest;
      let selector;
      const args = [];
      let unsupported = false;
      for (let index = 0; index < tokens.length; index++) {
        const token = tokens[index];
        // Arguments after -- belong to the script, not the package manager.
        if (token === '--' && /^(npm|pnpm|yarn|bun)$/.test(kind)) break;
        const [flag, inline] = token.split(/=(.*)/s);
        if (['--prefix', '--dir', '--cwd', '-C', '--directory', '--manifest-path', '-f', '--file', '--makefile', '--justfile', '-w', '--workspace', '--filter'].includes(flag)) {
          const value = inline ?? tokens[++index];
          if (!value) { unsupported = true; break; }
          if (['-w', '--workspace', '--filter'].includes(flag)) {
            if (selector) unsupported = true;
            selector = value;
          }
          else if (['--manifest-path', '-f', '--file', '--makefile', '--justfile'].includes(flag)) {
            if (manifest) unsupported = true;
            manifest = value;
          }
          else cwd = path.resolve(cwd, value);
        } else args.push(token);
      }
      if (unsupported) { unknown(); continue; }
      if (manifest) manifest = path.resolve(cwd, manifest);
      if (selector) {
        const direct = path.resolve(cwd, selector, 'package.json');
        if (existsSync(direct)) cwd = path.dirname(direct);
        else {
          const matches = packageFiles.filter((candidate) => {
            try { return JSON.parse(read(candidate)).name === selector; } catch { return false; }
          });
          if (matches.length !== 1) { unknown(); continue; }
          cwd = path.dirname(matches[0]);
        }
      }
      if (/^(npm|pnpm|yarn|bun)$/.test(kind)) {
        const script = args[0] === 'run' ? args[1] : args[0] === 'test' && kind !== 'bun' ? 'test' : undefined;
        if (kind === 'bun' && args[0] === 'test') continue;
        if (!script || script.startsWith('-') || args.some((arg) => /^(?:--workspaces|-ws|-r|--recursive|--if-present|--filter(?:=|$)|--workspace(?:=|$))/.test(arg))) { unknown(); continue; }
        const packageFile = path.join(cwd, 'package.json');
        if (kind === 'bun') {
          const source = path.resolve(cwd, script);
          if (existsSync(source) && statSync(source).isFile()) continue;
        }
        if (!existsSync(packageFile)) {
          if (kind === 'bun' || kind === 'yarn') unknown();
          else errors.push(`Package script command is referenced in ${file}, but no package.json exists at its working directory: ${cwd}`);
          continue;
        }
        try {
          const scripts = JSON.parse(read(packageFile)).scripts || {};
          if (!Object.hasOwn(scripts, script)) {
            // Bun and Yarn can resolve executables beyond package scripts. A
            // different machine's PATH or dependency install is not proof of absence.
            if (kind === 'bun' || kind === 'yarn') unknown();
            else errors.push(`Missing package script referenced in ${file}: ${script} (${packageFile})`);
          }
        } catch (error) { errors.push(`Cannot parse package.json for command in ${file}: ${error.message}`); }
      } else if (kind === 'cargo') {
        if (!/^(build|check|clippy|doc|fmt|run|test)$/.test(args[0] || '')) { unknown(); continue; }
        if (!manifest) {
          let directory = cwd;
          while (true) {
            const candidate = path.join(directory, 'Cargo.toml');
            if (existsSync(candidate)) { manifest = candidate; break; }
            if (directory === target || path.dirname(directory) === directory) break;
            directory = path.dirname(directory);
          }
        }
        if (!manifest || !existsSync(manifest)) errors.push(`Cargo command is referenced in ${file}, but no Cargo.toml exists for the selected directory/manifest.`);
      } else {
        const isMake = kind !== 'just';
        manifest ||= (isMake ? ['GNUmakefile', 'makefile', 'Makefile'] : ['justfile', 'Justfile'])
          .map((name) => path.join(cwd, name)).find(existsSync);
        if (!manifest || !existsSync(manifest) || !statSync(manifest).isFile()) {
          errors.push(`${isMake ? 'Make target' : 'Just recipe'} is referenced in ${file}, but no ${isMake ? 'Makefile' : 'justfile'} exists for the selected directory/file.`); continue;
        }
        const source = read(manifest);
        const names = args.filter((arg) => !arg.startsWith('-') && !arg.includes('='));
        if (args.some((arg) => arg.startsWith('-'))) { unknown(); continue; }
        const wanted = isMake ? names : names.slice(0, 1);
        for (const name of wanted) {
          const declarations = [...source.matchAll(isMake ? /^([^#\s][^:\n]*)\s*:(?!=)/gm : /^([A-Za-z_][\w-]*)(?:\s+[^:\n]*)?:/gm)]
            .flatMap((match) => isMake ? match[1].trim().split(/\s+/) : [match[1]]);
          if (declarations.includes(name)) continue;
          if ((isMake && /^(?:-?include|sinclude)\s|[%$]/m.test(source)) || (!isMake && /^(?:import|mod)\s/m.test(source))) { unknown(); continue; }
          errors.push(`Missing ${isMake ? 'Make target' : 'Just recipe'} referenced in ${file}: ${name}`);
        }
      }
    } catch (error) {
      unverified.push(`Command could not be inspected in ${file}: ${command} (${error.message})`);
    }
  }
  return { errors: [...new Set(errors)], unverified: [...new Set(unverified)] };
}
