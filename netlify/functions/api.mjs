import staging from '../../server/netlify-staging.js';

export default async function api(request, context) {
  const path = new URL(request.url).pathname;
  const result = path.startsWith('/images/')
    ? await staging.handle(request, { route: '/images/:id', id: context.params.id })
    : path.startsWith('/voice/')
      ? await staging.handle(request, { route: '/voice/:id', id: context.params.id })
      : await staging.handle(request);
  return new Response(result.body || null, { status: result.statusCode, headers: result.headers });
}

export const config = {
  path: ['/state', '/actions', '/media-upload', '/images/:id', '/voice/:id'],
};
