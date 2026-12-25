# komment prototype progress

**Updated:** 25 December 2026

## Completed today

- Replaced Expo Go's fixed campus drawing with a live, zoomable OpenFreeMap map using MapLibre in Expo's WebView.
- Kept the conversation comment markers, tappable location selection, user location dot and 10 m radius on the live map.
- Kept Google Maps for native builds, with the Android API key passed from `GOOGLE_MAPS_ANDROID_API_KEY` in `app.config.js`.
- Android JavaScript bundle compiled after the live map integration.
- Changed guest map visibility to show all public PG topics across the map; the nearby control filters to 10 m.
- Changed voice recording to pause/resume from the mic control and finish/send from the composer send button.
- Added image-only attachment selection, chat display, and demo sync upload.
- Phone check completed: image selection opens a preview without cropping; crop and rotate are explicit actions, and sent images appear in chat.
- Phone check completed: recording timer and waveform appear while recording; pause, resume and send work, and only one voice note plays at a time.
- Phone check completed: conversation markers appear across the map, and the nearby control filters to 10 m.
- Fixed the Expo Go audio-player cleanup error.
- Added a local demo sync service for shared conversations and text messages.
- Added a command-line demo participant so one phone can exchange messages with the computer.
- Added shared voice-note upload and playback in demo sync mode.
- The developer reports that phone-to-terminal text and voice-note exchange both worked.
- Added a phone-local text outbox. Messages should stay visible as pending while the service is unavailable and retry when it returns.
- Phone check completed: an offline text stayed pending, delivered after the service came back, and the outbox state was checked after restarting the app.
- Android JavaScript bundle compiled after the outbox changes.

## Still to verify

- **Carry over to 26 December:** confirm server-rejected messages can be retried or discarded from the Outbox.

## 25 December outbox check (completed)

- Offline pending, automatic retry after reconnecting, delivery to the demo participant, and persistence after app restart were checked on the phone.

## Current prototype limits

- Demo accounts and identity checks are simulated.
- The local Node service is for development on the same Wi-Fi network. It does not provide cellular access from other networks.
- Text messages can be queued locally. Offline voice-note upload does not queue yet.
- Conversation and voice data are stored by the local demo service. This setup is not a production backend.
- The Expo Go live map requires internet access to load OpenFreeMap tiles.
- Google Maps in a native Android build requires the project's Google Maps API key. Expo Go's bundled Google key is not controlled by this project.
- Bluetooth group messaging and offline Bluetooth synchronization remain unimplemented.

## Suggested next milestone after outbox verification

Decide where a hosted service will run and how users will authenticate before building the cellular-access path. Continue testing with fictional demo messages until real account, storage and privacy choices are settled.
