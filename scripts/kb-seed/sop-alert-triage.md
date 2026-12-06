# SOP: Alert Triage

Policy code: SOP-01 | Version: 1 | Owner: Fraud Operations

## Purpose

This procedure describes how a fraud analyst reviews a new alert in the queue, decides how urgent it is, and moves it to the right outcome. It applies to alerts on UPI, NETBANKING and CARD channels. The goal is a first decision within the service times below, with enough documented reasoning for an investigator to rely on it.

## Service times

- Risk score 70 to 100 (high): first review within 15 minutes of alert creation.
- Risk score 40 to 69 (medium): first review within 2 hours.
- Risk score 0 to 39 (low): first review within one business day, or batch-closed under POL-03.

## Triage steps

1. **Open the alert and read the score breakdown.** Note which rules fired: new beneficiary with high amount, new device, velocity in 10 minutes, amount versus customer average, odd hour 00:00-05:00, IP location mismatch. See GUI-01 for the weights.
2. **Check whether the transaction is still pending.** If funds have not yet left the bank, the priority is higher because a hold can still prevent loss.
3. **Pull customer context.** Account age, average transaction amount over 90 days, usual devices, usual city, salary credit dates, known business payees.
4. **Search the knowledge base** for the matching typology and any similar past case. Cite the policy code and case ID in your notes.
5. **Look for linked alerts.** Search for other alerts on the same beneficiary, device or IP in the last 7 days. Linked alerts raise the priority by one band.
6. **Choose a provisional outcome** from the list below.
7. **Write the triage note** following SOP-08: what you saw, what you checked, what you conclude, and the sources cited.

## Provisional outcomes

| Outcome | When to use |
|---|---|
| Close as false positive | Score below 70, a clear explanation from history, no linked alerts. Follow POL-03. |
| Request callback | Medium score or unclear purpose. Start SOP-05. |
| Hold | Pending transaction with score 70 or above, or strong typology match. Follow SOP-04. |
| Escalate | Hold above INR 1,00,000, suspected ring, account freeze, or analyst uncertain. See POL-01. |

## Common triage mistakes

- Closing a high-score alert because the customer "usually does large transfers" without checking the beneficiary.
- Treating a single rule as proof. One rule alone rarely justifies a hold; look at combinations.
- Ignoring the order of events. A new device logged in first and then a beneficiary was added: that order matters.
- Contacting the customer on a number that was changed recently.

## Handover

At shift change, every open alert must have a status note. Alerts older than 4 hours at the high band are flagged to the shift lead. An analyst may not leave a pending-transaction alert without a hold, a release or an escalation decision.

## Quality checks

The shift lead samples 10 percent of closed alerts each week. Missing citations or missing evidence are recorded as quality defects.

## Related documents

POL-01 Escalation Matrix, GUI-01 Risk Scoring, SOP-04 Transaction Hold Procedure.
