# Decisions log

Append only. Record every dependency outside AGENTS.md section 5, every deviation from the spec, and every assumption that changes behaviour. Format:

## YYYY-MM-DD | <BACKEND or FRONTEND or SHARED> | <short title>
- Decision:
- Reason:
- Affects:

## 2026-12-29 | SHARED | Keep biteway private without branch protection
- Decision: Keep the repository private on the free GitHub plan with no branch protection rule on main. Agents follow the no-push-to-main and squash-merge rules by discipline.
- Reason: Branch protection API returned 403 (upgrade to GitHub Pro or make the repository public). Owner chose to stay private instead of making the repo public.
- Affects: S02 (protection part waived), AGENTS.md section 14.8. Revisit if the plan is upgraded or the repo goes public.

## 2026-12-29 | SHARED | Switch biteway to public and enable branch protection
- Decision: Supersedes the previous entry. Make the repository public and apply branch protection on main: PR + 1 approval required, status checks checks (server) and checks (client) required and branch must be up to date, force pushes and deletions blocked, enforce_admins false.
- Reason: Owner reversed the keep-private choice so protection is available on the free plan (private repos returned 403). Verified before switching that no secrets are tracked (.env never committed; .env.example holds placeholders only).
- Affects: S02 now fully complete including protection; AGENTS.md section 14.8 active. PR approval required before merge; owner bypass (enforce_admins false) covers PR #1 whose CI cannot pass until B00/F00 add package lockfiles.
