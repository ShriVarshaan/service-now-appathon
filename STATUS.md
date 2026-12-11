# STATUS

**Last updated:** 11 Dec 2026, 12:02 UK time
**Current phase:** Phases 0–5 complete: **demo-ready**. See DEMO_RUNBOOK.md. **Deadline 14:30**: stretch phases 6–10 are dropped.

## What's working now
- Phase 0: app, 5 tables, 8 Departments + groups, roles, properties, menu.
- Phase 1: triage engine. Rules-only mode routes all 5 brief sentences correctly (Aisha → Academic Support, Finance, Wellbeing, high). The Claude call is built and falls back safely; it isn't live yet (see blocker 1).
- Phase 2: routing. Aisha's case becomes 1 parent (Student Hub) + 3 children (Academic Support, Finance, Wellbeing), each P2 with a 4-hour SLA and the full passport. Hand-off, decision table, SLAs, classic form and ACLs are built.
- Phase 3: demo users (impersonate aisha.khan, priya.sharma, tom.reed, sam.okafor, wendy.wellbeing…), Student Help KB, past cases, 40% deflection baseline, Reset demo fix script. Emails and ACLs verified.
- Phase 4: student portal at /frontdoor (intake, understood + KB deflection, crisis panel, My requests, request detail with timeline and reply, profile). Claude is live (Haiku) through a system-context Script Action, with rules fallback.
- Phase 5: rehearsed 3 times (rules-only, crisis + staff reply, full live Claude + hand-off). Staff comment ACL fixed. Demo data reset.
- Backup: `backups/one-front-door-final.xml` (update set export).

## Doing next
- Stretch, user-approved 12:00: **Phase 7 Virtual Agent topic** (in progress; VA Designer and the web chat client both work, and the full `com.glide.cs.chatbot` plugin stays inactive). Phase 6 next if time allows: Workspace Builder doesn't load here, so the fallback is staff Service Portal pages. **Phase 8 dashboard is owned by another agent.** Build hard stop is 13:45, followed by reset, backup and commit.

## Blockers / questions for the team
1. ~~Anthropic credential~~: done (the team created it at about 11:45, and Claude triage is live).
2. **GitHub credential for Studio source control.** Please create the `GitHub One Front Door` Basic Auth credential (§11.3) and tell me its name in chat. Until then I back up by exporting the update set as XML into `backups/`.

## Changes from the brief
- The brief names the repo `ShriVarshaan/one-front-door`. That repo does not exist. I'm reporting in `ShriVarshaan/service-now-appathon`, the repo I was started in.
- Scope is `x_cdltd_frontdoor` (18-character limit).
