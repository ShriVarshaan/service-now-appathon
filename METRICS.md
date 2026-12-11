# METRICS

Seed baseline (11 Dec 2026), from `x_cdltd_frontdoor_intake`:

| Metric | Value | How it's computed |
|---|---|---|
| Intakes | 25 | all seed intakes |
| Solved by a KB article (deflection) | 10 (40%) | outcome = solved_by_kb |
| Became a case | 15 (60%) | outcome = case_created |
| Departments per multi-issue case | up to 3 from one message | Aisha's message → Academic Support, Finance, Wellbeing |
| Times the student repeats their story | 0 | every child carries the passport (original words + triage) |
| Crisis response target | 1 hour (P1 SLA, Wellbeing) | SLA definition OFD P1 Crisis response |
| Claude triage latency | 1.2–3.7s direct; about 4–6s end to end in the portal (event queue + Claude) | Triage Log latency_ms (live tests 11:46) |
| Claude tokens per triage | about 640 in / 120–560 out (Haiku) | Triage Log input_tokens / output_tokens |

Live numbers: All → One Front Door → Intakes (group by Outcome) and Triage Log.

## Student satisfaction (Phase 10, 12:25)
| Metric | Value | Source |
|---|---|---|
| Average rating | 4.0 / 5 (3 responses, **all demo seed data**) | `csat_rating` on closed requests; Impact Dashboard |
| Happy or very happy (4–5) | 67% (2 of 3) | same |
| "Only had to tell us once" | 67% (2 of 3; Sam's seed rating says they had to repeat themselves) | `csat_repeated` |
| Response rate | 75% (3 of 4 closed requests) | ratings ÷ closed parent requests |

Aisha's closed request is left unrated so the live demo adds the 4th response.

