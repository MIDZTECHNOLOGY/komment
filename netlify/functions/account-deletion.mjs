const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

export default async function accountDeletionPage() {
  const configuredContact = (process.env.EXPO_PUBLIC_ACCOUNT_DELETION_CONTACT || '').trim();
  const demoContact = 'account-deletion-demo@example.com';
  const contact = configuredContact || demoContact;
  const isDemoContact = !configuredContact || configuredContact === demoContact;
  const subject = encodeURIComponent('Request to delete my komment account');
  const body = encodeURIComponent('Please contact me about deleting my komment account.\n\nAccount email or phone: \n\nI understand that account ownership must be verified before deletion.');
  const contactLink = `mailto:${encodeURIComponent(contact).replace(/%40/gi, '@')}?subject=${subject}&body=${body}`;
  const safeContactLink = escapeHtml(contactLink);
  const notice = !isDemoContact
    ? '<p>We will verify that you own the account before processing the request. Do not send passwords, verification codes, or identity documents by email.</p>'
    : `<p class="notice"><strong>Demo contact only:</strong> ${escapeHtml(contact)} is not monitored. Replace this address with the monitored account-deletion contact before store submission.</p>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Account deletion · komment</title>
<style>
  :root{color-scheme:dark;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#151124;color:#f5f1ff}
  body{margin:0;padding:32px 18px 56px}.page{max-width:720px;margin:0 auto}.brand{color:#b092ff;font-weight:700;text-decoration:none}
  h1{font-size:clamp(2rem,6vw,3rem);margin:28px 0 10px}h2{font-size:1.25rem;margin:26px 0 8px}
  p,li{color:#c2b8d4;line-height:1.7}.card{background:#241b37;border:1px solid #3a2e50;border-radius:18px;padding:22px;margin-top:18px}
  a{color:#b092ff}.button{display:inline-block;margin-top:12px;padding:14px 20px;border-radius:999px;background:#6842db;color:white;text-decoration:none;font-weight:700}
  .notice{border-left:4px solid #ff65ae;background:#2a2039;padding:14px 16px;border-radius:10px}.small{font-size:.9rem;color:#a99dbb}
</style></head><body><main class="page">
  <a class="brand" href="/">komment</a><h1>Request account deletion</h1>
  <p>You can remove signed-in account data or guest-session data from <strong>Settings → Account deletion</strong>. If you cannot access the app, use the request link below.</p>
  <section class="card"><h2>Request deletion by email</h2>
    <p>Send a request from the email address or phone contact associated with the account. We must verify account ownership before acting. Never include your password, one-time code, or identity documents.</p>
    ${notice}
    <a class="button" href="${safeContactLink}">Email account-deletion support</a>
  </section>
  <section class="card"><h2>What deletion removes</h2>
    <p>For the pilot account, deletion removes its profile and profile photo, group messages and membership, private conversations, join requests, reactions, blocks, read markers, and account-linked report or appeal records from active app state.</p>
    <p>The pilot removes linked report and appeal records from active app state. It has no configured legal-retention exception, external-request processing window, or backup-expiry schedule. Those details must be decided and published before launch.</p>
  </section>
  <p class="small">The pilot uses demo accounts and does not verify real identities. External-request processing time is not configured. The public contact must be replaced, monitored, and tested before store submission. Read the <a href="/privacy">privacy policy</a>.</p>
</main></body></html>`;
  return new Response(html, { status: 200, headers: {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  } });
}

export const config = { path: ['/account-deletion'] };
