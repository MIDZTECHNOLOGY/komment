const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

export default async function privacyPolicyPage() {
  const demoContact = 'privacy-demo@example.com';
  const configuredContact = (process.env.EXPO_PUBLIC_PRIVACY_CONTACT || '').trim();
  const contact = configuredContact || demoContact;
  const isDemoContact = !configuredContact || configuredContact === demoContact;
  const contactNotice = isDemoContact
    ? `<p class="notice"><strong>Demo contact only:</strong> ${escapeHtml(contact)} is not monitored. Replace it with a monitored privacy contact before launch.</p>`
    : `<p>Privacy questions: <a href="mailto:${escapeHtml(contact)}">${escapeHtml(contact)}</a></p>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Komment Pilot Privacy Policy</title>
<style>
  :root{color-scheme:dark;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#151124;color:#f5f1ff}
  body{margin:0;padding:30px 18px 58px}.page{max-width:820px;margin:0 auto}.brand{color:#b092ff;font-weight:750;text-decoration:none}
  h1{font-size:clamp(2rem,6vw,3rem);margin:28px 0 8px}h2{font-size:1.25rem;margin:27px 0 8px}
  p,li{color:#c2b8d4;line-height:1.7}.card{background:#241b37;border:1px solid #3a2e50;border-radius:18px;padding:20px;margin-top:18px}
  a{color:#bca6ff}.notice{border-left:4px solid #ff65ae;background:#2a2039;padding:14px 16px;border-radius:10px}
  .small{font-size:.92rem;color:#a99dbb}.pill{display:inline-block;border-radius:999px;padding:5px 10px;background:#48273f;color:#ff75b4;font-size:.8rem;font-weight:700}
</style></head><body><main class="page">
  <a class="brand" href="/">komment</a>
  <h1>Privacy Policy</h1><p><span class="pill">PILOT DRAFT</span> · Last updated January 2, 2027</p>
  <p>This notice describes the current Komment pilot prototype. The app uses fictional demo identities and shared demo services. It is not the final store policy: the developer's legal name, monitored contact, exact retention periods, and final store disclosures still need to be confirmed.</p>
  <section class="card"><h2>Who operates Komment</h2>
    <p>Developer: Komment pilot team (the legal developer or company name has not been configured for this pilot). The app and its services are operated for testing. Do not submit real passwords, identity documents, or sensitive personal information.</p>
    ${contactNotice}
  </section>
  <section class="card"><h2>Information used in the pilot</h2>
    <ul>
      <li><strong>Demo account and session identifiers:</strong> a fixed demo account ID or a guest-session ID, used to associate activity with the current app session. The sign-in form's email/phone and password fields are sample-only; this prototype does not send or store their values.</li>
      <li><strong>Profile data:</strong> profile visibility and an optional profile photo. Profiles are private by default. A public profile can be revealed when another participant opens it; accepting a private-message request reveals the two participants' profiles to each other.</li>
      <li><strong>Conversation content:</strong> topics, tags, selected conversation coordinates, text messages, replies, reactions, images, and voice notes. A message request and accepted private conversation are visible to the intended recipient or the two participants. Group posts are visible to people allowed into that conversation.</li>
      <li><strong>Location and eligibility:</strong> when you choose a location-dependent action, the app may use the device's current coordinates for conversation creation and join/access checks. A join request stores the requester's coordinates and the pilot's simulated age value for the conversation admin to review. Conversation locations are shared with people who can see the conversation. The pilot age screen checks a date of birth on-device, discards the date and stores only an eligibility result locally; it is self-reported and not production verification. Restricted-conversation checks are also simulated.</li>
      <li><strong>Safety records:</strong> reports can include the target account, message or conversation, reason, optional details, a short content preview, timestamps, and moderator actions. Appeals can include the account ID, appeal text, review status, and actions. Block lists and read positions are also stored.</li>
      <li><strong>Device and service data:</strong> the app stores account/session state, profile data, read positions, and a sync cache/outbox on the device. Hosting, storage, map, and network services may process IP addresses, request times, device/browser details, map requests, and diagnostic or security logs.</li>
    </ul>
  </section>
  <section class="card"><h2>When location is sent</h2>
    <p>The app asks for foreground location only when a feature needs it. The current coordinates are sent to the Komment service for conversation creation, join requests, and join/access checks; other sync actions do not need the location payload. A join request stores coordinates in the shared pilot state. If you decline permission, you can continue using the simulated UNILAG location, but location-dependent actions may be unavailable.</p>
    <p>Map requests go to the provider used by the build. Android uses Google Maps. The web build uses MapLibre with OpenFreeMap/OpenMapTiles and OpenStreetMap data unless a Google Maps web key is configured. Map providers can receive map viewport or coordinate requests and technical connection data under their own terms.</p>
  </section>
  <section class="card"><h2>How information is used and shared</h2>
    <p>Komment uses the information above to run conversations and private-message requests, enforce location and eligibility rules, show profiles and unread state, operate reporting/blocking/appeals, and maintain the shared pilot service.</p>
    <p>Content is shared with the participants who can access the relevant conversation. Reports and appeals are visible to the pilot moderation process and authorized reviewers. Netlify hosts the web app and API functions; Supabase stores the shared pilot state and uploaded image/voice files. Google Maps or OpenFreeMap/OpenMapTiles/OpenStreetMap provide map services depending on the build. These service providers process data to provide their services and may process technical logs under their own policies.</p>
    <p>The pilot does not implement in-app advertising or ad-targeting profiles. Information may also be disclosed if required by applicable law or to respond to a valid safety or security request. The pilot has no public user analytics dashboard or real identity-verification provider.</p>
    <ul><li><a href="https://www.netlify.com/privacy/">Netlify Privacy Policy</a></li><li><a href="https://supabase.com/privacy">Supabase Privacy Policy</a></li><li><a href="https://policies.google.com/privacy">Google Privacy Policy</a></li><li><a href="https://osmfoundation.org/wiki/Privacy_Policy">OpenStreetMap Foundation Privacy Policy</a></li></ul>
  </section>
  <section class="card"><h2>Security and pilot limits</h2>
    <p>The hosted pilot uses HTTPS for the app/API and private Supabase media storage with signed upload/download links. The shared sync token is included in preview client configuration and is not production authentication. Local development may use an unencrypted local-network connection. The pilot is a shared prototype and should not be used for real sensitive content. Image and voice files are not automatically screened.</p>
  </section>
  <section class="card"><h2>Retention and deletion</h2>
    <p>The pilot has no fixed retention period or backup-expiry schedule. Active shared-state records remain until an app workflow or account/guest-data deletion removes them; uploaded media is removed when it is no longer referenced. Other users' offline caches may retain previously downloaded content until those devices reconnect and sync or clear their local app data. Service-provider logs and backups may have separate retention set by the provider; the pilot's exact retention configuration still needs review.</p>
    <p>Use <strong>Settings → Account deletion</strong> to delete signed-in pilot account data or clear guest-session data, including the local age-eligibility result. For a request outside the app, visit <a href="/account-deletion">Account deletion</a>. The current external-request email is an unmonitored demo placeholder, so requests cannot be reliably processed until a monitored contact and processing window are configured.</p>
  </section>
  <section class="card"><h2>Your choices</h2>
    <ul><li>Decline location permission or use the simulated location when the feature allows it.</li><li>Choose whether your profile is private or public; you can also block users and report content.</li><li>Choose whether to record or upload a voice note, image, or profile photo.</li><li>Delete pilot account data or guest-session data in Settings. Account deletion is irreversible.</li></ul>
  </section>
  <section class="card"><h2>Children and age checks</h2>
    <p>The pilot is intended for adults 18 and older and asks for a date of birth on-device. It discards the date and saves only a local eligibility result. This self-reported screen does not confirm a real person's age or identity, is not server-enforced, and does not integrate Google Play's required age-blocking tools. Restricted-topic checks are also simulated. The pilot must not be treated as an age-verification service.</p>
  </section>
  <p class="small">This pilot notice must be reviewed against the final shipped app, third-party SDK behavior, hosting configuration, and store declarations before release.</p>
</main></body></html>`;
  return new Response(html, { status: 200, headers: {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  } });
}

export const config = { path: ['/privacy'] };
