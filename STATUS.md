# STATUS

**Last updated:** 11 Dec 2026, 11:05 UK time
**Current phase:** Phase 0: Foundation (starting)

## What's working now
- Instance reachable (Australia release, admin session).
- Report repo set up (this repo).

## Doing next
- Create the scoped app "One Front Door", then tables, Departments, groups, roles, properties and the application menu.

## Blockers / questions for the team
1. **Anthropic credential sys_id (needed for the Claude part of triage).** Please create *All → Connections & Credentials → Credentials → New → API Key Credentials*, name `Anthropic Triage`, paste the key, and post the record's sys_id in chat. Until then everything runs **rules-only** (`llm.enabled = false`). Nothing is blocked by this.
2. **GitHub credential for Studio source control.** Please create the `GitHub One Front Door` Basic Auth credential (§11.3) and tell me its name in chat. Until then I back up by exporting the update set as XML.

## Changes from the brief
- The brief names the repo `ShriVarshaan/one-front-door`. That repo does not exist. I'm reporting in `ShriVarshaan/service-now-appathon`, the repo I was started in.
