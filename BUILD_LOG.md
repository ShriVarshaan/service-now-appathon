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

## Phase 1: Triage engine (11 Dec 2026, 11:20–12:15)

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
- 12:10: published the app to update set "One Front Door" (162 items) and exported it as XML → `backups/one-front-door-phase1.xml` in this repo. It contains no credentials. The only `api_key` matches are the code that reads the credential at runtime.
