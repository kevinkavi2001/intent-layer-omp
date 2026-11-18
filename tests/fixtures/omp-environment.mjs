import path from 'node:path';

// Keep the test session, config and provider credentials separate from the operator's.
export function ompEnvironment(home, liveProvider) {
  const allowed = /^(?:PATH|PATHEXT|SYSTEMROOT|WINDIR|ComSpec|TEMP|TMP|TMPDIR|LANG|LC_\w+|TERM|NUMBER_OF_PROCESSORS|PROCESSOR_ARCHITECTURE|ProgramFiles(?:\(x86\))?)$/i;
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => allowed.test(key)));
  const proxy = 'http://127.0.0.1:1';
  Object.assign(env, {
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
