export const config = {
  runtime: "edge",
};

const TARGET_BASE = (process.env.TARGET_DOMAIN || "").replace(/\/$/, "");

const STRIP_HEADERS = new Set([
  "host",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

export default async function handler(req) {
  if (!TARGET_BASE) {
    return new Response(
      "TARGET_DOMAIN is missing in Vercel Environment Variables",
      { status: 500 }
    );
  }

  try {
    const incoming = new URL(req.url);
    const targetUrl = TARGET_BASE + incoming.pathname + incoming.search;

    const headers = new Headers();

    for (const [key, value] of req.headers.entries()) {
      if (STRIP_HEADERS.has(key.toLowerCase())) continue;
      headers.set(key, value);
    }

    const response = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: req.method === "GET" || req.method === "HEAD"
        ? undefined
        : req.body,
      duplex: "half",
      redirect: "manual",
    });

    return new Response(response.body, {
      status: response.status,
      headers: response.headers,
    });

  } catch (e) {
    return new Response(
      "Proxy Error: " + (e?.message || "Unknown error"),
      { status: 502 }
    );
  }
}
