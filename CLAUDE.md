# CLAUDE.md

Read [`AGENT.md`](AGENT.md) before doing anything in this repository. It holds the current state, hard rules, commands, workflow and the prioritised task backlog. Then check [`improvement.md`](improvement.md) for open findings.

Key reminders:
- Check open PRs first (`gh api repos/mati-tech/mati-tech-job/pulls`) and don't duplicate work.
- One backlog task (T-XX) per PR, Conventional Commits, CI green before asking for merge.
- Routine code/docs PRs may be merged after review and passing applicable checks (owner authorization already given). Never apply hosted migrations, manually deploy/change Render services, enable schedules or sources/boards, change hosted Supabase settings, or spend money without explicit owner approval.
- Update `AGENT.md` §2/§8 and `improvement.md` in place. Do not append activity logs.
