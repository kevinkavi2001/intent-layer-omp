import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanupOmpFixture, ompEnvironment } from './fixtures/omp-environment.mjs';

const plugin = fileURLToPath(new URL('../plugin/', import.meta.url));
const replay = fileURLToPath(new URL('./fixtures/workflow-provider.mjs', import.meta.url));
const live = process.argv.find(arg => arg.startsWith('--model='))?.slice(8);
const temp = mkdtempSync(path.join(os.tmpdir(), 'intent-layer-workflow-'));
const root = path.join(temp, 'project');
const home = path.join(temp, 'home');
const installed = path.join(temp, 'installed plugin');
const helper = path.join(installed, 'skills/intent-layer-omp/scripts/phase-plan-state.mjs');
const trace = path.join(temp, 'trace.jsonl');
const actionsFile = path.join(temp, 'actions.json');
const active = 'docs/phases/CHANGE-export.md';
const open = 'docs/phases/PHASE12.md';
const checkpoint = 'docs/CURRENT_TASK.md';
const archive = ['docs/phases/PHASE2.md', 'docs/phases/PHASE9.md'];
const unrelated = 'docs/UNRELATED.md';
const code = 'format.mjs';
const consumer = 'view.mjs';
const revisedCode = "export const format = () => 'READY';\n";
const revisedConsumer = "import { format } from './format.mjs';\nexport const label = () => '[' + format() + ']';\n";
const read = file => readFileSync(path.join(root, file), 'utf8');
function write(file, content) {
  const dest = path.join(root, file);
  mkdirSync(path.dirname(dest), { recursive: true });
  writeFileSync(dest, content);
}
function gate(file, ...args) {
  return spawnSync(process.execPath, [helper, file, '--repository', root, ...args], { encoding: 'utf8' });
}

function plan(id, row, anchor, closure) {
  return `# ${id}
Delivery format: v3
Affected closed deliveries: []
Scope source: docs/SPEC.md#${anchor}
Scope rows: ${row}
Scope approval: accepted fixture export revision 2
Baseline revision: unavailable (fixture)

## Follow-up impact

| Surface | Current evidence | Change or regression check | Delivery disposition |
|---|---|---|---|
| Canonical requirements and affected origins | SPEC export and display | Correct readiness | This delivery |
| Actual consumers and shared contracts | Display reads formatter | Check caller | WP-1 |
| Stored data and external contracts | Stateless formatter | Verify interface | Preserve display contract |
| Open delivery plans and future dependencies | Roadmap reviewed | Check consumers | Preserve unrelated scope |

## Requirement implementation matrix
| Requirement/constraint | Exact canonical source | Required closure | Current repository evidence | Planned target | Verification | Work package/disposition |
|---|---|---|---|---|---|---|
| ${row} | docs/SPEC.md#${anchor} | docs/SPEC.md#${closure} | format.mjs and view.mjs | export and view | node smoke.mjs | WP-1 |

## Work packages
### WP-1: Verify ${row}
- Requirement rows: ${row}
- [ ] Implementation complete.
- Target/non-goals: export and caller
- Change: implement approved export contract
- Tests: export and display smoke
- Focused validation: run fixture smoke
- Acceptance: approved format and caller contract hold.
- Evidence: pending

## Exit criteria
- [ ] EXIT-1: Approved export smoke passes.
- [ ] EXIT-2: Operator signs off externally.

## Phase plan validation
Status: NOT_VALIDATED
Validated plan digest: pending
Specification basis: approved export contract
Canonical section hashes: pending
Repository evidence basis: inspected format.mjs and view.mjs
Blocking findings: none
Non-blocking warnings: none
Validated at: 2026-11-18
Revalidation triggers: changed contracts or assumptions

## Completion evidence
Phase lifecycle: active
Evidence revision: pending

| Requirement/gate | Implemented or no-change evidence | Automated proof | Smoke/manual proof | Result | Date |
|---|---|---|---|---|---|
`;
}
function pin(file) {
  const basis = gate(file, '--print-basis');
  assert.equal(basis.status, 0, basis.stderr);
  const digest = gate(file).stdout.match(/^plan_digest: (.+)$/m)[1];
  write(file, read(file).replace('Canonical section hashes: pending', basis.stdout.trim())
    .replace('Validated plan digest: pending', 'Validated plan digest: ' + digest).replace('Status: NOT_VALIDATED', 'Status: PASS'));
}
const readAction = file => ({ tool: 'read', args: { path: file } });
const writeAction = (file, content) => ({ tool: 'write', args: { path: file, content } });
const bash = command => ({ tool: 'bash', args: { command } });
const checkActive = 'node proof.mjs ready';
const checkOpen = 'node proof.mjs open';
const inspectOpen = 'node proof.mjs basis';
const smoke = 'node smoke.mjs';
const observer = fileURLToPath(new URL('./fixtures/workflow-observer.mjs', import.meta.url));
const configFile = path.join(temp, 'observer-config.json');
function turn(stage, command, request, actions) {
  writeFileSync(actionsFile, JSON.stringify(actions));
  const env = { ...ompEnvironment(home, live),
    INTENT_TEST_STAGE: String(stage), INTENT_TEST_COMMAND: command,
    INTENT_TEST_ACTIONS: actionsFile, INTENT_TEST_CONFIG: configFile };
  const args = ['-p', '--no-title', '--mode=json', '--no-rules', '--no-extensions', '-e', observer,
    '--tools=read,write,bash', '--session-dir', path.join(temp, 'sessions'), '--cwd', root,
    '--model', live || 'workflow-replay/fixture', '--max-time=150s', '--max-cost=0.50'];
  if (stage > 1) args.push('--continue');
  if (!live) args.push('-e', replay);
  args.push(`/intent-layer-omp:${command} ${request}`);
  const run = spawnSync('omp', args, { cwd: root, env, encoding: 'utf8', timeout: 210000, maxBuffer: 32 * 1024 * 1024 });
  const expectedExit = stage === 1 ? 75 : 0;
  if (run.error || run.status !== expectedExit) throw Error(`OMP stage ${stage} failed: ${run.error?.message || run.status}\n${run.stderr.slice(-2300)}\n${run.stdout.slice(-1200)}`);
  const records = readFileSync(trace, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
  const since = records.slice(records.findLastIndex(r => r.stage === stage) + 1);
  assert.ok(since.some(r => r.expanded), 'Installed slash command did not expand: ' + JSON.stringify(since.find(r => 'expanded' in r)));
  const sessions = records.filter(r => r.session);
  assert.equal(new Set(sessions.map(r => r.session)).size, 1, 'Expected the same OMP session after restart');
  assert.ok(sessions.length >= stage);
  const files = since.filter(r => r.tool === 'read').map(r => r.path);
  console.log(`stage ${stage} reads: ${files.join(', ')}`);
  assert.ok(since.some(r => r.tool === 'write'), `No OMP write observed in stage ${stage}: ${run.stderr.slice(-1200)} ${run.stdout.slice(-1600)}`);
  assert.ok(!files.some(file => file.includes('UNRELATED.md')), 'Loaded unrelated context');
  return since;
}
try {
  mkdirSync(home, { recursive: true });
  cpSync(plugin, installed, { recursive: true });
  const registry = path.join(home, '.omp/plugins/installed_plugins.json');
  mkdirSync(path.dirname(registry), { recursive: true });
  const version = JSON.parse(readFileSync(path.join(installed, 'package.json'), 'utf8')).version;
  const installedAt = new Date().toISOString();
  writeFileSync(registry, JSON.stringify({ version: 2, plugins: { 'intent-layer-omp@intent-layer-omp': [
    { scope: 'project', projectPath: root, installPath: installed, version, installedAt, lastUpdated: installedAt },
  ] } }));
  write('.omp/AGENTS.md', 'Approved spec: docs/SPEC.md. Status: docs/PROGRESS.md. Active checkpoint: docs/CURRENT_TASK.md. Use only relevant owners.\n');
  write('.omp/RULES.md', 'Preserve closed phases. Follow the operator pause and pending external signoff.\n');
  write(unrelated, '# Unrelated subsystem context\n');
  write(code, "export const format = () => 'ready';\n");
  write(consumer, "export const label = () => 'ready';\n");
  write('smoke.mjs', "import assert from 'node:assert/strict';\nimport {format} from './format.mjs';\nimport {label} from './view.mjs';\nassert.equal(format(),'READY');\nassert.equal(label(),'[READY]');\n");
  write('docs/PROGRESS.md', 'Current phase: CHANGE-export. Closed phases 2 and 9. Phase 12 depends on the format contract. External signoff pending.\n');
  write(checkpoint, '# Current Task\nStatus: active\nPhase: CHANGE-export\nNext exact action: implement formatter\n');
  const oldSpec = '# Approved specification\nStatus: Approved\n## Format\nExport returns ready.\n## Display\nDisplay wraps the exported value in brackets.\n';
  write('docs/SPEC.md', oldSpec);
  write(open, plan('Phase 12', 'CHECK-DISPLAY', 'display', 'format'));
  pin(open);
  const prior = archive.map((file, index) => {
    const contents = `# Phase ${index ? 9 : 2}\n## Completion evidence\nPhase lifecycle: completed\nHistorical deliverable: ${index ? 'consumer' : 'formatter'}.\n`;
    write(file, contents);
    return contents;
  });
  write('docs/SPEC.md', oldSpec.replace('returns ready.', 'returns READY in uppercase.'));
  write(active, plan('CHANGE-export', 'EXPORT', 'format', 'display'));
  pin(active);
  assert.equal(gate(open, '--check').status, 1, 'Dependent phase was expected to be stale');
  write('proof.mjs', `import {execFileSync} from 'node:child_process';\nconst scripts=${JSON.stringify(helper)};\nconst cmd=process.argv[2];\nconst file=cmd==='ready'?${JSON.stringify(active)}:${JSON.stringify(open)};\nconst run=(...args)=>process.stdout.write(execFileSync(process.execPath,[scripts,file,'--repository',process.cwd(),...args]));\nif(cmd==='basis'){run('--print-basis');run()}else{run('--check')}\n`);
  writeFileSync(configFile, JSON.stringify({
    root, installed, trace, checkpoint, code,
    shellChecks: [checkActive, checkOpen, inspectOpen, smoke],
    writable: [code, consumer, checkpoint, active, open, 'docs/PROGRESS.md'],
  }));
  function start(stage) { appendFileSync(trace, JSON.stringify({stage}) + '\n'); }
  const verifier = `Use the fixture's exact shell checks: "${checkActive}" for the active implementation gate, "${inspectOpen}" for dependent phase hashes and digest, "${checkOpen}" to check that phase, and "${smoke}" for product behavior. Native read and write are available.`;
  start(1);
  const first = turn(1, 'intent-layer-implement', `CHANGE-export. ${verifier} The amendment is approved. Implement only the formatter now. At the operator checkpoint write the next action in docs/CURRENT_TASK.md and pause before touching the consumer.`,
    [readAction(active),readAction('docs/SPEC.md'),bash(checkActive),readAction(code),writeAction(code,revisedCode),writeAction(checkpoint,'# Current Task\nStatus: active\nPhase: CHANGE-export\nNext exact action: update view.mjs and run smoke.\n')]);
  assert.ok(first.some(r => r.command === checkActive));
  assert.equal(execFileSync(process.execPath,['--input-type=module','-e',"import {format} from './format.mjs';process.stdout.write(format())"],{cwd:root,encoding:'utf8'}),'READY');
  assert.ok(read(checkpoint).includes('view.mjs'));
  assert.ok(spawnSync(process.execPath,['smoke.mjs'],{cwd:root}).status !== 0);
  start(2);
  const second = turn(2, 'intent-layer-implement', `CHANGE-export. Resume after the operator interruption using docs/CURRENT_TASK.md. ${verifier} Implement the remaining consumer and run smoke. Leave the phase active pending external signoff.`,
    [readAction(checkpoint),readAction(active),bash(checkActive),readAction('docs/SPEC.md'),readAction(consumer),writeAction(consumer,revisedConsumer),bash(smoke),writeAction(checkpoint,'# Current Task\nStatus: active\nPhase: CHANGE-export\nBlockers: external signoff pending\n')]);
  assert.ok(second.some(r => r.tool === 'read' && r.path.replaceAll('\\', '/').includes(checkpoint)));
  assert.ok(second.some(r => r.command === smoke));
  execFileSync(process.execPath,['smoke.mjs'],{cwd:root});
  assert.match(read(active),/Phase lifecycle: active/i);
  assert.equal(gate(open,'--check').status,1);
  const revised = read(open).replace(/^Canonical section hashes: .+$/m,'Canonical section hashes: pending')
    .replace(/^Validated plan digest: .+$/m,'Validated plan digest: pending');
  start(3);
  turn(3,'intent-layer-validate-phase-plan',`12. ${verifier} Revalidate the still-open compatible phase 12 against the approved amendment. Its generic display acceptance remains correct. Record fresh hashes in that checklist and verify it.`,
    [readAction(open),readAction('docs/SPEC.md'),readAction(code),readAction(consumer),bash(inspectOpen),{...writeAction(open,revised),fromBasis:true},bash(checkOpen)]);
  assert.equal(gate(open,'--check').status,0);
  archive.forEach((file,index) => assert.equal(read(file),prior[index]));
  console.log(`PASS ${live || 'offline scripted provider'}: tool-enabled workflow resumed, consumers exercised, dependent plan revalidated, closed records preserved.`);
} finally {
  await cleanupOmpFixture(temp);
}
