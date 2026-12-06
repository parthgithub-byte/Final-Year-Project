# Case Report CR-2025-027: SIM Swap Fraud (Held)

Policy code: CR-2025-027 | Version: 1 | Owner: Fraud Operations

All details are fictional and anonymised. The customer is referred to as Customer A.

## Summary

Customer A, a 56-year-old shop owner, lost mobile service at about 21:30 and did not notice until morning. In between, an attacker used OTPs sent to a duplicate SIM to reset NETBANKING access and attempt transfers totalling INR 4,10,000. The bank's SIM-swap watch placed two transfers on hold. Outcome: hold, escalate, in-branch re-verification. Loss prevented: INR 3,60,000. Loss: INR 50,000 from a transfer that went through before the watch triggered.

## Alert details

- Channels: NETBANKING and UPI.
- Telecom swap flag received at 22:05: the number had a new SIM issued at 21:48.
- Alert time: 23:12 for a NETBANKING transfer of INR 1,80,000 to a new beneficiary.
- Risk score: 75. Rules fired: new beneficiary plus high amount (30), new device (20), amount versus average (15), odd hour was not yet active because the time was before midnight; the later transfer at 00:20 added 10. Final score 85 on second alert.
- Customer A's 90-day average: INR 14,000.

## Timeline

- 21:48: SIM re-issued (telecom partner flag).
- 22:20: new mobile-banking device registered; OTP delivered to the new SIM.
- 22:41: password reset and beneficiary added.
- 22:58: UPI transfer of INR 50,000 completed to a new VPA (just at the limit, no review).
- 23:12: transfer of INR 1,80,000 flagged and parked (first hold).
- 00:20: second transfer of INR 1,80,000 attempted from the same session; held and the channel blocked.

## Investigation

1. The analyst saw the SIM-swap flag in the alert and recognised TYP-05, where transfers above INR 25,000 to new beneficiaries inside the 72-hour watch are held for callback (POL-07).
2. Callback to the registered number was deliberately not used. Instead, the secondary mobile (the shop's landline contact on KYC) was called at 07:40. Customer A confirmed their phone had shown "No Service" since the previous night and they had not made any transfers.
3. The investigator confirmed SIM swap, kept the hold, blocked NETBANKING, UPI and revoked the device.
4. The customer was advised to visit the operator with ID to restore the SIM, and to come to the branch for re-verification with photo ID.
5. Recall requests were sent for the INR 50,000 UPI transfer; the VPA was linked to a known mule account (see TYP-02) and INR 12,000 was recovered.

## Evidence cited

TYP-05, SOP-05 callback rules, SOP-04, POL-07, POL-01 for approval of the hold above INR 1,00,000.

## Lessons

- A SIM swap flag followed by a device change within 24 hours is a very strong signal.
- The INR 50,000 UPI transfer passed because the review threshold applies to amounts above INR 50,000. For SIM-swap flagged accounts the watch threshold was lowered to INR 25,000.
- Never call the swapped number to verify. Services were restored only after in-branch re-verification.
