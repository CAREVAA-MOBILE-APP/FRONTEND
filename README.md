# Carevaa – patient mobile app (Android & iOS)

React Native app built with **Expo SDK 58** and **expo-router**. It is the mobile version of the patient side of
www.carevaa.com and talks to the **same backend and database** as the website:

- Live API: `https://backend-roy6.onrender.com/api` (the existing `Carevia/Backend` – no new backend, no new database)
- Same patient accounts as the website (sign in with email or mobile number + password)
- Bookings made in the app appear in the website's patient dashboard, the Admin panel (Appointments / Enquiries) and the doctor's dashboard, and the other way round
- Doctors, services, slots, fees, contact details and notifications all come from the backend – nothing is hard-coded

## What the app does

| Area | Screens | Backend calls |
| --- | --- | --- |
| Sign up / sign in | Welcome, Sign in, Create account (2 steps), Forgot password (SMS code) | `POST /auth/register`, `/auth/login`, `/auth/forgot-password`, `/auth/verify-otp`, `/auth/reset-password` |
| Profile | Profile, Edit profile, Change password | `GET/PUT /auth/me` |
| Doctors | Search by name / speciality / location, filter by Home / Clinic / Online, "Use my location", profile with fees, timings and reviews | `GET /providers`, `/providers/:id`, `/reviews?providerId=` |
| Services | List and detail (visit types and duty hours set in Admin → Services) with matching professionals | `GET /services?status=Active` |
| Booking | Visit type → date & free slot → patient & address (PIN code lookup, current location) → confirm | `GET /providers/:id/slots`, `POST /enquiries` (same request as the website's Book Now) |
| Confirmation | Token number (APPT-…) for slot bookings, request ID (ENQ-…) for care-team requests | – |
| Bookings | Upcoming, Previous, Requests; details, cancel, rate a completed visit, book again | `GET /appointments?scope=`, `/appointments/:id`, `PATCH /appointments/:id/cancel`, `GET /enquiries/mine`, `PATCH /enquiries/:id/cancel`, `POST /reviews` |
| Visit history | Completed visits with diagnosis / prescription notes | `GET /appointments?scope=past` |
| Notifications | In-app notifications from the care team + phone reminders 24 h and 1 h before each appointment | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` |
| Help | Phone, WhatsApp, email from Admin → Website content → Contact | `GET /content/contact` |

Doctors, partners and admins keep using the website; the app politely refuses those accounts.

## Security

- The app contains **only the public API address**. JWT secret, MongoDB URI, Twilio keys etc. stay in `Backend/.env` on the server.
- The login token is stored in the phone's encrypted storage (iOS Keychain / Android Keystore via `expo-secure-store`).
- Any `401` from the backend (expired or revoked token) signs the patient out with "Your session has expired".
- Network errors, the free server waking up (a "Connecting to Carevaa…" banner) and offline mode are handled on every screen with a retry.

## Project layout

```
app.config.ts        app name, icons, permissions, environments (APP_ENV)
eas.json             build profiles: development, preview (APK), production (AAB / App Store)
assets/              icon, adaptive icon, splash, notification icon (from the Carevaa logo)
src/app/             screens (expo-router: one file = one screen)
  (auth)/            welcome, login, register, forgot-password
  (tabs)/            home, doctors, services, bookings, profile
  doctor/[id]  service/[key]  appointment/[id]  request/[id]
  book  booked  notifications  history  help  profile-edit  change-password
src/api/             API client (timeouts, retries, errors) and all endpoints
src/auth/            session (token, user, auto sign-out on 401)
src/components/      buttons, inputs, bottom-sheet dropdowns, cards, banners
src/lib/             validation (same rules as the website), formatting, reminders, location, service rules
src/theme/           Carevaa colours, spacing, typography
```

## Run it on your phone (development)

1. Install Node.js 20+ and run in this folder:
   ```bash
   npm install
   ```
2. Choose the backend:
   - **Live backend** (simplest): do nothing.
   - **Your PC's backend**: copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL=http://<your-PC-LAN-IP>:5000/api`
     (phone and PC on the same Wi-Fi; `localhost` does not work on a phone). Start the backend with `npm run dev` in `Carevia/Backend`.
3. Start:
   ```bash
   npx expo start
   ```
   Scan the QR code with **Expo Go** (Android) or the Camera app (iPhone).
   Everything works in Expo Go except a few native details; for a build identical to the store app use a development build:
   ```bash
   npm install -g eas-cli
   eas login
   eas init                 # once – links the project to your Expo account and fills the project ID
   eas build -p android --profile development
   ```

Useful checks: `npm run typecheck`, `npm run lint`.

## Build for the stores (EAS Build – runs in Expo's cloud, no Android Studio / Xcode needed)

One-time setup:
```bash
npm install -g eas-cli
eas login                  # Expo account (free)
eas init                   # creates the EAS project and stores its ID
```

**Android test APK** (install directly on any Android phone):
```bash
npm run build:android:apk          # = eas build -p android --profile preview
```
Download the APK from the link EAS prints and open it on the phone.

**Android Play Store (AAB):**
```bash
npm run build:android              # = eas build -p android --profile production
eas submit -p android --profile production   # needs a Google Play service-account key (EAS asks for it)
```
EAS creates and keeps the upload keystore for you – keep the Expo account safe, it holds the signing key.

**iPhone / iPad (App Store / TestFlight):** needs an Apple Developer account (USD 99/year).
```bash
npm run build:ios                  # = eas build -p ios --profile production (EAS creates certificates)
eas submit -p ios --profile production       # uploads to App Store Connect → TestFlight
```

Version numbers: change `version` in `app.config.ts` for each release (e.g. 1.0.1). Build numbers / version codes are increased automatically (`autoIncrement` in `eas.json`).

Store listing checklist: app name "Carevaa", bundle ID / package `com.carevaa.app`, privacy policy URL `https://www.carevaa.com/privacy-policy`,
screenshots (phone and iPad), data-safety form (collects name, phone, email, health information entered by the patient, approximate/precise location only when "Use my location" is tapped).

## Environments

| Profile | APP_ENV | API | App name |
| --- | --- | --- | --- |
| `npx expo start` | development | `.env` or live | Carevaa (Dev) |
| `preview` | preview | live | Carevaa (Test) |
| `production` | production | live | Carevaa |

If the backend address ever changes, update `EXPO_PUBLIC_API_URL` in `eas.json` (and `LIVE_API` in `app.config.ts`) and build again.

## Testing checklist (physical devices)

- [ ] Create an account in the app → sign in on www.carevaa.com with the same details
- [ ] Book a slot with a doctor who has timings (token APPT-…) → it shows in Admin → Appointments and the doctor's dashboard
- [ ] Book a service without a doctor (request ENQ-…) → it shows in Admin → Enquiries
- [ ] Cancel from the app → status changes on the website; cancel on the website → app shows it after pull-to-refresh
- [ ] Forgot password with the SMS code (needs Twilio on the live backend)
- [ ] Allow notifications → a reminder appears 1 hour before a booked appointment
- [ ] "Use my location" on the address step and on Find doctors (allow / deny permission)
- [ ] Airplane mode → "You are offline" banner and retry buttons; first request after a while → "Connecting to Carevaa…"
- [ ] Small phone, large phone, tablet / iPad, portrait and landscape; keyboard never hides the field being typed
