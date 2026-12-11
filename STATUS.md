# STATUS

**Last updated:** 11 Dec 2026, 11:50 UK time
**Current phase:** Phase 5: Demo hardening and runbook (Phase 4 complete). **Deadline 14:30**: stretch phases 6–10 are dropped.

## What's working now
- Phase 0: app, 5 tables, 8 Departments + groups, roles, properties, menu.
- Phase 1: triage engine. Rules-only mode routes all 5 brief sentences correctly (Aisha → Academic Support, Finance, Wellbeing, high). The Claude call is built and falls back safely; it isn't live yet (see blocker 1).
- Phase 2: routing. Aisha's case becomes 1 parent (Student Hub) + 3 children (Academic Support, Finance, Wellbeing), each P2 with a 4-hour SLA and the full passport. Hand-off, decision table, SLAs, classic form and ACLs are built.
- Phase 3: demo users (impersonate aisha.khan, priya.sharma, tom.reed, sam.okafor, wendy.wellbeing…), Student Help KB, past cases, 40% deflection baseline, Reset demo fix script. Emails and ACLs verified.
- Phase 4: student portal at /frontdoor (intake, understood + KB deflection, crisis panel, My requests, request detail with timeline and reply, profile). Claude is live (Haiku) through a system-context Script Action, with rules fallback.
- Backup: `backups/one-front-door-phase4.xml` (update set export).

## Doing next
- Phase 5: run the demo 3 times (once rules-only), write DEMO_RUNBOOK.md, reset demo data. If there's time: a small staff dashboard.

## Blockers / questions for the team
1. ~~Anthropic credential~~: done (the team created it at about 11:45, and Claude triage is live).
2. **GitHub credential for Studio source control.** Please create the `GitHub One Front Door` Basic Auth credential (§11.3) and tell me its name in chat. Until then I back up by exporting the update set as XML into `backups/`.

## Changes from the brief
- The brief names the repo `ShriVarshaan/one-front-door`. That repo does not exist. I'm reporting in `ShriVarshaan/service-now-appathon`, the repo I was started in.
- Scope is `x_cdltd_frontdoor` (18-character limit).
