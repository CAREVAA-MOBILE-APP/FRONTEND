import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// The login token lives in the phone's encrypted store (Keychain on iOS, Keystore on Android).
// The web build (used only for testing) falls back to localStorage.
const TOKEN_KEY = 'carevaa_token';
const USER_KEY = 'carevaa_user';

const web = Platform.OS === 'web';

export async function getToken(): Promise<string | null> {
  try {
    if (web) return globalThis.localStorage?.getItem(TOKEN_KEY) ?? null;
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setToken(token: string | null) {
  try {
    if (web) {
      if (token) globalThis.localStorage?.setItem(TOKEN_KEY, token);
      else globalThis.localStorage?.removeItem(TOKEN_KEY);
      return;
    }
    if (token) await SecureStore.setItemAsync(TOKEN_KEY, token, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK });
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    /* storage unavailable – the user simply has to log in again */
  }
}

// non-secret cache (profile shown instantly on start, then refreshed from the server)
export async function getCached<T>(key: string): Promise<T | null> {
  try {
    const v = await AsyncStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
export async function setCached(key: string, value: unknown) {
  try {
    if (value === null || value === undefined) await AsyncStorage.removeItem(key);
    else await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}
export const USER_CACHE = USER_KEY;
