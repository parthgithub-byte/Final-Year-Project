# Guidance: UPI Collect-Request Fraud

Policy code: GUI-03 | Version: 1 | Owner: Fraud Operations

## What a collect request is

A UPI collect request is a message from a payee asking the payer to approve a payment. The payer sees a notification in their UPI app and approves it by entering the UPI PIN. The key point is that approving a collect request sends money out, it never receives money. Fraudsters exploit the belief that entering the PIN is needed to "receive" a refund or a prize.

## Common scam scripts

- **Marketplace buyer:** the "buyer" says they have sent payment and the seller needs to "accept" to receive it. The seller approves a collect request and loses the amount.
- **Refund or cashback:** a caller says a failed order will be refunded and asks the customer to approve a request to "confirm" the account.
- **Electricity bill or gas subsidy:** a message threatens disconnection and asks for a small collect approval.
- **Lottery or job offer:** a processing fee is requested via collect.
- **Wrong credit:** the fraudster sends INR 1 or INR 10 first, then calls to ask for it back through a collect request of a larger amount.

## Detection signals

- An incoming collect request from a VPA never seen before, followed within 5 minutes by approval of an amount above INR 5,000.
- Repeated collect requests, 3 or more within 15 minutes, from the same or similar VPAs.
- The payer's session has a long duration while the customer is on a call.
- The payee VPA was created in the last 7 days or is linked to previous complaints.
- Approved amounts rising in steps: INR 1, then INR 500, then INR 9,999.
- A VPA name unrelated to the stated purpose, such as a personal name for a "government subsidy".

## Controls

1. Collect requests from unknown VPAs above INR 2,000 trigger an in-app warning: "You will PAY money if you approve. Do not approve to receive money."
2. Collect requests above INR 15,000 from first-time payees are blocked for 24 hours.
3. Customers may turn off incoming collect requests in the app settings.
4. Known-complaint VPAs are blacklisted and requests from them are rejected automatically.

## Investigator steps

1. Identify the collect request ID, requester VPA and the time of approval.
2. Check whether the payer approved within 2 minutes of the request.
3. Ask the customer, by verified callback, what they believed the approval would do.
4. Check the payee VPA for other complaints and for links to mule accounts (TYP-02).
5. Request a recall from the payee bank immediately and log the reference.

## Recommended action

If the amount is pending or recallable, hold and escalate. If the customer was deceived into approving, classify it as a deception case and escalate to an investigator; the bank pursues recall and informs the customer of the 1930 complaint route. See CR-2025-036 for an example.

## Related documents

TYP-04, TYP-02, POL-04.
