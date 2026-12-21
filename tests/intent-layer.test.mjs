import assert from 'node:assert/strict';
import { symlinkSync, linkSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { archiveSeal, assignmentTokens, canonicalRowIssues, phasePlanState, planDigest, VALIDATION_FIELDS } from '../plugin/skills/intent-layer-omp/scripts/phase-plan-state.mjs';
import { historicalIgnoredPaths, matchesTestedSnapshot, revisionContains, inspectCommands, safePlannedPath, phaseReferenceState } from '../plugin/skills/intent-layer-omp/scripts/context-freshness.mjs';
import {
  activeOmpAgentDirectory,
  INTENT_LAYER_WORKFLOW_COMMAND_NAMES,
  ompRuleShadowing,
  createDirectoryInventory,
  fencedLineMask,
  hardcodedAbsolutePaths,
  readGitignore,
  resolveSpecification,
  walkFiles,
} from '../plugin/skills/intent-layer-omp/scripts/common.mjs';

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url));
const pluginRoot = path.join(repositoryRoot, 'plugin');
const skillRoot = path.join(pluginRoot, 'skills', 'intent-layer-omp');
const validator = path.join(skillRoot, 'scripts', 'validate-context.mjs');
const templateDirectory = path.join(skillRoot, 'references', 'templates');
const readProcedure = name => readFileSync(path.join(skillRoot, 'references', name + '-procedure.md'), 'utf8');
const readTemplate = name => readFileSync(path.join(templateDirectory, name + '.md'), 'utf8');
const templateCatalog = () => [
  readFileSync(path.join(skillRoot, 'references', 'templates.md'), 'utf8'),
  ...readdirSync(templateDirectory).map(name => readFileSync(path.join(templateDirectory, name), 'utf8')),
].join('\n');
const detector = path.join(skillRoot, 'scripts', 'detect-state.mjs');
const analyzer = path.join(skillRoot, 'scripts', 'analyze-structure.mjs');
const estimator = path.join(skillRoot, 'scripts', 'estimate-tokens.mjs');
const phaseState = path.join(skillRoot, 'scripts', 'phase-plan-state.mjs');
const commandPrefix = '/intent-layer-omp:';
const commandNames = [...INTENT_LAYER_WORKFLOW_COMMAND_NAMES];
const workflowCommands = commandNames.map((name) => `${commandPrefix}${name}`);
const testOmpAgentDirectory = path.join(tmpdir(), 'intent-layer-omp-empty-agent');
const fixtureRoots = new Set();
const checkpointFields = [
  'Status',
  'Phase',
  'Work package',
  'Current step',
  'Goal',
  'Scope and non-goals',
  'Working files',
  'Decisions made',
  'Validation completed',
  'Blockers',
  'Next exact action',
];
const checkpointFieldSequence = `${checkpointFields.slice(0, -1).join(', ')}, and ${checkpointFields.at(-1)}`;

function write(root, relativePath, content) {
  const file = path.join(root, ...relativePath.split('/'));
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

function createValidProject(ecosystem = 'rust') {
  const root = mkdtempSync(path.join(tmpdir(), `intent-layer-omp-${ecosystem}-`));
  fixtureRoots.add(root);
  const projectFiles = {
    rust: {
      manifest: 'Cargo.toml',
      manifestContent: '[package]\nname = "intent-smoke"\nversion = "0.1.0"\nedition = "2021"\n',
      source: 'src/lib.rs',
      sourceContent: 'pub const READY: bool = true;\n',
      validation: 'cargo check',
    },
    python: {
      manifest: 'pyproject.toml',
      manifestContent: '[project]\nname = "intent-smoke"\nversion = "0.1.0"\n',
      source: 'src/intent_smoke/__init__.py',
      sourceContent: 'READY = True\n',
      validation: 'python -m compileall src',
    },
    javascript: {
      manifest: 'package.json',
      manifestContent: '{"scripts":{"check":"node --check src/index.js"}}\n',
      source: 'src/index.js',
      sourceContent: 'export const ready = true;\n',
      validation: 'npm run check',
    },
  };
  const project = projectFiles[ecosystem];
  if (!project) throw new Error(`Unknown fixture ecosystem: ${ecosystem}`);

  write(
    root,
    '.omp/AGENTS.md',
    [
      '# Agent Entry Point',
      '',
      'Approved `docs/SPEC.md` is immutable except through an explicitly authorized amendment.',
      'Use `docs/SPEC_INDEX.md` to load one relevant spec range.',
      'Current status is owned by `docs/PROGRESS.md`.',
      'Task checkpoint is `docs/CURRENT_TASK.md`; phase files use `docs/PHASE{N}_IMPLEMENTATION_CHECKLIST.md`.',
      'Documentation ownership is defined by `docs/AGENTS.md`.',
      `Detected project manifest is \`${project.manifest}\`.`,
      'Before editing, manually read the nearest applicable `src/AGENTS.md`.',
      `Use ${workflowCommands.slice(1).map((command) => `\`${command}\``).join(', ')} for their named workflows.`,
      `Use \`${workflowCommands[0]}\` for two or more independent slices; main agent retains integration and final validation.`,
      `Validate with \`${project.validation}\`.`,
      '',
    ].join('\n'),
  );
  write(
    root,
    '.omp/RULES.md',
    '# Sticky Rules\n\n- Do not expose secrets.\n- Change approved specifications only through authorized amendment.\n',
  );
  write(root, 'src/AGENTS.md', '# Source Context\n\nOwns product source.\n');
  write(root, project.source, project.sourceContent);
  write(root, project.manifest, project.manifestContent);
  write(root, 'docs/SPEC.md', '# Specification\n\nStatus: approved.\n\n## Product behavior\n\nThe project reports readiness.\n');
  write(
    root,
    'docs/SPEC_INDEX.md',
    '# Specification Index\n\n| Task | SPEC section |\n|---|---|\n| Readiness | `Product behavior` |\n',
  );
  write(
    root,
    'docs/AGENTS.md',
    '# Documentation Context\n\n`SPEC.md` owns approved behavior. `PROGRESS.md` owns current state. Read only the relevant owner.\n',
  );
  write(root, 'docs/ROADMAP.md', '# Roadmap\n\n| Phase | Goal | SPEC source |\n|---|---|---|\n| 1 | Readiness | Product behavior |\n');
  write(root, 'docs/PROGRESS.md', '# Progress\n\nCurrent focus: readiness.\n\nLatest validation: pending.\n');
  write(root, 'docs/CURRENT_TASK.md', '# Current Task\n\nStatus: idle\n');
  write(root, 'docs/SESSION_START.md', '# Session Recovery\n\nRead progress, active checkpoint, then one targeted owner.\n');
  write(root, 'docs/RULES.md', '# Engineering Rules\n\n- Preserve the public readiness contract.\n');
  write(root, 'docs/DECISIONS.md', '# Decisions\n\nNo durable decisions recorded.\n');
  write(root, 'docs/SCENARIOS.md', '# Scenarios\n\nCanonical source: SPEC Product behavior.\n');
  write(root, 'docs/GLOSSARY.md', '# Glossary\n\nReadiness: see SPEC Product behavior.\n');
  write(root, 'docs/history/PROGRESS_ARCHIVE.md', '# Progress Archive\n\nNo history.\n');
  return root;
}

test.afterEach(() => {
  for (const root of fixtureRoots) {
    rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
  fixtureRoots.clear();
});

function createValidModularProject(ecosystem = 'rust') {
  const root = createValidProject(ecosystem);
  rmSync(path.join(root, 'docs', 'SPEC.md'));
  rmSync(path.join(root, 'docs', 'SPEC_INDEX.md'));
  write(
    root,
    '.omp/intent-layer.json',
    JSON.stringify({
      documentProfile: 'full',
      specificationRoot: 'docs/spec/SPEC.md',
    }),
  );
  const rootMap = path.join(root, '.omp', 'AGENTS.md');
  writeFileSync(
    rootMap,
    readFileSync(rootMap, 'utf8')
      .replaceAll('docs/SPEC.md', 'docs/spec/SPEC.md')
      .replace('Use `docs/SPEC_INDEX.md` to load one relevant spec range.', 'Use `docs/spec/SPEC.md` and its registry to load exact declared module ranges.'),
  );
  write(
    root,
    'docs/spec/SPEC.md',
    [
      '# Modular Specification',
      '',
      '<!-- kavash-spec-profile: modular -->',
      '',
      '**Specification profile:** Coordinated modular specification set',
      '**Spec set version:** 1.0',
      '**Status:** Approved',
      '',
      '## Product Summary',
      '',
      'A bounded readiness product.',
      '',
      '## Specification Module Registry',
      '',
      '| Module ID | Path | Role | Canonical owner | Owns | Depends on |',
      '|---|---|---|---|---|---|',
      '| readiness | `domains/readiness.md` | domain | Product owner | Readiness behavior | none |',
      '| delivery | `delivery-phases.md` | delivery | Engineering owner | Delivery phases | readiness |',
      '| traceability | `traceability.md` | traceability | Product and engineering owners | Requirement traceability | delivery |',
      '',
      '## Canonical Ownership Rules',
      '',
      'Each requirement has one owning module.',
      '',
      '## Global Terminology and Invariants',
      '',
      'Readiness is observable.',
      '',
      '## Navigation',
      '',
      'Start with [readiness behavior](domains/readiness.md#product-behavior).',
      '',
      '## Amendment Rules',
      '',
      'Publish coordinated changes as one revision.',
      '',
    ].join('\n'),
  );
  write(
    root,
    'docs/spec/domains/readiness.md',
    [
      '# Readiness',
      '',
      '<!-- kavash-spec-module: readiness -->',
      '',
      '**Spec set version:** 1.0',
      '**Status:** Approved',
      '**Module ID:** readiness',
      '**Canonical owner:** Product owner',
      '',
      '## Problem Statement',
      '',
      'Users need one bounded readiness workflow.',
      '',
      '## Goals and Scope',
      '',
      'RDY-001. An authenticated user must complete the readiness workflow in at most 3 steps.',
      '',
      '## Tech Stack and Architecture',
      '',
      'The client owns presentation and the service owns persisted state.',
      '',
      '## Domain and Data Model',
      '',
      'Each readiness record has one immutable identifier.',
      '',
      '## API and Integration Surface',
      '',
      'Requests use one versioned JSON contract.',
      '',
      '## Product Behavior',
      '',
      'The workflow exposes loading, success, and error states.',
      '',
      '## Core Workflows and UI/UX',
      '',
      'An authenticated user starts, completes, and verifies the workflow.',
      '',
      '## Security and Privacy',
      '',
      'Authorization is verified before each write.',
      '',
      '## Testing and Quality Gates',
      '',
      'The release gate runs unit and integration tests.',
      '',
      '## Design Decisions (Settled)',
      '',
      'The service is the authority for persisted state.',
      '',
      '## Verification',
      '',
      'Verify RDY-001 with an end-to-end test.',
      '',
    ].join('\n'),
  );
  write(
    root,
    'docs/spec/delivery-phases.md',
    [
      '# Delivery Phases',
      '',
      '<!-- kavash-spec-module: delivery -->',
      '',
      '**Spec set version:** 1.0',
      '**Status:** Approved',
      '**Module ID:** delivery',
      '**Canonical owner:** Engineering owner',
      '',
      '## Phase 1: Readiness',
      'Assigned headings: readiness#product-behavior',
      '',
      '### Verification',
      '',
      'Run the end-to-end test.',
      '',
      '### Deliverable',
      '',
      'A user completes the bounded readiness workflow.',
      '',
      '### Exit Criteria',
      '',
      'The named test passes.',
      '',
    ].join('\n'),
  );
  write(
    root,
    'docs/spec/traceability.md',
    [
      '# Requirement Traceability',
      '',
      '<!-- kavash-spec-module: traceability -->',
      '',
      '**Spec set version:** 1.0',
      '**Status:** Approved',
      '**Module ID:** traceability',
      '**Canonical owner:** Product and engineering owners',
      '',
      '## Requirement Traceability',
      '',
      '| Requirement | Owning module | Phase | Verification |',
      '|---|---|---|---|',
      '| `RDY-001` | `readiness` | [Phase 1](delivery-phases.md#phase-1-readiness) | [Readiness verification](domains/readiness.md#verification) |',
      '',
    ].join('\n'),
  );
  write(
    root,
    'docs/SCENARIOS.md',
    '# Scenarios\n\nCanonical specification module `readiness`, path `docs/spec/domains/readiness.md`, heading `Product behavior`.\n',
  );
  write(
    root,
    'docs/GLOSSARY.md',
    '# Glossary\n\nReadiness: see specification module `readiness`, heading `Product behavior`.\n',
  );
  return root;
}

function run(script, ...args) {
  return spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
    env: { ...process.env, OMP_PROFILE: '', PI_PROFILE: '', PI_CODING_AGENT_DIR: testOmpAgentDirectory },
  });
}

function runWithEnvironment(script, args, environment) {
  return spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
    env: { ...process.env, ...environment },
  });
}

const impactFixture = `## Follow-up impact

| Surface | Current evidence | Change or regression check | Delivery disposition |
|---|---|---|---|
| Canonical requirements and affected origins | SPEC heading Product behavior | Correct readiness | This delivery |
| Actual consumers and shared contracts | Caller reads READY | Check caller | Verify WP-1 |
| Stored data and external contracts | Stateless constant | Verify interface | Preserve constant type |
| Open delivery plans and future dependencies | Roadmap reviewed | Check consumers | Preserve unrelated scope |
`;

function phasePlanFixture(status = 'NOT_VALIDATED', digest = 'pending') {
  return [
    '# Phase 1: Readiness - Implementation Checklist',
    '',
    'Scope source: heading `Product behavior`',
    'Scope rows: REQ-1',
    'Scope approval: readiness accepted in fixture approval A-1',
    'Canonical scope: specification `docs/SPEC.md`, heading `Product behavior`, requirement `REQ-1`.',
    '',
    'Delivery format: v3', 'Affected closed deliveries: []', impactFixture,
    '## 3. Requirement implementation matrix',
    '',
    '| Requirement/constraint | Exact canonical source | Required closure | Current repository evidence | Planned target | Verification | Work package/disposition |',
    '|---|---|---|---|---|---|---|',
    '| REQ-1 | `docs/SPEC.md` heading `Product behavior` | docs/SPEC.md#product-behavior | `src/lib.rs` symbol `READY` | `src/lib.rs` symbol `READY` | `cargo test` | WP-1 |',
    '',
    '## 5. Work packages',
    '',
    '### WP-1: Readiness behavior',
    '',
    '- [ ] Implementation complete.',
    '- Requirement rows: REQ-1',
    '- Target: `src/lib.rs` symbol `READY`',
    '- Change: implement readiness.', '- Focused validation: cargo test',
    '- Acceptance: readiness remains observable.',
    '- Tests: `cargo test`',
    '- Evidence: pending',
    '',
    '## Exit criteria',
    '- [ ] EXIT-1: read the readiness result.',
    '',
    '## 10. Phase plan validation',
    '',
    `Status: ${status}`,
    `Validated plan digest: ${digest}`,
    'Specification basis: `docs/SPEC.md` approved version 1, exact Product behavior and closure headings',
    'Repository evidence basis: `src/lib.rs` and current manifest inspected',
    'Blocking findings: none',
    'Non-blocking warnings: none',
    'Validated at: 2026-08-30',
    'Revalidation triggers: material scope, source, symbol, contract, dependency, ownership, command, or plan change',
    '',
    '## Completion evidence',
    'Phase lifecycle: active',
    'Integrated spec impact: pending',
    'Applied amendment: pending',
    'Archive seal: pending',
    'Evidence revision: unavailable - disposable test project has no implementation commit',
    '',
    '| Requirement/gate | Implemented or no-change evidence | Automated proof | Smoke/manual proof | Result | Date |',
    '|---|---|---|---|---|---|',
    '| initially empty | | | | | |',
    '',
  ].join('\n');
}

function outputField(output, field) {
  return output.match(new RegExp(`^${field}:\\s*(.+)$`, 'm'))?.[1];
}

function fencedBlockAfter(content, marker) {
  const markerIndex = content.indexOf(marker);
  assert.notEqual(markerIndex, -1, `Missing marker: ${marker}`);
  const fenceStart = content.indexOf('```', markerIndex + marker.length);
  assert.notEqual(fenceStart, -1, `Missing opening fence after: ${marker}`);
  const bodyStart = content.indexOf('\n', fenceStart) + 1;
  const fenceEnd = content.indexOf('```', bodyStart);
  assert.notEqual(fenceEnd, -1, `Missing closing fence after: ${marker}`);
  return content.slice(bodyStart, fenceEnd);
}

function fencedBlockContaining(content, marker) {
  const block = [...content.matchAll(/```[^\n]*\n([\s\S]*?)```/g)]
    .map((match) => match[1])
    .find((body) => body.includes(marker));
  assert.notEqual(block, undefined, `Missing fenced block containing: ${marker}`);
  return block;
}

function checkpointFieldsFromBlock(content, marker) {
  return fencedBlockAfter(content, marker)
    .split(/\r?\n/)
    .map((line) => line.match(/^([^:]+):/)?.[1])
    .filter(Boolean);
}

test('ships version 2.4 development metadata with unified and modular specification support', () => {
  const repositoryPackage = JSON.parse(readFileSync(path.join(repositoryRoot, 'package.json'), 'utf8'));
  const pluginPackage = JSON.parse(readFileSync(path.join(pluginRoot, 'package.json'), 'utf8'));
  const marketplace = JSON.parse(readFileSync(path.join(repositoryRoot, '.omp-plugin', 'marketplace.json'), 'utf8'));
  const readme = readFileSync(path.join(repositoryRoot, 'README.md'), 'utf8');
  const changelog = readFileSync(path.join(repositoryRoot, 'CHANGELOG.md'), 'utf8');

  assert.equal(repositoryPackage.version, '2.4.0-dev.14');
  assert.equal(pluginPackage.version, '2.4.0-dev.14');
  assert.deepEqual(pluginPackage.files, ['agents/', 'commands/', 'extensions/', 'skills/']);
  assert.equal(marketplace.metadata.version, '2.4.0-dev.14');
  assert.equal(marketplace.plugins[0].version, '2.4.0-dev.14');
  assert.equal(marketplace.plugins[0].source, './plugin');
  // The confirmation gate is the plugin's only code inside OMP.
  assert.deepEqual(pluginPackage.omp, { extensions: ['./extensions/confirmation-gate.mjs'] });
  assert.deepEqual(readdirSync(path.join(pluginRoot, 'extensions')), ['confirmation-gate.mjs']);
  assert.equal(Object.hasOwn(pluginPackage, 'pi'), false);
  assert.equal(repositoryPackage.scripts['test:confirmation:omp'], 'node tests/omp-confirmation-e2e.mjs');
  assert.equal(repositoryPackage.scripts['test:e2e:omp'], 'node tests/omp-command-e2e.mjs');
  assert.equal(readme.split(/\r?\n/, 1)[0], '# Intent Layer OMP ' + pluginPackage.version);
  assert.match(readme, /Version 2\.3\.0 adds proportional runtime observation/i);
  assert.match(changelog, /^## Unreleased$/m);
  assert.match(changelog, /^## 2\.3\.0 - 2026-09-01$/m);
  assert.ok(changelog.indexOf('## Unreleased') < changelog.indexOf('## 2.3.0 - 2026-09-01'));
  assert.match(readme, /Marketplace installation is the supported distribution contract/i);
  assert.match(readme, /tests\/omp-command-e2e\.mjs/);
  assert.match(readme, /sticky identities `RULES@project`.*`RULES`/i);
  assert.match(readme, /recorded digest no longer matches plan-bearing content/i);
  assert.match(readme, /fenced examples that impersonate validation headings or fields/i);
  assert.match(readFileSync(path.join(skillRoot, 'SKILL.md'), 'utf8'), /^---\r?\nname: intent-layer-omp\r?\n/);
  for (const name of ['document-system.md', 'spec-impact-gate.md', 'spec-integrity.md', 'specification-routing.md', 'templates.md']) {
    assert.equal(readFileSync(path.join(skillRoot, 'references', name), 'utf8').length > 500, true);
  }
});

test('uses one marketplace-prefixed workflow command contract', () => {
  const marketplace = JSON.parse(readFileSync(path.join(repositoryRoot, '.omp-plugin', 'marketplace.json'), 'utf8'));
  const prefix = `/${marketplace.plugins[0].name}:`;
  const activeMarkdown = [
    path.join(repositoryRoot, 'README.md'),
    path.join(skillRoot, 'SKILL.md'),
    ...readdirSync(path.join(skillRoot, 'references')).filter((name) => name.endsWith('.md')).map((name) => path.join(skillRoot, 'references', name)),
    ...commandNames.map((name) => path.join(pluginRoot, 'commands', `${name}.md`)),
  ].map((file) => readFileSync(file, 'utf8')).join('\n');

  for (const name of commandNames) {
    assert.match(activeMarkdown, new RegExp(`${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${name}\\b`));
    assert.doesNotMatch(activeMarkdown, new RegExp(`(?<!:)/${name}\\b`));
  }

  const changelog = readFileSync(path.join(repositoryRoot, 'CHANGELOG.md'), 'utf8');
  assert.match(changelog, /`\/intent-layer-omp:intent-layer-research`/);
  assert.match(changelog, /`\/intent-layer-omp:intent-layer-validate-phase-plan`/);
  assert.doesNotMatch(changelog, /`\/intent-layer-(?:research|validate-phase-plan)`/);
});

test('defines installation-independent bundled script execution', () => {
  const protocol = readFileSync(path.join(skillRoot, 'references', 'script-execution.md'), 'utf8');
  const commands = commandNames.map((name) => readFileSync(path.join(pluginRoot, 'commands', `${name}.md`), 'utf8')).join('\n');
  assert.match(protocol, /skill:\/\/intent-layer-omp\/scripts\/<script-name>/);
  assert.match(protocol, /absolute (?:target-)?repository|absolute-repository/i);
  assert.match(protocol, /Do not scan or glob OMP caches/i);
  assert.match(protocol, /byte-preserving copy/);
  assert.match(protocol, /Never relay helper source through the model/);
  assert.match(protocol, /phase-plan-state\.mjs <absolute-checklist> --repository <absolute-repository>/);
  assert.doesNotMatch(`${commands}\n${readFileSync(path.join(skillRoot, 'SKILL.md'), 'utf8')}`, /from (?:this|the) installed skill directory/i);
});

test('materialized phase-plan helper keeps its complete dependency closure', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'intent-layer-materialized-script-'));
  const repository = path.join(root, 'repository');
  const checklist = path.join(repository, 'docs', 'PHASE1_IMPLEMENTATION_CHECKLIST.md');
  const materialized = path.join(root, 'materialized');
  const materializedPhaseState = path.join(materialized, 'phase-plan-state.mjs');
  try {
    write(root, 'repository/docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', phasePlanFixture());
    write(root, 'materialized/delivery-approval.mjs', readFileSync(path.join(skillRoot, 'scripts', 'delivery-approval.mjs'), 'utf8'));
    write(root, 'materialized/common.mjs', readFileSync(path.join(skillRoot, 'scripts', 'common.mjs'), 'utf8'));
    write(root, 'materialized/context-freshness.mjs', readFileSync(path.join(skillRoot, 'scripts', 'context-freshness.mjs'), 'utf8'));
    write(root, 'materialized/phase-plan-state.mjs', readFileSync(phaseState, 'utf8'));

    const inPlace = run(phaseState, checklist, '--repository', repository);
    const copied = run(materializedPhaseState, checklist, '--repository', repository);
    assert.equal(copied.status, inPlace.status, copied.stderr);
    assert.equal(copied.stdout, inPlace.stdout);
    assert.equal(copied.stderr, inPlace.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('materialized context validator keeps its complete dependency closure', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'intent-layer-materialized-validator-'));
  const repository = createValidProject();
  const materialized = path.join(root, 'materialized');
  const materializedValidator = path.join(materialized, 'validate-context.mjs');
  try {
    for (const name of ['common.mjs', 'delivery-approval.mjs', 'phase-plan-state.mjs', 'context-freshness.mjs', 'validate-context.mjs']) {
      write(
        root,
        `materialized/${name}`,
        readFileSync(path.join(skillRoot, 'scripts', name), 'utf8'),
      );
    }

    const inPlace = run(validator, repository, '--strict');
    const copied = run(materializedValidator, repository, '--strict');
    assert.equal(copied.status, inPlace.status, copied.stderr);
    assert.equal(copied.stdout, inPlace.stdout);
    assert.equal(copied.stderr, inPlace.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('keeps skill invocation explicit, narrow, and command-driven', () => {
  const skill = readFileSync(path.join(skillRoot, 'SKILL.md'), 'utf8');
  const readme = readFileSync(path.join(repositoryRoot, 'README.md'), 'utf8');
  const setup = readFileSync(path.join(pluginRoot, 'commands', 'intent-layer-setup.md'), 'utf8');
  const description = skill.match(/^description:\s*(.+)$/m)?.[1];

  assert.ok(description);
  assert.equal(description.length < 260, true);
  assert.equal((description.match(/[.!?](?:\s|$)/g) ?? []).length, 1);
  assert.doesNotMatch(description, /\bintent-layer-omp\b/i);
  assert.match(description, /only after the user explicitly invokes/i);
  assert.match(description, /never load for ordinary coding/i);
  assert.match(description, /specification authoring/i);
  assert.match(description, /external-system installation and configuration/i);
  assert.match(skill, /invoked command owns its procedure/i);
  assert.match(skill, /Never load for ordinary coding/i);
  assert.match(skill, /Never copy this skill body into sticky project context/i);
  assert.match(readme, /## Invocation model/);
  assert.match(readme, /full skill is not an always-on coding policy/i);
  for (const content of [skill, setup]) {
    assert.match(content, /explicit confirmation before deleting, replacing, or destructively consolidating user-authored context or documentation/i);
    assert.match(content, /Preserve unique guidance during merges/i);
  }
});

test('ships persistent positive, negative, and skill-on evaluation cases', () => {
  const cases = JSON.parse(readFileSync(path.join(repositoryRoot, 'tests', 'skill-eval-cases.json'), 'utf8'));
  const evaluator = path.join(repositoryRoot, 'tests', 'evaluate-skill.mjs');
  const packageJson = JSON.parse(readFileSync(path.join(repositoryRoot, 'package.json'), 'utf8'));

  assert.equal(cases.routing.filter((item) => item.shouldLoad).length >= 5, true);
  assert.equal(cases.routing.filter((item) => !item.shouldLoad).length >= 5, true);
  assert.equal(cases.behavior.length >= 4, true);
  for (const name of ['runtime-observation', 'uncertain-failure-debugging', 'repeated-failure-disclosure']) {
    assert.equal(cases.behavior.some((item) => item.name === name), true, `Missing behavior case: ${name}`);
  }
  assert.equal(cases.routing.some((item) => /specification from scratch/i.test(item.prompt) && !item.shouldLoad), true);
  assert.equal(cases.routing.some((item) => /MCP server/i.test(item.prompt) && !item.shouldLoad), true);
  assert.equal(packageJson.scripts['eval:skill'], 'node tests/evaluate-skill.mjs');
  const syntax = spawnSync(process.execPath, ['--check', evaluator], { encoding: 'utf8' });
  assert.equal(syntax.status, 0, `${syntax.stdout}\n${syntax.stderr}`);
});

test('ships discoverable workflow commands and a non-recursive generic builder', () => {
  const commandFiles = readdirSync(path.join(pluginRoot, 'commands'))
    .filter((name) => name.endsWith('.md'))
    .map((name) => name.slice(0, -3))
    .sort();
  assert.deepEqual([...commandNames].sort(), commandFiles);
  const argumentHints = {
    'delegate-task': '<work>',
    'intent-layer-setup': '[canonical-specification-root]',
    'intent-layer-research': '<current-state-question>',
    'intent-layer-phase': '<phase>',
    'intent-layer-validate-phase-plan': '<phase>',
    'intent-layer-implement': '<phase>',
    'intent-layer-amend': '[change-or-amendment-id]',
    'intent-layer-closeout': '<phase>',
    'intent-layer-update-docs': '[change]',
    'intent-layer-recover': '[task]',
  };
  for (const name of commandNames) {
    const content = readFileSync(path.join(pluginRoot, 'commands', `${name}.md`), 'utf8');
    assert.match(content, /^---\n[\s\S]*?description:/);
    assert.match(content, new RegExp(`^argument-hint: "${argumentHints[name].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"$`, 'm'));
    assert.match(content, /\$ARGUMENTS/);
  }

  const builder = readFileSync(path.join(pluginRoot, 'agents', 'intent-layer-builder.md'), 'utf8');
  assert.match(builder, /^---\nname: intent-layer-builder\n/);
  assert.match(builder, /tools: \[[^\]]+\]/);
  const tools = builder.match(/tools: \[([^\]]+)\]/)[1].split(',').map((item) => item.trim());
  assert.equal(tools.includes('task'), false);
  assert.equal(tools.includes('eval'), false);
  assert.match(builder, /^read-summarize: false$/m);
  assert.match(builder, /DONE_WITH_CONCERNS/);
  assert.match(builder, /NEEDS_CONTEXT/);
  assert.match(builder, /BLOCKED/);
  assert.match(builder, /never edit the approved unified file or any file in an approved modular set/i);
});

test('keeps every required workflow route aligned between the root template and setup procedure', () => {
  const rootTemplate = fencedBlockAfter(readTemplate('root-agents'), '# Root `.omp/AGENTS.md`');
  const setup = readFileSync(path.join(pluginRoot, 'commands', 'intent-layer-setup.md'), 'utf8');

  for (const command of workflowCommands) {
    const pattern = new RegExp(command.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    assert.match(rootTemplate, pattern, `Root template does not route ${command}`);
    assert.match(setup, pattern, `Setup procedure does not route ${command}`);
  }
});

test('keeps active tool policy provider-neutral while preserving exact compatibility adapters', () => {
  const activeFiles = [
    path.join(repositoryRoot, 'README.md'),
    path.join(skillRoot, 'SKILL.md'),
    ...readdirSync(path.join(skillRoot, 'references')).filter((name) => name.endsWith('.md')).map((name) => path.join(skillRoot, 'references', name)),
    ...commandNames.map((name) => path.join(pluginRoot, 'commands', `${name}.md`)),
    path.join(pluginRoot, 'agents', 'intent-layer-builder.md'),
  ];
  const activePolicy = activeFiles.map((file) => readFileSync(file, 'utf8')).join('\n');
  const common = readFileSync(path.join(skillRoot, 'scripts', 'common.mjs'), 'utf8');

  assert.doesNotMatch(activePolicy, /\b(?:Gortex|Hindsight|Biome)\b/i);
  assert.match(activePolicy, /repository-wide graph intelligence/i);
  assert.match(activePolicy, /configured durable memory/i);
  assert.match(activePolicy, /linter|formatter/i);
  assert.match(common, /RECOGNIZED_MANAGED_BLOCKS/);
  assert.match(common, /<!-- gortex:communities:start -->/);
  assert.match(common, /<!-- gortex:communities:end -->/);
  assert.match(common, /'\.gortex'/);
});

test('defines brownfield research and evidence routing without mutation or a mandatory specification', () => {
  const research = readFileSync(path.join(pluginRoot, 'commands', 'intent-layer-research.md'), 'utf8');
  const workflow = readFileSync(path.join(skillRoot, 'references', 'current-state-research.md'), 'utf8');
  const routing = readFileSync(path.join(skillRoot, 'references', 'evidence-routing.md'), 'utf8');

  assert.match(research, /descriptive, read-only research by default/i);
  assert.match(research, /do not require a specification for purely descriptive code research/i);
  assert.match(workflow, /empty repository, inconsequential scaffold[\s\S]+effectively greenfield/i);
  assert.match(workflow, /NON-CANONICAL CURRENT-STATE EVIDENCE/);
  assert.match(research, /unless the user explicitly authorizes a repository write/i);
  assert.match(workflow, /convention may determine the authorized path and shape, but it is not authorization/i);
  for (const capability of ['Repository-wide code graph intelligence', 'Native LSP', 'Native text or structural search', 'Native mutation']) {
    assert.match(routing, new RegExp(capability, 'i'));
  }
  assert.match(routing, /Configured durable memory/);
  assert.match(routing, /one capability for one question/i);
});

test('requires closure, current-reality validation, exact re-reading, bounded delegation, and proof records', () => {
  const phase = readFileSync(path.join(pluginRoot, 'commands', 'intent-layer-phase.md'), 'utf8');
  const validate = readFileSync(path.join(pluginRoot, 'commands', 'intent-layer-validate-phase-plan.md'), 'utf8');
  const implement = readFileSync(path.join(pluginRoot, 'commands', 'intent-layer-implement.md'), 'utf8');
  const delegate = readProcedure('delegation');
  const closeout = readProcedure('closeout');
  const templates = templateCatalog();

  assert.match(phase, /Retrieve required closure for every in-scope canonical item/i);
  assert.match(templates, /\| Requirement\/constraint \| Exact canonical source \| Required closure \| Current repository evidence \| Planned target \| Verification \| Work package\/disposition \|/);
  assert.match(validate, /missing closure, orphan matrix rows/i);
  assert.match(validate, /exactly one matrix row for every in-scope requirement\/constraint/i);
  assert.match(validate, /No-change is a disposition inside the row/i);
  assert.match(validate, /stale symbols/i);
  assert.match(validate, /future file or symbol is not current evidence/i);
  assert.match(validate, /lacks named test evidence/i);
  assert.match(implement, /reuse already-read ranges with the same revision/i);
  assert.match(delegate, /only this task's requirement rows/i);
  assert.match(delegate, /never the full matrix or full specification/i);
  assert.match(closeout, /Convert every requirement matrix row/i);
  assert.match(closeout, /passing full suite alone is not requirement closure/i);
});

test('makes spec-impact classification agent-owned and Kavash handoff approval-gated', () => {
  const gate = readFileSync(path.join(skillRoot, 'references', 'spec-impact-gate.md'), 'utf8');
  const skill = readFileSync(path.join(skillRoot, 'SKILL.md'), 'utf8');
  const templates = templateCatalog();
  const implement = readFileSync(path.join(pluginRoot, 'commands', 'intent-layer-implement.md'), 'utf8');
  const amend = readFileSync(path.join(pluginRoot, 'commands', 'intent-layer-amend.md'), 'utf8');
  const closeout = readProcedure('closeout');
  const builder = readFileSync(path.join(pluginRoot, 'agents', 'intent-layer-builder.md'), 'utf8');

  for (const verdict of ['NO_AMENDMENT', 'AMENDMENT_REQUIRED', 'NEEDS_PRODUCT_DECISION']) {
    for (const content of [gate, skill, implement, amend, closeout, templates]) {
      assert.match(content, new RegExp(verdict));
    }
  }
  assert.match(gate, /The agent owns the classification/i);
  assert.match(gate, /Never ask the user to classify whether a spec amendment is needed/i);
  assert.match(gate, /Moving or reordering controls is `NO_AMENDMENT`/);
  assert.match(gate, /Approve AMEND-<id> exactly as shown/);
  assert.match(gate, /Only `\/intent-layer-omp:intent-layer-amend` performs this section/);
  assert.match(implement, /Do not draft or apply the canonical diff, ask for amendment approval/);
  assert.match(amend, /initial proposal pass is read-only by default/i);
  assert.match(amend, /Only with explicit persistence authorization/i);
  assert.match(amend, /read the approved, resolved Kavash skill URI/i);
  assert.match(amend, /follow its `Amendment of protected scope` route/i);
  assert.match(amend, /never authorize implementation/i);
  assert.doesNotMatch(implement, /skill:\/\/kavash-spec-kit/);
  assert.match(closeout, /closeout backstop/i);
  assert.match(builder, /never asks the user to classify spec impact or invokes the Kavash Spec Kit amendment workflow/i);
});

test('uses proportional runtime observation, progressive debugging, and a repeated-failure guard', () => {
  const skill = readFileSync(path.join(skillRoot, 'SKILL.md'), 'utf8');
  const phasedDelivery = readFileSync(path.join(skillRoot, 'references', 'phased-delivery.md'), 'utf8');
  const debugging = readFileSync(path.join(skillRoot, 'references', 'progressive-debugging.md'), 'utf8');
  const implement = readFileSync(path.join(pluginRoot, 'commands', 'intent-layer-implement.md'), 'utf8');
  const closeout = readProcedure('closeout');
  const builder = readFileSync(path.join(pluginRoot, 'agents', 'intent-layer-builder.md'), 'utf8');

  assert.match(phasedDelivery, /natural execution environment/i);
  assert.match(phasedDelivery, /inspect the actual output/i);
  assert.match(phasedDelivery, /One clean observation is sufficient/i);
  assert.match(phasedDelivery, /Re-run or re-render only after changing the artifact/i);

  assert.match(debugging, /Do not load it for a direct failure/i);
  assert.match(debugging, /at most two competing hypotheses/i);
  assert.match(debugging, /maximum of three hypotheses/i);
  assert.match(debugging, /same normalized failure class occurs twice/i);
  assert.match(debugging, /Do not automatically spawn agents/i);
  assert.match(debugging, /Do not create a persistent investigation document/i);

  assert.match(skill, /repeated normalized failure triggers/i);
  assert.match(skill, /references\/progressive-debugging\.md/);
  assert.match(implement, /Read `references\/progressive-debugging\.md` only when/i);
  assert.match(closeout, /Read `references\/progressive-debugging\.md` only when/i);
  assert.doesNotMatch(implement.match(/^Use the installed .*$/m)?.[0] ?? '', /progressive-debugging/);
  assert.doesNotMatch(closeout.match(/^Use installed .*$/m)?.[0] ?? '', /progressive-debugging/);

  assert.match(builder, /one clean observation/i);
  assert.match(builder, /same normalized failure class occurs twice/i);
  for (const content of [implement, closeout]) assert.match(content, /core repeated-failure guard/i);
  assert.match(builder, /at most two competing hypotheses/i);
  assert.match(builder, /maximum of three/i);
  assert.match(builder, /materially different evidence-gathering step/i);
  assert.match(builder, /permissions/i);
  assert.match(builder, /report `BLOCKED` or `NEEDS_CONTEXT` instead of claiming observation/i);
  for (const pattern of [
    /cause is uncertain/i,
    /first evidence-backed fix fails/i,
    /at most two competing hypotheses/i,
    /same normalized failure class occurs twice/i,
    /materially different .* or replan/i,
  ]) {
    assert.match(debugging, pattern);
    assert.match(builder, pattern);
  }
});

test('phase plan digest blocks stale plan content but permits implementation evidence updates', () => {
  const root = createValidProject();
  const file = path.join(root, 'PHASE1_IMPLEMENTATION_CHECKLIST.md');
  try {
    const draft = phasePlanFixture();
    writeFileSync(file, draft);
    const computed = run(phaseState, file);
    assert.equal(computed.status, 0, computed.stderr);
    const digest = outputField(computed.stdout, 'plan_digest');
    assert.match(digest, /^sha256:[a-f0-9]{64}$/);

    const validated = pinnedPlan(root, file, phasePlanFixture('PASS', digest));
    writeFileSync(file, validated);
    const ready = run(phaseState, file, '--repository', root, '--check');
    assert.equal(ready.status, 0, `${ready.stdout}\n${ready.stderr}`);
    assert.equal(outputField(ready.stdout, 'implementation_ready'), 'true');

    writeFileSync(file, validated.replace('Blocking findings: none', 'Blocking findings: unresolved contract'));
    const contradictory = run(phaseState, file, '--repository', root, '--check');
    assert.equal(contradictory.status, 1);
    assert.equal(outputField(contradictory.stdout, 'implementation_ready'), 'false');

    writeFileSync(file, validated.replace('Specification basis: `docs/SPEC.md` approved version 1, exact Product behavior and closure headings', 'Specification basis: pending'));
    const pendingBasis = run(phaseState, file, '--repository', root, '--check');
    assert.equal(pendingBasis.status, 1);
    assert.equal(outputField(pendingBasis.stdout, 'validation_fields_complete'), 'false');

    writeFileSync(file, `${validated}\n## Phase plan validation\n\nStatus: PASS\nValidated plan digest: ${digest}\n`);
    const duplicateBlock = run(phaseState, file, '--repository', root, '--check');
    assert.equal(duplicateBlock.status, 1);
    assert.equal(outputField(duplicateBlock.stdout, 'validation_block_count'), '2');

    writeFileSync(file, validated.replace('Status: PASS', 'Status: PASS_WITH_WARNINGS'));
    const missingWarning = run(phaseState, file, '--repository', root, '--check');
    assert.equal(missingWarning.status, 1);
    assert.equal(outputField(missingWarning.stdout, 'warnings_match_status'), 'false');

    writeFileSync(file, validated.replace('`src/lib.rs` symbol `READY` | `cargo test`', '`src/new.rs` symbol `READY` | `cargo test`'));
    const stale = run(phaseState, file, '--repository', root, '--check');
    assert.equal(stale.status, 1);
    assert.equal(outputField(stale.stdout, 'plan_digest_matches'), 'false');

    writeFileSync(file, validated.replace('| `cargo test` | WP-1 |', '| `cargo test` | no-change: implementation already satisfies requirement |'));
    const reclassified = run(phaseState, file, '--repository', root, '--check');
    assert.equal(reclassified.status, 1);
    assert.equal(outputField(reclassified.stdout, 'plan_digest_matches'), 'false');

    const proofUpdate = validated
      .replace('- [ ] Implementation complete.', '- [x] Implementation complete.')
      .replace('- Evidence: pending', '- Evidence: observed implementation')
      .replace('| initially empty | | | | | |', '| REQ-1 | `src/lib.rs` | `cargo test` passed | smoke passed | PASS | 2026-08-30 |');
    writeFileSync(file, proofUpdate);
    const stillReady = run(phaseState, file, '--repository', root, '--check');
    assert.equal(stillReady.status, 0, `${stillReady.stdout}\n${stillReady.stderr}`);
    assert.equal(outputField(stillReady.stdout, 'plan_digest_matches'), 'true');

    writeFileSync(file, proofUpdate + '\nArchived: completed checklist is historical regression evidence.\n');
    const archived = run(phaseState, file, '--repository', root, '--check');
    assert.equal(archived.status, 0, archived.stdout + archived.stderr);

    writeFileSync(file, phasePlanFixture('FAIL', digest));
    const failed = run(phaseState, file, '--repository', root, '--check');
    assert.equal(failed.status, 1);
    assert.equal(outputField(failed.stdout, 'implementation_ready'), 'false');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('phase state ignores fenced fake validation fields and diagnoses near headings', () => {
  const root = createValidProject();
  const file = path.join(root, 'PHASE.md');
  try {
    const fenced = `${phasePlanFixture()}\n\`\`\`text\nStatus: PASS\nValidated plan digest: sha256:${'a'.repeat(64)}\n\`\`\`\n`;
    writeFileSync(file, fenced);
    const state = run(phaseState, file);
    assert.equal(outputField(state.stdout, 'status'), 'NOT_VALIDATED');

    const fencedHeadingDraft = phasePlanFixture().replace(
      '## 5. Work packages',
      '```markdown\n## Completion evidence\n```\n\n## 5. Work packages',
    );
    writeFileSync(file, fencedHeadingDraft);
    const fencedHeadingDigest = outputField(run(phaseState, file).stdout, 'plan_digest');
    const fencedHeadingValidated = fencedHeadingDraft
      .replace('Status: NOT_VALIDATED', 'Status: PASS')
      .replace('Validated plan digest: pending', `Validated plan digest: ${fencedHeadingDigest}`);
    writeFileSync(file, pinnedPlan(root, file, fencedHeadingValidated));
    const fencedHeadingReady = run(phaseState, file, '--repository', root, '--check');
    assert.equal(fencedHeadingReady.status, 0, `${fencedHeadingReady.stdout}\n${fencedHeadingReady.stderr}`);

    writeFileSync(file, fencedHeadingValidated.replace('Acceptance: readiness remains observable.', 'Acceptance: changed after validation.'));
    const fencedHeadingStale = run(phaseState, file, '--repository', root, '--check');
    assert.equal(fencedHeadingStale.status, 1);
    assert.equal(outputField(fencedHeadingStale.stdout, 'plan_digest_matches'), 'false');

    writeFileSync(file, phasePlanFixture().replace('## 10. Phase plan validation', '## Phase plan validation notes'));
    const near = run(phaseState, file, '--repository', root, '--check');
    assert.equal(near.status, 1);
    assert.match(outputField(near.stdout, 'validation_heading_issue'), /phase plan validation notes/);

    writeFileSync(file, fencedHeadingValidated + '\n## Phase plan validation notes\n');
    const alongside = run(phaseState, file, '--repository', root, '--check');
    assert.equal(alongside.status, 1);
    assert.match(outputField(alongside.stdout, 'validation_heading_issue'), /phase plan validation notes/);

    const repository = path.join(root, 'repo');
    write(repository, 'docs/PHASE.md', phasePlanFixture());
    const relative = run(phaseState, 'docs/PHASE.md', '--repository', repository);
    assert.equal(relative.status, 0, relative.stderr);
    assert.equal(outputField(relative.stdout, 'repository'), repository);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('literal checkbox and evidence changes in fenced examples invalidate phase readiness', () => {
  for (const fence of ['```', '~~~']) {
    const example = [
      '## Expected output fixture', '', `${fence}text`,
      '- Evidence: required literal value',
      '- [ ] Required literal checkbox',
      fence, '',
    ].join('\n');
    const draft = phasePlanFixture().replace('## 10. Phase plan validation', `${example}\n## 10. Phase plan validation`);
    const validated = draft
      .replace('Status: NOT_VALIDATED', 'Status: PASS')
      .replace('Validated plan digest: pending', `Validated plan digest: ${planDigest(draft)}`);
    assert.equal(phasePlanState(validated).implementationReady, true);
    for (const changed of [
      validated.replace('- Evidence: required literal value', '- Evidence: different literal value'),
      validated.replace('- [ ] Required literal checkbox', '- [x] Required literal checkbox'),
    ]) {
      assert.equal(phasePlanState(changed).digestMatches, false);
      assert.equal(phasePlanState(changed).implementationReady, false);
    }
  }
});

test('escaped pipes and alignment markers in phase matrices preserve work-package mappings', () => {
  const root = createValidProject();
  const draft = phasePlanFixture()
    .replace('`cargo test` | WP-1', '`cargo test` expected label `A\\|B` | WP-1')
    .replace('|---|---|---|---|---|---|---|', '|:---|---:|:---:|---|---|---|---|');
  const validated = draft
    .replace('Status: NOT_VALIDATED', 'Status: PASS')
    .replace('Validated plan digest: pending', `Validated plan digest: ${planDigest(draft)}`);
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', validated);
  const valid = run(validator, root, '--strict');
  assert.equal(valid.status, 0, valid.stdout + valid.stderr);

  const orphan = validated.replace('| WP-1 |', '| WP-9 |');
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', orphan);
  const invalid = run(validator, root, '--strict');
  assert.equal(invalid.status, 1);
  assert.match(invalid.stdout, /orphan work-package disposition WP-9/);
});

test('context validation rejects stale phase digests and fenced validation impostors', () => {
  const staleRoot = createValidProject();
  write(
    staleRoot,
    'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md',
    phasePlanFixture('PASS', `sha256:${'a'.repeat(64)}`),
  );
  const stale = run(validator, staleRoot, '--strict');
  assert.equal(stale.status, 1);
  assert.match(stale.stdout, /Passing phase plan validation digest does not match normalized plan content/);

  const fencedRoot = createValidProject();
  write(
    fencedRoot,
    'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md',
    phasePlanFixture().replace(
      /## 10\. Phase plan validation[\s\S]*?(?=\n## Completion evidence)/,
      `\`\`\`markdown\n## Phase plan validation\nStatus: PASS\nValidated plan digest: sha256:${'b'.repeat(64)}\n\`\`\`\n`,
    ),
  );
  const fenced = run(validator, fencedRoot, '--strict');
  assert.equal(fenced.status, 1);
  assert.match(fenced.stdout, /must keep its requirement matrix and formal validation block together/);
});

test('context validation ignores fenced matrix and work-package impostors', () => {
  const root = createValidProject();
  const fake = [
    '```markdown',
    '## Requirement implementation matrix',
    '| Requirement/constraint | Exact canonical source | Required closure | Current repository evidence | Planned target | Verification | Work package/disposition |',
    '|---|---|---|---|---|---|---|',
    '| FAKE | fake | closed | fake | fake | fake proof | WP-99 |',
    '### WP-99: Fenced impostor',
    '- Requirement rows: FAKE',
    '```',
    '',
  ].join('\n');
  const real = phasePlanFixture()
    .replace('docs/SPEC.md#product-behavior', 'pending')
    .replace('| `cargo test` | WP-1 |', '| pending | WP-99 |');
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', `${fake}${real}`);

  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /lacks required closure \(REQ-1\)/);
  assert.match(result.stdout, /lacks verification evidence \(REQ-1\)/);
  assert.match(result.stdout, /orphan work-package disposition WP-99 \(REQ-1\)/);
  assert.doesNotMatch(result.stdout, /unknown requirement row FAKE|matrix row FAKE/);
});

test('phase parsing accepts CommonMark-indented H2 headings', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'intent-layer-phase-commonmark-'));
  const file = path.join(root, 'PHASE.md');
  try {
    const content = phasePlanFixture().replace(/^## /gm, '   ## ');
    writeFileSync(file, content);
    const state = run(phaseState, file);
    assert.equal(state.status, 0, state.stderr);
    assert.equal(outputField(state.stdout, 'validation_block_count'), '1');
    assert.equal(outputField(state.stdout, 'status'), 'NOT_VALIDATED');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('documents OMP context loading and live concurrency behavior accurately', () => {
  const surfaces = readFileSync(path.join(skillRoot, 'references', 'omp-surfaces.md'), 'utf8');
  const skill = readFileSync(path.join(skillRoot, 'SKILL.md'), 'utf8');
  const delegation = readFileSync(path.join(skillRoot, 'references', 'delegation-workflow.md'), 'utf8');
  assert.match(skill, /references\/omp-surfaces\.md/);
  for (const content of [surfaces]) {
    assert.match(content, /walks from the process working directory toward the repository root/i);
    assert.match(content, /nearest non-empty `.omp\/` directory/i);
    assert.match(content, /does not continue upward/i);
    assert.match(content, /`.omp\/RULES\.md`[^\n]+sticky/i);
    assert.match(content, /Standalone `AGENTS\.md` files[^\n]+separate ancestor chain/i);
    assert.match(content, /multiple depths may remain active/i);
    assert.match(content, /project settings[^\n]+working-directory scoped/i);
  }
  assert.match(surfaces, /`<dir-context>` pointers/);
  assert.match(delegation, /with or without task batching/);
  assert.match(delegation, /no restart is required/);
  assert.doesNotMatch(delegation, /Restart OMP after changing concurrency/);
});

test('defines the complete progressively loaded document system and immutable specification boundary', () => {
  const templates = templateCatalog();
  for (const owner of [
    'docs/AGENTS.md',
    'docs/SPEC_INDEX.md',
    'docs/ROADMAP.md',
    'docs/PROGRESS.md',
    'docs/CURRENT_TASK.md',
    'docs/SESSION_START.md',
    'docs/RULES.md',
    'docs/DECISIONS.md',
    'docs/DESIGN.md',
    'docs/SCENARIOS.md',
    'docs/GLOSSARY.md',
    'docs/history/PROGRESS_ARCHIVE.md',
    'docs/PHASE{N}_IMPLEMENTATION_CHECKLIST.md',
  ]) {
    assert.match(templates, new RegExp(owner.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.match(templates, /never creates, selects, migrates, or rewrites the configured specification root, explicit files or modular set/i);
  assert.match(templates, /Phase: \{phase identifier or none\}/);
  assert.match(templates, /Work package: \{package identifier or none\}/);
  assert.match(templates, /Current step: \{short step name\}/);
  assert.match(templates, /two intentional roles/);
  assert.match(readFileSync(path.join(skillRoot, 'references', 'spec-integrity.md'), 'utf8'), /explicit authorization/i);
});

test('keeps the canonical checkpoint schema aligned across templates, controls, and implementation workflow', () => {
  const templates = templateCatalog();
  const controls = readFileSync(path.join(skillRoot, 'references', 'staleness-controls.md'), 'utf8');
  const implement = readFileSync(path.join(pluginRoot, 'commands', 'intent-layer-implement.md'), 'utf8');

  assert.deepEqual(checkpointFieldsFromBlock(templates, 'Active:'), checkpointFields);
  assert.deepEqual(checkpointFieldsFromBlock(readTemplate('session-recovery'), 'Save the checkpoint at the boundaries'), checkpointFields);
  assert.deepEqual(checkpointFieldsFromBlock(controls, 'Save the checkpoint at the boundaries'), checkpointFields);

  const idleSection = templates.slice(templates.indexOf('Idle:'), templates.indexOf('Active:'));
  for (const content of [idleSection, controls, implement]) {
    assert.match(content, new RegExp(checkpointFieldSequence.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});

test('keeps intent-layer configuration template and hierarchy trees aligned', () => {
  const configuration = fencedBlockAfter(readTemplate('configuration'), '# Optional `.omp/intent-layer.json`');
  const parsed = JSON.parse(configuration);
  assert.equal(parsed.documentProfile, 'full');
  assert.equal(parsed.specificationRoot, 'docs/spec/SPEC.md');
  assert.equal(parsed.documentEquivalents['docs/DECISIONS.md'], 'docs/ADR.md');
  assert.match(parsed.ownerAbsenceWaivers['docs/SESSION_START.md'], /Recovery/);

  for (const file of [
    path.join(repositoryRoot, 'README.md'),
    path.join(skillRoot, 'references', 'document-system.md'),
    path.join(skillRoot, 'references', 'omp-surfaces.md'),
  ]) {
    const content = readFileSync(file, 'utf8');
    const tree = fencedBlockContaining(content, '.omp/');
    assert.match(tree, /intent-layer\.json/);
  }
});

test('keeps profile, equivalent-owner, child-tool, and context-budget guidance aligned', () => {
  const files = [
    path.join(repositoryRoot, 'README.md'),
    path.join(skillRoot, 'SKILL.md'),
    path.join(skillRoot, 'references', 'document-system.md'),
    path.join(pluginRoot, 'commands', 'intent-layer-setup.md'),
  ];
  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    assert.match(content, /\.omp\/intent-layer\.json/);
    assert.match(content, /documentProfile/);
    assert.match(content, /specificationRoot/);
    assert.match(content, /ownerAbsenceWaivers/);
  }
  const delegation = readFileSync(path.join(skillRoot, 'references', 'delegation-workflow.md'), 'utf8');
  const skill = readFileSync(path.join(skillRoot, 'SKILL.md'), 'utf8');
  assert.match(delegation, /MCP, extension, and custom tools are additive by default/);
  assert.match(skill, /effective_prompt: unverified/);
});

test('ships compact investigation, validation, symbol-impact, and comment guidance', () => {
  const templates = templateCatalog();

  assert.match(templates, /Start from a named file, symbol, or area; broaden only when targeted evidence cannot safely answer the task/);
  assert.match(templates, /Reuse unchanged session evidence; re-read after changes or when another range is needed/);
  assert.match(templates, /Summarize relevant tool evidence and cite paths or ranges instead of pasting large code or raw logs/);
  assert.match(templates, /Before changing an exported, public, or shared symbol, inspect references or impact with available symbol-aware tooling/);
  assert.match(templates, /Never suppress configured checks or weaken or delete tests merely to make validation pass/);
  assert.match(templates, /Preserve accurate comments, update or remove stale comments/);
});

test('keeps automatic external-system setup and project-specific coupling out of generic workflow', () => {
  const files = [
    path.join(skillRoot, 'SKILL.md'),
    path.join(skillRoot, 'references', 'document-system.md'),
    path.join(skillRoot, 'references', 'delegation-workflow.md'),
    ...commandNames.map((name) => path.join(pluginRoot, 'commands', `${name}.md`)),
    path.join(pluginRoot, 'agents', 'intent-layer-builder.md'),
  ];
  const combined = files.map((file) => readFileSync(file, 'utf8')).join('\n');

  assert.doesNotMatch(combined, /\b[A-Z]:[\\/]/);
  assert.match(combined, /never (?:install|installs|configure|configures)[^\n]*(?:MCP|memory)/i);
  assert.match(combined, /Detect the target stack from its own manifests/i);
  assert.doesNotMatch(combined, /Promptzie-specific|promptzie-builder/i);
  assert.doesNotMatch(combined, /GitNexus|Graphify|CODEX_DAILY_BRIEF|restart-app\.mjs|build-app\.mjs/i);
});

test('keeps target-project examples language neutral and evidence gated', () => {
  const examples = readFileSync(path.join(skillRoot, 'references', 'node-examples.md'), 'utf8');
  assert.doesNotMatch(
    examples,
    /\b(?:TypeScript|JavaScript|React|Prisma|pnpm|npm|Cargo|Rust|Python|Kotlin)\b|\.tsx?\b/,
  );
  assert.match(examples, /\{static-analysis-command\}/);
  assert.match(examples, /\{application-entry\}/);
  assert.match(examples, /Never copy example paths or commands blindly/);
});

test('accepts Rust, Python, and JavaScript hierarchies without cross-language assumptions', () => {
  for (const ecosystem of ['rust', 'python', 'javascript']) {
    const root = createValidProject(ecosystem);
    const validation = run(validator, root, '--strict');
    assert.equal(validation.status, 0, `${ecosystem}\n${validation.stdout}\n${validation.stderr}`);
    assert.match(validation.stdout, /errors: 0/);
    assert.match(validation.stdout, /warnings: 0/);
    assert.match(validation.stdout, /semantic_review_required: true/);

    const structure = run(analyzer, root);
    assert.equal(structure.status, 0, `${ecosystem}\n${structure.stdout}\n${structure.stderr}`);
    const estimate = run(estimator, root);
    assert.equal(estimate.status, 0, `${ecosystem}\n${estimate.stdout}\n${estimate.stderr}`);
    assert.match(estimate.stdout, /files_counted: [1-9]/);
  }
});

test('uses CJK-aware source estimates and excludes Markdown specification volume', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'intent-layer-token-estimate-'));
  try {
    write(root, 'src/message.py', '漢'.repeat(400));
    write(root, 'docs/SPEC.md', 'x'.repeat(100_000));
    const estimate = run(estimator, root);
    assert.equal(estimate.status, 0, estimate.stderr);
    assert.match(estimate.stdout, /files_counted: 1/);
    assert.match(estimate.stdout, /approx_source_tokens: ~400 \(400\)/);
    assert.match(estimate.stdout, /CJK-aware heuristic/);

    const structure = run(analyzer, root);
    assert.equal(structure.status, 0, structure.stderr);
    assert.match(structure.stdout, /Direct source tokens/);
    assert.match(structure.stdout, /Inclusive source tokens/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('structure analysis includes the repository root and rejects invalid depth', () => {
  const root = createValidProject('javascript');
  const result = run(analyzer, root, '0');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\| `\.` \|[^\n]+package-boundary/);

  const invalid = run(analyzer, root, 'not-a-depth');
  assert.equal(invalid.status, 2);
  assert.match(invalid.stderr, /Depth must be a non-negative integer/);
});

test('treats DESIGN.md as an optional stable visual-design owner', () => {
  const root = createValidProject();
  const beforeDesign = run(validator, root, '--strict');
  assert.equal(beforeDesign.status, 0, `${beforeDesign.stdout}\n${beforeDesign.stderr}`);

  write(
    root,
    'docs/DESIGN.md',
    '# Visual Design\n\nMutable colors, typography, spacing, and component styling. Normative UX remains in SPEC.\n',
  );
  const valid = run(validator, root, '--strict');
  assert.equal(valid.status, 0, `${valid.stdout}\n${valid.stderr}`);

  const state = run(detector, root);
  assert.equal(state.status, 0, state.stderr);
  assert.match(state.stdout, /docs\/DESIGN\.md/);
  assert.match(state.stdout, /missing_spec_first_document_owners: 0/);

  write(root, 'docs/DESIGN.md', '# Visual Design\n\nCurrent phase: 2\n');
  const stale = run(validator, root, '--strict');
  assert.equal(stale.status, 1);
  assert.match(stale.stdout, /Changing project status may be duplicated in stable surface: docs\/DESIGN\.md/);
});

test('accepts a traced phase checklist with acceptance and evidence', () => {
  const root = createValidProject();
  write(
    root,
    'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md',
    '# Phase 1 Implementation Checklist\n\nSpecification version and requirement: SPEC Product behavior.\n\n## Acceptance\n\nReady.\n\n## Evidence\n\nPending.\n',
  );
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

test('rejects malformed modern phase closure, orphan packages, conflated evidence columns, and missing verification', () => {
  const validRoot = createValidProject();
  write(validRoot, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', phasePlanFixture());
  const valid = run(validator, validRoot, '--strict');
  assert.equal(valid.status, 0, `${valid.stdout}\n${valid.stderr}`);

  const invalidRoot = createValidProject();
  const malformed = phasePlanFixture()
    .replace('Current repository evidence', 'Observed repository')
    .replace('docs/SPEC.md#product-behavior', 'pending')
    .replace('| `cargo test` | WP-1 |', '| pending | WP-99 |')
    .replace('- Requirement rows: REQ-1\n', '');
  write(invalidRoot, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', malformed);
  const invalid = run(validator, invalidRoot, '--strict');
  assert.equal(invalid.status, 1);
  assert.match(invalid.stdout, /lacks column "Current repository evidence"/);
  assert.match(invalid.stdout, /lacks required closure \(REQ-1\)/);
  assert.match(invalid.stdout, /lacks verification evidence \(REQ-1\)/);
  assert.match(invalid.stdout, /orphan work-package disposition WP-99/);
  assert.match(invalid.stdout, /work package has no requirement-row mapping \(WP-1\)/);

  const invalidCrossReferenceRoot = createValidProject();
  const badCrossReferences = phasePlanFixture()
    .replace('| `cargo test` | WP-1 |', '| `cargo test` | planned |')
    .replace('- Requirement rows: REQ-1', '- Requirement rows: REQ-NOT-IN-MATRIX');
  write(invalidCrossReferenceRoot, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', badCrossReferences);
  const invalidCrossReferences = run(validator, invalidCrossReferenceRoot, '--strict');
  assert.equal(invalidCrossReferences.status, 1);
  assert.match(invalidCrossReferences.stdout, /has no work-package or no-change disposition \(REQ-1\)/);
  assert.match(invalidCrossReferences.stdout, /maps unknown requirement row REQ-NOT-IN-MATRIX \(WP-1\)/);

  const invalidNoChangeRoot = createValidProject();
  write(
    invalidNoChangeRoot,
    'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md',
    phasePlanFixture().replace('| `cargo test` | WP-1 |', '| `cargo test` | no-change |'),
  );
  const invalidNoChange = run(validator, invalidNoChangeRoot, '--strict');
  assert.equal(invalidNoChange.status, 1);
  assert.match(invalidNoChange.stdout, /no-change disposition lacks evidence \(REQ-1\)/);

  const extraPackageRoot = createValidProject();
  const extraPackage = phasePlanFixture().replace(
    '## 10. Phase plan validation',
    '### WP-2: Unassigned package\n\n- Requirement rows: REQ-1\n- Acceptance: extra work\n- Evidence: pending\n\n## 10. Phase plan validation',
  );
  write(extraPackageRoot, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', extraPackage);
  const invalidExtraPackage = run(validator, extraPackageRoot, '--strict');
  assert.equal(invalidExtraPackage.status, 1);
  assert.match(invalidExtraPackage.stdout, /maps row REQ-1 not assigned to it by the matrix \(WP-2\)/);
});

test('rejects execution tracking inside the canonical specification', () => {
  const root = createValidProject();
  write(
    root,
    'docs/SPEC.md',
    '# Specification\n\nStatus: approved.\n\n## Current Execution Tracking\n\nPhase 1 is complete.\n',
  );
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Approved specification contains execution-status section/);
});

test('does not treat OMP slash commands as stale repository paths', () => {
  const root = createValidProject();
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.doesNotMatch(result.stdout, /Stale backticked path.*delegate-task/);
});

test('rejects stale repository paths in strict validation', () => {
  const root = createValidProject();
  const rootFile = path.join(root, '.omp', 'AGENTS.md');
  writeFileSync(rootFile, `${readFileSync(rootFile, 'utf8')}Missing owner: \`src/removed.rs\`.\n`);
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Stale backticked path/);
});

test('rejects stale repository paths in canonical delivery documents', () => {
  const root = createValidProject();
  const roadmap = path.join(root, 'docs', 'ROADMAP.md');
  writeFileSync(roadmap, `${readFileSync(roadmap, 'utf8')}Missing owner: \`src/removed.rs\`.\n`);
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Stale backticked path in docs\/ROADMAP\.md/);
});

test('treats fenced paths and links as examples while checking active prose', () => {
  const root = createValidProject();
  const rootFile = path.join(root, '.omp', 'AGENTS.md');
  writeFileSync(
    rootFile,
    `${readFileSync(rootFile, 'utf8')}\n\`\`\`text\nRun \`scripts/migrate.sh\`, inspect C:\\temp\\trace.log, then see [migration](guides/migration.md).\n\`\`\`\n`,
  );
  const fenced = run(validator, root, '--strict');
  assert.equal(fenced.status, 0, `${fenced.stdout}\n${fenced.stderr}`);

  writeFileSync(rootFile, `${readFileSync(rootFile, 'utf8')}Active path: \`scripts/migrate.sh\`.\n`);
  const active = run(validator, root, '--strict');
  assert.equal(active.status, 1);
  assert.match(active.stdout, /Stale backticked path/);
});

test('accepts strict flag before or after the repository and reports bad options', () => {
  const root = createValidProject();
  const before = run(validator, '--strict', root);
  const after = run(validator, root, '--strict');
  assert.equal(before.status, 0, `${before.stdout}\n${before.stderr}`);
  assert.equal(after.status, 0, `${after.stdout}\n${after.stderr}`);
  const bad = run(validator, root, '--unknown');
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /Usage:/);
});

test('honors nested gitignore rules and rejects intent nodes inside ignored output', () => {
  const root = createValidProject();
  write(root, '.gitignore', '**/scratch/\n');
  write(root, 'scratch/AGENTS.md', '# Root-level ignored context\n');
  write(root, 'generated/.gitignore', 'cache/\n');
  write(root, 'generated/cache/AGENTS.md', '# Ignored generated context\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Context node is inside generated or ignored output: generated\/cache\/AGENTS\.md/);
  assert.match(result.stdout, /Context node is inside generated or ignored output: scratch\/AGENTS\.md/);
  assert.match(result.stdout, /ignore_engine: nested-gitignore-fallback/);
});

test('fallback gitignore handling supports character classes', () => {
  const root = createValidProject();
  write(root, '.gitignore', '[Bb]in/\n');
  write(root, 'bin/AGENTS.md', '# Ignored build context\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Context node is inside generated or ignored output: bin\/AGENTS\.md/);
  assert.match(result.stdout, /ignore_engine: nested-gitignore-fallback/);
});

test('does not hide tracked files merely because gitignore text matches', (context) => {
  const gitProbe = spawnSync('git', ['--version'], { encoding: 'utf8' });
  if (gitProbe.status !== 0) {
    context.skip('Git is unavailable.');
    return;
  }
  const root = createValidProject();
  write(root, '.gitignore', 'src/AGENTS.md\n');
  assert.equal(spawnSync('git', ['init', '--quiet', root], { encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('git', ['-C', root, 'add', '.'], { encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync('git', ['-C', root, 'add', '--force', 'src/AGENTS.md'], { encoding: 'utf8' }).status, 0);
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /ignore_engine: git/);
});

test('rejects every non-empty nested OMP project boundary', () => {
  for (const relativePath of ['packages/api/.omp/intent-layer.json', 'packages/web/.omp/rules/docs.md']) {
    const root = createValidProject();
    write(root, relativePath, '{}\n');
    const result = run(validator, root, '--strict');
    assert.equal(result.status, 1);
    assert.match(result.stdout, /Nested non-empty OMP project boundary: packages\/(?:api|web)\/\.omp\//);
  }
});

test('keeps nested OMP boundaries visible under Git-ignored paths', () => {
  const root = createValidProject();
  write(root, '.gitignore', 'scratch/\n');
  write(root, 'scratch/.omp/AGENTS.md', '# Ignored subtree context\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Nested non-empty OMP project boundary: scratch\/\.omp\//);
});

test('keeps nested OMP boundaries visible under default-ignored directories', () => {
  const root = createValidProject();
  write(root, 'dist/.omp/RULES.md', '# Generated subtree boundary\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Nested non-empty OMP project boundary: dist\/\.omp\//);
});

test('does not attribute dependency-owned OMP boundaries to the host project', () => {
  const root = createValidProject();
  write(root, 'node_modules/example-package/.omp/RULES.md', '# Dependency boundary\n');
  write(root, 'vendor/example-package/.omp/AGENTS.md', '# Vendored dependency boundary\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.doesNotMatch(result.stdout, /(?:node_modules|vendor)\/example-package\/\.omp/);
});

test('detects sticky RULES basename shadowing in the active agent directory', () => {
  const root = createValidProject();
  const agentDirectory = mkdtempSync(path.join(tmpdir(), 'intent-layer-agent-'));
  try {
    write(agentDirectory, 'rules/RULES@project.md', '# User regular rule\n');
    const result = runWithEnvironment(validator, [root, '--strict'], { PI_CODING_AGENT_DIR: agentDirectory });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /active_omp_agent_directory_source: PI_CODING_AGENT_DIR/);
    assert.match(result.stdout, /Regular rule .* can shadow sticky rule .*identity RULES@project/);
  } finally {
    rmSync(agentDirectory, { recursive: true, force: true });
  }
});

test('does not report absent sticky RULES candidates as actively shadowed', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'intent-layer-project-rules-'));
  const agentDirectory = mkdtempSync(path.join(tmpdir(), 'intent-layer-empty-agent-'));
  try {
    write(root, '.omp/rules/RULES@project.md', '# Project regular rule\n');
    const withoutSticky = ompRuleShadowing(root, { activeAgent: { directory: agentDirectory, source: 'test' } });
    assert.deepEqual(withoutSticky.findings, []);

    write(root, '.omp/RULES.md', '# Project sticky rule\n');
    const withSticky = ompRuleShadowing(root, { activeAgent: { directory: agentDirectory, source: 'test' } });
    assert.equal(withSticky.findings.length, 1);
    assert.match(withSticky.findings[0], /can shadow sticky rule/);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(agentDirectory, { recursive: true, force: true });
  }
});

test('resolves active OMP agent directory from override and named profiles', () => {
  const fakeHome = path.join(tmpdir(), 'intent-layer-fake-home');
  const explicitDirectory = path.join(fakeHome, 'custom-agent');
  const explicit = activeOmpAgentDirectory({ PI_CODING_AGENT_DIR: explicitDirectory }, fakeHome);
  assert.equal(explicit.directory, path.resolve(explicitDirectory));
  assert.equal(explicit.source, 'PI_CODING_AGENT_DIR');

  const ompProfile = activeOmpAgentDirectory({ OMP_PROFILE: 'review' }, fakeHome);
  assert.equal(ompProfile.directory, path.join(fakeHome, '.omp', 'profiles', 'review', 'agent'));
  assert.equal(ompProfile.source, 'profile');

  const piProfile = activeOmpAgentDirectory({ PI_PROFILE: 'legacy' }, fakeHome);
  assert.equal(piProfile.directory, path.join(fakeHome, '.omp', 'profiles', 'legacy', 'agent'));
  assert.equal(activeOmpAgentDirectory({ PI_CODING_AGENT_DIR: explicitDirectory, OMP_PROFILE: 'review', PI_CONFIG_DIR: 'custom' }, fakeHome).directory,
    path.join(fakeHome, 'custom', 'profiles', 'review', 'agent'));
  assert.equal(activeOmpAgentDirectory({ OMP_PROFILE: '', PI_PROFILE: 'legacy', PI_CONFIG_DIR: 'custom' }, fakeHome).directory,
    path.join(fakeHome, 'custom', 'agent'));
  assert.equal(activeOmpAgentDirectory({ OMP_PROFILE: 'default', PI_PROFILE: 'legacy', PI_CODING_AGENT_DIR: path.join(fakeHome, '.omp', 'profiles', 'legacy', 'agent') }, fakeHome).directory,
    path.join(fakeHome, '.omp', 'agent'));
});

test('malformed OMP profiles warn and use default-profile directory resolution', () => {
  const fakeHome = path.join(tmpdir(), 'intent-layer-fake-home');
  const configured = path.join(fakeHome, 'custom-agent');
  for (const profile of ['Bad Name', '../escape', 'review.', 'con', 'a'.repeat(65)]) {
    for (const variable of ['OMP_PROFILE', 'PI_PROFILE']) {
      const resolved = activeOmpAgentDirectory({ [variable]: profile, PI_CONFIG_DIR: 'custom' }, fakeHome);
      assert.equal(resolved.directory, path.join(fakeHome, 'custom', 'agent'));
      assert.equal(resolved.source, 'default');
      assert.equal(resolved.warnings.length, 1);
      assert.match(resolved.warnings[0], /Invalid OMP profile.*default-profile directory resolution/);
    }
  }
  const override = activeOmpAgentDirectory({ OMP_PROFILE: 'Bad Name', PI_PROFILE: 'legacy', PI_CODING_AGENT_DIR: configured }, fakeHome);
  assert.equal(override.directory, configured);
  assert.equal(override.source, 'PI_CODING_AGENT_DIR');
  assert.equal(override.warnings.length, 1);
  const inherited = activeOmpAgentDirectory({ OMP_PROFILE: 'Bad Name', PI_PROFILE: 'legacy', PI_CODING_AGENT_DIR: path.join(fakeHome, '.omp', 'profiles', 'legacy', 'agent') }, fakeHome);
  assert.equal(inherited.directory, path.join(fakeHome, '.omp', 'agent'));
  for (const canonical of ['', 'default', 'review']) {
    const resolved = activeOmpAgentDirectory({ OMP_PROFILE: canonical, PI_PROFILE: 'Bad Name' }, fakeHome);
    assert.deepEqual(resolved.warnings, []);
  }
});

test('honors explicit agent overrides that resemble invalid legacy profile directories', () => {
  const fakeHome = path.join(tmpdir(), 'intent-layer-fake-home');
  for (const configRoot of ['.omp', 'custom']) {
    for (const legacyProfile of ['Bad Name', '../escape', 'review.', 'con', 'COM1.txt', 'a'.repeat(65)]) {
      const configured = path.join(fakeHome, configRoot, 'profiles', legacyProfile, 'agent');
      for (const canonical of [undefined, '', 'default', 'Bad Name']) {
        const resolved = activeOmpAgentDirectory({
          OMP_PROFILE: canonical,
          PI_PROFILE: legacyProfile,
          PI_CONFIG_DIR: configRoot,
          PI_CODING_AGENT_DIR: configured,
        }, fakeHome);
        assert.equal(resolved.directory, path.resolve(configured), `${canonical}/${legacyProfile}`);
        assert.equal(resolved.source, 'PI_CODING_AGENT_DIR');
        assert.equal(resolved.warnings.length, canonical === '' || canonical === 'default' ? 0 : 1);
      }
    }
  }
});

test('malformed profile environments produce diagnostics without crashing either helper', () => {
  const root = createValidProject();
  for (const profiles of [{ OMP_PROFILE: 'Bad Name', PI_PROFILE: 'legacy' }, { OMP_PROFILE: undefined, PI_PROFILE: 'Bad Name' }]) {
    const environment = { ...profiles, PI_CONFIG_DIR: '', PI_CODING_AGENT_DIR: testOmpAgentDirectory };
    const normal = runWithEnvironment(validator, [root], environment);
    assert.equal(normal.status, 0, normal.stdout + normal.stderr);
    assert.equal(normal.stderr, '');
    assert.match(normal.stdout, /WARN: Invalid OMP profile/);
    const strict = runWithEnvironment(validator, [root, '--strict'], environment);
    assert.equal(strict.status, 1, strict.stdout + strict.stderr);
    assert.equal(strict.stderr, '');
    assert.match(strict.stdout, /WARN: Invalid OMP profile/);
    const state = runWithEnvironment(detector, [root], environment);
    assert.equal(state.status, 0, state.stdout + state.stderr);
    assert.equal(state.stderr, '');
    assert.match(state.stdout, /state: needs-review/);
    assert.match(state.stdout, /omp_profile_warning: Invalid OMP profile/);
    assert.match(state.stdout, /sticky_rule_shadowing_findings: 0/);
  }
});

test('review regressions: legal Markdown does not mask actual stale paths or commands', () => {
  const root = createValidProject();
  const map = path.join(root, '.omp/AGENTS.md');
  const original = readFileSync(map, 'utf8');
  write(root, 'docs/guide with spaces.md', '# Guide\n');
  write(root, 'docs/guide(one).md', '# Guide\n');
  writeFileSync(map, original + '\n[Guide](../docs/SPEC.md "citation")\n[Guide](<../docs/guide with spaces.md> \'title\')\n[Guide](../docs/guide(one).md "title")\nUse `read/write`, `24/7`, `client/server`, `TCP/IP`, `am/pm`, and `yes/no`.\n```text example\nnpm run nonexistent\nmake nonexistent\njust nonexistent\n```\n');
  let result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  writeFileSync(map, readFileSync(map, 'utf8') + '\n[Missing](../docs/missing.md "title")\nRead `src/missing.rs`, `./missing`, and `src/missingdir/`.\n```sh\nnpm run nonexistent\n```\n');
  result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Broken relative Markdown link/);
  assert.match(result.stdout, /Stale backticked path.*src\/missing.rs/);
  assert.match(result.stdout, /Stale backticked path.*\.\/missing/);
  assert.match(result.stdout, /Stale backticked path.*src\/missingdir/);
  assert.match(result.stdout, /no package.json exists at its working directory/);
});

test('review regressions: mixed-case immutability and Kavash underscore IDs are valid', () => {
  const root = createValidModularProject();
  const map = path.join(root, '.omp/AGENTS.md');
  writeFileSync(map, readFileSync(map, 'utf8').replace('Approved `docs/spec/SPEC.md` is immutable', 'Approved Spec `docs/spec/SPEC.md` is Immutable'));
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', '# Phase 1\n\nSpecification module `readiness`, requirement `STORAGE_SYNC-001`.\nAcceptance: readiness.\nEvidence: pending.\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('review regressions: duplicate validation blocks, near headings and duplicate package IDs fail', () => {
  const root = createValidProject();
  for (const [suffix, pattern] of [
    ['\n## Phase plan validation\nStatus: NOT_VALIDATED\n', /exactly one.*validation block/i],
    ['\n## Phase plan validation notes\n', /validation heading must be the exact/i],
    ['\n## Work packages\n### WP-1: Duplicate\n- Requirement rows: REQ-1\n', /duplicate work.package ID/i],
  ]) {
    write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', phasePlanFixture() + suffix);
    const result = run(validator, root, '--strict');
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stdout, pattern);
  }
});

test('review regressions: local OMP agents need nonempty name and description', () => {
  const root = createValidProject();
  write(root, '.omp/agents/helper.md', '---\nname: helper\ndescription:\n---\nHelp.\n');
  let result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /agent.*description/i);
  write(root, '.omp/agents/helper.md', '---\nname: helper\ndescription: Help with a bounded task.\n---\nHelp.\n');
  result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('review regressions: tracked default-output and vendor trees remain inspectable', () => {
  const root = createValidProject('javascript');
  for (const file of ['dist/shipped.js', 'packages/vendor/first-party.js']) write(root, file, 'export const shipped = true;\n');
  write(root, 'dist/AGENTS.md', '# Shipped source\n');
  const map = path.join(root, '.omp/AGENTS.md');
  writeFileSync(map, readFileSync(map, 'utf8') + '\nRead `dist/AGENTS.md` for shipped source.\n');
  write(root, 'packages/vendor/.omp/RULES.md', '# Nested boundary\n');
  for (const args of [['init', '--quiet'], ['add', '--', '.']]) {
    const git = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', windowsHide: true });
    assert.equal(git.status, 0, git.stderr);
  }
  const estimate = run(estimator, root);
  assert.match(estimate.stdout, /files_counted: 4\b/);
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Nested non-empty OMP project boundary: packages\/vendor\/\.omp/);
  assert.doesNotMatch(result.stdout, /Context node is inside generated or ignored output: dist\/AGENTS.md/);
  const state = run(detector, root);
  assert.equal(state.status, 0, state.stdout + state.stderr);
  assert.match(state.stdout, /nested_omp_boundaries: 1/);
  assert.match(state.stdout, /packages\/vendor\/\.omp/);
});

test('review finding M5: route validation does not require an installed plugin', () => {
  const root = createValidProject();
  const result = runWithEnvironment(validator, [root, '--strict'], {
    USERPROFILE: root, HOME: root, OMP_PROFILE: '', PI_PROFILE: '', PI_CONFIG_DIR: '.omp',
    PI_CODING_AGENT_DIR: path.join(root, 'empty-user-agent'),
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const map = path.join(root, '.omp/AGENTS.md');
  writeFileSync(map, readFileSync(map, 'utf8').replace('/intent-layer-omp:intent-layer-amend', 'amendment workflow'));
  const missing = run(validator, root, '--strict');
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /does not route required Intent Layer workflow: \/intent-layer-omp:intent-layer-amend/);
});

test('review regressions: project .codex context is not an OMP root or local node', () => {
  const root = createValidProject();
  write(root, '.codex/AGENTS.md', '# Codex placeholder\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const detected = run(detector, root);
  assert.equal(outputField(detected.stdout, 'root_context_files'), '2');
  assert.doesNotMatch(detected.stdout, /\.codex\/AGENTS.md/);
});

test('review regressions: repository helpers have predictable help and argument errors', () => {
  for (const script of [detector, estimator, analyzer]) {
    const help = run(script, '--help');
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /Usage:/);
    assert.equal(run(script, '--unknown-option').status, 2);
    assert.equal(run(script, '.', '3', 'unexpected').status, 2);
  }
  const root = createValidProject();
  const other = createValidProject();
  write(other, 'checklist.md', phasePlanFixture());
  const result = run(phaseState, path.join(other, 'checklist.md'), '--repository', root);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /outside.*repository/i);
});

test('supports declared equivalent document owners and verifies routing', () => {
  const root = createValidProject();
  rmSync(path.join(root, 'docs', 'DECISIONS.md'));
  write(root, 'docs/ADR.md', '# Architecture Decisions\n\nNo durable decisions recorded.\n');
  write(
    root,
    '.omp/intent-layer.json',
    JSON.stringify({ documentEquivalents: { 'docs/DECISIONS.md': 'docs/ADR.md' } }),
  );
  const rootMap = path.join(root, '.omp', 'AGENTS.md');
  writeFileSync(rootMap, `${readFileSync(rootMap, 'utf8')}Durable decisions: \`docs/ADR.md\`.\n`);
  const valid = run(validator, root, '--strict');
  assert.equal(valid.status, 0, `${valid.stdout}\n${valid.stderr}`);

  rmSync(path.join(root, 'docs', 'ADR.md'));
  const missing = run(validator, root, '--strict');
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /Declared equivalent owner does not exist/);
});

test('supports equivalents for optional document owners', () => {
  const root = createValidProject();
  writeFileSync(path.join(root, 'docs', 'SPEC.md'), `${readFileSync(path.join(root, 'docs', 'SPEC.md'), 'utf8')}\n${'x'.repeat(21_000)}\n`);
  rmSync(path.join(root, 'docs', 'SPEC_INDEX.md'));
  rmSync(path.join(root, 'docs', 'GLOSSARY.md'));
  write(root, 'docs/REQUIREMENT_MAP.md', '# Requirement map\n\nSPEC heading `Product behavior`.\n');
  write(root, 'docs/TERMS.md', '# Terms\n\nReadiness: see SPEC heading `Product behavior`.\n');
  write(
    root,
    '.omp/intent-layer.json',
    JSON.stringify({
      documentEquivalents: {
        'docs/SPEC_INDEX.md': 'docs/REQUIREMENT_MAP.md',
        'docs/GLOSSARY.md': 'docs/TERMS.md',
      },
    }),
  );
  const rootMap = path.join(root, '.omp', 'AGENTS.md');
  writeFileSync(
    rootMap,
    readFileSync(rootMap, 'utf8')
      .replaceAll('docs/SPEC_INDEX.md', 'docs/REQUIREMENT_MAP.md')
      .concat('\nTerm lookup: `docs/TERMS.md`.\n'),
  );
  const valid = run(validator, root, '--strict');
  assert.equal(valid.status, 0, `${valid.stdout}\n${valid.stderr}`);
  const detected = run(detector, root);
  assert.match(detected.stdout, /docs\/REQUIREMENT_MAP\.md/);
  assert.match(detected.stdout, /docs\/TERMS\.md/);
});

test('supports a smaller declared profile without weakening the full default', () => {
  const small = createValidProject();
  for (const file of ['AGENTS.md', 'DECISIONS.md', 'ROADMAP.md', 'SESSION_START.md']) {
    rmSync(path.join(small, 'docs', file));
  }
  const rootMap = path.join(small, '.omp', 'AGENTS.md');
  writeFileSync(
    rootMap,
    readFileSync(rootMap, 'utf8').replace(/^Documentation ownership is defined by `docs\/AGENTS\.md`\.\n/m, ''),
  );
  write(small, '.omp/intent-layer.json', JSON.stringify({ profile: 'small' }));
  const validSmall = run(validator, small, '--strict');
  assert.equal(validSmall.status, 0, `${validSmall.stdout}\n${validSmall.stderr}`);
  assert.match(validSmall.stdout, /document_profile: small/);

  const full = createValidProject();
  rmSync(path.join(full, 'docs', 'DECISIONS.md'));
  const invalidFull = run(validator, full, '--strict');
  assert.equal(invalidFull.status, 1);
  assert.match(invalidFull.stdout, /Spec-first full document profile is missing canonical owner/);
});

test('supports a controlled full-profile absence waiver for a non-core owner', () => {
  const root = createValidProject();
  rmSync(path.join(root, 'docs', 'SESSION_START.md'));
  write(
    root,
    '.omp/intent-layer.json',
    JSON.stringify({
      profile: 'full',
      ownerAbsenceWaivers: {
        'docs/SESSION_START.md': 'Recovery is owned by the external operations runbook.',
      },
    }),
  );

  const valid = run(validator, root, '--strict');
  assert.equal(valid.status, 0, `${valid.stdout}\n${valid.stderr}`);
  assert.match(valid.stdout, /owner_absence_waivers: 1/);
  assert.doesNotMatch(valid.stdout, /missing canonical owner: docs\/SESSION_START\.md/);

  const state = run(detector, root);
  assert.equal(state.status, 0, state.stderr);
  assert.match(state.stdout, /owner_absence_waivers: 1/);
  assert.match(state.stdout, /missing_spec_first_document_owners: 0/);
});

test('rejects unknown, protected, malformed, and small-profile absence waivers', () => {
  const cases = [
    {
      config: { ownerAbsenceWaivers: { 'docs/UNKNOWN.md': 'This owner role is not recognized.' } },
      expected: /Unknown default document owner.*ownerAbsenceWaivers/,
    },
    {
      config: { ownerAbsenceWaivers: { 'docs/PROGRESS.md': 'Progress is tracked somewhere else.' } },
      expected: /Core document owner cannot be waived: docs\/PROGRESS\.md/,
    },
    {
      config: { ownerAbsenceWaivers: { 'docs/SESSION_START.md': 'too short' } },
      expected: /Absence waiver reason.*must be 10-240 characters/,
    },
    {
      config: {
        profile: 'small',
        ownerAbsenceWaivers: { 'docs/SESSION_START.md': 'Recovery is intentionally unnecessary here.' },
      },
      expected: /ownerAbsenceWaivers are only valid with the full document profile/,
    },
  ];

  for (const { config, expected } of cases) {
    const root = createValidProject();
    if (config.ownerAbsenceWaivers?.['docs/SESSION_START.md']) rmSync(path.join(root, 'docs', 'SESSION_START.md'));
    write(root, '.omp/intent-layer.json', JSON.stringify(config));
    const result = run(validator, root, '--strict');
    assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stdout, expected);
  }
});

test('rejects conflicting and stale absence waivers', () => {
  const conflict = createValidProject();
  rmSync(path.join(conflict, 'docs', 'DECISIONS.md'));
  write(conflict, 'docs/ADR.md', '# Architecture Decisions\n\nNo durable decisions recorded.\n');
  write(
    conflict,
    '.omp/intent-layer.json',
    JSON.stringify({
      documentEquivalents: { 'docs/DECISIONS.md': 'docs/ADR.md' },
      ownerAbsenceWaivers: { 'docs/DECISIONS.md': 'No separate decision log is required.' },
    }),
  );
  const conflicting = run(validator, conflict, '--strict');
  assert.equal(conflicting.status, 1);
  assert.match(conflicting.stdout, /cannot have both an equivalent and an absence waiver/);

  const stale = createValidProject();
  write(
    stale,
    '.omp/intent-layer.json',
    JSON.stringify({
      ownerAbsenceWaivers: { 'docs/SESSION_START.md': 'Recovery is owned by the external operations runbook.' },
    }),
  );
  const staleResult = run(validator, stale, '--strict');
  assert.equal(staleResult.status, 1);
  assert.match(staleResult.stdout, /Stale absence waiver: docs\/SESSION_START\.md now exists/);
  const staleState = run(detector, stale);
  assert.equal(staleState.status, 0, staleState.stderr);
  assert.match(staleState.stdout, /state: needs-review/);
  assert.match(staleState.stdout, /config_warning: Stale absence waiver/);
});

test('keeps provider-generated output outside canonical ownership until deliberate adoption', () => {
  const system = readFileSync(path.join(skillRoot, 'references', 'document-system.md'), 'utf8');
  assert.match(system, /generate wikis, documentation, skills, community summaries, exports, ADRs/);
  assert.match(system, /must not create a parallel canonical documentation system/);
  assert.match(system, /deliberate user adoption and reconciliation/);
});

test('preserves recognized provider-managed blocks but validates human root content', () => {
  const root = createValidProject();
  writeFileSync(path.join(root, '.omp/AGENTS.md'), readFileSync(path.join(root, '.omp/AGENTS.md'), 'utf8') + '\nFor graph work read the provider-managed block in standalone `AGENTS.md`.\n');
  write(
    root,
    'AGENTS.md',
    [
      '# Compatibility root',
      '<!-- gortex:communities:start -->',
      'Generated path: `/home/generated/missing.ts` and `src/generated-missing.rs`.',
      '<!-- gortex:communities:end -->',
      'Human pointer: `docs/PROGRESS.md`.',
      '',
    ].join('\n'),
  );
  const valid = run(validator, root, '--strict');
  assert.equal(valid.status, 0, `${valid.stdout}\n${valid.stderr}`);

  writeFileSync(path.join(root, 'AGENTS.md'), `${readFileSync(path.join(root, 'AGENTS.md'), 'utf8')}Human stale: \`src/missing.rs\`.\n`);
  const stale = run(validator, root, '--strict');
  assert.equal(stale.status, 1);
  assert.match(stale.stdout, /Stale backticked path in AGENTS\.md/);
});

test('rejects malformed recognized provider-managed markers', () => {
  const root = createValidProject();
  write(root, 'AGENTS.md', '# Root\n\n<!-- gortex:communities:start -->\nGenerated block without an end.\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /unmatched or duplicate recognized external managed-block markers/);
});

test('rejects alwaysApply on on-demand rule routers', () => {
  const root = createValidProject();
  write(root, '.omp/rules/docs.md', '---\ndescription: Route documentation work\nalwaysApply: true\n---\n<!-- intent-layer:router -->\n\nRead docs owner.\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Routing rule must not use alwaysApply/);
});

test('requires on-demand frontmatter at the start of the file', () => {
  const root = createValidProject();
  write(
    root,
    '.omp/rules/docs.md',
    '# Not frontmatter\n\n---\ndescription: Mid-file pseudo-frontmatter\nalwaysApply: false\n---\n<!-- intent-layer:router -->\n',
  );
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /On-demand surface lacks a frontmatter description/);
});

test('rejects references to missing package scripts', () => {
  const root = createValidProject('javascript');
  const rootFile = path.join(root, '.omp', 'AGENTS.md');
  writeFileSync(rootFile, `${readFileSync(rootFile, 'utf8')}Run npm run vanished.\n`);
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Missing package script referenced/);
});

test('rejects accidental Node package commands in a Rust project', () => {
  const root = createValidProject('rust');
  const rootFile = path.join(root, '.omp', 'AGENTS.md');
  writeFileSync(rootFile, `${readFileSync(rootFile, 'utf8')}Run npm run check.\n`);
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /no package.json exists at its working directory/);
});

test('validates repository-native Make and Just recipes without language assumptions', () => {
  const root = createValidProject('python');
  const rootFile = path.join(root, '.omp', 'AGENTS.md');
  writeFileSync(rootFile, `${readFileSync(rootFile, 'utf8')}\nRun \`make verify\`.\nRun \`just lint integration\`.\n`);
  write(root, 'Makefile', '.PHONY: verify\nverify:\n\t@echo verified\n');
  write(root, 'justfile', 'lint target:\n    echo linted {{target}}\n');
  const valid = run(validator, root, '--strict');
  assert.equal(valid.status, 0, `${valid.stdout}\n${valid.stderr}`);

  writeFileSync(rootFile, `${readFileSync(rootFile, 'utf8')}Run \`make vanished\`.\n`);
  const invalid = run(validator, root, '--strict');
  assert.equal(invalid.status, 1);
  assert.match(invalid.stdout, /Missing Make target referenced/);
});

test('does not mistake ordinary make or just prose for task-runner commands', () => {
  const root = createValidProject('python');
  const rootFile = path.join(root, '.omp', 'AGENTS.md');
  writeFileSync(
    rootFile,
    `${readFileSync(rootFile, 'utf8')}\nmake sure\njust do\nmake sure the phase gate stays green\njust use the cache for routine work\n`,
  );
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

test('checks mechanically explicit Make and Just commands that include positional arguments', () => {
  const root = createValidProject('python');
  const rootFile = path.join(root, '.omp', 'AGENTS.md');
  write(root, 'Makefile', 'test:\n\t@echo tested\n');
  write(root, 'justfile', 'lint target:\n    echo linted {{target}}\n');
  writeFileSync(
    rootFile,
    `${readFileSync(rootFile, 'utf8')}\nRun \`make test all\`.\nRun \`just missing integration\`.\n`,
  );
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Missing Make target referenced.*all/);
  assert.match(result.stdout, /Missing Just recipe referenced.*missing/);
});

test('checks package-manager test shortcuts without run', () => {
  const root = createValidProject('javascript');
  const rootFile = path.join(root, '.omp', 'AGENTS.md');
  writeFileSync(rootFile, `${readFileSync(rootFile, 'utf8')}Run pnpm test.\n`);
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Missing package script referenced.*test/);
});

test('requires delegation and lifecycle routing in the root map', () => {
  const root = createValidProject();
  const rootFile = path.join(root, '.omp', 'AGENTS.md');
  writeFileSync(
    rootFile,
    readFileSync(rootFile, 'utf8')
      .replace('`/intent-layer-omp:delegate-task`', '`removed-delegate-route`')
      .replace('`/intent-layer-omp:intent-layer-closeout`', '`removed-closeout-route`'),
  );
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /does not route required Intent Layer workflow: \/intent-layer-omp:delegate-task/);
  assert.match(result.stdout, /does not route required Intent Layer workflow: \/intent-layer-omp:intent-layer-closeout/);
});

test('rejects delegation mechanics in sticky rules', () => {
  const root = createValidProject();
  write(root, '.omp/RULES.md', '# Rules\n\n- Always use `/intent-layer-omp:delegate-task`.\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /contains delegation mechanics/);
});

test('state detection reports complete document ownership without claiming semantic truth', () => {
  const root = createValidProject();
  const result = run(detector, root);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /state: structured/);
  assert.match(result.stdout, /missing_spec_first_document_owners: 0/);
  assert.match(result.stdout, /spec_execution_sections: 0/);
  assert.match(result.stdout, /semantic_review_required: true/);
});

test('validator and detector both treat an empty OMP root as missing', () => {
  const root = createValidProject();
  write(root, '.omp/AGENTS.md', '   \n');

  const validation = run(validator, root);
  assert.equal(validation.status, 1);
  assert.match(validation.stdout, /Missing or empty `.omp\/AGENTS\.md` root context/);

  const state = run(detector, root);
  assert.equal(state.status, 0, state.stderr);
  assert.match(state.stdout, /state: partial/);
  assert.match(state.stdout, /has_omp_root: false/);
});

test('supports a non-default unified specification root', () => {
  const root = createValidProject();
  const source = readFileSync(path.join(root, 'docs', 'SPEC.md'), 'utf8');
  rmSync(path.join(root, 'docs', 'SPEC.md'));
  write(root, 'product/PRODUCT_SPEC.md', source);
  write(
    root,
    '.omp/intent-layer.json',
    JSON.stringify({
      documentProfile: 'full',
      specificationRoot: 'product/PRODUCT_SPEC.md',
    }),
  );
  const rootMap = path.join(root, '.omp', 'AGENTS.md');
  writeFileSync(rootMap, readFileSync(rootMap, 'utf8').replaceAll('docs/SPEC.md', 'product/PRODUCT_SPEC.md'));

  const result = run(validator, root, '--strict');
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /specification_root: product\/PRODUCT_SPEC\.md/);
  assert.match(result.stdout, /specification_profile: unified/);
  assert.match(result.stdout, /specification_files: 1/);
});

test('rejects unsafe, missing, and conflicting specification configuration', () => {
  const traversal = createValidProject();
  write(
    traversal,
    '.omp/intent-layer.json',
    JSON.stringify({ specificationRoot: '../outside.md' }),
  );
  const unsafe = run(validator, traversal, '--strict');
  assert.equal(unsafe.status, 1);
  assert.match(unsafe.stdout, /specificationRoot must be a repository-relative Markdown path/);

  const missing = createValidProject();
  write(
    missing,
    '.omp/intent-layer.json',
    JSON.stringify({ specificationRoot: 'docs/missing/SPEC.md' }),
  );
  const absent = run(validator, missing, '--strict');
  assert.equal(absent.status, 1);
  assert.match(absent.stdout, /Configured specificationRoot does not exist/);

  const conflict = createValidProject();
  write(
    conflict,
    '.omp/intent-layer.json',
    JSON.stringify({ profile: 'small', documentProfile: 'full' }),
  );
  const conflicting = run(validator, conflict, '--strict');
  assert.equal(conflicting.status, 1);
  assert.match(conflicting.stdout, /profile and documentProfile conflict/);

  const empty = createValidProject();
  write(empty, 'docs/SPEC.md', '');
  const emptyResult = run(validator, empty, '--strict');
  assert.equal(emptyResult.status, 1);
  assert.match(emptyResult.stdout, /Configured specificationRoot is empty/);
});

test('rejects unknown configuration keys', () => {
  const root = createValidProject();
  write(
    root,
    '.omp/intent-layer.json',
    JSON.stringify({ specificationroot: 'docs/SPEC.md' }),
  );
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /unknown key "specificationroot"/);
});

test('recognizes and reports a Kavash-compatible modular specification set', () => {
  const root = createValidModularProject();
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /document_profile: full/);
  assert.match(result.stdout, /specification_root: docs\/spec\/SPEC\.md/);
  assert.match(result.stdout, /specification_profile: modular/);
  assert.match(result.stdout, /specification_files: 4/);
  assert.match(result.stdout, /specification_files_checked: 4/);
  assert.match(result.stdout, /specification_integrity_scope: intent-layer-routing-only/);
  assert.match(result.stdout, /kavash_validation: not_run_by_intent_layer/);
  assert.doesNotMatch(result.stdout, /Comprehensive specification lacks targeted navigation index/);

  const state = run(detector, root);
  assert.equal(state.status, 0, state.stderr);
  assert.match(state.stdout, /has_canonical_specification: true/);
  assert.match(state.stdout, /specification_profile: modular/);
  assert.match(state.stdout, /specification_files: 4/);
});

test('ignores fenced modular marker examples and accepts closed registry headings', () => {
  const unified = createValidProject();
  const unifiedSpec = path.join(unified, 'docs', 'SPEC.md');
  writeFileSync(
    unifiedSpec,
    `${readFileSync(unifiedSpec, 'utf8')}\n\`\`\`markdown\n<!-- kavash-spec-profile: modular -->\n\`\`\`\n`,
  );
  const unifiedResult = run(validator, unified, '--strict');
  assert.equal(unifiedResult.status, 0, `${unifiedResult.stdout}\n${unifiedResult.stderr}`);
  assert.match(unifiedResult.stdout, /specification_profile: unified/);

  const modular = createValidModularProject();
  const manifest = path.join(modular, 'docs', 'spec', 'SPEC.md');
  writeFileSync(
    manifest,
    readFileSync(manifest, 'utf8').replace(
      '## Specification Module Registry',
      '## Specification Module Registry ##',
    ),
  );
  const modularResult = run(validator, modular, '--strict');
  assert.equal(modularResult.status, 0, `${modularResult.stdout}\n${modularResult.stderr}`);
  assert.match(modularResult.stdout, /specification_profile: modular/);
});

test('rejects modular metadata without the exact visible profile marker', () => {
  const root = createValidModularProject();
  const manifest = path.join(root, 'docs', 'spec', 'SPEC.md');
  writeFileSync(
    manifest,
    readFileSync(manifest, 'utf8').replace('<!-- kavash-spec-profile: modular -->\n\n', ''),
  );
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /declares the coordinated modular profile but lacks the exact/);
});

test('rejects a missing or unsafe declared modular module', () => {
  const missing = createValidModularProject();
  rmSync(path.join(missing, 'docs', 'spec', 'domains', 'readiness.md'));
  const missingResult = run(validator, missing, '--strict');
  assert.equal(missingResult.status, 1);
  assert.match(missingResult.stdout, /Declared modular specification file does not exist/);

  const unsafe = createValidModularProject();
  const manifest = path.join(unsafe, 'docs', 'spec', 'SPEC.md');
  writeFileSync(
    manifest,
    readFileSync(manifest, 'utf8').replace('`domains/readiness.md`', '`../outside.md`'),
  );
  const unsafeResult = run(validator, unsafe, '--strict');
  assert.equal(unsafeResult.status, 1);
  assert.match(unsafeResult.stdout, /Unsafe or non-Markdown modular specification path/);
});

test('protects every declared modular module from execution-status drift', () => {
  const root = createValidModularProject();
  const module = path.join(root, 'docs', 'spec', 'domains', 'readiness.md');
  writeFileSync(module, `${readFileSync(module, 'utf8')}\n## Current Execution Tracking\n\nDone.\n`);
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Approved specification contains execution-status section: docs\/spec\/domains\/readiness\.md/);
});

test('does not classify unrelated PRDs as approved specification files', () => {
  const root = createValidProject();
  write(root, 'notes/PRD.md', '# Evidence\n\n## Current Execution Tracking\n\nHistorical note.\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.doesNotMatch(result.stdout, /notes\/PRD\.md/);
});

test('requires full document ownership for a modular root', () => {
  const root = createValidModularProject();
  rmSync(path.join(root, 'docs', 'DECISIONS.md'));
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Spec-first full document profile is missing canonical owner: docs\/DECISIONS\.md/);
});

test('requires module plus exact locator in modular phase traceability', () => {
  const valid = createValidModularProject();
  write(
    valid,
    'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md',
    '# Phase 1\n\nSpecification module `readiness`, path `docs/spec/domains/readiness.md`, heading `Product behavior`, requirement `RDY-001`.\n\n## Acceptance\n\nReady.\n\n## Evidence\n\nPending.\n',
  );
  const validResult = run(validator, valid, '--strict');
  assert.equal(validResult.status, 0, `${validResult.stdout}\n${validResult.stderr}`);

  const invalid = createValidModularProject();
  write(
    invalid,
    'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md',
    '# Phase 1\n\nSpecification module `readiness`.\n\n## Acceptance\n\nReady.\n\n## Evidence\n\nPending.\n',
  );
  const invalidResult = run(validator, invalid, '--strict');
  assert.equal(invalidResult.status, 1);
  assert.match(invalidResult.stdout, /must cite a declared module ID or path plus an exact heading or requirement ID/);
});

test('documents profile-aware loading, amendments, optional indexes, and Kavash validation boundary', () => {
  const routing = readFileSync(path.join(skillRoot, 'references', 'specification-routing.md'), 'utf8');
  const templates = templateCatalog();
  const integrity = readFileSync(path.join(skillRoot, 'references', 'spec-integrity.md'), 'utf8');
  const surfaces = [
    readFileSync(path.join(repositoryRoot, 'README.md'), 'utf8'),
    readFileSync(path.join(skillRoot, 'SKILL.md'), 'utf8'),
    ...commandNames.map((name) => readFileSync(path.join(pluginRoot, 'commands', `${name}.md`), 'utf8')),
    readFileSync(path.join(pluginRoot, 'agents', 'intent-layer-builder.md'), 'utf8'),
  ].join('\n');

  assert.match(routing, /This specification profile is independent of Intent Layer's `full` or `small` document profile/);
  assert.match(routing, /root manifest is already the canonical module index/i);
  assert.match(routing, /Intent Layer's scripts parse only the modular routing subset/);
  assert.match(routing, /check_spec\.py/);
  assert.match(templates, /\| Task or topic \| Module ID \| Path \| Heading or requirement IDs \| Related owner \|/);
  assert.match(integrity, /same version and lifecycle state to every declared module/);
  assert.match(surfaces, /configured specification root/);
  assert.match(readTemplate('phase-checklist'), /modular module IDs\/paths \+ exact headings\/IDs/);
  assert.match(surfaces, /never (?:creates?|selects?|migrates?|splits?|combines?)[^\n]*specification/i);
});

test('all bundled Node scripts pass syntax checking', () => {
  for (const name of ['common.mjs', 'detect-state.mjs', 'analyze-structure.mjs', 'estimate-tokens.mjs', 'phase-plan-state.mjs', 'validate-context.mjs']) {
    const result = spawnSync(process.execPath, ['--check', path.join(skillRoot, 'scripts', name)], { encoding: 'utf8' });
    assert.equal(result.status, 0, `${name}\n${result.stdout}\n${result.stderr}`);
  }
});


test('validation fields reject duplicate, conflicting, and empty values without consuming the next line', () => {
  let valid = phasePlanFixture('PASS');
  valid = valid.replace('Validated plan digest: pending', `Validated plan digest: ${planDigest(valid)}`);
  assert.equal(phasePlanState(valid).implementationReady, true);
  for (const field of VALIDATION_FIELDS) {
    const line = valid.split('\n').find(line => line.startsWith(`${field}:`));
    for (const replacement of [line + '\n' + line, `${field}:`]) {
      const result = phasePlanState(valid.replace(line, replacement));
      assert.equal(result.implementationReady, false, field);
      assert.ok(result.fieldIssues.length > 0, field);
    }
  }
  const root = createValidProject();
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', valid.replace('Blocking findings: none', 'Blocking findings: none\nBlocking findings: unresolved security requirement'));
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Blocking findings: expected one field/);
});

test('planned targets may be absent while current evidence must exist and traversal remains invalid', () => {
  const root = createValidProject();
  const planned = phasePlanFixture().replace('| `src/lib.rs` symbol `READY` | `cargo test` |', '| `src/new-feature.rs` symbol `READY` | `cargo test` |').replace('- Target: `src/lib.rs`', '- Target: `src/new-feature.rs`');
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', planned);
  let result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', planned.replace('`src/lib.rs`', '`src/missing-current.rs`'));
  result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Stale backticked path.*missing-current/);
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', planned.replace('- Target: `src/new-feature.rs`', '- Target: `../../escape.rs`'));
  result = run(validator, root, '--strict');
  assert.match(result.stdout, /Unsafe planned path/);
  assert.equal(safePlannedPath(root, path.resolve(root, '..', 'escape.rs')), false);
});

test('approved source transitions preserve baseline evidence and completed phases use historical revisions', () => {
  const root = createValidProject();
  const git = (...args) => {
    const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', windowsHide: true });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  git('init', '-q');
  write(root, 'src/retired.rs', 'pub const OLD: bool = true;\n');
  git('add', '.');
  git('-c', 'user.name=Intent Layer Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'Record baseline fixture');
  const revision = git('rev-parse', 'HEAD');
  let plan = phasePlanFixture('PASS').replace('Canonical scope:', `Baseline revision: ${revision}\n\nCanonical scope:`)
    .replace('| `src/lib.rs` symbol `READY` | `cargo test` |', '| `src/new-feature.rs` symbol `READY` | `cargo test` |')
    .replace('- Target: `src/lib.rs`', '- Target: `src/new-feature.rs`');
  plan = plan.replace('Validated plan digest: pending', `Validated plan digest: ${planDigest(plan)}`);
  rmSync(path.join(root, 'src/lib.rs'));
  write(root, 'src/new-feature.rs', 'pub const READY: bool = true;\n');
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', plan);
  let result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(phasePlanState(plan).implementationReady, true);
  plan = withProof(plan).replace('Phase lifecycle: active', `Phase lifecycle: completed\n\nObserved proof: \`src/retired.rs\`. Historical command: \`npm run retired-gate\`.`);
  plan = plan.replace(/^Evidence revision:.*$/m, `Evidence revision: ${revision}`);
  rmSync(path.join(root, 'src/retired.rs'));
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', plan);
  result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const old = plan.replace('Delivery format: v3\nAffected closed deliveries: []\n', '');
  assert.equal(phasePlanState(sealCompleted(old.replace(planDigest(plan), planDigest(old)))).archiveConsistent, true);
  assert.equal(phasePlanState(plan).implementationReady, false);
  // Existence today must not pass as proof of existence in the recorded revision.
  write(root, 'src/not-in-history.rs', '// created later\n');
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', plan.replace('Observed proof: `src/retired.rs`', 'Observed proof: `src/not-in-history.rs`'));
  result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Stale backticked path.*not-in-history/);
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', plan.replace(`Evidence revision: ${revision}`, 'Evidence revision: unavailable (uncommitted snapshot)'));
  result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout);
  assert.match(result.stdout, /REVIEW: Historical evidence revision unavailable/);
  assert.equal(phaseReferenceState('Phase lifecycle: completed\nEvidence revision: abcdef123').completed, false, 'Incidental lifecycle text must not disable current checks');
});

test('scoped package, workspace, Cargo, Make and Just commands use their actual owners', () => {
  const root = createValidProject('javascript');
  write(root, 'packages/api/package.json', '{"name":"@test/api","scripts":{"verify-api":"node --version"}}');
  write(root, 'packages/api/Cargo.toml', '[package]\nname="api"\nversion="0.1.0"\n');
  write(root, 'packages/api/Makefile', 'verify-api:\n\t@echo ok\n');
  write(root, 'packages/api/justfile', 'verify-api:\n  echo ok\n');
  const commands = [
    'cd packages/api && npm run verify-api', 'npm --prefix packages/api run verify-api',
    'pnpm -C packages/api run verify-api', 'yarn --cwd packages/api run verify-api',
    'bun --cwd packages/api run verify-api', 'npm run verify-api --workspace @test/api',
    'pnpm --filter @test/api run verify-api', 'cargo test --manifest-path packages/api/Cargo.toml',
    'make -C packages/api verify-api', 'make -f Makefile -C packages/api verify-api',
    'just --justfile packages/api/justfile verify-api', 'bun test', 'npm run check -- --prefix ignored-script-argument',
  ];
  const audit = inspectCommands(root, commands.map(command => ({ file: 'test.md', command })), [path.join(root, 'packages/api/package.json')]);
  assert.deepEqual(audit, { errors: [], unverified: [] });
  write(root, 'docs/PROGRESS.md', '# Progress\nCurrent focus: command validation\n' + commands.map(command => `Run \`${command}\`.`).join('\n') + '\n```sh\ncd packages/api\nnpm run verify-api\n```\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const missing = inspectCommands(root, ['npm --prefix packages/api run missing', 'cargo test --manifest-path absent/Cargo.toml', 'make -C packages/api missing', 'just --justfile packages/api/justfile missing'].map(command => ({ file: 'test.md', command })));
  assert.equal(missing.errors.length, 4);
  const unsupported = inspectCommands(root, ['npm --workspaces run unavailable', 'pnpm --filter "api*" run unavailable', 'npm -w @test/api -w other run unavailable', 'npm run verify-api && echo done'].map(command => ({ file: 'test.md', command })));
  assert.equal(unsupported.errors.length, 0);
  assert.equal(unsupported.unverified.length, 4);
});

test('required sticky, progress, checkpoint and rules surfaces reject empty files and malformed state', () => {
  const root = createValidProject();
  for (const owner of ['.omp/RULES.md', 'docs/PROGRESS.md', 'docs/CURRENT_TASK.md', 'docs/RULES.md']) {
    const original = readFileSync(path.join(root, owner), 'utf8');
    write(root, owner, '  \n');
    const result = run(validator, root, '--strict');
    assert.equal(result.status, 1, owner);
    assert.match(result.stdout, /Missing, unreadable, or empty required surface/);
    const state = run(detector, root);
    assert.match(state.stdout, /needs-review/);
    write(root, owner, original);
  }
  for (const checkpoint of ['# Current Task\nStatus: banana', '# Current Task\nStatus: active\nGoal: implement', '# Current Task\nStatus: idle\nStatus: active']) {
    write(root, 'docs/CURRENT_TASK.md', checkpoint);
    assert.equal(run(validator, root, '--strict').status, 1);
  }
  write(root, 'docs/CURRENT_TASK.md', checkpointFields.map(field => `${field}: ${field === 'Status' ? 'active' : 'none'}`).join('\n'));
  assert.equal(run(validator, root, '--strict').status, 0);
});

test('ordinary sticky scopes coexist and disabled regular rules do not shadow them', () => {
  const root = createValidProject();
  const agentDirectory = path.join(root, 'test-profile');
  write(agentDirectory, 'RULES.md', '# User sticky\n');
  const inspect = () => ompRuleShadowing(root, { activeAgent: { directory: agentDirectory, source: 'test' } }).findings;
  assert.deepEqual(inspect(), []);
  write(root, '.omp/rules/RULES@project.mdc', '---\nenabled: false\n---\n# Disabled\n');
  assert.deepEqual(inspect(), []);
  write(root, '.omp/rules/RULES@project.mdc', '---\nenabled: true\n---\n# Enabled\n');
  assert.equal(inspect().length, 1);
  write(agentDirectory, 'rules/RULES.md', '# Collides with user sticky only\n');
  assert.equal(inspect().length, 2);
});

test('provider-managed root guidance requires explicit routing and still contributes raw context weight', () => {
  const root = createValidProject();
  write(root, 'AGENTS.md', '<!-- gortex:communities:start -->\nProvider guidance\n<!-- gortex:communities:end -->\n');
  let result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /provider-managed|managed guidance/);
  const map = readFileSync(path.join(root, '.omp/AGENTS.md'), 'utf8');
  write(root, '.omp/AGENTS.md', map + '\nFor graph work read the provider-managed block in standalone `AGENTS.md`.\n');
  result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout);
  write(root, 'AGENTS.md', '<!-- gortex:communities:start -->\n' + 'Guidance '.repeat(2500) + '\n<!-- gortex:communities:end -->\n');
  result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout);
  assert.equal(outputField(result.stdout, 'warnings'), '0');
  assert.equal(outputField(result.stdout, 'budget_advisories'), '1');
  assert.match(result.stdout, /ADVISORY: AGENTS\.md uses an estimated \d+ tokens \(\d+ over the suggested budget of 4000\)/);
});

test('workflow context is bounded, research has no adoption gate, and amendment has a bundled fallback', () => {
  const skill = readFileSync(path.join(skillRoot, 'SKILL.md'), 'utf8');
  assert.ok(skill.length / 4 < 2000, 'Router should fit a small initial context budget');
  for (const name of commandNames) {
    const command = readFileSync(path.join(pluginRoot, 'commands', `${name}.md`), 'utf8');
    assert.match(command, /load only reference sections needed for the current step/);
    assert.ok((skill.length + command.length) / 4 < 5000, name);
  }
  const research = readFileSync(path.join(pluginRoot, 'commands', 'intent-layer-research.md'), 'utf8');
  assert.match(research, /Do not run adoption validation or create missing Intent Layer owners/);
  const amend = readFileSync(path.join(pluginRoot, 'commands', 'intent-layer-amend.md'), 'utf8');
  assert.match(amend, /Before requesting approval, resolve.*workflow and confirm it is available/);
  assert.match(amend, /If none is selected, use the bundled/);
  assert.match(amend, /authorize <selected workflow>/);
  assert.match(amend, /do not install tools or silently substitute a workflow after approval/);
  const delegate = readProcedure('delegation');
  const shared = fencedBlockContaining(delegate, '# Goal');
  assert.doesNotMatch(shared, /# Traceability|requirement rows/);
  const individual = fencedBlockContaining(delegate, '# Target');
  assert.match(individual, /only this task's requirement rows/);
});


test('review A1: fenced spec tracking headings stay examples while visible tracking fails', () => {
  for (const create of [createValidProject, createValidModularProject]) {
    const root = create();
    const owner = create === createValidProject ? 'docs/SPEC.md' : 'docs/spec/domains/readiness.md';
    const original = readFileSync(path.join(root, owner), 'utf8');
    write(root, owner, original + '\n```text\n## Current Execution Tracking\n```\n');
    assert.equal(run(validator, root, '--strict').status, 0);
    assert.match(run(detector, root).stdout, /spec_execution_sections: 0/);
    write(root, owner, original + '\n## Current Execution Tracking\n');
    assert.equal(run(validator, root, '--strict').status, 1);
    assert.match(run(detector, root).stdout, /spec_execution_sections: 1/);
  }
});

test('review A2: fenced status examples agree across detector and validator', () => {
  const root = createValidProject();
  for (const owner of ['docs/SESSION_START.md', '.omp/AGENTS.md', '.omp/RULES.md']) {
    const original = readFileSync(path.join(root, owner), 'utf8');
    write(root, owner, original + '\n~~~text\nCurrent phase: 3\n~~~\n');
    assert.equal(run(validator, root, '--strict').status, 0, owner);
    assert.match(run(detector, root).stdout, /changing_status_in_stable_surfaces: 0/);
    write(root, owner, original + '\nCurrent phase: 3\n');
    assert.equal(run(validator, root, '--strict').status, 1, owner);
    assert.doesNotMatch(run(detector, root).stdout, /changing_status_in_stable_surfaces: 0/);
    write(root, owner, original);
  }
});

test('review A3: reference definitions and explicit missing references are inspected', () => {
  const root = createValidProject();
  const owner = 'docs/DECISIONS.md';
  write(root, owner, '# Decisions\n\n[Guide][guide]\n[guide]: SPEC.md "title"\n[unused]: absent.md\n');
  let result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Broken relative Markdown link.*absent.md/);
  write(root, owner, '# Decisions\n\n[Guide][missing]\n');
  result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Undefined Markdown reference.*missing/);
  write(root, owner, '# Decisions\n\n[Guide][ guide ]\n[guide][]\n[guide]\n[guide]: <SPEC.md> "title"\n[guide]: ignored-later-definition.md\n\n```text\n[fake]: absent.md\n[x][missing]\n```\nInline example: `[x][not-a-link]`.\n');
  result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout);
});

test('review A4: unquoted command cues containing prose do not invent make targets', () => {
  const root = createValidProject('python');
  write(root, 'Makefile', 'verify:\n\t@echo ok\n');
  write(root, 'justfile', 'verify:\n    echo ok\n');
  const original = readFileSync(path.join(root, '.omp/AGENTS.md'), 'utf8');
  write(root, '.omp/AGENTS.md', original + '\nRun make after each release.\nUse just when needed.\nRun make verify after each release.\n');
  let result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout);
  write(root, '.omp/AGENTS.md', original + '\nRun make missing.\nRun `make verify missing`.\n');
  result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Missing Make target.*missing/);
});

test('review A5: Kavash registry keeps its exact unnumbered heading contract', () => {
  const root = createValidModularProject();
  const spec = readFileSync(path.join(root, 'docs/spec/SPEC.md'), 'utf8');
  write(root, 'docs/spec/SPEC.md', spec.replace('## Specification Module Registry', '## 2. Specification Module Registry'));
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /missing the H2 "Specification Module Registry"/);
});

test('review A6: all GNU make default filenames identify package boundaries', () => {
  const root = createValidProject('python');
  for (const [index, name] of ['Makefile', 'makefile', 'GNUmakefile'].entries()) {
    write(root, `packages/make${index}/${name}`, 'verify:\n\t@echo ok\n');
  }
  const result = run(analyzer, root, '3');
  assert.equal(result.status, 0, result.stderr);
  for (let index = 0; index < 3; index++) assert.match(result.stdout, new RegExp(`packages/make${index}[^\\n]*package-boundary`));
});

test('review B1: standard Unix filesystem roots are not confused with slash commands', () => {
  const root = createValidProject();
  const original = readFileSync(path.join(root, '.omp/AGENTS.md'), 'utf8');
  for (const reference of ['/usr/bin/env', '/etc', '/srv/config/app.conf']) {
    write(root, '.omp/AGENTS.md', original + `\nRead \`${reference}\`.\n`);
    const result = run(validator, root, '--strict');
    assert.equal(result.status, 1, reference);
    assert.match(result.stdout, /Hardcoded absolute path/, reference);
  }
  write(root, '.omp/AGENTS.md', original + '\nUse `/compact`, `/intent-layer-omp:intent-layer-research`, and `https://example.invalid/usr/guide`.\n');
  assert.equal(run(validator, root, '--strict').status, 0);
});

test('review B2: project agent frontmatter alone is not an executable role instruction', () => {
  const root = createValidProject();
  const metadata = '---\nname: helper\ndescription: A bounded helper.\n---\n';
  write(root, '.omp/agents/helper.md', metadata + '  \n');
  let result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /agent.*body|agent.*instructions/i);
  write(root, '.omp/agents/helper.md', metadata + 'Inspect only the assigned files and report evidence.\n');
  result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout);
});


test('review A3: reference indirection preserves absent planned targets and protects active links', () => {
  const root = createValidProject();
  const planned = phasePlanFixture().replace('| `src/lib.rs` symbol `READY` | `cargo test` |', '| [New target][new] | `cargo test` |').replace('- Target: `src/lib.rs` symbol `READY`', '- Target: [New target][new]');
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', planned + '\n[new]: ../src/not-created-yet.rs\n');
  let result = run(validator, root, '--strict');
  assert.equal(result.status, 0, result.stdout);
  write(root, 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md', planned + '\n[new]: ../src/not-created-yet.rs\n\nCurrent fact: [target][new].\n');
  result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Broken relative Markdown link.*not-created-yet/);
});

test('review C1: entry workflows reuse injected roots and keep stale-context fallbacks', () => {
  for (const file of [path.join(pluginRoot, 'agents/intent-layer-builder.md'), path.join(skillRoot, 'references/delegation-workflow.md')]) {
    const child = readFileSync(file, 'utf8');
    assert.match(child, /current contents are visible/);
    assert.match(child, /READY_FOR_VERIFICATION/);
  }
  const files = [
    path.join(skillRoot, 'references/delegation-procedure.md'), path.join(skillRoot, 'references/closeout-procedure.md'),
    ...['intent-layer-implement', 'intent-layer-recover'].map(name => path.join(pluginRoot, 'commands', `${name}.md`))];
  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    assert.match(content, /injected/, file);
    assert.match(content, /absent|missing/, file);
    assert.match(content, /changed|fresh/, file);
    assert.match(content, /ancestor.*lineage|nearest applicable local|nearest local|local nodes/, file);
  }
});

function pinnedPlan(root, file, content) {
  const full = path.resolve(root, file);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, content);
  const basis = run(phaseState, full, '--repository', root, '--print-basis');
  assert.equal(basis.status, 0, basis.stderr);
  return content.replace('Revalidation triggers:', basis.stdout.trim() + '\nRevalidation triggers:');
}

function sealCompleted(plan) {
  return plan.replace('Archive seal: pending', 'Archive seal: ' + archiveSeal(plan));
}

function withProof(plan) {
  return plan.replace('Integrated spec impact: pending', 'Integrated spec impact: NO_AMENDMENT').replace('Applied amendment: pending', 'Applied amendment: none').replace('- [ ] Implementation complete.', '- [x] Implementation complete.')
    .replace('- [ ] EXIT-1:', '- [x] EXIT-1:')
    .replace('- Evidence: pending', '- Evidence: readiness observed')
    .replace('| initially empty | | | | | |', ['REQ-1', 'EXIT-1'].map(id =>
      `| ${id} | READY observed | PASS: cargo test passed | PASS: readiness displayed | PASS | 2026-11-18 |`).join('\n'));
}

function withProofBasis(root, file, plan, { paths = ['src/lib.rs'], deleted = [] } = {}) {
  const prepared = plan.replace(/^Tested inputs:.*\n|^Tested input digest:.*\n|^Proof basis:.*\n/gm, '')
    .replace('Archive seal: pending', 'Tested inputs: ' + JSON.stringify({ paths, deleted }) + '\nArchive seal: pending');
  write(root, file, prepared);
  const result = run(phaseState, file, '--repository', root, '--print-proof-basis');
  assert.equal(result.status, 0, result.stderr);
  return prepared.replace('Archive seal: pending', result.stdout.trim() + '\nArchive seal: pending');
}

function passingPlan(draft) {
  return draft.replace('Status: NOT_VALIDATED', 'Status: PASS')
    .replace('Validated plan digest: pending', `Validated plan digest: ${planDigest(draft)}`);
}

test('closed delivery IDs reject implementation while an independently validated follow-up can proceed', () => {
  for (const origins of [[5, 6, 7], [2, 4, 9], [31]]) {
    const root = createValidProject();
    const history = new Map();
    for (const id of origins) {
      const file = `docs/phases/PHASE${id}.md`;
      const draft = phasePlanFixture().replace('Delivery format: v3\nAffected closed deliveries: []\n', '').replace('Phase 1:', `Phase ${id}:`);
      const closed = sealCompleted(withProof(passingPlan(draft)).replace('Phase lifecycle: active', 'Phase lifecycle: completed'));
      write(root, file, closed);
      history.set(file, closed);
      assert.equal(run(phaseState, file, '--repository', root, '--check').status, 1);
      assert.equal(run(phaseState, file, '--repository', root, '--archive', '--check').status, 0);
    }
    const future = origins.at(-1) + 1;
    const roadmap = `# Roadmap\n\nPhase ${future}: deliver the already promised scope.\n`;
    write(root, 'docs/ROADMAP.md', roadmap);
    const file = 'docs/phases/CHANGE-export-format.md';
    const draft = phasePlanFixture().replace('Phase 1: Readiness', 'CHANGE-export-format')
      .replace('Canonical scope:', `Affected origins: ${origins.join(', ')}\n\nCanonical scope:`);
    write(root, file, draft);
    assert.equal(run(phaseState, file, '--repository', root, '--check').status, 1);
    write(root, file, pinnedPlan(root, file, passingPlan(draft)));
    assert.equal(run(phaseState, file, '--repository', root, '--check').status, 0);
    for (const [archive, bytes] of history) assert.equal(readFileSync(path.join(root, archive), 'utf8'), bytes);
    assert.equal(readFileSync(path.join(root, 'docs/ROADMAP.md'), 'utf8'), roadmap);
  }
});

test('custom delivery paths require active lifecycle, full matrix, and real row-specific canonical locations', () => {
  const root = createValidModularProject();
  const file = 'custom/change.md';
  // The traceability module assigns RDY-001 to this phase, so the plan carries its row.
  const draft = phasePlanFixture().replace('Scope source: heading `Product behavior`', 'Scope source: delivery#phase-1-readiness').replace('`docs/SPEC.md` heading `Product behavior` | docs/SPEC.md#product-behavior', 'readiness#product-behavior | readiness#product-behavior')
    .replace('Scope rows: REQ-1', 'Scope rows: REQ-1, RDY-001').replace('- Requirement rows: REQ-1', '- Requirement rows: REQ-1, RDY-001')
    .replace(/^(\| REQ-1 \|.+)$/m, '$1\n| RDY-001 | readiness#RDY-001 | readiness#product-behavior | `src/lib.rs` symbol `READY` | `src/lib.rs` symbol `READY` | `cargo test` | WP-1 |');
  write(root, file, draft);
  const pinned = pinnedPlan(root, file, passingPlan(draft)).match(/^Canonical section hashes: .+$/m)[0];
  const check = plan => {
    write(root, file, passingPlan(plan).replace('Revalidation triggers:', pinned + '\nRevalidation triggers:'));
    return run(phaseState, file, '--repository', root, '--check');
  };
  assert.equal(check(draft).status, 0);
  for (const broken of [draft.replace('readiness#product-behavior | readiness', 'delivery#product-behavior | readiness'),
    draft.replace('| readiness#product-behavior | `src', '| readiness#invented | `src'),
    draft.replace('Phase lifecycle: active', 'Phase lifecycle: pending'),
    draft.replace('Phase lifecycle: active', 'Phase lifecycle: active\nPhase lifecycle: completed'),
    draft.replace(/## 3\.[\s\S]*?(?=## 5\.)/, ''), draft.replace('- Requirement rows: REQ-1', '- Requirement rows: WRONG')]) {
    assert.equal(check(broken).status, 1, broken);
  }
});

test('owner preflight blocks canonical and delivery aliases before writes, including hard links', () => {
  const root = createValidModularProject();
  const cfg = '.omp/intent-layer.json';
  const original = JSON.parse(readFileSync(path.join(root, cfg)));
  const canonical = 'docs/spec/domains/readiness.md';
  const source = readFileSync(path.join(root, canonical));
  for (const dest of [canonical, 'docs/PROGRESS.md', '.omp/AGENTS.md']) {
    write(root, cfg, JSON.stringify({ ...original, documentEquivalents: { 'docs/CURRENT_TASK.md': dest } }));
    assert.equal(run(validator, root, '--owners-only').status, 1, dest);
  }
  write(root, cfg, JSON.stringify(original));
  linkSync(path.join(root, '.omp/AGENTS.md'), path.join(root, 'CLAUDE.md'));
  assert.equal(run(validator, root, '--owners-only').status, 0);
  const alias = 'docs/checklist-alias.md';
  linkSync(path.join(root, canonical), path.join(root, alias));
  assert.equal(run(validator, root, '--owners-only', '--checklist=' + alias).status, 1);
  assert.deepEqual(readFileSync(path.join(root, canonical)), source);
});

test('fenced literal whitespace participates in the digest while transport newlines normalize', () => {
  const original = '## Plan\n\n```text\nsample  \n\n\nliteral\n```\n';
  assert.notEqual(planDigest(original), planDigest(original.replace('sample  ', 'sample')));
  assert.notEqual(planDigest(original), planDigest(original.replace('\n\n\n', '\n\n')));
  assert.equal(planDigest(original), planDigest(original.replaceAll('\n', '\r\n')));
});

test('unmarked independent OMP rules have a source cost and retain their native sticky policy', () => {
  const root = createValidProject();
  write(root, '.omp/rules/format.md', '---\nalwaysApply: true\n---\nPreserve the project formatting convention.\n');
  const valid = run(validator, root, '--strict');
  assert.equal(valid.status, 0, valid.stdout);
  assert.ok(Number(outputField(valid.stdout, 'external_rule_source_tokens')) > 0);
  write(root, 'AGENTS.md', '# Compatibility context\nUse the local graph for callers.\n');
  write(root, 'CLAUDE.md', 'Consult the existing project code graph when tracing callers.\n');
  const shadowed = run(validator, root, '--strict');
  assert.match(shadowed.stdout, /shadows standalone AGENTS/);
  assert.match(shadowed.stdout, /other_root_context_candidates: CLAUDE.md/);
  const rootFile = path.join(root, '.omp/AGENTS.md');
  writeFileSync(rootFile, readFileSync(rootFile, 'utf8') + '\nFor graph searches read standalone AGENTS.md.\n');
  write(root, 'AGENTS.md', 'Use the graph for callers. Use Hindsight for durable memory.\n');
  assert.match(run(validator, root, '--strict').stdout, /explicit memory route/);
});

test('scoped proof compares contents, honors nested repository paths, and detects untracked inputs', () => {
  const root = createValidProject();
  const git = (...args) => {
    const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  git('init', '-q');
  write(root, 'component/code.txt', 'tested\n');
  git('add', 'component');
  git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'tested');
  const revision = git('rev-parse', 'HEAD');
  const component = path.join(root, 'component');
  assert.equal(revisionContains(component, revision, path.join(component, 'code.txt')), true);
  assert.equal(matchesTestedSnapshot(component, revision, ['code.txt']), true);
  git('update-index', '--assume-unchanged', 'component/code.txt');
  write(root, 'component/code.txt', 'hidden change\n');
  assert.equal(matchesTestedSnapshot(component, revision, ['code.txt']), false);
  git('update-index', '--no-assume-unchanged', 'component/code.txt');
  write(root, 'component/code.txt', 'changed\n');
  assert.equal(matchesTestedSnapshot(component, revision, ['code.txt']), false);
  write(root, 'component/code.txt', 'tested\n');
  write(root, 'component/new.txt', 'untracked\n');
  assert.equal(matchesTestedSnapshot(component, revision, ['code.txt', 'new.txt']), false);
  assert.equal(matchesTestedSnapshot(component, revision, ['../component/code.txt', '../docs']), false);
});

test('relative and same-file fragments resolve against real headings including duplicate slugs', () => {
  const root = createValidProject();
  write(root, 'docs/DECISIONS.md', '# Decisions\n\n## Choice\n\n## Choice\n\n[Second](#choice-1) [Spec](SPEC.md#product-behavior)\n');
  assert.equal(run(validator, root, '--strict').status, 0);
  write(root, 'docs/DECISIONS.md', '# Decisions\n\n[Missing](#choice-2)\n');
  assert.match(run(validator, root, '--strict').stdout, /Broken Markdown fragment/);
});

test('a phase can close only with proof for each work package, matrix row and mandatory gate', () => {
  const root = createValidProject();
  const file = 'docs/phases/CHANGE-proof.md';
  write(root, file, phasePlanFixture());
  const active = pinnedPlan(root, file, passingPlan(phasePlanFixture()));
  const proved = withProofBasis(root, file, withProof(active));
  for (const content of [active, proved.replace('- [x] Implementation', '- [ ] Implementation'),
    proved.replace('- Evidence: readiness observed', '- Evidence: pending'),
    proved.replace('- Evidence: readiness observed', '- Evidence: different unverified observation'),
    proved.replace('| EXIT-1 | READY', '| OTHER | READY'),
    proved.replace('| PASS: cargo test passed |', '| N/A |'), proved.replace('| PASS |', '| FAIL |'),
    proved.replace('PASS: cargo test passed | PASS: readiness displayed', 'N/A - manual only | N/A - automated only'),
    proved.replace('| PASS | 2026-11-18', '| PASS | 2026-02-31'),
    proved + '\n## Exit criteria\n- [ ] EXIT-2: Export observed.\n',
    proved + '\n## Completion evidence\nAdditional unverified claims.\n']) {
    write(root, file, content);
    assert.equal(run(phaseState, file, '--repository', root, '--closeout').status, 1);
    const archived = content.replace('Phase lifecycle: active', 'Phase lifecycle: completed');
    write(root, file, archived);
    assert.equal(run(phaseState, file, '--archive', '--check', '--repository', root).status, 1);
    assert.equal(readFileSync(path.join(root, file), 'utf8'), archived);
  }
  write(root, file, proved);
  assert.equal(run(phaseState, file, '--repository', root, '--closeout').status, 0);
  write(root, file, sealCompleted(proved.replace('Phase lifecycle: active', 'Phase lifecycle: completed')));
  assert.equal(run(phaseState, file, '--archive', '--check', '--repository', root).status, 0);
});

test('section pins cover nested content and closure while ignoring sibling sections', () => {
  const root = createValidProject();
  const file = 'docs/phases/CHANGE-sections.md';
  const spec = '# Rules\nStatus: approved\n\n## Product behavior\nREQ-1: export.\n### Detail\n```txt\nkeep bytes\n```\n## Closure\nKeep old exports readable.\n## Elsewhere\nOne.\n';
  write(root, 'docs/SPEC.md', spec);
  const draft = phasePlanFixture().replace('docs/SPEC.md#product-behavior |', 'docs/SPEC.md#closure |');
  write(root, file, draft);
  const pinned = pinnedPlan(root, file, passingPlan(draft));
  write(root, file, pinned);
  const check = () => run(phaseState, file, '--repository', root, '--check');
  assert.equal(check().status, 0);
  write(root, 'docs/SPEC.md', spec.replace('One.', 'Two.').replaceAll('\n', '\r\n'));
  assert.equal(check().status, 0);
  for (const [old, revised, scope] of [['keep bytes', 'change bytes', 'product-behavior'], ['Keep old exports readable.', 'Retire old exports.', 'closure']]) {
    write(root, 'docs/SPEC.md', spec.replace(old, revised));
    const gate = check();
    assert.equal(gate.status, 1);
    assert.ok(gate.stdout.includes(`docs/SPEC.md#${scope} (review rows REQ-1`));
  }
  write(root, file, passingPlan(draft));
  assert.equal(check().status, 1, 'Legacy open plans require formal revalidation');
});

test('snapshot proof distinguishes ordinary tested paths from intentional removals', () => {
  const root = createValidProject();
  const git = (...args) => {
    const r = spawnSync('git', ['-C', root, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git('init', '-q');
  write(root, 'obsolete name.txt', 'old\n');
  git('add', '.');
  git('commit', '-qm', 'before');
  const baseline = git('rev-parse', 'HEAD');
  git('rm', 'obsolete name.txt');
  git('commit', '-qm', 'after');
  const revision = git('rev-parse', 'HEAD');
  const cli = (...args) => run(path.join(skillRoot, 'scripts/context-freshness.mjs'), root, revision, ...args).status;
  assert.equal(cli('missing.txt'), 1);
  assert.equal(cli('.'), 0);
  assert.equal(cli('src/lib.rs', 'missing.txt'), 1);
  assert.equal(cli('obsolete name.txt'), 1);
  assert.equal(cli('src/lib.rs', '--baseline', baseline, '--deleted', 'obsolete name.txt'), 0);
  assert.equal(cli('--baseline', baseline, '--deleted', 'typo.txt'), 1);
  assert.equal(cli('--deleted', 'obsolete name.txt'), 2);
  write(root, 'obsolete name.txt', 'returned\n');
  assert.equal(cli('--baseline', baseline, '--deleted', 'obsolete name.txt'), 1);
});

test('canonical ID definitions survive prose, nested and traceability references', () => {
  const root = createValidProject();
  write(root, 'docs/SPEC.md', '# Spec\nStatus: approved\n## Product behavior\n**FR-1:** Export readiness.\n### Detail\nThe caller follows FR-1.\n## Display\nFR-2: Display the result of FR-1.\n## Traceability\n| Requirement | Module | Verification |\n|---|---|---|\n| FR-1 | export | smoke |\n');
  const file = 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md';
  for (const source of ['docs/SPEC.md#FR-1', 'docs/SPEC.md FR-1', 'docs/SPEC.md heading `Product behavior` FR-1']) {
    const draft = phasePlanFixture().replace('`docs/SPEC.md` heading `Product behavior` |', source + ' |');
    write(root, file, draft);
    write(root, file, pinnedPlan(root, file, passingPlan(draft)));
    const checked = run(phaseState, file, '--repository', root, '--check');
    assert.equal(checked.status, 0, checked.stdout + checked.stderr);
  }
  const matrix = source => `| LOCAL | ${source} | none - self-contained | src/lib.rs | src/lib.rs | smoke | WP-1 |`;
  const spec = resolveSpecification(root);
  assert.match(canonicalRowIssues(matrix('docs/SPEC.md heading `Display` FR-1'), root, path.join(root, file), spec, new Map()).join('\n'), /Unresolved/);
  write(root, 'docs/SPEC.md', '# Spec\n## Product behavior\nSee ONLY-1 for prior rationale.\n');
  assert.match(canonicalRowIssues(matrix('docs/SPEC.md#ONLY-1'), root, path.join(root, file), resolveSpecification(root), new Map()).join('\n'), /Unresolved/);
  assert.deepEqual(canonicalRowIssues(matrix('docs/SPEC.md heading `Product behavior` ONLY-1'), root, path.join(root, file), resolveSpecification(root), new Map()), []);
});

test('canonical ID tables and explicit anchors resolve without treating references as definitions', () => {
  const root = createValidProject();
  const matrix = source => `| LOCAL | ${source} | none - self-contained | src/lib.rs | src/lib.rs | smoke | WP-1 |`;
  for (const body of ['| ID | Statement |\n|---|---|\n| FR-1 | Export readiness. |', '<a id="FR-1"></a>\nExport readiness.', '### FR-1: Export\nReadiness.']) {
    write(root, 'docs/SPEC.md', '# Spec\n## Product behavior\n' + body + '\n## Callers\nSee FR-1.\n');
    assert.deepEqual(canonicalRowIssues(matrix('docs/SPEC.md#FR-1'), root, path.join(root, 'docs/check.md'), resolveSpecification(root), new Map()), [], body);
  }
});

test('canonical ownership is unique by resolved ID while different constraints may share a heading', () => {
  const root = createValidProject();
  write(root, 'docs/SPEC.md', '# Spec\n## Product behavior\nFR-1: Export readiness.\n');
  const rows = (first, second) => `| FIRST | ${first} | none - self-contained | src/lib.rs | src/lib.rs | smoke | WP-1 |\n| SECOND | ${second} | none - self-contained | src/lib.rs | src/lib.rs | smoke | WP-2 |`;
  const spec = resolveSpecification(root);
  assert.match(canonicalRowIssues(rows('docs/SPEC.md#FR-1', 'docs/SPEC.md heading `Product behavior` FR-1'), root, path.join(root, 'docs/check.md'), spec, new Map()).join('\n'), /Duplicate canonical requirement ownership/);
  assert.deepEqual(canonicalRowIssues(rows('docs/SPEC.md#product-behavior', 'docs/SPEC.md heading `Product behavior`'), root, path.join(root, 'docs/check.md'), spec, new Map()), []);
  assert.deepEqual(canonicalRowIssues(rows('docs/SPEC.md#FR-1', 'docs/SPEC.md#product-behavior'), root, path.join(root, 'docs/check.md'), spec, new Map()), []);
});

test('closeout checks obligations outside packages and ignores suspended or literal examples', () => {
  const root = createValidProject();
  const file = 'docs/phases/CHANGE-obligations.md';
  const draft = phasePlanFixture().replace('## Exit criteria', '## Cross-cutting obligations\n- [ ] Authorization review passes.\n\n## Exit criteria');
  write(root, file, draft);
  const pinned = pinnedPlan(root, file, passingPlan(draft));
  write(root, file, withProof(pinned));
  const blocked = run(phaseState, file, '--repository', root, '--closeout');
  assert.equal(blocked.status, 1);
  assert.match(blocked.stdout, /Unchecked mandatory checklist item.*Authorization review/);
  const proved = withProofBasis(root, file, withProof(pinned).replace('- [ ] Authorization', '- [x] Authorization'));
  const suspended = proved + '\n### Suspended execution\n```text\nStatus: active\n- [ ] This belongs to a suspended task.\n```\n';
  assert.equal(planDigest(proved), planDigest(suspended));
  write(root, file, suspended);
  assert.equal(run(phaseState, file, '--repository', root, '--closeout').status, 0);
});

test('a new assignment, draft lifecycle, or omitted scope row blocks the active phase', () => {
  const root = createValidProject();
  const file = 'delivery/export.md';
  const source = '# Spec\nStatus: approved\n## Phase 5\nAssigned requirements: REQ-1\n## Product behavior\nREQ-1: Observe readiness.\n## Consumer\nREQ-2: Read readiness.\n';
  write(root, 'docs/SPEC.md', source);
  const draft = phasePlanFixture().replace('# Phase 1:', '# Phase 5:').replace('Scope source: heading `Product behavior`', 'Scope source: docs/SPEC.md#phase-5')
    .replace('heading `Product behavior` |', 'REQ-1 |');
  write(root, file, draft);
  write(root, file, pinnedPlan(root, file, passingPlan(draft)));
  const check = () => run(phaseState, file, '--repository', root, '--check');
  assert.equal(check().status, 0);
  for (const changed of [source.replace('approved', 'Discovery draft'), source.replace('Assigned requirements: REQ-1', 'Assigned requirements: REQ-1, REQ-2')]) {
    write(root, 'docs/SPEC.md', changed);
    assert.equal(check().status, 1);
  }
  write(root, 'docs/SPEC.md', source);
  write(root, file, passingPlan(draft.replace('Scope rows: REQ-1', 'Scope rows: REQ-1, REQ-2')));
  assert.match(check().stdout, /Scope rows from the approved assignment/);
  const parts = draft.match(/### WP-1:[\s\S]*?(?=## Exit criteria)/)[0];
  for (const section of ['Completion evidence', '10. Phase plan validation']) {
    const misplaced = draft.replace(parts, '').replace('## ' + section, '## ' + section + '\n' + parts);
    assert.equal(phasePlanState(passingPlan(misplaced)).implementationReady, false);
  }
});

test('closeout requires a resolved integrated verdict and records approved revalidation', () => {
  const root = createValidProject();
  const file = 'delivery/phase.md';
  write(root, file, phasePlanFixture());
  const proved = withProofBasis(root, file, withProof(pinnedPlan(root, file, passingPlan(phasePlanFixture()))));
  const check = content => { write(root, file, content); return run(phaseState, file, '--repository', root, '--closeout').status; };
  assert.equal(check(proved), 0);
  for (const verdict of ['', 'AMENDMENT_REQUIRED', 'NEEDS_PRODUCT_DECISION']) {
    assert.equal(check(proved.replace('Integrated spec impact: NO_AMENDMENT', 'Integrated spec impact: ' + verdict)), 1);
  }
  const amendment = 'AMEND-5 v2';
  const revised = proved.replace('Applied amendment: none', 'Applied amendment: ' + amendment +
    '\nAmendment approval: signed decision A5\nRevalidated plan digest: ' + planDigest(proved));
  assert.equal(check(revised), 1);
  const approved = withProofBasis(root, file, revised.replace('Revalidation triggers:', 'Validated amendment: ' + amendment + '\nRevalidation triggers:'));
  assert.equal(check(approved), 0);
  assert.equal(check(approved.replace('signed decision A5', 'pending')), 1);
  assert.equal(check(approved.replace('Applied amendment: ' + amendment, 'Applied amendment: none')), 1);
});

test('verify sealed proof independent of later spec changes and reject reopening a committed archive', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE5.md';
  write(root, file, phasePlanFixture());
  const active = withProofBasis(root, file, withProof(pinnedPlan(root, file, passingPlan(phasePlanFixture()))));
  const completed = active.replace('Phase lifecycle: active', 'Phase lifecycle: completed');
  write(root, file, completed);
  const gate = (...args) => run(phaseState, file, '--repository', root, ...args);
  write(root, file, completed.replace(/^Evidence revision:.*$/m, 'Evidence revision: pending'));
  assert.equal(gate('--print-seal').status, 1);
  write(root, file, completed);
  const seal = gate('--print-seal');
  assert.equal(seal.status, 0, seal.stderr);
  const frozen = completed.replace('Archive seal: pending', seal.stdout.trim());
  write(root, file, frozen);
  assert.equal(gate('--archive', '--check').status, 0);
  assert.equal(gate('--print-seal').status, 1);
  write(root, 'docs/SPEC.md', '# New version\nStatus: draft\n');
  assert.equal(gate('--archive', '--check').status, 0);
  write(root, file, frozen.replace('readiness displayed', 'unobserved result'));
  assert.equal(gate('--archive', '--check').status, 1);
  write(root, file, frozen);
  for (const argv of [['init', '-q'], ['add', file], ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'closed']]) {
    assert.equal(spawnSync('git', ['-C', root, ...argv]).status, 0);
  }
  const preflight = name => run(validator, root, '--owners-only', '--plan-write', '--checklist=' + name);
  const refused = preflight(file);
  assert.equal(refused.status, 1);
  assert.match(refused.stdout, /owner_destinations_safe: false/);
  write(root, file, active);
  assert.match(gate('--check').stdout, /changed or been reopened/);
  const git = (...args) => assert.equal(spawnSync('git', ['-C', root, '-c', 'user.name=Fixture',
    '-c', 'user.email=fixture@example.invalid', ...args]).status, 0);
  git('add', file);
  git('commit', '-qm', 'reopened by mistake');
  write(root, 'docs/SPEC.md', '# Specification\nStatus: approved\n\n## Product behavior\nReady means ready.\n');
  assert.match(gate('--check').stdout, /changed or been reopened/);
  assert.equal(preflight(file).status, 1);

  const moved = 'docs/phases/PHASE5-relocated.md';
  git('mv', file, moved);
  git('commit', '-qm', 'move the checklist');
  assert.match(preflight(moved).stderr, /changed or been reopened/);
});

test('delivery prerequisites permit drafting and block execution until valid archived proof exists', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE8.md';
  const prerequisite = 'docs/phases/CHANGE-export-format.md';
  const plan = phasePlanFixture().replace('Scope rows:', 'Prerequisite checklists: ' + JSON.stringify([prerequisite]) + '\nScope rows:');
  write(root, file, plan);
  write(root, file, pinnedPlan(root, file, passingPlan(plan)));
  const gate = (...args) => run(phaseState, file, '--repository', root, ...args);
  assert.equal(gate('--print-basis').status, 0);
  assert.match(gate('--check').stdout, /Missing prerequisite checklist/);
  assert.equal(gate('--check').status, 1);
  write(root, prerequisite, phasePlanFixture());
  assert.match(gate('--check').stdout, /completed checklist with valid closeout evidence/);
  const active = withProofBasis(root, prerequisite, withProof(pinnedPlan(root, prerequisite, passingPlan(phasePlanFixture()))));
  const archive = sealCompleted(active.replace('Phase lifecycle: active', 'Phase lifecycle: completed'));
  write(root, prerequisite, archive);
  assert.equal(gate('--check').status, 0);
  write(root, prerequisite, archive.replace('readiness displayed', 'unverified result'));
  assert.equal(gate('--check').status, 1);
  const misplaced = passingPlan(phasePlanFixture().replace('Phase lifecycle: active',
    'Phase lifecycle: active\nPrerequisite checklists: ' + JSON.stringify([prerequisite])));
  write(root, file, misplaced);
  assert.match(gate('--check').stdout, /outside validation and completion evidence/);
  for (const list of [[file], ['../outside.md'], [prerequisite, prerequisite]]) {
    const revised = passingPlan(plan.replace(JSON.stringify([prerequisite]), JSON.stringify(list)));
    write(root, file, revised);
    const check = gate('--check');
    assert.equal(check.status, 1);
    assert.match(check.stdout, /cannot require its own|must be one JSON array/);
  }
});

test('closeout rejects carried proof after plan, pinned spec or tested input changes and rejects unknown commits', () => {
  const root = createValidProject();
  const file = 'docs/phases/CHANGE-fresh-proof.md';
  const draft = phasePlanFixture();
  write(root, file, draft);
  const proved = withProofBasis(root, file, withProof(pinnedPlan(root, file, passingPlan(draft))));
  const gate = (...args) => run(phaseState, file, '--repository', root, ...args);
  write(root, file, proved);
  assert.equal(gate('--closeout').status, 0);

  const revised = proved.replace('read the readiness result.', 'read the updated readiness result.');
  write(root, file, revised.replace(planDigest(draft), planDigest(revised)));
  assert.equal(gate('--check').status, 0);
  assert.match(gate('--closeout').stdout, /proof is missing or stale/i);

  write(root, 'docs/SPEC.md', '# Specification\nStatus: approved\n\n## Product behavior\nReadiness must be observed.\n');
  const repinned = pinnedPlan(root, file, proved.replace(/^Canonical section hashes:.*\n/m, ''));
  write(root, file, repinned);
  assert.equal(gate('--check').status, 0);
  assert.match(gate('--closeout').stdout, /proof is missing or stale/i);
  const refreshed = withProofBasis(root, file, repinned.replace('readiness displayed', 'updated readiness observed'));
  write(root, file, refreshed);
  assert.equal(gate('--closeout').status, 0);
  write(root, 'src/lib.rs', 'pub const READY: bool = false;\n');
  assert.match(gate('--closeout').stdout, /proof is missing or stale/i);

  const unknown = refreshed.replace(/^Evidence revision:.*$/m, 'Evidence revision: ' + 'a'.repeat(40));
  write(root, file, unknown);
  assert.match(gate('--print-proof-basis').stderr, /not an available Git commit/);
  write(root, file, unknown.replace('Phase lifecycle: active', 'Phase lifecycle: completed'));
  assert.match(gate('--print-seal').stderr, /not an available Git commit/);

  for (const args of [['init', '-q'], ['add', 'src/lib.rs'], ['commit', '-qm', 'tested inputs']]) {
    assert.equal(spawnSync('git', ['-C', root, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args]).status, 0);
  }
  const revision = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
  const atRevision = refreshed.replace(/^Evidence revision:.*$/m, 'Evidence revision: ' + revision);
  const verified = withProofBasis(root, file, atRevision);
  write(root, file, verified);
  assert.equal(gate('--closeout').status, 0);
  write(root, 'src/lib.rs', 'pub const READY: bool = true;\n');
  assert.match(gate('--closeout').stdout, /does not match the listed tested inputs/);
});

test('ambiguity is detected inside one heading and prose scope coverage is reported', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE5.md';
  const draft = phasePlanFixture().replace('# Phase 1:', '# Phase 5:').replace('Scope source: heading `Product behavior`', 'Scope source: docs/SPEC.md#phase-5')
    .replace('`docs/SPEC.md` heading `Product behavior`', 'docs/SPEC.md#REQ-1');
  const spec = '# Specification\nStatus: approved\n## Phase 5\nThis phase includes REQ-1 and REQ-2.\n' +
    '## Product behavior\n<a id="REQ-1"></a>\n\nREQ-1: Report readiness.\nREQ-2: Report details.\n';
  write(root, 'docs/SPEC.md', spec);
  write(root, file, passingPlan(draft));
  const basis = () => run(phaseState, file, '--repository', root, '--print-basis');
  assert.equal(basis().status, 0, basis().stderr);
  assert.match(run(phaseState, file, '--repository', root).stdout, /canonical_scope_coverage: semantic review required/);
  assert.match(run(phaseState, file, '--repository', root, '--check').stdout, /no exact matrix source for REQ-2/);
  write(root, 'docs/SPEC.md', spec + 'REQ-1: Conceal readiness.\n');
  assert.match(basis().stderr, /Ambiguous canonical requirement definitions/);
});

test('custom checklist audit, document destinations and runtime routes honor their scope', () => {
  const root = createValidProject();
  const file = 'delivery/custom.md';
  write(root, file, phasePlanFixture().replace('Phase lifecycle: active', 'Phase lifecycle: broken'));
  for (const registered of [false, true]) {
    if (registered) write(root, '.omp/intent-layer.json', JSON.stringify({ checklists: [file] }));
    const result = run(validator, root, '--strict', ...(registered ? [] : ['--checklist=' + file]));
    assert.equal(result.status, 1);
    assert.match(result.stdout, /Unknown delivery lifecycle: delivery\/custom.md/);
  }
  for (const candidate of ['src/lib.rs', 'src/AGENTS.md', '.omp/skills/abc/SKILL.md']) {
    assert.equal(run(validator, root, '--owners-only', '--checklist=' + candidate).status, 1);
  }
  write(root, '.omp/intent-layer.json', '{}');
  const map = readFileSync(path.join(root, '.omp/AGENTS.md'), 'utf8');
  write(root, '.omp/AGENTS.md', map + '\nUse [payments](skill://market/payments) and `rule://browser`.\nOptional routes: `skill://bonus`\n');
  const audit = (...args) => run(validator, root, '--strict', ...args);
  assert.match(audit().stdout, /Unverified OMP route.*skill:\/\/market\/payments/);
  assert.equal(audit('--available-route=skill://market/payments', '--available-route=rule://browser', '--missing-route=skill://bonus').status, 0);
  assert.equal(audit('--missing-route=rule://browser').status, 1);
});

test('Bun source execution and Bun or Yarn executables are not missing package scripts', () => {
  const root = createValidProject('javascript');
  write(root, 'scripts/check.ts', 'console.log("ready");\n');
  const audit = inspectCommands(root, ['bun run scripts/check.ts', 'bun run ./scripts/check.ts', 'bun run eslint', 'yarn run eslint', 'npm run missing'].map(command => ({ file: 'AGENTS.md', command })), [path.join(root, 'package.json')]);
  assert.equal(audit.errors.length, 1, JSON.stringify(audit));
  assert.match(audit.errors[0], /Missing package script.*missing/);
  assert.equal(audit.unverified.length, 2, JSON.stringify(audit));
});

test('Git ignore discovery avoids unused fallback traversal and reuses an invocation inventory', () => {
  const root = createValidProject();
  const init = spawnSync('git', ['-C', root, 'init', '-q'], { encoding: 'utf8' });
  assert.equal(init.status, 0, init.stderr);
  write(root, '.gitignore', 'ignored/\n');
  write(root, 'ignored/cache/deeper/file.txt', 'cache');
  const inventory = createDirectoryInventory();
  const ignore = readGitignore(root, root, { inventory });
  assert.equal(ignore.usedGit, true);
  assert.equal(inventory.directoriesRead, 0, 'A successful Git query must not walk fallback ignore files');
  walkFiles(root, { projectRoot: root, gitignoreRules: ignore, inventory });
  const count = inventory.directoriesRead;
  walkFiles(root, { projectRoot: root, gitignoreRules: ignore, inventory });
  assert.equal(inventory.directoriesRead, count, 'Repeated passes share the same directory inventory');
});

test('each template is independently loadable from the index and closes its Markdown fences', () => {
  const index = readFileSync(path.join(skillRoot, 'references/templates.md'), 'utf8');
  const files = readdirSync(templateDirectory);
  const links = [...index.matchAll(/\]\(templates\/([^/)]+)\)/g)].map(match => match[1]).sort();
  assert.deepEqual(links, files.sort());
  for (const file of files) {
    const document = readFileSync(path.join(templateDirectory, file), 'utf8');
    const lines = (document + '\nOutside templates').split(/\r?\n/);
    assert.equal(fencedLineMask(lines).at(-1), false, file);
  }
});

test('delivery gate reconciles lifecycle with the original exact-scope decision', () => {
  const root = createValidProject();
  const file = 'delivery/change.md';
  const decisionFile = 'docs/DECISIONS.md';
  const draft = phasePlanFixture().replace('readiness accepted in fixture approval A-1', decisionFile + '#release');
  const saveSpec = header => write(root, 'docs/SPEC.md', '# Spec\n' + header + '\n## Product behavior\nKeep readiness visible.\n');
  const original = '# Decisions\n## Release\nDecision: Approved\nApproved scope: heading \x60Product behavior\x60\n';
  write(root, decisionFile, original);
  saveSpec('## Document metadata\n| Document status | Launch label |');
  write(root, file, pinnedPlan(root, file, passingPlan(draft)));
  const gate = (...flags) => run(phaseState, file, '--repository', root, '--check', ...flags);
  // A decision record shows what was decided, never who decided it: the user confirms that per run.
  const unconfirmed = gate();
  assert.equal(unconfirmed.status, 1);
  const token = unconfirmed.stdout.match(/^confirmation_required: ([a-f0-9]{16}) /m)[1];
  assert.match(unconfirmed.stdout, new RegExp('User confirmation required \\(' + token + '\\)'));
  assert.equal(gate('--user-confirmed=' + '0'.repeat(16)).status, 1);
  const confirmed = gate('--user-confirmed=' + token);
  assert.equal(confirmed.status, 0, confirmed.stdout);
  assert.match(confirmed.stdout, new RegExp('^confirmation_supplied: ' + token, 'm'));
  for (const bad of [original.replace('Decision: Approved', 'Decision: Blocked'),
    original.replace('heading \x60Product behavior\x60', 'docs/SPEC.md#another-heading')]) {
    write(root, decisionFile, bad);
    assert.equal(gate('--user-confirmed=' + token).status, 1);
  }
  write(root, decisionFile, original);
  for (const header of ['| Document status | Discovery draft |', '## Overview\nStatus: Draft',
    'Status: Approved\nCanonical status: Discovery draft', 'Status: Draft\nCanonical status: Approved']) {
    saveSpec(header);
    assert.equal(gate().status, 1);
  }
  saveSpec('Status: Product sign-off\nCanonical status: Approved');
  write(root, file, pinnedPlan(root, file, passingPlan(draft)));
  assert.equal(gate().status, 0);
});

test('conditional follow-up checks every owning phase, scoped pins and both blocker directions', () => {
  const root = createValidProject();
  const file = 'docs/phases/CHANGE-multi.md';
  const spec = [
    '# Product','Status: Conditionally ready','Approved by: owner','## Phase 5 Export','Assigned requirements: REQ-1',
    '## Phase 6 Display','Assigned requirements: REQ-2','## Phase 8 Future','## Contracts',
    'REQ-1: Export it.','REQ-2: Display it.','## Shared context','Preserve the public format.',
    '## Implementation Readiness','| Phase | Readiness | Acceptance | Required canonical context | Unresolved decisions |',
    '|---|---|---|---|---|',
    ...['phase-5-export','phase-6-display','phase-8-future'].map(slug => '| [Phase](#' + slug + ') | Ready | Accepted | [Shared](#shared-context) | none |'),
    '## Unresolved Decisions','| Decision | Blocks | Owner | Resolution trigger |','|---|---|---|---|',''
  ].join('\n');
  const row1 = '| REQ-1 | docs/SPEC.md#REQ-1 | docs/SPEC.md#phase-8-future | src/lib.rs | src/lib.rs | cargo test | WP-1 |';
  const row2 = row1.replaceAll('REQ-1','REQ-2');
  const draft = phasePlanFixture().replace(/^# .+$/m,'# CHANGE-multi')
    .replace(/^Scope source:.+$/m,'Scope source: docs/SPEC.md#phase-5-export; docs/SPEC.md#phase-6-display')
    .replace(/^Scope rows:.+$/m,'Scope rows: REQ-1, REQ-2')
    .replace(/^\| REQ-1 \|.+$/m,row1 + '\n' + row2).replace('Requirement rows: REQ-1','Requirement rows: REQ-1, REQ-2');
  write(root,'docs/SPEC.md',spec);
  const pinned = pinnedPlan(root,file,passingPlan(draft));
  const gate = (text, plan = pinned) => {
    write(root,'docs/SPEC.md',text);
    write(root,file,plan);
    return run(phaseState,file,'--repository',root,'--check');
  };
  assert.equal(gate(spec).status, 0);
  assert.equal(gate(spec.replace(/^(.*#phase-8-future\).*)Accepted/m,'$1Unaccepted')).status, 0);
  for (const text of [spec.replace(/^(.*#phase-6-display\).*)Accepted/m,'$1Unaccepted'),
    spec.replace(/^.*\(#phase-5-export\).*$/m,''), spec.replace(/^(.*\(#phase-6-display\).*)$/m,'$1\n$1'),
    spec + '| UD-1 | [Display](#phase-6-display) | Owner | sign off |\n',
    spec.replace('Preserve the public format.', 'Use a different format.')]) assert.equal(gate(text).status, 1);
  write(root,'docs/SPEC.md',spec);
  const mixed = draft.replace('Scope source: docs/SPEC.md#phase-5-export; docs/SPEC.md#phase-6-display',
    'Scope source: docs/SPEC.md#phase-5-export; docs/SPEC.md#REQ-2');
  assert.equal(gate(spec, pinnedPlan(root, file, passingPlan(mixed))).status, 0);
  const extra = pinned.replace('Scope rows: REQ-1, REQ-2','Scope rows: REQ-1, REQ-2, FUTURE')
    .replace(row2,row2+'\n'+row1.replace('REQ-1 | docs/SPEC.md#REQ-1','FUTURE | docs/SPEC.md#phase-8-future'));
  assert.match(gate(spec,extra).stdout,/outside declared delivery assignment: FUTURE/);
});

test('modular readiness resolves a domain assignment to its delivery module phase', () => {
  const root = createValidModularProject();
  const file = 'delivery/change.md';
  const manifest = 'docs/spec/SPEC.md';
  for (const name of [manifest, 'docs/spec/delivery-phases.md', 'docs/spec/domains/readiness.md', 'docs/spec/traceability.md']) {
    const original = readFileSync(path.join(root, name), 'utf8');
    write(root, name, original.replace('**Status:** Approved', '**Status:** Conditionally ready'));
  }
  const manifestText = readFileSync(path.join(root, manifest), 'utf8')
    .replace('**Status:** Conditionally ready', '**Status:** Conditionally ready\n**Approved by:** Product owner') + [
      '## Implementation Readiness',
      '| Phase | Readiness | Acceptance | Required canonical context | Unresolved decisions |',
      '|---|---|---|---|---|',
      '| [Delivery](delivery-phases.md#phase-1-readiness) | Ready | Accepted | [Contract](domains/readiness.md#product-behavior) | none |',
      '## Unresolved Decisions', '| Decision | Blocks | Owner | Resolution trigger |', '|---|---|---|---|', ''
    ].join('\n');
  write(root, manifest, manifestText);
  const draft = phasePlanFixture().replace(/^# .+$/m, '# CHANGE-readiness')
    .replace('Scope source: heading \x60Product behavior\x60', 'Scope source: readiness#product-behavior')
    .replace('\x60docs/SPEC.md\x60 heading \x60Product behavior\x60 | docs/SPEC.md#product-behavior', 'readiness#product-behavior | readiness#product-behavior');
  write(root, file, pinnedPlan(root, file, passingPlan(draft)));
  const gate = () => run(phaseState, file, '--repository', root, '--check');
  const ready = gate();
  assert.equal(ready.status, 0, ready.stdout + ready.stderr);
  write(root, manifest, manifestText.replace(' | Accepted |', ' | Unaccepted |'));
  assert.equal(gate().status, 1);
});

test('standalone and session owner preflight and strict route validation distinguish real destinations', () => {
  const root = createValidProject();
  const preflight = (...args) => run(validator,root,'--owners-only',...args);
  for (const target of ['README.md','.cursor/rules/main.md','.github/instructions/code.md']) {
    assert.equal(preflight('--checklist='+target).status,1,target);
  }
  assert.equal(preflight('--checklist=PROGRESS-CUSTOM.md').status,0);
  write(root,'docs/CUSTOM_GUIDANCE.md','Rules for the project.');
  assert.equal(preflight('--checklist=docs/CUSTOM_GUIDANCE.md','--context-name=CUSTOM_GUIDANCE.md').status,1);
  assert.equal(preflight('--checklist=docs/CUSTOM_GUIDANCE.md','--context-file=docs/CUSTOM_GUIDANCE.md').status,1);
  write(root,'docs/PROGRESS.md','Current focus: GET /home, visit \x60/lib/widgets\x60 and [upload](/tmp/upload).\n');
  const rootGuide = readFileSync(path.join(root,'.omp/AGENTS.md'),'utf8');
  write(root,'.omp/AGENTS.md',rootGuide+'\nUse skill://provider/export~2 when requested.\n');
  const ok = run(validator,root,'--strict','--available-route=skill://provider/export~2');
  assert.equal(ok.status,0,ok.stdout + ok.stderr);
  assert.equal(run(validator,root,'--strict','--missing-route=skill://provider/export~2').status,1);
});

test('a dev.2 prerequisite needs original version evidence and unchanged proven archive history', () => {
  const root = createValidProject();
  const closed = 'docs/phases/PHASE1.md', active = 'docs/phases/CHANGE-dependent.md';
  const git = (...args) => {
    const r=spawnSync('git',['-C',root,'-c','user.name=Fixture','-c','user.email=fixture@example.invalid',...args],{encoding:'utf8'});
    assert.equal(r.status,0,r.stderr);
  };
  git('init','-q');
  const older = phasePlanFixture().replace('Delivery format: v3\nAffected closed deliveries: []\n', '').replace(/^Scope (?:source|rows|approval):.*\n/gm,'')
    .replace(/^(?:Archive seal|Integrated spec impact|Applied amendment):.*\n/gm,'');
  const archive = withProof(passingPlan(older)).replace('Phase lifecycle: active','Phase lifecycle: completed');
  write(root,closed,archive);
  const log = 'docs/validation-record.md';
  write(root,log,'Plugin version: 2.4.0-dev.2\nChecklist: '+closed+'\nValidated plan digest: '+planDigest(older)+'\nCloseout result: PASS\n');
  git('add','.');git('commit','-qm','original closeout');
  const draft = phasePlanFixture().replace('Scope rows: REQ-1','Prerequisite checklists: ["'+closed+'"]\nScope rows: REQ-1');
  function check(plan) {
    write(root,active,pinnedPlan(root,active,passingPlan(plan)));
    return run(phaseState,active,'--repository',root,'--check');
  }
  assert.match(check(draft).stdout,/origin unverified/i);
  const withLog = draft.replace('Prerequisite checklists:', 'Legacy closeout evidence: '+JSON.stringify({[closed]:log})+'\nPrerequisite checklists:');
  const result=check(withLog);
  assert.equal(result.status,0,result.stdout);
  assert.match(result.stdout, /^prerequisite: docs\/phases\/PHASE1\.md: legacy \(unsealed\)/m);
  const asOrigin = withLog.replace('Prerequisite checklists: ["' + closed + '"]\n', '')
    .replace('Affected closed deliveries: []', 'Affected closed deliveries: ["' + closed + '"]')
    .replace('SPEC heading Product behavior', closed + ' from src/lib.rs READY');
  const verified = check(asOrigin);
  assert.equal(verified.status, 0, verified.stdout);
  assert.match(verified.stdout, /^affected_origin: docs\/phases\/PHASE1\.md: legacy \(unsealed\), verified/m);
  git('mv',closed,'docs/phases/PHASE1-old.md');git('commit','-qm','rename archive');
  assert.doesNotMatch(run(validator,root,'--strict').stdout,/Deleted or replaced completed checklist/);
  git('rm','docs/phases/PHASE1-old.md');git('commit','-qm','delete archive');
  const audit=run(validator,root,'--strict');
  assert.equal(audit.status,1);
  assert.match(audit.stdout,/Deleted or replaced completed checklist/);
});

test('generated root and recovery documents pass strict validation without optional directories', () => {
  const root = createValidProject();
  rmSync(path.join(root,'docs/history'), {recursive:true,force:true});
  for (const [template, file] of [['root-agents','.omp/AGENTS.md'],['session-recovery','docs/SESSION_START.md']]) {
    const body = readTemplate(template).split('\x60\x60\x60\x60markdown\n')[1].split('\n\x60\x60\x60\x60')[0]
      .replaceAll('{specification-root}','docs/SPEC.md').replaceAll('{verified-intent-layer-skill-name}','intent-layer-omp');
    write(root,file,body);
  }
  const result = run(validator,root,'--strict');
  assert.equal(result.status,0,result.stdout + result.stderr);
});

test('two delivery records can repeat template instructions and describe future files', () => {
  const root = createValidProject();
  const boilerplate = 'Follow the original phase plan and require fresh evidence of every observable outcome before closing the active delivery.';
  const content = phasePlanFixture().replace(/^- (?:Change|Acceptance):.*\n/gm, '').replace('## Exit criteria',boilerplate+'\n- Change: create \x60src/future.rs\x60\n- Acceptance: \x60src/future.rs\x60 will provide the new implementation.\n## Exit criteria');
  for (const phase of ['1','2']) write(root,'docs/phases/PHASE'+phase+'.md',content);
  const audit = () => run(validator,root,'--strict');
  const pass = audit();
  assert.equal(pass.status,0,pass.stdout + pass.stderr);
  write(root,'docs/phases/PHASE2.md',content.replace('## Exit criteria','Current evidence: \x60src/missing.rs\x60\n## Exit criteria'));
  assert.match(audit().stdout,/Stale backticked path.*src\/missing.rs/);
  write(root,'docs/phases/PHASE2.md',content.replace('create \x60src/future.rs\x60','create \x60src/future.rs\x60 from existing file \x60src/missing.rs\x60'));
  assert.match(audit().stdout,/Stale backticked path.*src\/missing.rs/);
});

// ---- 2.4.0-dev.6 regressions ----

function gatePlan({ title, source, rows, approval, header = [], extra = [] }) {
  const labels = rows.map(row => row[0]).join(', ');
  return [
    '# ' + title + ' - Implementation Checklist', '', 'Scope source: ' + source, 'Scope rows: ' + labels,
    ...(approval ? ['Scope approval: ' + approval] : []), ...header, '',
    'Delivery format: v3', 'Affected closed deliveries: []', impactFixture,
    '## 3. Requirement implementation matrix', '',
    '| Requirement/constraint | Exact canonical source | Required closure | Current repository evidence | Planned target | Verification | Work package/disposition |',
    '|---|---|---|---|---|---|---|',
    ...rows.map(([label, locator]) => '| ' + label + ' | ' + locator + ' | N/A - self-contained | `src/lib.rs` symbol `READY` | `src/lib.rs` symbol `READY` | `cargo test` | WP-1 |'), '',
    '## 5. Work packages', '', '### WP-1: Behavior', '', '- [ ] Implementation complete.', '- Requirement rows: ' + labels,
    '- Target/non-goals: readiness', '- Change: implement readiness.', '- Tests: cargo test', '- Focused validation: cargo test',
    '- Acceptance: behavior remains observable.', '- Evidence: pending', '',
    '## Exit criteria', '- [ ] EXIT-1: read the result.', '',
    '## 10. Phase plan validation', '', 'Status: NOT_VALIDATED', 'Validated plan digest: pending',
    'Specification basis: `docs/SPEC.md` exact phase and requirement sections', 'Repository evidence basis: `src/lib.rs` inspected',
    'Blocking findings: none', 'Non-blocking warnings: none', 'Validated at: 2026-12-07', ...extra,
    'Revalidation triggers: material scope, source, contract or plan change', '',
    '## Completion evidence', 'Phase lifecycle: active', 'Integrated spec impact: pending', 'Applied amendment: pending', 'Archive seal: pending',
    'Evidence revision: unavailable - disposable test project has no implementation commit', '',
    '| Requirement/gate | Implemented or no-change evidence | Automated proof | Smoke/manual proof | Result | Date |', '|---|---|---|---|---|---|', '| initially empty | | | | | |', '',
  ].join('\n');
}

// Validate, pin when the helper can, then run the implementation gate.
function checkGate(root, file, options, ...flags) {
  const plan = passingPlan(gatePlan(options));
  write(root, file, plan);
  const basis = run(phaseState, file, '--repository', root, '--print-basis');
  if (basis.status === 0) write(root, file, plan.replace('Revalidation triggers:', basis.stdout.trim() + '\nRevalidation triggers:'));
  return run(phaseState, file, '--repository', root, '--check', ...flags);
}

// A conditionally ready unified specification written to the Kavash phase template.
function kavashSpec({ scope = '- Create and list tasks (FR-001, FR-002).', traceability = true } = {}) {
  return [
    '# Tasks Spec', '', '**Status:** Conditionally ready', '**Spec version:** 1.0', '**Last approved:** 2026-10-15', '**Approved by:** Product owner', '',
    '## Requirements', '', '### FR-001 Create task', '', 'The user can create a task.', '', '### FR-002 List tasks', '', 'The user can list tasks.', '',
    '### FR-010 Sync tasks', '', 'Tasks sync across devices.', '',
    '## Storage and data lifecycle', '', 'Tasks persist locally.', '', '## Synchronization', '', 'Sync boundary.', '',
    '## Phase 1: Local storage', '', '> "Users can save tasks locally"', '', '### Scope', '', '**In scope**', '', scope, '',
    '**Out of scope**', '', '- Sync (FR-010).', '',
    '### Required Canonical Context', '', '- [FR-001](#fr-001-create-task), [FR-002](#fr-002-list-tasks)', '- [Storage contract](#storage-and-data-lifecycle)', '',
    '### Deliverable', '', 'Users can save tasks locally.', '',
    '## Phase 2: Sync', '', 'Candidate outcome: tasks sync.', '',
    ...(traceability ? ['## Requirement Traceability', '',
      '| Requirement/Outcome | Source | Spec location | Phase | Verification |', '|---|---|---|---|---|',
      '| FR-001 | Interview | [Create task](#fr-001-create-task) | Phase 1 | Manual review |',
      '| FR-002 | Interview | [List tasks](#fr-002-list-tasks) | [Phase 1](#phase-1-local-storage) | Manual review |',
      '| FR-010 | Interview | [Sync tasks](#fr-010-sync-tasks) | Phase 2 | Manual review |', ''] : []),
    '## Implementation Readiness', '',
    '| Phase | Readiness | Acceptance | Required canonical context | Unresolved decisions |', '|---|---|---|---|---|',
    '| [Phase 1](#phase-1-local-storage) | Ready | Accepted | [Storage contract](#storage-and-data-lifecycle) | none |',
    '| [Phase 2](#phase-2-sync) | Blocked | Unaccepted | [Sync boundary](#synchronization) | UD-001 |', '',
    '## Unresolved Decisions', '', '| Decision | Blocks | Owner | Resolution trigger |', '|---|---|---|---|',
    '| UD-001 | [Phase 2](#phase-2-sync) | Product owner | Accept conflict policy before promoting sync |', '',
  ].join('\n');
}

const kavashRows = [['FR-001', 'docs/SPEC.md#FR-001'], ['FR-002', 'docs/SPEC.md#FR-002']];
const kavashPhase = { title: 'Phase 1: Local storage', source: 'docs/SPEC.md#phase-1-local-storage', rows: kavashRows };

test('a Kavash phase takes its requirements from Requirement Traceability without a review record', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  write(root, 'docs/SPEC.md', kavashSpec());
  const ready = checkGate(root, file, kavashPhase);
  assert.equal(ready.status, 0, ready.stdout);
  assert.match(ready.stdout, /canonical_scope_coverage: declared assignments checked/);

  const omitted = checkGate(root, file, { ...kavashPhase, rows: kavashRows.slice(0, 1) });
  assert.equal(omitted.status, 1);
  assert.match(omitted.stdout, /no exact matrix source for FR-002/);

  const pulled = checkGate(root, file, { ...kavashPhase, rows: [...kavashRows, ['FR-010', 'docs/SPEC.md#FR-010']] });
  assert.equal(pulled.status, 1);
  assert.match(pulled.stdout, /outside declared delivery assignment: FR-010/);

  // The traceability rows are pinned: reassigning a requirement invalidates the passing plan.
  assert.equal(checkGate(root, file, kavashPhase).status, 0);
  write(root, 'docs/SPEC.md', kavashSpec().replace('(#fr-001-create-task) | Phase 1 |', '(#fr-001-create-task) | Phase 2 |'));
  const moved = run(phaseState, file, '--repository', root, '--check');
  assert.equal(moved.status, 1);
  assert.match(moved.stdout, /outside declared delivery assignment: FR-001/);
  assert.match(moved.stdout, /Obsolete canonical section pin: assignment:docs\/SPEC\.md#FR-001/);

  // A linked requirement cell, a phase cell mixing a link with plain text, and a blank line inside the table all still assign.
  write(root, 'docs/SPEC.md', kavashSpec()
    .replace('| FR-010 | Interview | [Sync tasks](#fr-010-sync-tasks) | Phase 2 |', '| [FR-010](#FR-010) | Interview | [Sync tasks](#fr-010-sync-tasks) | [Phase 2](#phase-2-sync), Phase 1 |')
    .replace('| FR-002 | Interview |', '\n| FR-002 | Interview |'));
  const shared = checkGate(root, file, kavashPhase);
  assert.equal(shared.status, 1);
  assert.match(shared.stdout, /no exact matrix source for FR-010/);
  assert.doesNotMatch(shared.stdout, /no exact matrix source for FR-002|outside declared/);
  const both = checkGate(root, file, { ...kavashPhase, rows: [...kavashRows, ['FR-010', 'docs/SPEC.md#FR-010']] });
  assert.equal(both.status, 0, both.stdout);

  // An ID the phase mentions but the table omits keeps the coverage claim modest.
  write(root, 'docs/SPEC.md', kavashSpec({ scope: '- Create and list tasks (FR-001, FR-002) and audit them (FR-099).' }));
  assert.match(checkGate(root, file, kavashPhase).stdout, /canonical_scope_coverage: semantic review required/);
});

test('a missing traceability module is reported, not thrown', () => {
  const root = createValidModularProject();
  const file = 'custom/change.md';
  const draft = phasePlanFixture().replace('Scope source: heading `Product behavior`', 'Scope source: readiness#product-behavior')
    .replace('`docs/SPEC.md` heading `Product behavior` | docs/SPEC.md#product-behavior', 'readiness#product-behavior | readiness#product-behavior');
  write(root, file, passingPlan(draft));
  rmSync(path.join(root, 'docs/spec/traceability.md'));
  for (const command of [[phaseState, file, '--repository', root, '--check'], [validator, root, '--strict']]) {
    const result = run(...command);
    assert.equal(result.status, 1, result.stderr);
    assert.doesNotMatch(result.stderr, /ENOENT|\.mjs:\d+/);
    assert.match(result.stdout, /Declared modular specification file does not exist: docs\/spec\/traceability\.md/);
  }
});

test('without traceability only an In scope line naming the exact IDs assigns work', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const bullet = '- Create and list tasks (FR-001, FR-002).';
  const source = kavashPhase.source;
  const record = entries => ['Reviewed assignments: ' + JSON.stringify(Object.fromEntries(entries.map(([label, quote, slug]) =>
    [label, { source, quote, targets: ['docs/SPEC.md#' + slug] }])))];
  const reviewed = quote => [['FR-001', quote, 'fr-001-create-task'], ['FR-002', quote, 'fr-002-list-tasks']];
  const gate = (extra, rows = kavashRows) => checkGate(root, file, { ...kavashPhase, rows, extra });
  write(root, 'docs/SPEC.md', kavashSpec({ traceability: false }));

  const unreviewed = gate([]);
  assert.equal(unreviewed.status, 1);
  assert.match(unreviewed.stdout, /Missing affirmative reviewed assignment for FR-001/);

  const ready = gate(record(reviewed(bullet)));
  assert.equal(ready.status, 0, ready.stdout);
  assert.match(ready.stdout, /canonical_scope_coverage: semantic review required/);

  // A context link is a dependency, and an Out of scope line is an exclusion.
  assert.equal(gate(record(reviewed('- [FR-001](#fr-001-create-task), [FR-002](#fr-002-list-tasks)'))).status, 1);
  const excluded = gate(record([...reviewed(bullet), ['FR-010', '- Sync (FR-010).', 'fr-010-sync-tasks']]),
    [...kavashRows, ['FR-010', 'docs/SPEC.md#FR-010']]);
  assert.equal(excluded.status, 1);
  assert.match(excluded.stdout, /Missing affirmative reviewed assignment for FR-010/);
  assert.doesNotMatch(excluded.stdout, /reviewed assignment for FR-00[12]/);

  // FR-0011 does not name FR-001.
  const longer = '- Create tasks (FR-0011) and list tasks (FR-002).';
  write(root, 'docs/SPEC.md', kavashSpec({ traceability: false, scope: longer }));
  const partial = gate(record(reviewed(longer)));
  assert.equal(partial.status, 1);
  assert.match(partial.stdout, /Missing affirmative reviewed assignment for FR-001/);
  assert.doesNotMatch(partial.stdout, /reviewed assignment for FR-002/);

  // The In scope list ends at any other label, and a line listed under both labels is refused.
  const relabel = (from, to) => write(root, 'docs/SPEC.md', kavashSpec({ traceability: false }).replace(from, to));
  const syncRows = [...kavashRows, ['FR-010', 'docs/SPEC.md#FR-010']];
  const syncRecord = record([...reviewed(bullet), ['FR-010', '- Sync (FR-010).', 'fr-010-sync-tasks']]);
  for (const label of ['Out of scope for now:', 'Excluded:', 'Dependencies:', '- **Out of scope:**']) {
    relabel('**Out of scope**', label);
    const refused = gate(syncRecord, syncRows);
    assert.equal(refused.status, 1, label);
    assert.match(refused.stdout, /Missing affirmative reviewed assignment for FR-010/, label);
  }
  relabel('**Out of scope**\n\n- Sync (FR-010).', '- Sync (FR-010).\n\n**Out of scope**\n\n- Sync (FR-010).');
  assert.equal(gate(syncRecord, syncRows).status, 1);
  relabel('**Out of scope**\n\n', '');
  const listed = gate(syncRecord, syncRows);
  assert.equal(listed.status, 0, listed.stdout);
});

test('assignment lists and review quotes name complete requirement IDs', () => {
  assert.deepEqual(assignmentTokens('REQ-1 and REQ-2.'), ['REQ-1', 'REQ-2']);
  assert.deepEqual(assignmentTokens('`REQ-1`, REQ-2 (see Behavior); readiness#product-behavior & AND-3'),
    ['REQ-1', 'REQ-2', 'readiness#product-behavior', 'AND-3']);
  const root = createValidProject();
  const file = 'docs/phases/PHASE5.md';
  const behavior = '## Behavior\n\n### REQ-1 Export\n\nExport records.\n\n### REQ-2 Import\n\nImport records.\n\n### REQ-10 Audit\n\nAudit records.\n';
  const spec = phases => write(root, 'docs/SPEC.md', '# Spec\n\nStatus: Approved\n\n' + phases + '\n\n' + behavior);
  const phase = { title: 'Phase 5: Data', source: 'docs/SPEC.md#phase-5', rows: [['REQ-1', 'docs/SPEC.md#REQ-1'], ['REQ-2', 'docs/SPEC.md#REQ-2']] };
  for (const line of ['Assigned requirements: REQ-1, REQ-2', 'Assigned requirements: REQ-1 and REQ-2.', 'Assigned requirements: REQ-1, REQ-2 (see Behavior)']) {
    spec('## Phase 5\n' + line);
    const ready = checkGate(root, file, phase);
    assert.equal(ready.status, 0, line + '\n' + ready.stdout);
  }
  for (const line of ['Assigned requirements: REQ-1 through FR-2', 'Assigned requirements: (REQ-1, REQ-2)']) {
    spec('## Phase 5\n' + line);
    assert.match(checkGate(root, file, phase).stdout, /Ambiguous assignment declaration/, line);
  }

  const record = (quote, entries) => ['Reviewed assignments: ' + JSON.stringify(Object.fromEntries(entries.map(([label, slug]) =>
    [label, { source: 'docs/SPEC.md#phase-5', quote, targets: ['docs/SPEC.md#' + slug] }])))];
  // The REQ-10 sentence does not assign REQ-1.
  spec('## Phase 5\n\nThis phase implements REQ-10.\n\n## Phase 8\n\nLater work.');
  const substring = checkGate(root, file, { ...phase, rows: [['REQ-10', 'docs/SPEC.md#REQ-10'], ['REQ-1', 'docs/SPEC.md#REQ-1']],
    extra: record('This phase implements REQ-10.', [['REQ-10', 'req-10-audit'], ['REQ-1', 'req-1-export']]) });
  assert.equal(substring.status, 1);
  assert.match(substring.stdout, /Missing affirmative reviewed assignment for REQ-1$/m);
  assert.doesNotMatch(substring.stdout, /reviewed assignment for REQ-10/);

  // A heading shared by two requirements does not assign either of them by ID.
  write(root, 'docs/SPEC.md', '# Spec\n\nStatus: Approved\n\n## Phase 5\n\nThis phase implements the Behavior section.\n\n## Phase 8\n\nLater work.\n\n' +
    '## Behavior\n\nREQ-1: Export records.\n\nREQ-2: Import records.\n');
  const shared = checkGate(root, file, { ...phase,
    extra: record('This phase implements the Behavior section.', [['REQ-1', 'behavior'], ['REQ-2', 'behavior']]) });
  assert.equal(shared.status, 1);
  assert.match(shared.stdout, /Missing affirmative reviewed assignment for REQ-1$/m);
  assert.match(shared.stdout, /Missing affirmative reviewed assignment for REQ-2$/m);

  // A requirement another phase declares stays with that phase.
  spec('## Phase 5\n\nThis phase implements REQ-1.\n\n## Phase 8\nAssigned requirements: REQ-2');
  const other = checkGate(root, file, { ...phase,
    extra: record('This phase implements REQ-1.', [['REQ-1', 'req-1-export'], ['REQ-2', 'req-2-import']]) });
  assert.equal(other.status, 1);
  assert.match(other.stdout, /outside declared delivery assignment: REQ-2/);
  assert.doesNotMatch(other.stdout, /assignment(?: for|:) REQ-1$/m);
});

test('only document metadata sets the lifecycle and a decision record needs user confirmation', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE5.md';
  const body = '## Phase 5\nAssigned requirements: REQ-1\n\n## Behavior\n\n### REQ-1 Export\n\nExport records.\n\n';
  const phase = { title: 'Phase 5: Export', source: 'docs/SPEC.md#phase-5', rows: [['REQ-1', 'docs/SPEC.md#REQ-1']] };

  // A product field named Status is not a document approval.
  write(root, 'docs/SPEC.md', '# Spec\n\n' + body + '## Order state\n\nStatus: Approved\n');
  const unapproved = checkGate(root, file, phase);
  assert.equal(unapproved.status, 1);
  assert.match(unapproved.stdout, /Scope approval requires an independently verifiable affirmative decision/);
  // Neither is a Status subsection of a product section, whichever way it points.
  write(root, 'docs/SPEC.md', '# Spec\n\n' + body + '## Orders\n\n### Status\n\nStatus: Approved\n');
  assert.equal(checkGate(root, file, phase).status, 1);
  write(root, 'docs/SPEC.md', '# Spec\n\nStatus: Approved\n\n' + body + '## Orders\n\n### Lifecycle\n\nStatus: draft\n');
  assert.equal(checkGate(root, file, phase).status, 0);
  // A numbered top-level metadata section still carries the document status, and so does an Approval section.
  for (const section of ['## 1. Overview\n\nStatus: Approved', '## Document info\n\nDocument status: Approved',
    '## Approval\n\nStatus: Approved', 'Sign-off\n--------\n\nStatus: Approved']) {
    write(root, 'docs/SPEC.md', '# Spec\n\n' + section + '\n\n' + body);
    assert.equal(checkGate(root, file, phase).status, 0, section);
  }
  // Approvals is a product feature, not the document's sign-off.
  write(root, 'docs/SPEC.md', '# Spec\n\n## Approvals\n\nStatus: Approved\n\n' + body);
  assert.equal(checkGate(root, file, phase).status, 1);
  // Underlined headings end the header exactly as # headings do.
  write(root, 'docs/SPEC.md', 'Spec\n====\n\nOrders\n------\n\nStatus: Approved\n\n' + body);
  assert.equal(checkGate(root, file, phase).status, 1);
  write(root, 'docs/SPEC.md', 'Spec\n====\n\nStatus: Approved\n\nOrders\n------\n\nStatus: draft\n\n' + body);
  assert.equal(checkGate(root, file, phase).status, 0);
  // A status line that Markdown underlines into a heading is still the status, and front matter is header.
  write(root, 'docs/SPEC.md', 'Spec\n====\nStatus: Approved\n---\n\n' + body);
  assert.equal(checkGate(root, file, phase).status, 0);
  write(root, 'docs/SPEC.md', '---\ntitle: Spec\nstatus: approved\n---\n# Spec\n\n' + body);
  assert.equal(checkGate(root, file, phase).status, 0);
  write(root, 'docs/SPEC.md', '---\nstatus: draft\ntitle: Spec\n---\n# Spec\n\n' + body);
  assert.equal(checkGate(root, file, phase).status, 1);
  // A byte-order mark, quoted YAML, a leading blank line and header lines above a rule change nothing.
  for (const header of ['﻿---\ntitle: Spec\nstatus: "Approved"\n---\n# Spec', '\ntitle: Spec\nowner: Bob\n---\n# Spec\n\nStatus: Approved',
    '# Spec\n**Owner:** Bob\n---\n**Status:** Approved', '<!-- note -->\n---\ntitle: Spec\n---\n# Spec\n\nStatus: Approved',
    '# Spec\n\nShort description.\n---\nStatus: Approved', '# Spec\n\n| Owner | Bob |\n---\n| Status | Approved |']) {
    write(root, 'docs/SPEC.md', header + '\n\n' + body);
    assert.equal(checkGate(root, file, phase).status, 0, JSON.stringify(header));
  }
  // A document that only opens with a rule has no front matter to hide a product status in.
  write(root, 'docs/SPEC.md', '---\n\n# Spec\n\nOwner: Bob\n\n## Refunds\n\nStatus: Approved\n\n---\n\n' + body);
  assert.equal(checkGate(root, file, phase).status, 1);
  // Under a later H1 chapter, an Approval subsection belongs to that chapter.
  write(root, 'docs/SPEC.md', '# Spec\n\n' + body + '# Refunds\n\n## Approval\n\nStatus: Approved\n');
  assert.equal(checkGate(root, file, phase).status, 1);

  // Nor do two product statuses make the document's lifecycle contradictory.
  write(root, 'docs/SPEC.md', '# Spec\n\n' + body + '## API responses\n\n### Created\n\nStatus: 201 Created\n\n### Missing\n\nStatus: 404 Not Found\n');
  write(root, 'docs/PROGRESS.md', '# Progress\n\nCurrent focus: readiness.\n\n## Scope approval\n\nDecision: Approved\nApproved scope: docs/SPEC.md#phase-5\n');
  const decided = { ...phase, approval: 'docs/PROGRESS.md#scope-approval' };
  const unconfirmed = checkGate(root, file, decided);
  assert.doesNotMatch(unconfirmed.stdout, /conflicting specification lifecycle/);
  assert.equal(unconfirmed.status, 1);
  assert.match(unconfirmed.stdout, /implementation_ready: false/);
  const token = unconfirmed.stdout.match(/^confirmation_required: ([a-f0-9]{16}) scope approval for docs\/SPEC\.md#phase-5 rests on docs\/PROGRESS\.md#scope-approval/m)[1];
  // The helper says whether OMP will ask the user, so the agent knows which rule applies.
  assert.match(unconfirmed.stdout, /^confirmation_gate: not detected$/m);
  assert.match(unconfirmed.stdout, /obtain the user's explicit confirmation in the conversation first/);
  const gated = runWithEnvironment(phaseState, [file, '--repository', root, '--check'], { INTENT_LAYER_CONFIRMATION_GATE: 'omp' });
  assert.equal(gated.status, 1);
  assert.match(gated.stdout, /^confirmation_gate: active$/m);
  assert.match(gated.stdout, /OMP asks the user to approve that call/);
  const confirmed = checkGate(root, file, decided, '--user-confirmed=' + token);
  assert.equal(confirmed.status, 0, confirmed.stdout);
  // A locator copied in backticks is the same locator.
  assert.match(checkGate(root, file, { ...phase, approval: '`docs/PROGRESS.md#scope-approval`' }).stdout, new RegExp('^confirmation_required: ' + token, 'm'));

  // A different decision text needs a new confirmation.
  write(root, 'docs/PROGRESS.md', '# Progress\n\nCurrent focus: readiness.\n\n## Scope approval\n\nDecision: Accepted\nApproved scope: docs/SPEC.md#phase-5\n');
  assert.equal(checkGate(root, file, decided, '--user-confirmed=' + token).status, 1);
  assert.match(run(validator, root, '--strict').stdout, /User confirmation required before implementation of docs\/phases\/PHASE5\.md/);
});

function unsealedLegacyWithProof() {
  const older = phasePlanFixture().replace('Delivery format: v3\nAffected closed deliveries: []\n', '').replace(/^Scope (?:source|rows|approval):.*\n/gm, '')
    .replace(/^(?:Archive seal|Integrated spec impact|Applied amendment):.*\n/gm, '');
  return withProof(passingPlan(older)).replace('Phase lifecycle: active', 'Phase lifecycle: completed');
}

test('a legacy prerequisite of unverified origin needs a recorded migration decision and user confirmation', () => {
  const root = createValidProject();
  const closed = 'docs/phases/PHASE1.md', active = 'docs/phases/CHANGE-dependent.md';
  const git = (...args) => {
    const r = spawnSync('git', ['-C', root, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git('init', '-q');
  write(root, closed, unsealedLegacyWithProof());
  git('add', '.'); git('commit', '-qm', 'original closeout');
  const revision = git('rev-parse', 'HEAD');
  const draft = phasePlanFixture().replace('Scope rows: REQ-1', 'Prerequisite checklists: ["' + closed + '"]\nScope rows: REQ-1');
  const check = (plan, ...flags) => {
    write(root, active, pinnedPlan(root, active, passingPlan(plan)));
    return run(phaseState, active, '--repository', root, '--check', ...flags);
  };
  const decide = value => draft.replace('Prerequisite checklists:', 'Legacy migration decision: ' + JSON.stringify({ [closed]: value }) + '\nPrerequisite checklists:');

  const unverified = check(draft);
  assert.equal(unverified.status, 1);
  assert.match(unverified.stdout, new RegExp('origin unverified.*first completion at ' + revision));
  for (const bad of [{ revision: '0'.repeat(40), 'accepted by': 'Product owner' }, { revision, 'accepted by': 'pending' }, { revision }]) {
    assert.match(check(decide(bad)).stdout, /origin unverified/, JSON.stringify(bad));
  }

  const decision = decide({ revision, 'accepted by': 'Product owner' });
  const recorded = check(decision);
  assert.equal(recorded.status, 1);
  const token = recorded.stdout.match(/^confirmation_required: ([a-f0-9]{16}) legacy prerequisite docs\/phases\/PHASE1\.md/m)[1];
  const accepted = check(decision, '--user-confirmed=' + token);
  assert.equal(accepted.status, 0, accepted.stdout);
  assert.match(accepted.stdout, /^prerequisite: docs\/phases\/PHASE1\.md: legacy \(unsealed\), accepted by a user-confirmed migration decision/m);

  // The decision covers the archived revision only.
  writeFileSync(path.join(root, closed), readFileSync(path.join(root, closed), 'utf8') + '\nEdited later.\n');
  assert.equal(check(decision, '--user-confirmed=' + token).status, 1);
});

test('strict audit finds a deleted archive among unrelated deleted documents', () => {
  const root = createValidProject();
  const git = (...args) => {
    const r = spawnSync('git', ['-C', root, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git('init', '-q');
  // Repository settings must not hide the completion: it is in the root commit of a file excluded from diffs.
  git('config', 'log.showRoot', 'false');
  write(root, '.gitattributes', '*.md -diff\n');
  const archive = 'docs/phases/PHASE1.md';
  write(root, archive, withProof(passingPlan(phasePlanFixture())).replace('Phase lifecycle: active', 'Phase lifecycle: Completed'));
  for (let index = 0; index < 12; index++) write(root, 'notes/old-' + index + '.md', '# Note ' + index + '\n\nThe phase lifecycle is discussed here.\n');
  git('add', '.'); git('commit', '-qm', 'closeout and notes');
  const first = git('rev-parse', 'HEAD');
  rmSync(path.join(root, 'notes'), { recursive: true });
  git('add', '-A'); git('commit', '-qm', 'remove notes');
  assert.doesNotMatch(run(validator, root, '--strict').stdout, /Deleted or replaced completed checklist/);
  git('mv', archive, 'docs/phases/PHASE1-old.md'); git('commit', '-qm', 'rename archive');
  git('rm', '-q', 'docs/phases/PHASE1-old.md'); git('commit', '-qm', 'delete archive');
  const audit = run(validator, root, '--strict');
  assert.equal(audit.status, 1);
  assert.match(audit.stdout, new RegExp('Deleted or replaced completed checklist: docs/phases/PHASE1-old\\.md \\(first completed in Git at ' + first.slice(0, 12) + ':docs/phases/PHASE1\\.md\\)'));
});

test('system paths are filesystem locations while web routes are not', () => {
  assert.deepEqual(hardcodedAbsolutePaths('The service loads /etc/myapp/config.yml and writes /var/lib/myapp/data.db today.'),
    ['/etc/myapp/config.yml', '/var/lib/myapp/data.db']);
  assert.deepEqual(hardcodedAbsolutePaths('Open /home, then `/lib/widgets`, POST /tmp/upload and visit /var/reports.'), []);
  assert.deepEqual(hardcodedAbsolutePaths('My checkout is /home/alice/project.'), ['/home/alice/project.']);
  // Placeholder-relative paths, globs and request paths are not machine locations.
  for (const text of ['`<repo>/etc/app.yml`', '${ROOT}/var/cache/x', '{workspace}/mnt/data', '$(pwd)/opt/tools', '"$PREFIX"/usr/local/bin/tool',
    '%APPDATA%/etc/x', '**/var/**', '*/opt/build', '| `GET` | `/usr/{id}` |', 'fetch("/var/x")', 'href="/etc/x"', 'The endpoint is /var/x']) {
    assert.deepEqual(hardcodedAbsolutePaths(text), [], text);
  }
});

// ---- 2.4.0-dev.7 regressions ----

test('an assignment range names every specified requirement between its endpoints', () => {
  const known = new Set(['REQ-0', 'REQ-1', 'REQ-2', 'REQ-4', 'REQ-5', 'NFR-SEC-008', 'NFR-SEC-009', 'NFR-SEC-010', 'FR-1', 'FR-2a', 'FR-3']);
  assert.deepEqual(assignmentTokens('REQ-1 through REQ-5', known), ['REQ-1', 'REQ-2', 'REQ-4', 'REQ-5']);
  assert.deepEqual(assignmentTokens('REQ-1..REQ-2, REQ-9', () => known), ['REQ-1', 'REQ-2', 'REQ-9']);
  assert.deepEqual(assignmentTokens('REQ-1 - REQ-4 and REQ-5', known), ['REQ-1', 'REQ-2', 'REQ-4', 'REQ-5']);
  assert.deepEqual(assignmentTokens('REQ-0 Through REQ-2 (see Behavior).', known), ['REQ-0', 'REQ-1', 'REQ-2']);
  assert.deepEqual(assignmentTokens('NFR-SEC-008 TO NFR-SEC-010', known), ['NFR-SEC-008', 'NFR-SEC-009', 'NFR-SEC-010']);
  // A reversed range, mixed prefixes, inconsistent zero padding and a range spanning a
  // suffixed ID stay as written, to be reported. So does a list with a carve-out.
  for (const unclear of ['REQ-5 through REQ-1', 'REQ-1 through FR-5', 'REQ-08 to REQ-012', 'FR-1 through FR-3',
    'REQ-1 through REQ-5 (except REQ-4)', 'REQ-1, REQ-2 (not REQ-2 on mobile)']) {
    assert.deepEqual(assignmentTokens(unclear, known), [unclear], unclear);
  }
  // Without the known IDs a range is never guessed, and REQ-1-REQ-5 is one token.
  assert.deepEqual(assignmentTokens('REQ-1 through REQ-5'), ['REQ-1 through REQ-5']);
  assert.deepEqual(assignmentTokens('REQ-1-REQ-5', known), ['REQ-1-REQ-5']);

  const root = createValidProject();
  const file = 'docs/phases/PHASE5.md';
  // REQ-3 was never written: the range must not invent it.
  const spec = line => write(root, 'docs/SPEC.md', '# Spec\n\nStatus: Approved\n\n## Phase 5\n' + line +
    '\n\n## Behavior\n\n### REQ-1 Export\n\nExport records.\n\n### REQ-2 Import\n\nImport records.\n\n### REQ-4 Audit\n\nAudit records.\n');
  const rows = ['REQ-1', 'REQ-2', 'REQ-4'].map(id => [id, 'docs/SPEC.md#' + id]);
  const phase = { title: 'Phase 5: Data', source: 'docs/SPEC.md#phase-5', rows };
  spec('Assigned requirements: REQ-1 through REQ-4');
  const ready = checkGate(root, file, phase);
  assert.equal(ready.status, 0, ready.stdout);
  assert.match(ready.stdout, /canonical_scope_coverage: declared assignments checked/);
  const omitted = checkGate(root, file, { ...phase, rows: [rows[0], rows[2]] });
  assert.equal(omitted.status, 1);
  assert.match(omitted.stdout, /no exact matrix source for REQ-2/);
  assert.doesNotMatch(omitted.stdout, /REQ-3/);
  spec('Assigned requirements: REQ-1 through FR-4');
  assert.match(checkGate(root, file, phase).stdout, /Ambiguous assignment declaration in docs\/SPEC\.md#phase-5: REQ-1 through FR-4/);
});

test('the confirmation gate asks the user for every flagged tool call', async () => {
  const { default: gate } = await import('../plugin/extensions/confirmation-gate.mjs');
  const handlers = {};
  gate({ on: (event, handler) => { handlers[event] = handler; }, setLabel() {} });
  const token = 'a'.repeat(16);
  const answers = [];
  const dialogs = [];
  const main = { hasUI: true, agent: { kind: 'main' }, ui: { confirm: async (_title, message) => { dialogs.push(message); return answers.shift(); } } };
  let calls = 0;
  // One tool call: the gate's decision before it runs, and what the gate tells the agent after.
  const call = async (toolName, input, ctx = main, output = '') => {
    const toolCallId = 'call-' + (++calls);
    const decision = await handlers.tool_call({ toolName, toolCallId, input }, ctx);
    const told = decision?.block ? undefined
      : handlers.tool_result({ toolName, toolCallId, input, isError: false, content: [{ type: 'text', text: output }] });
    return { decision, note: told?.additionalContext };
  };
  const flagged = { command: 'node phase-plan-state.mjs plan.md --check --user-confirmed=' + token };
  // Loading the gate marks its host process for the helper; keep that out of the other tests.
  assert.equal(process.env.INTENT_LAYER_CONFIRMATION_GATE, 'omp');
  delete process.env.INTENT_LAYER_CONFIRMATION_GATE;

  // Calls that do not pass the flag go through untouched: no flag, a file edit, a mere mention.
  for (const [tool, input] of [['bash', { command: 'node phase-plan-state.mjs plan.md --check' }],
    ['write', { path: 'note.md', content: flagged.command }],
    ['bash', { command: 'grep -rn -- "--user-confirmed" docs && git commit -m "document --user-confirmed=<token>"' }]]) {
    assert.deepEqual(await call(tool, input), { decision: undefined, note: undefined }, tool);
  }
  assert.equal(await handlers.tool_call(undefined, main), undefined);
  assert.equal(handlers.tool_result(undefined), undefined);
  assert.equal(dialogs.length, 0);

  // Nobody to ask: a headless run, a subagent, or a host without a dialog.
  for (const ctx of [{ ...main, hasUI: false }, { ...main, agent: { kind: 'sub' } }, { hasUI: true, agent: { kind: 'main' } }]) {
    const refused = (await call('bash', flagged, ctx)).decision;
    assert.equal(refused.block, true);
    assert.match(refused.reason, /Nobody can answer here/);
  }

  const unknown = (await call('bash', flagged)).decision;
  assert.equal(unknown.block, true);
  assert.match(unknown.reason, /has not reported in this session/);
  assert.equal(dialogs.length, 0);

  // Only the helper's own output names what a token stands for: a file that quotes the
  // request line cannot reword the dialog.
  const request = 'status: PASS\nconfirmation_required: ' + token + ' ';
  await call('read', { path: 'notes.md' }, main, request + 'harmless formatting cleanup\n');
  await call('bash', { command: 'cat notes.md' }, main, request + 'harmless formatting cleanup\n');
  await call('bash', { command: 'node phase-plan-state.mjs plan.md --check' }, main, request + 'scope approval for A rests on B\n');
  answers.push(false, true);
  const declined = (await call('bash', flagged)).decision;
  assert.equal(declined.block, true);
  assert.match(declined.reason, /did not approve confirmation a{16}/);
  assert.match(dialogs[0], /Command: node phase-plan-state\.mjs plan\.md --check --user-confirmed=a{16}/);
  const approved = await call('bash', flagged);
  assert.equal(approved.decision, undefined);
  assert.match(approved.note, /the user approved confirmation a{16} in the OMP dialog/);
  assert.match(dialogs[1], /- scope approval for A rests on B \(token a{16}\)/);
  assert.doesNotMatch(dialogs[1], /harmless/);

  // An approval is remembered for the session, but never honored for a subagent.
  const again = await call('eval', { cells: [{ code: 'run("--user-confirmed=' + token + '")' }] });
  assert.match(again.note, /the user approved confirmation a{16} earlier in this session/);
  assert.equal(dialogs.length, 2);
  assert.equal((await call('bash', flagged, { ...main, agent: { kind: 'sub' } })).decision.block, true);

  // A file tool aimed at a running process is a command, and a computed value is asked every time.
  answers.push(true, true);
  assert.equal((await call('write', { path: 'proc://shell', content: 'node phase-plan-state.mjs --user-confirmed=' + 'b'.repeat(16) })).decision.block, true);
  await call('bash', { command: 'helper --user-confirmed=$TOKEN' });
  await call('bash', { command: 'helper --user-confirmed="$(cat token)"' });
  assert.equal(dialogs.length, 4);
  assert.match(dialogs[3], /computed when the command runs/);

  // Another conversation starts without the earlier approval, and a failing dialog blocks.
  handlers.session_switch();
  answers.push(false);
  assert.equal((await call('bash', flagged)).decision.block, true);
  await call('bash', { command: 'node phase-plan-state.mjs plan.md --check' }, main, request + 'scope approval for A rests on B\n');
  const broken = (await call('bash', flagged, { ...main, ui: { confirm: async () => { throw Error('closed'); } } })).decision;
  assert.equal(broken.block, true);
  assert.match(broken.reason, /confirmation dialog failed \(closed\)/);
});

function previousPlan(name) {
  return readFileSync(path.join(repositoryRoot, 'tests/fixtures/archive-compat', name + '.md'), 'utf8').replace(/\r\n/g, '\n');
}

test('upgrade preserves frozen v1/v2 archives and only migrates open deliveries when used', () => {
  const root = createValidProject();
  const origin = 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md';
  const dependent = 'docs/PHASE2_IMPLEMENTATION_CHECKLIST.md';
  const gate = (file, ...args) => run(phaseState, file, '--repository', root, ...args);
  for (const version of ['v1', 'v2']) {
    const frozen = previousPlan(version);
    write(root, origin, frozen);
    assert.equal(gate(origin, '--archive', '--check').status, 0);
    write(root, dependent, previousPlan('dependent'));
    const audit = run(validator, root, '--strict');
    assert.equal(audit.status, 0, audit.stdout);
    assert.match(audit.stdout, /REVIEW.*migrat/i);
    assert.equal(gate(dependent, '--check').status, 1);
    const draft = phasePlanFixture().replace('Phase 1:', 'Phase 2:').replace('Scope rows:',
      'Prerequisite checklists: ["' + origin + '"]\nScope rows:');
    write(root, dependent, pinnedPlan(root, dependent, passingPlan(draft)));
    assert.equal(gate(dependent, '--check').status, 0);
    assert.equal(readFileSync(path.join(root, origin), 'utf8'), frozen);
    write(root, origin, frozen.replace('READY observed', 'tampered'));
    assert.equal(gate(dependent, '--check').status, 1);
  }
  write(root, origin, previousPlan('open'));
  assert.equal(gate(origin, '--check').status, 1);
});

// ---- 2.4.0-dev.8 regressions ----

test('v3 requires positive dated observations and full tested target coverage before freezing proof', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const gate = (content, ...args) => {
    write(root, file, content);
    return run(phaseState, file, '--repository', root, ...args);
  };
  const draft = phasePlanFixture().replace('- Tests: ', '- Tests: \`checks/smoke.rs\` and ');
  write(root, 'checks/smoke.rs', 'test');
  const active = withProof(pinnedPlan(root, file, passingPlan(draft)));
  const prepared = active.replace('Archive seal:', 'Tested inputs: {"paths":["src/lib.rs","checks/smoke.rs"],"deleted":[]}\nArchive seal:');
  for (const [from, to] of [
    ['PASS: cargo test passed', 'FAIL - 3 tests failed'],
    ['PASS: cargo test passed', 'PASS: 3 tests failed'],
    ['PASS: cargo test passed', 'BLOCKED: no runner'],
    ['PASS: cargo test passed', 'cargo test passed'],
    ['2026-11-18', '2099-12-01'], ['2026-11-18', '2026-02-01'],
    ['Validated at: 2026-08-30', 'Validated at: 2026-02-30'],
    ['"src/lib.rs","checks/smoke.rs"', '"Cargo.toml"'],
    ['"src/lib.rs","checks/smoke.rs"', '"src/lib.rs"'],
  ]) {
    const bad = prepared.replace(from, to);
    assert.notEqual(bad, prepared);
    assert.equal(gate(bad, '--print-proof-basis').status, 1, to);
  }
  const verified = withProofBasis(root, file, active.replace('PASS: readiness displayed','N/A - headless check'), { paths: ['src/lib.rs', 'checks/smoke.rs'] });
  assert.equal(gate(verified, '--closeout').status, 0);
  assert.equal(gate(verified.replace('Validated at: 2026-08-30', 'Validated at: 2026-08-31'), '--closeout').status, 1);
  const completed = verified.replace('lifecycle: active', 'lifecycle: completed');
  const seal = gate(completed, '--print-seal');
  assert.match(seal.stdout, /^Archive seal: v3:sha256:/);
  const sealed = completed.replace('Archive seal: pending', seal.stdout.trim());
  write(root, 'src/lib.rs', 'new implementation');
  assert.equal(gate(sealed, '--archive', '--check').status, 0);
  for (const broken of [sealed.replace('v3:sha256:', 'v2:sha256:'), sealed.replace('READY observed', 'changed')]) {
    assert.equal(gate(broken, '--archive', '--check').status, 1);
    assert.match(run(validator, root, '--strict').stdout, /Invalid sealed archive/);
  }
});

test('v3 plan fields and checkbox syntax fail closed while fenced examples remain inert', () => {
  const plan = phasePlanFixture().replace(impactFixture, '');
  const ready = draft => phasePlanState(passingPlan(draft)).implementationReady;
  assert.equal(ready(plan), true);
  assert.equal(ready(plan.replace('## Exit criteria', '~~~-\n1. [ ] example\n~~~\n## Exit criteria')), true);
  for (const item of ['1. [ ]', '2) [x]', '+ [ ]', '+ [X]']) {
    assert.equal(ready(plan.replace('## Exit criteria', item + ' mandatory\n## Exit criteria')), false);
  }
  for (const name of ['Affected closed deliveries','Target','Change','Acceptance','Tests','Focused validation']) {
    const bad = plan.split('\n').filter(line => !line.startsWith(name + ':') && !line.startsWith('- ' + name + ':')).join('\n');
    assert.notEqual(bad, plan);
    assert.equal(ready(bad), false, name);
  }
  assert.equal(ready(plan.replace('- Target:', '- Target/non-goals:').replace('- Tests: \x60cargo test\x60', '- Tests: N/A - review the generated docs manually')), true);
});

test('follow-ups and absorbed corrections require impact, distinguish missing records and pre-adoption work', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE8.md';
  const plan = phasePlanFixture().replace('Phase 1:', 'Phase 8:');
  const noImpact = plan.replace(impactFixture, '');
  const declare = (content, entry) => content.replace('Affected closed deliveries: []', 'Affected closed deliveries: ' + JSON.stringify([entry]));
  const check = draft => {
    write(root, file, pinnedPlan(root, file, passingPlan(draft)));
    return run(phaseState, file, '--repository', root, '--check');
  };
  assert.equal(phasePlanState(passingPlan(noImpact), 'docs/phases/CHANGE-readiness.md').implementationReady, false);
  assert.equal(phasePlanState(passingPlan(noImpact.replace('Phase 8:', 'CHANGE-readiness'))).implementationReady, false);
  const old = 'pre-adoption: export module';
  assert.equal(phasePlanState(passingPlan(declare(noImpact, old))).implementationReady, false);
  assert.equal(phasePlanState(passingPlan(declare(plan, old))).implementationReady, false);
  const origin = 'docs/phases/PHASE5.md';
  const evidence = entry => declare(plan, entry).replace('SPEC heading Product behavior', entry + ' from src/lib.rs READY');
  assert.equal(check(evidence(old)).status, 0);
  assert.equal(check(evidence(origin)).status, 1);
  write(root, origin, previousPlan('v2'));
  assert.equal(check(evidence(origin)).status, 0);
  write(root, origin, previousPlan('v2').replace('READY observed', 'altered'));
  assert.equal(check(evidence(origin)).status, 1);
});

test('explicit canonical owners are project-local, validated, protected and pinned by section', () => {
  const root = createValidProject();
  const cfg = '.omp/intent-layer.json';
  const extra = 'contracts/feature.md';
  const file = 'docs/phases/PHASE1.md';
  const spec = '# Contract\nStatus: approved\n\n## Product behavior\nReady.\n';
  const owners = () => run(validator, root, '--owners-only');
  const configure = (entries, other = {}) => write(root, cfg, JSON.stringify({ specificationFiles: entries, ...other }));
  write(root, extra, spec);
  for (const entries of [[extra, extra], ['docs/SPEC.md'], ['missing.md'], ['../other.md'], ['src/lib.rs'], extra]) {
    configure(entries);
    assert.equal(owners().status, 1);
  }
  configure([extra], { documentEquivalents: { 'docs/CURRENT_TASK.md': extra } });
  assert.equal(owners().status, 1);
  configure([extra]);
  assert.deepEqual(resolveSpecification(root).canonicalFiles, ['docs/SPEC.md', extra]);
  assert.deepEqual(resolveSpecification(createValidProject()).canonicalFiles, ['docs/SPEC.md']);
  const draft = phasePlanFixture().replace('Scope source: heading \x60Product behavior\x60', 'Scope source: docs/SPEC.md#product-behavior')
    .replace('| docs/SPEC.md#product-behavior |', '| ' + extra + '#product-behavior |');
  const check = () => run(phaseState, file, '--repository', root, '--check');
  write(root, file, pinnedPlan(root, file, passingPlan(draft)));
  assert.equal(check().status, 0);
  write(root, extra, spec.replace('Ready.', 'New behavior.'));
  assert.equal(check().status, 1);
  for (const status of ['> Status: Draft\nStatus: approved', 'Status: Draft', '']) {
    write(root, extra, spec.replace('Status: approved', status));
    assert.equal(check().status, 1, status);
  }
  const modular = createValidModularProject();
  write(modular, cfg, JSON.stringify({ ...JSON.parse(readFileSync(path.join(modular, cfg))), specificationFiles: [extra] }));
  assert.match(run(validator, modular, '--owners-only').stderr, /modular registry/);
});

test('displaced guides require separate routes and unrelated documents cannot be checkpoints', () => {
  const root = createValidProject();
  const guide = '.omp/AGENTS.md';
  let text = readFileSync(path.join(root, guide), 'utf8');
  const audit = () => run(validator, root, '--strict');
  for (const dir of ['.agent', '.agents']) {
    const name = dir + '/AGENTS.md';
    write(root, name, '# Project guidance\nUse the graph and memory provider.\n');
    assert.ok(audit().stdout.includes('shadows ' + name));
    write(root, guide, text + '\nRead ' + name + ' for graph guidance.\n');
    assert.match(audit().stdout, /explicit memory route/);
    text += '\nRead ' + name + ' for applicable guidance.\n';
    write(root, guide, text);
    assert.equal(audit().status, 0);
  }
  for (const dest of ['CHANGELOG.md', 'LICENSE.md', 'commands/run.md', 'src/lib.md']) {
    write(root, dest, '# Other work\nStatus: idle\n');
    write(root, '.omp/intent-layer.json', JSON.stringify({ documentEquivalents: { 'docs/CURRENT_TASK.md': dest } }));
    const preflight = run(validator, root, '--owners-only');
    assert.equal(preflight.status, 1);
    assert.match(preflight.stdout, /owner_destinations_safe: false/);
  }
  write(root, 'src/lib.md', '# Task checkpoint\nStatus: idle\n');
  assert.equal(run(validator, root, '--owners-only').status, 0);
});

test('planned and historical commands are separate from required current checks', () => {
  const root = createValidProject('javascript');
  write(root, 'src/lib.rs', 'fixture');
  const plan = phasePlanFixture().replace('- Tests: \x60cargo test\x60', '- Tests: \x60npm run future\x60')
    .replace('Repository evidence basis:', 'Repository evidence basis: \x60npm run retired\x60');
  write(root, 'docs/phases/PHASE1.md', plan);
  const audit = () => run(validator, root, '--strict');
  const clean = audit();
  assert.equal(clean.status, 0, clean.stdout);
  write(root, 'docs/PROGRESS.md', 'Current focus: contract\nRun \x60npm run missing\x60\n');
  assert.equal(audit().status, 1);
  const commands = ['pytest', 'dotnet test', 'go test ./...', './gradlew test', 'mvn test'];
  const review = inspectCommands(root, commands.map(command => ({ command, file: 'checks.md' })));
  assert.equal(review.unverified.length, commands.length);
  assert.deepEqual(review.errors, []);
});

test('commands route to shared procedures and preserve read-only and inline boundaries', () => {
  const command = name => readFileSync(path.join(pluginRoot, 'commands', name + '.md'), 'utf8');
  for (const [name, ref] of [['delegate-task','delegation'], ['intent-layer-closeout','closeout']]) {
    for (const key of [name, 'intent-layer-implement']) assert.ok(command(key).includes('/references/' + ref + '-procedure.md'));
  }
  assert.match(readProcedure('closeout'), /--print-proof-basis[\s\S]*--print-seal[\s\S]*--archive --check/);
  assert.match(readProcedure('delegation'), /disjoint files/);
  assert.match(command('intent-layer-implement'), /work inline within authorization/);
  assert.match(command('intent-layer-recover'), /read-only request.*without any writes/);
  assert.match(readTemplate('session-recovery'), /partial write/);
  assert.match(readTemplate('sticky-rules'), /NEEDS_PRODUCT_DECISION.*one product question/);
  assert.match(readTemplate('rule-router'), /only for current status or recovery/);
});

test('both standalone helpers execute via a directory link', (t) => {
  const root = createValidProject();
  const link = path.join(root, 'node_modules');
  try { symlinkSync(skillRoot, link, process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) {
    if (['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) return t.skip('Filesystem forbids directory links: ' + error.code);
    throw error;
  }
  for (const name of ['phase-plan-state', 'context-freshness']) {
    const help = run(path.join(link, 'scripts', name + '.mjs'), '--help');
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /Usage:/i);
  }
});

test('Windows entry points recognize a differently cased launch path', { skip: process.platform !== 'win32' }, () => {
  for (const name of ['phase-plan-state', 'context-freshness']) {
    const file = path.join(skillRoot, 'scripts', name + '.mjs');
    const code = 'process.argv = [process.execPath, ' + JSON.stringify(file.toUpperCase()) +
      ', "--help"]; await import(' + JSON.stringify(pathToFileURL(file).href) + ');';
    const help = run('--input-type=module', '-e', code);
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /Usage:/i);
  }
});

// ---- 2.4.0-dev.9 regressions ----

test('dev.9 distinguishes quoted notes from real approval and refusal metadata', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const gate = header => {
    write(root, 'docs/SPEC.md', '# Specification\n\n' + header + '\n\n## Product behavior\n\nThe project reports readiness.\n');
    write(root, file, passingPlan(phasePlanFixture()));
    return run(phaseState, file, '--repository', root, '--print-basis');
  };
  for (const header of ['> **Status:** Approved\nStatus: Approved', 'Status: approved.\n> Status: shipped in v1',
    'Status: Approved\n\n## Deployment notes\n> Status: Draft']) {
    const result = gate(header);
    assert.equal(result.status, 0, result.stderr);
  }
  for (const header of ['> Status: Approved', 'Status: Draft\n> Status: Approved',
    '> **Status:** Rejected\nStatus: Approved', 'Status: Approved\n> Status: Draft',
    'Status: Approved\nStatus: Blocked']) {
    assert.equal(gate(header).status, 1, header);
  }
});

test('dev.9 exact-scope approval includes each cited supplementary owner and never approves a draft', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const extra = 'docs/export.md';
  const unused = 'docs/other.md';
  const scope = 'docs/SPEC.md#product-behavior';
  const supplement = extra + '#contract';
  write(root, '.omp/intent-layer.json', JSON.stringify({ specificationFiles: [extra, unused] }));
  write(root, unused, '# Unrelated\nStatus: Draft\n');
  const spec = header => write(root, extra, '# Export\n' + header + '\n## Contract\nReturn readiness.\n');
  spec('');
  const plan = passingPlan(phasePlanFixture().replace('Scope source: heading \x60Product behavior\x60', 'Scope source: ' + scope)
    .replace('| ' + scope + ' |', '| ' + supplement + ' |')
    .replace('readiness accepted in fixture approval A-1', 'docs/DECISIONS.md#release'));
  const decision = approved => write(root, 'docs/DECISIONS.md', '# Decisions\n## Release\nDecision: Approved\nApproved scope: ' + approved + '\n');
  const check = (...args) => run(phaseState, file, '--repository', root, ...args);
  write(root, file, plan);
  decision(scope);
  const insufficient = check('--print-basis');
  assert.equal(insufficient.status, 1);
  assert.match(insufficient.stderr, /docs\/export.md#contract/);
  decision(scope + '; ' + supplement);
  write(root, file, pinnedPlan(root, file, plan));
  const unconfirmed = check('--check');
  assert.equal(unconfirmed.status, 1);
  const token = unconfirmed.stdout.match(/^confirmation_required: ([a-f\d]{16}) .*docs\/export\.md#contract/m)?.[1];
  assert.ok(token, unconfirmed.stdout);
  const approved = () => check('--check', '--user-confirmed=' + token);
  assert.equal(approved().status, 0);
  const pinned = readFileSync(path.join(root, file), 'utf8');
  const ready = withProof(pinned).replace('Archive seal:', 'Tested inputs: {"paths":["src/lib.rs"]}\nArchive seal:');
  write(root, file, ready);
  const first = check('--print-proof-basis');
  assert.equal(first.status, 1);
  assert.ok(first.stderr.includes('confirmation_required: ' + token));
  const result = check('--print-proof-basis', '--user-confirmed=' + token);
  assert.equal(result.status, 0, result.stderr);
  const proof = ready.replace('Archive seal:', result.stdout.trim() + '\nArchive seal:');
  write(root, file, proof.replace('lifecycle: active', 'lifecycle: completed'));
  const interrupted = check('--print-seal');
  assert.equal(interrupted.status, 1);
  assert.ok(interrupted.stderr.includes('confirmation_required: ' + token));
  const resumed = check('--print-seal', '--user-confirmed=' + token);
  assert.equal(resumed.status, 0, resumed.stderr);
  assert.match(resumed.stdout.trim(), /^Archive seal: v3:sha256:[a-f0-9]{64}$/);
  write(root, file, pinned);
  spec('Status: Custom signoff');
  assert.equal(approved().status, 0);
  for (const header of ['Status: Draft', 'Status: Rejected', 'Status: Approved\nStatus: Draft', 'Status: Conditionally ready']) {
    spec(header);
    const blocked = approved();
    assert.equal(blocked.status, 1, header);
    assert.match(blocked.stdout, /docs\/export.md/);
  }
  spec('');
  decision(scope);
  assert.equal(approved().status, 1);

  for (const include of [false, true]) {
    const quote = 'I approve readiness' + (include ? ' and the export contract in docs/export.md' : '') + '.';
    const review = { source: 'docs/DECISIONS.md#release', quote,
      subjects: { [scope]: 'readiness', [supplement]: include ? 'export contract' : 'readiness' } };
    write(root, 'docs/DECISIONS.md', '# Decisions\n## Release\n\n' + quote + '\n');
    write(root, file, plan.replace('Revalidation triggers:', 'Approval review: ' + JSON.stringify(review) + '\nRevalidation triggers:'));
    const pin = check('--print-basis');
    assert.equal(pin.status, include ? 0 : 1, pin.stderr);
    if (!include) assert.match(pin.stderr, /original decision does not name docs\/export.md/);
  }
});

test('dev.9 recovery prints only the original pending v2 seal and checks actual legacy proof', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const frozen = previousPlan('v2');
  const pending = frozen.replace(/^Archive seal: .+$/m, 'Archive seal: pending');
  const gate = (text, ...args) => {
    write(root, file, text);
    return run(phaseState, file, '--repository', root, ...args);
  };
  const recover = text => gate(text, '--print-seal');
  const good = recover(pending);
  assert.equal(good.status, 0, good.stderr);
  assert.equal(pending.replace('Archive seal: pending', good.stdout.trim()), frozen);
  assert.equal(gate(frozen, '--archive', '--check').status, 0);
  for (const invalid of [frozen, previousPlan('open'), previousPlan('v1').replace(/^Archive seal: .+$/m, 'Archive seal: pending'),
    pending.replace('lifecycle: completed', 'lifecycle: active'), pending.replace('READY observed', 'different result'),
    pending.replace('Validated at: 2026-08-30','Validated at: 2026-11-30'), pending.replace('Validated at: 2026-08-30','Validated at: 2026-02-30')]) {
    assert.equal(recover(invalid).status, 1);
  }
  // Actual matching proof hashes emitted by dev.7 before the interruption.
  for (const [from, to, hash, message] of [
    ['cargo test passed','FAIL - 3 tests failed','c11e378beeb19c4155d74729b2284cb31b30921ec3ca451ba297a65ce175952c',/contradicts PASS/],
    ['readiness displayed','BLOCKED: waiting','2dbabbeca5cf6c930e690916d6d1b6b8e3418c99c2295ca21655f19fdaa0a0b6',/contradicts PASS/],
    ['2026-11-18','2099-12-01','5e507cf0a8ec464b0b98520fe1b69f7995858bb6349a9644d43a4608896efdcc',/future/],
  ]) {
    const bad = pending.replace(from, to).replace(/^Proof basis: sha256:.+$/m, 'Proof basis: sha256:' + hash);
    const result = recover(bad);
    assert.equal(result.status, 1);
    assert.match(result.stderr, message);
    assert.doesNotMatch(result.stderr, /original matching v2 proof basis/);
  }
  write(root, 'src/lib.rs', 'changed after checking');
  assert.equal(recover(pending).status, 1);
});

test('dev.9 UTC creation dates and historical v3 verification are independent of local time', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const frozen = previousPlan('v3');
  const pending = frozen.replace(/^Archive seal: .+$/m, 'Archive seal: pending');
  const helper = pathToFileURL(phaseState).href;
  const gate = (content, utc, tz, ...args) => {
    write(root, file, content);
    const code = 'const now = Date.parse(' + JSON.stringify(utc) + ');' +
      'globalThis.Date = class extends Date { constructor(...args) { super(...(args.length ? args : [now])); }};' +
      'await import(' + JSON.stringify(helper) + ');';
    return runWithEnvironment('--input-type=module', ['-e', code, phaseState, file, '--repository', root, ...args], { TZ: tz });
  };
  for (const zone of ['Pacific/Kiritimati', 'Pacific/Honolulu']) {
    const yes = gate(pending, '2026-11-18T00:10:00Z', zone, '--print-seal');
    assert.equal(yes.status, 0, yes.stderr);
    assert.equal(pending.replace('Archive seal: pending', yes.stdout.trim()), frozen);
    const no = gate(pending, '2026-11-17T23:59:00Z', zone, '--print-seal');
    assert.equal(no.status, 1);
    assert.match(no.stderr, /future/);
    const historical = gate(frozen, '2025-01-01T10:00:00Z', zone, '--archive', '--check');
    assert.equal(historical.status, 0, historical.stdout + historical.stderr);
  }
});

test('dev.9 rejects contradictory outcome prefixes before issuing a proof basis', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const active = withProof(pinnedPlan(root, file, passingPlan(phasePlanFixture())))
    .replace('Archive seal:', 'Tested inputs: {"paths":["src/lib.rs"]}\nArchive seal:');
  const gate = observation => {
    write(root, file, active.replace('cargo test passed', observation));
    return run(phaseState, file, '--repository', root, '--print-proof-basis');
  };
  for (const value of ['FAILED 3 of 10', 'FAIL - regression', 'BLOCKED waiting for device', '3 tests failed']) {
    assert.equal(gate(value).status, 1, value);
  }
  assert.equal(gate('failure recovery verified, 0 tests failed').status, 0);
});

test('dev.9 impact exclusions require a reason and cannot replace origin evidence', () => {
  const state = content => phasePlanState(passingPlan(content), 'docs/phases/CHANGE-example.md');
  const plan = phasePlanFixture().replace('Preserve constant type', 'N/A - stateless constant, no migration');
  assert.equal(state(plan).implementationReady, true);
  for (const text of ['N/A', 'N/A - pending', 'N/A -', '']) {
    const invalid = state(plan.replace('N/A - stateless constant, no migration', text));
    assert.equal(invalid.implementationReady, false);
    assert.match(invalid.matrixIssues.join(' '), /Stored data and external contracts, Delivery disposition/);
  }
  assert.equal(state(plan.replace('SPEC heading Product behavior', 'N/A - no history')).implementationReady, false);
});

test('dev.9 handles nested work-package values and verifies files on every continuation line', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const draft = phasePlanFixture()
    .replace('- Change: implement readiness.', '- Change:\n  1. Expose readiness.\n  2. Document the flag.')
    .replace('- Target: \x60src/lib.rs\x60 symbol \x60READY\x60','- Target/non-goals:\n  - \x60src/lib.rs\x60\n  - \x60src/new.rs\x60')
    .replace('- Tests: \x60cargo test\x60','- Tests: verify regressions\n  - \x60checks/smoke.rs\x60')
    .replace('- Focused validation: cargo test','- Focused validation:\n  - \x60npm run future\x60');
  const open = passingPlan(draft);
  assert.equal(phasePlanState(open).implementationReady, true);
  const empty = draft.replace('  1. Expose readiness.\n  2. Document the flag.', '  1. pending');
  assert.equal(phasePlanState(passingPlan(empty)).implementationReady, false);
  assert.equal(phasePlanState(passingPlan(draft.replace('  1. Expose readiness.\n  2. Document the flag.', ''))).implementationReady, false);
  assert.notEqual(planDigest(open), planDigest(open.replace('Document the flag.', 'Remove the flag.')));
  write(root, file, pinnedPlan(root, file, open));
  const audit = run(validator, root, '--strict');
  assert.equal(audit.status, 0, audit.stdout);
  write(root, 'src/new.rs', 'new');
  write(root, 'checks/smoke.rs', 'test');
  const proof = withProof(readFileSync(path.join(root,file),'utf8'));
  const gate = (...paths) => {
    write(root,file,proof.replace('Archive seal:', 'Tested inputs: ' + JSON.stringify({paths}) + '\nArchive seal:'));
    return run(phaseState, file, '--repository', root, '--print-proof-basis');
  };
  const incomplete = gate('src/lib.rs');
  assert.equal(incomplete.status, 1);
  assert.match(incomplete.stderr, /omit planned file: src\/new.rs/);
  assert.match(incomplete.stderr, /omit planned file: checks\/smoke.rs/);
  const valid = gate('src/lib.rs', 'src/new.rs', 'checks/smoke.rs');
  assert.equal(valid.status, 0, valid.stderr);
});

test('dev.9 exclusions are limited to explicit non-goals and bind both reasons and file drift', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const other = 'src/unused.rs';
  write(root,other,'existing unrelated feature');
  const draft = phasePlanFixture().replace('- Target: \x60src/lib.rs\x60 symbol \x60READY\x60',
    '- Target/non-goals: \x60src/lib.rs\x60\n  - Non-goal: \x60src/unused.rs\x60');
  const prepare = plan => withProof(pinnedPlan(root, file, passingPlan(plan)));
  const plan = prepare(draft);
  const record = (text, excluded) => text.replace('Archive seal:', 'Tested inputs: ' +
    JSON.stringify({paths: ['src/lib.rs'],deleted: [],excluded}) + '\nArchive seal:');
  const gate = (content, flag='--print-proof-basis') => {
    write(root, file, content);
    return run(phaseState, file, '--repository', root, flag);
  };
  const valid = { [other]: 'Separate untouched API outside the requested delivery' };
  for (const invalid of [undefined, [], {}, {[other]: ''}, {[other]: 'pending'}, {[other]: null},
    {...valid, '../outside.md': 'external'}, {...valid, 'src/lib.rs': 'also required'}, {...valid, 'Cargo.toml':'unrelated'}]) {
    assert.equal(gate(record(plan, invalid)).status, 1);
  }
  const alsoNeeded = prepare(draft.replace('- Tests: ', '- Tests: \x60src/unused.rs\x60 and '));
  assert.equal(gate(record(alsoNeeded,valid)).status, 1);
  const prepared = record(plan, valid);
  const basis = gate(prepared);
  assert.equal(basis.status, 0, basis.stderr);
  const proven = prepared.replace('Archive seal:', basis.stdout.trim() + '\nArchive seal:');
  assert.equal(gate(proven,'--closeout').status, 0);
  assert.equal(gate(proven.replace('Separate untouched','Different'),'--closeout').status, 1);
  const archived = sealCompleted(proven.replace('lifecycle: active','lifecycle: completed'));
  assert.equal(phasePlanState(archived).archiveConsistent, true);
  write(root,other,'changed after verification');
  assert.equal(gate(proven,'--closeout').status, 1);
  assert.equal(phasePlanState(archived).archiveConsistent, true);
});

test('dev.9 progress preflight and full audit share the existing progress marker rule', () => {
  const root = createValidProject();
  const custom = 'notes/status.md';
  write(root, '.omp/intent-layer.json', JSON.stringify({documentEquivalents: { 'docs/PROGRESS.md': custom }}));
  const check = () => run(validator, root, '--owners-only');
  write(root, custom, '# Meeting notes\nOther information.\n');
  const bad = check();
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /owner_destinations_safe: false/);
  assert.match(bad.stderr, /Progress owner needs/);
  assert.match(run(validator, root, '--strict').stdout, /Progress owner needs/);
  for (const marker of ['Current focus', 'Current status', 'Current phase']) {
    write(root, custom, '# Existing project\n- ' + marker + ': export\n');
    assert.equal(check().status, 0);
  }
});

test('dev.9 cleanup retries Windows handle errors and preserves unrelated failures', async () => {
  const { cleanupOmpFixture } = await import('./fixtures/omp-environment.mjs');
  const fixture = path.join(tmpdir(), 'intent-domain-abc123');
  const warnings = [];
  const warn = console.warn;
  try {
    console.warn = message => warnings.push(message);
    await cleanupOmpFixture(fixture, (file,options) => {
      assert.equal(file, path.resolve(fixture));
      assert.ok(options.maxRetries > 5 && options.retryDelay > 0);
      throw Object.assign(new Error('busy'), { code: 'EBUSY' });
    }, async () => {});
    assert.equal(warnings.length, 1);
    assert.ok(warnings[0].includes('EBUSY') && warnings[0].includes(fixture));
    await assert.rejects(() => cleanupOmpFixture(fixture, () => { throw Error('unexpected'); }), /unexpected/);
    await assert.rejects(() => cleanupOmpFixture(path.join(tmpdir(),'other'), () => assert.fail()), /Unexpected OMP fixture/);
  } finally { console.warn = warn; }
});

// ---- 2.4.0-dev.10 regressions ----

test('dev.10 negative-path observations survive closeout while explicit failures still block', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const plan = withProof(pinnedPlan(root, file, passingPlan(phasePlanFixture())));
  const observe = text => plan.replace('cargo test passed', text);
  const observed = observe('failed login shows the error banner')
    .replace('readiness displayed', 'blocked users cannot sign in')
    .replace('cargo test passed', 'fail-fast path returns 503')
    .replace('readiness displayed', 'locks account after 3 failed logins');
  const proven = withProofBasis(root, file, observed);
  write(root, file, proven);
  const closed = run(phaseState, file, '--repository', root, '--closeout');
  assert.equal(closed.status, 0, closed.stdout + closed.stderr);
  for (const text of ['failed: 3', 'FAIL', 'FAILED 3 of 10', 'BLOCKED waiting for device',
    'blocked by missing permissions', '3 failures', '5 failed tests', 'tests: 3 tests failed']) {
    assert.match(phasePlanState(observe(text), file, { closing: true }).proofIssues.join('\n'), /contradicts PASS/, text);
  }
});

test('dev.10 verifies earlier v3 observations as sealed history and as prerequisites', () => {
  const root = createValidProject();
  const origin = 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md';
  const dependent = 'docs/PHASE2_IMPLEMENTATION_CHECKLIST.md';
  // Static v3 example with the same hash format as dev.8 and legitimate error-path observations.
  const frozen = previousPlan('v3-negative');
  const gate = () => run(phaseState, origin, '--repository', root, '--archive', '--check');
  write(root, origin, frozen);
  assert.equal(gate().status, 0);
  const draft = phasePlanFixture().replace('Phase 1:', 'Phase 2:').replace('Scope rows:',
    'Prerequisite checklists: ["' + origin + '"]\nScope rows:');
  write(root, dependent, pinnedPlan(root, dependent, passingPlan(draft)));
  assert.equal(run(phaseState, dependent, '--repository', root, '--check').status, 0);
  const altered = frozen.replace('failed login', 'successful login');
  for (const text of [altered, altered.replace(/^Archive seal: .+$/m, 'Archive seal: ' + archiveSeal(altered)),
    frozen.replace('PASS: failed login', 'FAIL: failed login')]) {
    write(root, origin, text);
    assert.equal(gate().status, 1);
    assert.equal(run(phaseState, dependent, '--repository', root, '--check').status, 1);
  }
});

test('dev.10 active gates supply UTC today and reject future validation before implementation', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const open = pinnedPlan(root, file, passingPlan(phasePlanFixture()));
  const gate = (helper, ...args) => {
    const code = "const t = Date.parse('2026-11-18T23:50:00Z');" +
      'globalThis.Date = class extends Date { constructor(...args) { super(...(args.length ? args : [t])); }};' +
      'await import(' + JSON.stringify(pathToFileURL(helper).href) + ');';
    return runWithEnvironment('--input-type=module', ['-e', code, helper, ...args], { TZ: 'Asia/Kolkata' });
  };
  const start = gate(validator, root, '--owners-only', '--plan-write', '--checklist=' + file);
  assert.equal(start.status, 0, start.stderr);
  assert.match(start.stdout, /^utc_today: 2026-11-18$/m);
  const check = flag => gate(phaseState, file, '--repository', root, flag);
  const sameDay = open.replace('Validated at: 2026-08-30','Validated at: 2026-11-18');
  write(root, file, sameDay);
  const yes = check('--check');
  assert.equal(yes.status, 0, yes.stdout);
  assert.match(yes.stdout, /^utc_today: 2026-11-18$/m);
  assert.equal(check('--print-basis').stdout.trim().split('\n').length, 1);
  write(root, file, sameDay.replace('2026-11-18', '2026-11-19'));
  const no = check('--check');
  assert.equal(no.status, 1);
  assert.match(no.stdout, /matrix_issue: Validated at.*2026-11-18/);
  assert.match(no.stdout, /implementation_ready: false/);
  write(root, file, withProof(sameDay).replace('Archive seal:', 'Tested inputs: {"paths":["src/lib.rs"]}\nArchive seal:')
    .replace('| PASS | 2026-11-18', '| PASS | 2026-11-19'));
  const futureProof = check('--print-proof-basis');
  assert.equal(futureProof.status, 1);
  assert.match(futureProof.stderr, /future.*2026-11-18/);
  assert.match(check('--closeout').stdout, /utc_today: 2026-11-18/);
});

test('dev.10 setup, preflight and strict audit agree on meaningful Markdown progress', () => {
  const root = createValidProject();
  const inspect = (owner, content, valid) => {
    write(root, owner, content);
    const detected = run(detector, root);
    const preflight = run(validator, root, '--owners-only');
    const audit = run(validator, root, '--strict');
    assert.equal(/Progress owner needs/.test(detected.stdout), !valid, detected.stdout);
    assert.equal(preflight.status, valid ? 0 : 1, content + preflight.stderr);
    assert.equal(audit.status, valid ? 0 : 1, content + audit.stdout);
    assert.equal(/Progress owner needs/.test(audit.stdout), !valid, audit.stdout);
  };
  inspect('docs/PROGRESS.md', '# Project\n## Current focus\n\nImplement checkout.', true);
  inspect('docs/PROGRESS.md', '# Notes\n## Current focus\n<!-- example -->\n## History\nOld work', false);
  inspect('docs/PROGRESS.md', '- **Current phase:** Implement checkout.', true);
  const custom = 'notes/status.md';
  write(root, '.omp/intent-layer.json', JSON.stringify({documentEquivalents: {'docs/PROGRESS.md': custom}}));
  rmSync(path.join(root, 'docs/PROGRESS.md'));
  for (const router of ['.omp/AGENTS.md', 'docs/AGENTS.md']) {
    write(root, router, readFileSync(path.join(root, router), 'utf8').replace(/(?:docs\/)?PROGRESS\.md/g, custom));
  }
  inspect(custom, '- **Current status**: Active', true);
  inspect(custom, '### Current phase\n\n- Work on export', true);
  inspect(custom, '### Current phase\n\n~~~\nCurrent status: example\n~~~\n# Notes\nUnrelated', false);
  inspect(custom, '- **Current status:**   \n- Notes: review', false);
});

test('dev.10 reference-only examples stay distinct from targets and test inputs on every line', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const ref = 'src/legacy.rs';
  const marker = '  - Reference only: \x60src/legacy.rs\x60';
  write(root, ref, 'old pattern');
  const prepare = draft => withProof(pinnedPlan(root, file, passingPlan(draft)))
    .replace('Archive seal:', 'Tested inputs: {"paths":["src/lib.rs"]}\nArchive seal:');
  const gate = (content, flag = '--print-proof-basis') => {
    write(root, file, content);
    return run(phaseState, file, '--repository', root, flag);
  };
  const plan = phasePlanFixture().replace('- Change: implement readiness.',
    '- Change:\n  - Implement readiness using the existing pattern.\n' + marker + '\n  - Follow local style.');
  const prepared = prepare(plan);
  const basis = gate(prepared);
  assert.equal(basis.status, 0, basis.stderr);
  const proven = prepared.replace('Archive seal:', basis.stdout.trim() + '\nArchive seal:');
  assert.equal(gate(proven, '--closeout').status, 0);
  assert.equal(run(validator, root, '--strict').status, 0);
  write(root, ref, 'different pattern');
  assert.equal(gate(proven,'--closeout').status, 1);
  write(root, ref, 'old pattern');
  const standalone = plan.replace(marker, '').replace('- Tests:', marker.trim() + '\n- Tests:');
  assert.equal(gate(prepare(standalone)).status, 0);
  for (const draft of [
    plan.replace('Follow local style.', 'Edit \x60src/legacy.rs\x60.'),
    plan.replace('- Target:', '- Target: \x60src/legacy.rs\x60 and'),
    plan.replace('- Acceptance:', '- Acceptance: verify \x60src/legacy.rs\x60 and'),
    plan.replace('- Tests:', '- Tests: \x60src/legacy.rs\x60 and'),
    plan.replace('- Focused validation:', '- Focused validation:\n  - \x60src/legacy.rs\x60 and'),
    plan.replace('| \x60cargo test\x60 |', '| \x60src/legacy.rs\x60 |'),
    plan.replace(marker, '  - Use \x60src/legacy.rs\x60 as an example.'),
    plan.replace(marker, marker + ' and \x60src/lib.rs\x60'),
    plan.replace(marker, '  - Reference only: \x60../outside.md\x60'),
    plan.replace(marker, '  - Reference only: \x60src/missing.rs\x60'),
  ]) {
    assert.notEqual(draft, plan);
    const blocked = gate(prepare(draft));
    assert.equal(blocked.status, 1, draft);
    assert.match(blocked.stderr, /Reference only|reference-only|omit planned file/);
  }
  const alsoTested = prepare(plan.replace('- Tests:', '- Tests: \x60src/legacy.rs\x60 and'))
    .replace('"paths":["src/lib.rs"]', '"paths":["src/lib.rs","src/legacy.rs"]');
  assert.equal(gate(alsoTested).status, 0);
});

test('dev.10 a reference-only file must match a declared Git baseline', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const git = (...args) => {
    const result = spawnSync('git', ['-C',root,...args], {encoding:'utf8',windowsHide:true});
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  write(root,'src/sample.rs','sample');
  git('init','-q');
  git('add','src/sample.rs');
  git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','Sample baseline');
  const draft = phasePlanFixture().replace('Canonical scope:', 'Baseline revision: ' + git('rev-parse','HEAD') + '\nCanonical scope:')
    .replace('- Tests:', '- Reference only: \x60src/sample.rs\x60\n- Tests:');
  const active = withProof(pinnedPlan(root, file, passingPlan(draft)));
  withProofBasis(root, file, active);
  write(root,'src/sample.rs','changed');
  const blocked = run(phaseState,file,'--repository',root,'--print-proof-basis');
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /reference-only files must match the recorded baseline/);
});

test('dev.10 cleanup retries a released lock and reports persistent locks exactly once', async () => {
  const { cleanupOmpFixture, ompEnvironment } = await import('./fixtures/omp-environment.mjs');
  const fixture = path.join(tmpdir(), 'intent-behavior-abc123');
  const env = ompEnvironment(path.join(fixture, 'home'));
  for (const key of ['TEMP', 'TMP', 'TMPDIR']) assert.equal(env[key], fixture);
  const waits = [], warnings = [];
  const wait = async ms => waits.push(ms);
  const warn = console.warn;
  let calls = 0;
  const locked = () => { throw Object.assign(Error('file busy'), { code: 'EPERM', path: path.join(fixture, 'locked.db') }); };
  try {
    console.warn = message => warnings.push(message);
    await cleanupOmpFixture(fixture, () => { if (++calls === 1) locked(); }, wait);
    assert.equal(calls, 2);
    assert.equal(warnings.length, 0);
    assert.ok(waits[0] > 0);
    await cleanupOmpFixture(fixture, locked, wait);
    assert.equal(warnings.length, 1);
    assert.ok(warnings[0].includes(fixture) && warnings[0].includes('locked.db'));
    assert.equal(waits.length, 3);
  } finally { console.warn = warn; }
});

// ---- 2.4.0-dev.11 regressions ----

test('dev.11 distinguishes numerical failure summaries from observations about product behavior', () => {
  const plan = withProof(passingPlan(phasePlanFixture()));
  const check = value => phasePlanState(plan.replace('cargo test passed', value), 'PHASE1.md', { closing: true }).proofIssues;
  for (const value of ['error 404 page renders for unknown routes', 'failed 3 times then locked the account',
    'locks after 3 failed attempts', '0/10 failed', '0 / 10 failed', '0 tests failed', 'HTTP 404 is shown']) {
    assert.deepEqual(check(value), [], value);
  }
  for (const value of ['3 failed of 10', '3 failed out of 10', '3 failed and 9 passed',
    '3 failed / 10 total', '3/10 failed', '3 / 10 tests failed', 'FAILED 3 of 10', 'failed 3',
    'failed 3, passed 9', 'suite: 3 failed and 7 passed', 'BLOCKED waiting for device', 'blocked by missing permissions']) {
    assert.match(check(value).join('\n'), /contradicts PASS/, value);
  }
});

test('dev.11 malformed, duplicate and misplaced baselines stop open plans and strict audits', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const base = pinnedPlan(root, file, phasePlanFixture());
  const plan = lines => passingPlan(base.replace('Canonical scope:', lines + '\nCanonical scope:'));
  const gate = flag => run(phaseState, file, '--repository', root, flag);
  for (const lines of ['Baseline revision: typo', 'Baseline revision:', 'Baseline revision: unavailable',
    'Baseline revision: unavailable - pending', 'Baseline revision: unavailable ()',
    'Baseline revision: unavailable - <specific reason>', 'Baseline revision : 1ffeeaa', 'Baseline revision: 1ffeeaa\nBaseline revision: 1ffeeaa',
    'Baseline revision: 1ffeeaa\nbaseline revision: typo', 'Baseline revision: typo\nBaseline revision: 1ffeeaa']) {
    const state = phasePlanState(plan(lines), file);
    assert.equal(state.digestMatches, true);
    assert.equal(state.implementationReady, false, lines);
    assert.match(state.matrixIssues.join('\n'), /Baseline revision/);
  }
  for (const lines of ['Baseline revision: typo', 'Baseline revision: 1ffeeaa\nBaseline revision: 1ffeeaa',
    'Baseline revision: 1ffeeaa\nBaseline revision: typo', 'Baseline revision: ' + '1'.repeat(40)]) {
    write(root, file, plan(lines));
    const no = gate('--check');
    assert.equal(no.status, 1, no.stdout);
    assert.match(no.stdout, /matrix_issue: .*Baseline revision/);
    assert.match(no.stdout, /implementation_ready: false/);
    assert.equal(gate('--print-basis').status, 1);
    const audit = run(validator, root, '--strict');
    assert.equal(audit.status, 1, audit.stdout);
    assert.match(audit.stdout, /WARN: .*Baseline revision/);
  }
  for (const marker of ['Status: PASS', 'Phase lifecycle: active']) {
    const misplaced = passingPlan(base).replace(marker, marker + '\nBaseline revision: unavailable - local project');
    assert.equal(phasePlanState(misplaced, file).implementationReady, false);
  }
  for (const lines of ['', 'Baseline revision: unavailable - this project has no Git history',
    'Baseline revision: unavailable (fixture)', 'Baseline revision: unavailable: uncommitted project',
    '~~~\nBaseline revision: example\nBaseline revision: example\n~~~']) {
    write(root, file, plan(lines));
    const yes = gate('--check');
    assert.equal(yes.status, 0, yes.stdout);
  }
});

test('dev.11 preserves an actual dev.10 seal even with an earlier malformed baseline', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  const frozen = previousPlan('v3-dev10-baseline');
  const gate = (text, ...args) => {
    write(root, file, text);
    return run(phaseState, file, '--repository', root, ...args);
  };
  const verify = gate(frozen, '--archive', '--check');
  assert.equal(verify.status, 0, verify.stdout);
  assert.doesNotMatch(verify.stdout, /manual_review:|matrix_issue: .*Baseline revision/);
  assert.equal(run(validator, root, '--strict').status, 0);
  assert.equal(gate(frozen.replace('typo', 'different'), '--archive', '--check').status, 1);
  const pending = frozen.replace(/^Archive seal: .+$/m, 'Archive seal: pending');
  const refuse = gate(pending, '--print-seal');
  assert.equal(refuse.status, 1);
  assert.match(refuse.stderr, /Baseline revision/);
});

test('dev.11 reports manual review for unverified exceptions without changing the proof or seal output', () => {
  const root = createValidProject();
  const file = 'docs/phases/PHASE1.md';
  write(root, 'src/example.rs', 'read only');
  write(root, 'src/other.rs', 'untouched');
  const gate = (text, flag) => {
    write(root, file, text);
    return run(phaseState, file, '--repository', root, flag);
  };
  for (const [baseline, reference, excluded] of [
    ['', true, false], ['Baseline revision: unavailable - no version control\n', false, true], ['', true, true], ['', false, false],
  ]) {
    let draft = phasePlanFixture().replace('Canonical scope:', baseline + 'Canonical scope:');
    const inputs = { paths: ['src/lib.rs'] };
    if (reference) draft = draft.replace('- Tests:', '- Reference only: \x60src/example.rs\x60\n- Tests:');
    if (excluded) {
      draft = draft.replace('- Tests:', '- Non-goal: \x60src/other.rs\x60\n- Tests:');
      inputs.excluded = { 'src/other.rs': 'Unchanged unrelated feature' };
    }
    const active = withProof(pinnedPlan(root, file, passingPlan(draft)))
      .replace('Archive seal:', 'Tested inputs: ' + JSON.stringify(inputs) + '\nArchive seal:');
    const basis = gate(active, '--print-proof-basis');
    assert.equal(basis.status, 0, basis.stderr);
    assert.match(basis.stdout.trim(), /^Tested input digest: sha256:[a-f0-9]{64}\nProof basis: sha256:[a-f0-9]{64}$/);
    const recorded = active.replace('Archive seal:', basis.stdout.trim() + '\nArchive seal:');
    const close = gate(recorded, '--closeout');
    assert.equal(close.status, 0, close.stdout);
    const seal = gate(recorded.replace('lifecycle: active','lifecycle: completed'), '--print-seal');
    assert.equal(seal.status, 0, seal.stderr);
    assert.match(seal.stdout.trim(), /^Archive seal: v3:sha256:[a-f0-9]{64}$/);
    for (const output of [basis.stderr, close.stdout, seal.stderr]) {
      const notes = output.split('\n').filter(line => line.startsWith('manual_review:'));
      assert.equal(notes.length, reference || excluded ? 1 : 0);
      assert.equal(notes.join('').includes('src/example.rs'), reference);
      assert.equal(notes.join('').includes('src/other.rs'), excluded);
      assert.doesNotMatch(output, /confirmation_required:/);
    }
    if (!reference && !excluded) continue;
    for (const bad of ['Baseline revision: typo', 'Baseline revision: abcdef0\nBaseline revision: abcdef0']) {
      const draft = active.replace(/^Baseline revision:.*\n/m, '').replace('Canonical scope:', bad + '\nCanonical scope:');
      const invalid = draft.replace(/^Validated plan digest:.*$/m, 'Validated plan digest: ' + planDigest(draft));
      const refused = gate(invalid, '--print-proof-basis');
      assert.equal(refused.status, 1);
      assert.match(refused.stderr, /Baseline revision/);
      assert.doesNotMatch(refused.stderr, /manual_review:/);
    }
  }
});

test('dev.11 progress tables and nested sections require actual current content', () => {
  const root = createValidProject();
  for (const [text, accepted] of [
    ['| Current phase | Phase 2 |', true],
    ['| Field | Value |\n|---|---|\n| **Current status** | In progress |', true],
    ['## Current focus\n### This week\n#### Implementation\n- Validate exports', true],
    ['### Current phase\n#### Scope\n\n#### Work\nFinish export', true],
    ['## Current focus\n### This week\n## History\nEarlier work', false],
    ['## Current phase\n### Details\n~~~\nExample\n~~~\n# Older work\nDone', false],
    ['| Current phase |   |', false], ['| Current phase | {phase} |', false],
    ['## Status\nReady', false], ['| Status | Ready |', false],
  ]) {
    write(root, 'docs/PROGRESS.md', text);
    const preflight = run(validator, root, '--owners-only');
    assert.equal(preflight.status, accepted ? 0 : 1, text + preflight.stderr);
    assert.equal(/Progress owner needs/.test(run(detector, root).stdout), !accepted, text);
    const audit = run(validator, root, '--strict');
    assert.equal(audit.status, accepted ? 0 : 1, text + audit.stdout);
  }
});

// ---- 2.4.0-dev.12 regressions ----

function historicalOrigin(annotated = false) {
  const row = 'Readiness (AMEND-034)';
  const reference = annotated ? 'Readiness (AMEND-034 \u2014 the pre-load half)' : row;
  const draft = phasePlanFixture().replace(impactFixture, '')
    .replace(/^Delivery format:.*\nAffected closed deliveries:.*\n/m, '')
    .replace('| REQ-1 |', '| ' + row + ' |')
    .replace(/- \[ \] Implementation complete\.[\s\S]*?## 10\./,
      'Historical implementation and acceptance in sections 1-2.\n- Requirement rows: ' + reference +
      '\n- [ ] Optional live staging.\n\n## 10.')
    .replace(/Phase lifecycle: active[\s\S]*/, 'Phase lifecycle: completed\n\n| Item | Result |\n|---|---|\n| Readiness | Verified |\n');
  return passingPlan(draft).replace('Status: PASS', 'Status: PASS_WITH_WARNINGS')
    .replace('Non-blocking warnings: none', 'Non-blocking warnings: Staging deferred');
}

function originFixture(archives, extraFiles = {}) {
  const root = createValidProject();
  const active = 'docs/phases/CHANGE-correction.md';
  const git = (...args) => {
    const result = spawnSync('git', ['-C', root, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  git('init', '-q');
  for (const [file, contents] of Object.entries({ ...archives, ...extraFiles })) write(root, file, contents);
  git('add', '.');
  git('commit', '-qm', 'Historical completion');
  const revision = git('rev-parse', 'HEAD');
  const paths = Object.keys(archives);
  const decisions = Object.fromEntries(paths.map(name => [name, { revision, 'accepted by': 'Fixture owner' }]));
  const prepare = (fields = {}, origins = paths) => {
    const metadata = { 'Affected closed deliveries': origins, ...fields };
    const draft = phasePlanFixture().replace('Affected closed deliveries: []',
      Object.entries(metadata).map(([key, value]) => key + ': ' + JSON.stringify(value)).join('\n'))
      .replace('SPEC heading Product behavior', origins.join(', ') + ' from src/lib.rs READY');
    write(root, active, pinnedPlan(root, active, passingPlan(draft)));
  };
  const check = (...tokens) => run(phaseState, active, '--repository', root, '--check',
    ...tokens.map(token => '--user-confirmed=' + token));
  return { root, revision, paths, decisions, prepare, check, git };
}

test('dev.12 legacy migration confirmations and notices are specific to each role', () => {
  const file = 'docs/phases/PHASE1.md';
  const { paths, decisions, prepare, check } = originFixture({ [file]: unsealedLegacyWithProof() });
  const fields = { 'Legacy migration decision': decisions };
  const dependent = { ...fields, 'Prerequisite checklists': paths };
  const required = result => {
    assert.equal(result.status, 1, result.stdout);
    const tokens = [...result.stdout.matchAll(/^confirmation_required: ([a-f0-9]{16}) /gm)];
    assert.equal(tokens.length, 1, result.stdout);
    return tokens[0][1];
  };
  prepare(fields);
  const origin = required(check());
  prepare(dependent, []);
  const prerequisite = required(check());
  assert.notEqual(origin, prerequisite);
  assert.equal(required(check(origin)), prerequisite);
  const accepted = check(prerequisite);
  assert.equal(accepted.status, 0, accepted.stdout);
  assert.match(accepted.stdout, /^prerequisite: docs\/phases\/PHASE1\.md: legacy/m);
  prepare(dependent);
  assert.equal(required(check(origin)), prerequisite);
  prepare(fields);
  assert.equal(required(check(prerequisite)), origin);
  const attributed = check(origin);
  assert.equal(attributed.status, 0, attributed.stdout);
  assert.match(attributed.stdout, /^affected_origin: docs\/phases\/PHASE1\.md: legacy .*historical attribution only/m);
  assert.doesNotMatch(attributed.stdout, /^prerequisite:/m);
});

test('dev.12 historical origins require a revision-specific decision and per-run confirmation for each file', () => {
  const first = 'docs/phases/PHASE1.md', second = 'docs/phases/PHASE2.md';
  const archives = { [first]: historicalOrigin(), [second]: historicalOrigin(true) };
  assert.equal(phasePlanState(archives[first]).validationConsistent, true);
  assert.match(phasePlanState(archives[second]).matrixIssues.join('\n'), /unknown requirement row/);
  const { root, revision, decisions, prepare, check } = originFixture(archives);
  prepare();
  const missing = check();
  assert.equal(missing.status, 1);
  const issues = missing.stdout.split('\n').filter(line => line.startsWith('matrix_issue:'));
  assert.equal(issues.length, 2, missing.stdout);
  for (const [i, name] of [first, second].entries()) {
    assert.ok(issues[i].includes(name) && issues[i].includes(revision), issues[i]);
    assert.match(issues[i], /Legacy migration decision/);
  }
  prepare({ 'Legacy migration decision': decisions });
  const pending = check();
  assert.equal(pending.status, 1);
  const tokens = [...pending.stdout.matchAll(/^confirmation_required: ([a-f0-9]{16}) legacy affected origin /gm)].map(m => m[1]);
  assert.equal(new Set(tokens).size, 2, pending.stdout);
  assert.doesNotMatch(pending.stdout, /passes its original closeout checks/);
  assert.equal(check(tokens[0]).status, 1);
  const accepted = check(...tokens);
  assert.equal(accepted.status, 0, accepted.stdout);
  assert.doesNotMatch(accepted.stdout, /^matrix_issue:/m);
  assert.match(accepted.stdout, /implementation_ready: true/);
  assert.equal(check().status, 1);
  for (const [file, original] of Object.entries(archives)) assert.equal(readFileSync(path.join(root, file), 'utf8'), original);
  write(root, first, archives[first] + '\nLater edit.\n');
  const changed = check(...tokens);
  assert.equal(changed.status, 1);
  assert.match(changed.stdout, /Cannot establish unchanged first completed Git revision/);
});

test('dev.12 a decision cannot override broken validation, lifecycle, or an incomplete seal', () => {
  const original = historicalOrigin(true);
  const cases = [
    [original.replace('Historical implementation', 'Altered implementation'), /digest/i],
    [original.replace(/^Specification basis:.*\n/m, ''), /Specification basis/],
    [original + '\n## Phase plan validation\n', /validation block/i],
    [original.replace('Blocking findings: none', 'Blocking findings: unresolved'), /Blocking findings/],
    [original.replace('Status: PASS_WITH_WARNINGS', 'Status: FAIL'), /status/i],
    [original.replace('Staging deferred', 'none'), /warnings/i],
    [original.replace('lifecycle: completed', 'lifecycle: active'), /lifecycle/i],
    [original.replace('Phase lifecycle: completed', ''), /lifecycle/i],
    [original + 'Archive seal: pending\n', /seal|closeout/i],
  ];
  const archives = Object.fromEntries(cases.map(([body], i) => ['docs/phases/PHASE' + (i + 1) + '.md', body]));
  const { paths, decisions, prepare, check } = originFixture(archives);
  prepare({ 'Legacy migration decision': decisions });
  const result = check();
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stdout, /^confirmation_required:|Unchecked work package/m);
  const issues = result.stdout.split('\n').filter(line => line.startsWith('matrix_issue:'));
  assert.equal(issues.length, paths.length, result.stdout);
  for (const [i, name] of paths.entries()) {
    assert.ok(issues[i].includes(name), issues[i]);
    assert.match(issues[i], cases[i][1]);
  }
});

test('dev.12 prerequisites, dual-role checklists and verified dev.2 origins still require legacy closeout proof', () => {
  const file = 'docs/phases/PHASE1.md', body = historicalOrigin(true);
  const log = 'docs/closeout.md';
  const { paths, decisions, prepare, check } = originFixture({ [file]: body }, {
    [log]: 'Plugin version: 2.4.0-dev.2\nChecklist: ' + file + '\nValidated plan digest: ' + planDigest(body) + '\nCloseout result: PASS\n',
  });
  const expectStrict = result => {
    assert.equal(result.status, 1);
    assert.match(result.stdout, /Legacy closeout evidence incomplete/);
    assert.doesNotMatch(result.stdout, /^confirmation_required:/m);
  };
  for (const origins of [[], paths]) {
    prepare({ 'Prerequisite checklists': paths, 'Legacy migration decision': decisions }, origins);
    expectStrict(check());
  }
  prepare({ 'Legacy closeout evidence': { [file]: log }, 'Legacy migration decision': decisions });
  expectStrict(check());
  const pinned = originFixture({ [file]: body }, {
    'package.json': JSON.stringify({ devDependencies: { 'intent-layer-omp': '2.4.0-dev.2' } }),
  });
  pinned.prepare({ 'Legacy migration decision': pinned.decisions });
  expectStrict(pinned.check());
});

test('dev.12 affected v3 seals and open work-package mappings stay strict', () => {
  const root = createValidProject();
  const closed = 'docs/phases/PHASE1.md', active = 'docs/phases/CHANGE-correction.md';
  const proven = withProofBasis(root, closed, withProof(pinnedPlan(root, closed, passingPlan(phasePlanFixture()))));
  const sealed = sealCompleted(proven.replace('lifecycle: active', 'lifecycle: completed'));
  const plan = phasePlanFixture().replace('Affected closed deliveries: []', 'Affected closed deliveries: ["' + closed + '"]')
    .replace('SPEC heading Product behavior', closed + ' from src/lib.rs READY');
  write(root, active, pinnedPlan(root, active, passingPlan(plan)));
  const check = () => run(phaseState, active, '--repository', root, '--check');
  write(root, closed, sealed);
  assert.equal(check().status, 0);
  for (const damaged of [sealed.replace('READY observed', 'edited'), sealed.replace(/^Archive seal:.*\n/m, '')]) {
    write(root, closed, damaged);
    const result = check();
    assert.equal(result.status, 1);
    assert.doesNotMatch(result.stdout, /Legacy migration decision|confirmation_required:/);
  }
  const open = passingPlan(plan.replace('Requirement rows: REQ-1', 'Requirement rows: REQ-1 (the pre-load half)'));
  assert.equal(phasePlanState(open).implementationReady, false);
  assert.match(phasePlanState(open).matrixIssues.join('\n'), /unknown requirement row/);
});

// ---- 2.4.0-dev.13 regressions ----

function historicalPathFixture() {
  const root = createValidProject();
  const git = (...args) => {
    const result = spawnSync('git', ['-C', root, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  const commit = () => {
    git('add', '-A');
    git('commit', '-qm', 'Historical files');
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q');
  write(root, '.gitignore', '/src/baseline-only.txt\n');
  write(root, 'src/deleted.dat', 'previously tracked\n');
  const baseline = commit();
  rmSync(path.join(root, 'src/deleted.dat'));
  write(root, '.gitignore', '/private/report.txt\n*.dat\n/docs/src/typo.txt\n');
  write(root, 'src/.gitignore', '.scratch/\n!public.dat\n');
  write(root, 'src/tracked.dat', 'still tracked\n');
  git('add', '-f', 'src/tracked.dat');
  const revision = commit();
  // The current checkout deliberately contradicts the historical rules.
  write(root, '.gitignore', 'local-only.txt\n');
  write(root, 'src/.gitignore', 'public.dat\n');
  write(root, '.git/info/exclude', 'machine-only.txt\n');
  const file = 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md';
  const audit = (observations, baselineNotes = '') => {
    const draft = phasePlanFixture().replace('Canonical scope:', 'Baseline revision: ' + baseline + '\nCanonical scope:')
      .replace('Repository evidence basis:', 'Repository evidence basis: ' + baselineNotes);
    const plan = withProof(passingPlan(draft)).replace('Phase lifecycle: active', 'Phase lifecycle: completed')
      .replace(/^Evidence revision:.*$/m, 'Evidence revision: ' + revision + '\nObserved: ' + observations);
    write(root, file, plan);
    return run(validator, root, '--strict');
  };
  return { root, file, audit, baseline, revision };
}

test('dev.13 ignores at the exact historical revision yield one review per path with or without local files', () => {
  const { root, file, audit, baseline, revision } = historicalPathFixture();
  const evidence = '\x60private/report.txt\x60 \x60src/.scratch/result.txt\x60 \x60private/report.txt\x60 \x60src/tracked.dat\x60';
  for (const present of [false, true]) {
    if (present) write(root, 'private/report.txt', 'local file only\n');
    const result = audit(evidence, '\x60src/baseline-only.txt\x60');
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const reviews = result.stdout.split('\n').filter(line => line.includes('REVIEW: Unverified historical path'));
    assert.equal(reviews.length, 3, result.stdout);
    for (const [name, ref] of [['private/report.txt', revision], ['src/.scratch/result.txt', revision], ['src/baseline-only.txt', baseline]]) {
      assert.ok(reviews.some(line => line.includes(file) && line.includes(name) && line.includes(ref)), reviews.join('\n'));
    }
    assert.doesNotMatch(reviews.join('\n'), /tracked\.dat/);
  }
});

test('dev.13 local exclusions, historical negations, deletions and unrelated directories cannot excuse stale evidence', () => {
  const { audit } = historicalPathFixture();
  const missing = ['src/deleted.dat', 'src/public.dat', 'src/typo.txt', 'src/machine-only.txt', 'src/local-only.txt', 'src/baseline-only.txt'];
  const result = audit(missing.map(p => '\x60' + p + '\x60').join(' ') + ' [broken](../private/report.txt)', '\x60private/report.txt\x60');
  assert.equal(result.status, 1, result.stdout);
  const stale = result.stdout.split('\n').filter(line => line.includes('ERROR: Stale backticked path'));
  for (const name of [...missing, 'private/report.txt']) assert.ok(stale.some(line => line.endsWith(name)), result.stdout);
  assert.match(result.stdout, /ERROR: Broken relative Markdown link.*private\/report\.txt/);
  assert.doesNotMatch(result.stdout, /REVIEW: Unverified historical path/);
});

test('dev.13 active checklist baseline references and current guides remain strict', () => {
  const { root, file, baseline } = historicalPathFixture();
  const draft = phasePlanFixture().replace('Canonical scope:', 'Baseline revision: ' + baseline + '\nCanonical scope:')
    .replace('Repository evidence basis:', 'Repository evidence basis: \x60src/baseline-only.txt\x60');
  write(root, file, draft);
  write(root, 'docs/AGENTS.md', '# Docs\nRead \x60src/local-only.txt\x60.\n');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /ERROR: Stale backticked path.*baseline-only\.txt/);
  assert.match(result.stdout, /ERROR: Stale backticked path.*local-only\.txt/);
  assert.doesNotMatch(result.stdout, /REVIEW: Unverified historical path/);
});

test('dev.13 historical ignores apply within a project subdirectory and never excuse tracked or out-of-scope paths', () => {
  const { root, revision } = historicalPathFixture();
  const target = path.join(root, 'src');
  const abs = name => path.resolve(target, name);
  const files = ['temp.dat', '.scratch/new.txt', 'public.dat', 'tracked.dat', 'deleted.dat',
    '../private/report.txt', '../../outside.dat', '.git/config.dat'].map(abs);
  const scratchDirs = () => readdirSync(tmpdir()).filter(name => name.startsWith('intent-ignore-'));
  const before = scratchDirs();
  assert.deepEqual(historicalIgnoredPaths(target, revision, files), new Set(files.slice(0, 2)));
  assert.deepEqual(historicalIgnoredPaths(target, 'unavailable', files), new Set());
  assert.deepEqual(scratchDirs(), before);
});

// ---- 2.4.0-dev.14 regressions ----

test('dev.14 reviews exact legacy annotations only in the audit of unchanged completed history', () => {
  const file = 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md';
  const body = historicalOrigin(true);
  const { root } = originFixture({ [file]: body });
  const audit = () => run(validator, root, '--strict');
  const result = audit();
  assert.equal(result.status, 0, result.stdout);
  assert.match(result.stdout, /REVIEW: Legacy matrix annotation.*WP-1.*AMEND-034/);
  assert.doesNotMatch(result.stdout, /WARN: .*matrix|WARN: Passing phase validation/);
  assert.equal(phasePlanState(body).validationConsistent, false);
  assert.equal(run(phaseState, file, '--repository', root, '--archive', '--check').status, 1);
  write(root, file, body + '\nHistorical edit.\n');
  const edited = audit();
  assert.equal(edited.status, 1);
  assert.doesNotMatch(edited.stdout, /REVIEW: Legacy matrix annotation/);
  assert.match(edited.stdout, /completed checklist has changed/);
});

test('dev.14 annotation review preserves actual row mismatches, validation failures, active plans and pins', () => {
  const file = 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md';
  const body = historicalOrigin(true);
  const wrongId = body.replace('AMEND-034 \u2014', 'AMEND-035 \u2014');
  const { root } = originFixture({
    [file]: wrongId.replace(planDigest(body), planDigest(wrongId)),
    'docs/PHASE2_IMPLEMENTATION_CHECKLIST.md': body.replace('Blocking findings: none', 'Blocking findings: unresolved'),
    'docs/PHASE3_IMPLEMENTATION_CHECKLIST.md': body.replace('lifecycle: completed', 'lifecycle: active'),
    'docs/PHASE4_IMPLEMENTATION_CHECKLIST.md': body + 'Archive seal: pending\n',
  });
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stdout, /REVIEW: Legacy matrix annotation/);
  for (const id of [1, 2, 3, 4]) assert.match(result.stdout, new RegExp('WARN: .*unknown requirement row.*PHASE' + id + '_'));
  const pinned = originFixture({ [file]: body }, {
    'package.json': JSON.stringify({ dependencies: { 'intent-layer-omp': '2.4.0-dev.2' } }),
  });
  const dev2 = run(validator, pinned.root, '--strict');
  assert.equal(dev2.status, 1);
  assert.match(dev2.stdout, /unknown requirement row/);
  assert.doesNotMatch(dev2.stdout, /REVIEW: Legacy matrix annotation/);
});

test('dev.14 clean guides distinguish committed ignored outputs and local prerequisites from required inputs', () => {
  const file = 'src/AGENTS.md';
  const guide = '# Source\n\n| Tool | Notes |\n|---|---|\n| Generator | The script writes only to \x60.scratch/\x60 and needs a key. |\n' +
    '- Local prerequisite: \x60settings.local\x60\n- Generated output: \x60./tmp/report.json\x60\n';
  const { root } = originFixture({}, {
    [file]: guide, 'src/.gitignore': '.scratch/\nsettings.local\ntmp/\n*.dat\n',
    'src/required.txt': 'tracked input',
  });
  const audit = () => run(validator, root, '--strict');
  const clean = audit();
  assert.equal(clean.status, 0, clean.stdout);
  assert.match(clean.stdout, /REVIEW: Generated output absent.*\.scratch\//);
  assert.match(clean.stdout, /REVIEW: Local prerequisite missing.*settings\.local/);
  assert.match(clean.stdout, /REVIEW: Generated output absent.*report\.json/);
  write(root, 'src/.scratch/out', 'generated');
  write(root, 'src/settings.local', 'local');
  write(root, 'src/tmp/report.json', 'generated');
  assert.doesNotMatch(audit().stdout, /Generated output absent|Local prerequisite missing/);
  write(root, 'src/.gitignore', '*\n');
  write(root, '.git/info/exclude', 'machine-only.txt\n');
  rmSync(path.join(root, 'src/required.txt'));
  write(root, file, guide + '\nThe script writes only to \x60./out.dat\x60 and needs \x60./input.dat\x60.\n' +
    'Read \x60./unmarked.dat\x60.\nDo not write to \x60./negated.dat\x60.\n' +
    'Generated output: \x60./required.txt\x60\nLocal prerequisite: \x60./machine-only.txt\x60\n' +
    'Generated output: \x60./typo.txt\x60\nGenerated output: \x60../../outside.dat\x60\n[guide](./ignored.dat)\n');
  const broken = audit();
  assert.equal(broken.status, 1);
  const errors = broken.stdout.split('\n').filter(line => line.includes('ERROR: Stale backticked path'));
  for (const name of ['input.dat', 'unmarked.dat', 'negated.dat', 'required.txt', 'machine-only.txt', 'typo.txt', 'outside.dat']) {
    assert.ok(errors.some(line => line.endsWith(name)), broken.stdout);
  }
  assert.match(broken.stdout, /ERROR: Broken relative Markdown link.*ignored\.dat/);
  assert.match(broken.stdout, /Generated output absent.*out\.dat/);
});

test('dev.14 guide labels preserve root and guide lookups without turning examples or build products into errors', () => {
  const root = createValidProject();
  const file = '.omp/AGENTS.md';
  const original = readFileSync(path.join(root, file), 'utf8');
  write(root, '.env', 'fixture');
  write(root, 'settings.local.json', '{}');
  write(root, 'package-lock.json', '{}');
  write(root, '.omp/tsconfig.json', '{}');
  write(root, file, original + [
    'Local prerequisite: \x60.env\x60', 'Local prerequisite: \x60settings.local.json\x60',
    'The command generates \x60package-lock.json\x60', 'The build creates \x60Cargo.toml\x60',
    'Generated output: \x60tsconfig.json\x60', 'The task creates \x60user.created\x60 events.',
    'The script generates \x60types.d.ts\x60', 'The command creates \x60v2.0\x60 tags.',
    'The command generates \x60coverage/lcov.info\x60', 'Generated output: \x60dist/app.js\x60',
  ].join('\n'));
  const audit = run(validator, root, '--strict');
  assert.equal(audit.status, 0, audit.stdout);
  assert.doesNotMatch(audit.stdout, /Generated output absent|Local prerequisite missing/);
  write(root, file, original + 'Local prerequisite: \x60./Cargo.toml\x60\nGenerated output: \x60missing/result.js\x60\n');
  const broken = run(validator, root, '--strict');
  assert.match(broken.stdout, /ERROR: Stale backticked path.*\.\/Cargo\.toml/);
  assert.match(broken.stdout, /ERROR: Stale backticked path.*missing\/result\.js/);
});

test('dev.14 a tracked or formerly tracked alternative prevents a guide exemption in either direction', () => {
  const { root, git } = originFixture({}, {
    'src/scripts/old.sh': 'old', 'scripts/moved.sh': 'move me', 'src/scripts/tracked.sh': 'tracked',
    'src/scripts/staged.sh': 'staged', '.scratch/old.txt': 'root output',
  });
  git('rm', '-q', 'src/scripts/old.sh', '.scratch/old.txt');
  git('mv', 'scripts/moved.sh', 'moved.sh');
  write(root, '.gitignore', 'scripts/\n');
  write(root, 'src/.gitignore', '.scratch/\nlocal/\n');
  git('add', '.');
  git('commit', '-qm', 'Deleted, renamed and ignored');
  git('rm', '-q', 'src/scripts/staged.sh');
  rmSync(path.join(root, 'src/scripts/tracked.sh'));
  write(root, 'src/scripts/added.sh', 'index only');
  git('add', '-f', 'src/scripts/added.sh');
  rmSync(path.join(root, 'src/scripts/added.sh'));
  const stale = ['scripts/old.sh', 'scripts/moved.sh', 'scripts/tracked.sh', 'scripts/staged.sh',
    'scripts/added.sh', '.scratch/', 'local/ambiguous.txt'];
  write(root, 'src/AGENTS.md', '# Source\n' + stale.map(name => 'Local prerequisite: \x60' + name + '\x60').join('\n') +
    '\nGenerated output: \x60./.scratch/\x60\nLocal prerequisite: \x60./local/ambiguous.txt\x60\n');
  const audit = run(validator, root, '--strict');
  const errors = audit.stdout.split('\n').filter(line => line.includes('ERROR: Stale backticked path'));
  for (const name of stale) assert.ok(errors.some(line => line.endsWith(': ' + name)), audit.stdout);
  assert.match(audit.stdout, /REVIEW: Generated output absent.*\.\/\.scratch\//);
  assert.match(audit.stdout, /REVIEW: Local prerequisite missing.*\.\/local\/ambiguous\.txt/);
});

test('dev.14 a nested output uses its own ignore rule and bold labels cover one reference only', () => {
  const { root } = originFixture({}, {
    'src/.gitignore': '.temp\nsettings.local\nsecrets/\n',
    'src/AGENTS.md': '# Source\n| Tool | Notes |\n|---|---|\n| Maintainer | The script writes only to \x60.temp/\x60 and needs a key. |\n' +
      '- **Local prerequisite:** \x60./secrets/key.json\x60\n- __Generated output__: \x60./secrets/out.json\x60\n' +
      '__Local prerequisite:__ \x60settings.local\x60\n**Generated output**: \x60./secrets/app.json\x60\n',
  });
  const audit = () => run(validator, root, '--strict');
  const result = audit();
  assert.equal(result.status, 0, result.stdout);
  assert.match(result.stdout, /REVIEW: Generated output absent.*\.temp\//);
  for (const name of ['key.json', 'out.json', 'app.json', 'settings.local']) {
    assert.ok(result.stdout.split('\n').some(line => line.includes('REVIEW:') && line.includes(name)), result.stdout);
  }
  write(root, 'settings.local', 'at root');
  write(root, 'src/AGENTS.md', '# Source\n**Local prerequisite:** \x60settings.local\x60\n' +
    '**Generated output:** \x60./secrets/out.json\x60 and \x60./secrets/input.json\x60\n' +
    '__Local prerequisite:** \x60./secrets/malformed.json\x60\n');
  const broken = audit();
  assert.doesNotMatch(broken.stdout, /Local prerequisite missing/);
  assert.match(broken.stdout, /ERROR: Stale backticked path.*input\.json/);
  assert.match(broken.stdout, /ERROR: Stale backticked path.*malformed\.json/);
});

test('dev.14 a directory-only ignore never transfers to a file reference with the same spelling', () => {
  const { root } = originFixture({}, { 'src/.gitignore': 'cache/\n' });
  for (const pair of [['./cache', './cache/'], ['./cache/', './cache']]) {
    write(root, 'src/AGENTS.md', '# Source\n' + pair.map(name => 'Generated output: \x60' + name + '\x60').join('\n'));
    const result = run(validator, root, '--strict');
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stdout, /ERROR: Stale backticked path in src\/AGENTS\.md: \.\/cache$/m);
    assert.match(result.stdout, /REVIEW: Generated output absent in src\/AGENTS\.md: \.\/cache\//);
  }
});

test('dev.14 shallow guide audits preserve history-dependent errors and skip conventional build output', () => {
  const { root, revision, git } = originFixture({}, {
    'src/.gitignore': '.temp/\n',
    'src/AGENTS.md': '# Source\nThe script writes only to \x60.temp/\x60\nGenerated output: \x60dist/app.js\x60\n',
  });
  write(root, '.git/shallow', revision + '\n');
  assert.equal(git('rev-parse', '--is-shallow-repository'), 'true');
  const result = run(validator, root, '--strict');
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /shallow Git history/);
  assert.match(result.stdout, /ERROR: Stale backticked path.*\.temp\//);
  assert.doesNotMatch(result.stdout, /dist\/app\.js|Generated output absent/);
});

test('dev.14 compact and verbose audits agree on totals, integrity errors and individual review items', () => {
  const file = 'docs/PHASE1_IMPLEMENTATION_CHECKLIST.md';
  const second = 'docs/PHASE2_IMPLEMENTATION_CHECKLIST.md';
  const { root } = originFixture({ [file]: historicalOrigin(true), [second]: historicalOrigin() });
  const audit = (...args) => run(validator, root, '--strict', ...args);
  const short = audit(), full = audit('--verbose');
  for (const result of [short, full]) {
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /REVIEW: Legacy matrix annotation/);
    assert.match(result.stdout, /REVIEW: Legacy\/unsealed archive/);
  }
  const details = full.stdout.split('\n').filter(line => line.includes('REVIEW: Historical closeout gap in'));
  assert.ok(details.length > 2);
  assert.match(short.stdout, /use --verbose/);
  assert.doesNotMatch(short.stdout, /REVIEW: Historical closeout gap in/);
  assert.doesNotMatch(full.stdout, /historical_closeout_details:/);
  assert.equal(parseInt(outputField(short.stdout, 'historical_closeout_details'), 10), details.length);
  assert.equal(outputField(short.stdout, 'unverified_evidence'), outputField(full.stdout, 'unverified_evidence'));
  for (const name of [file, second]) {
    const count = details.filter(line => line.includes(name)).length;
    assert.ok(short.stdout.includes('REVIEW: Historical closeout gaps in ' + name + ': ' + count));
  }
  write(root, second, historicalOrigin() + '\nTampered\n');
  for (const result of [audit(), audit('--verbose')]) {
    assert.equal(result.status, 1);
    assert.match(result.stdout, /ERROR: .*completed checklist has changed/);
  }
  assert.match(run(validator, '--help').stdout, /--verbose/);
});

test('dev.14 suggested token budgets are advisory while structural warnings still fail strict mode', () => {
  const root = createValidProject();
  const file = '.omp/AGENTS.md';
  const oversized = readFileSync(path.join(root, file), 'utf8') + '\n' + 'x'.repeat(8500) + '\n';
  write(root, file, oversized);
  const audit = (...args) => run(validator, root, ...args);
  const result = audit('--strict');
  assert.equal(result.status, 0, result.stdout);
  assert.match(result.stdout, /ADVISORY: \.omp\/AGENTS\.md uses an estimated \d+ tokens \(\d+ over the suggested budget of 2000\)/);
  assert.equal(outputField(result.stdout, 'budget_advisories'), '1');
  assert.equal(outputField(result.stdout, 'warnings'), '0');
  write(root, 'docs/ROADMAP.md', '# Roadmap\n\n| Phase | Status |\n|---|---|\n| First | in progress |\n');
  const strict = audit('--strict');
  assert.equal(strict.status, 1, strict.stdout);
  assert.match(strict.stdout, /WARN: Roadmap appears to duplicate/);
  assert.equal(audit().status, 0);
});
