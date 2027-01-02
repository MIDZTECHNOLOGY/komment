# Privacy disclosures · pilot draft · January 2, 2027

This inventory reflects the current Komment prototype code. It is a working source for in-app and website disclosures, not a completed legal review or a ready-to-submit store declaration. Verify the final binaries, SDKs, map provider configuration, Netlify settings, Supabase project settings, and retention behavior before release.

## Current data inventory

| Data | When and why it is used | Where it goes / who can see it | Current deletion and retention behavior |
| --- | --- | --- | --- |
| Demo account ID or guest-session ID | Associates a demo sign-in or guest activity with app content. | Device storage and shared pilot state. Participant numbering hides IDs from normal group views; the service and moderator tools still use them. | Account deletion removes active state linked to the ID. Guest deletion rotates the local guest ID. Production identity records do not exist in this prototype. |
| Sign-in form email/phone and password | Fields are shown to demonstrate a future sign-in flow. | Kept in temporary screen state; the current app callback ignores them, so they are not sent to or saved by the app/service. Test with sample details only. | Cleared when the screen unmounts; not part of pilot account state. |
| Date of birth and age-eligibility result | Entry gate checks whether the person is 18 or older before app access. | The date is processed only on-device and discarded. A binary eligible/blocked result is saved in browser local storage or the app document directory; it is not sent to the service. | Account/guest deletion clears the local result. This self-reported demo gate is not production age verification. |
| Profile visibility and profile photo | Shows a selected photo and profile according to private/public settings and accepted-DM behavior. | Profile photo is uploaded to service storage; profile details/visibility live in shared state. Public or accepted-DM profiles can be shown to other users. | Account deletion clears the profile reference and orphaned uploaded photo. Storage-provider backups/logs need confirmation. |
| Topic, tags and selected conversation coordinates | Creates and displays local conversations on the map. | Shared state; visible to people who can access the conversation and to moderators with service access. Map providers may receive map viewport/coordinate requests. | Removed with content or account deletion; no fixed retention period is configured. |
| Current device location | Foreground location is requested for location-dependent features. The client sends coordinates only with conversation create, join request and join/access-check actions. | Sent to the Komment service for the relevant action. A join request persists the requester's latitude/longitude and simulated age in shared state for admin review. | Join-request coordinates are removed when the request/topic/account record is removed. No independent location history is maintained by app state. Provider request logs and backups remain subject to provider configuration. |
| Text messages, replies, reactions and DMs | Runs group discussion, private requests, accepted chats, and message display. | Shared state; group content is available to allowed participants, private content to the requester/recipient pair. Reports may expose selected context to moderators. | Message or account deletion removes active content. Offline copies in other users' local caches may remain until sync or local cache removal. |
| Images and voice notes | User-initiated upload, sharing and playback. | Uploaded media is stored in a private Supabase Storage bucket via the hosted service and shared with conversation participants. The demo does not automatically screen image or voice content. | Active references are removed during deletion; orphaned objects are cleaned up. Backup expiry is not configured or verified. |
| Reports and appeals | Documents safety reports, evidence context, review outcomes and posting-restriction appeals. | Shared state; reporter history is returned to the reporter, and the moderation queue is returned to the pilot moderator or authorized staff. | Account deletion removes account-linked report and appeal records from active state. No retention exception is configured. |
| Blocks and read positions | Applies private-contact/block behavior and unread-state UI. | Shared state for blocks and read markers; local storage also keeps a sync copy. | Deleted from active state with the account. Cached copies on an offline device can remain until cleared or synced. |
| Service/network diagnostics | Required to serve API, database, media and map requests and protect service operation. | Netlify, Supabase, Google Maps on Android, or OpenFreeMap/OpenMapTiles/OpenStreetMap on web may process network requests and technical logs under their policies. | Exact provider log and backup periods are not configured in this project; confirm provider account settings and applicable terms before launch. |

## Current safeguards and limits

- The demo sign-in contact/password fields are not transmitted or saved; the app uses fixed fictional account IDs and a simulated code flow.
- Foreground location is used for user-requested map and access features. The client no longer sends it with unrelated sync actions.
- Microphone access is user-initiated when recording. Image selection/upload is user-initiated.
- The web map uses MapLibre/OpenFreeMap style tiles, OpenMapTiles, and OpenStreetMap data unless Google Maps JS is configured. Android uses Google Maps.
- Hosted app/API and media requests use HTTPS; Supabase media is held in a private bucket and served using signed links. Local development can use HTTP. The shared sync token is shipped in preview client configuration, so it is not production authentication. No end-to-end encryption is implemented.
- No in-app advertising or ad-targeting profile is implemented. Confirm third-party SDK behavior in final platform builds before answering store forms.
- The adult pilot asks for date of birth on-device, computes whether the person is 18+, discards the entered date, and stores only an eligibility result locally. It does not send the birth date to the service. This is a self-reported demo gate, not production age verification; Google Play age-blocking tools and server enforcement are not integrated, and store audience/rating declarations still need final confirmation.

## Store declaration preparation

These are **candidate categories for review**, not completed answers:

- **Google Play Data safety:** user IDs; messages/user-generated content; photos and videos; audio files; precise location; and any additional data observed from the final SDK/provider review. Confirm purpose, collection/sharing definitions, encryption in transit, deletion and provider handling in Play Console.
- **Apple App Privacy:** user ID, precise location, user-generated content including messages/photos/audio, and any technical data collected by SDKs or providers. Decide whether each is linked to the user and whether any provider processing qualifies as tracking based on actual contracts and configuration. The pilot does not intentionally use advertising tracking.
- Do not declare login contact information as collected by the app based only on the demo UI fields: the current prototype does not send or save those values. Reassess when production auth is added.

## Required before launch

1. Replace `privacy-demo@example.com` with a monitored privacy contact and supply the actual developer/company legal name.
2. Confirm the exact Netlify, Supabase, map provider, SDK, database, storage and backup/log configuration, including regions and retention periods.
3. Decide and implement exact retention and backup expiry, including offline cache handling and any lawful safety-record exception; make the policy match the implementation.
4. Deploy `/privacy`, verify that it is public, HTTPS, globally reachable without login, non-PDF, and linked in both clients and store listings.
5. Review native and web permission behavior and final third-party SDK data collection; complete Apple App Privacy and Google Play Data safety forms from the shipped builds.

## References

- [Apple App Review Guidelines, including privacy policy requirements](https://developer.apple.com/app-store/review/guidelines/)
- [Apple App Privacy details](https://developer.apple.com/app-store/app-privacy-details/)
- [Google Play User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311)
- [Google Play Data safety form](https://support.google.com/googleplay/android-developer/answer/10787469)
- [Netlify Privacy Policy](https://www.netlify.com/privacy/)
- [Supabase Privacy Policy](https://supabase.com/privacy)
- [Google Privacy Policy](https://policies.google.com/privacy)
- [OpenStreetMap Foundation Privacy Policy](https://osmfoundation.org/wiki/Privacy_Policy)
