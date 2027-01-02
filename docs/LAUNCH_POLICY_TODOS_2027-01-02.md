# Launch policy review and mitigations — 2 January 2027

This is a working review checklist for the January 31 Android, iOS, and web target. The items below reduce identifiable review risk; they cannot guarantee approval. Keep store descriptions and review notes accurate. Do not hide or misrepresent features to get through review.

## Owner decision, January 2

Keep the topic-first anonymous chat design and seek Apple’s guidance on Guideline 1.2. The owner selected option 1. Apple guidance is informational and cannot preapprove the app. Keep iOS review risk open until the actual review outcome. The request draft is in [Apple review guidance request](APPLE_REVIEW_GUIDANCE_DRAFT_2027-01-02.md).

The detailed findings and completed wording changes are in the [store guideline assessment](STORE_GUIDELINE_ASSESSMENT_2027-01-02.md).

## January 2 work, in order

1. **Confirm the actual release scope and account gates.** The owner confirmed account and tester readiness on January 2. Record the Play Console account type, applicable testing gate, tester start date, Apple membership and iPhone/TestFlight details when available. A completed closed-test period or store approval has not been confirmed.
2. **Seek Apple’s guidance on the UGC classification risk.** The owner chose to retain topic-first anonymous chat. Use the guidance request draft to request an App Review appointment if available. Record feedback and revisit the launch forecast. Apple guidance cannot guarantee approval, so keep the January 31 iOS date at risk until review.
3. **Finish production UGC safety operations.** **Pilot implementation is complete locally:** rules acceptance, report message/conversation/user, hosted report and appeal state, pilot moderator queue/actions, demo support contacts, user blocking, and a limited text filter. Remaining before public launch: replace demo contacts and reviewer identities, enable/verify secure moderator access, establish staffed escalation and response targets, publish complete rules/support information, and verify moderation behavior with real accounts. Image, voice, and profile-photo scanning is explicitly deferred until after the pilot.
4. **Harden pilot user blocking for production.** **Pilot implementation is complete locally:** blocks stop DM contact and hide the blocked user’s group messages for the blocker. Other participants continue to see those messages unless a moderator removes them. Remaining: migrate demo actor IDs to production-authenticated stable IDs, test both sides of block/unblock with real accounts, and keep the action distinct from group-admin removal.
5. **Finish account deletion for public release.** **Pilot implementation is complete locally:** settings deletion removes the pilot account and associated active-state data, while `/account-deletion` provides an external request route. The email is an unmonitored demo placeholder. Remaining: configure and test a monitored contact, implement deletion against production identity/data systems, publish processing time and retention exceptions, and verify backup expiry.
6. **Finalize privacy, location, microphone, and age disclosures.** **Pilot implementation is complete locally:** in-app disclosures, public `/privacy` route, source data inventory, demo privacy contact, per-action location transmission, and a self-reported local 18+ gate that discards the date of birth. Remaining: deploy and link the public page, replace placeholder contact/developer identity, verify provider/SDK/log/backup behavior, set retention, complete Play Data safety and Apple privacy details against final builds, integrate Google Play age-restricted functionality tools and server-side age enforcement, and finalize the audience/age rating. See [`PRIVACY_DISCLOSURE_PILOT_DRAFT_2027-01-02.md`](./PRIVACY_DISCLOSURE_PILOT_DRAFT_2027-01-02.md). Keep foreground location and microphone requests tied to user actions and avoid background location unless necessary and documented.
7. **Prepare reviewer access and truthful listings.** Provide a stable reviewer account/instructions that reach map, chat, DM request/acceptance, report/block, and deletion flows without requiring unavailable personal credentials. Make screenshots, feature descriptions, permissions, contact details, privacy links, and content ratings match the shipped build. Clearly label simulated identity checks and demo-only behavior; do not collect real identity documents in the pilot.
8. **Publish a decision and launch-gap report.** Rank each issue P0/P1, assign the implementation date/owner, note any policy question that needs an external answer, and update the January 31 forecast. If an Apple-fit decision remains unresolved, track Android/web and iOS as separate launch gates.

## Initial risk register and mitigation

| Risk | Current evidence | Tomorrow’s solution / workaround | Priority |
| --- | --- | --- | --- |
| Apple may classify the core experience as anonymous chat | Numbered identity and anonymous topic chat are current product behavior; Apple Guideline 1.2 includes anonymous-chat services in its removal warning. | Owner chose to keep topic-first anonymous chat and seek guidance. Use the draft and record feedback. Treat iOS approval and the date as uncertain until review. | P0 review risk |
| UGC protection operations are not production-ready | Pilot rules acceptance, reports, block actions, moderator queue, appeals, and text filtering are implemented; contacts/reviewer identities are demo values, targets are dummy, and media is not screened. | Replace placeholders, verify secure staff access and real-account flows, establish staffed escalation, and add server-side media screening after the pilot. | P0 |
| User blocking needs production identity verification | Pilot blocks prevent DM contact and hide posts for the blocker, using demo actor IDs. | Migrate to production-authenticated stable IDs and verify both sides of block/unblock. | P0 |
| Account deletion needs production operations | In-app pilot deletion and the direct web request page exist; the public contact is unmonitored and deletion has no production identity provider to revoke. | Configure a monitored contact, implement production deletion, publish timing/retention, and test end to end. | P0 |
| Privacy declarations could mismatch implementation | A pilot data inventory and `/privacy` route exist; simulated auth, providers, backups, and final media behavior need a production check. | Verify actual collection/sharing and retention, then align policy, permission prompts, Play Data safety, and Apple privacy answers. | P0 |
| Location/mic permissions appear excessive or unexplained | Map and voice features use sensitive permissions. | Keep access user-initiated and foreground-only where possible; add clear purpose text and test deny/retry paths. | P1 |
| Reviewer cannot reach gated features | Production auth/reviewer instructions are not finalized. | Supply stable test credentials and exact steps; ensure review can inspect safety and account deletion without private real-user data. | P1 |
| Android production access is delayed | Personal-account closed testing may require 12 continuously opted-in testers for 14 days. | Confirm account category and gate in Play Console; recruit testers and start the clock as early as possible if it applies. | P0 schedule |
| Audience/content rating and age enforcement are unfinished | The pilot has a local self-reported 18+ gate; it does not provide production age assurance or Google Play age-restricted functionality controls. | Decide intended audience, review actual content and safeguards, integrate required Play age tools/server enforcement, and align store rating/audience declarations. | P1 |

## Official references

- [Apple App Review Guidelines, including section 1.2 UGC](https://developer.apple.com/app-store/review/guidelines/)
- [Request an App Review appointment](https://developer.apple.com/help/app-review/before-submitting-for-review/app-review-appointment/)
- [Apple account deletion guidance](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion)
- [Google Play UGC moderation requirements](https://support.google.com/googleplay/android-developer/answer/12923286)
- [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111)
- [Google Play closed testing requirements for newer personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
