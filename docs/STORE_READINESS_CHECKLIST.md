# Komment — App Store and UGC readiness

**Status checked:** 28 December 2026

**Purpose:** Track required product, moderation and privacy work before submitting Komment to Google Play and Apple App Store.

## Current project findings

- Komment supports anonymous, user-generated group conversation. Store review requires real safety controls; topic-first design does not remove that requirement.
- The owner has added private one-to-one DMs as a required feature alongside group conversations. The Android demo now has a request inbox and accepted text/image/voice chat. It uses simulated, client-supplied account IDs and is not production authentication; real server-enforced identity and authorization are still required before real private messages.
- A declined outside-radius join request or admin removal locks that account out of that conversation: the account cannot self-rejoin or submit another request. An explicit admin add is a separate override.
- `src/SettingsScreens.js` exposes **Blocked users** and **Report history**, but the detail screen is currently placeholder content and stores no real reports.
- No message/conversation report path, functional user-block action, moderation queue, community-rules acceptance, account-deletion flow or published support/privacy page was found in the current app/repository.
- Account and identity verification are simulations. Do not represent them as real verification or collect real identity documents in this pilot.
- The account-deletion requirements below apply if a person can create an app account, even if some app features remain available to guests.

## Required release work

### 1. Terms and community rules

- [ ] Write plain-language terms and community rules for topic creation, messages, images and voice notes.
- [ ] Define prohibited content and behavior, including harassment, threats, sexual content involving minors, personal-location exposure and impersonation.
- [ ] Ask users to accept the rules before creating or uploading user-generated content; preserve the acceptance version/time.
- [ ] Link the rules in account creation, conversation creation, profile/settings and the public web site.

### 2. Reporting and blocking

- [ ] Add clearly labelled **Report message/content**, **Report conversation** and **Report user** actions where the relevant content/member is visible.
- [ ] Persist each report on the hosted service with target, reason, reporter, time and status. Do not store report records only on the phone.
- [ ] Add a functional **Block user** action keyed by the stable private account ID, not the temporary numbered display name.
- [x] Blocking stops that person's DM requests and messages; their posts remain visible in shared group conversations.
- [ ] Keep the DM block action distinct from an admin removing a member from a group conversation.
- [ ] Show a confirmation and a way to unblock from Profile → Blocked users.

### 3. Moderation and contact

- [ ] Provide a private moderator view/queue for reports with status, evidence reference, action and timestamp.
- [ ] Let a moderator remove violating content and suspend/remove accounts or conversation access; record the action.
- [ ] Set a human review process and response target for reports. The current volunteer owner can be the initial pilot moderator if they explicitly accept this role.
- [ ] Publish a working support/moderation email or contact form in the app and store listing.
- [ ] Add an appeal/contact route for people affected by a moderation action.

### 4. Account and data deletion

- [ ] Add a discoverable in-app **Delete account** action.
- [ ] Publish a working web page where a person can request deletion from outside the app; add that URL to Play Console.
- [ ] Delete associated account data and user-generated content on a completed request, including messages, images, voice files and identifiable metadata, except data that must be retained for a documented legal/security reason.
- [ ] Document deletion timing and any retention exception in the privacy policy and confirm it agrees with the conversation-close retention rule.

### 5. Privacy and store declarations

- [ ] Publish a non-PDF, publicly reachable privacy policy and link it inside each client and in the store listing.
- [ ] Inventory account/auth data, approximate and precise location, age/eligibility fields, messages, images, voice recordings, reports, and service logs.
- [ ] State purpose, sharing, retention and deletion for each data category. Make location and microphone use user-initiated and explain the relevant screen prompt.
- [ ] Complete Google Play Data safety/data-deletion answers and Apple privacy disclosures accurately; set content/age ratings consistent with actual pilot topics and moderation.
- [ ] Supply reviewer instructions and working test credentials, without real private identity documents.

## Product decision still needed

The project now has private DMs as well as group conversations. **Decisions recorded:** start a DM by tapping another participant’s name/avatar in a group chat and sending a first text; that text appears in the recipient’s Message requests under an anonymous user number; the recipient accepts or declines; accepted DMs support the same text, image and voice-note types as topic chat; blocking stops DM requests/messages but does not hide group posts; declining a group join request or removing a group member prevents that account from self-rejoining or requesting access to that conversation again. Demo identities are simulated; production authentication and authorization are required before real private messages.

## Official policy references

- [Apple App Review Guidelines — User-Generated Content](https://developer.apple.com/app-store/review/guidelines/)
- [Google Play UGC moderation guidance](https://support.google.com/googleplay/android-developer/answer/12923286)
- [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111)
- [Apple account deletion guidance](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion)
