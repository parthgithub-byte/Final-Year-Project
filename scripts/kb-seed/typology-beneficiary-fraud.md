# Typology: Beneficiary Fraud and New Payee Scams

Policy code: TYP-03 | Version: 1 | Owner: Fraud Operations

## Definition

Beneficiary fraud covers cases in which money is sent to a newly added payee who turns out to be a fraudster, a mule account, or an account that was misrepresented to the customer. The payee may have been added by the customer after a deceptive approach, or added by an attacker who controls the session. The new payee is the single strongest early signal because most genuine transfers go to people and businesses the customer has paid before.

## Common scam stories

- **Fake investment or trading scheme:** the customer is added to a messaging group promising returns of 3 to 5 percent per week and is asked to pay into several accounts in sequence.
- **Invoice redirection:** a supplier's email is spoofed and the customer is told that bank details have changed. The customer adds the new account and pays a genuine invoice to the wrong place.
- **Marketplace advance:** a buyer or seller asks for a small "token" amount and then a larger amount for "delivery" or "insurance".
- **Relative in emergency:** a message from an unknown number claims to be a relative needing urgent funds.
- **Rental and deposit scams:** an advance for a flat or vehicle that does not exist.

## Detection signals

- The first transfer to a payee is above INR 50,000 and is made less than 24 hours after the beneficiary was added.
- Beneficiary name differs from the account name returned by the name-lookup check.
- The beneficiary account is at a bank or branch with no previous relationship with the customer.
- The customer adds several payees in a single session and pays each in turn.
- The customer's amount is more than 5 times their 90-day average transfer.
- The customer is on a call during the session, indicated by session duration over 20 minutes with long idle periods.

## Cooling period link

Policy POL-07 requires a cooling period for new beneficiaries. During the first 24 hours after addition, outgoing transfers above INR 50,000 are routed to review. This gives the bank time to confirm with the customer and to check the payee against known mule indicators.

## Investigator checklist

1. Confirm when and from which device the beneficiary was added.
2. Check whether the payee account appears on the internal mule watchlist or in any complaint.
3. Ask the customer, through a verified callback, how they came to know the payee and what the payment is for.
4. Compare the stated purpose with the payee's name and account type.
5. Record all answers verbatim and cite them under SOP-08.

## Recommended action

If the customer cannot explain the payee, or the explanation matches a known scam story, hold the transfer and escalate. If the customer is clear, has a prior relationship and can supply a document such as an invoice, the case may be released under POL-02 with a note on the explanation. Customers who insist on proceeding after a warning may be allowed to do so only with investigator approval and a documented warning.

## Related documents

POL-07 Cooling Period Policy, POL-08 High-Value Transfer Policy, TYP-02 Mule Accounts.
