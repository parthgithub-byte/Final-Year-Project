# SOP: Velocity Checks

Policy code: SOP-07 | Version: 1 | Owner: Fraud Operations

## Purpose

Velocity means the speed and frequency with which transactions occur. Fraudsters empty accounts quickly, so a sudden increase in count or total amount inside a short window is one of the most reliable fraud signals. This SOP defines the windows, thresholds and investigator steps.

## Standard windows and thresholds

| Window | Threshold that fires the velocity rule |
|---|---|
| 10 minutes | 3 or more outgoing transactions, or total outgoing above INR 75,000 |
| 1 hour | 6 or more outgoing transactions, or total above INR 1,50,000 |
| 24 hours | 15 or more transactions or total above 80 percent of opening balance |
| 10 minutes (CARD) | 3 or more authorisations at different merchants, or 5 or more attempts of any result |
| 24 hours (incoming) | 10 or more credits from 8 or more senders |

The 10-minute rule carries a weight of 15 points in the risk score (GUI-01).

## How to run a velocity check

1. Set the window to end at the alert transaction time.
2. List all transactions in the window across UPI, NETBANKING and CARD. Do not examine channels separately.
3. Count transactions, sum amounts, and list distinct beneficiaries.
4. Compare to the customer's normal baseline: median daily count and the 90-day maximum.
5. Check for splitting: several transfers just under INR 50,000 or INR 1,00,000 to the same or related beneficiaries.
6. Check direction: a burst of credits followed by a burst of debits suggests mule behaviour (TYP-02).

## Interpreting results

- **Burst to many new payees:** typical of ATO or a scripted cash-out.
- **Burst to one payee in equal amounts:** structuring to avoid a threshold.
- **Burst of small card authorisations:** card testing (TYP-06).
- **Burst of legitimate payments:** payroll runs, bulk vendor payments or festival shopping. Check the history for earlier similar bursts on the same days of the month.

## False-positive guardrails

A business customer who disburses salaries on the 1st of each month may produce 40 transfers in 10 minutes. This is not fraud if the payees are known, the amounts match prior months, the device is registered and the IP matches. Document those facts and close under POL-03.

## Splitting detection

Total the amounts of transfers in a rolling 60 minutes. If the sum exceeds INR 50,000 while each transfer is below it, and the beneficiaries are new, treat the group as a single transfer for the purpose of POL-07 and POL-08.

## Recommended action

Velocity alone, with no other rule, is generally a medium risk. Velocity combined with a new device or new beneficiary becomes a hold candidate under SOP-04. Record the window, counts and totals in the case note and cite SOP-07.
