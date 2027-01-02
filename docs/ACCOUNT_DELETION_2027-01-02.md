# Account deletion · January 2, 2027

## Pilot behavior

- **In app:** Settings → Account deletion. A signed-in demo account can confirm permanent deletion. Guest sessions have a separate **Delete guest data** action, after which the sync client rotates to a fresh guest ID.
- **Confirmation:** Two confirmation prompts explain the active-state data removal and that the action cannot be undone.
- **Public route:** `/account-deletion` describes the in-app path and offers a direct email request for people who cannot access the app.
- **Contact:** `account-deletion-demo@example.com` is a visibly labeled, unmonitored placeholder. It is not a usable deletion-request service and must be replaced with a monitored contact before store submission.
- **Pilot service behavior:** The shared demo state removes the account’s profile and profile-photo reference, authored group messages, DM conversations, group membership, join requests, reactions, mentions, blocks, read markers, rules acceptance, restrictions, and account-linked reports and appeals. The sync outbox and actor-matched cached snapshot are cleared. Local and hosted media cleanup removes unreferenced message media and profile photos.
- **Identity limitation:** The pilot uses a fixed set of simulated signed-in identities. Deleting their data does not remove a production identity record; production authentication and identity deletion are still required.

## Retention and processing disclosures

The pilot has no configured legal-retention exception, external-request processing window, or backup-expiry schedule. The current in-app demo action is synchronous for the active pilot state. Before release, the owner must decide and publish any data that must be retained, the reason, retention duration, external-request handling time, and backup expiry. Those disclosures must match actual server and storage behavior. Do not claim completed deletion of backups until the storage lifecycle is configured and verified.

## Release actions remaining

1. Replace the placeholder with a monitored account-deletion email or request form and verify that requests reach the responsible staff.
2. Add the direct public page URL to Play Console and keep it available without requiring app installation or sign-in.
3. Replace demo identities with a production account lifecycle and delete associated data from all processors and storage.
4. Set and publish request timing, retention exceptions, and backup expiry; align the privacy policy and conversation-close retention.
5. Complete Apple privacy and Google Play Data safety/data-deletion declarations against the shipped behavior.

## Policy references

- [Apple App Review Guideline 5.1.1(v) account deletion](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion)
- [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111)
