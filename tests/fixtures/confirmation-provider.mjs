// Test-only provider for the confirmation gate. OMP executes each scripted tool call;
// every tool result is appended to the trace so the test can see what really ran.
import { appendFileSync, readFileSync } from 'node:fs';
import { createAssistantMessageEventStream } from '@oh-my-pi/pi-ai';

export default function confirmationReplay(pi) {
  const actions = JSON.parse(readFileSync(process.env.INTENT_CONFIRM_ACTIONS, 'utf8'));
  pi.registerProvider('confirm-replay', {
    api: 'confirm-replay', baseUrl: 'http://unused.invalid', apiKey: 'offline-fixture',
    models: [{ id: 'fixture', name: 'Confirmation fixture', input: ['text'], reasoning: false,
      contextWindow: 128000, maxTokens: 8192, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } }],
    streamSimple(model, context) {
      const stream = createAssistantMessageEventStream();
      // Record everything OMP added since the last scripted call: the tool result and any
      // context an extension attached to it.
      const lastCall = context.messages.findLastIndex(message => message.role === 'assistant');
      for (const message of lastCall < 0 ? [] : context.messages.slice(lastCall + 1)) {
        const text = (Array.isArray(message.content) ? message.content : [{ text: String(message.content ?? '') }])
          .map(item => item.text || '').join('\n');
        appendFileSync(process.env.INTENT_CONFIRM_TRACE, JSON.stringify(message.role === 'toolResult'
          ? { tool: message.toolName, isError: Boolean(message.isError), text }
          : { context: text }) + '\n');
      }
      const consumed = context.messages.filter(message => message.role === 'assistant' &&
        message.content.some(item => item.type === 'toolCall')).length;
      const action = actions[consumed];
      const part = action ? { type: 'toolCall', id: 'call_' + (consumed + 1), name: action.tool, arguments: action.args }
        : { type: 'text', text: 'Scripted confirmation scenario finished.' };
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
