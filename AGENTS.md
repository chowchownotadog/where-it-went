# Project rules

- The app is an Expo phone app under `expo/`; there is no web app or backend. Why: the owner chose a native Android app.
- All data lives on the device in one AsyncStorage document (`expo/lib/store.ts`); backup/restore is that document as one JSON file. Why: single-user tracker, no account.
- Money rules are pure functions in `expo/lib/model.ts` (no react-native imports) with tests in `expo/lib/model.test.ts`, run with `bun test` from `expo/`. Why: the owner's formulas must stay checkable.
- Screens change data only through `actions` in `expo/lib/store.ts`. Why: one place persists and notifies.
- File, photo and share access goes through `expo/lib/files.ts` (phone) and `expo/lib/files.web.ts` (Quick view), with native modules loaded behind an availability check. Why: a missing module must not crash launch.
- No home-screen widget target: Lovable cannot sign app extensions yet. Why: it fails phone installs.
- `.github/workflows/android-apk.yml` builds the APK on GitHub (prebuild + Gradle release, arm64 only) and publishes it as the `latest` release. Why: the owner installs from GitHub; `expo/android` stays generated, not committed.
