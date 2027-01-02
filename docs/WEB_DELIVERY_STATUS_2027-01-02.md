# January 2 web delivery status

## Completed locally

- The browser build exported successfully with Expo. The generated output is in `dist`.
- The local automated suite passed 38 of 38 checks, including map coordinates, conversation and DM flows, unread counts, and voice playback. The first sandboxed run could not connect to local test ports. The rerun with loopback access passed.
- The web app includes map discovery and previews, conversation and DM split views, sign-in and creation screens, and navigation. At widths of 560px and below the web app uses the mobile layout.
- Corrected map entry navigation so Back from a conversation opened on the map returns to the map on desktop as well as mobile. The web export passed again after this correction. The 38 checks ran before the correction.
- The store policy review and prioritized work are recorded in [Launch policy todos](LAUNCH_POLICY_TODOS_2027-01-02.md).

## Visual acceptance

The owner confirmed the desktop and mobile web layouts on January 2. The local preview could not be inspected in this chat because browser access was unavailable. The checks below are the acceptance checklist for future revisions.

Use two fictional demo accounts where needed. Record the browser, width, result and any issue for each item.

| Check | Desktop | Mobile browser |
| --- | --- | --- |
| Map | At 900px or wider, pan and zoom, open a marker preview, open its conversation, then go Back to the map. | At 560px or below, repeat and confirm the bottom navigation is visible on Home. |
| Conversations | Open a topic from the list, confirm the chat appears beside the list, then return to the list. | Confirm the list and chat open as separate screens. |
| Create | Open Create, check the centered form, and confirm guest entry goes to sign-in. Return to the originating screen. | Check the form fits the viewport and can scroll with the keyboard open. |
| DMs | Check Inbox and Message requests, open a chat, and confirm the list stays beside it. | Confirm the folders and chat navigate as separate screens. |
| Navigation | Open Home, DMs, Conversations and Profile using the side navigation. | Open each destination using the bottom navigation. |
| Layout | Check long titles, scrollable content and controls at desktop width. | Check at 560px and below for clipping or horizontal scrolling. |

## Release status

The local build and automated checks passed. Browser and device visual acceptance remain to be recorded for this revision. Staging and production have not been updated by this work. The app still uses a fictional demo backend and simulated accounts. Store readiness and the January 31 launch depend on the policy work and account gates in the delivery plan.
