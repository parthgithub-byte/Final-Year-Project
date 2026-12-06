# Case Report CR-2025-019: Salary-Day Large Payment (False Positive, Closed)

Policy code: CR-2025-019 | Version: 1 | Owner: Fraud Operations

All details are fictional and anonymised. The customer is referred to as Customer A.

## Summary

On the 2nd of the month, Customer A, a salaried software engineer, paid INR 1,85,000 by NETBANKING to a landlord's account, shortly after receiving the salary credit. The payment triggered an alert, which was reviewed and closed as a false positive by an analyst within 40 minutes, with investigator sign-off because the score reached the high band. No hold was applied beyond the initial 20-minute review.

## Alert details

- Channel: NETBANKING, 11:20 IST, a Tuesday.
- Amount: INR 1,85,000, which is 7.4 times Customer A's 90-day average of INR 25,000.
- Risk score: 70. Rules fired: new beneficiary plus high amount (30), amount versus customer average (15) and new device (20). The IP location and velocity rules did not fire. The total of 65 was raised to 70 by a 5-point account-age adjustment.
- Beneficiary was added 6 hours earlier, that morning at 08:50.

## Why the alert looked suspicious

New beneficiary added the same day, a large amount well above the average, and a new device. Together these resemble account takeover (TYP-01).

## Investigation

1. **History check:** Customer A had paid INR 45,000 rent to the same landlord name from a different account of the landlord for the last 5 months. The landlord had changed account because of a bank switch.
2. **Device:** the new device was a replacement phone, registered by an in-app flow that used the OTP sent to the registered number and a selfie liveness check. The IP was in Customer A's usual city, from their home broadband ASN.
3. **Salary pattern:** salary of INR 1,92,000 was credited on the 1st, matching the previous 12 months. The amount of INR 1,85,000 includes a 3-month rent advance for the new flat on a one-time basis.
4. **Callback:** per SOP-05, the analyst reached Customer A at 11:45 on the number registered for 5 years. Identity was verified with date of birth and the branch. Customer A said: "I changed my phone last week, and my landlord moved to a new account; I am paying the advance as per the rent agreement."
5. **Document:** Customer A sent a photo of the rental agreement showing the landlord name, rent and advance, matching the beneficiary name returned by lookup.
6. **Decision:** the transaction was released and the alert closed with code FP-OTHER; because the score was 70, an investigator approved closure per POL-01 and POL-03.

## Evidence cited

POL-03 false-positive closure, POL-08 high-value transfer (relative and not critical because beneficiary name matched), SOP-05, GUI-01.

## Impact and tuning

- Total delay to the customer: 40 minutes.
- The rule was flagged for tuning: a beneficiary name match from lookup plus liveness-verified new device should reduce the score by 15.
- A customer profile note was added: rent payments on the 1st to 3rd of each month.

## Lessons

Salary days produce legitimate large payments. High scores need a clear explanation, but do not need to end in a hold if the callback and documents agree.
