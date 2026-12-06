# Case Report CR-2025-024: Business Vendor Payment at Odd Hour (False Positive, Closed)

Policy code: CR-2025-024 | Version: 1 | Owner: Fraud Operations

All details are fictional and anonymised. The customer is referred to as Customer A.

## Summary

Customer A, an importer of electronic components operating a current account, sent INR 6,40,000 to an overseas-linked vendor settlement account at 02:10 IST. The odd-hour and high-amount rules produced an alert with a risk score of 55. After a morning callback and a review of the previous 6 months of activity, the analyst closed it as a false positive. Outcome: close.

## Alert details

- Channel: NETBANKING (business profile with maker-checker).
- Time: 02:10 IST on a Thursday.
- Amount: INR 6,40,000, above the INR 5,00,000 business floor in POL-08 but only 1.3 times Customer A's 90-day maximum of INR 4,90,000.
- Rules fired: odd hour (10), amount versus average (15; the 90-day average of INR 1,05,000 including small payments), velocity (15, three payments in 10 minutes), and IP location mismatch (10; the IP resolved to the data centre of the company's accounting software). Total 50, plus 5 for account-age adjustment: 55.

## Why the alert looked suspicious

Night-time activity, three payments in quick succession and an IP from a hosting network resemble automated cash-out (TYP-01).

## Investigation

1. **Hour distribution:** according to GUI-02, the analyst reviewed the last 6 months. 22 percent of Customer A's outgoing payments occurred between 00:00 and 05:00, because their suppliers are in a different time zone and payments are queued at the supplier's morning. The rule was discounted.
2. **Beneficiary:** the vendor had been paid 9 times in the last 6 months. Beneficiary added 5 months ago, outside the cooling period (POL-07).
3. **Device and IP:** the device was registered for 8 months. The IP matched the ASN of a cloud accounting service that Customer A has used for payment files, seen on 14 earlier sessions.
4. **Maker-checker:** two different users, a maker and a checker, approved the payments, each from known devices.
5. **Velocity:** three payments to three vendors, each matching a pending purchase order. Similar bursts were present on the 5th of each month for the previous 4 months (SOP-07, false-positive guardrails).
6. **Callback:** at 09:30, the finance manager confirmed payments, and the customer said: "These are our standing monthly supplier settlements; the cut-off is at the supplier's 08:00."

## Decision

Closed under FP-BUS by the analyst, since the risk score was 55 and three evidence items (known payee, registered device, customer confirmation) were recorded, per POL-03. The transaction had already been processed because the score did not reach the hold level of 70.

## Evidence cited

POL-03, POL-08, GUI-02 odd-hour guidance, SOP-07, SOP-08.

## Lessons

- Business customers produce clustered, night-time payments legitimately.
- A profile note was added: settlement window 01:00 to 03:00 on the 5th and 20th, and the odd-hour weight was reduced for this customer.
- The hosting-provider IP flag should be considered with the customer's known accounting software.
