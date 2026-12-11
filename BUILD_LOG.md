# BUILD LOG

**App:** One Front Door · **Scope:** `x_cdltd_frontdoor` · **App sys_id:** `a7d87916a8c113107f44e6d27842e5c4`
**Instance:** https://nowlearning-nlinst04904428-2zudc-0001.lab.service-now.com (Australia, build of 18 Jun 2026)

All times are UK time (the instance clock is UTC, which matches UK time in December).

---

## Phase 0: Foundation (11 Dec 2026, 11:00–11:20)

### What was built
| Item | Name on the instance |
|---|---|
| Scoped app | One Front Door (`x_cdltd_frontdoor`) |
| Student Case table, extends Task, numbers `SC0001xxx` | `x_cdltd_frontdoor_student_case` |
| Student Profile | `x_cdltd_frontdoor_student_profile` |
| Department | `x_cdltd_frontdoor_department` (8 records, each linked to its group) |
| Intake | `x_cdltd_frontdoor_intake` |
| Triage Log | `x_cdltd_frontdoor_triage_log` |
| Groups (new) | IT Support, Accommodation Office, Finance Office, Academic Support, Wellbeing Service, Careers Service, International Student Support, Student Hub |
| Roles | `x_cdltd_frontdoor.student_support_agent`, `x_cdltd_frontdoor.student_support_admin` (contains agent). Every group grants the agent role. |
| Properties | `x_cdltd_frontdoor.llm.enabled` (false), `.llm.model` (claude-haiku-5-5), `.llm.credential_sys_id` (empty), `.llm.timeout_ms` (10000), `.crisis.contacts_html`, plus admin-editable rule lists `.crisis.phrases`, `.rules.distress_words`, `.rules.deadline_cues`, and `.demo.reset_after` |
| Application menu | "One Front Door": My Group's Cases, All Open Cases, Crisis Cases, Parent Cases, Intakes, Student Profiles, Departments, Triage Log, Properties |

### Where to see it
- Departments: `/x_cdltd_frontdoor_department_list.do`
- Properties: `/sys_properties_list.do?sysparm_query=nameSTARTSWITHx_cdltd_frontdoor.`

### Decisions and differences from the brief
- **Scope is `x_cdltd_frontdoor`**, not `..._one_front_door`. ServiceNow caps scope names at 18 characters, and the vendor prefix on this instance is `cdltd`.
- **The Intake field `case` is named `student_case`** (label "Case"). `case` is a reserved word in SQL and JavaScript.
- **Extra fields:** `seed_data` (True/False) on Student Case and Intake. The Reset demo script uses it to delete rehearsal data and keep seed data.
- **The rule lists are app properties** (crisis phrases, distress words with weights, deadline cues), so admins can edit them without code. Department keywords sit on each Department record, as the brief asks.
- **Cross-scope writes are allowed on the 5 app tables.** By default, ServiceNow lets other scopes only read a scoped table, which made my first Department inserts fail silently. ACLs (Phase 2) still control what users can do.
- **Report repo:** `ShriVarshaan/one-front-door` doesn't exist, so reports go to `ShriVarshaan/service-now-appathon`.
- **How I build:** Background Scripts (`sys.scripts.do`), run with the session's current application set to One Front Door, so every app file is recorded in the app's scope. I checked this on each table.

### Known issues
- No ACLs yet (Phase 2). Until then only admins can see the tables.
- No backup yet: Studio source control needs the team's GitHub credential. I'll export the update set at the end of Phase 1.

---

## Phase 1: Triage engine (11 Dec 2026, 11:05–11:15)

### What was built
| Item | Where |
|---|---|
| Script Include `StudentTriage` (`x_cdltd_frontdoor.StudentTriage`, accessible from all scopes) | System Definition → Script Includes |
| Business rule **OFD Triage on insert** (before insert, parent cases only). It copies description into `original_description`, defaults `student` to the opener, copies the contact preference from the profile, and triages **only if** urgency and summary are still empty | Student Case |
| Business rule **OFD Priority from triage urgency**: crisis→1, high→2, medium→3, low→4. It keeps any explicit non-default priority (for example from the routing decision table) | Student Case |
| Business rule **OFD Keep original description**: the student's words can't be changed after insert | Student Case |
| Business rule **OFD Close parent when all children closed**: closes the parent and posts a comment to the student | Student Case |

### How triage works (plain English)
1. **Rules (always run).** The text is lower-cased and tidied ("cannot" → "can't", curly apostrophes and so on). Then it is matched, whole words and phrases only, against:
   - each Department's keyword list → departments
   - the crisis phrase list → crisis flag
   - a weighted distress list, plus up to 2 points for intensifiers ("really", "so", "completely") → distress score 0–10
   - deadline cues ("this month", "tomorrow", "eviction" and so on) → urgency at least high

   Profile rules: an international student with a Finance or Accommodation issue also gets International Student Support. A carer with distress ≥ 5 also gets Wellbeing.
2. **Claude (only if `llm.enabled` = true and a credential is set).** One `POST /v1/messages` call. The system prompt is built from the Department table at runtime and asks for JSON only. The reply is validated: fences stripped, unknown departments dropped, enums coerced, distress clamped, strings truncated. Any failure gives null, and triage falls back to rules. Every call writes one Triage Log row (status, latency, tokens, error). Request headers are never stored.
3. **Merge.** Departments = Claude ∪ rules. Student Hub is used only if nothing else matched. Urgency = the higher of the two, and **crisis if either flags it** (the LLM can't downgrade a rules crisis). Summary and per-department needs come from Claude, or a template in rules mode. `triage_method` = `llm+rules` or `rules`.

### Test results: rules only (`llm.enabled = false`), run from Background Scripts
```
Aisha: [Academic Support, Finance, Wellbeing] high/P2 negative d5 crisis:false rules
Priya: [International Student Support, IT] low/P4 neutral d0 crisis:false rules
Tom: [Academic Support, Wellbeing] medium/P3 negative d6 crisis:false rules
Sam: [Careers] low/P4 neutral d0 crisis:false rules
Crisis: [Wellbeing] crisis/P1 negative d4 crisis:true rules
```
Aisha's rules-mode summary and needs:
```
SUM Student reports issues relating to Academic Support, Finance, Wellbeing. Key concerns: dissertation, fallen behind, rent, pay, ill, can't pay, this month. Urgency assessed as high.
Academic Support :: Mentioned "dissertation", "fallen behind", "behind on"; check extension and extenuating circumstances options
Finance :: Mentioned "rent", "pay"; check payment options and hardship fund eligibility
Wellbeing :: Mentioned "ill"; offer a wellbeing conversation in the student's preferred channel
```
Extra checks for false positives: "Where can I get a new student card" → Student Hub, low. "My heating has been broken… landlord ignoring me" → Accommodation. "I am so worried about my exam results" → Academic Support + Wellbeing, medium. "hello" → Student Hub, low.

**Fallback test:** I set `llm.enabled = true` with a non-existent credential id. Triage logged an error row (`fell_back_to_rules = true`, status 0) and still returned the full rules result. No API call was made. I then restored the properties and deleted the test log row.

**Business rule test:** I inserted a case with only `description` = Aisha's sentence. It got SC0001003, high, P2, negative, distress 5, method rules, 3 departments involved, and contact preference "Portal". Changing `original_description` afterwards was reverted. Closing the only child closed the parent and posted 1 comment. I deleted the test records afterwards.

### Claude (LLM) tests: run 11 Dec 11:46 UK, model claude-haiku-5-5, from Background Scripts (scope x_cdltd_frontdoor)
The team created the `Anthropic Triage` API Key Credential. `llm.credential_sys_id` now points to it and `llm.enabled` = true. I didn't handle the key. A second Claude session on this repo ran these tests: 5 calls, HTTP 200, about 640 input and 120–560 output tokens each.
```
Aisha: [Academic Support, Finance, Wellbeing] high/P2 negative d6 crisis:false llm+rules 3695ms
Priya: [IT, International Student Support] low/P4 neutral d2 crisis:false llm+rules 1354ms
Tom: [Wellbeing, Academic Support] medium/P3 negative d6 crisis:false llm+rules 2334ms
Sam: [Careers] low/P4 neutral d1 crisis:false llm+rules 1197ms
Crisis: [Wellbeing] crisis/P1 negative d8 crisis:true llm+rules 2172ms
```
All 5 give the same departments and urgency as the rules-only baseline, and the crisis case keeps `crisis_flag = true`. Aisha's needs from Claude:
- Academic Support: an extension or revised plan for the dissertation, because of family illness
- Finance: urgent advice on this month's unpaid rent, including hardship funds and payment options
- Wellbeing: someone to talk to about the stress of a parent's illness alongside academic and money pressures

Tom said "don't want to call anyone", and Claude offered only routes that aren't phone calls.

### Decisions
- Thresholds: urgency is medium if distress ≥ 4, or if distress ≥ 2 with Finance, Academic, Wellbeing or Accommodation involved. It is high on any deadline cue or distress ≥ 7.
- "due" alone is not a deadline cue ("due to my anxiety" is common). The cues are "is due", "due by", "overdue" and similar.
- Crisis always adds Wellbeing.

### Backup
- 11:10: published the app to update set "One Front Door" (162 items) and exported it as XML → `backups/one-front-door-phase1.xml` in this repo. It contains no credentials. The only `api_key` matches are the code that reads the credential at runtime.

---

## Phase 2: Routing and staff classic UI (11 Dec 2026, 11:15–11:35)

### What was built
- **Script Include `StudentRouting`**
  - `routeParent(parentSysId)` creates one child case per department. Each child gets the passport fields copied, the department's assignment group, the department need, and a priority and SLA tier.
  - It is idempotent: a department that already has a child is skipped.
  - If the case is a crisis, Wellbeing is always added. If no department matches, the case goes to Student Hub.
  - The parent goes to the Student Hub group.
  - It posts a comment to the student: "We've passed your request to X, Y and Z. You won't need to explain it again…"
  - On crisis it sets P1 and adds a work note.
- **Decision table "Student Case Priority & SLA tier"**, inputs: urgency, department, carer, international.
  - crisis → P1/crisis
  - high → P2/priority
  - medium + carer → P2/priority
  - medium → P3/standard
  - low/default → P4/standard

  `priorityFor` falls back to the same mapping in code if the table is unavailable. Screenshot: `screenshots/decision-table.jpg`.
- **Flow "Route Student Case"**: trigger is Student Case created where Parent is empty. It runs the custom action "Route Student Case" (a Script step that calls `routeParent`). Screenshot: `screenshots/route-flow.jpg`.
- **SLAs** on child cases:
  - P1: 1 hour
  - P2: 4 hours
  - P3: 1 business day
  - P4: 3 business days

  Business days use the "8-5 weekdays excluding holidays" schedule. A business rule on task_sla copies the due time and the made/breached state onto the case, so the list shows them.
- **Notifications**
  - "New case for your team": sent to the assignment group.
  - "[CRISIS] Wellbeing alert": high importance.
  - "Update for the student": sent on a new comment or state change, not when the student made the change. Its mail script writes the student's chosen contact preference into the email.
- **Classic UI**
  - Form sections: main, Passport, Hand off, Activity.
  - List columns include urgency, sentiment, SLA due and made SLA.
  - Related lists: child cases, sibling cases (a new relationship) and SLAs.
  - Crisis and high urgency are colour-highlighted.
- **UI Action "Hand off to another department"**: creates a new sibling child with the passport, adds work notes to both cases and tells the student.
- **ACLs**: 38 records (see ARCHITECTURE.md → Security).

### Test results
The flow was tested end to end by inserting a parent case with only Aisha's sentence. That is what the classic UI does when a staff member creates a case. Result:
```
parent SC0001013 → Student Hub, high, rules
SC0001014 Academic Support → Academic Support  P2 priority passport:true sla_due 15:30
SC0001015 Finance          → Finance Office    P2 priority passport:true sla_due 15:30
SC0001016 Wellbeing        → Wellbeing Service P2 priority passport:true sla_due 15:30
```
Rules-only mode is what ran here (`llm.enabled = false`), so rules-only routing is confirmed.

**Hand-off:** I handed the Finance child off to Careers with a reason. That created SC0001019 for the Careers Service with P2. The from-case got a work note, and the student got a comment saying Careers is now helping.

**Decision table:** queried directly with medium + carer (P2/priority), low (P4/standard) and crisis (P1/crisis). `priorityFor` reports `source: decision_table`.

All test cases were deleted afterwards (12 cases plus their task SLAs; everything I had created).

### Not yet verified
- **Emails.** The test cases had no student, and the groups have no members yet, so no email could be generated. This will be verified in Phase 3 with demo users (@example.com addresses; SMTP is active on this instance).
- **ACLs by impersonation.** This will be done in Phase 3.

### Problems and fixes
- In app scope, `DecisionTableAPI.getDecision()` returns a result whose `result_elements` is falsy, so the lookup always fell back to the code mapping. Fixed by checking only `if (res)`.
- Decision Builder's UI wouldn't save cells beyond row 1, so the rows were created by script (sys_decision_question and sys_decision_multi_result).
- The flow's first inline script (`fd_data.trigger.current.getUniqueValue()`) didn't save, and the flow ran with an empty input. Calling the action directly through FlowAPI proved the action itself worked. Re-entering the inline script as `'' + fd_data.trigger.current.sys_id` fixed it.

### Backup
- 11:32: published the app to update set "One Front Door" v1.0.2 (302 updates, including the flow, the action, the decision table, SLAs and notifications). Exported it to `backups/one-front-door-phase2.xml`. Checked for secrets: the only `api_key` matches are the code that reads the credential.

---

## Phase 3: Seed data (11 Dec 2026, 11:35–11:40), kept lean because of the 14:30 deadline

### What was built
- **Fix Script "OFD Seed demo data"** (app scope; source in `scripts/seed-demo-data.js`, idempotent). It never calls the Claude API.
  - 4 personas with profiles:
    - Aisha Khan: carer, prefers portal updates
    - Priya Sharma: international PGT student
    - Tom Reed: commuter, works 16h a week
    - Sam Okafor: final year
  - 8 staff, one in each department group: Wendy Wellbeing, Frank Finance, Ada Academic, Ian IT, Alice Accommodation, Carl Careers, Isla International, Hana Hub.
  - All users have `@example.com` emails and no passwords; use impersonation.
  - "Student Help" KB with 10 published articles.
  - 6 past parent cases with 7 children; 4 are closed and 2 open.
  - 25 intakes: 10 `solved_by_kb` and 15 `case_created`, giving a **40% deflection rate**.
- **Fix Script "OFD Reset demo"** (`scripts/reset-demo.js`): deletes cases and intakes with `seed_data = false`, along with their SLAs. It keeps seed data, users and config.
- Note: running a scoped fix script from a global background script is blocked (`GlideScopedEvaluator: Prohibited dynamic script`). I ran the same source as a global background script instead. The team can run either fix script from its record with **Run Fix Script**.

### Test results
- **Notifications verified.** Seeding generated 22 emails, all `send-ready` to `@example.com` addresses:
  - "New Low student case SC0001026…" to carl.careers
  - "Update on your request SC0001025" to sam.okafor
  - and others like them
- **ACLs verified by impersonation** (GlideRecordSecure, counting rows by iterating):
  ```
  tom.reed:        profiles 1  intakes 7   cases 5 (all his own)
  priya.sharma:    cases 4 (all her own)
  wendy.wellbeing: profiles 4  intakes 25  cases 13 (agent sees all)
  ```
- The KB articles first landed in draft because the KB workflow overrode `published`. I fixed that by updating them with `setWorkflow(false)`, and the seed script now does this too.

---

## Phase 4: Student portal /frontdoor (11 Dec 2026, 11:40–11:50)

### What was built
- **Service Portal "One Front Door"** at `/frontdoor`. No theme; its own accessible CSS lives on each page.
- **4 pages and 5 widgets**, all in app scope:
  - `fd_home` → **FD Intake**: one text box. "Here's what we understood" shows the summary, the teams and each team's need, how soon, up to 2 Student Help articles with "That solved it", an optional "what I've tried" box, then "Send to N teams" and a confirmation with the reference number and contact preference.
  - **Crisis panel**: shown at once if crisis is detected. It lists 999, Samaritans 116 123, NHS 111 and the university numbers (TEAM TO VERIFY), and the case is created straight away for Wellbeing (P1, 1-hour SLA).
  - `fd_requests` → **FD My Requests**: cards with a status ("With 3 teams", "1 of 3 teams done", "Resolved") and a chip for each team.
  - `fd_request` → **FD Request Detail**: what you told us, who's helping (with friendly "we aim to respond by today at 15:43" times), a timeline from parent and child comments, and a reply box. A reply goes to every open team and is shown once.
  - `fd_profile` → **FD Profile**: contact preference, circumstances and notes.
  - **FD Nav**: skip link, `aria-current` and the signed-in name.
- **Accessibility**: real labels on every field, focus moved to the new heading at each step, `role="alert"` on the crisis panel and errors, `role="status"` for "Sent/Saved", visible focus outlines, and colour contrast of at least 4.5:1. The layout is responsive, with full-width buttons under 600px.
- **Claude from the portal**: students' sessions can't read the credential. Live test: "Credential not found", with a fallback to rules. So the portal now queues the event `x_cdltd_frontdoor.intake.triage`. The **Script Action "OFD Triage intake"** runs `StudentTriage.triage()` as system and stores the result on the intake. The page polls every second. After 14 seconds it falls back to rules, so the student is never stuck. With `llm.enabled = false` the portal triages synchronously with rules.

### Test results (impersonating the demo students)
- **Aisha** (rules mode, before the Claude change): her sentence gave Academic Support, Finance and Wellbeing, high, and the hardship fund article. Send created SC0001033. The flow made 3 children within about a second, all P2 with "respond by today at 15:43". A reply was posted to 3 children and shown once in the timeline.
- **Crisis** ("I don't feel safe and I can't cope anymore"): the crisis panel appeared immediately and SC0001037 was created at P1. Child SC0001038 went to Wellbeing at P1/crisis with a 1-hour SLA. The `[CRISIS]` email went to wendy.wellbeing@example.com, and the work note "Crisis signals detected at intake…" was added.
- **Priya**, KB deflection: "How many hours can I work part time on my student visa?" gave International Student Support plus the "Working in the UK on a Student visa" article. "That solved it" set the intake outcome to `solved_by_kb`, and no case was created.
- **Sam**, live Claude through the portal: the result came back in about 4 seconds as `llm+rules`. Claude's summary was shown, and the Careers need read "A CV review that can be done online or as an evening or remote appointment, since the student works nights". This was SC0001039, P4, due in 3 business days. Screenshot: `screenshots/portal-request-detail.jpg`.
- **ACLs**: the request detail checks `student == me`; another student's sys_id shows "Request not found". Widget server scripts use GlideRecord, with ownership checks on every input.

### Changes from the brief
- 4 pages, not 6. Intake, "what we understood", crisis and confirmation are steps of one page (`fd_home`). This is faster to use, keeps the state, and avoids a page reload between steps.

### Backup
- 11:48: published update set v1.0.4 (355 updates, including the portal, widgets, Script Action and KB) and exported it to `backups/one-front-door-phase4.xml`. Secret scan: only the code that reads the credential matches. The credential's sys_id, held in a property value, was replaced with `REDACTED-set-on-instance` in the exported file.

---

## Phase 5: Demo hardening and runbook (11 Dec 2026, 11:50–11:55)

### Fixed during rehearsal
- **Staff couldn't comment** (demo-breaking). As wendy.wellbeing, the Additional comments and Work notes fields were hidden. ACL precedence checks `task.comments` (which requires itil) before `x_cdltd_frontdoor_student_case.*`. I added field ACLs for `student_case.comments` and `student_case.work_notes` (read and write), cloned from the agent ACLs. Wendy can now post. 4 new ACLs, all in app scope.
- **New business rule "OFD Staff reply starts work"**: the first staff comment on an Open child moves it to Work in Progress. The student then sees "Working on it" instead of "Received", and the response SLA stops. Tested: SC0001036 went from state 1 to 2 when wendy.wellbeing commented.

### Demo runs
1. **Rules only** (Aisha, before Claude was live), Phase 4: 3 teams, case, routing, reply.
2. **Crisis + staff** (Aisha's crisis message, then wendy.wellbeing in the classic UI): crisis panel, P1 Wellbeing case and `[CRISIS]` email. Wendy's comment appeared in the portal timeline as "Wellbeing", and the child link redirected to the parent request.
3. **Full live-Claude rehearsal** (Aisha, then frank.finance):
   - "Here's what we understood" showed Claude's summary and three tailored needs. Screenshot: `screenshots/portal-understood-claude.png`.
   - Sent as SC0001041, which produced 3 children.
   - Frank opened the Finance child SC0001043, set Hand off to Careers with a reason, and clicked **Hand off to another department**. The banner read "Handed off. SC0001045 was created for the other team with the full passport…". Sibling cases went from 2 to 3.
4. **KB deflection** (Priya) and **live Claude** (Sam), Phase 4.

### Reset
I ran Fix Script **OFD Reset demo** from its form (Run Fix Script → Proceed) in app scope, as a presenter would. Log: "OFD reset: deleted 13 cases and 5 intakes". The 13 seed case records and their SLAs remain, with 0 orphan SLAs. The instance is clean for the live demo.

### Deliverables
- `DEMO_RUNBOOK.md`: URLs, personas, a 10-minute pre-flight, a 5-minute script, and a failure/recovery table.
- Final backup: update set v1.0.5, 365 updates, exported to `backups/one-front-door-final.xml`. The secret scan is clean, and the credential's sys_id is redacted.

---

## Stretch: Phase 7 Virtual Agent (blocked) and Phase 6 Staff view (11 Dec 2026, 12:00–12:10)

The user asked me to start Phase 7 or 6. Phase 8 (dashboard) belongs to another agent.

### Phase 7: Virtual Agent topic (blocked by licensing)
- **Feasibility check.** The VA web client (`sn_va_web_client_app_embed.do`) loads, and Virtual Agent Designer (`$conversation-builder.do`) opens. But `com.glide.cs.chatbot` (full VA) is **inactive**; only `com.glide.cs.chatbot.lite` is active.
- **Result.** Clicking **Create** for a new topic returns *"Upgrade required: Please upgrade to access all features"*. The brief forbids activating plugins, so I stopped here and didn't attempt any workaround.
- **Built anyway, ready for when VA is licensed:**
  - Script Include **`x_cdltd_frontdoor.FrontDoorChat`** (source in `scripts/FrontDoorChat.js`).
  - Methods: `preview(text)` triages and records an intake with `channel=virtual_agent`; `submit(intake, tried)` creates the case exactly as the portal does and is idempotent; `solved(intake)`.
  - Crisis messages create the case at once and return the plain-text crisis contacts.
  - Tested as admin: "can't pay rent + coursework overdue" went to Finance + Academic Support with a Claude summary. It created SC0001049 with priority 2, and calling submit again returned the same case.
  - A topic needs only 3 nodes: text input → script `preview` → choice "Send to teams" → script `submit`.

### Phase 6: Staff view, as Service Portal pages (not a Workspace)
Workspace Builder (`/now/build/workspaces`) renders blank and `/home` says "Workspace Not Found", so I used the proven Service Portal pipeline instead.

**New portal `/fdstaff`**, with 2 pages restricted to `x_cdltd_frontdoor.student_support_agent` (students get a 404). There's also an app menu link: One Front Door → **Staff portal**.

**`fd_staff_queue` widget (team queue):**
- Tiles: open, crisis, past SLA, not yet picked up.
- Tabs: "My team's cases" / "Assigned to me".
- Sorted crisis first, then by priority and age. Shows the need written for that team, the SLA due time and % used. Crisis rows are red, with a ⚠ icon and label.
- Admin with no department group sees all teams.

**`fd_staff_case` widget (case page):**
- **Passport**: the student's own words, the team's need, summary, what they've already tried, urgency/sentiment/distress, contact preference, and hand-off origin.
- Reply to student, add work note, **Assign to me**, **Hand off with passport** (reuses `StudentRouting.handoff`), and **Mark our part done**.
- Sidebar: SLA list, other teams on the request, and student profile.
- Timeline of comments and work notes.

**Problems fixed:**
- *Assign to me* and *Mark done* silently failed for staff, because the task-level ACLs block `assigned_to` and `state` through GlideRecordSecure. After a reply, the "staff reply starts work" rule then forced the case back to Work in Progress.
- Fix: both actions check that the user is a member of the case's assignment group (`onTeam()`), then update with a plain GlideRecord. No ACLs were loosened.

**Tests:**
- frank.finance: the queue showed 2 Finance cases (P2 first). On SC0001050 I assigned it to Frank (→ WIP) and replied (response SLA completed). I handed off to Careers with a reason, which created SC0001052; the passport was copied and the student was told.
- carl.careers: his queue shows **only** SC0001052, with "Handed off by Finance: …". *Mark our part done* → Closed Complete.
- aisha.khan (student) on `/fdstaff` gets a 404 "Not Found" (page role).

**Backup:** update set v1.0.6, 384 updates, exported to `backups/one-front-door-final.xml` (it replaces v1.0.5). The credential sys_id is redacted and the secret scan is clean. Two stale Publish dialogs left empty "in progress" update sets, which I set to *Ignore*. A fresh dialog published fine.

---

## Phase 8: Impact dashboard (verified and finished, 11 Dec 2026, 12:16–12:25)

Another agent built this in commit `7fdddb5`. `scripts/impact-dashboard.js` is an idempotent installer for Script Include `ImpactMetrics`, UI page `x_cdltd_frontdoor_impact.do`, and module One Front Door → **Impact Dashboard** (agent role). The user then asked me to finish Phases 8 and 10.

- **Verified on the instance.**
  - All 3 records exist, and the page renders live data as admin and as frank.finance (agent role).
  - Figures at 12:16: 26 messages, 38% solved by a help article, 9 team cases from 7 requests, 0 repeats, 100% SLAs not breached, 10 of 13 Claude calls answered, average 2.2 s, $0.00024 per message.
- **Added a "Student satisfaction" section** (Phase 10 results), applied to both the installer file and the live script include. The generated SI is byte-identical: 9,808 characters on both sides.
  - Tiles: average rating, % happy (4–5), % "only had to tell us once", and response rate (ratings ÷ closed requests). Each count notes how many responses are demo seed data.
  - Bar chart: ratings 5 to 1.
  - Empty state: "No feedback yet".
- **Chart fix.** Rows with a count of 0 drew a 2% stub bar that read as a nonzero value. They now draw no bar.

## Phase 10: Satisfaction survey (11 Dec 2026, 12:15–12:25)

I didn't use the Survey/Assessment plugin, so no plugin activation was needed. Feedback is stored on the student's request (the parent case).

- **New fields** on `x_cdltd_frontdoor_student_case`, all in app scope:
  - `csat_rating` (integer 1–5)
  - `csat_repeated` (boolean, "had to repeat their story", which measures the core promise)
  - `csat_comment` (1000 characters)
  - `csat_submitted` (date/time)
- **New widget `fd_feedback`**, in its own container below the request on page `fd_request`. The core `fd_request` widget is untouched.
  - **When it shows:** only to the request's own student, and only once every team is done (the request is inactive). A child case id resolves to its parent.
  - **What it asks:**
    - "How happy are you…": native radio buttons 1–5, each with a text label.
    - "Did you have to explain your situation again…": No / Yes.
    - An optional comment.
  - **On send:** it shows a thank-you, the rating can only be given once, and the update runs with `setWorkflow(false)` so no notifications fire.
- **Demo data.** Ratings on the 3 closed seed requests: Priya 5, Tom 4, Sam 3 (Sam: "had to repeat", which keeps the metric honest). **Aisha's closed SC0001027 is left unrated on purpose so the presenter can rate it live.** The same block is in `scripts/seed-demo-data.js` and in Fix Script *OFD Seed demo data*. It only fills empty ratings. *OFD Reset demo* doesn't touch seed records, so the ratings survive a reset.

**Tests:**
- **aisha.khan, SC0001027 (resolved):** the form shows, matching the request card's width. I chose 4, No, and a comment, then clicked Send. The thank-you showed "4 out of 5", and the values were stored correctly. I then cleared the test rating, and the widget shows the form again.
- **aisha.khan, SC0001046 (open, with 2 teams):** no form.
- **Dashboard:** average 4.0 / 5, 67% happy, 67% only told us once, 75% response rate (3 of 4 closed). All responses are marked as demo seed data.

**Backup:** update set v1.0.7, 397 updates, exported to `backups/one-front-door-final.xml`. It includes the Phase 6, 8 and 10 records. The credential sys_id is redacted and the secret scan is clean.
