# Typology: SIM Swap Fraud

Policy code: TYP-05 | Version: 1 | Owner: Fraud Operations

## Definition

In a SIM swap, a fraudster convinces a mobile operator to issue a duplicate SIM for the customer's number, or exploits an eSIM transfer. The genuine SIM stops working and the fraudster receives all calls and SMS, including bank OTPs. Combined with credentials obtained by phishing or from earlier data leaks, this enables full-value transfers without any alert reaching the customer.

## How it unfolds

1. The fraudster collects personal details: name, date of birth, address and Aadhaar copy fragments obtained from leaks or social media.
2. A duplicate SIM is requested at a retail outlet or through an online eSIM request using forged identification.
3. The customer notices "No Service" on their phone, often late at night, and assumes a network problem.
4. The fraudster resets the NETBANKING password or registers a new mobile banking device using OTPs on the new SIM.
5. Large transfers are made before the customer can react, most often within 2 to 6 hours of the swap.

## Red flags

- The customer's mobile number was re-issued with a new SIM or IMSI within the last 72 hours, as per the telecom swap indicator.
- Mobile banking is re-registered on a new device within 24 hours of the swap indicator.
- SMS delivery receipts fail or show a new network identity.
- An OTP-authenticated login, password reset and beneficiary addition in one session.
- A transfer above INR 50,000 within 72 hours of a SIM change.
- The customer cannot be reached on the registered number for callback.

## Distinguishing from ordinary SIM replacement

Customers replace lost or damaged SIMs regularly. A swap alone is not a fraud signal. It becomes a signal when it is followed within 72 hours by a device change, profile change or high-value transfer. The bank applies a SIM-swap watch period of 72 hours after any swap flag, during which transfers above INR 25,000 to new beneficiaries are held for callback.

## Callback complication

Because the fraudster controls the number, a call to the registered mobile may reach the attacker. Investigators must use an alternative verified channel: the landline or secondary mobile on the KYC record, the home branch, or an in-person visit with photo identification. Never read case details to a person who answers on a number that has just been swapped.

## Recommended action

Place an immediate hold on outgoing transfers and block NETBANKING and UPI. Escalate to an investigator the same hour. Ask the customer, through a verified channel, to contact the operator and block the new SIM. Recall funds from beneficiary banks. Re-enable services only after in-branch re-verification.

## Evidence to gather

Swap timestamp, device registration log, OTP delivery logs, IP addresses for the session, and the operator's confirmation where the customer provides it.

## Related documents

CR-2025-027 SIM Swap Case, SOP-05 Customer Callback Verification, POL-07 Cooling Period Policy.
