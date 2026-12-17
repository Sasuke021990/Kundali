import { act, renderHook } from '@testing-library/react-native';

import type { SearchResult } from '../../api/client';
import type { ApiResult } from '../../api/failures';
import { usePlaceSearch } from '../usePlaceSearch';
import { candidate, fakePlacesApi, page, VERSIONS } from './fakePlacesApi';

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['setImmediate', 'queueMicrotask', 'nextTick'] });
});

afterEach(() => {
  jest.useRealTimers();
});

/** Lets the debounce fire and the answer arrive. */
async function settle(ms = 300) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

it('waits until there is enough to search for', async () => {
  const api = fakePlacesApi();
  const { result } = await renderHook(() => usePlaceSearch(api, 'IN', null));

  await act(async () => result.current.setQuery('hu'));
  await settle(1000);

  expect(api.searchCalls).toHaveLength(0);
  expect(result.current.status).toBe('idle');
});

it('waits for three letters inside a district too', async () => {
  const api = fakePlacesApi();
  const { result } = await renderHook(() => usePlaceSearch(api, 'IN', '19', 'Dharwad'));

  await act(async () => result.current.setQuery(' hu '));
  await settle();
  expect(api.searchCalls).toEqual([]);

  await act(async () => result.current.setQuery(' hub '));
  await settle();
  expect(api.searchCalls).toEqual([
    { country: 'IN', state: '19', district: 'Dharwad', query: 'hub', offset: 0 },
  ]);
});

it('asks once for what the reader stopped typing', async () => {
  const api = fakePlacesApi();
  const { result } = await renderHook(() => usePlaceSearch(api, 'IN', null));

  await act(async () => result.current.setQuery('hub'));
  await settle(100);
  await act(async () => result.current.setQuery('hubl'));
  await settle(100);
  await act(async () => result.current.setQuery('hubli'));
  await settle(300);

  expect(api.searchCalls).toHaveLength(1);
  expect(api.searchCalls[0]).toMatchObject({ query: 'hubli', country: 'IN', offset: 0 });
});

it('sends what was typed, in whatever script', async () => {
  const api = fakePlacesApi();
  const { result } = await renderHook(() => usePlaceSearch(api, 'IN', null));

  await act(async () => result.current.setQuery('ಹುಬ್ಬಳ್ಳಿ'));
  await settle();

  expect(api.searchCalls[0].query).toBe('ಹುಬ್ಬಳ್ಳಿ');
});

it('keeps the newer answer when an older one arrives late', async () => {
  const waiting: ((answer: ApiResult<SearchResult>) => void)[] = [];
  const api = fakePlacesApi({
    search: () => new Promise<ApiResult<SearchResult>>((resolve) => waiting.push(resolve)),
  });
  const { result } = await renderHook(() => usePlaceSearch(api, 'IN', null));

  await act(async () => result.current.setQuery('hubli'));
  await settle();
  await act(async () => result.current.setQuery('hubli dharwad'));
  await settle();
  expect(waiting).toHaveLength(2);

  await act(async () => {
    waiting[1]({
      ok: true,
      data: { candidates: [candidate({ name: 'Newer' })], total: 1 },
      versions: VERSIONS,
    });
  });
  await act(async () => {
    waiting[0]({
      ok: true,
      data: { candidates: [candidate({ name: 'Older' })], total: 1 },
      versions: VERSIONS,
    });
  });

  expect(result.current.candidates.map((found) => found.name)).toEqual(['Newer']);
});

it('starts again from the first result when a district is chosen', async () => {
  const api = fakePlacesApi({ search: async () => page(20, 25) });
  const { result, rerender } = await renderHook(
    ({ district }: { district: string | null }) => usePlaceSearch(api, 'IN', '19', district),
    { initialProps: { district: null as string | null } },
  );

  await act(async () => result.current.setQuery('hubli'));
  await settle();
  await act(async () => result.current.loadMore());
  await rerender({ district: 'Dharwad' });
  await settle();

  expect(api.searchCalls.at(-1)).toMatchObject({ district: 'Dharwad', offset: 0 });
});

it('adds the next page to the rows already shown', async () => {
  const api = fakePlacesApi({
    search: async (request) => page(request.offset === 0 ? 20 : 5, 25, request.offset ?? 0),
  });
  const { result } = await renderHook(() => usePlaceSearch(api, 'IN', null));

  await act(async () => result.current.setQuery('town'));
  await settle();
  expect(result.current.candidates).toHaveLength(20);

  await act(async () => result.current.loadMore());

  expect(api.searchCalls[1]).toMatchObject({ offset: 20 });
  expect(result.current.candidates).toHaveLength(25);
  expect(result.current.total).toBe(25);
});

it('asks for no more than there are', async () => {
  const api = fakePlacesApi({ search: async () => page(2, 2) });
  const { result } = await renderHook(() => usePlaceSearch(api, 'IN', null));

  await act(async () => result.current.setQuery('hubli'));
  await settle();
  await act(async () => result.current.loadMore());

  expect(api.searchCalls).toHaveLength(1);
});

it('says when the search found nothing', async () => {
  const api = fakePlacesApi({ search: async () => page(0, 0) });
  const { result } = await renderHook(() => usePlaceSearch(api, 'IN', null));

  await act(async () => result.current.setQuery('zzzzz'));
  await settle();

  expect(result.current.status).toBe('done');
  expect(result.current.candidates).toEqual([]);
});

it('reports a failure instead of an empty list', async () => {
  const api = fakePlacesApi({ search: async () => ({ ok: false, failure: { kind: 'offline' } }) });
  const { result } = await renderHook(() => usePlaceSearch(api, 'IN', null));

  await act(async () => result.current.setQuery('hubli'));
  await settle();

  expect(result.current.status).toBe('failed');
  expect(result.current.failure).toEqual({ kind: 'offline' });
});
