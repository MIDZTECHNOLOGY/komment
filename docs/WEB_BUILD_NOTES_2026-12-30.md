# Komment web build notes — 30 December 2026

## Completed today

- Added the Expo SDK 58-compatible `react-dom`, `react-native-web` and `@expo/metro-runtime` dependencies.
- Configured Expo Metro for a single-page web app. This project uses `index.js` and `App.js` directly, not Expo Router.
- Added `npm.cmd run web` for the browser development server and `npm.cmd run web:export` for a production export.
- Ran `npm.cmd run web:export` successfully. Metro bundled the web app and generated `dist/index.html` plus a 1.6 MB JavaScript bundle.

## Web compatibility findings

- The map imports `react-native-maps` for native builds and `react-native-webview` for the Expo Go map. Neither provides the browser map UI needed by this app. A successful JavaScript export does not prove the map works in a browser.
- Added `CampusMap.web.js` so browsers load MapLibre GL JS and OpenFreeMap tiles directly, filling wide browser viewports with a real map while retaining markers, tap-to-place, zoom, a 1 km radius, theme switching and recenter support. Native builds still resolve `CampusMap.js`; Expo Go retains its WebView-based MapLibre map.
- Added a desktop web navigation rail and responsive app shell so wide browser layouts use side navigation and the map takes the remaining viewport. Narrow browser and native layouts keep the bottom navigation.
- Restored the SDK 58 `NavigationBar` component import used by `App.js`; without the import the browser crashed at startup with `NavigationBar is not defined`.
- Added web storage adapters for account, read-position and sync-cache persistence, and a browser binary-upload adapter so browser builds avoid calling unsupported `expo-file-system` APIs.
- Updated `npm.cmd run web` and `npm.cmd run dev:sync` to start one shared sync service and Expo Metro process for both the browser and Expo Go. The browser uses the laptop host and the Expo phone uses the LAN host; both point to the same local JSON database and service token.
- Added CORS preflight and response headers to the local sync service so browser requests with the bearer token can reach `/state`, `/actions`, and media upload routes.
- Location, audio, image handling, Android navigation bar behavior and hardware Back need browser runtime checks or platform-specific guards. Do not mark these complete based on bundling alone.

## Next verification steps

1. Stop any older sync/Expo terminals, then run `npm.cmd run web` once. Open the browser URL and scan the QR code from that same terminal with Expo Go.
2. Confirm **Demo sync · online** appears on both clients and the conversation lists match. Create a fictional conversation on one client and confirm it appears on the other.
3. Verify the browser map module with conversation markers, 1 km radius, selection and recenter behavior.
4. Recheck sign-in, conversations, DMs, chat, image selection, voice playback/recording and browser Back behavior.

## Current result

**Build:** pass after browser navigation, storage, upload, full-viewport live map, and shared-sync changes. **Browser runtime:** pending. The previous standalone web preview did not inherit the demo-sync environment, so it showed offline and local sample conversations. Stop existing terminals and use the unified launch command above; then verify online status and matching data on laptop and phone.

## Dependency audit

The refreshed npm audit reports **9 total advisories**: 6 moderate and 3 high. `npm audit --omit=dev` reports **7 production-tree advisories**: 5 moderate and 2 high. The production findings are in transitive `css-select` / `css-what` / `domutils` packages reached through `react-native-svg`, plus `minimatch` through Expo fingerprinting. The other findings include the development-only Sketch ZIP dependency. npm's automatic fix suggestion downgrades Expo to SDK 52 or `react-native-svg` to 10, which would break the SDK 58 baseline; no forced downgrade was applied. Resolve these through compatible upstream package updates before production release.
