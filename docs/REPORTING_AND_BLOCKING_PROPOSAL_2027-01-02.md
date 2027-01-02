# Reporting and blocking implementation record

This work covers the Android, iOS and web experiences. It preserves numbered group identities and the current DM request flow. On January 2, the owner approved showing “Message hidden” for a blocked person’s posts in shared groups.

## Store requirements

- Apple Guideline 1.2 calls for filtering objectionable material, reporting with timely responses, blocking abusive users and published contact information.
- Google Play requires acceptance of terms or user policy before creating or uploading user content, ongoing moderation, in-app reporting of content and users for public UGC, and user blocking for one-to-one interactions. Public UGC also needs blocking.
- Google Play’s Child Safety Standards apply to anonymous/random chat and Social or Dating categories. Publish standards against child sexual abuse and exploitation, provide an in-app feedback channel, designate a child safety contact, and establish the required handling and legal reporting process.

## Proposed experience

1. **Rules before participation.** Show community rules before a guest or member first participates in UGC. Include harassment, threats, exploitation, impersonation and sharing someone’s private location. Provide links in Settings and on the web.
2. **Report content or a person.** Add separate, clearly labelled Report message, Report conversation and Report user actions to the relevant chat, member/profile and DM request screens. Offer a reason and optional details. Confirm receipt and show the report in Report history. Allow guests to report.
3. **Block and unblock.** From a participant profile or DM, explain the effect before blocking. Stop new private requests and messages between the two people. Show blocked users in Settings with an unblock action. Keep blocking separate from reporting and group admin removal.
4. **Group visibility decision.** Collapse a blocked person’s messages for the blocker in shared groups, with a “Message hidden” placeholder. Existing group membership remains unchanged. The owner approved this behavior on January 2. Moderators can remove violating content for everyone.
5. **Moderation.** Provide a staff queue with the reported item, reason, time, status and action history. Staff can review, remove content and restrict abusive accounts. Publish a contact and appeal route, assign a reviewer and set a response target. Record outcomes and handle urgent child safety reports through the applicable process.
6. **Filtering.** Define prohibited content and review how text, images and voice are handled before publication. Provide a way to hold flagged content for review and communicate the outcome. Filtering alone cannot replace human moderation.

## Acceptance checks

- A guest and a signed-in member can report a group message, topic and user. A recipient can report a pending DM request.
- A report reaches the moderator queue and can be reviewed and resolved. The reporter sees a receipt and history.
- Blocking stops new DM requests and messages. Unblocking restores the ability to request contact. Shared group behavior matches the owner’s decision.
- Rules acceptance is required before contributing. Community rules are available from each client; the safety-contact screen is available, but the actual contact details must be configured before release.
- A moderator can remove content for all viewers, record the action and handle an appeal. Confirm the child safety contact and response process before submission.
- Verify equivalent flows on Android, iOS and web, including denied and empty states.

## Prototype implementation status — January 2, 2027

- Added versioned community-rules acceptance for guests and signed-in demo accounts. The action service rejects group posts, reactions, DM requests, and sends until the current rules version is accepted. Rules version `2027-01-02-v2` adds explicit bans on targeted violence, self-harm encouragement, sexual exploitation and non-consensual intimate content.
- Added reports for messages, conversations, users, and received DM requests, with a reason, optional details, a saved content/context preview, reporter-only history, and an in-app receipt. Report message is directly beside Reply in the mobile and web message menus.
- Added account blocking and unblock controls. A block suppresses private requests and chats for both parties, rejects new private contact, hides the blocked account’s group posts as “Message hidden,” and excludes those posts from unread counts and previews.
- Added a pilot moderation queue with dismiss, remove-content, and restrict-account actions. The queue retains resolved items and their action history. Restrictions prevent new posts and reactions.
- Added moderator review of posting-restriction appeals. Users can submit a short appeal, view its status, and keep posting restricted until a moderator restores access.
- Added a server-enforced text filter for topic titles/tags, messages, DM requests, and image captions. It checks selected child-safety terms, direct threats and self-harm encouragement, targeted calls for violence, sexual exploitation, repetitive/link-heavy spam, and public email/Nigerian phone contact details.
- Placed the Block/Unblock action directly beside Message/Message request in the participant profile sheet.
- Added Community rules, Safety contact, and Support pages in Settings. Support links to safety contacts, reporting guidance, the posting-restriction appeal route, and appeal history. The contact page reads `EXPO_PUBLIC_SAFETY_CONTACT` and `EXPO_PUBLIC_CHILD_SAFETY_CONTACT`; neither real contact is configured in this workspace.
- The rules explicitly prohibit child sexual abuse and exploitation (CSAE), including child sexual abuse material (CSAM).

### Pilot limits still open

- The prototype stores moderation state in a shared demo JSON/Supabase snapshot and identifies the pilot moderator as demo account `a`. Actor IDs are client-selected demo identities; this is not production-grade authentication or moderator authorization.
- The text filter is a limited ruleset and can miss harmful content or block harmless text. Image and voice sharing remains available as demo behavior during the pilot and is not automatically scanned. Per the owner’s decision, automated media screening and its server-side credentials are deferred until after pilot launch. Configured/published safety contacts, response-time staffing, child-safety escalation procedures, and production audit controls are also not implemented here. Do not describe the pilot as satisfying App Store or Play moderation requirements until those controls and operations are complete.
- Configure the real safety contact and moderation process before public release; this implementation intentionally does not invent an email address or response-time promise.

## Official guidance

- [Apple App Review Guidelines, section 1.2](https://developer.apple.com/app-store/review/guidelines/)
- [Google Play User-generated content policy](https://support.google.com/googleplay/android-developer/answer/9876937)
- [Google Play moderation guidance](https://support.google.com/googleplay/android-developer/answer/12923286)
- [Google Play Child Safety Standards](https://support.google.com/googleplay/android-developer/answer/14747720)
