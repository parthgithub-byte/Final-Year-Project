# Policy: New Device and New Beneficiary Cooling Period

Policy code: POL-07 | Version: 1 | Owner: Fraud Operations

## Purpose

A cooling period is a short delay or extra check applied right after a high-risk setup event, such as adding a payee or registering a device. Most account takeovers and scam payments occur within hours of such an event. The cooling period gives the customer and the bank time to notice and stop fraud.

## Cooling periods

| Event | Cooling period | Restriction during the period |
|---|---|---|
| New beneficiary added (NETBANKING, IMPS, NEFT) | 24 hours | Transfers above INR 50,000 to that beneficiary are routed to fraud review |
| New UPI payee, first transfer | 24 hours | First transfer above INR 25,000 triggers an in-app confirmation and review if score is 40 or above |
| New device registered for mobile banking | 12 hours | Daily transfer limit reduced to INR 25,000 |
| Password or UPI PIN reset | 12 hours | New beneficiary additions blocked, transfers above INR 25,000 reviewed |
| Mobile number or email change | 24 hours | High-value transfers above INR 50,000 need callback |
| SIM-swap flag from telecom partner | 72 hours | Transfers above INR 25,000 to new beneficiaries held for callback |

## Reading the rule: transfers above INR 50,000 to a beneficiary added within 24 hours

This is the standard "new beneficiary plus high amount" case. It carries the highest single weight in the risk score (30 points). The analyst checks:

1. When and from which device the beneficiary was added.
2. Whether the customer knows the beneficiary, through callback.
3. Whether the customer is a repeat payer to similar payees.
4. Whether other cooling-period events exist in the same session; combined events extend the period to the longest of them.

## Customer experience

- The customer is notified by SMS and in-app message at the time of addition: "A new payee was added. If this was not you, call our helpline."
- Customers may request a shorter period in a branch with identity verification. The branch officer records the request. The investigator may approve a shortened period to a minimum of 4 hours.
- Business customers with a registered maker-checker setup may be given a documented exemption for pre-approved vendor lists.

## Overrides

An analyst may release a review early if the customer confirms by a verified callback and the score is below 70. For scores of 70 or above an investigator approves. An override must be recorded with a reason.

## Splitting and evasion

Transfers split into several amounts below INR 50,000 within 60 minutes to the same or related new beneficiaries are treated as one transfer.

## Related documents

TYP-03, TYP-05, POL-08, SOP-07, GUI-01.
