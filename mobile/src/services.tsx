import Constants from 'expo-constants';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { createApiClient, type ApiClient } from './api/client';
import type { Versions } from './api/failures';
import { secureTokenStore } from './api/tokenStore';
import { openStoreDb } from './store/expoDb';
import { createStore, type Profile, type Store } from './store/store';

export interface Services {
  api: ApiClient;
  store: Store;
}

export interface AppState {
  /** The version keys of the last answer the server gave, across launches. */
  versions: Versions | null;
  noteVersions(versions: Versions): void;
  /** The server has told this build it is too old to talk to it. */
  updateRequired: boolean;
  reportUpdateRequired(): void;
}

export interface SelectedProfile {
  profiles: Profile[];
  /** The one every personal screen is showing. */
  selected: Profile | null;
  /** Shows another profile for this session only; the default is untouched. */
  select(id: string): void;
  reload(): Promise<void>;
}

const ServicesContext = createContext<(Services & SelectedProfile & AppState) | null>(null);

const VERSIONS_KEY = 'versions';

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

  const [versions, setVersions] = useState<Versions | null>(null);
  const [updateRequired, setUpdateRequired] = useState(false);

  useEffect(() => {
    void store.getMeta(VERSIONS_KEY).then((raw) => {
      if (raw) setVersions(parseVersions(raw));
    });
  }, [store]);

  const noteVersions = useCallback(
    (next: Versions) => {
      setVersions(next);
      void store.setMeta(VERSIONS_KEY, JSON.stringify(next));
    },
    [store],
  );

  // Not kept across launches: an updated build must not inherit the banner.
  const reportUpdateRequired = useCallback(() => setUpdateRequired(true), []);

  const value = useMemo(
    () => ({
      api,
      store,
      profiles,
      selected,
      select: setChosenId,
      reload,
      versions,
      noteVersions,
      updateRequired,
      reportUpdateRequired,
    }),
    [api, store, profiles, selected, reload, versions, noteVersions, updateRequired, reportUpdateRequired],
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

export function useAppState(): AppState {
  const { versions, noteVersions, updateRequired, reportUpdateRequired } = useContextOrThrow();
  return { versions, noteVersions, updateRequired, reportUpdateRequired };
}

function parseVersions(raw: string): Versions | null {
  try {
    return JSON.parse(raw) as Versions;
  } catch {
    return null;
  }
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
        // Kept so the next launch knows what the saved results were worked out
        // under, before any request has been made.
        onVersions: (seen) => {
          void store.setMeta(VERSIONS_KEY, JSON.stringify(seen));
        },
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
