import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { ompEnvironment } from './fixtures/omp-environment.mjs';
import { INTENT_LAYER_WORKFLOW_COMMAND_NAMES } from '../plugin/skills/intent-layer-omp/scripts/common.mjs';

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url));
const pluginRoot = path.join(repositoryRoot, 'plugin');
const pluginVersion = JSON.parse(readFileSync(path.join(pluginRoot, 'package.json'), 'utf8')).version;
const commandNames = [...INTENT_LAYER_WORKFLOW_COMMAND_NAMES];

async function runLocalRpcCommand(cwd, environment, commandName, { timeoutMs = 20_000, argument = '' } = {}) {
  const child = spawn('omp', ['--mode', 'rpc', '--no-session', '--tools=read', '--cwd', cwd], {
    cwd,
    env: environment,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  let sent = false;
  let settled = false;
  const closed = new Promise((resolve) => child.once('close', resolve));
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    stdout += chunk;
  });
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
  });

  try {
    return await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        child.kill();
        reject(new Error(`Timed out waiting for /${commandName}.\nstdout:\n${stdout}\nstderr:\n${stderr}`));
      }, timeoutMs);

      const inspect = () => {
        for (const line of stdout.split(/\r?\n/)) {
          if (!line.trim()) continue;
          let frame;
          try {
            frame = JSON.parse(line);
          } catch {
            continue;
          }
          if (!sent && frame.type === 'available_commands_update') {
            const names = (frame.commands ?? []).map((command) => command.name);
            if (names.includes(commandName)) {
              sent = true;
              child.stdin.write(`${JSON.stringify({ id: `run-${commandName}`, type: 'prompt', message: `/${commandName} ${argument}`.trimEnd() })}\n`);
            }
          }
          if (
            !settled &&
            frame.type === 'extension_ui_request' &&
            frame.method === 'notify' &&
            typeof frame.message === 'string' &&
            frame.message.startsWith('INTENT_LAYER_OMP_BOUNDARY')
          ) {
            settled = true;
            clearTimeout(timeout);
            resolve(frame.message);
          }
        }
      };
      child.stdout.on('data', inspect);
      child.once('error', (error) => {
        clearTimeout(timeout);
        reject(error);
      });
      child.once('exit', (code) => {
        inspect();
        if (!settled) {
          clearTimeout(timeout);
          reject(new Error(`OMP exited before /${commandName} completed (${code}).\nstdout:\n${stdout}\nstderr:\n${stderr}`));
        }
      });
    });
  } finally {
    const shutdownTimeout = setTimeout(() => child.kill(), 5_000);
    try {
      if (!child.stdin.destroyed) child.stdin.end();
      await closed;
    } finally {
      clearTimeout(shutdownTimeout);
    }
  }
}

const temporaryRoot = mkdtempSync(path.join(tmpdir(), 'intent-layer-omp-e2e-'));
const root = path.join(temporaryRoot, "project with space's");
const testHome = path.join(temporaryRoot, 'home');
const installedPluginRoot = path.join(temporaryRoot, "installed plugin's payload");
const agentDirectory = path.join(testHome, '.omp', 'agent');
// OMP deliberately excludes the user home from project discovery.
mkdirSync(root, { recursive: true });
mkdirSync(testHome, { recursive: true });
cpSync(pluginRoot, installedPluginRoot, { recursive: true });
let child;
function cleanup() {
  if (child && child.exitCode === null) child.kill();
  try {
    rmSync(temporaryRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch {
    // A failing assertion reports the retained exact temp path in its surrounding error context.
  }
}
process.once('exit', cleanup);
const registryFile = path.join(testHome, '.omp', 'plugins', 'installed_plugins.json');
mkdirSync(path.dirname(registryFile), { recursive: true });
writeFileSync(
  registryFile,
  JSON.stringify(
    {
      version: 2,
      plugins: {
        'intent-layer-omp@intent-layer-omp': [
          {
            scope: 'project',
            projectPath: root,
            installPath: installedPluginRoot,
            version: pluginVersion,
            installedAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
          },
        ],
      },
    },
    null,
    2,
  ),
);

const isolatedEnvironment = {
  ...ompEnvironment(testHome),
  USERPROFILE: testHome,
  HOME: testHome,
  PI_CONFIG_DIR: '.omp',
  OMP_PROFILE: '',
  PI_PROFILE: '',
  XDG_DATA_HOME: path.join(temporaryRoot, 'xdg-data'),
  XDG_STATE_HOME: path.join(temporaryRoot, 'xdg-state'),
  XDG_CACHE_HOME: path.join(temporaryRoot, 'xdg-cache'),
  XDG_CONFIG_HOME: path.join(temporaryRoot, 'xdg-config'),
  PI_CODING_AGENT_DIR: agentDirectory,
  OPENAI_API_KEY: 'intent-layer-command-discovery-placeholder',
};
const versionProbe = spawnSync('omp', ['--version'], { encoding: 'utf8', env: isolatedEnvironment });
if (versionProbe.status !== 0) {
  throw new Error(`OMP is required for this end-to-end check.\n${versionProbe.stderr || versionProbe.stdout}`);
}

async function readNativeCatalog(extraArgs = []) {
  child = spawn(
    'omp',
    ['--mode', 'rpc', '--no-session', '--tools=task', '--no-rules', ...extraArgs, '--cwd', root],
    {
      cwd: root,
      env: isolatedEnvironment,
      stdio: ['pipe', 'pipe', 'pipe'],
    },
  );

  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    stdout += chunk;
  });
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
  });

  const responses = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error(`Timed out waiting for OMP command/agent discovery.\nstdout:\n${stdout}\nstderr:\n${stderr}`));
    }, 20_000);
    const received = new Map();

    const inspect = () => {
      for (const line of stdout.split(/\r?\n/)) {
        if (!line.trim()) continue;
        try {
          const frame = JSON.parse(line);
          if (frame.id === 'intent-layer-commands' || frame.id === 'intent-layer-state') {
            received.set(frame.id, frame);
          }
          if (received.size === 2) {
            clearTimeout(timeout);
            resolve(received);
            return;
          }
        } catch {
          // RPC stdout can be inspected in the eventual failure message.
        }
      }
    };
    child.stdout.on('data', inspect);
    child.once('error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once('exit', (code) => {
      inspect();
      if (!stdout.split(/\r?\n/).some((line) => line.includes('intent-layer-commands'))) {
        clearTimeout(timeout);
        reject(new Error(`OMP exited before command discovery completed (${code}).\nstdout:\n${stdout}\nstderr:\n${stderr}`));
      }
    });

    child.stdin.write(`${JSON.stringify({ id: 'intent-layer-commands', type: 'get_available_commands' })}\n`);
    child.stdin.write(`${JSON.stringify({ id: 'intent-layer-state', type: 'get_state' })}\n`);
  });

  const exitPromise = child.exitCode !== null ? Promise.resolve(child.exitCode) : new Promise((resolve) => child.once('exit', resolve));
  child.stdin.end();
  const exitedGracefully = await Promise.race([
    exitPromise.then(() => true),
    new Promise((resolve) => setTimeout(() => resolve(false), 5_000)),
  ]);
  if (!exitedGracefully) {
    child.kill();
    await exitPromise;
  }
  return responses;
}

try {
  const responses = await readNativeCatalog();
  const response = responses.get('intent-layer-commands');
  const stateResponse = responses.get('intent-layer-state');
  const commands = response.commands ?? response.data?.commands ?? response.result?.commands ?? [];
  const availableNames = commands.map((command) => (typeof command === 'string' ? command : command.name));
  assert.ok(availableNames.includes('skill:intent-layer-omp'), 'Marketplace session did not discover the Intent Layer skill.');
  for (const name of commandNames) {
    assert.ok(
      availableNames.includes(`intent-layer-omp:${name}`),
      `Missing marketplace command intent-layer-omp:${name}. Available custom commands: ${availableNames.filter((item) => item?.includes('intent-layer')).join(', ')}`,
    );
    assert.equal(availableNames.includes(name), false, `Unexpected bare command alias: ${name}`);
  }
  const tools = stateResponse.dumpTools ?? stateResponse.data?.dumpTools ?? stateResponse.result?.dumpTools ?? [];
  const taskTool = tools.find((tool) => tool.name === 'task');
  assert.ok(taskTool, `OMP state did not expose the task tool. State: ${JSON.stringify(stateResponse).slice(0, 2000)}`);
  assert.match(
    taskTool.description ?? '',
    /intent-layer-builder/,
    'Marketplace session did not register intent-layer-builder in task-agent discovery.',
  );

  const contextProject = path.join(root, 'context-project');
  const contextChild = path.join(contextProject, 'packages', 'api');
  const contextExtensionDirectory = path.join(contextChild, '.omp', 'extensions');
  mkdirSync(path.join(contextProject, '.git'), { recursive: true });
  mkdirSync(path.join(contextProject, '.omp'), { recursive: true });
  mkdirSync(contextExtensionDirectory, { recursive: true });
  writeFileSync(path.join(contextProject, '.omp', 'RULES.md'), 'ROOT_STICKY_RULE_MARKER_7D3E\n');
  writeFileSync(path.join(contextChild, '.omp', 'AGENTS.md'), 'CHILD_CONTEXT_MARKER_A94C\n');
  writeFileSync(
    path.join(contextExtensionDirectory, 'intent-layer-boundary-probe.js'),
    [
      'export default function boundaryProbe(pi) {',
      "  pi.registerCommand('intent-layer-boundary-probe', {",
      "    description: 'Inspect native OMP boundary behavior without invoking a model',",
      '    handler: async (_args, ctx) => {',
      '      const prompt = JSON.stringify(ctx.getSystemPrompt());',
      "      ctx.ui.notify(`INTENT_LAYER_OMP_BOUNDARY root=${prompt.includes('ROOT_STICKY_RULE_MARKER_7D3E')} context=${prompt.includes('CHILD_CONTEXT_MARKER_A94C')} child=${prompt.includes('CHILD_STICKY_RULE_MARKER_2B61')}`, 'info');",
      '    },',
      '  });',
      '}',
      '',
    ].join('\n'),
  );

  const missingChildSticky = await runLocalRpcCommand(contextChild, isolatedEnvironment, 'intent-layer-boundary-probe');
  assert.equal(missingChildSticky, 'INTENT_LAYER_OMP_BOUNDARY root=false context=true child=false');

  writeFileSync(path.join(contextChild, '.omp', 'RULES.md'), 'CHILD_STICKY_RULE_MARKER_2B61\n');
  const childSticky = await runLocalRpcCommand(contextChild, isolatedEnvironment, 'intent-layer-boundary-probe');
  assert.equal(childSticky, 'INTENT_LAYER_OMP_BOUNDARY root=false context=true child=true');

  // Inspect actual native context and execute the real BashTool without a model.
  mkdirSync(path.join(root, '.omp', 'extensions'), { recursive: true });
  writeFileSync(path.join(root, '.omp', 'AGENTS.md'), 'OMP_ROOT_MAP_MARKER\nFor graph work, read the provider-managed block in standalone `AGENTS.md`.\n');
  writeFileSync(path.join(root, 'AGENTS.md'), '<!-- gortex:communities:start -->\nEXTERNAL_ROOT_MARKER\n<!-- gortex:communities:end -->\n');
  writeFileSync(path.join(root, '.omp', 'RULES.md'), 'PROJECT_STICKY_MARKER\n');
  mkdirSync(agentDirectory, { recursive: true });
  writeFileSync(path.join(agentDirectory, 'RULES.md'), 'USER_STICKY_MARKER\n');
  const helperCommand = (name, args) => `intent_layer_helper="$(realpath skill://intent-layer-omp/scripts/${name}.mjs)" && node "$intent_layer_helper" ${args}`;
  const quoteShellArgument = (value) => "'" + value.replaceAll("'", "'\"'\"'") + "'";
  const helperChecks = ['validate-context', 'detect-state', 'analyze-structure', 'estimate-tokens', 'phase-plan-state', 'context-freshness']
    .map((name) => ({ name, args: '--help', expected: `Usage: node ${name}.mjs` }));
  const helperTarget = path.join(temporaryRoot, "validation target's files");
  mkdirSync(path.join(helperTarget, '.omp'), { recursive: true });
  writeFileSync(path.join(helperTarget, '.omp', 'AGENTS.md'), '# Helper invocation target\n');
  writeFileSync(path.join(helperTarget, '.omp', 'RULES.md'), '# Helper invocation rules\n');
  helperChecks.push({
    name: 'validate-context',
    args: quoteShellArgument(helperTarget),
    expected: '=== OMP Context Validation ===',
  });
  writeFileSync(path.join(root, '.omp', 'extensions', 'surface-probe.js'), `
import path from 'node:path';
import { BashTool, loadSkills, settings } from '@oh-my-pi/pi-coding-agent';
export default function probe(pi) {
  pi.registerCommand('intent-layer-surface-probe', {
    description: 'Test native context loading and helper execution without a model',
    handler: async (mode, ctx) => {
      try {
        const prompt = JSON.stringify(ctx.getSystemPrompt());
        const { skills } = await loadSkills({ cwd: ctx.cwd });
        const tool = new BashTool({ cwd: ctx.cwd, settings, skills, getSessionFile: () => undefined });
        const localWinner = skills.find(skill => skill.name === 'intent-layer-omp');
        const qualified = skills.find(skill => skill.name === 'intent-layer-omp/intent-layer-omp');
        const providerRead = await tool.execute('provider-proof', { command: 'cat AGENTS.md' });
        const retrievedProvider = !providerRead.isError && providerRead.content.some(item => item.type === 'text' && item.text.includes('EXTERNAL_ROOT_MARKER'));
        const helperResults = [];
        const checks = mode === 'all' ? ${JSON.stringify(helperChecks)} : mode === 'alias' ? ${JSON.stringify(helperChecks.slice(-1))} : [];
        for (const check of checks) {
          const quote = ${quoteShellArgument.toString()};
          const original = ${helperCommand.toString()};
          const command = qualified
            ? 'node ' + quote(path.join(path.dirname(qualified.filePath), 'scripts', check.name + '.mjs')) + ' ' + check.args
            : original(check.name, check.args);
          const result = await tool.execute('helper-probe-' + check.name, { command });
          const output = result.content.filter(item => item.type === 'text').map(item => item.text).join('\\n');
          helperResults.push({ name: check.name, passed: output.includes(check.expected) && !result.isError, output });
        }
        ctx.ui.notify('INTENT_LAYER_OMP_BOUNDARY ' + JSON.stringify({
          retrievedProvider,
          qualifiedPath: qualified?.filePath,
          barePath: localWinner?.filePath,
          root: prompt.includes('OMP_ROOT_MAP_MARKER'),
          provider: prompt.includes('EXTERNAL_ROOT_MARKER'),
          route: prompt.includes('provider-managed block in standalone'),
          project: prompt.includes('PROJECT_STICKY_MARKER'),
          user: prompt.includes('USER_STICKY_MARKER'),
          helper: helperResults.every(result => result.passed),
          helperOutput: helperResults.filter(result => !result.passed),
          promptCharacters: prompt.length
        }), 'info');
      } catch (error) { ctx.ui.notify('INTENT_LAYER_OMP_BOUNDARY ' + JSON.stringify({ probeError: String(error.stack || error) }), 'error'); }
    }
  });
}
`);
  const probe = async (argument = '') => {
    const data = JSON.parse((await runLocalRpcCommand(root, isolatedEnvironment, 'intent-layer-surface-probe', { timeoutMs: 180_000, argument })).replace('INTENT_LAYER_OMP_BOUNDARY ', ''));
    assert.ifError(data.probeError);
    return data;
  };
  const native = await probe('all');
  assert.equal(native.root, true);
  assert.equal(native.retrievedProvider, true, 'Standalone provider guidance must be retrievable on demand.');
  assert.equal(native.provider, false, 'Standalone root is hidden at the same depth.');
  assert.equal(native.route, true, 'Hidden provider guidance needs a targeted root route.');
  assert.equal(native.project, true);
  assert.equal(native.user, true, 'Ordinary project and user sticky rules must coexist.');
  assert.equal(native.helper, true, `Native BashTool must execute resolved installed helpers with all sibling imports and quoted target paths. Output: ${JSON.stringify(native.helperOutput)}`);
  mkdirSync(path.join(root, '.omp', 'rules'), { recursive: true });
  writeFileSync(path.join(root, '.omp', 'rules', 'RULES@project.mdc'), '---\nenabled: true\nalwaysApply: true\n---\nPROJECT_COLLISION_MARKER\n');
  const collision = await probe();
  assert.equal(collision.project, false, 'A regular RULES@project rule occupies the project sticky identity.');
  assert.equal(collision.user, true);
  writeFileSync(path.join(root, '.omp', 'rules', 'RULES@project.mdc'), '---\nenabled: false\nalwaysApply: true\n---\nPROJECT_COLLISION_MARKER\n');
  const disabled = await probe();
  assert.equal(disabled.project, true);
  const localSkill = path.join(root, '.omp', 'skills', 'intent-layer-omp');
  mkdirSync(localSkill, { recursive: true });
  writeFileSync(path.join(localSkill, 'SKILL.md'), '---\nname: intent-layer-omp\ndescription: Local collision fixture\n---\nLocal skill.\n');
  const shadowed = await probe('alias');
  assert.equal(path.resolve(shadowed.barePath), path.join(localSkill, 'SKILL.md'));
  assert.equal(path.resolve(shadowed.qualifiedPath), path.join(installedPluginRoot, 'skills', 'intent-layer-omp', 'SKILL.md'));
  assert.equal(shadowed.helper, true, JSON.stringify(shadowed.helperOutput));
  const localAgents = path.join(root, '.omp', 'agents');
  mkdirSync(localAgents, { recursive: true });
  writeFileSync(path.join(localAgents, 'shadow.md'), '---\nname: intent-layer-builder\ndescription: Local builder collision fixture\n---\nRead-only fixture.\n');
  for (const [batch, steps] of [[false, true], [true, false], [true, true], [false, false]]) {
    const overlay = path.join(temporaryRoot, 'task-shape.yml');
    writeFileSync(overlay, `task:\n  batch: ${batch}\n  steps: ${steps}\n`);
    const frames = await readNativeCatalog([`--config=${overlay}`]);
    const state = frames.get('intent-layer-state');
    const task = (state.data ?? state.result ?? state).dumpTools.find(tool => tool.name === 'task');
    assert.match(task.description, /Local builder collision fixture/);
    const schema = task.parameters ?? task.inputSchema;
    assert.ok(schema?.properties, 'Missing task wire schema: ' + Object.keys(task));
    const item = batch ? schema.properties.tasks.items : schema;
    assert.ok(item.properties[steps ? 'steps' : 'task']);
    assert.equal(item.properties[steps ? 'task' : 'steps'], undefined);
    assert.ok(item.properties.solutionSpace);
  }
  const timeoutProject = path.join(temporaryRoot, 'timeout project');
  mkdirSync(timeoutProject);
  await assert.rejects(
    runLocalRpcCommand(timeoutProject, isolatedEnvironment, 'missing-probe-command', { timeoutMs: 250 }),
    /Timed out waiting for \/missing-probe-command/,
  );
  rmSync(timeoutProject, { recursive: true, force: true });
  console.log(`Native effective prompt: ${native.promptCharacters} characters in isolated probe; same-depth routing, sticky coexistence/collision/disabled rules, targeted provider retrieval, six installed helpers, same-name skill/agent collisions, all four batch/steps schemas, quoted paths and timeout cleanup passed.`);

  console.log(
    `OMP ${versionProbe.stdout.trim()} discovered the skill, intent-layer-builder agent, and all ${commandNames.length} namespaced Intent Layer commands; native nested-boundary behavior matched the documented contract.`,
  );
} finally {
  cleanup();
  process.removeListener('exit', cleanup);
}
