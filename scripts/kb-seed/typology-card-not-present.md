# Typology: Card-Not-Present (CNP) Fraud

Policy code: TYP-06 | Version: 1 | Owner: Fraud Operations

## Definition

Card-not-present fraud is the use of stolen card details for online or telephone purchases where the physical card is not shown. It affects the CARD channel of Sahyadri Cooperative Bank. Card details are obtained through data breaches, skimming, phishing pages, malicious browser extensions or social engineering. Merchants outside India that do not use two-factor authentication are common targets.

## Typical patterns

- **Card testing:** a series of tiny authorisations of INR 1 to INR 10 at one or several merchants, used to check whether the card is live. Often 5 or more attempts inside 10 minutes.
- **Rapid spend after testing:** after test charges succeed, one or two larger purchases of electronics, gift cards, digital vouchers or travel.
- **Cross-border transactions:** a first-ever international e-commerce purchase on a card that has only domestic history.
- **Subscription abuse:** recurring small debits from unknown merchants.
- **Mismatch of billing and delivery data:** delivery address in a different state, a freight forwarder address, or a newly created email address.

## Detection signals

- Three or more declined and approved attempts within 10 minutes.
- Merchant category code for gift cards, crypto, gaming or money transfer, never used by the customer before.
- Card used from two countries or two states within 2 hours.
- Amount above INR 25,000 on a card whose 90-day average per transaction is below INR 3,000.
- Authentication skipped by the merchant, or repeated wrong OTP entries followed by a success.
- Transaction time between 00:00 and 05:00 local time.

## Customer-driven checks

Contact the customer through a verified callback and ask: "Did you make a purchase of INR X at merchant Y on date Z?" Do not read out the full card number. Ask whether the card is in the customer's possession, whether they recently shopped on an unfamiliar site, and whether they received any suspicious link.

## Chargeback and liability

Where the customer reports an unauthorised CNP transaction within 3 working days, the bank follows its zero-liability approach for the customer subject to the internal liability policy, and begins a dispute with the card network. Reports after 7 working days require additional review. Investigators must log the date and time the customer first reported the issue, since liability depends on it.

## Recommended action

- Risk score 70 or above with testing pattern: decline further authorisations, block the card temporarily, escalate to an investigator.
- Medium score with plausible customer explanation: allow, add a note, and monitor for 48 hours.
- Confirmed fraud: permanently block the card, issue a replacement through the verified address, and raise a network dispute.

## Related documents

SOP-07 Velocity Checks, GUI-02 Odd-Hour Activity, SOP-08 Evidence Documentation.
