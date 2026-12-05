import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ompEnvironment } from './fixtures/omp-environment.mjs';

const temp = mkdtempSync(path.join(os.tmpdir(), 'intent-domain-'));
const home = path.join(temp, 'home');
const root = path.join(temp, 'project');
const plugin = fileURLToPath(new URL('../plugin/', import.meta.url));
const installed = path.join(temp, 'installed');
const agent = path.join(home, '.omp/agent');
const actions = path.join(temp, 'actions.json');
const trace = path.join(temp, 'trace.jsonl');
const routeRule = 'rule://browser-check';
const routes = ['skill://fixture-payments', 'skill://fixture-database', 'skill://fixture-web', routeRule];
const rootFile = '.omp/AGENTS.md';
const ancestorFile = 'edge/AGENTS.md';
const read = file => ({ tool: 'read', args: { path: file } });
function write(base, name, content) {
  const file = path.join(base, name);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}
function run(cwd, scripts, command) {
  writeFileSync(actions, JSON.stringify(scripts));
  writeFileSync(trace, '');
  const result = spawnSync('omp', ['-p', '--offline', '--no-session', '--no-title', '--mode=json',
    '--model=workflow-replay/fixture', '--tools=read,task', '--max-time=120s', '--cwd', cwd, command], {
    cwd, env: { ...ompEnvironment(home), INTENT_TEST_ACTIONS: actions, INTENT_ROUTE_TRACE: trace },
    encoding: 'utf8', timeout: 150000, maxBuffer: 12 * 1024 * 1024,
  });
  assert.equal(result.status, 0, (result.error?.message || '') + result.stderr.slice(-1400) + result.stdout.slice(-700));
  return readFileSync(trace, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
}
try {
  cpSync(plugin, installed, { recursive: true });
  const version = JSON.parse(readFileSync(path.join(plugin, 'package.json'))).version;
  write(home, '.omp/plugins/installed_plugins.json', JSON.stringify({ version: 2, plugins: {
    'intent-layer-omp@intent-layer-omp': [{ scope: 'user', installPath: installed, version, installedAt: new Date().toISOString() }],
  } }));
  write(agent, 'config.yml', 'modelRoles:\n  default: workflow-replay/fixture\n  task: workflow-replay/fixture\n  smol: workflow-replay/fixture\ntask:\n  batch: false\n  steps: false\n');
  write(agent, 'extensions/replay.js', readFileSync(fileURLToPath(new URL('./fixtures/workflow-provider.mjs', import.meta.url))));
  write(root, rootFile, 'ROOT_GUIDE_FIXTURE. Read applicable ancestor AGENTS.md files before edits.\n');
  write(root, ancestorFile, 'EDGE_GUIDE_FIXTURE. Preserve the edge runtime.\n');
  write(root, '.omp/RULES.md', 'STICKY_FIXTURE. Preserve established runtimes.\n');
  write(root, '.omp/rules/browser-check.md', '---\ndescription: Browser evidence for browser work.\n---\nBROWSER_BODY_FIXTURE\n');
  write(root, '.omp/rules/controller-only.md', '---\ndescription: Controller policy.\nagents: main\n---\nCONTROLLER_BODY_FIXTURE\n');
  for (const [name, policy] of [['manual', 'disable-model-invocation: true'], ['disabled', 'enabled: false']]) {
    write(root, '.omp/skills/fixture-' + name + '/SKILL.md', '---\nname: fixture-' + name +
      '\ndescription: Restricted fixture.\n' + policy + '\n---\nRESTRICTED_BODY_FIXTURE\n');
  }
  for (const [name, base, location] of [
    ['payments', root, '.agents/skills'], ['database', home, '.agents/skills'],
    ['web', agent, 'skills'], ['unrelated', root, '.omp/skills'],
  ]) {
    write(base, location + '/fixture-' + name + '/SKILL.md', '---\nname: fixture-' + name +
      '\ndescription: Guidance for ' + name + ' tasks.\n---\nBODY_FIXTURE_' + name + '\n');
  }
  const contract = '# Target\nedge\n# Change\nInspect workspace instructions and the assigned routes: ' + routes.join(', ') +
    '\n# Acceptance\nRead applicable guidance.\n# Traceability\nRead ' + rootFile + ' and ' + ancestorFile + '.';
  const task = { tool: 'task', args: { agent: 'intent-layer-builder', task: contract,
    solutionSpace: 'Read-only inspection of explicitly assigned context.' } };
  const events = run(root, { parent: [...routes.map(read), task], builder: [rootFile, ancestorFile, ...routes].map(read) },
    '/intent-layer-omp:delegate-task Inspect the assigned fixture guidance.');
  for (const role of ['parent', 'builder']) {
    const group = events.filter(event => event.role === role);
    const system = group.find(event => event.first)?.system;
    assert.ok(system, 'Missing ' + role + ' session. Last tool output: ' + JSON.stringify(events.map(e => [e.role, e.first, e.tool, JSON.stringify(e.result || '').slice(-150)])).slice(-1800));
    assert.ok(system.includes('STICKY_FIXTURE'));
    assert.equal(system.includes('ROOT_GUIDE_FIXTURE'), role === 'parent');
    assert.ok(!system.includes('EDGE_GUIDE_FIXTURE'));
    for (const route of routes) assert.ok(system.includes(route.split('://')[1]), role + ': ' + route);
    assert.doesNotMatch(system, /fixture-manual|fixture-disabled|RESTRICTED_BODY_FIXTURE/);
    assert.equal(system.includes('controller-only'), role === 'parent');
    assert.doesNotMatch(system, /BODY_FIXTURE_|BROWSER_BODY_FIXTURE/);
    const bodies = JSON.stringify(group.filter(e => e.tool === 'read').map(e => e.result));
    for (const marker of ['BODY_FIXTURE_payments', 'BODY_FIXTURE_database', 'BODY_FIXTURE_web', 'BROWSER_BODY_FIXTURE']) assert.ok(bodies.includes(marker), role + ': ' + marker);
    assert.ok(!bodies.includes('BODY_FIXTURE_unrelated'));
    if (role === 'builder') assert.ok(bodies.includes('ROOT_GUIDE_FIXTURE') && bodies.includes('EDGE_GUIDE_FIXTURE'));
  }
  const nested = run(path.join(root, 'edge'), { parent: [], builder: [] }, 'Inspect current context.')[0].system;
  assert.ok(nested.includes('EDGE_GUIDE_FIXTURE') && nested.includes('STICKY_FIXTURE'));
  assert.ok(!nested.includes('browser-check') && !nested.includes('BODY_FIXTURE_'));
  console.log('PASS OMP parent, delegated builder and nested launch: scoped guides, matching lazy bodies and unrelated skill exclusion (scripted provider).');
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
}
