# komment

Android-first Expo SDK 57 prototype for anonymous, location-based conversations at UNILAG.

## Run in VS Code

```powershell
cd "$HOME\Documents\ChatGPT\GAIO\komment"
npm.cmd install
npm.cmd run preview
```

Scan the QR code with a compatible Expo Go installation. Expo Go displays a bundled, interactive UNILAG campus map. It needs no tile server or map key. The location button needs location permission. The native Google map is used in an Android development or standalone build with the configuration described below.

## Test shared messages and offline text

From the `komment` folder, run

```powershell
npm.cmd run dev:sync
```

This starts the demo sync service and Expo Go together. Connect both phones and the computer to the same Wi-Fi network, then scan the QR code on both phones. The map should show **Demo sync · online**.

1. Sign in on one phone with Demo account A and on the other with Demo account B. Use any sample email, a password of at least four characters, and code `482190`.
2. Create a conversation on the first phone.
3. Open it on the second phone and send text and voice notes in both directions. Updates appear within a few seconds.

The service saves demo conversations in `server/data/state.json`. The local preview command `npm.cmd run preview` still works independently.

In demo sync mode, text that cannot reach the service stays in the phone's app documents and appears in the conversation with a pending label. Open **Outbox** to retry or discard it. Pending messages are sent after the service responds again. A server rejection is kept as **Not sent** and can be retried after you resolve the cause. The demo uses polling and an in-memory snapshot saved locally, so test messages with fictional text.

To test a temporary service outage while leaving Expo running, open a second VS Code terminal and run `npm.cmd run demo:offline`. Send a text message on the phone and confirm it is marked pending. Restore the demo service with `npm.cmd run demo:online`. Wait a few seconds and confirm the pending label goes away and the message appears in the terminal participant. Messages that the server rejects stay in the Outbox for manual retry. Voice note files are not queued for later upload yet.

### Test with one phone

Keep `npm.cmd run dev:sync` running and sign in as Account A on the phone. Create a conversation. In a second VS Code terminal, from the same folder, run

```powershell
npm.cmd run demo:peer
```

Choose the new conversation by number. The terminal joins as demo Account B. Type a message and press Enter to see it on the phone. Messages sent from the phone appear in the terminal within a few seconds. Record a voice note on the phone, then type `/replay-voice` in the terminal to echo that recording as Account B. Type `/quit` to exit. This simulates a participant and does not verify a second physical phone or cellular connectivity.

For a separately hosted demo service, set `EXPO_PUBLIC_KOMMENT_API_URL` to its base URL before starting Expo. `npm.cmd run server` starts the service on port 3001 by default, or the value of `PORT`. A hosted service is needed for phones on different networks. This service uses simulated accounts and is intended for a small test with fictional data.

## Canva design update

The screens follow the [komment campus map app screens](https://canva.link/jwxgga6r3by4991) reference. The app includes map previews, topic creation, sign-in and verification states, member management, voting, profile and preference screens.

Tap the **komment** mark on the map to open profile settings. The location pill requests device location. Use the list button to browse available topics. Tap **Start a conversation** to create one.

Sign-in uses sample accounts and the demo code `482190`. Use sample credentials. Choose an account on the sign-in screen to test different roles. The verification flow simulates document checks and never collects an ID or selfie. Prototype tools in settings advance the clock for voting tests.

## Figma design handoff

The imported [komment · Campus app screens](https://www.figma.com/design/6njbXzmls2FQRpSsFdp92n/komment-Campus-app-screens) Figma Design file contains the 34 editable artboards.

The editable import file is [komment-for-figma.sketch](./design/komment-for-figma.sketch). It contains 34 artboards representing the 32 Canva pages, including three map variants.

In Figma, open the file browser, choose **Create new → Import**, and select the `.sketch` file. Figma creates a Design file in your drafts. Poppins should be available in Figma for the intended typography. The map artwork in the handoff is an illustrative vector interpretation of the campus map.

The [SVG screens](./design/figma-import) and [design board](./design/komment-design-board.svg) are also included. For native Figma text and shapes, the [local plugin](./design/figma-plugin/manifest.json) can generate frames in Figma Desktop. See [design instructions](./design/README.md).

## Prototype boundaries

Accounts and identity verification remain simulated. In local preview, conversation changes reset on reload. In demo sync mode, text, voice notes, image attachments, conversations, membership and voting are shared and saved by the demo service. Voice files up to 5 MB and images up to 8 MB are stored under `server/data`. Bluetooth transport and offline message synchronization are not implemented yet. The Expo Go map uses live OpenFreeMap vector tiles based on OpenStreetMap data and needs an internet connection. Conversation samples are illustrative. Native builds continue to use Google Maps and need an Android Maps API key.

## Map providers and data

Expo Go renders MapLibre GL JS inside Expo's WebView and loads the live [OpenFreeMap](https://openfreemap.org/) styles and tiles. Its on-map attribution names OpenFreeMap, OpenMapTiles and OpenStreetMap. Map display requires internet access; conversation text and sample data still come from the Komment prototype.

Native builds select Google Maps through `react-native-maps`. Set `GOOGLE_MAPS_ANDROID_API_KEY` in the environment before creating the build; `app.config.js` passes it to the native map plugin. The key is not needed by the Expo Go OpenFreeMap renderer.

The `data/` extracts and `src/campusMapData.json` are a local UNILAG snapshot retained for design artifacts and offline map experiments. Regenerate it with `npm.cmd run map:build`. Those files do not provide the Expo Go map tiles.

## Development

- `App.js` coordinates navigation and state.
- `src/MapScreen.js` contains the map and live preview.
- `src/CampusMap.js` selects the live Expo Go map or native Google map.
- `src/LiveMap.js` connects the Expo Go WebView to MapLibre and OpenFreeMap, then renders conversation and location markers.
- `src/CampusCanvas.js` renders the local UNILAG snapshot used in design artifacts and offline map experiments.
- `src/Screens.js` and `src/SettingsScreens.js` contain the conversation and account flows.
- `src/model.js` contains the prototype rules.
- `server/index.js` runs the demo sync service and `src/onlineState.js` applies shared actions.
- `src/tokens.js` contains the Canva colour tokens.
- `design/frames.js` defines the editable design artboards.

```powershell
npm.cmd test
npm.cmd run design:build
```

For an Android development build, set `GOOGLE_MAPS_ANDROID_API_KEY` in the local environment or an untracked `.env` file before building. See the [Expo SDK 57 maps guide](https://docs.expo.dev/versions/v57.0.0/sdk/map-view/). With Android development tooling installed, run `npx.cmd expo run:android` and then `npm.cmd start`.
