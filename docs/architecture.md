# Architecture

A high-level tour of how PortalSentry works, from the click on **Launch** to a human approval and a confirmation reference number read off the payer's confirmation page.

```mermaid
graph TD
    A[User clicks\nLaunch PortalSentry] --> B[/mission page\nuseLiveStream]
    B --> C{coastyMode\nvps / live / test / sim}
    C -->|sim| E[useSimRunner\nchoreographed plan]
    C -->|live or test| F[POST /api/run/start\nstartLiveRun in live-run.ts]
    C -->|vps| FV[POST /api/run/start\nstartVpsRun in vps-run.ts]
    FV --> IV[POST runner /runs\nmode: priorauth\nbrowser-use agent]
    IV --> K
    F --> G[POST /v1/machines\nprovision managed desktop]
    G --> H[GET /v1/machines/id\npoll until running]
    H --> I[POST /v1/runs\non_awaiting_human=pause]
    I --> K[POST /api/run/id/status\npoll every 3s with cursors]
    K --> J1[GET /v1/runs/id\nrun status + result]
    K --> J2[GET /v1/runs/id/log\nafter_step cursor]
    K --> J3[GET /v1/runs/id/screenshots\nafter_index cursor]
    K --> J4[GET runner /runs/id\n+ /screenshot\nvps mode]
    J1 --> L[Zustand run store\nsteps + phases + screenshots]
    J2 --> L
    J3 --> L
    J4 --> L
    L --> M[Mission Control UI\nleft / center / right panes]
    I --> N[/portal?chaos=auto&live=1\nAdversarial payer portal]
    I --> O[/patient/john-doe\nSynthetic EHR]
    N --> P{Run paused\nawaiting_human}
    P -->|human approves| Q[POST /v1/runs/id/resume\nagent submits]
    Q --> R[Confirmation ref AC-…\nparsed from result.summary]
    R --> S[Audit report\nsteps + chaos + approval]
```

## Four modes, one contract

| Mode | Trigger | Behavior | Cost |
| --- | --- | --- | --- |
| **vps** | `VPS_RUNNER_URL` + `VPS_RUNNER_KEY` set | Real browser-use agent on a self-hosted VPS runner (headful Chromium under Xvfb), any LLM the runner env points at | $0 per run — LLM tokens only |
| **live** | `COASTY_API_KEY` = `sk-coasty-live-*` | Real run on a managed Coasty cloud desktop | ~$0.05/step |
| **test** | `COASTY_API_KEY` = `sk-coasty-test-*` | Identical lifecycle against Coasty's sandbox (mocked VMs, deterministic runs) | $0 |
| **sim** | No key — **or** fallback when the API is unreachable | Choreographed narrative replays server-side into the same registry the UI polls | $0 |

The mode banner is honest by construction: the server resolves `coastyMode` (runner env first, then key prefix), and the client renders the matching badge (VPS / LIVE / TEST / sim).

## Live run path

1. **Provision** — `POST /v1/machines` with `os_type: linux`, `desktop_enabled: true`, and a TTL (a safety net so an abandoned machine can never bill indefinitely).
2. **Wait for ready** — poll `GET /v1/machines/{id}` until `running` (async, ~30–90s).
3. **Start the durable run** — `POST /v1/runs` with `cua_version: v5`, `on_awaiting_human: "pause"`, and explicit `awaiting_human_timeout_seconds`. The task tells the agent to read the EHR, fill every portal field, then **stop and request human handoff before submitting**.
4. **Supervise** — Mission Control polls `/api/run/{id}/status` every 3s with `after_step` / `after_index` cursors. The handler is stateless (required on serverless) and mirrors progress into the run registry for the audit endpoints.
5. **Human gate** — the run enters `awaiting_human`; the approval gate unlocks. Approving calls `POST /v1/runs/{id}/resume`, which releases the agent to click Submit.
6. **Capture** — the confirmation reference (`AC-…`) is parsed from `result.summary` — deliberately *only* the result, never the task text (which contains an example reference).
7. **Teardown** — `POST /v1/runs/{id}/cancel` + `DELETE /v1/machines/{id}`; the TTL backstops this if the process dies.

Cost: ~30–60 steps ≈ $1.50–3.00 per live run. Test keys never bill.

## Self-hosted runner run path (vps)

Mode `vps` swaps the Coasty cloud for a browser-use runner the operator owns — same app, same UI, same audit contract. Detection is env-driven: if `VPS_RUNNER_URL` and `VPS_RUNNER_KEY` are set, the server prefers the runner.

1. **Start** — `startVpsRun` POSTs `{mode: "priorauth", ehrUrl, portalUrl}` to the runner's `/runs`. The runner builds the same master prompt (read EHR → fill every field → pause before submit → report the reference) via `build_priorauth_task`.
2. **Brain** — the runner's LLM is whatever its env points at (GLM via Fireworks in this deployment). `max_tokens ≥ 8192` and `llm_timeout = 180s` keep reasoning models from truncating their structured output or timing out mid-thought.
3. **Supervise** — `/api/run/{id}/status` proxies the runner's `GET /runs/{id}` (timeline → log steps) and `GET /runs/{id}/screenshot` (data-URL frames), mirroring everything into the same registry as the Coasty path, so Mission Control and the audit report cannot tell the difference.
4. **Human gate** — the agent pauses with the exact phrase "await human approval"; Approve POSTs the runner's `/resume`; cancel DELETEs the run.
5. **Capture** — the reference is parsed from the final summary (`Reference number captured: …`); a literal `NONE` is rejected.

The runner allowlist controls where the agent may browse; runs are single-slot (`MAX_CONCURRENT=1`) and a busy runner answers 429, surfaced as a friendly "runner busy" message. Cost: $0 per run — LLM tokens only.

## Sim run path

A deterministic choreographed plan replays the same narrative — including every chaos event — into the same in-memory run registry, so the audit/status endpoints see a real run. It is also the **fallback**: if the live start fails (API outage, network, wallet gate), `/api/run/start` degrades to sim and flags `fallback: true` so the UI can say so honestly. A demo never 502s in front of an audience.

## Three design postures

The app uses three deliberately different visual languages per context:

- **Posture A — Dark Ops** (Home, Queue, Mission, Report, Settings). Linear-style near-black canvas, hairline borders, no shadows, lavender brand accent. Calm professional-for-engineer.
- **Posture B — Warm Clinical** (Patient Detail). Headspace-style warm cream, generous radii. Trust posture for reading clinical data.
- **Posture C — Ugly Legacy** (Chaos Portal). Deliberately dated 2010-era payer portal — Arial, sharp corners, blue gradients. The visual contrast with the polished ops screens **is** the demo.

## Why two-tier env

`COASTY_API_KEY` is server-only — never ships to the browser bundle. The client sees only the resolved public mode (auto-detected from the key prefix, optionally pinned with `NEXT_PUBLIC_COASTY_MODE`), so the "Coasty connected" pill never leaks the key and never lies about the mode. The same is true for the runner pair: `VPS_RUNNER_URL` / `VPS_RUNNER_KEY` are server-only, and the browser only sees the resolved `vps` mode.

## Why the base-URL fallback chain

Coasty's agent needs an absolute URL to visit. We don't want `VERCEL_URL` (which varies per preview deployment) or a missing env var to send the agent somewhere unintended. The fallback chain in `lib/url.ts` is: `NEXT_PUBLIC_BASE_URL` → `NEXT_PUBLIC_PRODUCTION_URL` → `VERCEL_PROJECT_PRODUCTION_URL` → hard-coded production URL → localhost. `/api/debug/env` prints the resolved value and everything that contributed to it.
