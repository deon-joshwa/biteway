# BiteWay: Complete Guide, Setup to Finish

> **Single-run option:** If you are finishing in one run, follow `RUN_PLAN.pdf` instead of Parts 3 to 5 of this guide. Parts 0 to 2 (setup and repository creation) still apply. Section 16 of `AGENTS.md` lists the rules that change for one run.

This guide is for both people. Read it once from start to finish. After that, you mostly paste prompts into your agent. The manual steps are listed as numbered checklists. Everything else is done by the agent.

---

## Part 0: Who does what, at a glance

| Who | Responsible for |
|---|---|
| Person A (BACKEND) | Everything in `server/`. Tasks marked BACKEND in `docs/tasks.md`. Runs the one-time repository bootstrap. |
| Person B (FRONTEND) | Everything in `client/` and the end-to-end tests. Tasks marked FRONTEND in `docs/tasks.md`. |
| Both | SHARED tasks, the week 0 dry run, and reviewing each other's pull requests. |

How you know who does what:
- `docs/tasks.md` is the board. Each row has one owner.
- Each branch name starts with the owner: `backend/...`, `frontend/...`, `shared/...`.
- Each pull request has a checkbox for the owner.
- Each agent only edits its own folders. If it tries to edit the other side's folders, the pull request checklist and CI will show it, and the agent is told to stop and write a request.

To see what is happening at any time, look at `docs/tasks.md` (status) and `docs/progress.md` (what the last session did).

---

## Part 1: Setup on each computer (one time, about 30 minutes each)

Both people do these steps on their own computer.

1. Install Git from https://git-scm.com.
2. Install Node.js 20 LTS from https://nodejs.org.
3. Install the GitHub CLI from https://cli.github.com.
4. Create a GitHub account if you don't have one. Person B needs a username to give Person A.
5. Install your coding agent (OpenCode or Antigravity). Open it once and sign in.
6. Database: nothing to install. Person A creates the one shared database in Part 2 (step 1a). Person B gets the connection string from Person A.
7. Run `gh auth login`. Choose GitHub.com, HTTPS, and log in through the browser. This is the only step that needs a browser login.
8. Set your git identity:
   ```
   git config --global user.name "Your Name"
   git config --global user.email "you@example.com"
   ```
9. Give your agent permission to run shell commands in the project folder. Each agent has a setting for this (usually "allow commands" or "always allow in this workspace"). Turn it on for `git`, `gh`, `npm`, and `node`. Without this, the agent cannot push.

Check your setup by asking your agent to run: `gh auth status` and `git config --list --show-origin | grep user`. Both should succeed.

---

## Part 2: Create the repository (one time, Person A)

Person A does this step. Person B only accepts an invitation.

1. Create a folder called `BiteWay` and copy the scaffold files into it: `AGENTS.md`, `GUIDE.md`, `README.md`, `.gitignore`, `.env.example`, `.github/`, `docs/`, and `scripts/`.
1a. Create one shared MongoDB Atlas cluster (free tier) at https://www.mongodb.com/atlas. Create a database user, allow network access, and copy the connection string. Put it in `.env` as `MONGODB_URI` (replace the user, password, and cluster in the example). Send the same string to Person B in a private message. Never put it in GitHub, a document, or the chat.
2. Open the folder in your agent and paste this prompt:

   > Read AGENTS.md sections 14 and 15. Run `./scripts/bootstrap-github.sh biteway <Person B's GitHub username> private`. Show me the output. If any step warns, tell me exactly what to do in GitHub settings. Then mark S02 as done in docs/tasks.md on a branch shared/bootstrap, open a pull request, and tell me the link.

   If the agent asks to approve a command, approve it.

3. When the script finishes, it prints the repository link.
4. If it warned about branch protection: GitHub requires a paid plan for branch protection on private repositories. Choose one of these:
   - Upgrade to a paid plan (Team), or
   - Make the repository public by re-running with `public` as the third argument, or
   - Add the rule manually: repository Settings, Branches, Add rule for `main`. Tick "Require a pull request before merging" with 1 approval, "Require status checks to pass" with `checks (server)` and `checks (client)`, and "Block force pushes".
5. Note: the S02 pull request will be reviewed by Person B under Part 4.

Person B:
1. Check your email (or GitHub notifications) for an invitation to the BiteWay repository and accept it. Get the MongoDB connection string from Person A in a private message and put it in your `.env` as `MONGODB_URI`.
2. Clone the repository. Paste this prompt into your agent:

   > Clone the GitHub repository biteway owned by <Person A's GitHub username> into this folder's parent directory, then open it. Run `git status` and show me the result.

---

## Part 3: Week 0 dry run (both, about 1 hour)

This test proves the git flow works before real work starts. Full steps are in `docs/dry-run.md`.

Person A, then Person B, one at a time:

> Read AGENTS.md section 14 and docs/dry-run.md. Run Round 1 of the dry run as the <BACKEND or FRONTEND> agent. Use the commands in section 14, not any other approach. Stop and ask me before merging.

When the other person's agent is ready, the reviewing person says:

> Review PR #<number>. Approve it if CI passed and the only change is the dry-run line. Then merge it with squash and delete the branch.

Then run Round 2 (the protection check). It should fail on purpose.

Any command that doesn't work: the agent writes it into the "Problems found" section of `docs/dry-run.md` and commits it on its branch. Fix the issue, then continue.

When both rounds are done, mark S03 as done. Ask your agent to do this in a branch and open a pull request. The other person approves it.

---

## Part 4: Build the app (weeks 1 to 6)

### The loop you repeat for every task

Each person repeats this loop. Your part is only the prompts. The agent does the work, the git commands, the pull request, and the status update.

Step 1, start work. In your agent:

> Read AGENTS.md sections 9, 14, and 15, and docs/requests.md and docs/progress.md. Pick the next task for my side in docs/tasks.md (owner BACKEND or FRONTEND, status todo, all dependencies done). Claim it, do it, verify it, and open a pull request. Follow the git flow exactly. Tell me the task ID and the pull request link when you finish.

Step 2, the other person reviews. When a pull request is open, the other person says to their agent:

> Review PR #<number>. Check the diff against AGENTS.md and docs/api.md, run the verification loop on that branch, and look at any screenshots. Post your review with `gh pr review`. Approve only if it passes. If not, list the problems and request changes.

Step 3, merge. When the review is approved and CI is green, the owner of the pull request says:

> Merge PR #<number> with squash and delete the branch. Then run `git switch main && git pull --ff-only` and confirm the task status in docs/tasks.md is done.

Step 4, daily sync. Start of each day, paste:

> Rebase my current branch on origin/main, resolve conflicts only in files I own, and tell me if any request in docs/requests.md is blocking me.

### How the two sides stay in step

- When one side needs something from the other, the agent writes a request in `docs/requests.md`. The other agent sees it at the start of its next session (the prompt in Step 1 tells it to check).
- If a request is blocking, the agent for the other side picks it up first.
- The API contract in `docs/api.md` is the shared agreement. Changes to it need a shared pull request approved by both people.

### Sync points (both people together, 30 minutes each)

| End of week | Check together |
|---|---|
| 0 | Both dry-run rounds done. Repository protection works. |
| 2 | Run the app on both computers. Search, filters, and restaurant pages work with seed data. |
| 4 | Place one full order by hand. Staff can move it through every status. |
| 6 | The end-to-end test passes on a fresh database. Read the README on a clean machine and follow it. |

---

## Part 5: Finish (week 6)

1. Ask Person B's agent to write and run the end-to-end test (F09), then open a pull request.
2. Ask Person A's agent to fix any API bugs found by it (B11).
3. Ask either agent to finish the README and update `docs/api.md` statuses (S04).
4. Both people review, approve, and merge the final pull requests.
5. Run the demo checklist from section 14 of `BiteWay_Revised_Blueprint.pdf`.

When everything is merged, ask either agent: "Confirm every task in docs/tasks.md is done on main and list anything not done."

---

## Part 6: Prompt cheat sheet

Copy these into your agent when needed.

| Situation | Prompt |
|---|---|
| Start the day | "Read AGENTS.md and docs/requests.md. Rebase my branch on origin/main. Tell me what is blocking me and what the next task is." |
| Start a task | "Pick the next task for my side in docs/tasks.md and follow AGENTS.md section 14 exactly." |
| Continue after a break | "Read docs/progress.md, my last entry, and continue the task in progress." |
| Review someone's PR | "Review PR #N against AGENTS.md and docs/api.md. Run the verification loop on that branch. Post the review with gh." |
| Merge | "Merge PR #N with squash and delete the branch, then confirm the task is done on main." |
| Something broke in CI | "Read the failing CI log for PR #N with gh run view --log-failed. Fix it on the same branch and push." |
| Stuck on the other side | "Write a blocking request in docs/requests.md for the other side, then pick another task for my side." |
| Check the board | "Summarise docs/tasks.md: what is done, in progress, and blocked, for both owners." |

---

## Part 7: Troubleshooting

- **`gh: command not found`**: reinstall the GitHub CLI and restart the terminal.
- **Push rejected**: run `git fetch origin` then `git rebase origin/main`, then push with `--force-with-lease` on your own branch only.
- **CI fails only on the other side's files**: the pull request should not touch those files. Check `git diff --stat` and remove the change.
- **Merge blocked**: check the pull request page. Usually one of: no approval yet, CI still running, or a branch that is behind main (rebase it).
- **Agent ignores AGENTS.md**: start the prompt with "Read AGENTS.md first and confirm the rules you will follow." If it still ignores them, copy AGENTS.md into `.agent/rules/` in the project.
- **Database connection fails**: check that `MONGODB_URI` in `.env` matches the string Person A sent, and that your IP is allowed under Network Access in Atlas.

Record any new problem and fix in `docs/dry-run.md` under "Problems found" so both agents see it.
