# SOP: Transaction Hold Procedure

Policy code: SOP-04 | Version: 1 | Owner: Fraud Operations

## Purpose

This procedure describes the exact steps an analyst or investigator follows to place, track and lift a hold on a transaction or account. The governing rules on authority and duration are in POL-02; this document covers the mechanics.

## Types of hold

- **Transaction hold:** a single pending payment is parked and not released to the beneficiary. Applies mainly to NETBANKING transfers, IMPS and scheduled UPI.
- **Debit hold:** all outgoing debits are blocked, credits continue to be accepted.
- **Channel block:** UPI, NETBANKING or CARD is switched off, while other channels remain active.
- **Account freeze:** all debits and credits stopped. This needs investigator approval.

## When to hold

An analyst may place a transaction hold when:

1. Risk score is 70 or above, and
2. the transaction is pending or reversible, and
3. at least one typology from the TYP series matches.

For amounts above INR 1,00,000 the analyst must place the hold first and request investigator approval within 30 minutes. A hold must not be delayed to wait for approval if loss is imminent.

## Steps to place a hold

1. Open the case and confirm the transaction ID, amount, channel and status.
2. Select the hold type and enter the reason code: ATO, MULE, BENEF, VISH, SIMSWAP, CNP or OTHER.
3. Enter a short rationale of at least two sentences with policy citations.
4. Set the review deadline. Default is 4 business hours for transaction holds and 24 hours for channel blocks.
5. Trigger the customer callback task under SOP-05.
6. Add the hold to the shift log.

## Customer-facing wording

The customer sees a neutral message: "Your transaction is under additional verification. A representative will contact you on your registered number." Never state that the customer is suspected of fraud and never mention the internal score.

## Tracking and expiry

- A hold with no decision after 4 business hours is escalated automatically to the shift lead.
- A hold older than 24 hours requires a written extension from an investigator.
- A hold older than 72 hours must be reviewed by the investigator lead.

## Lifting a hold

A hold may be lifted by release (funds proceed), reversal (funds returned to the customer) or conversion to a freeze. Release requires a documented customer confirmation, or investigator approval where the amount is above INR 1,00,000. Always record who lifted the hold, when, and why.

## Failure handling

If the transaction has already settled, convert the action to a recall: send a recall or lien request to the beneficiary bank and log the reference number. Do not state to the customer that money is guaranteed to return.

## Audit

Every hold generates audit entries retained under POL-06. A hold without a rationale is a quality defect.
