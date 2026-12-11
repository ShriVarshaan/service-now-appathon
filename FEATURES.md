# FEATURES

Legend: ✅ demo-ready · 🟡 works with caveats · ❌ not built yet

## Foundation (Phase 0)
- ✅ Scoped app "One Front Door" (scope x_cdltd_frontdoor)
- ✅ Student Case table (extends Task, SC numbers, passport fields)
- ✅ Student Profile, Department, Intake, Triage Log tables
- ✅ 8 Departments linked to 8 assignment groups, with keyword lists
- ✅ Roles: student_support_agent, student_support_admin
- ✅ App properties (llm.*, crisis.contacts_html)
- ✅ Application menu and modules

## Triage engine (Phase 1)
- ✅ Keyword rules engine (departments, crisis phrases, distress, deadline cues, profile rules)
- 🟡 Claude API call with validation and Triage Log (built and fallback-tested; live call waits for the team credential)
- ✅ Merge (StudentTriage.triage) with crisis safety floor
- ✅ Before-insert business rule, priority mapping, read-only original words, parent auto-close
- ✅ Rules-only mode (llm.enabled = false): all 5 brief sentences route correctly

## Routing and staff classic UI (Phase 2)
- ✅ Decision table "Student Case Priority & SLA tier" (urgency + department + carer + international → priority, SLA tier)
- ✅ Flow "Route Student Case" (parent → one child per department, with the passport copied)
- ✅ SLA definitions (P1 1h, P2 4h, P3 1 business day, P4 3 business days); due date mirrored onto the case list
- 🟡 Notifications (new child, [CRISIS], student updates): built; no email can be generated until Phase 3 adds demo users with addresses
- ✅ Parent auto-close when all children close
- ✅ "Hand off to another department" action
- ✅ Classic list and form with Passport section, sibling cases, crisis highlighting
- 🟡 ACLs (students see only their own data): written; impersonation test is in Phase 3, once demo users exist

## Seed data (Phase 3)
- ❌ 4 personas with profiles
- ❌ 8 staff agents
- ❌ "Student Help" KB, ~10 articles
- ❌ ~15 past cases, intakes for deflection rate
- ❌ Reset demo script

## Student portal /frontdoor (Phase 4)
- ❌ Home / intake
- ❌ "Here's what we understood" with KB deflection
- ❌ Crisis panel
- ❌ Confirmation
- ❌ My Requests
- ❌ Request detail with timeline and reply
- ❌ My profile
- ❌ Mobile and keyboard accessible

## Demo hardening (Phase 5)
- ❌ Demo script run 3× (once rules-only)
- ❌ DEMO_RUNBOOK.md

## Stretch
- ❌ Phase 6: Student Support Workspace
- ❌ Phase 7: Virtual Agent topic
- ❌ Phase 8: Impact dashboard
- ❌ Phase 9: NLU experiment
- ❌ Phase 10: Satisfaction survey
