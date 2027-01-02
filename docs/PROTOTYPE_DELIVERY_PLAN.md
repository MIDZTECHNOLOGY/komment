# Komment — Prototype and platform delivery plan

**Updated:** 28 December 2026

**Target date:** 31 January 2027

**Required platforms:** Android (Google Play), iOS (Apple App Store), and a responsive web app

**Pilot:** UNILAG Akoka

**Current workflow:** VS Code, Expo SDK 58, Expo Go, one Android phone and one PC

The goal is public delivery on all three platforms by 31 January. The project controls builds, web deployment and store submissions. Google and Apple control account eligibility and review, so public store availability cannot be guaranteed until their gates and approvals are cleared. The schedule brings submissions forward to leave review time.

## Product direction and rules

- Topic-first anonymous conversations. People can join around a conversation topic without friends or followers.
- Each account also has a private DM inbox, separate from topic group conversations. To start a DM, tap another participant’s name/avatar in a group conversation and send a first text; that message appears in the recipient’s Message requests under their anonymous user number. The recipient accepts or declines. Acceptance moves the thread into normal private chats for both people, where text, images and voice notes are supported. Blocking stops DM requests and messages from that account, while their posts remain visible in shared group conversations.
- If a conversation admin declines a join request or removes a member, that account cannot self-rejoin or send another request to that same conversation. An explicit admin add remains a separate member-management action.
- Keep the map as the home screen and expose Home/Map, DMs, Conversations and Profile in a visible floating pill-style bottom navigation. Put Create inside Conversations beside a search control at the top right; search expands to a wide field with top-topic suggestions and a Search action. Back from search returns to the Conversations list. Conversation back navigation follows the entry point: map pop-ups return to Home/Map and the Conversations list returns to Conversations. Android hardware Back follows each screen’s back behavior. Keep the Home map clear of the conversation list, “All conversations” and “Start a conversation” controls. Open on a campus-scale map that shows the 1 km radius ring.
- Internet is primary. Create, nearby discovery and direct join use a **1 km** radius; joining from farther away requires admin permission. The UNILAG map boundary is separate.
- **10 m Bluetooth is waitlisted future work.** No Bluetooth/offline group chat promise or acceptance requirement for this delivery.
- Guests can join eligible nearby PG conversations. Signing in is required to create. Non-PG/restricted topic checks are labelled simulations; do not collect real identity documents for this prototype.
- Topic and tags generate the displayed rating and audience classification. The creator is admin and can add/remove members; the next remaining member becomes admin when the current admin leaves.
- Conversation cycles last 24 hours. If no ballot has started, the app prompts 10 minutes before expiry. The admin can directly continue for 24 hours; any participant can start one Continue/Close majority ballot per cycle. The vote resolves at its 10-minute deadline; admin continuation is not a vote and starts a new cycle.
- An admin can separately schedule deletion with a 10-minute deadline. The notice stays pinned. Any participant can start a keep-open vote; a keep-open majority cancels deletion. If no keep-open majority wins by the deadline, delete the conversation and its messages/media.
- Map markers show an updating latest-message preview. Chat supports text, images, voice notes, message timestamps, latest-message scrolling, automatic pending text retry, one voice note playing at a time, quoted replies that mention the original sender, participant mentions selected from an @ picker, and admin-only @all. Unread mentions show an @ Mentioned marker in the conversation list.

## Current technical baseline and release gaps

The user confirms that **all tasks in the prior weekly test cycle have been tested and verified**. This plan treats that cycle as complete. The existing progress file does not yet contain a detailed result log for each check; add device/build and pass notes during the next record update.

The current project has:

- Expo SDK 58 Android app flow and Expo Go preview; Expo Go map uses MapLibre/OpenFreeMap. Native Android maps are configured for Google Maps when the API key is supplied.
- A local Node demo service, tested on the same Wi-Fi. It is not a hosted cellular backend.
- Android prototype now has a persistent pill-style Home/Map, DMs, Conversations and Profile navigation. Conversations has topic search and the Create action in its header. Home opens at a campus-scale map with its 1 km radius ring. The demo DM vertical slice supports requests, recipient accept/decline, and text/image/voice chat after acceptance. The demo service filters DM records to the requesting demo account ID; this is not production authentication or a security boundary.
- Netlify Free is confirmed and a Supabase Free project has been created. Neither has a production deployment yet. The current Node API and JSON-file persistence must be adapted to Netlify and durable Supabase storage before the app can use it across networks.
- Current code for map, topics, chat, images, voice, pending text, member/admin actions and conversation voting/deletion.
- The DM inbox hides empty request sections and empty-state copy; active private chats stay listed for continuity. The map attribution is collapsed behind an info control that opens the required credits and license links.
- Status-bar appearance and Android navigation-button style follow the selected app theme. Removing Android’s navigation-bar contrast scrim requires Komment’s native config to be applied in a built app; Expo Go may retain its own scrim. Verify theme changes on the phone before calling this complete.
- Simulated accounts and restricted-topic identity checks.

Before three-platform delivery, the project still needs:

- A hosted service/API reachable by mobile data, plus production configuration and a persistent-data plan. The current same-Wi-Fi service does not prove cellular continuation.
- A browser build. The project currently has no `react-dom`, `react-native-web` or `@expo/metro-runtime` dependency, no web output configuration, and its Expo Go MapLibre/WebView map needs a browser-compatible map path.
- Production authentication and server-enforced identity/authorization for DMs; the current demo uses simulated, client-supplied account IDs. Port and verify the DM flow on iOS and web, and implement the decided DM block behavior.
- iOS app configuration and build/submission setup. `app.config.js` currently has the Android package but no iOS bundle identifier; `eas.json` has development/preview profiles but no production submissions.
- Real in-app user/content reporting, user blocking, moderation handling and published contact/terms. Current profile entries are placeholders. This is a store-release blocker for a user-generated-content app.
- Store safety and account-deletion requirements are itemized in [`STORE_READINESS_CHECKLIST.md`](./STORE_READINESS_CHECKLIST.md). The DM block behavior and conversation-specific join lockout are now recorded.
- Developer-account readiness, release assets, privacy/data declarations and a test device or tester for iOS.

## Immediate gates

These are schedule-critical; check them first and record their status in this document.

**28 December status:** Google Play developer-account signup/payment is pending because funds are not currently available. Apple Developer enrollment is blocked because the project owner does not have an Apple ID. Expo and Netlify Free access are confirmed; a Supabase Free project has been created. Netlify/Supabase production deployments remain unverified. An iPhone tester is available. Do not treat either store submission path as ready until the required accounts and memberships are active.

1. Confirm access to a Google Play Console developer account and whether it is a personal account created after 13 November 2023. Those newer personal accounts need at least 12 testers opted into a closed test continuously for 14 days before production access can be requested. Recruit and start that test no later than **8 January**; start earlier if the build is ready.
2. Confirm the paid Apple Developer Program membership and App Store Connect access. Expo cloud builds/submission can be run from Windows, but Apple membership and app records/signing are still required.
3. Confirm Expo/EAS account access, Android application ID, a new iOS bundle ID, and whether an iPhone/TestFlight tester is available.
4. Use Netlify Free for the web frontend/API path and Supabase Free for durable records/media, subject to the usage caps and fit check. Keep all services at $0 for the pilot; do not enable paid upgrades or add a payment method without the owner's approval. Do not put secrets in the repo.
5. Complete the report/block/moderation and privacy requirements before store submission. Apple’s current review rules explicitly cover anonymous-chat UGC; policy review is a release gate, not an afterthought.

## Completed cycle: phone and PC prototype verification

**Status: Complete — user confirmed every task in the previous weekly cycle was tested and verified.** No rerun is required unless a later change affects the behavior.

- [x] Map, recenter, 1 km radius, nearby filter and creation boundary.
- [x] Direct join within 1 km and outside-radius admin approval/decline at the simulated distance.
- [x] Text messaging, scrolling, timestamps, alignment, deletion and pending text retry.
- [x] Image preview/send and voice recording, playback progress and one-at-a-time playback.
- [x] Guest/sign-in and topic-classification prototype flows.
- [x] Membership/admin handover and conversation lifetime/voting.
- [x] Scheduled deletion notice and keep-open vote.

## Dated delivery cycles

### Cycle 1 — Account, policy and platform foundations (28 December–3 January)

| Date | Todo | Day-end deliverable |
| --- | --- | --- |
| **Mon 28 Dec — Today** | Check Play/Apple/EAS account access and account type/date; identify the Play tester pool; confirm an iOS tester/device; confirm Netlify Free; create a Supabase Free project; identify remaining deployment blockers. | **Done:** Expo sign-in, Netlify Free and Supabase Free project confirmed; iPhone tester available; Android home navigation, conversation search/create placement and first-message DM request flow implemented; previous weekly phone/PC cycle confirmed tested; DM inbox empty-state, expanded search, map-credit control, entry-aware conversation back, Android hardware Back and theme-aware system-bar code updated. **Moved to 29 Dec:** phone/PC verification of the new DM, search/back, map-credit and theme behavior; identify prospective Play testers. **Blocked:** Play signup/payment and Apple ID/membership; recruitment and store submissions remain gated. |
| **Tue 29 Dec — Today** | **Carry-over phone/PC checks:** verify DM request appears only while pending and disappears after accept/decline; confirm active DMs persist and empty inbox has no request placeholder; verify declined/removed group members cannot rejoin; check wide search, top-topic suggestions, Search action and back-to-Conversations; verify conversation back returns to list or map according to entry point; verify Android hardware Back matches each visible back action; check map-credit info links; switch light/dark themes and record system-bar behavior in Expo Go; check the new app-styled popup alerts and confirmation buttons in both themes. **Added:** test reply quotes, participant mentions, reply-to-author tagging, admin @all, and the unread @ Mentioned marker in the conversation list. Identify prospective Play testers and record the payment/account gate. Then review the UGC/store checklist and continue report/block, moderator handling, terms and account-deletion foundations, keeping DM blocking separate from shared-group visibility. | Phone/PC verification notes for today’s UI changes, mentions and group lockout; popup appearance/behavior checked in both themes; prospective tester pool recorded; next moderation/privacy implementation slice selected. **Test steps:** [`TEST_PLAN_2026-12-29.md`](./TEST_PLAN_2026-12-29.md). **Expo Go limitation:** native navigation-bar backdrop still needs a built-app check. **Checklist:** [`STORE_READINESS_CHECKLIST.md`](./STORE_READINESS_CHECKLIST.md). |
| **Wed 30 Dec — Today** | **Done:** added SDK 58 web dependencies and Metro SPA configuration; implemented the browser map path; unified the web and Expo Go dev launch so both receive the shared sync-service URL/token; added browser CORS handling. **Next:** stop old servers, launch one shared session, then verify browser/phone status and matching conversation data. | **Build:** web export succeeds. **Runtime:** paired laptop/Expo verification is pending, including map parity and the shared emoji-reaction flow. Notes: [`WEB_BUILD_NOTES_2026-12-30.md`](./WEB_BUILD_NOTES_2026-12-30.md). |
| Thu 31 Dec | Add iOS bundle ID and EAS production profiles for Android/iOS; configure app versioning, icons, permissions and build-time environment variables. | Validated EAS config and cloud build readiness. |
| Fri 1 Jan | Bring up a Netlify staging API backed by Supabase and set a non-secret public base URL for app builds; retain fictional demo data. | Phone can reach staging API over mobile data, or a documented hosting blocker and fallback. |
| Sat 2 Jan | Web core paths are implemented and exported. The owner confirmed desktop and mobile layouts and account/tester readiness. Results are in [`WEB_DELIVERY_STATUS_2027-01-02.md`](WEB_DELIVERY_STATUS_2027-01-02.md). Store review risks and proposed work are in [`LAUNCH_POLICY_TODOS_2027-01-02.md`](LAUNCH_POLICY_TODOS_2027-01-02.md). | Local build, automated checks and owner layout confirmation complete. Apple product-fit decision and release policy implementation remain open. |
| Sun 3 Jan | Run Android, browser and (if available) iOS/TestFlight smoke checks; close the highest-severity blockers. Prepare Android closed-test build candidate. | Release gate report and build candidate ready for closed testing. |

### Cycle 2 — Web core, free backend, moderation and store test builds (4–10 January)

- **4 Jan:** Provision Netlify and Supabase Free accounts; record free-tier quotas and store secrets outside the repo. Create the database schema and storage buckets with fictional pilot data.
- **5 Jan:** Adapt the Node demo API to Netlify's server/function path and move persistent conversation/message/media state from local JSON to Supabase. Verify permissions server-side.
- **6 Jan:** Implement clearly labelled report-content/report-user actions and block/unblock flow; begin the private DM inbox/send/receive vertical slice using the accepted-request model.
- **7 Jan:** Implement moderation handling, hide/remove actions and terms/community-rules acceptance. Complete web map, preview, chat, image/voice, sign-in/create flows.
- **8 Jan:** Test the hosted service from phone on mobile data and PC on another network. Verify account/session, message delivery, media caps and failure/retry. If all are stable, upload the Android build to Play closed testing and start the required tester period.
- **9 Jan:** Upload iOS build to TestFlight if account/build is ready; complete store listing drafts, privacy/data declarations and reviewer notes.
- **10 Jan:** Cross-platform bug triage. Confirm free-tier usage is within limits, no paid upgrade/card is required, and record any release blocker.

**Cycle 2 exit:** Web core is usable; reporting/blocking exists in the app; Android closed test is active if the account gate applies; iOS build is on TestFlight or the reason is recorded.

### Cycle 3 — Cross-platform feature freeze candidate (11–17 January)

- Finish the shared web and mobile experience for map discovery, latest previews, topic chat, private DMs, topic creation, home navigation and admin actions.
- Test Android on the available phone; test iOS through TestFlight on an iPhone tester. Do not call iOS device-verified without an actual iOS device test.
- Verify moderation/report/block, terms, privacy contact, account and location disclosures, age/content rating, and store reviewer instructions.
- Verify hosted API persistence, mobile-data reachability, session behavior, pending text retry, and moderation actions across client platforms.
- Keep the Play closed test running with all required testers continuously opted in, if applicable.
- By **17 January**, identify and fix release-blocking defects; freeze the list of required features.

### Cycle 4 — Release candidate and store submission (18–24 January)

- By **19 January**, finish cross-platform regression and resolve all critical defects.
- By **20 January**, submit the iOS production build for App Review, with complete listing, review notes and credentials.
- By **21 January**, finish Android release candidate and Play listing/data disclosures.
- By **22 January**, if the 14-day Play personal-account test applies and began by 8 January, apply for production access and submit the production build as soon as the console allows. If it does not apply, submit the Android production build by this date.
- By **24 January**, deploy the web app to its production URL and verify its core flows on phone and desktop browsers.

### Cycle 5 — Review, fixes and launch (25–31 January)

- **25–27 January:** Monitor Apple/Google review, reply to questions, and submit corrections quickly. Avoid unrelated feature additions.
- **28 January:** Verify the web production build and service health; prepare final store release notes and support path.
- **29 January:** Final Android/iOS smoke test on real devices available; verify install/update, sign-in, map permission, chat and crash-free launch.
- **30 January:** Confirm both store release states, production web URL, source revision, test summary and known issues.
- **31 January:** Publish/enable the approved Android and iOS releases, confirm public store URLs, and hand over the live web app and project guide.

If a store has not approved the app by 31 January, record the submission and review state accurately. Store approval timing and account eligibility are controlled by the platforms and cannot be promised by the project. Continue resolving review feedback until approved; do not label a submitted build as publicly live.

## Release acceptance checklist

- [ ] Android app production build submitted to Google Play and public by 31 January if account eligibility and review allow.
- [ ] iOS app production build submitted to App Store Connect and public by 31 January if account eligibility and review allow.
- [ ] Responsive web app deployed to a stable URL by 31 January, with map/list discovery, latest preview, chat and agreed creation/access flows.
- [ ] Each account has a private DM inbox with send/receive behavior, available from Android, iOS and web; the chosen message-request and media rules are implemented.
- [ ] The home/map screen exposes the agreed main destinations through the visible pill-style bottom navigation based on the supplied reference.
- [ ] All three clients use the hosted API for shared conversations; mobile-data cross-network delivery is tested, or recorded as unmet.
- [ ] UGC terms/rules, report content/user, block user and a real moderation response path are implemented and tested.
- [ ] Store listings, screenshots, privacy/data declarations, accurate rating, support contact and reviewer instructions are complete.
- [ ] Android/iOS map permission, sign-in, conversation, messaging, image/voice and failure states are checked on available devices.
- [ ] The 1 km internet boundary and all previously verified prototype rules remain intact; 10 m Bluetooth is labelled future/waitlisted.
- [ ] The handoff contains source revision, web URL, store URLs/status, setup steps, test results and known limitations.

## Risks that can move the date

- **Google Play personal-account test gate:** if the account is a newer personal account, the 12 opted-in testers must remain opted in continuously for 14 days. Google says production-access review usually takes seven days or less but can take longer. A late start or insufficient engagement can push public production beyond 31 January.
- **Apple review and anonymous UGC:** Apple’s review guidelines apply UGC safeguards to anonymous-chat experiences and say apps primarily used for random or anonymous chat may be removed. Komment must be represented accurately as topic-first local conversation, with effective filtering, reporting, blocking and published contact information. That product-policy risk needs an early review; safeguards do not guarantee approval.
- **Review timing:** Apple says most submissions are reviewed within 48 hours, but complex or incomplete submissions can take longer. Store approval dates remain external dependencies.
- **Developer accounts and signing:** paid Apple membership, Play Console access, app records and EAS credentials must be available in the first cycle.
- **Hosted service:** local same-Wi-Fi demo sync is not cellular-ready. Netlify and Supabase Free are selected, but deployment, security rules and persistence migration remain open.
- **Free-tier limits:** Netlify Free uses monthly credits and may pause workloads at the limit; Supabase Free has finite database/storage/egress quotas and can pause low-activity projects after seven days. Use a small fictional demo dataset, watch usage, and do not promise production uptime.
- **Web parity:** this repository currently lacks web-specific dependencies/configuration and a web map path. The browser MVP must be proven before the final week.
- **DM scope:** an Android demo vertical slice and persistent home navigation are now implemented. Cross-platform porting, production authentication and the DM block control remain to be completed.
- **iOS testing:** the available Android phone does not validate iOS behavior. Secure an iPhone/TestFlight tester or keep that limitation visible.

## Official release references

- [Expo web development](https://docs.expo.dev/workflow/web/) and [web deployment](https://docs.expo.dev/deploy/web/)
- [Netlify Functions](https://docs.netlify.com/build/functions/overview/) and [Netlify server](https://docs.netlify.com/build/server/)
- [Supabase pricing and free quotas](https://supabase.com/pricing) and [free-project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Expo Android submission](https://docs.expo.dev/submit/android/) and [Expo iOS submission](https://docs.expo.dev/submit/ios/)
- [Google Play testing requirements for newer personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Google Play UGC moderation guidance](https://support.google.com/googleplay/android-developer/answer/12923286)
- [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) and [App Review status/timing](https://developer.apple.com/help/app-review/after-submitting-for-review/review-status/)
