# Komment — App Store and UGC readiness

**Status checked:** 2 January 2027

**Purpose:** Track required product, moderation and privacy work before submitting Komment to Google Play and Apple App Store.

## Current project findings

- Komment supports anonymous, user-generated group conversation. Store review requires real safety controls; topic-first design does not remove that requirement.
- The owner has added private one-to-one DMs as a required feature alongside group conversations. The Android demo now has a request inbox and accepted text/image/voice chat. It uses simulated, client-supplied account IDs and is not production authentication; real server-enforced identity and authorization are still required before real private messages.
- A declined outside-radius join request or admin removal locks that account out of that conversation: the account cannot self-rejoin or submit another request. An explicit admin add is a separate override.
- The pilot now includes versioned community-rules acceptance, report actions for messages/conversations/users, hosted report and appeal state, a moderator queue, user blocking, and an in-app blocked-user list. These are demo/pilot controls, not proof of production moderation coverage.
- Blocking is per account: it prevents direct-message contact and hides the blocked person’s group messages for the blocker. It does not remove the person or their messages for other group members; moderator content removal is a separate action.
- Account deletion and public `/account-deletion` and `/privacy` routes are implemented. Safety, child-safety, deletion, and privacy contacts still use visibly labelled demo placeholders. Production authentication, reviewer staffing, retention policy, and final store disclosures are not complete.
- Text filtering is a limited pilot ruleset. Image, voice, and profile-photo content are not screened; automated server-side media screening remains deferred until after the pilot.
- Account and identity verification are simulations. Do not represent them as real verification or collect real identity documents in this pilot.
- The account-deletion requirements below apply if a person can create an app account, even if some app features remain available to guests.

## Required release work

### 1. Terms and community rules

- [x] Add pilot community rules and versioned acceptance before users create or upload content.
- [ ] Publish and legally review complete terms and community rules for topic creation, messages, images and voice notes.
- [ ] Define prohibited content and behavior, including harassment, threats, sexual content involving minors, personal-location exposure and impersonation.
- [x] Ask users to accept the pilot rules before creating or uploading user-generated content; preserve the accepted version/time in shared pilot state.
- [ ] Publish the rules on the public web site and link them from account creation, conversation creation, profile/settings and store listings.

### 2. Reporting and blocking

- [x] Add clearly labelled **Report message/content**, **Report conversation** and **Report user** actions where the relevant content/member is visible.
- [x] Persist pilot reports on the hosted service with target, reason, reporter, time and status.
- [x] Add pilot **Block user** controls keyed by account ID rather than the public numbered label.
- [x] Blocking stops that person's DM requests/messages and hides their group posts from the blocker; other group members still see those posts unless a moderator removes them.
- [x] Keep user blocking distinct from an admin removing a member from a group conversation.
- [x] Show a block confirmation and provide unblock controls in Settings → Blocked users.
- [ ] Replace demo identity with production-authenticated stable account IDs and verify both sides of block/unblock with real accounts.

### 3. Moderation and contact

- [x] Add a pilot moderator view/queue for reports with status, content context, action and timestamp.
- [x] Let pilot moderators remove violating content or restrict an account and record the action; support appeals and restore/restriction decisions.
- [x] Add clearly labelled demo representatives and dummy response targets for pilot walkthroughs.
- [ ] Replace demo contacts and representatives, activate individual secure staff credentials, and approve a staffed review process and response targets before launch.
- [ ] Publish monitored support/moderation contact details in the app and store listing.
- [x] Add an in-app appeal route for people affected by a posting restriction.

### 4. Account and data deletion

- [x] Add a discoverable in-app deletion action for signed-in pilot accounts and guest-session data under Settings → Account deletion.
- [x] Implement the public `/account-deletion` request page; its demo email is visibly unmonitored. Configure and test a monitored contact and then add the direct page URL to Play Console.
- [x] The pilot action removes account-linked profile data, authored messages, DMs, memberships, join requests, reactions, blocks, read markers, reports and appeals from active state; local and hosted services remove orphaned uploaded media.
- [ ] Replace simulated demo identities with production account deletion, set and publish external-request processing time, document retention exceptions and backup expiry, and align the policy with conversation-close retention before submission.

### 5. Privacy and store declarations

- [x] Add the non-PDF `/privacy` page and in-app privacy disclosures. Deploy the page, replace its demo privacy contact and missing developer identity, and link the live URL inside each client and in both store listings.
- [x] Inventory pilot account/session IDs, profile photos/visibility, precise location in join requests and conversation points, simulated age/eligibility, messages, images, voice recordings, reports, appeals, blocks, read markers, and service-provider request logs.
- [x] The in-app and web pilot notice states purposes, recipients/providers, user controls and the currently unset retention policy. Confirm provider/backup retention and a real retention schedule before treating the policy as final.
- [ ] Make location and microphone use match the user-initiated disclosures on each final build and verify third-party SDK/provider behavior.
- [ ] Complete Google Play Data safety/data-deletion answers and Apple privacy disclosures accurately; set content/age ratings consistent with actual pilot topics and moderation.
- [x] Add an 18+ pilot entry gate that discards the entered birth date and stores only the local eligibility result; label simulated restricted-topic eligibility honestly.
- [ ] Before release, integrate Google Play age-restricted functionality tools and server-side enforcement so minors and unknown-age sessions cannot use anonymous chat; complete the Play target audience/IARC and Apple age-rating questionnaires against final shipped features.
- [ ] Supply reviewer instructions and working test credentials, without real private identity documents.

## Product decision still needed

The project now has private DMs as well as group conversations. **Decisions recorded:** start a DM by tapping another participant’s name/avatar in a group chat and sending a first text; that text appears in the recipient’s Message requests under an anonymous user number; the recipient accepts or declines; accepted DMs support the same text, image and voice-note types as topic chat; blocking stops DM requests/messages but does not hide group posts; declining a group join request or removing a group member prevents that account from self-rejoining or requesting access to that conversation again. Demo identities are simulated; production authentication and authorization are required before real private messages.

## Official policy references

- [Apple App Review Guidelines — User-Generated Content](https://developer.apple.com/app-store/review/guidelines/)
- [Google Play UGC moderation guidance](https://support.google.com/googleplay/android-developer/answer/12923286)
- [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111)
- [Apple account deletion guidance](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion)
