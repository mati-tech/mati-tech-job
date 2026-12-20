# Changelog

One line per merged PR, newest first: `date · PR · merge commit · summary · verification`.

| 2026-12-20 | #45 | `7afd858` | Keep existing tracked applications usable while hosted dev awaits the T-18 follow-up migration; hide schema-dependent planning UI until available | CI `50638419854`, DB `50638419834` green; Render web deployment live |
Detailed agent activity logs from 2026-12-18/19 were removed from `AGENT.md`, `improvement.md` and the READMEs in the `docs/agent-ready-docs` change. Read them in Git history at commit `20ecfce`.

| Date | PR | Commit | Summary | Verification |
| 2026-12-20 | #35 | `26aabe9` | Password-confirmed account deletion with fail-closed, verified cleanup of private CV Storage objects | CI `50617708304`, DB `50617708343` green |
| 2026-12-20 | #34 | `cc67434` | Six-step profile completeness checklist with accessible progress and section links | CI `50616316748`, DB `50616316764` green |
|---|---|---|---|---|
| 2026-12-20 | #35 | `26aabe9` | Password-confirmed account deletion; paginated recursive private CV Storage cleanup, fail-closed verification, global refresh-session revocation and Auth-user deletion | CI `50617708304`, DB `50617708343` green; synthetic CV deletion + fail-closed Playwright test |
| 2026-12-20 | #34 | `cc67434` | Guided profile completeness checklist with accessible progress and actionable profile-section links | CI and DB run `50616316748` / `50616316764` green |
| 2026-12-20 | #33 | `89da90d` | Reconciled privacy/export status across project docs and threat model | CI/DB documentation checks green |
| 2026-12-20 | #32 | `a128a78` | Authenticated, owner-scoped paginated JSON export for account profile, career facts, preferences, tracker, status history and CV metadata | CI `50524188801`, DB `50524188761` green; Playwright export assertion |
| 2026-12-19 | #27 | `00ec14f` | Safe registry CLI: register sources and boards disabled and review-required; no activation path | CI `50492519208`, DB `50492519182` green |
| 2026-12-19 | #26 | `eabe705` | Explainable job matching with unknown-aware weighted reasons and Best match sorting | CI `50491760227`, DB `50491760198` green |
| 2026-12-19 | #22 | `3ce95ed` | Approved shared-job Discover page, source freshness and permission-aware tracker save | CI `50480928090`, DB `50480928099` green |
| 2026-12-19 | #20 | `e29e1e3` | Honest public landing page; removed fabricated vacancies and scores | CI `50474270489`, DB `50474270342` green |
| 2026-12-19 | #21 | `7732bf0` | Reproducible npm installs, ESLint and Ruff checks | CI `50480863925`, DB `50480863876` green |
| 2026-12-19 | #17 | `6d00158` | Agent-ready repository docs, current-state guide, findings register and contributor entry points | CI `50453057012`, DB `50453057015` green on identical tree |
| 2026-12-19 | #16 | `bc154db` | Integrates #13 board registry, #14 `discovered_jobs` storage and #15 one-shot ingestion worker into `main` | CI `50452201363`, DB `50452201367` green |
| 2026-12-19 | #12 | `f9fd08c` | Greenhouse + Lever read connectors, source capability catalogue | PR CI green |
| 2026-12-19 | #10 | `b052351` | Manual job tracker (`tracked_jobs` + `/dashboard/jobs`); migration applied to hosted dev | CI `50434300639`/`50434302105`, DB `50434300641`/`50434302079` green |
| 2026-12-19 | #9 | `c89be43` | Auth callback redirects use `NEXT_PUBLIC_SITE_URL` behind the Render proxy | Owner confirmed login works |
| 2026-12-18 | #8 | `ea20a03` | Render Blueprint switched to free plan | — |
| 2026-12-18 | #7 | `444124f` | Status docs update | — |
| 2026-12-18 | #4 | `669f2d8` | Profile, preferences and career-facts management UI | No CI run recorded for the merge commit |
| 2026-12-18 | #2 | `d25aedb` | Supabase email/password auth, callback, session proxy, protected dashboard | CI `50371337269`, DB `50371337295` green |
| 2026-12-18 | #3 | `2042ca1` | Profile schema with RLS and pgTAP tests; applied to hosted dev | DB CI green; manual RLS checks |
| 2026-12-18 | #1 | `654faaf` | Next.js + FastAPI foundation, CI, Render Blueprint | CI `50280177451` green |
