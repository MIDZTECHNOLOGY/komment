const test = require('node:test');
const assert = require('node:assert/strict');
const { handle, initialStagingState } = require('../server/netlify-staging');
const { CAMPUS } = require('../src/model');

test('staging seed keeps the fictional hot gist and nearby map demos', () => {
  const state = initialStagingState(Date.now());
  assert.ok(state.topics.some(topic => topic.id === 'hot-gist'));
  assert.ok(state.topics.some(topic => topic.id === 'campus'));
});

test('staging API rejects missing demo token before touching Supabase', async () => {
  const previous = { url: process.env.SUPABASE_URL, secret: process.env.SUPABASE_SECRET_KEY,
    service: process.env.SUPABASE_SERVICE_ROLE_KEY, token: process.env.KOMMENT_SYNC_TOKEN };
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SECRET_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.KOMMENT_SYNC_TOKEN;
  try {
    const response = await handle(new Request('https://staging.example/state'));
    assert.equal(response.statusCode, 500);
    assert.match(JSON.parse(response.body).error, /SUPABASE_URL/);
  } finally {
    if (previous.url === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = previous.url;
    if (previous.secret === undefined) delete process.env.SUPABASE_SECRET_KEY; else process.env.SUPABASE_SECRET_KEY = previous.secret;
    if (previous.service === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY; else process.env.SUPABASE_SERVICE_ROLE_KEY = previous.service;
    if (previous.token === undefined) delete process.env.KOMMENT_SYNC_TOKEN; else process.env.KOMMENT_SYNC_TOKEN = previous.token;
  }
});

test('staging state reads and actions use Supabase row compare-and-swap', async () => {
  const previous = { url: process.env.SUPABASE_URL, secret: process.env.SUPABASE_SECRET_KEY,
    service: process.env.SUPABASE_SERVICE_ROLE_KEY, token: process.env.KOMMENT_SYNC_TOKEN, fetch: global.fetch };
  process.env.SUPABASE_URL = 'https://pilot.supabase.test';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_server-only-test-key';
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.KOMMENT_SYNC_TOKEN = 'fictional-demo-token';
  let row = null;
  let writes = 0;
  const supabaseHeaders = [];
  global.fetch = async (url, options = {}) => {
    supabaseHeaders.push(options.headers || {});
    const parsed = new URL(url);
    if (parsed.pathname === '/rest/v1/komment_demo_state' && options.method === 'GET')
      return new Response(JSON.stringify(row ? [row] : []), { status: 200 });
    if (parsed.pathname === '/rest/v1/komment_demo_state' && options.method === 'POST') {
      if (!row) row = JSON.parse(options.body);
      return new Response('', { status: 201 });
    }
    if (parsed.pathname === '/rest/v1/komment_demo_state' && options.method === 'PATCH') {
      const expectedRevision = Number(parsed.searchParams.get('revision').replace('eq.', ''));
      if (!row || row.revision !== expectedRevision) return new Response('[]', { status: 200 });
      const patch = JSON.parse(options.body);
      row = { ...row, ...patch };
      writes += 1;
      return new Response(JSON.stringify([row]), { status: 200 });
    }
    throw new Error('Unexpected Supabase test request: ' + options.method + ' ' + parsed.pathname);
  };
  const auth = { Authorization: 'Bearer fictional-demo-token' };
  try {
    const initial = await handle(new Request('https://staging.example/state?actor=a', { headers: auth }));
    const initialBody = JSON.parse(initial.body);
    assert.equal(initial.statusCode, 200, initial.body);
    assert.ok(initialBody.topics.some(topic => topic.id === 'hot-gist'));
    assert.ok(supabaseHeaders.length > 0);
    assert.ok(supabaseHeaders.every(headers => headers.apikey === 'sb_secret_server-only-test-key'));
    assert.ok(supabaseHeaders.every(headers => !headers.Authorization));

    const acceptRules = { type: 'acceptRules', actor: 'a', data: { version: initialBody.rulesVersion } };
    const accepted = await handle(new Request('https://staging.example/actions', {
      method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(acceptRules),
    }));
    assert.equal(accepted.statusCode, 200, accepted.body);

    const action = { type: 'create', actor: 'a', position: CAMPUS,
      data: { id: 'staging-created-test', title: 'Staging test conversation', point: CAMPUS } };
    const updated = await handle(new Request('https://staging.example/actions', {
      method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(action),
    }));
    assert.equal(updated.statusCode, 200, updated.body);
    assert.ok(JSON.parse(updated.body).topics.some(topic => topic.id === 'staging-created-test'));
    assert.equal(writes, 2);

    const denied = await handle(new Request('https://staging.example/state', { headers: { Authorization: 'Bearer wrong' } }));
    assert.equal(denied.statusCode, 401);
  } finally {
    global.fetch = previous.fetch;
    if (previous.url === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = previous.url;
    if (previous.secret === undefined) delete process.env.SUPABASE_SECRET_KEY; else process.env.SUPABASE_SECRET_KEY = previous.secret;
    if (previous.service === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY; else process.env.SUPABASE_SERVICE_ROLE_KEY = previous.service;
    if (previous.token === undefined) delete process.env.KOMMENT_SYNC_TOKEN; else process.env.KOMMENT_SYNC_TOKEN = previous.token;
  }
});
