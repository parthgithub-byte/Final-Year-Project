# Case Report CR-2025-032: Vishing and OTP Sharing (Escalated)

Policy code: CR-2025-032 | Version: 1 | Owner: Fraud Operations

All details are fictional and anonymised. The customer is referred to as Customer A.

## Summary

Customer A, a 68-year-old retired teacher, received a call from a person claiming to be from the bank's KYC team. Under pressure, Customer A shared two OTPs and installed a screen-sharing app. A transfer of INR 95,000 was completed from the customer's own device, and a second attempt of INR 1,40,000 was held. Outcome: escalate to an investigator, recall requested, customer advised and supported.

## Alert details

- Channel: NETBANKING, authenticated from Customer A's known device and home city IP.
- Alert time: 15:48 IST.
- Risk score: 55 for the INR 95,000 transfer (new beneficiary plus high amount 30, amount versus average 15, and 10 for a remote-session IP anomaly). Risk score 70 for the INR 1,40,000 attempt, after a second new beneficiary and the velocity rule.
- Customer A's 90-day average outgoing transaction: INR 6,500.

## Why the first alert scored low

The device and IP were normal, because the fraudster controlled the session remotely through the customer's own phone. This is a typical blind spot of technical scoring and is why vishing is treated as a human-factor typology (TYP-04). See GUI-01, Limits of the score.

## Timeline

- 15:20: a call from an unknown number lasting 41 minutes.
- 15:31: screen-sharing app installed.
- 15:38: new beneficiary added using an OTP.
- 15:41: INR 95,000 transferred. Completed.
- 15:48: second transfer of INR 1,40,000 to a different new beneficiary, held by the analyst under SOP-04.

## Investigation

1. The analyst noticed the long call window and the remote-access indicator on the device (SOP-06).
2. Callback at 15:58 using the long-standing registered number. Customer A said: "He told me my account would be blocked in an hour and that I must read out the code that came on the phone."
3. Coaching was confirmed. The investigator reclassified the case from ATO to vishing.
4. The investigator contacted the beneficiary bank for the INR 95,000 within 90 minutes (target 2 hours), obtained a lien on INR 31,000 that remained, and the rest had already been moved.
5. UPI and NETBANKING were blocked and then restored after the remote-access app was removed with the branch's help.
6. The customer was supported in filing a complaint on 1930 on the same day.

## Escalation and approvals

Escalated to the Investigator Lead on the customer-coaching trigger in POL-01 and because the attempted amount was above INR 1,00,000. The Principal Officer was informed for a possible report under GUI-04 because the beneficiary account matched a known mule pattern.

## Evidence cited

TYP-04, SOP-05, SOP-06, POL-01, POL-04, GUI-04.

## Lessons

- Do not rely on normal device and IP as proof that the customer acted freely.
- Ask open coaching questions on every callback.
- Send the vishing advisory after the case: the bank never asks for OTP, PIN, CVV or app installation.
