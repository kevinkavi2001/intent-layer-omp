import { lstatSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Keep the test session, config and provider credentials separate from the operator's.
export function ompEnvironment(home, liveProvider) {
  const allowed = /^(?:PATH|PATHEXT|SYSTEMROOT|WINDIR|ComSpec|LANG|LC_\w+|TERM|NUMBER_OF_PROCESSORS|PROCESSOR_ARCHITECTURE|ProgramFiles(?:\(x86\))?)$/i;
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => allowed.test(key)));
  const proxy = 'http://127.0.0.1:1';
  // Keep OMP's task transcripts and subprocess scratch inside the disposable fixture.
  const scratch = path.dirname(home);
  Object.assign(env, {
    TEMP: scratch, TMP: scratch, TMPDIR: scratch,
    HOME: home, USERPROFILE: home, APPDATA: home, LOCALAPPDATA: home,
    PI_CONFIG_DIR: '.omp', PI_CODING_AGENT_DIR: path.join(home, '.omp/agent'),
    XDG_CONFIG_HOME: home, XDG_CACHE_HOME: home, XDG_STATE_HOME: home, XDG_DATA_HOME: home,
    HTTP_PROXY: proxy, HTTPS_PROXY: proxy, ALL_PROXY: proxy, NO_PROXY: '',
  });
  if (liveProvider) {
    if (!/^anthropic\/[\w.-]+$/.test(liveProvider) || !process.env.ANTHROPIC_API_KEY) {
      throw Error('Live testing requires --model=anthropic/<model-id> and ANTHROPIC_API_KEY.');
    }
    env.NO_PROXY = 'api.anthropic.com';
    env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
  }
  return env;
}

// Windows can hold child-process handles beyond OMP's exit. Keep the original
// test outcome for a lingering lock and report the exact fixture left behind.
export async function cleanupOmpFixture(directory, remove = rm, wait = delay) {
  const absolute = path.resolve(directory);
  if (path.dirname(absolute) !== path.resolve(tmpdir()) ||
      !/^intent-(?:behavior|domain|layer-(?:workflow|confirm|omp-e2e))-[\w-]{6}$/.test(path.basename(absolute))) {
    throw new Error('Unexpected OMP fixture directory: ' + absolute);
  }
  const original = lstatSync(absolute, { throwIfNoEntry: false, bigint: true });
  const delays = [0, 1000, 3000];
  for (const [index, ms] of delays.entries()) {
    if (ms) await wait(ms);
    const current = lstatSync(absolute, { throwIfNoEntry: false, bigint: true });
    if (current && (!current.isDirectory() || current.isSymbolicLink() ||
        current.dev !== original?.dev || current.ino !== original?.ino)) {
      throw new Error('OMP fixture directory changed before cleanup: ' + absolute);
    }
    try {
      await remove(absolute, { recursive: true, force: true, maxRetries: 6, retryDelay: 100 });
      console.log('OMP fixture cleanup: removed ' + path.basename(absolute) + ' (attempt ' + (index + 1) + ')');
      return;
    } catch (error) {
      if (!['EBUSY', 'ENOTEMPTY', 'EPERM', 'EACCES'].includes(error.code)) throw error;
      if (index === delays.length - 1) {
        console.warn('OMP fixture cleanup incomplete after ' + delays.length + ' attempts (' + error.code +
          '): ' + absolute + (error.path ? ' [locked: ' + error.path + ']' : ''));
      }
    }
  }
}
