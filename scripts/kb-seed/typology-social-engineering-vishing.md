# Typology: Social Engineering and Vishing

Policy code: TYP-04 | Version: 1 | Owner: Fraud Operations

## Definition

Vishing is voice phishing. A fraudster telephones the customer, poses as a bank officer, a telecom executive, a courier, a police officer or a government agency, and persuades the customer to reveal secrets or to make a payment. Social engineering more broadly means manipulating the customer rather than breaking into the system. In these cases the transaction is usually authenticated by the genuine customer, which is why technical controls alone do not stop it.

## Frequently used pretexts

- **Fake KYC call:** "Your KYC has expired and your account will be blocked today unless you update it." The caller asks the customer to install a remote-access app or to read out an OTP.
- **Card block or reward points:** the caller says reward points will lapse and asks for card number, expiry date and CVV.
- **Electricity or SIM disconnection:** the customer is told that service will be cut tonight unless a small "verification" payment is made.
- **Digital arrest:** the caller claims a parcel with illegal goods was booked in the customer's name and demands a "security deposit".
- **Refund trick:** the caller claims an erroneous refund was credited and asks the customer to return the amount.

## What the customer is asked to do

1. Share a one-time password received by SMS. The bank states in every message that it never asks for an OTP.
2. Install screen-sharing software such as AnyDesk or TeamViewer.
3. Approve a UPI collect request or enter a UPI PIN to "receive" money.
4. Transfer funds to a "safe" or "RBI" account.

## Detection signals

- An OTP-authenticated transfer to a new beneficiary shortly after a long incoming phone call, if call metadata is available from the customer.
- A remote-access application detected on the device.
- An unusually urgent customer: the customer rushes the call centre or the branch, or has repeated failed PIN attempts.
- The customer is elderly, newly retired or unfamiliar with digital banking, which is a vulnerability factor but not proof.
- Amount is above the customer's 90-day average by a factor of 5 or more.

## Handling approach

The key question to investigators is whether the customer was coached. Ask open questions: "Has anyone called you in the last 24 hours about your account, KYC or a parcel?" Do not lead. Customers are often embarrassed and may initially deny it. A calm, non-blaming tone improves disclosure.

## Recommended action

If there is credible evidence of coaching and the payment is still pending or recallable, hold and escalate to an investigator immediately; the investigator contacts the beneficiary bank for a recall within 2 hours. Block the UPI handle and card temporarily if the customer disclosed credentials. For completed transfers, the customer is advised to file a complaint on the national cybercrime helpline 1930 and the bank assists under GUI-04.

## Customer education

After every vishing case, send the customer the standard advisory under POL-04 stating that the bank never asks for OTP, PIN, CVV or remote-access installation.

## Related documents

CR-2025-032 Vishing OTP Fraud, SOP-05 Customer Callback Verification.
