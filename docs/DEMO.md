# PortalSentry — Interview Demo Script

> 5-minute walkthrough. Every page verified working. Locally it runs in **sim mode**
> (deterministic, $0, never breaks mid-demo). The deployed site at
> [portalsentry.vercel.app](https://portalsentry.vercel.app) runs **vps mode**:
> it drives the self-hosted browser-use runner at
> [runner.ashrafulislam.dev](https://runner.ashrafulislam.dev) (headful
> Chromium, GLM brain via Fireworks) — real browsing, real chaos survival,
> $0 per run — with automatic sim fallback if the runner is unreachable.
> A self-hosted copy of the app lives at
> [portalsentry.ashrafulislam.dev](https://portalsentry.ashrafulislam.dev) —
> same UI, same audit trail.
> ---

## The 30-second pitch (memorize)

"Hospitals lose hours re-entering the same patient data into payer portals, and
RPA bots break the moment a portal changes — the failed run is right there on
our dashboard. PortalSentry sends a computer-use AI agent instead: it reads the
EHR, fills the portal like a human, **adapts when the portal fights back**, and
— the key design decision — **stops and asks a human before submitting**.
Full audit trail on every run."

---

## The flow (click path + what to say)

### 1. Landing `/` — the problem
**Say:** "Payer portals are adversarial by design — CAPTCHAs, moving buttons,
session timeouts. This is the #1 reason medical staff do data entry by hand."
**Point at:** the RPA-failure story on the landing page.

### 2. Dashboard `/dashboard` — the ops picture
**Say:** "This is the ops view. Median time to submit: 2m14s vs 38 minutes
manually. And look — yesterday an RPA script failed overnight when the portal
UI changed. That failure mode is exactly what AI vision removes."
**Point at:** "Chaos survival 0/8" panel — it fills in as runs happen.

### 3. Queue → Patient EHR `/queue` → `/patient/john-doe`
**Say:** "John Doe, total knee replacement, surgery in 48 hours — SLA at risk.
Here's the EHR side: demographics, ICD-10 M17.11, CPT 27447, medical-necessity
notes. Coasty reads from here — nobody re-types anything."

### 4. Mission Control `/mission` — LAUNCH THE RUN ⭐
**Click:** patient "John Doe" → **Launch PortalSentry**.
**Narrate while it plays:**
- *Reading EHR* → "It's extracting the fields itself."
- *Opening portal / filling form* → "Watch the browser view — that's the agent
  actually seeing the screen. Every action streams into the log."
- *Chaos hits* → "The portal just moved the submit button. An RPA script dies
  here. The agent re-reads the screen and adapts."
- *Paused for human review* → "And here's the part I care most about: **the
  agent never submits a medical claim on its own.** It stops and asks."

### 5. Approve → Submit
**Click:** **Approve & Submit** (approval gate panel).
**Say:** "Human approval is recorded with a name and timestamp, then the run
resumes — same mechanism I use with the real API: the run pauses server-side
and `POST /runs/{id}/resume` continues it."
**Result:** reference number captured on the confirmation + report.

### 6. Audit report `/report/latest`
**Say:** "Every run gets a full audit trail: steps, chaos events, what the
agent saw, who approved, the reference number. This is what makes it
deployable in a hospital — compliance isn't a feature you bolt on later."

### 7. Bonus: the adversarial portal, live `/portal`
Open the portal in its own tab. The **Chaos Engine** sidebar fires events
manually: move submit, relabel fields, session-timeout modal, hidden field,
shuffled dropdown, validation surprise.
**Say:** "I built the portal to break automation on purpose. Try to break the
agent with it."

---

## The engineering story (when they ask "how?")

**Four modes, one contract** (`src/lib/coasty.ts`, `src/lib/live-run.ts`, `src/lib/vps-run.ts`):
| Mode | When | Cost |
|---|---|---|
| `sim` | Deterministic demo — no key needed | $0 |
| `test` | Coasty sandbox keys — real API lifecycle, mocked VMs, CI-safe | $0 |
| `live` | Real Coasty run on a managed cloud desktop | ~$0.05/step |
| `vps` | `VPS_RUNNER_URL` + `VPS_RUNNER_KEY` set — self-hosted browser-use runner | $0/run, LLM tokens only |

**Live flow:** `POST /v1/machines` (provision, TTL as billing safety net) →
poll to `running` → `POST /v1/runs` with `on_awaiting_human: "pause"` →
poll `/log` + `/screenshots` with client-side cursors → human approves →
`POST /runs/{id}/resume` → reference parsed from `result.summary` →
`POST /cancel` + `DELETE /machine` teardown.

**VPS mode (self-hosted brain):** when the app is deployed with `VPS_RUNNER_URL` + `VPS_RUNNER_KEY` (the VPS deployment), Launch drives a browser-use agent running in Docker on the VPS — headful Chromium under Xvfb, GLM (Fireworks) as the brain. The banner shows **VPS**, the TopBar pill reads **Runner self-hosted**, and the browser pane is captioned **browser-use VPS browser**. Same three beats: EHR read → fill + chaos → pause at "await human approval" → Approve & Submit → `Reference number captured: …`. If the runner is busy (single slot), the UI says so instead of failing silently.

**Details worth naming if pushed:**
- Runs are polled, not streamed — serverless functions have hard time caps;
  cursors (`after_step`, `after_index`) make every poll stateless and cheap.
- A failed run omits `result.summary` entirely — the client guards that and
  falls back to the run log.
- Chaos events are recorded on the audit trail, so "the portal moved the
  button" is *evidence*, not an anecdote.
- Synthetic patients only — no real PHI anywhere in the demo.

---

## Likely questions & answers

**"What if the AI fills a field wrong?"** — It can; that's why submission is
human-gated by design. The pause isn't a demo trick, it's the deployment
posture for clinical work.

**"Why an agent over an API integration?"** — Most payer portals have no
public API. If there were an API, we'd use it. The agent is for the long tail
of portal-only payers.

**"Cost per run?"** — ~30–60 steps ≈ $1.50–3.00 live; sandbox mode is free.
Compare with 38 minutes of staff time.

**"What happens when it's done?"** — Reference number + full report, and the
queue status flips to Submitted automatically.

**"Is the demo real?"** — Be direct: "The deployed demo at portalsentry.vercel.app drives a real self-hosted browser-use runner at runner.ashrafulislam.dev — a real Chromium on my own VPS with a GLM brain, $0 per run — and falls back to a choreographed sim when the runner is unreachable, so it never breaks in front of you. The live integration is in `vps-run.ts` — same UI, same contract. There's also a self-hosted copy of the app at portalsentry.ashrafulislam.dev." Also worth naming: the runner-side fixes that make reasoning LLMs work (`max_tokens` 8192 so structured output never truncates; `llm_timeout` 180s so GLM thinking doesn't time out).

---

## Emergency fallbacks

- **Wifi dies:** everything is client-side in sim mode — localhost works offline.
- **Runner down mid-demo:** the deployed app degrades to the choreographed sim automatically and flags it honestly; a self-hosted app copy at portalsentry.ashrafulislam.dev is a second live option, and local sim still works offline.
- **Time cut to 2 minutes:** dashboard → mission control launch → approval gate → report. Skip the rest.
- **They want live proof:** launch a run at portalsentry.vercel.app — it drives the real VPS browser through runner.ashrafulislam.dev — or point at the self-hosted instance.
