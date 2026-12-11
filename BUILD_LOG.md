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
