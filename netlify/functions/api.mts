/**
 * Netlify Function that serves the whole Express API at /api/*.
 *
 * The app's routes, KP calculation (pure JS, see server/kp-engine.ts) and the
 * Netlify Blobs data layer all run inside this function, so the site needs no
 * separate backend server.
 */
import type { Config, Context } from "@netlify/functions";
import serverless from "serverless-http";

// Defaults for the serverless deployment (env vars set in the Netlify UI win).
process.env.STORAGE_BACKEND ??= "blobs";
// No-login mode: everyone is signed in as the shared demo user, the same way
// the app behaves locally. Set DEMO_MODE=false in Netlify to require Firebase
// sign-in (that also needs FIREBASE_* service-account variables).
process.env.DEMO_MODE ??= "true";
process.env.NODE_ENV ??= "production";

let handlerPromise: Promise<ReturnType<typeof serverless>> | undefined;

function getHandler() {
  handlerPromise ??= (async () => {
    const { createApp } = await import("../../server/app");
    const { app } = await createApp();
    return serverless(app);
  })();
  return handlerPromise;
}

export default async (req: Request, _context: Context) => {
  const handler = await getHandler();
  const url = new URL(req.url);
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.text();

  const headers: Record<string, string> = {};
  req.headers.forEach((value, key) => { headers[key] = value; });

  const query: Record<string, string> = {};
  url.searchParams.forEach((value, key) => { query[key] = value; });

  const result: any = await handler(
    {
      httpMethod: req.method,
      path: url.pathname,
      rawPath: url.pathname,
      headers,
      multiValueHeaders: {},
      queryStringParameters: Object.keys(query).length ? query : null,
      body: body ?? null,
      isBase64Encoded: false,
      requestContext: {},
    },
    {},
  );

  const out = new Headers();
  for (const [k, v] of Object.entries(result.headers ?? {})) out.set(k, String(v));
  for (const [k, vs] of Object.entries(result.multiValueHeaders ?? {})) {
    for (const v of vs as string[]) out.append(k, String(v));
  }
  const resBody = result.isBase64Encoded ? Buffer.from(result.body, "base64") : result.body;
  return new Response(result.statusCode === 204 || result.statusCode === 304 ? null : resBody, {
    status: result.statusCode,
    headers: out,
  });
};

export const config: Config = {
  path: "/api/*",
};
