# Chaos Events — The Six Adversarial UI Mutations

The `/portal` page is intentionally wired to deliver six UI mutations during a live Coasty run. Each one would defeat a selector-based RPA script. Coasty recovers from all six because it **reads the screen and decides what to do next**, not what its last selector told it to do.

| # | Event | What happens | Why a script breaks | Coasty's recovery |
|---|-------|--------------|---------------------|-------------------|
| 1 | **Move submit button** | Submit teleports from bottom-right → top-left corner. | Hardcoded coordinates. | Searches by the visible button label "Submit". |
| 2 | **Label change** | "Member ID" → "Subscriber Number" mid-fill. | Label-based selectors. | Confirms the field by position + insurance context, not label text. |
| 3 | **Modal interruption** | "Session timeout — Continue?" modal unboxes over the form. | Unexpected overlay blocks inputs. | Identifies modal by text, clicks "Continue session", resumes fill. |
| 4 | **Hide field** | "Service Date" collapses behind an "Additional scheduling information ▸" accordion. | Field is no longer in the DOM tree. | Reads collapsed section label, clicks to expand, re-confirms value. |
| 5 | **Dropdown shuffle** | Ordering Provider list reordered. | Index-based option selection picks the wrong name. | Selects by visible text content, not by option index. |
| 6 | **Validation surprise** | Member ID rejected; format hint appears: `XXX-XXXXXXX`. | Stale-value assumption. | Reads validation hint, reformats `AC123456789 → AC-123456789`, re-submits. |

The portal has both **automatic** triggering (`?chaos=auto` query param) and a manual "Fire event manually" panel so you can demo any single event in isolation.
