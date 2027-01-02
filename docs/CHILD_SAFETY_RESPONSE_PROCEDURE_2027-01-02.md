# Child safety standards and response procedure · January 2, 2027

## Public standards

The public standards route is `/child-safety`. It prohibits child sexual abuse and exploitation (CSAE), including CSAM, grooming, sexual solicitation or extortion, trafficking, and content or conduct that sexually exploits, abuses, or endangers children. It gives users an in-app reporting path and explains the pilot's manual review limits.

The route reads `EXPO_PUBLIC_CHILD_SAFETY_CONTACT` at function runtime. If that value is empty, it displays `child-safety-demo@example.com` and clearly labels it as unmonitored demo contact information. The route must not be treated as complete for store submission until a real designated contact is configured and verified.

## Pilot intake and triage

1. A user reports the relevant message or profile and chooses **Child safety**.
2. The app records the report with urgent priority and places open child-safety reports before other items in the moderator queue.
3. The pilot queue assigns the item to Demo Safety Representative 01 (primary) and records Demo Safety Representative 02 as backup. These identities are placeholders, not real people or credentials.
4. The demo dashboard displays these dummy initial-review targets: child-safety reports within 1 hour, other reports within 24 hours, and posting-restriction appeals within 72 hours. They are not service commitments. The queue is manual, not continuously staffed, and has no on-call alert or automatic backup handoff.
5. The moderator does not download, copy, forward, or otherwise redistribute suspected CSAM. Review is limited to the report and the minimum context required to locate the content.
6. If a violation is confirmed, the moderator can remove reported content or restrict the account using the available pilot controls. A production process must prevent unauthorized access, preserve only legally necessary records, and record who reviewed and acted.
7. Confirmed CSAM must be escalated through the reporting process required by the applicable jurisdiction. The designated child-safety contact must be able to speak to prevention and review procedures and coordinate legally required escalation.
8. If a report indicates immediate danger, the app tells the reporter to contact local emergency services. The app does not promise emergency response.

The dashboard records assignment, backup identity, target due time, reviewer ID, elapsed review time, target met/missed status, and outcome history. Its reviewer averages and counts are pilot telemetry based on demo records. They must not be presented as evidence of launch staffing or performance.

## Required before this item is complete

- Configure and verify a real child-safety contact in `EXPO_PUBLIC_CHILD_SAFETY_CONTACT`.
- Assign a named person who is ready and able to respond to store and safety notifications.
- Replace both demo representatives and dummy targets with named owners and approved staffed response targets; define the real backup handoff and urgent escalation coverage.
- Have qualified counsel or the responsible safety lead confirm the applicable reporting authorities, evidence retention rules, and escalation steps for launch jurisdictions.
- Confirm that the public route is reachable from the deployed site after an approved deployment.

The UI and public route are pilot implementations, not a store-compliance certification. Media scanning remains deferred until after pilot launch, as previously decided.

## Policy reference

- [Google Play Child Safety Standards policy and guidance](https://support.google.com/googleplay/android-developer/answer/14747720)
- [Google Play Child endangerment policy](https://support.google.com/googleplay/android-developer/answer/9878809)
