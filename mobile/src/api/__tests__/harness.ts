import type { HttpFetch, HttpResponse } from '../client';
import type { TokenStore } from '../tokenStore';

/** One scripted answer. The last entry for a path is reused if asked again. */
export type Step =
  | { status: number; body?: unknown; text?: string; headers?: Record<string, string> }
  | 'network-error'
  | 'timeout';

export interface Call {
  path: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
}

export interface Harness {
  fetch: HttpFetch;
  calls: Call[];
  callsTo(path: string): Call[];
}

function answer(step: Exclude<Step, string>): HttpResponse {
  const payload = step.text ?? JSON.stringify(step.body ?? {});
  const headers = step.headers ?? {};
  return {
    status: step.status,
    headers: { get: (name: string) => headers[name] ?? headers[name.toLowerCase()] ?? null },
    text: async () => payload,
  };
}

export function harness(script: Record<string, Step[]>): Harness {
  const calls: Call[] = [];
  const queues: Record<string, Step[]> = Object.fromEntries(
    Object.entries(script).map(([path, steps]) => [path, [...steps]]),
  );

  const fetch: HttpFetch = async (url, init) => {
    const path = url.replace(/^https?:\/\/[^/]+/, '');
    calls.push({ path, method: init.method, headers: init.headers, body: init.body });
    const queue = queues[path];
    if (!queue || queue.length === 0) throw new Error(`no scripted answer for ${path}`);
    const step = queue.length > 1 ? (queue.shift() as Step) : queue[0];
    if (step === 'network-error') throw new TypeError('Network request failed');
    if (step === 'timeout') throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
    return answer(step);
  };

  return { fetch, calls, callsTo: (path) => calls.filter((call) => call.path === path) };
}

export function memoryTokens(initial: string | null = null): TokenStore {
  let held = initial;
  return {
    get: async () => held,
    set: async (token: string) => {
      held = token;
    },
  };
}

export const INSTALL_BODY = {
  result: { token: 'token-from-server', expires_at: 2000000000 },
  versions: { api: '1', engine: '1.0.0', ephemeris: 'de440s', tzdata: '2026.6' },
};
