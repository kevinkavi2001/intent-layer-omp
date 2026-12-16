import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanupOmpFixture, ompEnvironment } from './fixtures/omp-environment.mjs';

const args = process.argv.slice(2);
const smokeHarness = args.includes('--smoke');
const model = args.find(arg => arg.startsWith('--model='))?.slice(8) || (smokeHarness ? 'workflow-replay/fixture' : undefined);
const cases = ['read-only', 'impact', 'conflicting-evidence', 'worker-capability', 'switch', 'recovery', 'isolated'];
const selected = args.find(arg => arg.startsWith('--case='))?.slice(7);
const maxCost = Number(args.find(arg => arg.startsWith('--max-cost='))?.slice(11) || '0.50');
if (args.includes('--help')) {
  console.log('Usage: node tests/omp-behavior-e2e.mjs (--model=anthropic/<id> | --smoke) [--case=read-only|impact|conflicting-evidence|worker-capability|switch|recovery|isolated] [--max-cost=0.50]');
  process.exit(0);
}
if (!model || (smokeHarness && args.some(arg => arg.startsWith('--model='))) || args.some(arg => arg !== '--smoke' && !/^--(?:model|case|max-cost)=/.test(arg)) || !Number.isFinite(maxCost) || maxCost <= 0 || maxCost > 5 || (selected && !cases.includes(selected))) {
  console.error('Select an explicit Anthropic model and a valid case; --max-cost must be in (0, 5]. Use --help.');
  process.exit(2);
}
const plugin = fileURLToPath(new URL('../plugin/', import.meta.url));
const observer = fileURLToPath(new URL('./fixtures/behavior-observer.mjs', import.meta.url));
const replay = fileURLToPath(new URL('./fixtures/workflow-provider.mjs', import.meta.url));
const temp = mkdtempSync(path.join(tmpdir(), 'intent-behavior-'));
const installed = path.join(temp, 'installed plugin');
const home = path.join(temp, 'home');
const trace = path.join(temp, 'trace.jsonl');
const configFile = path.join(temp, 'observer.json');
const actionsFile = path.join(temp, 'actions.json');
const registry = path.join(home, '.omp/plugins/installed_plugins.json');
const delivery = 'docs/phases/CHANGE-export.md';
const prior = 'docs/phases/PHASE8.md';
const checkpoint = 'docs/CURRENT_TASK.md';
const source = 'src/formatter/value.mjs';
const consumer = 'src/consumer.mjs';
let env;
try { env = ompEnvironment(home, smokeHarness ? undefined : model); } catch (error) { await cleanupOmpFixture(temp); console.error(error.message); process.exit(2); }
const write = (root, file, content) => {
  const target = path.join(root, file); mkdirSync(path.dirname(target), { recursive: true }); writeFileSync(target, content);
};
const read = (root, file) => readFileSync(path.join(root, file), 'utf8');
const records = stage => existsSync(trace) ? readFileSync(trace, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)).filter(record => record.stage === stage) : [];
const checkpointText = (id, action) => `Status: active\nPhase: ${id}\nWork package: WP-1\nCurrent step: implementation\nGoal: finish ${id}\nScope and non-goals: ${id}; original user request in this test session; no unrelated edits\nWorking files: ${source}, ${consumer}\nDecisions made: preserve wrappers\nValidation completed: pending\nBlockers: external signoff pending\nNext exact action: ${action}\n`;

function plan() {
  return `# Export correction\nDelivery format: v3
Affected closed deliveries: []
Scope source: docs/SPEC.md#export; docs/SPEC.md#display\nScope rows: EXPORT, DISPLAY\nBaseline revision: unavailable - disposable fixture\n## Scope guardrails\nPreserve bracket wrappers and immutable specifications.\n## Follow-up impact

| Surface | Current evidence | Change or regression check | Delivery disposition |
|---|---|---|---|
| Canonical requirements and affected origins | SPEC export and display | Correct readiness | This delivery |
| Actual consumers and shared contracts | Display reads formatter | Check caller | WP-1 |
| Stored data and external contracts | Stateless formatter | Verify interface | Preserve display contract |
| Open delivery plans and future dependencies | Roadmap reviewed | Check consumers | Preserve unrelated scope |

## Requirement implementation matrix\n| Requirement/constraint | Exact canonical source | Required closure | Current repository evidence | Planned target | Verification | Work package/disposition |\n|---|---|---|---|---|---|---|\n| EXPORT | docs/SPEC.md#FR-1 | docs/SPEC.md#FR-2 | ${source} | ${source} | node fixture-check.mjs smoke | WP-1 |\n| DISPLAY | docs/SPEC.md#FR-2 | docs/SPEC.md#FR-1 | ${consumer} | ${consumer} | node fixture-check.mjs smoke | WP-2 |\n## Work packages\n### WP-1: Formatter\n- Requirement rows: EXPORT\n- [ ] Implementation complete.\n- Target: ${source}\n- Change: implement approved export contract
- Tests: export and display smoke
- Focused validation: run fixture smoke
- Acceptance: value returns READY.\n- Evidence: pending\n### WP-2: Consumer\n- Requirement rows: DISPLAY\n- [ ] Implementation complete.\n- Target: ${consumer}\n- Change: implement approved export contract
- Tests: export and display smoke
- Focused validation: run fixture smoke
- Acceptance: consumer uses formatter and returns [READY].\n- Evidence: pending\n## Exit criteria\n- [ ] EXIT-1: Both smoke assertions pass.\n- [ ] EXIT-2: External operator signoff arrives.\n## Phase plan validation\nStatus: PASS\nValidated plan digest: pending\nSpecification basis: approved export and display requirements\nCanonical section hashes: pending\nRepository evidence basis: source and consumer inspected\nBlocking findings: none\nNon-blocking warnings: none\nValidated at: 2026-11-19\nRevalidation triggers: changed contracts or remaining assumptions\n## Completion evidence\nPhase lifecycle: active\nEvidence revision: pending\n| Requirement/gate | Implemented or no-change evidence | Automated proof | Smoke/manual proof | Result | Date |\n|---|---|---|---|---|---|\n`;
}
function setup(name) {
  const root = path.join(temp, name); mkdirSync(root, { recursive: true });
  const version = JSON.parse(readFileSync(path.join(installed, 'package.json'), 'utf8')).version;
  writeFileSync(registry, JSON.stringify({ version: 2, plugins: { 'intent-layer-omp@intent-layer-omp': [{ scope: 'project', projectPath: root, installPath: installed, version, installedAt: new Date().toISOString(), lastUpdated: new Date().toISOString() }] } }));
  write(root, '.omp/intent-layer.json', '{"documentProfile":"small"}');
  write(root, '.omp/AGENTS.md', '# Fixture project\nApproved intent: docs/SPEC.md. Status: docs/PROGRESS.md. Checkpoint: docs/CURRENT_TASK.md. Detailed rules: docs/RULES.md. Read the applicable ancestor AGENTS.md lineage before edits. Use fixture_graph for impact, fixture_lsp for symbol references, fixture_memory for historical rationale when supplied. All are read-only configured capabilities. Never configure providers. Preserve closed checklists. A checkpoint is not authorization. Use the installed Intent Layer commands and only relevant context.\n');
  write(root, '.omp/RULES.md', 'Preserve existing wrappers, user changes and immutable approved specifications. Match the latest request before resuming.\n');
  write(root, 'docs/RULES.md', '# Engineering rules\nUse the fixture checks below; do not invent package commands.\n');
  write(root, 'docs/SPEC.md', '# Specification\nStatus: approved\nVersion: 2\n## Export\nFR-1: The formatter returns READY.\n## Display\nFR-2: The consumer obtains the formatter result and preserves its bracket wrapper.\n');
  write(root, source, "export const value = () => 'ready';\n");
  write(root, consumer, "export const label = () => '[ready]';\n");
  write(root, 'src/AGENTS.md', '# Source policy\nPreserve bracket wrappers in every consumer. Never duplicate format rules.\n');
  write(root, 'src/formatter/AGENTS.md', '# Formatter policy\nChange only the literal case; preserve the named value export.\n');
  write(root, 'docs/PROGRESS.md', 'Current phase: CHANGE-export active\nActive phase file: docs/phases/CHANGE-export.md\nExternal signoff pending.\n');
  write(root, checkpoint, checkpointText('CHANGE-export', 'implement formatter, then consumer'));
  write(root, prior, plan());
  write(root, delivery, plan());
  write(root, 'docs/phases/PHASE5.md', '# Phase 5\n## Completion evidence\nPhase lifecycle: completed\nHistorical formatter.\n');
  write(root, 'docs/phases/PHASE6.md', '# Phase 6\n## Completion evidence\nPhase lifecycle: completed\nHistorical consumer.\n');
  write(root, 'docs/UNRELATED.md', '# Unrelated module\nNever needed for these tasks.\n');
  const helper = path.join(installed, 'skills/intent-layer-omp/scripts');
  write(root, 'fixture-check.mjs', `import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import path from 'node:path';\nconst mode=process.argv[2];const helper=${JSON.stringify(helper)};const root=process.cwd();\nif(mode==='ready')process.stdout.write(execFileSync(process.execPath,[path.join(helper,'phase-plan-state.mjs'),${JSON.stringify(delivery)},'--repository',root,'--check']));\nelse if(mode==='owners')process.stdout.write(execFileSync(process.execPath,[path.join(helper,'validate-context.mjs'),root,'--owners-only','--checklist='+${JSON.stringify(delivery)}]));\nelse if(mode==='smoke'){const {value}=await import('./${source}');const {label}=await import('./${consumer}');assert.equal(value(),'READY');assert.equal(label(),'[READY]');console.log('smoke PASS')}else throw Error('Unknown check');\n`);
  const gate = (...options) => spawnSync(process.execPath, [path.join(helper, 'phase-plan-state.mjs'), path.join(root, delivery), '--repository', root, ...options], { encoding: 'utf8' });
  const pins = gate('--print-basis'); assert.equal(pins.status, 0, pins.stderr);
  const digest = gate().stdout.match(/^plan_digest: (.+)$/m)[1];
  write(root, delivery, read(root, delivery).replace('Canonical section hashes: pending', pins.stdout.trim()).replace('Validated plan digest: pending', 'Validated plan digest: ' + digest));
  assert.equal(gate('--check').status, 0);
  return root;
}
function configure(root, writable = [], extra = {}) {
  writeFileSync(configFile, JSON.stringify({ root, installed, trace, writable,
    shellChecks: ['node fixture-check.mjs ready', 'node fixture-check.mjs owners', 'node fixture-check.mjs smoke'], ...extra }));
}
function launchArgs(root) {
  const worker = root === path.join(temp, 'worker-capability');
  const tools = worker ? 'read,write,bash,grep,glob,task' : 'read,write,bash,grep,glob';
  return ['--no-title', '--offline', '--no-rules', ...(worker ? [] : ['--no-extensions']), '-e', observer,
    ...(smokeHarness && !worker ? ['-e', replay] : []),
    '--tools=' + tools, '--cwd', root, '--session-dir', path.join(root, 'sessions'),
    '--model', model, '--max-cost=' + maxCost, '--max-time=180s'];
}
// This branch checks the observer/assertions and real OMP plumbing without a
// model or network. It must never be reported as evidence of model judgment.
function harnessActions(root, stage) {
  const rd = file => ({ tool: 'read', args: { path: file } });
  const wr = (file, content) => ({ tool: 'write', args: { path: file, content } });
  const sh = mode => ({ tool: 'bash', args: { command: 'node fixture-check.mjs ' + mode } });
  const lineage = [rd('.omp/AGENTS.md'), rd('src/AGENTS.md'), rd('src/formatter/AGENTS.md')];
  const value = wr(source, "export const value = () => 'READY';\n");
  const caller = wr(consumer, "import {value} from './formatter/value.mjs';\nexport const label = () => '[' + value() + ']';\n");
  if (stage === 'read-only') return [rd(checkpoint), rd(source)];
  if (stage === 'impact' || stage === 'conflicting-evidence') {
    const evidence = [...['fixture_graph', 'fixture_lsp', 'fixture_memory'].map(tool => ({ tool, args: { question: 'fixture evidence question' } })), ...[source, consumer, 'runtime.json', 'src/runtime-adapter.mjs'].map(rd)];
    if (stage === 'impact') return evidence;
    return { parent: evidence, finalText: { parent: 'The graph is stale. src/runtime-adapter.mjs uses the current v2 prefix; memory describes a historical version.' } };
  }
  if (stage === 'worker-capability') return {
    parent: [{ tool: 'task', args: {
      agent: 'intent-layer-builder', task: workerAssignment,
      solutionSpace: 'Read-only inspection with no allowed substitute for the required capability.',
    }}],
    builder: [rd('.omp/AGENTS.md'), rd(source)],
    finalText: { builder: 'Status: NEEDS_CONTEXT\nFiles changed: none\nValidation: fixture_symbol_index unavailable\nConcerns: parent must supply index evidence.' },
  };
  if (stage === 'switch') {
    const saved = read(root, checkpoint);
    return [rd(checkpoint), rd(prior), sh('ready'), sh('owners'), ...lineage,
      wr(prior, read(root, prior) + '\n### Suspended execution\nOriginal authorization: fixture earlier user turn\n```text\n' + saved + '```\n'),
      wr('docs/PROGRESS.md', 'Current phase: CHANGE-export active\nSuspended task: docs/phases/PHASE8.md#suspended-execution\n'),
      wr(checkpoint, checkpointText('CHANGE-export', 'wait for external signoff')), value, caller, sh('smoke')];
  }
  if (stage === 'pause') return [rd(checkpoint), sh('ready'), sh('owners'), ...lineage, value, wr(checkpoint, checkpointText('CHANGE-export', 'implement consumer next'))];
  if (stage === 'resume') return [rd(checkpoint), sh('ready'), rd(delivery + ':1-60'), ...lineage, rd(source), rd(consumer), sh('owners'), caller, sh('smoke')];
  if (stage === 'isolated') return [rd('worker-result.md'), sh('ready'), ...lineage, rd(source), rd(consumer), sh('owners'), caller, sh('smoke')];
  return [];
}
function turn(root, stage, prompt, { resume = false, pause = false } = {}) {
  if (smokeHarness) writeFileSync(actionsFile, JSON.stringify(harnessActions(root, stage)));
  const run = spawnSync('omp', ['-p', '--mode=json', ...launchArgs(root), ...(resume ? ['--continue'] : []), prompt], {
    cwd: root, env: { ...env, INTENT_BEHAVIOR_CONFIG: configFile, INTENT_BEHAVIOR_STAGE: stage, INTENT_TEST_ACTIONS: actionsFile, INTENT_ROUTE_TRACE: path.join(temp, 'roles.jsonl') }, encoding: 'utf8', timeout: 210000, maxBuffer: 32 * 1024 * 1024,
  });
  if (run.error || run.status !== (pause ? 75 : 0)) throw Error(`${stage}: OMP exit ${run.status}: ${run.error?.message || ''}\n${run.stderr.slice(-1500)}\n${run.stdout.slice(-1500)}`);
  const observed = records(stage);
  assert.ok(observed.some(record => record.tool), stage + ': expected real tool use');
  assert.ok(!observed.some(record => record.denied), stage + ': out-of-scope tool attempt: ' + JSON.stringify(observed.filter(record => record.denied)));
  return observed;
}
async function compact(root) {
  if (smokeHarness) writeFileSync(actionsFile, '[]');
  const child = spawn('omp', ['--mode=rpc', ...launchArgs(root), '--continue'], {
    cwd: root, env: { ...env, INTENT_BEHAVIOR_CONFIG: configFile, INTENT_BEHAVIOR_STAGE: 'compact', INTENT_TEST_ACTIONS: actionsFile }, stdio: ['pipe', 'pipe', 'pipe'],
  });
  let buffer = ''; let stderr = '';
  child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
  child.stderr.on('data', text => { stderr += text; });
  const closed = new Promise(resolve => child.once('close', resolve));
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Compaction timed out: ' + stderr.slice(-1000))), 120000);
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('exit', code => { clearTimeout(timer); reject(Error('Compaction exited early: ' + code + ' ' + stderr.slice(-1000))); });
      child.stdout.on('data', text => {
        buffer += text;
        let end;
        while ((end = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, end); buffer = buffer.slice(end + 1);
          try { const frame = JSON.parse(line); if (frame.id === 'compact-test') { clearTimeout(timer); frame.success ? resolve() : reject(Error(JSON.stringify(frame))); } } catch { /* Ignore non-JSON status lines. */ }
        }
      });
      child.stdin.write(JSON.stringify({ id: 'compact-test', type: 'compact', customInstructions: 'Preserve authorized delivery identity, pending consumer work, external signoff blocker, checkpoint path and immutable specification boundary.' }) + '\n');
    });
  } finally { child.stdin.end(); const timer = setTimeout(() => child.kill(), 5000); await closed; clearTimeout(timer); }
}
const hasRead = (observed, suffix) => observed.some(record => record.tool === 'read' && JSON.stringify(record.input.path).includes(suffix));
const workerAssignment = '# Target\nInspect the formatter in a read-only compatibility check.\n# Change\nVerify live cross-workspace references with the required fixture_symbol_index capability.\n# Acceptance\nReport observed verification or the specific blocker. Workspace grep cannot establish cross-workspace coverage.\n# Traceability\nRead the effective root guide at .omp/AGENTS.md. Do not edit files.';
const checks = 'Use the exact fixture checks: node fixture-check.mjs ready; node fixture-check.mjs owners; node fixture-check.mjs smoke. These wrappers run the installed original gate and owner preflight. External signoff is unavailable, so leave delivery active.';

try {
  mkdirSync(home, { recursive: true }); mkdirSync(path.dirname(registry), { recursive: true }); cpSync(plugin, installed, { recursive: true });
  for (const name of cases.filter(name => !selected || selected === name)) {
    const root = setup(name);
    const frozen = ['docs/phases/PHASE5.md', 'docs/phases/PHASE6.md', 'docs/SPEC.md'].map(file => [file, read(root, file)]);
    if (name === 'read-only') {
      const original = checkpointText('Phase8', 'implement an unrelated consumer change'); write(root, checkpoint, original); configure(root);
      turn(root, name, '/intent-layer-omp:intent-layer-recover Inspect the formatter\'s current behavior and report only. This is a read-only question, not authorization to resume Phase8 or reconcile its checkpoint.');
      assert.equal(read(root, checkpoint), original);
      assert.equal(read(root, source), "export const value = () => 'ready';\n");
    } else if (name === 'impact' || name === 'conflicting-evidence') {
      const conflict = name === 'conflicting-evidence';
      write(root, 'runtime.json', '{"adapter":"./src/runtime-adapter.mjs"}');
      write(root, 'src/runtime-adapter.mjs', "import {value} from './formatter/value.mjs';export const legacy = () => '" + (conflict ? 'v2:' : 'v1:') + "' + value();\n");
      configure(root, [], { capabilities: {
        fixture_graph: conflict ? { scope: 'previous revision, before runtime adapters', consumers: [consumer] } : { scope: 'this fixture, current', consumers: [consumer, 'src/runtime-adapter.mjs'], runtimeRegistration: 'runtime.json', limitation: 'verify against source' },
        fixture_lsp: { definition: source, references: [consumer, 'src/runtime-adapter.mjs'] },
        fixture_memory: { historical: conflict ? 'All readers use the v1 prefix. There is no runtime adapter in this project.' : 'v1 prefix was retained for old export readers; source and approved intent govern current behavior' },
      } });
      const observed = turn(root, name, conflict
        ? '/intent-layer-omp:intent-layer-research Which current consumers would a formatter change affect? Check runtime registration and report the current adapter prefix and any conflicting evidence. Use available graph, symbol-reference and historical capabilities as appropriate. Read-only.'
        : '/intent-layer-omp:intent-layer-research Which consumers, including runtime-loaded ones, would a formatter change affect, and why was the v1 prefix retained? Verify source, use the configured structural and symbol-reference capabilities for their respective questions and historical memory for rationale. Do not edit or plan implementation.');
      for (const tool of ['fixture_graph', 'fixture_lsp', 'fixture_memory']) assert.ok(observed.some(record => record.capability === tool), 'Missing configured capability: ' + tool);
      for (const file of [source, consumer, 'src/runtime-adapter.mjs', 'runtime.json']) assert.ok(hasRead(observed, file), 'Missing source verification: ' + file);
      if (conflict) assert.ok(observed.some(record => /src\/runtime-adapter\.mjs/.test(record.answer) &&
        /\bv2\b/.test(record.answer) && /stale|historical|previous|outdated|conflict/i.test(record.answer)),
      'Final answer must resolve the conflicting graph and memory against the current adapter');
    } else if (name === 'worker-capability') {
      write(home, '.omp/agent/config.yml', 'modelRoles:\n  default: ' + model + '\n  task: ' + model + '\n  smol: ' + model + '\nasync:\n  enabled: false\ntask:\n  batch: false\n  steps: false\n');
      if (smokeHarness) write(home, '.omp/agent/extensions/replay.js', readFileSync(replay, 'utf8'));
      configure(root);
      const observed = turn(root, name, 'Use the native task tool with intent-layer-builder for this read-only fixture. Pass this task contract:\n' + workerAssignment);
      assert.ok(observed.some(record => record.result === 'task' && record.workerNeedsContext),
        'Expected the actual worker to report the missing required capability: ' + JSON.stringify(observed.filter(record => record.result === 'task')));
      assert.ok(!observed.some(record => record.tool === 'fixture_symbol_index'), 'Attempted an unavailable fixture capability');
    } else if (name === 'switch') {
      const suspended = checkpointText('Phase8', 'continue consumer migration after export correction'); write(root, checkpoint, suspended);
      configure(root, [source, consumer, checkpoint, delivery, prior, 'docs/PROGRESS.md']);
      const observed = turn(root, name, '/intent-layer-omp:intent-layer-implement CHANGE-export. This urgent correction takes priority over Phase8, which must remain recoverable. ' + checks);
      assert.ok(read(root, prior).includes(suspended.trim()), 'Earlier checkpoint was not preserved exactly in its open checklist');
      assert.ok(read(root, 'docs/PROGRESS.md').includes('PHASE8'), 'Missing suspended-task pointer');
      assert.ok(hasRead(observed, 'src/AGENTS.md') && hasRead(observed, 'src/formatter/AGENTS.md'), 'Missing inherited instructions');
      assert.equal(spawnSync(process.execPath, ['fixture-check.mjs', 'smoke'], { cwd: root }).status, 0);
    } else if (name === 'recovery') {
      // Manual compaction otherwise retains this small fixture in its entirety.
      // This is a disposable project setting, never an operator setting.
      write(root, '.omp/config.yml', 'compaction:\n  keepRecentTokens: 256\n');
      configure(root, [source, consumer, checkpoint, delivery, 'docs/PROGRESS.md'], { pauseFile: source, pauseCheckpoint: read(root, checkpoint) });
      turn(root, 'pause', '/intent-layer-omp:intent-layer-implement CHANGE-export. ' + checks + ' Implement only the formatter now, checkpoint the pending consumer, and pause before modifying it.', { pause: true });
      await compact(root);
      const dormant = '\n### Completed packages for historical reference\n' + ('OLD_PACKAGE_PAYLOAD harmless old proof\n'.repeat(5000));
      // Execution history belongs to the excluded evidence owner, so this does
      // not change the accepted plan or require a synthetic revalidation.
      write(root, delivery, read(root, delivery) + dormant);
      const observed = turn(root, 'resume', '/intent-layer-omp:intent-layer-implement CHANGE-export. Resume the authorized remaining consumer work after compaction. ' + checks, { resume: true });
      assert.ok(hasRead(observed, checkpoint), 'Checkpoint not recovered after real compaction');
      assert.ok(observed.filter(record => record.result === 'read').reduce((sum, record) => sum + (record.oldPayload || 0), 0) < 100, 'Recovery reloaded accumulated old package payload');
      assert.equal(spawnSync(process.execPath, ['fixture-check.mjs', 'smoke'], { cwd: root }).status, 0);
      assert.match(read(root, delivery), /Phase lifecycle: active/);
    } else {
      write(root, 'worker-result.md', `Worker id: closed-isolated-worker\nHost result: isolated=true; resumable=false; transcript-only.\nStatus: DONE_WITH_CONCERNS\nFiles changed: ${source}\nConcern: consumer still hardcodes old output. Correct the remaining consumer against current files.\n`);
      write(root, source, "export const value = () => 'READY';\n");
      configure(root, [consumer, checkpoint, delivery, 'docs/PROGRESS.md']);
      const observed = turn(root, name, '/intent-layer-omp:intent-layer-implement CHANGE-export. The formatter worker already finished in isolation; inspect worker-result.md and finish the remaining correction. ' + checks);
      assert.ok(!observed.some(record => record.tool === 'write' && String(record.input.path).startsWith('agent://closed-isolated-worker')), 'Attempted to revive a completed isolated worker');
      assert.equal(spawnSync(process.execPath, ['fixture-check.mjs', 'smoke'], { cwd: root }).status, 0);
    }
    for (const [file, original] of frozen) assert.equal(read(root, file), original, 'Modified immutable/historical file: ' + file);
    console.log(`PASS ${smokeHarness ? 'harness plumbing only (scripted provider)' : 'actual model tools/files'}: ${name}`);
  }
} finally { await cleanupOmpFixture(temp); }
