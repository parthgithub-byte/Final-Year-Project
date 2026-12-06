# SOP: Device and IP Analysis

Policy code: SOP-06 | Version: 1 | Owner: Fraud Operations

## Purpose

Device and network signals help to decide whether a session was operated by the genuine customer. This procedure standardises how investigators read and record these signals. Device and IP data is personal data and must be handled under POL-05.

## Data points collected

- Device ID (hashed fingerprint), model, operating system, app version.
- First-seen and last-seen dates for the device on this account.
- IP address, ASN (network provider), geolocation city and state.
- Flags: VPN, proxy, Tor exit node, data-centre hosting, emulator, rooted or jailbroken device, remote-access tool installed.
- Session length, number of failed logins, and time between login and first transfer.

## Step-by-step analysis

1. **Device history:** list devices seen on the account in the last 180 days. If the device in the alert is not on the list, mark "new device". Devices first seen within the last 12 hours are "very new".
2. **Linked accounts:** search other accounts that used this device or IP in the last 90 days. More than 3 distinct customers on one device is a strong mule or fraud-farm indicator.
3. **IP location:** compare the IP city with the customer's usual city and with their last 10 sessions. A mismatch over 300 km, or a different country, triggers the IP location rule.
4. **IP type:** hosting providers and VPNs are not proof of fraud on their own, because some customers use VPNs. Treat them as a modifier.
5. **Time pattern:** check whether the session is outside the customer's normal hours.
6. **Behaviour:** very fast beneficiary addition, pasted credentials, or a session that begins right after a password reset suggests automation or an attacker.

## Interpreting combinations

| Combination | Interpretation |
|---|---|
| New device + IP mismatch + beneficiary added | Probable account takeover. |
| New device + same city IP + customer confirms | Likely genuine new phone. |
| Known device + foreign IP | Possible travel; verify. |
| One device, 4 or more customers | Mule farm or shared device; escalate. |
| Emulator or remote-access tool + OTP transfer | Possible vishing; check TYP-04. |

## Travelling customers

Customers on holiday, business trips or using corporate networks often trigger IP rules. Check for travel signals such as recent foreign card spend, airline or hotel transactions, or earlier customer notice of travel. If present, lower the weight but still confirm through a callback for transfers above INR 50,000.

## What not to do

Do not rely on geolocation from IP as an exact location; it is accurate only to city level and sometimes only to state level. Do not disclose the IP address or device details to the customer beyond what is necessary, such as "a new device".

## Recording

Capture screenshots or exported log lines showing device ID, IP, ASN and timestamps. Cite this SOP and attach the output to the case under SOP-08.
