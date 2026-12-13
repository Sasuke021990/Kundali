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
  /**
   * The profile marked as the reader's own, null before one is. A card that
   * says "your" checks against this: the profile on screen is often someone else.
   */
  ownId: string | null;
  /** Shows another profile for this session only; the default is untouched. */
  select(id: string): void;
  reload(): Promise<void>;
}

/** Read by `useProfilesLoaded` alone, so it stays off the other three views. */
interface LoadState {
  profilesLoaded: boolean;
}

const ServicesContext = createContext<
  (Services & SelectedProfile & AppState & LoadState) | null
>(null);

const VERSIONS_KEY = 'versions';

/**
 * The slot the API client reports version keys into. The client is built before
 * this provider exists, so it writes through this rather than holding the
 * provider's own function.
 */
export interface VersionsSink {
  notify?(versions: Versions): void;
}

export interface ServicesProviderProps extends Services {
  children: React.ReactNode;
  sink?: VersionsSink;
}

/** Holds the server client, the device store and which profile is on screen. */
export function ServicesProvider({ api, store, children, sink }: ServicesProviderProps) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  // An empty list means two different things before and after the store
  // answers, and only one of them should send a reader to the form.
  const [profilesLoaded, setProfilesLoaded] = useState(false);
  const [defaultId, setDefaultId] = useState<string | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [list, fallback] = await Promise.all([
      store.listProfiles(),
      store.getDefaultProfileId(),
    ]);
    setProfiles(list);
    setDefaultId(fallback);
    setProfilesLoaded(true);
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

  // Every answer the server gives reaches the live session through the sink, so
  // a chart worked out under older machinery is refreshed on this launch, not
  // the next one.
  useEffect(() => {
    if (!sink) return;
    sink.notify = noteVersions;
    return () => {
      delete sink.notify;
    };
  }, [sink, noteVersions]);

  // Not kept across launches: an updated build must not inherit the banner.
  const reportUpdateRequired = useCallback(() => setUpdateRequired(true), []);

  const value = useMemo(
    () => ({
      api,
      store,
      profiles,
      profilesLoaded,
      selected,
      ownId: defaultId,
      select: setChosenId,
      reload,
      versions,
      noteVersions,
      updateRequired,
      reportUpdateRequired,
    }),
    [
      api,
      store,
      profiles,
      profilesLoaded,
      selected,
      defaultId,
      reload,
      versions,
      noteVersions,
      updateRequired,
      reportUpdateRequired,
    ],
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
  const { profiles, selected, ownId, select, reload } = useContextOrThrow();
  return { profiles, selected, ownId, select, reload };
}

/**
 * Whether the saved profiles have been read off the phone yet.
 *
 * A tab that redirects on an empty list must wait for this, or a reader with
 * profiles is thrown at the form on every cold start.
 */
export function useProfilesLoaded(): boolean {
  return useContextOrThrow().profilesLoaded;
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
 * Where this build talks to, or a refusal it cannot ship past.
 *
 * `EXPO_PUBLIC_API_URL` is baked in at build time. Unset, the fallback is a
 * development URL: on a phone `localhost` is the phone itself, so every
 * request fails with nothing on screen to say why. A release build pointed at
 * a cleartext server fails the same way, because App Transport Security
 * blocks it on iOS and Android has blocked it by default since API 28.
 *
 * Both are build mistakes rather than conditions a reader can do anything
 * about, so they are refused here, where the failure names itself.
 */
export function resolveApiUrl(configured: string | undefined, dev: boolean): string {
  if (configured === undefined) {
    if (dev) return FALLBACK_API;
    throw new Error(
      'EXPO_PUBLIC_API_URL is unset. A release build must name the server; ' +
        'the development fallback is unreachable from a phone.',
    );
  }
  if (!dev && !configured.startsWith('https://')) {
    throw new Error(`EXPO_PUBLIC_API_URL must be https in a release build, not ${configured}`);
  }
  return configured;
}

/**
 * The real services on the phone: the database file and a client for the
 * server named by EXPO_PUBLIC_API_URL. Tests use ServicesProvider with fakes.
 */
export function AppServices({ children }: { children: React.ReactNode }) {
  const [services, setServices] = useState<Services | null>(null);
  const [sink] = useState<VersionsSink>(() => ({}));

  useEffect(() => {
    let live = true;
    void (async () => {
      const store = createStore(await openStoreDb());
      const api = createApiClient({
        baseUrl: resolveApiUrl(process.env.EXPO_PUBLIC_API_URL, __DEV__),
        appVersion: Constants.expoConfig?.version ?? '0.2.0',
        fetch: (url, init) => fetch(url, init),
        tokens: secureTokenStore,
        onVersions: (seen) => {
          // The provider keeps this and writes it to meta. Before it has
          // mounted there is no one to tell, so write meta here instead: the
          // next launch must know what saved results were worked out under.
          if (sink.notify) sink.notify(seen);
          else void store.setMeta(VERSIONS_KEY, JSON.stringify(seen));
        },
      });
      if (live) setServices({ api, store });
    })();
    return () => {
      live = false;
    };
  }, [sink]);

  if (!services) return null;
  return (
    <ServicesProvider api={services.api} store={services.store} sink={sink}>
      {children}
    </ServicesProvider>
  );
}
