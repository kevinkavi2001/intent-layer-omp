// Test-only provider. OMP executes each real tool call; a live model can replace this script.
import { appendFileSync, readFileSync } from 'node:fs';
import { createAssistantMessageEventStream } from '@oh-my-pi/pi-ai';

export default function replay(pi) {
  const actions = JSON.parse(readFileSync(process.env.INTENT_TEST_ACTIONS, 'utf8'));
  let next = 0;
  pi.registerProvider('workflow-replay', {
    api: 'workflow-replay', baseUrl: 'http://unused.invalid', apiKey: 'offline-fixture',
    models: [{ id: 'fixture', name: 'Workflow fixture', input: ['text'], reasoning: false,
      contextWindow: 128000, maxTokens: 8192, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } }],
    streamSimple(model, context) {
      const stream = createAssistantMessageEventStream();
      const result = context.messages.at(-1);
      let action;
      let finalText;
      if (Array.isArray(actions)) action = actions[next++];
      else {
        const system = JSON.stringify(context.systemPrompt);
        const role = system.includes('You are a bounded implementation worker') ? 'builder' : 'parent';
        const consumed = context.messages.filter(message => message.role === 'assistant' &&
          message.content.some(item => item.type === 'toolCall')).length;
        action = actions[role]?.[consumed];
        finalText = actions.finalText?.[role];
        next = consumed + 1;
        appendFileSync(process.env.INTENT_ROUTE_TRACE, JSON.stringify({
          role, first: consumed === 0, system: consumed === 0 ? system : undefined,
          tool: result?.role === 'toolResult' ? result.toolName : undefined,
          result: result?.role === 'toolResult' ? result.content : undefined,
        }) + '\n');
      }
      if (result?.role === 'toolResult' && result.isError) throw Error(JSON.stringify(result.content));
      if (action?.fromBasis) {
        const text = result.content.map(item => item.text || '').join('\n');
        const pins = text.match(/Canonical section hashes: \{[^\n]+\}/)?.[0];
        const digest = text.match(/plan_digest: (sha256:[a-f\d]{64})/)?.[1];
        if (!pins || !digest) throw Error('Missing real gate output: ' + text);
        action.args.content = action.args.content.replace('Canonical section hashes: pending', pins)
          .replace('Validated plan digest: pending', 'Validated plan digest: ' + digest);
      }
      const part = action ? { type: 'toolCall', id: 'call_' + next, name: action.tool, arguments: action.args }
        : { type: 'text', text: finalText || 'Requested checkpoint reached.' };
      const message = { role: 'assistant', api: model.api, provider: model.provider, model: model.id,
        content: [part], stopReason: action ? 'toolUse' : 'stop', timestamp: Date.now(),
        usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0,
          cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } } };
      queueMicrotask(() => {
        stream.push({ type: 'start', partial: message });
        if (action) {
          stream.push({ type: 'toolcall_start', contentIndex: 0, partial: message });
          stream.push({ type: 'toolcall_end', contentIndex: 0, toolCall: part, partial: message });
        } else {
          stream.push({ type: 'text_start', contentIndex: 0, partial: message });
          stream.push({ type: 'text_delta', contentIndex: 0, delta: part.text, partial: message });
          stream.push({ type: 'text_end', contentIndex: 0, content: part.text, partial: message });
        }
        stream.push({ type: 'done', reason: message.stopReason, message });
        stream.end();
      });
      return stream;
    },
  });
}
