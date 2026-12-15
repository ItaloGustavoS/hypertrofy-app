# Release path

Status: planned. This is the order things have to happen in, and the decisions that gate each
step. Nothing here is started yet.

## 0. Rebrand first

See [`REBRAND.md`](REBRAND.md). It has to land before the store listings exist, because the
bundle id and the product id cannot be changed afterwards.

## 1. Compile

| target | command | needs |
|---|---|---|
| web | `cd frontend && npm run build` | nothing |
| api | `cd api && npm test` | nothing |
| Android | `cd frontend && npx cap sync android && cd android && ./gradlew assembleRelease` | JDK 21, Android SDK, a keystore |
| iOS | `cd frontend && npx cap sync ios`, then Xcode → Archive | macOS, Xcode, an Apple Developer account |

The CI `android` job (`.github/workflows/test.yml`) builds the debug variant on every push that
touches `frontend/android`, so a broken native change fails there before it reaches a device.

## 2. Test on a device

Only a device answers the questions the browser cannot:

- airplane mode: no crash, and the app still works entirely offline with the GIFs it cached;
- Settings → Downloaded animations: open a few exercises, watch the size grow, clear it and see
  it fall back to "None yet";
- a GIF downloaded once opens instantly the second time and survives a restart;
- the app's name under the launcher icon reads Hypertrofy, and the icon is the new one;
- the Android auto-backup folder is named after the new brand, and an export/import round-trip
  survives it.

## 3. No purchase, no ads

Decided 2026-12: the AdMob banner and the one-time "remove ads" purchase are gone, so there is
nothing to validate and no product to create. `frontend/src/lib/monetization.js`, the AdMob and
StoreKit wiring, `api/purchase.js` and `POST /api/purchase/validate` were deleted with them. The
app is free, with no ads and nothing to buy.

## 4. Store accounts

In this order, because each needs the previous one:

1. **Play Console** — create the app with `com.hypertrofy.app`, fill data safety and content
   rating, and upload the first signed AAB.
2. **App Store Connect** — create the app with the same bundle id, a privacy policy URL, the App
   Privacy answers, and upload the build through Xcode or Transporter.

## 5. Release plumbing

- **Android keystore** — generate once, keep it out of the repository, and never lose it. The
  same key has to sign every future update.
- **`fastlane/metadata`** — title, short and long description, keywords, and screenshots. The
  screenshots show the UI, so they are retaken after the rebrand.
- **Version** — `frontend/package.json` and `frontend/android/app/build.gradle` have to agree;
  the app shows the version in Settings.
- **Privacy policy** — required by both stores. It has to say that training data never leaves the
  phone, and that the app has no ads, no analytics and no account.

## 6. After the first release

- Read the GitHub issues the "Report a problem" link opens; that is the only feedback channel.
- The app talks to no server and has no revenue to watch, by design.

## 7. What is still needed, in order

Everything here is deliberately deferred until the app compiles and passes the device checks.
The first two block the store entries themselves, because the ids are permanent.

| # | need | blocks | owner |
|---|---|---|---|
| 1 | **Exercise media terms** — the app uses ExerciseDB v1 GIFs, fetched on first view and cached on device (no GymVisual media bundled). The project owner confirmed the commercial/caching/redistribution terms are acceptable (November 2026). Nothing to do unless the source changes | — | done |
| 2 | **Rebrand**, commits 1–3 of [`REBRAND.md`](REBRAND.md): done in code, including the store text (`fastlane/metadata/android`, 20 locales) and `fastlane/metadata/ios` (en-US, pt-BR) | — | done |
| 3 | JDK 21 + Android SDK + a release keystore, generated once and backed up | Android release build | you |
| 4 | macOS + Xcode + an Apple Developer account | iOS archive | you |
| 5 | Play Console: app `com.hypertrofy.app`, data-safety and content-rating forms | Android listing | you |
| 6 | App Store Connect: same bundle id, App Privacy answers, privacy-policy URL (`fastlane/metadata/ios/*/privacy_url.txt` is not written until there is one) | iOS listing | you |
| 7 | Privacy policy, hosted at a public URL | both listings | you |
| 8 | Screenshots retaken after the icon and name change | both listings | you |
| 9 | The device pass in section 2, on a real phone | release | you |
| 10 | A tagged GitHub release with the signed APK | publishing | code |
