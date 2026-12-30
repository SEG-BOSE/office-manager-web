# Office Manager v3 — UI refresh & Android APK

Your existing React + Vite + Firebase office management app, packaged with Capacitor 6.2 and built by GitHub Actions. The web application still uses its original `/office-management/` base path; the Android build uses packaged assets and hash routing.

## What's new in v3

- An original responsive navy / indigo workspace with grouped navigation, page search (Ctrl+K), mobile drawer, notification count and account avatar.
- Admin overview with actual check-in chart, work-mode breakdown, recent attendance and pending review links.
- Employee workspace with shift summary, weekly progress, break status and calendar shortcuts.
- Searchable employee card and table views, with existing approve/edit/disable actions.
- Live map with mode-colored initials and employee ID, roster, status filters and Locate actions. The app still uses existing opt-in, shift-only foreground location sharing without any additional GPS access.
- Refined calendar, attendance, profile, login, forms and tables. No changes to employee IDs, Firebase authentication, data schema, attendance calculations, break rules, or Android application ID.
- The corrected v2 Firebase rules are included as a reference only. You do not need to publish rules again if your current v2 system is working.

## Existing v2 functionality

- 9:00 AM–5:00 PM IST, Monday–Saturday. Sunday and configured holidays are days off.
- 48 gross hours per standard week (6 × 8h), before breaks. Net worked hours subtract actual lunch and snacks break time; approved leave and holidays reduce the adjusted scheduled hours. No automatic 52-hour overtime or fabricated attendance.
- Check-in during the scheduled window; checkout remains available later the same day so attendance can be recorded accurately. Late/early minutes use the scheduled endpoints.
- One lunch and one snacks break per day, manually started/ended with server timestamps; simultaneous breaks and repeats are rejected. Checkout finishes any open break.
- Permanent employee IDs are unchanged. Onsite displays e.g. ONSITE-EMP-0001; WFH displays WFH-EMP-0001. The map, attendance and reports show the current mode ID.
- Monthly employee calendar with workdays, leave, holidays, attendance and selectable day details; employee and admin weekly hours.
- Remote admin map with mode-colored, searchable ID labels for recent, explicitly opted-in current locations. There is no background location service; sharing pauses during breaks, after shift, checkout, app hidden/disconnected and employee opt-out. Old app location records do not generate v2 map pins.
- Corrected Android SDK setup workflow based on the prior GitHub error; lint and attendance tests included.

## Upgrade your existing GitHub repository

Extract this ZIP and replace/update the files at your existing `office-management-android` repository root, keeping `FIREBASE_ENV` unchanged. Do not put the extracted directory itself inside the repository. Ensure hidden `.github/workflows/build-apk.yml` is replaced with the new workflow. Keep your working deployed Firebase rules and existing .env.local. This update is a UI refresh, not a schema migration. The [Firebase security checklist](docs/FIREBASE-UPDATE.md) and previously corrected rules are included for reference. No backend rules or live data were changed.

After committing to main, the Actions workflow builds the app. Download Office-Manager-APK under the successful run's artifacts. Test the APK using separate admin and employee test accounts.

## Build APK with GitHub (no Android Studio required)

1. Extract the ZIP. Create a **private** GitHub repository, e.g. `office-management-android`.
2. Upload the **contents** of the extracted project directory to the repository root, including `.github/workflows/build-apk.yml`, `.gitignore`, `src/`, `scripts/`, `package.json`, `package-lock.json`, `capacitor.config.json` and the Vite files. Commit to the `main` branch. If using browser upload, make sure the hidden `.github` directory actually appears in GitHub; otherwise use Git or create the workflow file manually at that exact path. Do not upload ZIPs or node_modules.
3. On GitHub, open **Settings → Secrets and variables → Actions → New repository secret**.
4. Set the name to `FIREBASE_ENV`. For the value, open your original `react/office-management/.env.local` with a text editor and paste its contents (the eight VITE_FIREBASE_ lines). Save the secret. These are Firebase web client config values, not an Admin SDK private key. The client values are embedded in the APK and therefore are not a security boundary.
5. Open **Actions → Build Android APK → Run workflow**, select `main` and run it. If GitHub needs Actions enabled, enable Actions for the repository. The auto-build on push may fail before the secret is set; run it again after completing step 4.
6. Once the workflow succeeds, click the completed run and under **Artifacts** download **Office-Manager-APK**. Extract the artifact ZIP to find `app-debug.apk`.
7. Test on your own Android phone/emulator. Install only an APK from your own trusted repository, using Android's installation confirmation. This is a debug APK for testing/college demonstrations, not a signed Play Store release.

## Firebase and data safety

- Existing Firebase settings, accounts and database are reused via the secret; this package does not create or change your backend.
- The original archive contained an Admin SDK service-account private key. **Do not upload `react/admin-setup/` or `serviceAccountKey.json`. Revoke/rotate the exposed key in your Firebase/Google Cloud project.** Keep privileged keys on a trusted backend, never in the web app, APK or Git repository.
- Before using the app with real people, verify Realtime Database Security Rules enforce approved employee/admin access. Client-side route guards do not substitute for server-side authorization.
- Only collect location with informed consent. Location sharing is optional, requiring explicit consent and the device permission prompt. It stops on breaks, checkout, after the scheduled shift, when the app is hidden or disconnected, or when the employee chooses to stop. Onsite check-in location can be saved with consent; checkout does not need GPS. No background location permission is requested.
- Firebase, maps and live features still require internet access. If auth, database or GPS fails, check the Firebase configuration, auth provider, security rules and Android location permission.

## Local development (optional)

Install Node.js 24 (or a compatible Node.js 22.22+ version) and npm. Copy your existing working `.env.local` into the extracted project root (or create it from `.env.example` with the same Firebase web config). Do not commit it. Vite checks the seven required client settings before starting; the measurement ID is optional.

```bash
npm ci
npm test
npm run lint
npm run dev
```

To create the Android project on a machine with Java 17 and Android SDK 34 installed:

```bash
npm run build:android
npx cap add android
node scripts/android-permissions.mjs
npx cap sync android
cd android
./gradlew assembleDebug
```

On Windows, use `gradlew.bat assembleDebug` in the last step. Run `npx cap add android` only when the directory does not exist. After making web changes, run `npm run android:sync` and rebuild. The APK appears under `android/app/build/outputs/apk/debug/app-debug.apk`.

## Android build details

- Name: Office Manager
- Application ID: `com.bose.officemanager` (change it in `capacitor.config.json` before publishing if desired)
- Capacitor 6.2.0, Node.js 24, Java 17, Android SDK 34
- The Android project is generated by Actions; no large generated folders or privileged credentials are included.
- Device testing is still required for sign-in, foreground GPS, map display, CSV downloads and all other Firebase-dependent workflows. Browser download behavior may differ in Android WebView.
