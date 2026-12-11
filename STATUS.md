# STATUS

**Last updated:** 11 Dec 2026, 11:15 UK time
**Current phase:** Phase 2: Routing and staff classic UI (Phase 1 complete)

## What's working now
- Phase 0: app, 5 tables, 8 Departments + groups, roles, properties, menu.
- Phase 1: triage engine. Rules-only mode routes all 5 brief sentences correctly (Aisha → Academic Support, Finance, Wellbeing, high). The Claude call is built and falls back safely; it isn't live yet (see blocker 1).
- Backup: `backups/one-front-door-phase1.xml` (update set export).

## Doing next
- Phase 2: decision table, routing flow (parent → one child per department), SLAs, notifications, hand-off action, classic list/form, ACLs.

## Blockers / questions for the team
1. **Anthropic credential sys_id (needed for the Claude part of triage).** Please create *All → Connections & Credentials → Credentials → New → API Key Credentials*, name `Anthropic Triage`, paste the key, and post the record's sys_id in chat. Until then everything runs **rules-only** (`llm.enabled = false`). Nothing is blocked by this.
2. **GitHub credential for Studio source control.** Please create the `GitHub One Front Door` Basic Auth credential (§11.3) and tell me its name in chat. Until then I back up by exporting the update set as XML into `backups/`.

## Changes from the brief
- The brief names the repo `ShriVarshaan/one-front-door`. That repo does not exist. I'm reporting in `ShriVarshaan/service-now-appathon`, the repo I was started in.
- Scope is `x_cdltd_frontdoor` (18-character limit).
