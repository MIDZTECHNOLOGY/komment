# Komment demo testing guide

This guide covers the current Android-first Expo Go prototype using one Android phone and the PC. Use fictional test messages. The demo sync service persists sample conversations and media in `server/data`.

## What the demo can and cannot prove

- Internet creation, nearby filtering and direct joining use a 1 km radius.
- A person outside 1 km can ask the conversation admin to join. The PC peer simulates Account B about 1.2 km away.
- A 10 m Bluetooth range is a future target. This test does not connect over Bluetooth or prove offline Bluetooth messaging.
- Account sign-in, age, identity and restricted-topic checks are simulations.
- Admin approval, messages and conversation state sync over the local demo service on the same Wi-Fi.
- Text retries after the service returns. Voice and image uploads do not queue while offline.
- Nearby radius and current location use the app location state. The PC participant's coordinates are simulated; it does not read PC GPS.

## A. Start the phone and PC demo

1. On the PC, open VS Code Terminal and run:

   ```powershell
   cd "$HOME\Documents\ChatGPT\GAIO\komment"
   npm.cmd run dev:sync
   ```

2. Connect the phone and PC to the same Wi-Fi. Scan the Expo Go QR code on the phone.
3. Confirm the map shows **Demo sync · online**.
4. If the app restored an existing account, that is expected: the last demo account is stored on that phone. Open the profile and sign out if you need to select a different account.
5. Sign in as **Demo Account A**. Use any sample email or phone, a password with at least four characters and OTP **482190**. Account A is the conversation creator/admin for the main scenario.

## B. Map, discovery and 1 km creation boundary

1. On the map, confirm conversation markers and their latest-message previews appear.
2. Tap **Nearby · 1 km**. Confirm it filters conversations to the current 1 km internet radius. Switch back to all conversations to browse the wider map.
3. Tap the location control and grant location permission if asked. Confirm the map recentres. On the create location picker, confirm the 1 km circle and **My location** recenter button.
4. Tap **Start a conversation** while signed in. Enter a topic and tags. Confirm its automatic PG/adult and audience classification changes with the text and tags.
5. Create a PG topic at a point within 1 km. Confirm it opens and Account A is shown as admin.
6. Try to publish at a point more than 1 km from the current location. Confirm the app blocks it.
7. Open profile, sign out, then try **Start a conversation** as a guest. Confirm sign-in is required.
8. Restore Account A before continuing.

## C. Direct join from within 1 km

1. Create a fresh PG conversation on the phone as Account A.
2. In a second PC terminal, run:

   ```powershell
   cd "$HOME\Documents\ChatGPT\GAIO\komment"
   npm.cmd run demo:peer
   ```

3. Choose the new conversation by its number. The PC peer is Account B at the simulated UNILAG point, about 0 m from the conversation. It should join directly without an admin approval popup.
4. Type a short message in the PC terminal. Confirm it appears on the phone.
5. Send a phone message. Confirm it appears in the PC terminal.
6. Type `/quit` in the PC terminal. This exits the peer; it does not leave the conversation.

## D. Outside-radius join request, approval and decline

If the existing service data still has the title **10 m boundary test**, restarting `npm.cmd run dev:sync` migrates it to **1 km internet boundary test** and updates its old instruction message. The conversation history and member list stay intact.

1. In a PC terminal, run:

   ```powershell
   npm.cmd run demo:peer -- --outside-boundary
   ```

2. Choose the boundary test conversation. Account B is simulated about 1.2 km away. If Account B is still a member from an earlier run, the terminal now says so and accepts `/leave`. Type `/leave`, then run the command again.
3. Keep the conversation open on the phone as admin Account A. Confirm only the admin sees **Someone wants to join**, with the demo age, coordinates and distance.
4. For the decline pass, tap **Decline request**. Confirm the PC says the admin declined and Account B remains outside the conversation.
5. Run the outside command again. Tap **Allow to join**. Confirm the PC reports approval and Account B can send a message.
6. Send a phone message and confirm it appears at the PC. Record and send a phone voice note, then enter `/replay-voice` in the peer terminal. Confirm the echoed note arrives on the phone and can play.
7. Type `/leave` in the peer terminal before testing another outside request. This resets Account B's membership without deleting the conversation or its messages.

## E. Chat, image, voice and automatic scrolling

With Account A on the phone and Account B joined through the PC:

1. Send several text messages in both directions. Confirm new messages appear at the bottom automatically while chat is open, including while the keyboard is open.
2. Confirm your own messages appear on the right, other participants' messages on the left, and sent times appear.
3. Long-press a message sent by the current account and delete it. Confirm it disappears for everyone. Confirm only the author or conversation admin can delete it.
4. On the phone, tap **+**, select an image, and confirm a preview opens before sending. Try rotate and crop only if desired, add a caption, then send. Confirm the image and caption arrive.
5. Record a voice note. Confirm the recording timer and waveform progress while recording. Pause and resume, then press send. Confirm the note appears as a compact player, playback progress moves with the audio, and only one voice note plays at a time.
6. Leave the conversation open and send another PC message. Confirm the phone scrolls to it automatically.

## F. Pending text and automatic retry

1. Leave `npm.cmd run dev:sync` running. In a separate PC terminal run:

   ```powershell
   npm.cmd run demo:offline
   ```

2. Send a text from the phone. Confirm it stays in the conversation with the small pending icon.
3. Restore the service from a terminal:

   ```powershell
   npm.cmd run demo:online
   ```

4. Wait a few seconds. Confirm the pending icon clears and the PC peer receives the text. Do not use voice or image for this test; those uploads are not queued offline.

## G. Members, admin and conversation lifetime

1. On the phone, open conversation options → **Conversation members**. As admin, test adding and removing an available demo member.
2. Have a member leave and confirm the remaining first member becomes admin. With one phone and one PC, create as A, join B from the PC, then use **Leave conversation** as A on the phone. The PC peer should report the admin change to Account B. To inspect the new admin controls in the app UI, sign into Account B on the phone and reopen the conversation.
3. Open conversation options → **Start closure vote**. Confirm a participant can start it and the available choices are **Continue** and **Close**. The simple majority is resolved at the 10-minute deadline; one ballot is allowed per 24-hour cycle.
4. To test voting time quickly, use local preview instead of demo sync: stop the sync terminal with Ctrl+C, then run `npm.cmd run preview`. Create a fresh local conversation with more than one member. In Profile → Prototype tools, use **Advance to voting window** to trigger the expiry prompt and **Advance 10 minutes** to resolve an active ballot. Clock controls are intentionally unavailable in demo sync mode. To try votes from multiple members, sign in as another demo account that is already a member; votes cast are counted and resolved at the deadline.
5. Test an admin's direct **Continue for 24h** prompt separately from participant voting. Confirm it extends without counting as a vote. If a conversation is not continued, confirm it expires/closes.

## H. Admin deletion and keep-open vote

1. As the conversation admin, open conversation options → **Delete conversation**. Confirm the warning and schedule deletion.
2. Confirm the admin sees a scheduled-deletion notification and the deletion notice stays pinned above the messages with its 10-minute countdown. Other members currently using the app receive an in-app notification and see the same pinned notice when they open the chat. Push notifications are not implemented.
3. For the no-vote pass, start deletion and do not start a vote. Confirm the conversation disappears at the deadline. Its messages and media are removed with it.
4. For a keep-open pass, use a fresh conversation and schedule deletion. Any member starts the keep-open vote from the pinned notice. Confirm the pinned notice changes into the live voting panel while messages remain below it. A ballot started later still ends at the original deletion deadline.
5. Vote from the phone as Account A and, when the PC peer is joined as Account B, use `/vote keep` or `/vote delete`. More keep votes than delete votes cancel deletion and continue the conversation for another 24 hours. A delete majority, tie or no votes removes it at the deadline.
6. Retry a vote from a non-admin member, including after the normal daily conversation vote has already been used. Verify the deletion ballot is separate and only one keep-open ballot can be started for that deletion request.

## I. Profile and preferences

1. Check profile details, age eligibility and identity verification screens. These are simulated; no real ID should be uploaded.
2. Change appearance, voice auto-play, mute/volume, notification preference and location permission setting. Confirm the preview setting takes effect where applicable.
3. Sign out and reopen the app. Confirm signed-out state. Sign in again and confirm the app remembers that account on next launch.
4. Verify guest visibility is limited to eligible public PG conversations; restricted-topic safeguards remain simulated.

## Not covered by this setup

This one-phone-plus-PC setup cannot verify real PC GPS, real cellular access from a different network, Bluetooth transport, Bluetooth's approximate 10 m range, multiple simultaneous Bluetooth peers, production identity checks, push notifications or real restricted-topic safety. Those need the corresponding device, hosted service or approved verification provider.
