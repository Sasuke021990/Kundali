import { useCallback, useEffect, useRef, useState } from 'react';

import type { ApiClient } from '../api/client';
import type { Failure } from '../api/failures';
import type { components } from '../api/generated/contract';

type CandidateRecord = components['schemas']['CandidateRecord'];

/** Short queries match half the gazetteer, so the server asks for three. */
export const MIN_QUERY = 3;
/** Inside one district the server lists everything anyway, so one will do. */
export const MIN_QUERY_IN_DISTRICT = 1;
/** How long after the last keystroke the search goes out. */
export const DEBOUNCE_MS = 300;
export const PAGE_SIZE = 20;

export type SearchStatus = 'idle' | 'searching' | 'done' | 'failed';

export interface PlaceSearch {
  query: string;
  setQuery(text: string): void;
  candidates: CandidateRecord[];
  total: number;
  loadMore(): void;
  status: SearchStatus;
  failure: Failure | null;
}

export function usePlaceSearch(
  api: ApiClient,
  country: string,
  state: string | null,
  district: string | null = null,
): PlaceSearch {
  const [query, setQuery] = useState('');
  const [candidates, setCandidates] = useState<CandidateRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [failure, setFailure] = useState<Failure | null>(null);
  // Only the newest request may write to the list; late answers are dropped.
  const newest = useRef(0);
  const trimmed = query.trim();
  const shortest = district === null ? MIN_QUERY : MIN_QUERY_IN_DISTRICT;

  const search = useCallback(
    async (offset: number) => {
      const mine = (newest.current += 1);
      setStatus('searching');
      const result = await api.searchPlaces({ country, state, district, query: trimmed, offset });
      if (mine !== newest.current) return;
      if (!result.ok) {
        setFailure(result.failure);
        setStatus('failed');
        return;
      }
      setFailure(null);
      setCandidates((shown) =>
        offset === 0 ? result.data.candidates : [...shown, ...result.data.candidates],
      );
      setTotal(result.data.total);
      setStatus('done');
    },
    [api, country, state, district, trimmed],
  );

  useEffect(() => {
    if (trimmed.length < shortest) {
      newest.current += 1;
      setCandidates([]);
      setTotal(0);
      setFailure(null);
      setStatus('idle');
      return;
    }
    const timer = setTimeout(() => {
      void search(0);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [trimmed, shortest, search]);

  const loadMore = useCallback(() => {
    if (status !== 'done' || candidates.length >= total) return;
    void search(candidates.length);
  }, [status, candidates.length, total, search]);

  return {
    query,
    setQuery,
    candidates,
    total,
    loadMore,
    status,
    failure,
  };
}
