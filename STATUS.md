# STATUS

**Last updated:** 11 Dec 2026, 11:25 UK time
**Current phase:** Phase 1: Triage engine (Phase 0 complete)

## What's working now
- Instance reachable (Australia release, admin session).
- Phase 0 done: app, 5 tables, 8 Departments + groups, roles, properties, menu (see BUILD_LOG.md).

## Doing next
- Phase 1: keyword rules engine, Claude call (switched off until the credential exists), merge, business rule.

## Blockers / questions for the team
1. **Anthropic credential sys_id (needed for the Claude part of triage).** Please create *All → Connections & Credentials → Credentials → New → API Key Credentials*, name `Anthropic Triage`, paste the key, and post the record's sys_id in chat. Until then everything runs **rules-only** (`llm.enabled = false`). Nothing is blocked by this.
2. **GitHub credential for Studio source control.** Please create the `GitHub One Front Door` Basic Auth credential (§11.3) and tell me its name in chat. Until then I back up by exporting the update set as XML.

## Changes from the brief
- The brief names the repo `ShriVarshaan/one-front-door`. That repo does not exist. I'm reporting in `ShriVarshaan/service-now-appathon`, the repo I was started in.
