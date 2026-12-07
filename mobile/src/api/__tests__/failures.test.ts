import { copy } from '../../copy';
import { messageFor } from '../failures';

it('counts down the wait when the service is busy', () => {
  expect(
    messageFor({ kind: 'api', status: 429, code: 'RATE_LIMITED', details: {}, retryAfter: 7 }),
  ).toBe('Service busy, try again in 7 seconds.');
});

it('says the same for a busy forecast queue', () => {
  expect(messageFor({ kind: 'api', status: 429, code: 'BUSY', details: {}, retryAfter: 5 })).toBe(
    'Service busy, try again in 5 seconds.',
  );
});

it('names the plain failures', () => {
  expect(messageFor({ kind: 'offline' })).toBe(copy.offline);
  expect(messageFor({ kind: 'timeout' })).toBe(copy.serviceDown);
  expect(messageFor({ kind: 'invalid-response' })).toBe(copy.serviceDown);
  expect(messageFor({ kind: 'api', status: 500, code: 'INTERNAL', details: {} })).toBe(
    copy.serviceDown,
  );
});

it('asks the reader to update when the server says so', () => {
  expect(messageFor({ kind: 'api', status: 426, code: 'UPDATE_REQUIRED', details: {} })).toBe(
    copy.updateRequired,
  );
});

it('never shows a raw code', () => {
  const shown = messageFor({ kind: 'api', status: 400, code: 'NONEXISTENT_TIME', details: {} });
  expect(shown).toBe(copy.serviceDown);
  expect(shown).not.toMatch(/[A-Z]{3,}_[A-Z]/);
});
