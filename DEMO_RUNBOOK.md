# DEMO RUNBOOK: One Front Door

**Instance:** https://nowlearning-nlinst04904428-2zudc-0001.lab.service-now.com

| What | URL |
|---|---|
| Student portal | https://nowlearning-nlinst04904428-2zudc-0001.lab.service-now.com/frontdoor |
| Staff portal (recommended for the demo) | https://nowlearning-nlinst04904428-2zudc-0001.lab.service-now.com/fdstaff (or All → One Front Door → Staff portal) |
| Staff: classic UI | All → **One Front Door → My Group's Cases** |
| Staff: crisis cases | All → One Front Door → Crisis Cases |
| Impact dashboard | All → One Front Door → **Impact Dashboard** (`/x_cdltd_frontdoor_impact.do`) |

No passwords are needed: log in as admin and **impersonate** the demo users (user menu → Impersonate user).

| Persona | User | Why they're interesting |
|---|---|---|
| Aisha Khan | aisha.khan | Carer, prefers portal updates; the main 3-team story |
| Priya Sharma | priya.sharma | International; solved by a KB article |
| Tom Reed | tom.reed | Commuter, works 16h a week |
| Sam Okafor | sam.okafor | Works nights; the Careers need adapts to that |
| Wendy Wellbeing | wendy.wellbeing | Wellbeing adviser (receives [CRISIS] alerts) |
| Frank Finance | frank.finance | Finance adviser (demonstrates Hand off) |

## 10 minutes before the demo
1. **Reset:** All → *Fix Scripts* → **OFD Reset demo** → *Run Fix Script*. This deletes demo-run cases and intakes but keeps seed data, users and config.
2. Check that Claude is on: All → One Front Door → Properties → `x_cdltd_frontdoor.llm.enabled` = **true**. To be safe on bad Wi-Fi, set it to `false`. The demo then runs on keyword rules instantly and looks the same, except that team needs are shown as plain descriptions.
3. Open 2 browser windows: one for the student (portal) and one for staff (classic UI). Impersonation is per session, so use a second browser profile or an incognito window for the second user.

## The script (about 5 minutes)
1. **The problem (30s).** Students bounce between 8 offices and repeat their story each time.
2. **One message (Aisha).** Impersonate aisha.khan and open `/frontdoor`. Paste:
   > My mum's been ill, I've fallen behind on my dissertation which is due on Friday, and I can't pay this month's rent. I'm really stressed.

   Click **Get help**. It takes about 3–5 seconds with Claude.
3. **"Here's what we understood."** Point out:
   - Claude's summary
   - **3 teams**, each with a need written for this student
   - "Soon: within a few hours" (deadline cue)
   - the hardship fund article (self-service)
4. Add "I emailed my supervisor last week" in *Anything you've already tried?*, then click **Send to 3 teams**. The page says "Done. You only had to tell us once." Click **Track this request**: 3 teams are shown, each with a response time.
5. **Staff view (Frank).** Impersonate frank.finance → open `/fdstaff` (or the classic UI: My Group's Cases) → open the Finance case. Show the **Passport** tab: the student's own words, Claude's summary, the need, sentiment and distress, and the carer flag and contact preference from her profile. Show the **SLA** related list and the **sibling cases** (Academic Support and Wellbeing). Nobody re-asks.
6. **Hand off.** In `/fdstaff`, choose *Careers* under *Hand off to another team*, add a reason and click **Hand off with passport** (classic UI: Hand off tab → **Hand off to another department**). Optionally impersonate carl.careers: his queue shows the new case with Finance's reason. A new Careers case is created with the passport, and the student is told.
7. **Back to Aisha.** Refresh the request: Careers now appears, and the timeline shows "Another team, Careers, is now helping…".
8. **Crisis (non-graphic).** As any student, type: `I don't feel safe and I can't cope anymore`. The emergency contacts (999, Samaritans 116 123, NHS 111) appear **immediately**, and a P1 case goes to Wellbeing with a 1-hour SLA. As wendy.wellbeing, open Crisis Cases: it's highlighted red. Post an *Additional comment*. The student sees it under "Wellbeing" in the portal, and the case moves to Work in Progress.
9. **Deflection (optional).** As priya.sharma, ask `How many hours can I work part time on my student visa?` and click **That solved it**. The intake is recorded as solved by KB (the seed baseline is a 40% deflection rate).
10. **Feedback (30s).** As aisha.khan, open My requests → **SC0001027** (Resolved). Under "How did we do?", pick a rating, answer "Did you have to explain your situation again?" and click **Send feedback**.
11. **Close: the impact dashboard.** As admin or any staff user: All → One Front Door → **Impact Dashboard**. Show:
    - messages solved by a help article
    - team cases from one message, with **0 repeats**
    - SLAs and crisis cases
    - Claude latency and cost per message
    - **Student satisfaction**: refresh after Aisha's rating and it moves from 3 to 4 responses

## If something goes wrong
| Symptom | Likely cause | Recovery |
|---|---|---|
| "Reading your message…" spins for more than 5s | The Claude API or the event queue is slow | Wait: after 14s the portal falls back to rules automatically. For the rest of the demo, set `x_cdltd_frontdoor.llm.enabled = false` (instant, same flow). |
| Portal shows the wrong person or "Request not found" | Impersonation changed in another tab, because all tabs share one session | Re-impersonate the intended user and reload. Use a separate browser profile for staff vs student. |
| Request shows no teams yet | The routing flow hasn't run yet (it's asynchronous, usually under 2s) | Refresh after a few seconds. If still empty, as admin run in Background Scripts: `new x_cdltd_frontdoor.StudentRouting().routeParent('<parent sys_id>')`. It's idempotent and safe to repeat. |
| Staff can't see comment boxes | Impersonated user isn't in a One Front Door group | Use the staff users above, who are in their department groups. |
| Emails "not arriving" | Demo addresses are @example.com | Show System Mailboxes → Outbox / `sys_email`: the [CRISIS] alert and student updates are there. |

## Placeholders to verify before a real launch
- University out-of-hours and security numbers in `x_cdltd_frontdoor.crisis.contacts_html` are marked **TEAM TO VERIFY**.
