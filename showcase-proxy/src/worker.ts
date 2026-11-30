/**
 * Showcase reverse proxy: Cloudflare edge -> DigitalOcean Coolify box (traefik :80).
 *
 * Custom domains (auto-created DNS records in the ashrafulislam.dev zone):
 *   portalsentry.ashrafulislam.dev -> PortalSentry app  (host :3000 via traefik)
 *   runner.ashrafulislam.dev       -> hackentry-runner  (container :8787 via traefik)
 *
 * The origin cannot route by Host header (Workers cannot set Host), so requests
 * are tagged with a secret header; traefik matches `HeaderRegexp` on it and
 * everything else hitting port 80 gets a 404.
 */
interface Env {
  SHOWCASE_PROXY_SECRET: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const secret = env.SHOWCASE_PROXY_SECRET;
    if (!secret) {
      return new Response("proxy not configured", { status: 503 });
    }
    const host = new URL(request.url).hostname;
    let tag: string;
    if (host === "portalsentry.ashrafulislam.dev") {
      tag = `${secret}-app`;
    } else if (host === "runner.ashrafulislam.dev") {
      tag = `${secret}-runner`;
    } else if (host === "hackentry.ashrafulislam.dev") {
      // HackEntry is a static Pages project; proxy it from the same worker
      const target = new URL(request.url);
      target.protocol = "https:";
      target.hostname = "hackentry.pages.dev";
      target.port = "";
      const pageResponse = await fetch(target.toString(), {
        method: request.method,
        headers: request.headers,
        body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
        // @ts-expect-error non-standard redirect mode supported by workers fetch
        redirect: "manual",
      });
      const pageOut = new Headers(pageResponse.headers);
      pageOut.set("X-Proxied-By", "showcase-proxy");
      return new Response(pageResponse.body, {
        status: pageResponse.status,
        statusText: pageResponse.statusText,
        headers: pageOut,
      });
    } else {
      return new Response("not found", { status: 404 });
    }

    const headers = new Headers(request.headers);
    headers.set("X-Showcase-Route", tag);
    // Workers route subrequests by an explicit Host header — dropping it sends
    // the fetch to the URL's IP (the box) instead of looping back into the zone.
    headers.delete("host");
    headers.delete("connection");

    // Cloudflare's egress frontend rejects bare-IP port-80 hosts (error 1003),
    // so the origin is addressed via a nip.io DNS name that resolves to the box.
    const upstream = new URL(request.url);
    upstream.protocol = "http:";
    upstream.hostname = "157.245.154.46.nip.io";
    upstream.port = "80";

    const response = await fetch(upstream.toString(), {
      method: request.method,
      headers,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      // @ts-expect-error non-standard redirect mode supported by workers fetch
      redirect: "manual",
    });

    const out = new Headers(response.headers);
    // Location headers must point back at the public hostname, not the box IP
    const location = out.get("location");
    if (location && location.includes("157.245.154.46")) {
      out.set("location", location.replace(/http:\/\/[0-9.]+(\.nip\.io)?/, `https://${host}`));
    }
    out.set("X-Proxied-By", "showcase-proxy");

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: out,
    });
  },
};
