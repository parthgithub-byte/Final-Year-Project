# Policy: High-Value Transfer Policy

Policy code: POL-08 | Version: 1 | Owner: Fraud Operations

## Purpose

Large transfers carry the highest loss potential. But "high" differs from customer to customer: INR 3,00,000 is routine for a trader and extraordinary for a student. This policy defines high value in relation to the customer's own behaviour, together with absolute floors.

## Definition of high value

A transfer is high value when any one of these is true:

1. **Relative:** amount is at least 5 times the customer's 90-day average outgoing transaction amount (computed excluding the top 1 percent of outliers).
2. **Absolute floor, retail customers:** amount is above INR 1,00,000 in a single transfer.
3. **Absolute floor, business customers:** amount is above INR 5,00,000 in a single transfer.
4. **Balance depletion:** amount leaves less than 10 percent of the available balance.
5. **Daily aggregate:** total outgoing in one day is above 3 times the customer's 90-day maximum daily total.

## Required checks

| Level | Condition | Required action |
|---|---|---|
| Elevated | Relative 5x to 10x, known beneficiary, known device | Score and monitor; no hold if score below 40 |
| High | Relative above 10x, or any floor exceeded | Check beneficiary history, device and IP; callback if score is 40 or above |
| Critical | High plus any of new beneficiary, new device or odd hour | Hold, callback and investigator review |

## Relation to average

The 5x rule is intended to separate real anomalies from normal variation. Example: if a customer's 90-day average is INR 8,000, then a transfer of INR 40,000 or more is flagged at 5x, even though it is below the INR 50,000 beneficiary rule. Conversely, a customer with a 90-day average of INR 1,20,000 who pays INR 2,00,000 to a known landlord is not a relative-high case.

## New customers

For accounts under 90 days old there is not enough history. Use the peer-group average for the same occupation and income band, and apply a stricter floor of INR 50,000.

## Supporting documents

For transfers above INR 5,00,000 retail or INR 25,00,000 business that are held, the investigator may ask for a document: invoice, sale agreement, loan sanction or payslip. The customer is given 2 business days to provide it. The document is stored under POL-06 and not shared.

## Limits and customer choice

Customers can set personal daily limits within the bank's maximum. The investigator may apply a temporary reduction when ATO is suspected. A request to raise limits made inside a cooling period is deferred until the period ends (POL-07).

## Escalation

High-value holds above INR 1,00,000 follow the authority in POL-01. Transfers above INR 10,00,000 that are held for suspected fraud are reported to the investigator lead the same day.

## Related documents

POL-03 False Positives, GUI-01 Risk Scoring, CR-2025-019.
