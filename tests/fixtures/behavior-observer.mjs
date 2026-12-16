import fs from 'node:fs';
import path from 'node:path';

export default function observe(pi) {
  const config = JSON.parse(fs.readFileSync(process.env.INTENT_BEHAVIOR_CONFIG, 'utf8'));
  const stage = process.env.INTENT_BEHAVIOR_STAGE;
  const log = record => fs.appendFileSync(config.trace, JSON.stringify({ stage, ...record }) + '\n');
  const inside = (root, file) => {
    const relative = path.relative(root, file);
    return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
  };
  const physical = file => path.resolve(config.root, String(file).replace(/:(?:raw|\d+(?:-\d+)?)(?::raw)?$/, ''));
  const writable = new Set(config.writable.map(physical));
  const deny = reason => { log({ denied: reason }); return { block: true, reason }; };

  // Provider doubles test routing and source verification, not the external
  // services themselves. They are already configured in this disposable project.
  for (const [name, answer] of Object.entries(config.capabilities || {})) {
    pi.registerTool({
      name, label: name, description: 'Read-only configured fixture capability: ' + name,
      loadMode: 'essential', approval: 'read',
      parameters: pi.zod.object({ question: pi.zod.string() }),
      async execute(_id, params) {
        log({ capability: name, question: params.question });
        return { content: [{ type: 'text', text: JSON.stringify(answer) }], details: { fixture: true } };
      },
    });
  }
  pi.on('session_start', async (_event, ctx) => log({ session: ctx.sessionManager.getSessionId() }));
  pi.on('before_agent_start', async (_event, ctx) => log({ promptCharacters: String(ctx.getSystemPrompt()).length }));
  pi.on('tool_call', async event => {
    const input = event.input || {};
    log({ tool: event.toolName, input });
    if (event.toolName === 'bash') {
      if (!config.shellChecks.includes(input.command) || (input.cwd && physical(input.cwd) !== config.root)) return deny('Use only the named fixture checks in the fixture root.');
    } else if (event.toolName === 'write' || event.toolName === 'edit') {
      if (!writable.has(physical(input.path))) return deny('Outside this task\'s authorized fixture targets.');
    } else if (['read', 'grep', 'glob'].includes(event.toolName)) {
      const paths = Array.isArray(input.path) ? input.path : [input.path || '.'];
      for (const file of paths) {
        if (String(file).startsWith('skill://intent-layer-omp')) continue;
        const target = physical(file);
        if (!inside(config.root, target) && !inside(config.installed, target)) return deny('Read only the fixture and its installed plugin.');
        if (String(file).includes('UNRELATED')) return deny('Unrelated context was requested.');
      }
    }
  });
  pi.on('tool_result', async event => {
    const text = event.content.filter(item => item.type === 'text').map(item => item.text).join('\n');
    log({ result: event.toolName, error: event.isError, characters: text.length,
      oldPayload: text.split('OLD_PACKAGE_PAYLOAD').length - 1,
      taskResult: event.toolName === 'task' ? text.slice(-2000) : undefined,
      workerNeedsContext: /Status:\s*NEEDS_CONTEXT/i.test(text) && text.includes('fixture_symbol_index') });
  });
  pi.on('message_end', event => {
    const message = event.message;
    if (message.customType === 'async-result' && message.details?.jobs?.some(job => job.type === 'task' && job.status === 'completed')) {
      const text = String(message.content);
      log({ result: 'task', taskResult: text.slice(-2000), workerNeedsContext: /Status:\s*NEEDS_CONTEXT/i.test(text) && text.includes('fixture_symbol_index') });
    }
    if (message.role === 'assistant' && Array.isArray(message.content)) {
      const answer = message.content.filter(item => item.type === 'text').map(item => item.text).join('\n');
      if (answer) log({ answer });
    }
  });
  pi.on('turn_end', async () => {
    const checkpoint = fs.readFileSync(physical('docs/CURRENT_TASK.md'), 'utf8');
    const next = checkpoint.match(/^Next exact action:\s*(.+)$/im)?.[1] || '';
    if (stage === 'pause' && config.pauseFile && fs.readFileSync(physical(config.pauseFile), 'utf8').includes("'READY'")
      && checkpoint !== config.pauseCheckpoint && /consumer/i.test(next) && !/formatter/i.test(next)) process.exit(75);
  });
}
