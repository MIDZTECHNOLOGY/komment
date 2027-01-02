# Store guideline assessment, January 2

The owner chose to retain topic-first anonymous chat and seek Apple guidance. The findings below use the current prototype and published store guidance. Store reviewers make the final decision.

## Findings and proposed amendments

| Area | Komment today | Amendment and status |
| --- | --- | --- |
| Apple 1.2, anonymous chat | People choose a topic or map marker, then see numbered participants. Private requests require acceptance. Apple warns about services used primarily for anonymous or random chat. | Keep the chosen design, explain the topic selection and consent flow accurately in review notes, and request guidance using the [draft](APPLE_REVIEW_GUIDANCE_DRAFT_2027-01-02.md). Review risk remains high. |
| Apple 1.2 and Google Play UGC | Versioned community-rules acceptance, clearly labelled report/block controls, report history, and a pilot moderator queue are implemented. Text filtering covers selected child-safety terms, threats/self-harm encouragement, targeted calls for violence, sexual exploitation, spam, and public contact details. Image and voice uploads are not scanned, and safety contacts are demo placeholders. The queue has a prepared secure access path, demo primary/backup identities, and visibly labeled dummy review targets. | Keep the text filter server-enforced; add an image/audio moderation path after pilot, configure real support contacts and named reviewers, activate and verify secure moderator authorization, and approve staffed targets and escalation coverage before public release. |
| Apple 5.1.1(v) and Google account deletion | The pilot now has an in-app data-deletion action for signed-in demo accounts and guest sessions, plus a direct `/account-deletion` web page. App data cleanup removes profile data, authored group messages, DMs, memberships, reactions, blocks, read markers, and linked report/appeal records; unreferenced uploaded media is cleaned up by the local and hosted services. The public page currently points to an unmonitored demo email. Demo identities are simulated, not production account records. | Pilot implementation is ready for review, but this is not release-ready: configure and test a monitored public contact, define and publish external-request processing time, decide/publish any legal retention exceptions and backup-expiry period, replace demo identity handling with production account lifecycle behavior, and complete the Play Console deletion/Data safety declarations. See [account deletion notes](ACCOUNT_DELETION_2027-01-02.md). |
| Apple 5.1 and location | Map discovery and creation use location. The prototype settings described Android even on web and mentioned future Bluetooth discovery. | Updated settings to explain location use, show browser instructions on web, and label Bluetooth as future work. Confirm permission prompts and denied-location behavior on each release build. |
| Privacy disclosures | The pilot now has a detailed in-app disclosure and a `/privacy` public HTML policy route that describes current demo IDs, content/media, profile and location use, reporting, providers, retention gaps, and security limits. Current location is sent only with location-dependent create/join actions. Demo privacy contact is unmonitored, the public route is not deployed by this local change, and retention/provider backup settings and owner identity still need confirmation. | Treat the text as a pilot draft. Deploy and check the public URL, replace the privacy contact and legal developer name, verify SDK/provider behavior and service retention, then complete Apple App Privacy and Play Data safety declarations against the final build. |
| Apple 2.1 and 2.3, completeness and accuracy | Identity checks and accounts are simulations. Prototype controls and placeholder settings remain. | Complete the shipped features, describe actual behavior in screenshots and review notes, and provide a working review path. Do not present simulated verification as a real identity check. |
| Audience and content ratings | The pilot now has an adult 18+ entry screen. It checks a typed date on-device, discards the date, and stores only an eligibility result locally. Under-18 users are blocked in the pilot. The restricted-conversation flow remains a clearly labelled demo simulation. Conversation labels such as PG and Adult are product labels, not official store ratings. | Google Play’s current policy requires its age-restricted functionality tools to block minors for apps whose core functionality is anonymous communication, and says anonymous chat apps must not target children. Add the required Play tools plus server-enforced age state before release. Complete the Play IARC questionnaire and Apple’s App Store Connect age-rating questionnaire from the final shipped content and features. Apple Guideline 1.2 separately flags apps used primarily for anonymous chat; no age gate or rating can guarantee acceptance. |
| Apple 4.8, login services | The current documented flow uses email or phone codes. | Reassess applicability if a third-party login provider is added. |

## Pilot media decision

Image and voice sharing remains available as demo behavior during the pilot. Automated media screening and its server-side credentials are deferred until after pilot launch. The in-app Community Rules page labels this clearly and keeps Report available for pilot review. This is a documented pilot limitation, not a store-compliance claim.

## Step 2 progress · moderation operations

The owner requested demo representatives and dummy values until launch. Demo Safety Representative 01 is the primary placeholder and Demo Safety Representative 02 the backup placeholder. Dummy initial-review targets are 1 hour for child-safety reports, 24 hours for other reports, and 72 hours for appeals. The dashboard records actual pilot elapsed times and per-reviewer counts, but these values are not service commitments or evidence of staffed coverage. The hosted API and app include a secure-mode path for individual server-only staff tokens; secure mode is not active until the owner configures the Netlify variables. Real reviewer ownership, backup coverage, targets, and escalation remain launch decisions; see [moderation production readiness](MODERATION_PRODUCTION_READINESS_2027-01-02.md).

## Step 1 progress

The conversation list now lets people filter by the categories present in the list. Map previews show the topic category and rating alongside the title. These changes help people choose a discussion by subject. Numbered group identities and the private request flow remain in place.

## Step 5 progress · age safeguards and ratings

The local pilot now requires a date-of-birth entry before app access, allows entry only for an 18+ result, discards the date, and stores only the local eligibility outcome. The profile and restricted-topic screens now label their eligibility result as a demo simulation instead of claiming identity verification. This is a pilot-only client gate: it is not tamper-resistant, is not server-enforced, and does not satisfy Google Play’s required age-restricted functionality tools. Guests also pass through the same demo age screen before they can browse or chat.

The recommended Play target is adults 18+ because the current product deliberately hides participant identities in group chats. The final audience and age rating are still store-owner declarations, not ratings we can infer from the pilot’s PG/Adult labels. Complete both store questionnaires only after the final text, image, voice, UGC, and access controls are settled. Apple’s Guideline 1.2 anonymous-chat risk remains a separate release risk.

The [Apple guidance request](APPLE_REVIEW_GUIDANCE_DRAFT_2027-01-02.md) is ready for an appointment request. No appointment has been requested. Apple cannot preapprove the app through an appointment, and the anonymous-chat review risk remains open.

## Sources

- [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Apple account deletion guidance](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion)
- [Google Play UGC moderation guidance](https://support.google.com/googleplay/android-developer/answer/12923286)
- [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111)
