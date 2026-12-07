import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as { apiUrl?: string; appEnv?: string };

// public backend address (set per build profile – see app.config.ts / eas.json)
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || extra.apiUrl || 'https://backend-roy6.onrender.com/api').replace(/\/$/, '');
export const APP_ENV = extra.appEnv ?? 'development';
export const WEBSITE = 'https://www.carevaa.com';
