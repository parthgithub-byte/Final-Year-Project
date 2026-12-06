# Case Report CR-2025-014: Account Takeover via Phishing Link (Held)

Policy code: CR-2025-014 | Version: 1 | Owner: Fraud Operations

All details are fictional and anonymised. The customer is referred to as Customer A.

## Summary

Customer A, a 41-year-old salaried employee with a savings account of 6 years, had INR 2,85,000 transferred out of their account in a session they did not start. The bank held a NETBANKING transfer of INR 2,40,000 and blocked the session. Outcome: hold, escalate, confirmed account takeover. INR 2,40,000 was saved; INR 38,500 sent earlier in smaller UPI transfers was partly recalled.

## Alert details

- Channel: NETBANKING, followed by UPI.
- Alert time: 02:14 IST on a Saturday.
- Risk score: 85. Rules fired: new beneficiary plus high amount (30), new device (20), IP location mismatch (10), odd hour (10), amount versus average (15). Velocity did not fire.
- Customer A's 90-day average outgoing amount was INR 9,200; the held transfer was more than 26 times that.

## Timeline

- 01:41: Customer A's profile shows a login from an unseen Android device, IP in a data-centre network in another state, about 1,100 km from Customer A's usual city.
- 01:46: Mobile-banking password reset using an OTP.
- 01:52: New beneficiary "Trading Services" added.
- 02:01: Three UPI payments of INR 12,000, INR 14,500 and INR 12,000 to two new VPAs.
- 02:14: NETBANKING transfer of INR 2,40,000 to the new beneficiary triggered the alert.

## Investigation steps

1. The analyst opened the alert at 02:19 (within the 15-minute high band per SOP-01 plus overnight cover) and matched the pattern to TYP-01.
2. A transaction hold was placed at 02:22 under SOP-04, reason code ATO. Amount above INR 1,00,000 so approval was requested; the duty investigator approved at 02:35 per POL-01.
3. NETBANKING sessions were locked and the new device revoked.
4. Customer contact was delayed until 07:30 to respect GUI-02; the callback used the number registered 4 years ago.
5. Customer A said they had received an SMS the previous evening about "credit card reward points expiring" and entered credentials on a linked page. They did not start any session after 22:00.
6. The investigator confirmed ATO. The held transfer was rejected; funds remained in Customer A's account.
7. Recall requests were sent to two beneficiary banks at 09:10; INR 20,500 was recovered from one of them.
8. Customer A reset credentials at the branch and received the standard advisory per POL-04.

## Evidence cited

SOP-02 ATO investigation, SOP-06 device analysis, TYP-01, POL-07 (the beneficiary was within 24 hours and amount above INR 50,000), GUI-01 for weights.

## Decision and approvals

Hold approved by duty investigator. Case closed as confirmed fraud after 3 days. Referred to the Principal Officer as a confirmed-loss case under GUI-04, as loss after recall was INR 18,000, an amount above INR 10,000.

## Lessons

- The phishing SMS impersonated the bank's reward programme; the phishing domain was reported for takedown.
- Password reset followed by beneficiary addition in 6 minutes is a strong ATO sequence.
- The cooling-period rule was effective: without the INR 50,000 review the main transfer would have left the bank.
