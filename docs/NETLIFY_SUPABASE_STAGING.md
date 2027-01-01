# Netlify + Supabase staging

This staging service uses the existing `komment-pilot` Supabase project and fictional demo data. It is a shared prototype backend, not production authentication or a production security boundary.

## What is prepared in the repository

- Netlify builds the Expo web export and exposes the API at `/state`, `/actions`, `/media-upload`, `/images/:id`, and `/voice/:id`.
- Supabase stores one JSONB snapshot row with a database revision. Updates use compare-and-swap so two clients do not silently overwrite each other.
- Media lives in a private Supabase Storage bucket. Netlify creates signed upload/download URLs so media bytes bypass the Netlify function request-size limit.
- The existing Android/Expo and web client retain the same state/action contract. For a hosted base URL, media uploads use signed `PUT` requests; local demo sync keeps its existing upload route.

## Supabase schema

Run [`supabase/migrations/20270101000000_staging_demo.sql`](../supabase/migrations/20270101000000_staging_demo.sql) in the SQL Editor for the `komment-pilot` project. It creates the global demo snapshot table and private media bucket, and grants the server-only `service_role` the select/insert/update privileges the API needs. It keeps `anon` and `authenticated` revoked and does not insert any real user data. Re-run the migration if the table already exists so the `service_role` grant is applied.

## Netlify environment

Set these in the Netlify site's environment variable settings, with Functions scope:

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Project URL shown on the Supabase dashboard |
| `SUPABASE_SECRET_KEY` | Server-only Supabase secret key. If the project only has legacy keys, use `SUPABASE_SERVICE_ROLE_KEY` instead. |
| `KOMMENT_SYNC_TOKEN` | Long random demo token shared with the preview client |

Never prefix the Supabase secret with `EXPO_PUBLIC_`, put it in a client `.env`, or commit it. Keep the demo token separate from the Supabase key; the demo token is shipped inside preview builds and is not production auth.

The Netlify build settings come from `netlify.toml`. The function needs the Netlify Functions runtime and the staging variables above; it does not need a paid plan feature.

## Client environment

For the hosted Android/web preview, set:

```env
EXPO_PUBLIC_KOMMENT_API_URL=https://<the-netlify-site-domain>
EXPO_PUBLIC_KOMMENT_SYNC_TOKEN=<same value as KOMMENT_SYNC_TOKEN>
```

The API URL is public. Set both public variables in the Expo environment used by the preview build as well as local `.env` when testing locally.

## Staging limits

- Only fictional seed/demo accounts and content belong here.
- The shared demo token does not identify or authorize real users.
- Supabase Free has finite database, storage, and egress quotas and may pause an inactive project. Keep an eye on dashboard usage; no paid upgrade or card is part of this setup.
- Deploy the API only after the schema and server environment are in place. Then verify `/state` from a laptop and Android over separate networks before setting the client URL.
