const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

export default async function childSafetyStandards() {
  const configuredContact = (process.env.EXPO_PUBLIC_CHILD_SAFETY_CONTACT || '').trim();
  const contact = configuredContact || 'child-safety-demo@example.com';
  const contactSection = configuredContact
    ? `<p class="contact"><strong>Child safety point of contact:</strong><br><a href="mailto:${encodeURIComponent(contact).replace(/%40/gi, '@')}">${escapeHtml(contact)}</a></p>`
    : `<p class="notice"><strong>Demo contact only:</strong> ${escapeHtml(contact)}<br>This address is not monitored. Replace it with the designated real child-safety contact before store submission.</p>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Child Safety Standards · komment</title>
<style>
  :root{color-scheme:dark;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#151124;color:#f5f1ff}
  body{margin:0;padding:32px 18px 56px}.page{max-width:760px;margin:0 auto}.brand{color:#b092ff;font-weight:700;letter-spacing:.02em}
  h1{font-size:clamp(2rem,6vw,3rem);margin:26px 0 10px}h2{font-size:1.25rem;margin:28px 0 8px}
  p,li{color:#c2b8d4;line-height:1.7}.card{background:#241b37;border:1px solid #3a2e50;border-radius:18px;padding:22px;margin-top:18px}
  a{color:#b092ff}.notice{border-left:4px solid #ff65ae;background:#2a2039;padding:14px 16px;border-radius:10px}
  .contact{padding:14px 16px;background:#2a2039;border-radius:10px}.small{font-size:.9rem;color:#a99dbb}
</style></head><body><main class="page">
  <a class="brand" href="/">komment</a><h1>Child Safety Standards</h1>
  <p>These standards apply to all people using komment and to public conversations, private messages, profile information, and shared media.</p>
  <section class="card"><h2>Prohibited conduct</h2>
    <p>Komment strictly prohibits child sexual abuse and exploitation (CSAE), including child sexual abuse material (CSAM), grooming, sexual solicitation or extortion, trafficking, and any content or conduct that sexually exploits, abuses, or endangers a child.</p>
    <p>Do not create, request, upload, share, distribute, or facilitate this material or conduct. Do not use komment to target, threaten, groom, or exploit a child.</p>
  </section>
  <section class="card"><h2>How to report</h2>
    <p>Use <strong>Report</strong> on the relevant message or profile and choose <strong>Child safety</strong>. Include only the account, message, or conversation details needed to locate the concern. Do not download, copy, or forward suspected abuse material.</p>
    <p>Child-safety reports are marked urgent in the pilot moderation queue. The pilot queue is manually reviewed and is not continuously staffed. Komment is not an emergency response service; contact local emergency services if someone is in immediate danger.</p>
  </section>
  <section class="card"><h2>Review and enforcement</h2>
    <p>Reports are reviewed by the pilot moderation process. Where a violation is confirmed, action may include removing content, restricting or closing an account, and escalating confirmed CSAM through the applicable legal reporting process. Suspected material must not be redistributed during review. Review and escalation must follow applicable law.</p>
    <p>People can appeal an account posting restriction from <strong>Settings → Appeal posting restriction</strong>.</p>
  </section>
  <section class="card"><h2>Pilot representatives and demo review targets</h2>
    <p><strong>Primary reviewer:</strong> Demo Safety Representative 01. <strong>Backup reviewer:</strong> Demo Safety Representative 02.</p>
    <ul><li>Child-safety report initial review: demo target within 1 hour.</li><li>Other report initial review: demo target within 24 hours.</li><li>Posting restriction appeal initial review: demo target within 72 hours.</li></ul>
    <p class="notice"><strong>These are dummy pilot values, not response commitments.</strong> The pilot queue is manually reviewed and is not continuously staffed. Actual individuals, coverage, escalation ownership, and targets must be confirmed before launch.</p>
  </section>
  <section class="card"><h2>Child safety contact</h2>${contactSection}</section>
  <p class="small">Pilot note: image and voice moderation automation is not enabled in this prototype. In-app reports are the available reporting path. These standards describe the pilot process and do not claim continuous moderation coverage.</p>
</main></body></html>`;
  return new Response(html, { status: 200, headers: {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  } });
}

export const config = { path: ['/child-safety'] };
