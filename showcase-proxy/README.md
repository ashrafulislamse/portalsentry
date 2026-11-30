# showcase-proxy

Cloudflare Worker that gives the DigitalOcean demo box permanent hostnames on
`ashrafulislam.dev` without needing DNS-record access:

- `portalsentry.ashrafulislam.dev` -> PortalSentry Next.js app (host port 3000)
- `runner.ashrafulislam.dev` -> hackentry-runner (container port 8787)

## How it works

1. Attaching the worker custom domains auto-creates proxied DNS records in the
   `ashrafulislam.dev` zone (`workers_routes` permission).
2. The worker forwards each request to the box's traefik (Coolify proxy) on
   port 80, tagging it with a secret `X-Showcase-Route` header.
3. Traefik (`/data/coolify/proxy/dynamic/showcase.toml` on the box) matches
   `HeaderRegexp` on that header and routes to the app or the runner. Requests
   without the header get a 404, so the relay is not publicly discoverable.

Workers cannot set the `Host` header on subrequests, which is why routing uses
the tagged header instead of hostnames.

## Deploy

```sh
npm install
npx wrangler secret put SHOWCASE_PROXY_SECRET   # value lives on the box: /root/.showcase-proxy-secret
npm run deploy
```

If the runner container is ever recreated on the box, re-attach it to the
Coolify network: `docker network connect coolify hackentry-runner`.
