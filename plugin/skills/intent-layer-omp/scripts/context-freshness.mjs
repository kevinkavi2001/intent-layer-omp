import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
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
  const completed = field(completion, 'Phase lifecycle')?.toLowerCase() === 'completed';
  const revision = field(completion, 'Evidence revision');
  const baselineRevision = field(visible, 'Baseline revision');
  return { completed, revision, baselineRevision };
}

export function revisionAvailable(target, revision) {
  if (!/^[a-f0-9]{7,40}$/i.test(revision || '')) return false;
  return spawnSync('git', ['-C', target, 'cat-file', '-e', `${revision}^{commit}`],
    { windowsHide: true, stdio: 'ignore', timeout: 10_000 }).status === 0;
}

export function revisionContains(target, revision, file) {
  // Only immutable Git object IDs are accepted, never option-shaped refs.
  if (!/^[a-f0-9]{7,40}$/i.test(revision || '')) return false;
  const relative = path.relative(target, file).split(path.sep).join('/');
  if (relative === '..' || relative.startsWith('../') || path.isAbsolute(relative)) return false;
  return spawnSync('git', ['-C', target, 'cat-file', '-e', `${revision}:${relative}`],
    { windowsHide: true, stdio: 'ignore', timeout: 10_000 }).status === 0;
}

export function phaseReferenceLines(content) {
  const lines = withoutFencedBlocks(content).split(/\r?\n/);
  let section = '';
  return lines.map((line) => {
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
    const planned = /^(?:\s*-\s+)(?:Target(?:\/non-goals)?|Planned target|File ownership|Tests|Focused validation):/i.test(line);
    const baseline = section === 'entry conditions and baseline' || /^Repository evidence basis:/i.test(line);
    return [{ text: line, planned, baseline }];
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
      if (!/^(npm|pnpm|yarn|bun|cargo|make|gmake|just)$/.test(kind || '')) continue;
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
        if (!existsSync(packageFile)) { errors.push(`Package script command is referenced in ${file}, but no package.json exists at its working directory: ${cwd}`); continue; }
        try {
          const scripts = JSON.parse(read(packageFile)).scripts || {};
          if (!Object.hasOwn(scripts, script)) errors.push(`Missing package script referenced in ${file}: ${script} (${packageFile})`);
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
