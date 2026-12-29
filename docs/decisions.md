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
