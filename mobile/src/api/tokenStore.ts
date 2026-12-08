import * as SecureStore from 'expo-secure-store';

export interface TokenStore {
  get(): Promise<string | null>;
  set(token: string): Promise<void>;
}

const KEY = 'install_token';

/**
 * The install token in the operating system's secure storage. It identifies the
 * install for rate limiting and carries no birth data.
 */
export const secureTokenStore: TokenStore = {
  async get() {
    try {
      return await SecureStore.getItemAsync(KEY);
    } catch {
      // A locked or unavailable keystore means a new token, not a crash.
      return null;
    }
  },
  async set(token: string) {
    try {
      await SecureStore.setItemAsync(KEY, token);
    } catch {
      // The token still works for this run; it is fetched again next launch.
    }
  },
};
