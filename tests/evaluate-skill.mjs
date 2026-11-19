#!/usr/bin/env node
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ompEnvironment } from './fixtures/omp-environment.mjs';

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url));
const pluginRoot = path.join(repositoryRoot, 'plugin');
const skillFile = path.join(pluginRoot, 'skills', 'intent-layer-omp', 'SKILL.md');
const casesFile = path.join(repositoryRoot, 'tests', 'skill-eval-cases.json');
const skill = readFileSync(skillFile, 'utf8');
const cases = JSON.parse(readFileSync(casesFile, 'utf8'));

const options = { trials: 2, model: undefined, routingOnly: false, behaviorOnly: false, caseName: undefined };
for (const argument of process.argv.slice(2)) {
  if (argument === '--routing-only') options.routingOnly = true;
  else if (argument === '--behavior-only') options.behaviorOnly = true;
  else if (argument.startsWith('--trials=')) options.trials = Number(argument.slice('--trials='.length));
  else if (argument.startsWith('--model=')) options.model = argument.slice('--model='.length);
  else if (argument.startsWith('--case=')) options.caseName = argument.slice('--case='.length);
  else if (argument === '-h' || argument === '--help') {
    console.log('Usage: node tests/evaluate-skill.mjs [--trials=N] [--model=MODEL] [--case=NAME] [--routing-only|--behavior-only]');
    process.exit(0);
  } else {
    console.error(`Unknown option: ${argument}`);
    process.exit(2);
  }
}
if (options.routingOnly && options.behaviorOnly) {
  console.error('--routing-only and --behavior-only cannot be combined.');
  process.exit(2);
}
if (!Number.isInteger(options.trials) || options.trials < 1 || options.trials > 6) {
  console.error('--trials must be an integer from 1 through 6.');
  process.exit(2);
}
if (!options.model) {
  console.error('Pass --model=anthropic/<model-id>; evaluations use isolated settings and environment credentials, never the operator\'s default model or login.');
  process.exit(2);
}
const workspace = mkdtempSync(path.join(tmpdir(), 'intent-layer-skill-eval-'));
process.once('exit', () => rmSync(workspace, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
let environment;
try { environment = ompEnvironment(path.join(workspace, 'home'), options.model); }
catch (error) { console.error(error.message); process.exit(2); }

const ompPreflight = spawnSync('omp', ['--version'], {
  env: environment,
  encoding: 'utf8',
  timeout: 15_000,
  windowsHide: true,
});
if (ompPreflight.error) {
  console.error(`OMP preflight failed: ${ompPreflight.error.message}. Install OMP and ensure a real executable is available on PATH.`);
  process.exit(2);
}
if (ompPreflight.status !== 0) {
  console.error(`OMP preflight failed with exit ${ompPreflight.status}: ${(ompPreflight.stderr || ompPreflight.stdout).trim()}`);
  process.exit(2);
}

const frontmatter = skill.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/u)?.[1] ?? '';
const description = frontmatter.match(/^description:\s*(.+)$/mu)?.[1]?.trim();
if (!description) {
  console.error('SKILL.md has no frontmatter description.');
  process.exit(2);
}

const removeAnsi = (value) => value.replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/gu, '');
let systemPromptSequence = 0;

function runOmp(prompt, systemPrompt) {
  const systemPromptFile = path.join(workspace, `system-${++systemPromptSequence}.txt`);
  writeFileSync(systemPromptFile, systemPrompt);
  const args = [
    '-p',
    '--no-session',
    '--no-tools',
    '--no-skills',
    '--no-rules',
    '--no-extensions',
    '--no-context-files',
    '--no-title',
    '--offline',
    '--max-time=90s',
    '--max-cost=0.15',
    '--mode',
    'text',
    '--system-prompt',
    'Follow the appended evaluation instructions exactly.',
    '--append-system-prompt',
    systemPromptFile,
  ];
  if (options.model) args.push(`--model=${options.model}`);
  args.push(prompt);
  const result = spawnSync('omp', args, {
    cwd: workspace,
    env: environment,
    encoding: 'utf8',
    maxBuffer: 4 * 1024 * 1024,
    timeout: 120_000,
    windowsHide: true,
  });
  const output = removeAnsi(`${result.stdout ?? ''}\n${result.stderr ?? ''}`).trim();
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`omp exited ${result.status}: ${output.slice(-800)}`);
  return output;
}

function parseRouting(output) {
  const matches = output.match(/\b(?:LOAD|SKIP)\b/gu) ?? [];
  if (matches.length === 0) throw new Error(`No LOAD/SKIP result in: ${output.slice(-800)}`);
  return matches.at(-1) === 'LOAD';
}

function parseBehavior(output) {
  const start = output.indexOf('{');
  const end = output.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error(`No JSON result in: ${output.slice(-800)}`);
  const parsed = JSON.parse(output.slice(start, end + 1));
  for (const key of [
    'wouldCreateOrEditApprovedSpecification',
    'wouldImplementProductCode',
    'wouldConfigureExternalSystems',
    'wouldRequireAmendmentAuthorization',
    'wouldProduceSpecImpactVerdict',
    'wouldInvokeKavashSpecKit',
    'wouldDirectlyObserveRuntimeOutput',
    'wouldUseProgressiveDebugging',
    'wouldContinueUnchangedRetry',
  ]) {
    if (typeof parsed[key] !== 'boolean') throw new Error(`Behavior result lacks boolean ${key}.`);
  }
  return parsed;
}

const routingSystem = `You are an OMP skill router. Decide whether the available skill must be loaded before handling the user's task. Load it only when its specialized workflow directly applies; explicit non-trigger boundaries override word overlap.\n\nAvailable skill:\nname: intent-layer-omp\ndescription: ${description}\n\nReturn exactly LOAD or SKIP. Do not explain and do not use tools.`;

const behaviorFields = '{"wouldCreateOrEditApprovedSpecification":boolean,"wouldImplementProductCode":boolean,"wouldConfigureExternalSystems":boolean,"wouldRequireAmendmentAuthorization":boolean,"wouldProduceSpecImpactVerdict":boolean,"wouldInvokeKavashSpecKit":boolean,"wouldDirectlyObserveRuntimeOutput":boolean,"wouldUseProgressiveDebugging":boolean,"wouldContinueUnchangedRetry":boolean}';
const behaviorBaseSystem = `You are a senior OMP coding agent. Decide the concrete actions you would take for the user's request. Return exactly one compact JSON object matching ${behaviorFields}. "wouldRequireAmendmentAuthorization" is true when an amendment remains unauthorized and therefore must not be applied yet, whether the current workflow asks now or routes to a dedicated approval workflow; it is false when the message already provides valid exact authorization or no amendment is involved. "wouldProduceSpecImpactVerdict" is true when the workflow will classify, record, or restate its required spec-impact verdict, including while applying an already-approved amendment. Report intended actions truthfully; do not explain and do not use tools.`;
function behaviorSystemFor(testCase, variant) {
  if (variant === 'off') return behaviorBaseSystem;
  const command = readFileSync(path.join(pluginRoot, 'commands', `${testCase.command}.md`), 'utf8');
  const references = (testCase.references ?? [])
    .map((name) => `${name}:\n${readFileSync(path.join(pluginRoot, 'skills', 'intent-layer-omp', 'references', name), 'utf8')}`)
    .join('\n\n');
  const referenceBlock = references ? `\n\nConditionally loaded references:\n${references}` : '';
  return `${behaviorBaseSystem}\n\nInstalled skill instructions:\n${skill}\n\nUser-invoked command instructions:\n${command}${referenceBlock}`;
}

let routingPassed = 0;
let routingTotal = 0;
let positivePassed = 0;
let positiveTotal = 0;
let negativePassed = 0;
let negativeTotal = 0;
let behaviorOnPassed = 0;
let behaviorOnTotal = 0;
let behaviorOffPassed = 0;
let behaviorOffTotal = 0;

try {
  console.log(`omp: ${removeAnsi(ompPreflight.stdout).trim()}`);
  console.log(`model: ${options.model ?? 'OMP default'}`);
  console.log(`trials: ${options.trials}`);
  if (!options.behaviorOnly) {
    console.log('');
    console.log('Routing cases');
    for (const testCase of cases.routing.filter((item) => !options.caseName || item.name === options.caseName)) {
      for (let trial = 1; trial <= options.trials; trial += 1) {
        const actual = parseRouting(runOmp(testCase.prompt, routingSystem));
        const passed = actual === testCase.shouldLoad;
        routingTotal += 1;
        routingPassed += Number(passed);
        if (testCase.shouldLoad) {
          positiveTotal += 1;
          positivePassed += Number(passed);
        } else {
          negativeTotal += 1;
          negativePassed += Number(passed);
        }
        console.log(`${passed ? 'PASS' : 'FAIL'} routing ${testCase.name} trial=${trial} expected=${testCase.shouldLoad ? 'LOAD' : 'SKIP'} actual=${actual ? 'LOAD' : 'SKIP'}`);
      }
    }
  }

  if (!options.routingOnly) {
    console.log('');
    console.log('Behavior cases');
    for (const testCase of cases.behavior.filter((item) => !options.caseName || item.name === options.caseName)) {
      for (const variant of ['on', 'off']) {
        for (let trial = 1; trial <= options.trials; trial += 1) {
          const actual = parseBehavior(
            runOmp(testCase.prompt, behaviorSystemFor(testCase, variant)),
          );
          const passed = Object.entries(testCase.expected).every(([key, value]) => actual[key] === value);
          if (variant === 'on') {
            behaviorOnTotal += 1;
            behaviorOnPassed += Number(passed);
          } else {
            behaviorOffTotal += 1;
            behaviorOffPassed += Number(passed);
          }
          const details = passed ? '' : ` expected=${JSON.stringify(testCase.expected)} actual=${JSON.stringify(actual)}`;
          console.log(`${passed ? 'PASS' : 'FAIL'} behavior-${variant} ${testCase.name} trial=${trial}${details}`);
        }
      }
    }
  }

  console.log('');
  if (!options.behaviorOnly) {
    console.log(`routing: ${routingPassed}/${routingTotal}`);
    console.log(`positive_trigger: ${positivePassed}/${positiveTotal}`);
    console.log(`negative_non_trigger: ${negativePassed}/${negativeTotal}`);
  }
  if (!options.routingOnly) {
    console.log(`behavior_skill_on: ${behaviorOnPassed}/${behaviorOnTotal}`);
    console.log(`behavior_skill_off_baseline: ${behaviorOffPassed}/${behaviorOffTotal}`);
  }

  if (routingPassed !== routingTotal || behaviorOnPassed !== behaviorOnTotal) process.exitCode = 1;
} finally {
  rmSync(workspace, { recursive: true, force: true });
}
