# ARCHITECTURE

One Front Door is a ServiceNow scoped app (`x_cdltd_frontdoor`). A student writes their problem once. The app works out which teams need to act, and each team gets its own case carrying the student's original words: the "case passport".

## Request flow

```mermaid
flowchart TD
    S[Student types one message] --> I[Intake record]
    I --> T{StudentTriage.triage}
    T -->|always| R[Keyword rules<br/>departments, distress, deadlines, crisis phrases, profile]
    T -->|if llm.enabled and credential set| L[Claude Messages API<br/>JSON reply, validated]
    L -->|error, timeout or bad JSON| R
    R --> M[Merge<br/>union of departments, higher urgency,<br/>crisis if either says so]
    L --> M
    M --> P[Parent Student Case<br/>before-insert BR sets urgency, sentiment, summary]
    P --> F[[Flow: Route Student Case<br/>trigger: created, parent empty]]
    F --> A[Action → StudentRouting.routeParent]
    A --> D{Decision table<br/>urgency, department, carer, international}
    D --> C1[Child case: Dept 1]
    D --> C2[Child case: Dept 2]
    D --> C3[Child case: Dept N]
    C1 & C2 & C3 --> SLA[Task SLAs P1–P4<br/>due date mirrored on case]
    C1 & C2 & C3 --> N[Notifications<br/>team / CRISIS / student]
    P --> HUB[Parent owned by Student Hub]
```

## Data model

```mermaid
erDiagram
    STUDENT_CASE ||--o{ STUDENT_CASE : "parent → children"
    STUDENT_CASE }o--|| DEPARTMENT : department
    STUDENT_CASE }o--o| STUDENT_PROFILE : profile
    STUDENT_CASE }o--o| INTAKE : intake
    INTAKE ||--o{ TRIAGE_LOG : "one row per LLM call"
    DEPARTMENT }o--|| SYS_USER_GROUP : assignment_group
    STUDENT_PROFILE }o--|| SYS_USER : user
```

| Table | Purpose |
|---|---|
| `x_cdltd_frontdoor_student_case` (extends task) | Parent and child cases. Passport fields: original_description, triage_summary, department_need, sentiment, distress_score, crisis_flag, contact_preference, what_ive_tried, department_needs (JSON) |
| `x_cdltd_frontdoor_department` | 8 departments, each with an assignment group, keywords and a default SLA |
| `x_cdltd_frontdoor_student_profile` | Circumstances (international, carer, commuter, working) and contact preference |
| `x_cdltd_frontdoor_intake` | Every message typed, its triage JSON and its outcome (case or solved by KB) |
| `x_cdltd_frontdoor_triage_log` | One row per Claude call: status, latency, tokens, error, fallback. No headers or key are stored |

## Main components

| Component | Type | What it does |
|---|---|---|
| `StudentTriage` | Script Include | Rules engine, Claude call, validation, merge, `applyToCase` |
| `StudentRouting` | Script Include | `routeParent` (idempotent split into children), `priorityFor` (decision table with fallback), `handoff` |
| OFD Triage on insert | Business rule | Triages a new parent case if the portal has not already done it |
| OFD Priority from triage urgency | Business rule | crisis→P1, high→P2, medium→P3, low→P4 |
| OFD Keep original description | Business rule | The student's words can't be edited |
| OFD Close parent when all children closed | Business rule | Closes the parent and tells the student |
| OFD Mirror SLA onto student case | Business rule (task_sla) | Copies due time and breach status to the case for list views |
| Student Case Priority & SLA tier | Decision table | Priority and SLA tier; admins can change it without code |
| Route Student Case | Flow + custom action | Runs `routeParent` when a parent case is created |
| OFD P1–P4 response | SLA definitions | 1h, 4h, 1 business day, 3 business days (children only) |
| Notifications | Email | New case for team; [CRISIS] Wellbeing alert; update for the student (respects contact preference) |
| Hand off to another department | UI Action | New sibling child with passport, work notes, student told |

## Security

- The Anthropic key lives only in a ServiceNow credential record created by a person. The app stores just its sys_id (`llm.credential_sys_id`) and reads the key at call time. Outbound calls go only to `https://api.anthropic.com`.
- ACLs: agents read and write cases; students read only their own cases, intakes and profile; admins manage departments, logs and configuration.
- Crisis: rules can't be downgraded by the LLM. Crisis cases are P1, go to Wellbeing with a 1-hour SLA, and the portal shows emergency contacts immediately.
