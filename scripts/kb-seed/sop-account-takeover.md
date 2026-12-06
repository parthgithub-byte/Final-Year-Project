# SOP: Account Takeover Investigation

Policy code: SOP-02 | Version: 1 | Owner: Fraud Operations

## Purpose

This procedure explains how an investigator confirms or rules out an account takeover (see TYP-01) and what to do while the investigation is open. It starts when an alert shows a new device, a profile change, or an unexpected beneficiary addition together with a high-value transfer.

## Step 1: Freeze the timeline

Within 10 minutes of assignment, build a timeline of the last 48 hours of customer activity:

- Logins with timestamp, device ID, IP address and city.
- Password, PIN, mobile number or email changes.
- Beneficiary additions and limit changes.
- Transfers, with status (completed, pending, held).

Mark the first event that departs from the customer's normal pattern. This is the suspected point of compromise.

## Step 2: Device and IP comparison

Use SOP-06. Record whether the device has ever been used on this account, whether the IP belongs to a hosting provider, VPN or foreign network, and the distance from the usual city. A new device and an IP mismatch together add 30 points in the score and are the leading ATO signal.

## Step 3: Contain

If any transfer is still pending, apply a hold under SOP-04 immediately. Then:

1. Lock NETBANKING and mobile-banking sessions.
2. Disable newly added beneficiaries.
3. Revoke the new device registration.
4. Place a temporary UPI block if the UPI handle was reset.

Containment is a temporary measure; a permanent account freeze requires investigator approval under POL-01.

## Step 4: Verify with the customer

Use SOP-05. Call only on the number registered at least 30 days ago. Ask:

- Did you log in at [time]?
- Did you add the payee [name]?
- Have you clicked any link in an SMS or WhatsApp message recently?
- Did you share any OTP?
- Have you installed any new app?

Record the answers verbatim.

## Step 5: Decide

| Finding | Decision |
|---|---|
| Customer denies activity, device is new | Confirm ATO. Keep hold, escalate. |
| Customer confirms activity | Release under POL-02, note explanation. |
| Customer confirms login but says they were coached by a caller | Reclassify as vishing, TYP-04. |
| Customer unreachable after 3 attempts over 4 hours | Keep hold, escalate to investigator lead. |

## Step 6: Recovery actions

- Send recall requests to the beneficiary banks within the same business day.
- Help the customer reset credentials in the branch or through the verified process.
- Advise the customer to change passwords on email and other sites and to file a complaint on 1930.
- Record the phishing URL, if provided, for blocking.

## Step 7: Document

Complete the case record following SOP-08. Include the timeline, the device comparison, the call record, citations to this SOP and TYP-01, and the final decision. Cases with confirmed loss are copied to the Principal Officer for GUI-04 assessment.

## Quality gate

An ATO case is not closed until: the customer has been contacted, containment has been recorded, recall requests have been logged, and a second investigator has reviewed any decision to release a held amount above INR 1,00,000.
