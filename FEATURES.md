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
- ✅ Claude API call with validation and Triage Log (live on Haiku; all 5 brief sentences pass)
- ✅ Merge (StudentTriage.triage) with crisis safety floor
- ✅ Before-insert business rule, priority mapping, read-only original words, parent auto-close
- ✅ Rules-only mode (llm.enabled = false): all 5 brief sentences route correctly

## Routing and staff classic UI (Phase 2)
- ✅ Decision table "Student Case Priority & SLA tier" (urgency + department + carer + international → priority, SLA tier)
- ✅ Flow "Route Student Case" (parent → one child per department, with the passport copied)
- ✅ SLA definitions (P1 1h, P2 4h, P3 1 business day, P4 3 business days); due date mirrored onto the case list
- ✅ Notifications (new child, [CRISIS], student updates): verified, emails generated to @example.com
- ✅ Parent auto-close when all children close
- ✅ "Hand off to another department" action
- ✅ Classic list and form with Passport section, sibling cases, crisis highlighting
- ✅ ACLs (students see only their own data): verified by impersonation

## Seed data (Phase 3)
- ✅ 4 personas with profiles
- ✅ 8 staff agents (one per group)
- ✅ "Student Help" KB, 10 articles
- ✅ 6 past cases (13 records) and 25 intakes (40% deflection)
- ✅ Reset demo Fix Script

## Student portal /frontdoor (Phase 4)
- ✅ Home / intake (one text box)
- ✅ "Here's what we understood" with KB deflection ("That solved it")
- ✅ Crisis panel (immediate, case auto-created for Wellbeing P1)
- ✅ Confirmation with reference and contact preference
- ✅ My Requests
- ✅ Request detail with timeline and reply
- ✅ My profile
- ✅ Keyboard and screen-reader friendly, responsive
- ✅ Claude triage from the portal (system-context Script Action, falls back to rules)

## Demo hardening (Phase 5)
- ✅ Three rehearsals (rules-only, crisis + staff, live Claude + hand-off)
- ✅ Staff can comment and add work notes (field ACLs)
- ✅ First staff reply moves the case to "Working on it"
- ✅ DEMO_RUNBOOK.md with recovery steps
- ✅ Reset demo tested from the Fix Script UI

## Stretch
- ✅ Phase 6: Staff view as **Service Portal pages at `/fdstaff`** (queue + case passport, reply, assign, hand-off, close). Not a UI Builder Workspace, because Workspace Builder doesn't load on this instance.
- ⛔ Phase 7: Virtual Agent topic is **blocked**: "Upgrade required" (only VA lite is active, and plugins can't be activated). Its back end `FrontDoorChat` is built and tested.
- ✅ Phase 8: Impact dashboard at One Front Door → Impact Dashboard (deflection, routing, SLAs, crisis, Claude cost, **student satisfaction**)
- ❌ Phase 9: NLU experiment
- ✅ Phase 10: Satisfaction survey: "How did we do?" on closed requests in `/frontdoor` (rating 1–5, "did you have to repeat yourself?", comment). Results are on the dashboard.
