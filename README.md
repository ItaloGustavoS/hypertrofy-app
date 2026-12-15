# Hypertrofy

A gym and body-weight tracker for the phone. Everything lives on the device: no account, no
backend, no sync server. Free, with no ads, no subscription and nothing to buy.

**Hypertrofy is a fork of [openGym](https://gitlab.com/DuarteSantos8/opengym)** by Duarte Santos,
which is self-hosted and AGPL-3.0. The training engine, the exercise catalogue and the interface
are his work; this fork changes how the app is packaged, branded and shipped.

## What this fork changes

| area | change |
|---|---|
| **Monetization** | None. The AdMob banner and the one-time "remove ads" purchase were dropped in 2026-12: no ads, no subscription, nothing to buy |
| **MCP server** | Removed, along with its Nix package and CI jobs |
| **Admin dashboard** | Screens removed. The admin role, the `/api/admin/*` endpoints and the Coach configuration API stay — they are what a self-hosted instance uses |
| **Demo build** | Removed. No `VITE_DEMO`, no seeded data, no canned Coach answers |
| **`api/` dependencies** | Two: `@simplewebauthn/server` and `web-push`. No AI SDK, no HTTP client |
| **Brand** | New name, icon, bundle id `com.hypertrofy.app` |

Everything else — plans, routines, the 1,600-exercise catalogue, progression rules, rest timer,
measurements, progress photos, the AI Coach, wearables, CSV import/export, the self-hosted
server — is upstream's, unchanged.

## The app

The published app is the mobile build (`VITE_MOBILE=1`, Capacitor). It has no server to talk to:
the training log, photos, videos and settings stay in the app's private storage, with a JSON
backup you can export to a file or, on Android, to a folder of your choice. Signing in, sync,
push notifications and passkeys belong to the self-hosted build, not to this one.

## Build

```bash
cd frontend
npm install
npm run build            # web bundle
npx cap sync android     # or ios
```

The Android and iOS shells need their SDKs: JDK 21 + Android SDK for `./gradlew assembleRelease`,
macOS + Xcode for the iOS archive. The `android` job in CI builds a debug APK on every push that
touches `frontend/android`.

## Where this is going

[`docs/RELEASE.md`](docs/RELEASE.md) lists what is still needed for a store release and in what
order; [`docs/REBRAND.md`](docs/REBRAND.md) covers the rename and [`docs/MEDIA_PLAN.md`](docs/MEDIA_PLAN.md)
records the ExerciseDB v1 media migration. The open item that matters most before a store release
is verifying the commercial/caching terms of the exercise media source (see §7 of the release path).

## Licence and attribution

This fork is **AGPL-3.0**, like the project it comes from. The original notice, copyright and the
app-store exception stay in [`NOTICE.md`](NOTICE.md) and [`LICENSE`](LICENSE); the source of this
fork is public at [ItaloGustavoS/hypertrofy-app](https://github.com/ItaloGustavoS/hypertrofy-app).

Upstream: [github.com/DuarteSantos8/Hypertrofy](https://github.com/DuarteSantos8/Hypertrofy) ·
[gitlab.com/DuarteSantos8/opengym](https://gitlab.com/DuarteSantos8/opengym).

> [!NOTE]
> **Exercise media.** The app shows 180p exercise GIFs sourced from ExerciseDB v1 and cached on the
> device (not bundled). The project owner confirmed the commercial/caching/redistribution terms of
> that source are acceptable for this app. The exercise text in `catalogue/` remains open to
> contributions. See [`NOTICE.md`](NOTICE.md).
