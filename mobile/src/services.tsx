import Constants from 'expo-constants';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { createApiClient, type ApiClient } from './api/client';
import { secureTokenStore } from './api/tokenStore';
import { openStoreDb } from './store/expoDb';
import { createStore, type Profile, type Store } from './store/store';

export interface Services {
  api: ApiClient;
  store: Store;
}

export interface SelectedProfile {
  profiles: Profile[];
  /** The one every personal screen is showing. */
  selected: Profile | null;
  /** Shows another profile for this session only; the default is untouched. */
  select(id: string): void;
  reload(): Promise<void>;
}

const ServicesContext = createContext<(Services & SelectedProfile) | null>(null);

export interface ServicesProviderProps extends Services {
  children: React.ReactNode;
}

/** Holds the server client, the device store and which profile is on screen. */
export function ServicesProvider({ api, store, children }: ServicesProviderProps) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [defaultId, setDefaultId] = useState<string | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [list, fallback] = await Promise.all([
      store.listProfiles(),
      store.getDefaultProfileId(),
    ]);
    setProfiles(list);
    setDefaultId(fallback);
  }, [store]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const selected = useMemo(
    () =>
      profiles.find((profile) => profile.id === chosenId) ??
      profiles.find((profile) => profile.id === defaultId) ??
      profiles[0] ??
      null,
    [profiles, chosenId, defaultId],
  );

  const value = useMemo(
    () => ({ api, store, profiles, selected, select: setChosenId, reload }),
    [api, store, profiles, selected, reload],
  );

  return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
}

function useContextOrThrow() {
  const value = useContext(ServicesContext);
  if (!value) throw new Error('This screen must be rendered inside a ServicesProvider.');
  return value;
}

export function useServices(): Services {
  const { api, store } = useContextOrThrow();
  return { api, store };
}

export function useSelectedProfile(): SelectedProfile {
  const { profiles, selected, select, reload } = useContextOrThrow();
  return { profiles, selected, select, reload };
}

const FALLBACK_API = 'http://localhost:8000';

/**
 * The real services on the phone: the database file and a client for the
 * server named by EXPO_PUBLIC_API_URL. Tests use ServicesProvider with fakes.
 */
export function AppServices({ children }: { children: React.ReactNode }) {
  const [services, setServices] = useState<Services | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      const store = createStore(await openStoreDb());
      const api = createApiClient({
        baseUrl: process.env.EXPO_PUBLIC_API_URL ?? FALLBACK_API,
        appVersion: Constants.expoConfig?.version ?? '0.1.0',
        fetch: (url, init) => fetch(url, init),
        tokens: secureTokenStore,
      });
      if (live) setServices({ api, store });
    })();
    return () => {
      live = false;
    };
  }, []);

  if (!services) return null;
  return (
    <ServicesProvider api={services.api} store={services.store}>
      {children}
    </ServicesProvider>
  );
}
