// Intent Layer confirmation gate for OMP.
//
// phase-plan-state.mjs accepts --user-confirmed=<token> for decisions no script can
// attribute to a person: a scope approval record, or a legacy prerequisite of
// unverified origin. This extension makes OMP ask the user whenever a tool call
// passes that flag, so the confirmation comes from the person and not from the agent.
// It never changes a tool call; it only allows or blocks it, and tells the agent which.

const FLAG = '--user-confirmed';
const TOKEN = /--user-confirmed=["']?([a-f0-9]{16})(?![a-f0-9])/g;
// A value the shell computes at run time cannot be read here: $VAR, $(...), `...`, %VAR%.
const DYNAMIC = /--user-confirmed=["']?[$`%]/;
const REQUEST = /^confirmation_required: ([a-f0-9]{16}) (.+)$/gm;
const HELPER = 'phase-plan-state';

// Tools that read, search or edit files, ask the user, or hand work to another session
// do not run the helper. A delegated session is gated by its own tool calls. A file tool
// aimed at a scheme target such as proc://service feeds a running process, so it is gated.
const FILE_TOOLS = new Set([
  'read', 'grep', 'glob', 'find', 'ls', 'edit', 'write', 'ast_grep', 'ast_edit', 'lsp', 'todo', 'ask', 'task',
]);
const SCHEME = /^\s*[a-z][a-z0-9+.-]*:\/\//i;

function strings(value, found = [], depth = 0) {
  if (typeof value === 'string') found.push(value);
  else if (value && typeof value === 'object' && depth < 8) {
    for (const item of Array.isArray(value) ? value : Object.values(value)) strings(item, found, depth + 1);
  }
  return found;
}

function runsCommands(toolName, inputs) {
  return !FILE_TOOLS.has(toolName) || inputs.some(text => SCHEME.test(text));
}

// The part of the command around the flag, so the user sees what would run.
function excerpt(text) {
  const at = text.indexOf(FLAG);
  const part = text.slice(Math.max(0, at - 160), at + 200).replace(/\s+/g, ' ').trim();
  return (at > 160 ? '... ' : '') + part + (text.length > at + 200 ? ' ...' : '');
}

export default function intentLayerConfirmationGate(pi) {
  if (typeof pi?.on !== 'function') return;
  try { pi.setLabel?.('Intent Layer confirmation gate'); } catch { /* optional in older hosts */ }
  // Lets the helper, a child process of this host, report whether the gate is active.
  try { process.env.INTENT_LAYER_CONFIRMATION_GATE = 'omp'; } catch { /* the helper then asks for a conversation confirmation */ }

  // Per session: what the helper asked for, what the user approved, and what to tell the agent.
  const requested = new Map();
  const approved = new Set();
  const notes = new Map();
  const reset = () => { requested.clear(); approved.clear(); notes.clear(); };
  const note = (event, text) => {
    if (typeof event?.toolCallId !== 'string') return;
    if (notes.size > 64) notes.clear(); // A call that never produced a result must not accumulate.
    notes.set(event.toolCallId, text);
  };
  for (const event of ['session_switch', 'session_clear', 'session_branch']) {
    try { pi.on(event, reset); } catch { /* event not offered by this host */ }
  }

  pi.on('tool_result', event => {
    try {
      // Only a command that ran the helper can say what a token stands for.
      const inputs = strings(event?.input);
      if (runsCommands(event?.toolName, inputs) && inputs.some(text => text.includes(HELPER))) {
        for (const text of strings(event?.content)) {
          if (!text.includes('confirmation_required: ')) continue;
          for (const [, token, reason] of text.matchAll(REQUEST)) {
            if (!requested.has(token)) requested.set(token, new Set());
            requested.get(token).add(reason.trim());
          }
        }
      }
      // Reported with the result, so the agent learns of the approval even when the command failed.
      const told = notes.get(event?.toolCallId);
      if (told) {
        notes.delete(event.toolCallId);
        return { additionalContext: told };
      }
    } catch { /* never disturb a tool result */ }
    return undefined;
  });

  pi.on('tool_call', async (event, ctx) => {
    let flagged;
    try {
      const inputs = strings(event?.input);
      flagged = inputs.filter(text => text.includes(FLAG));
      if (!flagged.length || !runsCommands(event?.toolName, inputs)) return undefined;
    } catch {
      return undefined; // An unreadable input is not ours to judge.
    }

    try {
      const tokens = [...new Set(flagged.flatMap(text => Array.from(text.matchAll(TOKEN), match => match[1])))];
      const dynamic = flagged.find(text => DYNAMIC.test(text));
      if (!tokens.length && !dynamic) return undefined; // The flag is only mentioned, not passed.

      if (ctx?.agent?.kind === 'sub' || !ctx?.hasUI || typeof ctx?.ui?.confirm !== 'function') {
        return {
          block: true,
          reason: 'Intent Layer: --user-confirmed needs the user to approve it in an interactive main OMP session. ' +
            'Nobody can answer here. Do not work around this; report it and let the user run this step.',
        };
      }
      const unknown = tokens.filter(token => !requested.has(token));
      if (unknown.length) return {
        block: true,
        reason: 'Intent Layer: the helper has not reported in this session the following confirmation token(s): ' +
          unknown.join(', ') + '. Recheck the decision without the confirmation flag first.',
      };
      const pending = tokens.filter(token => !approved.has(token));
      if (!pending.length && !dynamic) {
        note(event, 'Intent Layer: the user approved confirmation ' + tokens.join(', ') + ' earlier in this session.');
        return undefined;
      }
      const lines = pending.map(token => {
        const reasons = [...requested.get(token)];
        const meaning = reasons.length === 1 ? reasons[0]
          : 'a request the helper described in different ways: ' + reasons.join(' | ');
        return '- ' + meaning + ' (token ' + token + ')';
      });
      if (dynamic) lines.push('- a --user-confirmed value computed when the command runs, which cannot be read in advance');
      const accepted = await ctx.ui.confirm(
        'Intent Layer: confirm this decision?',
        'The agent wants to record that you confirmed:\n\n' + lines.join('\n') +
          '\n\nCommand: ' + excerpt(dynamic || flagged[0]) +
          '\n\nApprove only if you made this decision yourself. Decline to stop the command.',
      );
      const subject = pending.join(', ') || 'a computed value';
      if (accepted !== true) {
        return {
          block: true,
          reason: 'Intent Layer: the user did not approve confirmation ' + subject +
            '. Do not retry or work around this; report it and wait for the user.',
        };
      }
      for (const token of pending) approved.add(token);
      note(event, 'Intent Layer: the user approved confirmation ' + subject + ' in the OMP dialog.');
      return undefined;
    } catch (error) {
      // A flagged call the gate could not decide must not run unconfirmed.
      return { block: true, reason: 'Intent Layer: the confirmation dialog failed (' + (error?.message || error) + '). Report this to the user.' };
    }
  });
}
