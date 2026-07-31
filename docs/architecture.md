# Architecture

A high-level tour of how Coasty Rescue works, from the URL the user clicks to the moment Coasty reads a confirmation reference number off screen.

```mermaid
graph TD
    A[User clicks\nLaunch Coasty Rescue] --> B[/mission page\nuseLiveStream]
    B --> C{LIVE\nor SIM?}
    C -->|live| D[/api/run/live-stream SSE/]
    C -->|sim| E[useSimRunner\nchoreographed plan]
    D --> F[startLiveRun\nlive-run.ts]
    F --> G[POST /v1/tasks\nCoasty Task API]
    G --> H[Coasty provisionsephemeral desktop\n+ shared OS browser]
    H --> I[GET /v1/runs/id\npoll status]
    H --> J[GET /v1/runs/id/screenshots\npoll base64 PNGs]
    I --> K[SSE eventstype=phase / step /\nscreenshot / coasty /\nchaos / error]
    J --> K
    K --> L[Zustand run store]
    L --> M[Mission Control UI\nleft / center / right panes]
    H --> N[/portal?chaos=auto&live=1\nAcme Insurance 2010-vibe]
    H --> O[/patient/john-doe\nSynthetic EHR]
    N --> P[/portal/confirmation?ref=AC-…\nCapture reference number]
    P --> Q[Report: mission.complete\nReference: AC-0842-4523]
```

## Two run paths

### Live

The agent runs on a Coasty-provisioned cloud desktop. The browser opens our `/portal` URL, fills the form, navigates through the chaos events, submits, and reads the reference number off `/portal/confirmation`. We poll `GET /v1/runs/{id}` for status and `GET /v1/runs/{id}/screenshots` for the animated browser view in Mission Control.

Cost: ~$0.05/step × ~30 steps ≈ $1.50 per run. Test keys (`sk-coasty-test-*`) never bill.

### Sim

A deterministic choreographed plan replays the same narrative at zero cost. This is the default when `COASTY_API_KEY` is missing or when the live API is unreachable.

The sim path also writes its steps to the in-memory run registry, so all of the audit / status endpoints see a real run even if the demo viewer never opens Mission Control. Useful for tests / screenshots / the demonstration reel.

## Three design postures

The app uses three deliberately different visual languages per context:

- **Posture A — Dark Ops** (Home, Queue, Mission, Report, Settings). Linear-style near-black canvas, hairline borders, no shadows, lavender brand accent. Calm professional-for-engineer.
- **Posture B — Warm Clinical** (Patient Detail). Headspace-style warm cream, generous radii. Trust posture for reading clinical data.
- **Posture C — Ugly Legacy** (Chaos Portal). Deliberately dated 2010-era payer portal — Arial, sharp corners, blue gradients. The visual contrast with the polished ops screens **is** the demo.

## Why two-tier env

`COASTY_API_KEY` is server-only — never ships to the browser bundle. The client only sees `NEXT_PUBLIC_COASTY_MODE` (`"live" | "sim"`), which the server resolves at request time. Mission Control's "Coasty connected" pill reflects this safely.

## Why hard-coded base URL

Coasty's browser needs an absolute URL to visit. We don't want `VERCEL_URL` (which varies per preview deployment) or a missing env var to send the agent to a different / unintended URL. The fallback chain in `lib/url.ts` ends in a hard-coded production URL: `https://web-two-rouge-80.vercel.app`. Set `NEXT_PUBLIC_PRODUCTION_URL` (or `NEXT_PUBLIC_BASE_URL`) to override.

See `DEPLOY_URL_FIX.md` (inside `web/`) for the full troubleshooting flow.
