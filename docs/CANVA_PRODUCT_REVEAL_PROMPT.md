# Canva AI Prompt — Komment Product Reveal

## Main prompt

Use the existing Komment Canva project and its current screen designs as the source of truth. Update the screens to reflect the latest confirmed prototype corrections, then create a polished 50-second vertical product reveal video using those updated screens as the actual product footage.

Create for a 9:16 mobile social format, 1080 × 1920, with a clean contemporary social-app look. Keep the established Komment visual identity: deep plum and near-black map backgrounds, violet primary actions, pink and aqua accents, rounded cards, Poppins-like clean typography, and the existing Komment logo. Keep the product interface legible on a phone. Use smooth map pans, restrained pop-ins, short UI transitions, and clear type. Avoid generic stock footage of people staring at phones; let the map and app screens lead the story.

The product idea is: conversations bring people together around a topic. People do not need to follow one another or become friends first. The map shows topic conversations at places, with each location marker previewing the latest message.

### Update the existing UI artwork before animating

1. **Map / home**
   - Replace every active internet radius label of “10 m” with **“Nearby · 1 km”** or **“1 km internet radius.”**
   - Show the 1 km radius ring around the current location and a clear recenter/current-location control.
   - Keep the map comment markers and their latest-message previews.
   - Remove the obsolete “10 m boundary test” title from any promotional screen. Use **“1 km internet boundary test”** if a test conversation is shown.
   - Mention 10 m only as the approximate future Bluetooth target, never as the current internet radius.

2. **Conversation chat**
   - Show the current participant’s messages aligned on the right and other group messages on the left.
   - Show sent times.
   - Show voice notes as compact player bubbles with visible playback progress.
   - Show an image attachment preview and caption as a sent message.
   - Keep the composer visible above the keyboard when the keyboard is open.
   - Show a small pending clock for an unsent text message, then show it disappear after automatic retry and delivery when the demo service is reachable again.

3. **Outside-radius joining**
   - Show that joining within 1 km over internet is direct when eligible.
   - Show that a person beyond 1 km sends a join request. The admin’s chat view shows a review panel with the requester’s demo age and approximate location and **Allow to join** / **Decline request** actions.
   - Clearly mark this as a local prototype simulation. Do not imply that a real PC GPS or a hosted cellular backend was used.

4. **Admin deletion and keep-open vote**
   - In the chat screen, pin the deletion notice directly below the conversation header and above the message list. It must stay visible while messages scroll.
   - Show a **10:00** countdown and copy that the admin scheduled deletion.
   - When a participant starts the keep-open vote, replace that same pinned notice with a sticky voting panel. Show the countdown to the original deletion deadline, live **Keep open / Delete** totals, and **Keep open** / **Delete** buttons. Keep messages visible underneath the panel.
   - Show the result accurately: a keep-open majority continues the conversation for 24 hours; a delete majority, tie, or no vote means deletion at the deadline.
   - Do not show both the normal 24-hour conversation ballot and the deletion ballot as if they are the same vote.

5. **Create / account screens**
   - Creating a conversation requires sign-in.
   - Topic text and tags automatically display the demo’s classification (PG/adult and audience).
   - State in a small caption that identity/age checks are simulated in this prototype and no real documents are collected. Do not show real personal information.

### Video storyboard and narration

**0–5 sec — Hook**
- Visual: Dark UNILAG map. A few glowing Komment conversation markers appear, each with a small latest-message preview.
- On-screen text: **A topic can bring people together.**
- Voiceover: “What if joining a conversation started with the topic—not who you already know?”

**5–12 sec — Discover**
- Visual: Smooth map pan across conversation markers. One marker expands to show its latest text preview; another shows a voice-note preview.
- On-screen text: **Find conversations around you**
- Voiceover: “Komment places live conversations on the map, so you can discover what people nearby are talking about.”

**12–19 sec — Current radius**
- Visual: Show the map recenter button and a visible 1 km circle. Briefly animate a topic marker inside the circle.
- On-screen text: **1 km internet radius**
- Small supporting text: **10 m Bluetooth is a future target**
- Voiceover: “In this prototype, nearby discovery, creation and direct joining use a one-kilometre internet radius.”

**19–29 sec — Chat together**
- Visual: Open a conversation. Show left/right text messages, timestamps, an image preview with caption, and a voice note with the progress indicator moving as it plays.
- On-screen text: **Text · voice · images**
- Voiceover: “Join the topic and add your voice with text, voice notes or images. New messages stay in view as the conversation moves.”

**29–37 sec — Beyond the radius**
- Visual: Animate a participant marker beyond the 1 km circle. Show a join request arriving in the admin’s conversation and the admin reviewing demo age/location before allowing or declining.
- On-screen text: **Outside 1 km? Ask the admin**
- Voiceover: “Beyond one kilometre, a participant can request access for the admin to review.”
- Supporting small text: **Local demo simulation**

**37–46 sec — Community decides**
- Visual: Show the sticky deletion notice at the top of chat. Transition it into the sticky keep-open vote panel. Animate one vote for Keep open and another for Delete, then show the majority result.
- On-screen text: **The group can vote to keep it going**
- Voiceover: “If an admin schedules deletion, participants get ten minutes to start a vote. The majority decides whether the conversation continues.”

**46–50 sec — Close**
- Visual: Return to the branded map with markers glowing.
- On-screen text: **komment — Join the conversation**
- Voiceover: “Komment. Find the topic. Join the conversation.”
- End card small print: **Android prototype · UNILAG demo**

### Accuracy and production guardrails

- Present this as a **prototype reveal**, not a public launch or production service.
- The current demo sync works on a local network. Do not claim a tested cellular backend or cross-network access.
- Bluetooth group messaging and offline Bluetooth sync are not implemented. Do not depict the app sending messages over Bluetooth as a working feature. If mentioning Bluetooth, label it **planned** and the approximate 10 m range as a future target.
- Account, identity and age verification are simulations. Do not imply real identity checks or child-safety verification.
- Do not claim push notifications; the prototype’s deletion notice uses in-app notification while the app is active.
- Do not use the obsolete “10 m boundary test” copy except as a tiny crossed-out legacy note, preferably omit it entirely.
- Use fictional participant names and messages only.
- Keep captions on-screen long enough to read. Maintain strong contrast and use captions for every spoken line.
- Use a calm, warm, forward-looking voice. Keep the reveal energetic but not loud or gimmicky.
- Use original or properly licensed generic background audio only; no recognizable copyrighted song or melody.

## Optional short version for Canva prompt field

Update the existing Komment Canva app screens, then create a 50-second 9:16 product reveal using those corrected screens. Preserve the established plum, violet, pink and aqua visual identity. Correct the map to show **Nearby · 1 km** and a visible 1 km ring; remove the obsolete 10 m boundary title. Show map conversation markers previewing the latest message, right-aligned own messages, left-aligned group messages, timestamps, image previews, voice-note playback progress and pending text auto-retry. Show direct eligible joining within 1 km and an admin-reviewed request from beyond 1 km. In chat, pin the admin deletion notice and 10-minute countdown above the messages; transition that same sticky panel into a keep-open vote with a live tally and Keep open/Delete buttons. Explain that a keep majority continues 24 hours and otherwise deletion happens at the deadline. Story: topic-first connection, map discovery, 1 km radius, chat media, outside-radius request, community deletion vote, branded close. Label the work an Android UNILAG prototype. Do not claim Bluetooth, offline Bluetooth, real verification, push notifications or a production/cellular backend as working; the 10 m Bluetooth radius is only planned. Add readable captions and fictional data.
