# Week 0 dry run

> Skipped in single-run mode (AGENTS.md section 16). Use this file only for a multi-day project.

Run this once before phase 0 starts. Its purpose is to find broken commands, missing permissions, or branch protection problems while nothing is at stake. Record any problem at the bottom of this file.

## Round 1: normal flow

Each agent does this on its own machine, one after the other, not at the same time.

1. Ask the agent: "Read AGENTS.md section 14 and run the dry run in docs/dry-run.md, Round 1, as the BACKEND agent" (or FRONTEND).
2. The agent creates branch `shared/dryrun-<your-name>` from `origin/main`.
3. It appends one line to this file with the date and its name, then commits only that file.
4. It pushes the branch and opens a pull request with `gh pr create`.
5. The other person says to their agent: "Review PR #<number> and approve it if CI passes and the change is only the dry-run line."
6. The agent runs `gh pr review <number> --approve`, then `gh pr merge <number> --squash --delete-branch`.
7. The agent confirms with `git switch main && git pull --ff-only` that the line is on `main`.

Expected result: the line is on `main`, the branch is deleted, and CI ran on the pull request.

## Round 2: protection check

This round should fail on purpose. It proves the rules are enforced.

1. The agent creates branch `shared/dryrun-protection-<your-name>` and adds one line.
2. It opens a pull request and tries to merge it without approval.
3. Expected result: GitHub refuses the merge because one approval is required. If the merge succeeds, branch protection is not on. Stop and fix it in the repository settings.
4. Close the pull request with `gh pr close <number> --delete-branch`.

## Problems found

Record anything that did not work, with the exact command and error. The next session reads this section.

<!-- Example:
- 2025-01-10 | BACKEND | `gh pr merge` asked for a merge strategy. Fixed by adding `--squash`.
-->
