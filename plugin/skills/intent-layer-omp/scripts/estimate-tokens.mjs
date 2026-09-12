#!/usr/bin/env node
import path from 'node:path';
import {
  approximateFileTokens,
  assertDirectory,
  fileSize,
  findProjectRoot,
  formatTokens,
  parseRepositoryArguments,
  SOURCE_EXTENSIONS,
  walkFiles,
} from './common.mjs';

const { target } = parseRepositoryArguments(process.argv.slice(2), 'estimate-tokens.mjs');
assertDirectory(target);
const projectRoot = findProjectRoot(target);
const files = walkFiles(target, { projectRoot, extraIgnoredDirs: new Set(['.omp']) }).filter((file) =>
  SOURCE_EXTENSIONS.has(path.extname(file).toLowerCase()),
);
const bytes = files.reduce((total, file) => total + fileSize(file), 0);
const tokens = files.reduce((total, file) => total + approximateFileTokens(file), 0);

let reviewHint = 'A parent node is usually enough unless this area has hidden contracts or repeated mistakes.';
if (tokens >= 64_000) reviewHint = 'Inspect subdomain boundaries; source volume alone still does not justify a node.';
else if (tokens >= 20_000)
  reviewHint = 'Inspect whether this is a distinct responsibility boundary before proposing a node.';

console.log(`=== Repository Source Estimate: ${path.basename(target)} ===`);
console.log(`path: ${target}`);
console.log(`files_counted: ${files.length}`);
console.log(`bytes_counted: ${bytes}`);
console.log(`approx_source_tokens: ~${formatTokens(tokens)} (${tokens})`);
console.log(`review_hint: ${reviewHint}`);
console.log(
  'note: this CJK-aware heuristic estimates repository source volume after ignore rules; it does not estimate OMP prompt context.',
);
