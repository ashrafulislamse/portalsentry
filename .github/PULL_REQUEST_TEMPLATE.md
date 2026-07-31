## What changed

One sentence per file, or a short paragraph for the whole PR.

## Why

What's the motivation or bug being fixed? Link any relevant issue.

## How I tested

- [ ] `npm run dev` boots cleanly
- [ ] Mission Control completes a sim run end-to-end
- [ ] (live mode) `curl /api/debug/probe-portal` shows `has_login_wall: false`
- [ ] Screenshot attached for any UI change

## Screenshots / recordings

If the change touches the UI, include a before/after.

## Checklist

- [ ] No new dependencies without justification
- [ ] No real patient data introduced (synthetic only)
- [ ] No real payer portal URL targeted (the demo's own `/portal` only)
- [ ] Tests added for non-trivial logic, or a manual test plan documented
