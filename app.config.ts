import type { ExpoConfig, ConfigContext } from 'expo/config';

// One codebase, three environments. APP_ENV is set per build profile in eas.json.
//   development – your PC running the backend (EXPO_PUBLIC_API_URL, e.g. http://192.168.1.10:5000/api)
//   preview     – test APK pointing at the live backend
//   production  – Play Store / App Store builds pointing at the live backend
// Only the public API address is configured here. No secrets (JWT secret, database, Twilio) ever go into the app.
// expo-dev-client is installed (for development builds), so the dev server would show a "choose app" page that
// sends Expo Go to exp+carevaa:// – a link only a custom build can open ("Can't open this project").
// Turning that page off lets "npm start" + Expo Go open the app directly. It has no effect on APK/store builds.
process.env.EXPO_NO_REDIRECT_PAGE ??= '1';

const APP_ENV = process.env.APP_ENV ?? 'development';
const LIVE_API = 'https://backend-roy6.onrender.com/api';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Carevaa', // same name in every build (Expo Go, test APK and store build)
  slug: 'carevaa',
  owner: 'tescoerm',
  scheme: 'carevaa',
  version: '1.0.0',
  orientation: 'default',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  // Carevaa logo on the loading screen while the app opens. The APK/store build gets it from the
  // expo-splash-screen plugin below; Expo Go (used while developing) reads this older setting.
  ...({ splash: { image: './assets/splash-icon.png', resizeMode: 'contain', backgroundColor: '#FFFFFF' } } as object),
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.carevaa.app',
    buildNumber: '1',
    infoPlist: {
      NSLocationWhenInUseUsageDescription: 'Carevaa uses your location to fill in your address and PIN code for home visits.',
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'com.carevaa.app',
    versionCode: 1,
    adaptiveIcon: {
      backgroundColor: '#FFFFFF',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    permissions: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'POST_NOTIFICATIONS'],
    blockedPermissions: ['ACCESS_BACKGROUND_LOCATION', 'SYSTEM_ALERT_WINDOW', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE'],
    softwareKeyboardLayoutMode: 'resize',
  },
  web: { favicon: './assets/favicon.png', bundler: 'metro' },
  plugins: [
    'expo-router',
    'expo-status-bar',
    'expo-secure-store',
    'expo-image',
    'expo-font',
    ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 288, resizeMode: 'contain', backgroundColor: '#FFFFFF' }],
    ['expo-notifications', { icon: './assets/notification-icon.png', color: '#D9466F' }],
    ['expo-location', { locationWhenInUsePermission: 'Carevaa uses your location to fill in your address and PIN code for home visits.', locationAlwaysAndWhenInUsePermission: false, locationAlwaysPermission: false, motionUsagePermission: false, isAndroidBackgroundLocationEnabled: false, isIosBackgroundLocationEnabled: false }],
  ],
  experiments: { typedRoutes: false },
  extra: {
    appEnv: APP_ENV,
    apiUrl: (process.env.EXPO_PUBLIC_API_URL || (APP_ENV === 'development' ? '' : LIVE_API) || LIVE_API).replace(/\/$/, ''),
    // filled in by "eas init" (see README)
    // Expo project @tescoerm/carevaa (created by "eas init" / first "eas build")
    eas: { projectId: process.env.EAS_PROJECT_ID || 'de7af9d6-809f-4f28-a652-a05d799e404b' },
  },
});
