# Claude Code — SH-D21 Final Check & Merge Handoff

## Scope
SH-D21a–SH-D21v only (22 button-audit test files). This handoff does not authorize edits outside the existing `manifest.allowed_files` list, production database writes, deployment, push, or PR.

## Work already performed
- Reviewed the 22 D21 test scripts and hardened safety classification.
- Moved confirmed write/financial actions to `danger` (presence/enabled check only; never click): group assignment commit, commission approvals, invoice collection, commission zeroing, import-to-system, return creation, and coupon approval.
- Kept modal-opening actions such as review/withdrawal forms in `safe` where opening the form itself does not commit the transaction.
- Conservatively isolated the supplier-quote import flow and the general download action where the full page source was not included in this delivery.
- `node --check`: PASS 22/22.
- `manifest.allowed_files` remains unchanged and matches the delivered `files/` tree exactly (102/102). `manifest.done=false` and `status=partial` remain intentional.

## Required final verification on the exact baseline
1. Confirm repository HEAD is exactly `093d83b4` and version is `gmt-v20261215b212`.
2. Confirm the baseline contains the original `tests/harness/h.js`, `tests/harness/mock.py`, and the Playwright installation expected by `tests/harness/README.md`. These dependencies were not included in this partial delivery; do not fabricate replacements.
3. Run all 22 `t_btn_*.js` scripts against the local HTTP server and mock database only. Never point them at production Supabase or live customer data.
4. Review every `unreachable`, `dangerousMissing`, `errors`, and `possiblyDead` result. A test process exit of zero is not sufficient if `possiblyDead` is non-empty.
5. Confirm that safe-button clicks do not create database writes; keep all `danger` buttons unclicked.
6. Inspect the final diff against the exact baseline, confirm only allowlisted paths changed, and preserve the package's baseline fingerprints and version/cache rules.
7. Update D21 statuses only from actual run evidence. Do not set `manifest.done=true` or close SH-61 unless every SH-61 item independently meets its closure criteria.

## Current status
D21 scripts are prepared and syntax-checked, but browser execution is **NOT RUN** in this delivery environment because `h.js`/`mock.py` are absent from the delivered snapshot and Playwright is unavailable in the runtime. Final browser verification and merge remain with Claude Code.
