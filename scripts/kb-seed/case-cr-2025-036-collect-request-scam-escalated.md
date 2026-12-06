# Case Report CR-2025-036: UPI Collect-Request Scam (Escalated)

Policy code: CR-2025-036 | Version: 1 | Owner: Fraud Operations

All details are fictional and anonymised. The customer is referred to as Customer A.

## Summary

Customer A, a 33-year-old home baker, listed a kitchen appliance for sale on an online marketplace. A "buyer" promised to pay in advance and sent three UPI collect requests, telling Customer A to approve them "to receive" the money. Customer A approved all three, paying out INR 38,500 in total. The pattern was caught on the third request and the case was escalated. Outcome: escalate, recall requested, VPA blacklisted.

## Alert details

- Channel: UPI.
- Time: 12:05 to 12:19 IST.
- Collect requests approved: INR 9,999 at 12:05, INR 14,500 at 12:11, INR 14,000 at 12:19.
- Risk score: 40 for the first (new payee, below INR 50,000), 55 after the second, 70 after the third when velocity (3 in 15 minutes) and amount-versus-average (14,000 against a 90-day average of INR 2,100) both fired.

## Why the case was subtle

Each payment was below INR 15,000, the level at which GUI-03 blocks first-time collect requests, so no automatic block applied. The payments were authorised by Customer A on their own device and in their usual location. A single alert looked unremarkable; the sequence was the signal.

## Investigation

1. The analyst identified the requester VPA, created 3 days earlier and with two earlier complaints (GUI-03, detection signals).
2. The analyst applied the velocity check (SOP-07): three outgoing payments to the same requester in 14 minutes, rising amounts.
3. A hold was placed on UPI for Customer A by the analyst at 12:21 (SOP-04), reason code VISH, because the scam is a deception type.
4. Callback at 12:35 (SOP-05): Customer A said, "He told me the money would arrive after I enter my PIN. It said INR 9,999 to pay, but I thought it was a normal receiving step." The customer realised the loss during the call.
5. The investigator confirmed a deception-type case. Because the Customer A was a first-time victim and the amount was below INR 1,00,000, the analyst's hold was ratified rather than escalated for amount, but the case was escalated because the VPA matched a mule account (POL-01 trigger 3).
6. Recall requests were sent to the payee bank by 13:00; INR 14,000 was still unspent and placed under lien.
7. The VPA was blacklisted and the associated account was passed to mule investigation (SOP-03).

## Evidence cited

GUI-03 collect-request guidance, SOP-07, TYP-04, TYP-02, POL-01.

## Customer outcome

Customer A was told how to file a complaint through 1930, was sent the advisory in POL-04, and was told to turn off incoming collect requests in the app. Part of the amount (INR 14,000) was recovered; INR 24,500 was lost.

## Lessons

- Approving a collect request is paying, not receiving.
- Three rising requests from one new VPA within 15 minutes should trigger a UPI hold even when each amount is small.
- Marketplace sellers are the most frequent targets; add an in-app warning for sellers.
