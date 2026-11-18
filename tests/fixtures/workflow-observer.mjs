import fs from 'node:fs';
import path from 'node:path';

export default function observe(pi) {
  const config = JSON.parse(fs.readFileSync(process.env.INTENT_TEST_CONFIG, 'utf8'));
  const { root, installed, trace, checkpoint, code, shellChecks, writable } = config;
  const stage = Number(process.env.INTENT_TEST_STAGE);
  const command = process.env.INTENT_TEST_COMMAND;
  const absolute = file => path.resolve(root, file);
  const targets = new Set(writable.map(absolute));
  const log = record => fs.appendFileSync(trace, JSON.stringify(record) + '\n');
  const deny = reason => ({ block: true, reason });
  const inside = (dir, file) => {
    const rel = path.relative(dir, file);
    return rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
  };

  pi.on('session_start', async (_event, ctx) => log({ session: ctx.sessionManager.getSessionId() }));
  pi.on('before_agent_start', async event => {
    const source = fs.readFileSync(path.join(installed, 'commands', command + '.md'), 'utf8');
    const body = source.replace(/^---[\s\S]*?---\s*/, '').trim();
    const instructions = body.slice(body.indexOf('\n') + 1).trim();
    log({ expanded: Boolean(instructions && event.prompt.replace(/\r\n/g, '\n').includes(instructions.replace(/\r\n/g, '\n'))) });
  });
  pi.on('tool_call', async event => {
    const { path: file = '', command: shell = '', cwd } = event.input || {};
    log({ tool: event.toolName, path: file, command: shell });
    if (event.toolName === 'bash' && (!shellChecks.includes(shell) || (cwd && absolute(cwd) !== root))) {
      return deny('Run a named fixture check in the fixture root.');
    }
    if (event.toolName === 'write' && !targets.has(absolute(file))) return deny('Outside authorized fixture targets.');
    if (event.toolName === 'read' && !inside(root, absolute(file)) && !inside(installed, absolute(file))) {
      return deny('Read only fixture and installed plugin files.');
    }
  });
  pi.on('turn_end', async () => {
    if (stage === 1 && fs.readFileSync(absolute(checkpoint), 'utf8').includes('view.mjs')
      && fs.readFileSync(absolute(code), 'utf8').includes('READY')) {
      process.exit(75);
    }
  });
}
