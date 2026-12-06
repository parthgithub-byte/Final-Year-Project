# Typology: Account Takeover (ATO)

Policy code: TYP-01 | Version: 1 | Owner: Fraud Operations

## Definition

Account takeover occurs when a person other than the genuine customer gains control of a Sahyadri Cooperative Bank NETBANKING or mobile-banking profile and uses it to move money. The attacker usually obtains credentials through a phishing link, a fake bank website, malware on the customer's phone, or credentials reused from a breached third-party site. Unlike a customer who is deceived into sending money, in an ATO the attacker is the one operating the session.

## Typical sequence of events

1. The customer receives an SMS or WhatsApp message with a link claiming that a credit card reward will expire or that the account will be blocked.
2. The link opens a lookalike login page and captures the user ID, password and sometimes the OTP.
3. The attacker logs in from a device the bank has never seen, often from an IP address in a different state or from a hosting provider.
4. The attacker changes the registered mobile number, email address or transaction limit, or resets the UPI PIN.
5. Within minutes the attacker adds a new beneficiary and sends a large transfer, commonly 60 to 95 percent of the available balance.

## Red flags

- A login from a new device followed by a beneficiary addition within 30 minutes.
- A password reset or profile change within 24 hours before an outbound transfer.
- A transfer above INR 50,000 to a beneficiary added less than 24 hours earlier.
- An IP location that differs from the customer's usual city by more than 300 km, or an IP flagged as VPN or proxy.
- Session behaviour that is too fast: pasting credentials, no mouse movement, beneficiary added and funded in under 2 minutes.
- Several failed login attempts followed by a success, which suggests credential stuffing.
- Transaction timing between 00:00 and 05:00 when the customer normally banks in the daytime.

## Distinguishing ATO from customer-initiated fraud

Ask whether the device fingerprint is new, whether the session was started by the customer, and whether the customer reports having shared an OTP. If the customer admits making the transfer under pressure from a caller, treat the case as vishing under TYP-04. If the customer denies any knowledge of the session, treat it as ATO and follow SOP-02.

## Typical outflow channels

Attackers prefer UPI and IMPS because settlement is instant. Funds are often split into two to four transfers of INR 49,000 or below, in an attempt to stay beneath the INR 50,000 beneficiary-review limit. Investigators should look at the total across the session and not at each transfer alone.

## Recommended action

For a probable ATO with a risk score of 70 or above, the analyst places a temporary hold under SOP-04, blocks further NETBANKING sessions, and escalates to an investigator. Where funds have already left the account, the investigator contacts the beneficiary bank within the same business day to request a lien. The customer must be contacted through a verified callback number under SOP-05, never through the contact details changed during the suspected session.

## Related documents

SOP-02 Account Takeover Investigation, SOP-06 Device and IP Analysis, POL-02 Transaction Hold and Release, and case report CR-2025-014.
