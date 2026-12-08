import { copy, fill } from '../copy';
import type { components } from './generated/contract';

export type Versions = components['schemas']['Versions'];

/**
 * Why a request did not produce a result. `api` means the server answered and
 * said no; the other three mean the answer never arrived in usable form.
 */
export type Failure =
  | { kind: 'offline' }
  | { kind: 'timeout' }
  | { kind: 'invalid-response' }
  | {
      kind: 'api';
      status: number;
      code: string;
      details: Record<string, unknown>;
      retryAfter?: number;
    };

export type ApiResult<T> =
  | { ok: true; data: T; versions: Versions }
  | { ok: false; failure: Failure };

// Per-install limits and the forecast queue both mean "come back shortly".
const BUSY_CODES = new Set(['RATE_LIMITED', 'BUSY']);
const DEFAULT_WAIT_SECONDS = 5;

/**
 * What to show the reader. Codes an input screen handles itself (a repeated
 * birth time, a date out of range) never reach here: those screens read
 * `failure.code` and say something specific.
 */
export function messageFor(failure: Failure): string {
  if (failure.kind === 'offline') return copy.offline;
  if (failure.kind !== 'api') return copy.serviceDown;
  if (BUSY_CODES.has(failure.code)) {
    return fill(copy.serviceBusy, { seconds: failure.retryAfter ?? DEFAULT_WAIT_SECONDS });
  }
  if (failure.code === 'UPDATE_REQUIRED') return copy.updateRequired;
  return copy.serviceDown;
}
