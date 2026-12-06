# Guidance: Odd-Hour Activity

Policy code: GUI-02 | Version: 1 | Owner: Fraud Operations

## Purpose

Activity between 00:00 and 05:00 IST is treated as odd-hour activity and adds 10 points to the risk score. This guide explains why the rule exists, when it matters and when it should be discounted, so that investigators do not over-react or under-react.

## Why odd hours matter

Fraudsters often act at night because the genuine customer is asleep and will not notice alerts quickly. Account takeovers, SIM-swap cash-outs and card-testing runs frequently take place between 01:00 and 04:00. A delay of a few hours before a customer sees an SMS is often long enough to empty an account.

## Why odd hours also mislead

- Night-shift workers, hospital staff, delivery partners and security staff bank at night.
- Customers abroad, for example in the US or the Gulf, may be awake at what is night in India.
- Automatic debits, standing instructions and scheduled payments run at fixed night times, such as 00:05 for EMIs.
- Many utility and subscription renewals are processed after midnight.
- Importers and exporters deal with overseas suppliers outside Indian business hours.

## Assessment steps

1. Check the customer's historical hour distribution for the last 6 months. If 15 percent or more of outgoing transactions fall between 00:00 and 05:00, discount the rule.
2. Check whether the transaction is scheduled or automated, with a mandate ID.
3. Check the device: a registered device at night is much less suspicious than a new device at night.
4. Check the beneficiary: a known payee is lower risk.
5. Check whether the customer recently travelled or lives in a different time zone.

## Interpretation table

| Situation | Treatment |
|---|---|
| Odd hour only, known device, known payee | Treat as low; close under POL-03 with note. |
| Odd hour plus new device | Medium; callback recommended. |
| Odd hour plus new beneficiary above INR 50,000 | High; hold candidate. |
| Odd hour plus velocity burst on card | Possible card testing; block and callback. |
| Odd hour plus customer is a night-shift worker | Discount the 10 points and document. |

## Callback timing

Do not call the customer between 22:00 and 07:00 unless the score is 70 or above or funds can still be stopped. For lower-risk cases, send an SMS and call in the morning. If the amount is pending and risk is high, call anyway, using a calm tone and apologising for the hour.

## Recommended handling

For a standalone odd-hour alert with no other rule, the usual action is close or monitor. For high-risk combinations, hold and escalate. See case CR-2025-024, where a vendor payment flagged at 02:10 was closed because the pattern was established.

## Related documents

GUI-01, POL-03, SOP-05.
