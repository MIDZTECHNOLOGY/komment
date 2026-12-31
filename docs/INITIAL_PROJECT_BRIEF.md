> Archived copy of the GitHub starter README, preserved during the first-push merge. The root README.md contains the current app setup; PROTOTYPE_PROGRESS.md tracks the current prototype status.

Nearby Messenger

## Project overview

Nearby Messenger is a topic-based conversation platform for people who are physically close to one another. People discover a discussion, join it and contribute without needing a friendship, follower relationship or personal invitation. The topic gives people a reason to meet.

The platform is designed to make participation possible even where cellular service, Wi-Fi and internet access are unavailable. Nearby participants can use Bluetooth to exchange messages directly. People farther away can participate through an internet connection when the group permits remote access.

## Vision

Create an accessible space for conversation across social boundaries. A person should be able to arrive in an area, see what people are discussing and contribute on the strength of the topic alone.

The platform aims to reduce barriers to participation. It cannot guarantee the absence of discrimination or harmful behavior. Moderation, reporting and clear community rules are needed to keep discussions welcoming.

## Goals

- Make relevant conversations discoverable by topic and proximity.
- Let people join open discussions without first being liked, followed or personally approved.
- Support multiple participants in the same group.
- Enable nearby text conversations without internet infrastructure.
- Let a conversation continue over cellular data or Wi-Fi when available.
- Keep group administration simple and transfer responsibility when the admin leaves.

## Intended users and examples

People at a campus, market, community event or public gathering could discuss a shared subject such as transport, a lecture or a local issue. A person arriving at the same location can discover the topic and join. Someone outside the area can find a remotely accessible group and connect through the internet.

The initial product targets Android phones and text conversations. The examples describe intended use, not existing live services.

## Core experience

1. A person opens the app and sees topics available at nearby mapped locations.
2. The person selects a topic or creates a group with a topic and a location.
3. An open group lets an eligible nearby person join and contribute without personal approval.
4. The app assigns a group number in join order. The first member is user 1 and becomes the admin.
5. Nearby messages travel over Bluetooth where a usable connection exists. A remote participant needs internet access.
6. When user 1 explicitly leaves the group, the next remaining member becomes user 1 and takes over as admin. Other visible numbers shift in join order.

A temporary loss of signal should preserve membership until an explicit leave or a defined expiry policy applies. The expiry policy remains to be decided.

## Topics and locations

Each group has a topic and a fixed mapped location. With internet connectivity, creation, nearby discovery and direct joining use a 1-kilometre radius around the participant. The planned Bluetooth mode targets about 10 metres for direct nearby communication; actual Bluetooth range is approximate and device-dependent. A place may contain multiple groups on different topics.

The map can begin with predefined locations and coordinates. The simulation uses fictional sites in local metres. A production map would need a location data source, a method for maintaining sites and a decision about how accurately phones can establish proximity.

Bluetooth signal strength is affected by the environment and device hardware. It cannot reliably enforce an exact 10-metre boundary. The product should present proximity as approximate until an appropriate ranging method is validated. See the [Bluetooth SIG guidance on distance and RSSI](https://www.bluetooth.com/blog/proximity-and-rssi/).

## Joining and participation

Open groups are discoverable by topic. Eligible users should be able to join directly, with no personal relationship or routine admin approval required. Remote access is intended for people outside the nearby area who have internet connectivity.

The earlier simulation currently requires admin approval for subsequent members. That behavior is a prototype rule and needs to change to match the open-joining goal. Whether to offer restricted groups later remains an open product decision.

Participants can leave a group at any time. If neither Bluetooth nor internet is available, the app should show the connection state and retain unsent messages locally when persistent storage is implemented.

## Group numbers and administration

Visible numbers are scoped to a group and change as people leave. Store a stable internal member ID separately so renumbering cannot change message authorship.

The admin is responsible for maintaining the discussion. The intended controls include removing disruptive members and inviting people. Open groups should allow ordinary eligible users to join independently of an invitation.

Admin authority transfers to the earliest remaining member when the admin leaves. A removed member should not be able to immediately rejoin without the removal policy being checked. The exact duration and appeal process remain open decisions.

## Connectivity

| Situation | Intended behavior |
| --- | --- |
| Nearby with Bluetooth available | Exchange messages through nearby devices without internet. |
| Outside the nearby area with internet | Join or continue an eligible group over cellular data or Wi-Fi. |
| Bluetooth and internet both available | Use available paths while preventing duplicate messages. |
| No usable connection | Show offline status and queue messages locally for later delivery. |
| Connection returns | Synchronize authorized messages and membership changes. |

Bluetooth range depends on the devices and surroundings. Nearby group messaging requires multiple connections and a forwarding strategy. The first proposed approach is a phone hosting the local connections, with each member connected to that host. Host failure and handover need additional design and testing.

## Proposed system design

The mobile app uses Expo and React Native. A native Android Bluetooth module is needed for real Bluetooth communication. Expo Go can run the simulation. Real Bluetooth requires a custom development or installable build.

The planned internet service would authenticate members, authorize group actions, store messages and synchronize devices over an encrypted connection. Use stable group and message IDs, a persistent local outbox and server cursors to retrieve missed messages. Deduplicate messages received over Bluetooth and the internet.

Membership changes need an agreed ordering. Offline devices may temporarily have different rosters. Define reconciliation and admin handover rules before allowing independent offline changes to the same group. A remote removal cannot take effect on a disconnected device until it receives the update.

## Safety and privacy

- Collect only location information needed for discovery and proximity. Explain permissions before requesting them.
- Avoid exposing exact personal coordinates to other participants.
- Provide clear rules, reporting and blocking, with accessible admin controls.
- Protect internet traffic and verify membership and admin permissions on every relevant action.
- Evaluate end-to-end encryption for group messages using an established protocol. Bluetooth pairing alone does not provide application-level group encryption.
- Define message retention, abuse handling and removal policies before a public release.

## Current implementation

The Expo SDK 58 project includes a local simulation with three fixed locations, six phones, simulated connection states, group messages, numbered members and admin handover. It demonstrates approval-based joining and admin controls. It does not establish real multi-phone or cellular group connections.

A separate Bluetooth prototype supports one-to-one chat in a custom Android build. The live group transport, internet backend, persistent message storage and synchronization remain unimplemented.

## Delivery milestones

1. Align the simulation with open joining and define removal and rejoining rules.
2. Implement and test multiple nearby Bluetooth connections on physical Android phones.
3. Add an authenticated internet service and remote group discovery.
4. Persist messages and membership, then test reconnection, duplicate delivery and admin handover.
5. Validate privacy, accessibility, abuse controls and proximity accuracy before a public pilot.

## Acceptance criteria

- An eligible new participant can join an open topic without personal approval.
- Multiple nearby phones can exchange messages with internet access disabled.
- A remote member can continue the same discussion over mobile data.
- The first member receives number 1 and admin authority. Leaving transfers both to the next member.
- A repeated message received through two paths appears once.
- The app clearly shows when a message is pending or a connection is unavailable.
- A removed participant cannot send after the removal is enforced.

## Open decisions

- How should groups be discovered remotely, and may a creator disable remote access?
- When should an inactive member be considered to have left?
- How should a group recover when its Bluetooth host disappears?
- What group size should the first physical-device pilot support?
- Which retention, moderation and appeal policies should apply?
