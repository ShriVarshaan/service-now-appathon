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

### Claude (LLM) tests: NOT RUN YET
These need the `Anthropic Triage` credential sys_id from the team. When it arrives: set `x_cdltd_frontdoor.llm.credential_sys_id`, set `llm.enabled = true`, re-run the five sentences (5 calls, about $0.0015) and paste the results here.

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

## Phase 3: Seed data (11 Dec 2026, 11:40–11:52), kept lean because of the 14:30 deadline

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
