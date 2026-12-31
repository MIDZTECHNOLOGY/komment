# komment

Android-first Expo SDK 58 prototype for anonymous, location-based conversations at UNILAG.

See the [prototype delivery plan](./docs/PROTOTYPE_DELIVERY_PLAN.md) for the January 31 target and weekly tasks, and the [demo test guide](./docs/DEMO_TEST_GUIDE.md) for current phone-and-PC checks.

## Run in VS Code

```powershell
cd "$HOME\Documents\ChatGPT\GAIO\komment"
npm.cmd install
npm.cmd run preview
```

Scan the QR code with a compatible Expo Go installation. Expo Go displays a bundled, interactive UNILAG campus map. It needs no tile server or map key. The location button needs location permission. The native Google map is used in an Android development or standalone build with the configuration described below.

## Web preview

Start `npm.cmd run web` to launch the shared demo sync service, Expo Go server, and web preview together. Open the printed browser URL and use the QR code from that same terminal for Expo Go on the phone. Both clients then use the same local database and sync token. Stop any older `dev:sync` or `web` server first so the shared service can claim port 3001. Create a browser export with `npm.cmd run web:export`; the output is written to `dist/`. A successful export does not replace a browser runtime check; see the [web build notes](./docs/WEB_BUILD_NOTES_2026-12-30.md).

## Test shared messages and offline text

From the `komment` folder, run

```powershell
npm.cmd run dev:sync
```

This starts the demo sync service, Expo Go server and web preview together. Connect the phone and PC to the same Wi-Fi, open the web URL printed in the terminal, and scan the QR code from that same terminal in Expo Go. Both screens should show **Demo sync · online** and share the same conversations.

1. Sign in on one phone with Demo account A and on the other with Demo account B. Use any sample email, a password of at least four characters, and code `482190`.
2. Create a conversation on the first phone.
3. Open it on the second phone and send text and voice notes in both directions. Updates appear within a few seconds.

The service saves demo conversations in `server/data/state.json`. The standalone `npm.cmd run preview` command still works independently, but it uses local sample data rather than the shared sync service.

In demo sync mode, text that cannot reach the service stays in the phone's app documents and appears in the conversation with a small pending clock. Messages retry automatically and send when the service is reachable again. The demo uses polling and a local snapshot, so test messages with fictional text.

To test a temporary service outage while leaving Expo running, open a second VS Code terminal and run `npm.cmd run demo:offline`. Send a text message on the phone and confirm the small pending clock appears. Restore the demo service with `npm.cmd run demo:online`; the app retries automatically and the pending clock disappears after delivery. Voice note files are not queued for later upload yet.

### Test the 1 km internet radius with one phone and the PC

Keep `npm.cmd run dev:sync` running. On the phone, sign in as **Demo Account A** and open the boundary test conversation. In a second VS Code terminal, from this folder, run:

```powershell
npm.cmd run demo:peer -- --outside-boundary
```

Choose the boundary test conversation from the numbered list. The PC peer simulates Demo Account B about 1.2 km from the conversation and sends a join request without becoming a member. This is a simulated position; the PC's GPS is not read.

If `dev:sync` was running before the latest location rules, press `Ctrl+C` in that terminal and run `npm.cmd run dev:sync` again first. The sync service reads its rule code at startup; saved conversations stay in `server/data/state.json`.

The PC peer sends an outside-radius join request and waits. With the conversation open on the phone, only the conversation admin (Account A) sees the review popup. It shows the requester's demo age and approximate location, with **Allow to join** and **Decline request** actions. Account B is age 21 in the demo account data. If Account B is already a member, the peer now clearly marks that in the list and lets you type `/leave` before repeating the outside-radius test. If Account A approves, the PC peer detects approval and can send a message. If Account A declines, the PC peer reports that and exits. Messages sent from the phone appear in the terminal within a few seconds. To test voice playback after approval, record a voice note on the phone and type `/replay-voice` on the PC.

The admin can schedule conversation deletion from **Conversation options → Delete conversation**. The deletion notice stays pinned at the top of the conversation; when a keep-open vote starts, the pinned area changes to show its countdown, tally and vote controls. Participants currently in the app see an in-app notification; push notifications are not implemented. The ballot closes at the original deletion deadline. The PC peer can vote with `/vote keep` or `/vote delete`. A keep-open majority cancels deletion and continues the conversation for another 24 hours; a tie, delete majority, or no vote removes it at the deadline.

Type `/leave` to remove Account B and reset the same conversation for another outside-radius attempt, or `/quit` to exit.

To check the inside-radius join path, create a second fresh conversation and run `npm.cmd run demo:peer` without `--outside-boundary` before Account A approves or adds Account B to that conversation. The PC peer simulates Account B at the demo campus point. Conversation creation, nearby discovery and direct internet joining use a 1 km radius. The location picker shows that 1 km circle and has a **My location** button to recenter. Choose a point beyond 1 km and try to publish; the app should block creation. A 10 m radius is reserved for the planned Bluetooth mode.

This setup tests online access and admin permission with one phone plus a PC. On service restart, an existing saved **10 m boundary test** is renamed to **1 km internet boundary test** and its old instruction is updated. Its messages and membership are preserved. See the [complete demo testing guide](./docs/DEMO_TEST_GUIDE.md) for step-by-step checks of the map, account flow, boundary, messages, images, voice notes, outbox, members, voting and profile. This setup does not test Bluetooth transport, two physical phones, or real GPS accuracy.

For a separately hosted demo service, set `EXPO_PUBLIC_KOMMENT_API_URL` to its base URL before starting Expo. `npm.cmd run server` starts the service on port 3001 by default, or the value of `PORT`. A hosted service is needed for phones on different networks. This service uses simulated accounts and is intended for a small test with fictional data.

## Canva design update

The screens follow the [komment campus map app screens](https://canva.link/jwxgga6r3by4991) reference. The app includes map previews, topic creation, sign-in and verification states, member management, voting, profile and preference screens.

Tap the **komment** mark on the map to open profile settings. The location pill requests device location. Use the list button to browse available topics. Tap **Start a conversation** to create one.

When a conversation is opened for the first time, it scrolls to the latest message. Later visits restore the last message visible while reading; this position is stored on the phone for each conversation. While the conversation stays open, new messages keep it at the latest message unless the person scrolls back to read earlier messages.

When the message field opens the keyboard, the chat area resizes above the keyboard and scrolls to the latest message. Your messages appear on the right and group members' messages appear on the left. Voice notes use a wide player bubble. Each message shows its sent time. Long-press a message you sent to delete it for everyone. The conversation admin can delete any message.

Sign-in uses sample accounts and the demo code `482190`. Use sample credentials. Choose an account on the sign-in screen to test different roles. The app remembers the last signed-in demo account on that phone until you sign out from Profile, so reopening the app may restore Account A without showing sign-in. The verification flow simulates document checks and never collects an ID or selfie. Prototype tools in settings advance the clock for voting tests.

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

For an Android development build, set `GOOGLE_MAPS_ANDROID_API_KEY` in the local environment or an untracked `.env` file before building. See the [Expo SDK 58 maps guide](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/). With Android development tooling installed, run `npx.cmd expo run:android` and then `npm.cmd start`.
