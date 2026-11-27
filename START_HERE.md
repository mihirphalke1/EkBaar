# START HERE: EkBaar Round 2 build kit

This kit lets one Claude Code session build EkBaar almost on its own. The main session acts as project manager and hands work to 8 specialist subagents one at a time. You step in at 3 short checkpoints, push code, deploy, record the video and submit.

Deadline: **30 Nov 2026, 11:59 pm IST, one submission only.** Plan to be done on the night of 29 Nov.

## What is in the kit
| Path | What it is |
|---|---|
| `CLAUDE.md` | Project rules every session follows (non-negotiables, stack, commands) |
| `.claude/settings.json` | No co-author trailers, auto-accept edits, safe command allow/deny lists, auto-format hook |
| `.claude/agents/` | 8 subagents: scaffold-release, rules-engine, parser-voice, ui-asha, ui-anm-reports, qa-verifier, docs-readme, deck-writer |
| `.claude/commands/` | `/autopilot`, `/phase N`, `/verify`, `/handoff`, `/resume`, `/ship` |
| `docs/` | The specs the agents build from: product, rulebook (real NHM amounts), parser (with 37 test sentences), UI design system, print formats, seed data, README, 5-slide deck, demo script, deploy, checklist, references |
| `scripts/` | `setup-git.sh` (you run once), `commit.sh` (the only way code gets committed), `verify.sh` (judge-style startup test), `final-check.sh` (pre-submission gate) |
| `.githooks/commit-msg` | Strips any AI co-author lines and blocks the commit if one remains |
| `STARTER_PROMPT.md` | The one prompt that starts everything |
| `KICKOFF_PROMPTS.md` | Every other prompt you may need |
| `LOGS.md` | Shared build log: every agent writes what it did and how it works, in plain words |
| `docs/DESIGN_FOR_SUNITA.md` | Who we design for and the 7-question "Sunita test" every screen must pass |
| `docs/WISPR_FLOW.md` | How the Flow app and the Wispr Flow API are both used |

## Setup (about 15 minutes)
1. **Install / check**: Node 22 (20.9 or newer), Git, Docker Desktop (open it so it is running), and Claude Code updated to the latest version (`claude --version`). Optional: `brew install poppler` for the deck text check.
2. **Create the repo** on GitHub named `ekbaar` (private for now; you make it public before submitting). Clone it:
   ```
   git clone https://github.com/mihirphalke1/ekbaar.git && cd ekbaar
   ```
3. **Copy the kit in, including hidden folders** (the dot matters):
   ```
   cp -R ~/Downloads/ekbaar-starter-kit/. .
   ```
4. **Lock authorship to you** (use the email on your GitHub account):
   ```
   bash scripts/setup-git.sh "Mihir Mahesh Phalke" "mihirphalke@gmail.com"
   ```
   Option: add `--keep-tooling-local` at the end to keep the build-tool files (CLAUDE.md, .claude/, these guides, BUILD_PLAN and STATE) out of the public repo. The app, README, deck and specs are committed either way. If the hackathon ever asks you to disclose tools, include them.
5. **Personal backstop** (one time): add this to `~/.claude/settings.json` (create the file if needed):
   ```json
   { "attribution": { "commit": "", "pr": "" } }
   ```
6. **Keys (optional, the app works without them)**: `cp .env.example .env`, then paste your **Wispr Flow API key** (platform.wisprflow.ai > API Keys) into `WISPR_API_KEY`, and optionally a free Gemini key (aistudio.google.com) into `GEMINI_API_KEY`. Claude Code is blocked from reading `.env`, so your keys stay private. Add the same keys in Vercel later as server-side env vars.
7. **Start Claude Code** in the repo folder: `claude`. Accept the trust prompt for the folder (this activates the project settings). Type `/model` and pick Sonnet to make your Pro quota last. Paste the prompt from **STARTER_PROMPT.md**. It runs a health check, then builds on autopilot and logs everything in LOGS.md.

## Your touchpoints
| When | You do |
|---|---|
| C1, after Phase 1 (27 Nov night) | Open http://localhost:3000, see the EkBaar shell. Run `git push -u origin main`. Type `continue`. |
| C2, after Phase 4 (29 Nov) | Try it on laptop and phone (deploy a Vercel preview, see docs/DEPLOY.md). Dictate one visit with Wispr Flow. Send one message of UI feedback, then `continue`. |
| C3, after Phase 7 (29 Nov night) | Read the README intro and the deck PDF. Optionally re-dictate the README problem paragraph with Wispr Flow. `continue`. |
| 29 Nov night | Record the demo with docs/DEMO_SCRIPT.md. |
| 30 Nov | `/ship`, `git push`, make repo public, deploy on Vercel, upload video (Unlisted, 3:00 max), submit with docs/SUBMISSION_CHECKLIST.md. |

## Making Claude Pro last
- Pro has a rolling 5-hour limit and a weekly limit, shared with claude.ai chats. Avoid long chats elsewhere during the build.
- Agents run one at a time on purpose. If you see a limit warning, type `/handoff`; when the window resets, type `/resume`.
- Check `/usage` at each checkpoint. Realistic budget: 6 to 8 five-hour windows across 27 to 30 Nov. If you run short, skip the optional "UI polish pass" prompt first.

## If something goes wrong
- Docker not running: open Docker Desktop, then `/verify`.
- A screen looks wrong: use the "Fix something you noticed" prompt in KICKOFF_PROMPTS.md.
- Claude asks for permission a lot: make sure you accepted the folder trust prompt; the allow list is in `.claude/settings.json`.
- Before submitting, run `bash scripts/final-check.sh` yourself. Every line must say PASS.

## Wispr Flow setup for the demo
- Android 13+ phone: install Wispr Flow, allow mic, "display over other apps" and text insertion; pick Hindi/Hinglish. Test Marathi separately; the demo uses Hinglish.
- Mac: install Wispr Flow for the ANM remark part.
- Flow needs internet. The app's own mic (Wispr Flow API) needs HTTPS on a phone, so test it on the Vercel link.
- Your API credits are protected in code: 60-second clips, one request at a time, a daily cap per browser. Check usage at platform.wisprflow.ai > Billing after testing.

## Reading the build
Open `LOGS.md` any time. Each entry says what was done, how it works in plain words, what was tested, and what it changes for Sunita. Use it to prepare for judge questions at the finale.
