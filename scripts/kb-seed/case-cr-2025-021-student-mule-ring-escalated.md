# Case Report CR-2025-021: Mule Ring of Student Accounts (Escalated)

Policy code: CR-2025-021 | Version: 1 | Owner: Fraud Operations

All details are fictional and anonymised. Account holders are referred to as Customer A to Customer E.

## Summary

Five savings accounts opened within 6 weeks at a single branch near a college campus showed the same flow: many small UPI credits followed by fast transfers to one collector. Combined credits over 9 days were INR 14,70,000. The case was escalated to the Investigator Lead and the Principal Officer as a mule ring. Outcome: escalate, freeze approved, report filed under GUI-04.

## What triggered the alert

Customer A's account (age 38 days, declared occupation: student, declared income band: under INR 15,000 per month) received 23 credits from 19 different senders in one day, each between INR 700 and INR 8,500. Total credit INR 1,12,400. At the end of the day INR 1,09,000 had been sent to one VPA. Risk score 62 on the first alert, then 78 after velocity and amount rules fired on the next day.

## Core pattern observed

- Inflow: 10 or more credits from at least 8 senders in 24 hours, matching TYP-02.
- Outflow: 97 percent of credits left within 45 minutes.
- End-of-day balance below INR 500.
- No spending on everyday items.
- Narrations such as "task", "part", "refund".

## Linkage analysis

Following SOP-03, the investigator searched for shared attributes over 90 days. Findings:

- Customers A, B and C used the same Android device ID at different times.
- Customers B, C, D and E logged in from one IP address in a student hostel area.
- All five forwarded money to the same collector VPA, which then moved funds to a wallet and an ATM cash-out account in another city.
- Four of the five accounts were opened within a 10-day window with the same introducer.

## Customer contact

Customer A and Customer D were contacted, with a non-accusatory approach under POL-04. Customer A said a classmate had offered INR 500 per day to "let some payments come through" and had installed the app on a second phone. Customer D said they had not noticed the activity and that their phone had been lent out.

## Actions and approvals

1. Debit holds placed on all five accounts by the analyst, ratified by an investigator within 30 minutes (SOP-04).
2. The Investigator Lead approved a freeze limited to the disputed amounts and debits; credits remained open for 5 days to allow tracing.
3. Liens were placed with remitter banks for traced amounts, and recall requests logged.
4. Network summary prepared with roles: collector, intermediary and cash-out.
5. Principal Officer approved reporting under GUI-04, trigger 2 (ring of three or more accounts).
6. The college branch officer was briefed on introducer controls.

## Evidence cited

TYP-02, SOP-03, SOP-06, SOP-07, POL-01, GUI-04.

## Lessons

- Student accounts with sudden turnover over 10 times declared income should be reviewed at day 30.
- Shared device and IP across unrelated customers is the clearest ring signal.
- Holders are often recruited, not criminals; word customer communication carefully and give financial-literacy advice.
