# Policy: Escalation Matrix and Approval Authority

Policy code: POL-01 | Version: 1 | Owner: Fraud Operations

## Purpose

This policy defines who may take which fraud-related action, at what amounts, and when a case must be escalated. It exists so that urgent protective steps are not delayed, while irreversible or customer-affecting steps receive a second pair of eyes.

## Roles

- **Fraud Analyst:** triages alerts, places temporary holds, requests callbacks, closes low-risk false positives.
- **Fraud Investigator:** approves high-value holds, freezes, releases and closures of high-score alerts; contacts other banks.
- **Investigator Lead:** reviews holds older than 72 hours and ring cases.
- **Principal Officer (Compliance):** decides on regulatory reports and law-enforcement liaison.

## Authority table

| Action | Analyst | Investigator | Investigator Lead / Principal Officer |
|---|---|---|---|
| Close alert, risk score below 70 | Yes | Yes | Yes |
| Close alert, risk score 70 or above | No | Yes | Yes |
| Temporary hold up to INR 1,00,000 | Yes | Yes | Yes |
| Temporary hold above INR 1,00,000 | Place, then seek approval within 30 minutes | Approve | Approve |
| Release a held amount up to INR 1,00,000 | Yes, with customer confirmation | Yes | Yes |
| Release a held amount above INR 1,00,000 | No | Yes, plus second review | Yes |
| Debit hold or channel block over 24 hours | No | Yes | Yes |
| Full account freeze | No | Yes | Yes |
| Hold older than 72 hours | No | Extend | Review |
| Recall request to another bank | Request | Approve and send | Approve |
| Suspicious transaction report | No | Prepare | Principal Officer files |

## Mandatory escalation triggers

The analyst must escalate to an investigator when any of these is true:

1. Risk score is 70 or above and the analyst proposes any outcome other than a hold.
2. Amount at risk is above INR 1,00,000.
3. Three or more linked accounts, devices or beneficiaries are identified.
4. The customer is a minor, a senior citizen over 70, a staff member, or a politically exposed person.
5. The customer reports that someone coached or threatened them.
6. The customer cannot be reached after 3 attempts over 4 hours.
7. The analyst is unsure which typology applies.

## Escalation timelines

- High-score alerts: escalated within 30 minutes of the decision to escalate.
- Ring cases: investigator lead informed the same day.
- Confirmed loss above INR 10,00,000: Principal Officer informed within 2 hours.

## Where recommendations from the assistant fit

The AI assistant may recommend hold, escalate or close, but it holds no authority. A recommendation to close an alert with risk score 70 or above is always treated as a request for investigator approval, never as a final closure. The investigator must record the approval.

## Conflicts and disagreements

If an investigator and analyst disagree, the more protective action (hold) stays in place until the investigator lead decides. Out-of-hours coverage is provided by the duty investigator; contact is through the fraud control room.

## Related documents

POL-02 Hold and Release, POL-03 False Positives, GUI-01 Risk Scoring.
