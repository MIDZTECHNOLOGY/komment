# komment prototype progress

**Updated:** 28 December 2026

## Completed today

- Replaced Expo Go's fixed campus drawing with a live, zoomable OpenFreeMap map using MapLibre in Expo's WebView.
- Kept the conversation comment markers, tappable location selection, user location dot and 1 km radius on the live map for internet mode.
- Kept Google Maps for native builds, with the Android API key passed from `GOOGLE_MAPS_ANDROID_API_KEY` in `app.config.js`.
- Android JavaScript bundle compiled after the live map integration.
- Changed guest map visibility to show all public PG topics across the map; the nearby control filters to 1 km.
- Changed voice recording to pause/resume from the mic control and finish/send from the composer send button.
- Added image-only attachment selection, chat display, and demo sync upload.
- Phone check completed: image selection opens a preview without cropping; crop and rotate are explicit actions, and sent images appear in chat.
- Phone check completed: recording timer and waveform appear while recording; pause, resume and send work, and only one voice note plays at a time.
- Earlier phone check completed: conversation markers appeared across the map, and the nearby control filtered to 10 m. Recheck the updated 1 km radius.
- Fixed the Expo Go audio-player cleanup error.
- Added a local demo sync service for shared conversations and text messages.
- Added a command-line demo participant so one phone can exchange messages with the computer.
- Added shared voice-note upload and playback in demo sync mode.
- The developer reports that phone-to-terminal text and voice-note exchange both worked.
- Added a phone-local text outbox. Messages should stay visible as pending while the service is unavailable and retry when it returns.
- Phone check completed: an offline text stayed pending, delivered after the service came back, and the outbox state was checked after restarting the app.
- Changed unsent text to show a small pending clock and retry automatically when the service becomes reachable.
- Removed manual Retry/Discard prompts and Outbox shortcuts from the conversation flow.
- Added per-conversation last-read restoration saved on the phone; the keyboard resizes the chat and moves the latest message into view.
- Phone verified: incoming voice notes automatically scroll into view while the conversation is open.
- Phone check completed: the composer stays above the keyboard, sent timestamps render, and member/admin long-press deletion permissions work.
- Design handoff confirmed: all planned screens and the palette are approved.
- UNILAG pilot sample topics approved: Campus shuttle updates, Study group and exam prep, and UNILAG student events.
- Pilot area confirmed: UNILAG Akoka main campus. The exact mapped campus polygon still needs an authoritative source check.
- Internet access radius updated: create, discover and join directly within 1 km; joining farther away requires admin permission. The 10 m target is reserved for future Bluetooth mode. The campus map area is separate.
- Added outside-radius join requests. The requester stays out of the conversation until the admin approves; only the admin's open conversation displays a review sheet with the requester's demo age, coordinates and distance. Admin can allow or decline, and the PC peer waits for the decision.
- Phone + PC check completed for the earlier 10 m rule: the admin saw age/location and declined a request; the admin also approved a request and Account B sent a message. Repeat these checks with the new 1 km internet boundary (PC peer is now simulated 1.2 km away).
- Phone + PC check completed: Account B joined directly from the simulated campus position with no admin request. The direct-join radius is now 1 km.
- Updated creation, nearby discovery and direct internet joining to a 1 km radius. Added a location-picker recenter button and visible radius ring. Reserved the approximate 10 m radius for future Bluetooth mode.
- Reset the persisted boundary demo so Account B is unjoined. The PC peer now refuses to claim an outside-radius test when Account B is already a member; `/leave` resets membership without blocking a later request.
- Automated checks include direct internet join within 1 km, outside-radius requests at 1.2 km, admin approval and decline, and the 1 km creation limit. Re-run the suite after this update.
- Expo Android bundle exported successfully after the join-request UI changes.
- January pilot verification decision confirmed: restricted-topic checks remain clearly labelled simulations; no real ID documents are collected. A real provider is deferred until after the pilot.
- Message-retention policy decided: delete messages and associated media when a conversation closes or expires. Implementation and verification remain to do.
- Current test setup confirmed: one Android phone and the PC demo participant. Three-phone Bluetooth and hosted cross-network tests need additional resources.
- New incoming messages and updates to the latest message automatically scroll into view while the conversation is open.
- Added a delayed layout-aware scroll after a send so the newest message is brought into view after the message row renders.
- Gave voice-note bubbles full message width and scrolled to the latest message after voice upload completes.
- Aligned the current participant's bubbles right and group messages left, with outgoing/incoming bubble colors.
- Added long-press message deletion for the author and admin, with server-side permission checks.
- Added a sent-time label to each chat message and adjusted Android keyboard avoidance.
- Android JavaScript bundle compiled after the outbox changes.
- Updated the PC demo peer to show Account B's simulated distance and membership state, rename the legacy boundary test in the peer list, and provide a `/leave` reset prompt when Account B is already a member.
- Added `docs/DEMO_TEST_GUIDE.md` with the one-phone-plus-PC test sequence for radius, map, auth, join approval, chat, media, retry, membership, voting and profile flows. It distinguishes simulations and Bluetooth work that this setup cannot verify.
- Added a demo-service migration that renames the persisted “10 m boundary test” conversation and updates its instruction to the 1 km internet boundary without changing its messages or members.
- Added admin-scheduled conversation deletion with a 10-minute deadline, member in-app notification, and a separate keep-open vote ending at that deadline. A keep majority cancels deletion; otherwise the topic and unshared media are purged.
- Added PC peer `/vote keep` and `/vote delete` commands for one-phone-plus-PC deletion-vote checks.
- Pinned the deletion notice and active keep-open voting panel above the chat message list; vote controls now work without navigating away from the conversation.

## 28 December verification update

- The project owner confirmed all tasks in the weekly phone-and-PC test cycle were tested and verified, including the updated 1 km boundary and outside-radius join flow. Treat the previous radius-verification items as complete. Detailed per-test evidence was not supplied in this note; add device/build and result details during the next release-test record.
- Ran the complete automated test suite after the DM/navigation and conversation-specific lockout changes: **29 passed, 0 failed**. Added regression assertions for declined requests, admin removals, DM acceptance, and DM privacy filtering. Android bundle export succeeds. Phone-and-PC UI checks of the new DM flow and group lockout remain outstanding.
- Added a segmented bottom navigation bar to Home/Map, DMs, Conversations and Profile. The Android demo DM flow starts by tapping another participant in a group conversation and sending a first text; the recipient sees it in Message requests and can accept or decline. Accepted threads support text/image/voice chat, and the demo service filters DM snapshots by participant demo ID.
- Adjusted navigation to Home/Map, DMs, Conversations and Profile; moved Create into the Conversations header beside an expanding topic search field. Removed the map's conversation-list button and bottom conversation/create controls. Widened the initial map view and kept the 1 km radius ring visible.
- Updated the DM inbox to hide empty message-request headings, handled requests and empty-state copy while retaining accepted private chats.
- Expanded topic search into a wide field with top-conversation suggestions, a Search action and a back action that returns to the Conversations list. Group-conversation back navigation now remembers whether the conversation opened from the map or Conversations list; Android hardware Back follows the current screen’s visible back behavior.
- Replaced the map’s always-visible attribution strip with a compact info control that opens OpenFreeMap/OpenMapTiles/OpenStreetMap credits and the OSM license link.
- Made the status-bar color/style and Android navigation-button style follow the app theme. Expo Go may retain Android’s system contrast backdrop; verify both themes on the phone and confirm the backdrop behavior in a native build before marking system-bar blending complete.
- **Moved to 29 December:** phone/PC verification of DM request visibility and group lockout, plus checks of expanded search, entry-aware/hardware Back, map-credit access, light/dark system-bar appearance, and the new app-styled popup alerts in both themes. A step-by-step plan and result table are in [`TEST_PLAN_2026-12-29.md`](docs/TEST_PLAN_2026-12-29.md). The Play tester pool still needs to be identified; Play signup/payment and Apple ID remain external blockers.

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
