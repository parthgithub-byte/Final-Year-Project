# Guidance: Risk Scoring Explained to Investigators

Policy code: GUI-01 | Version: 1 | Owner: Fraud Operations

## Purpose

Every alert carries a risk score from 0 to 100. The score is the sum of weighted rules that fired, capped at 100. This guide explains each rule, how it should be interpreted, and what the score does and does not mean. The score supports judgement; it does not replace it.

## Rule weights

| Rule | Weight | Fires when |
|---|---|---|
| New beneficiary plus high amount | 30 | Beneficiary added within 24 hours and amount above INR 50,000 |
| New device | 20 | Device not seen on the account in the previous 180 days |
| Velocity in 10 minutes | 15 | 3 or more outgoing transactions, or above INR 75,000, inside 10 minutes |
| Amount versus customer average | 15 | Amount at least 5 times the 90-day average |
| Odd hour | 10 | Transaction between 00:00 and 05:00 IST |
| IP location mismatch | 10 | IP city more than 300 km from usual city, or foreign |

The weights add up to exactly 100. A score of 100 therefore means every rule fired.

## Score bands

- **0 to 39 (low):** usually a false positive. Analyst may close with evidence under POL-03.
- **40 to 69 (medium):** needs a callback or additional context. Analyst may close with three evidence items.
- **70 to 100 (high):** hold candidate. Closure requires investigator approval under POL-01.

## Common combinations

- New beneficiary (30) + amount versus average (15) + new device (20) = 65. Medium but dangerous: look carefully.
- New beneficiary (30) + new device (20) + IP mismatch (10) + odd hour (10) = 70. High; matches account takeover.
- Velocity (15) + odd hour (10) + amount versus average (15) = 40. Medium; often a legitimate burst or card testing, depends on channel.
- Amount versus average (15) alone = low; most salary-day payments land here.

## Interpreting the rules

**New beneficiary plus high amount** is the strongest predictor and appears in most scam losses. See POL-07.

**New device** matters most when it appears together with a profile change; a new phone alone is common.

**Velocity in 10 minutes** is covered by SOP-07. Check the counterpart: is it many payees or one?

**Amount versus average** is relative; see POL-08. It is weak on its own for business customers.

**Odd hour** is the weakest signal in isolation; see GUI-02.

**IP mismatch** is noisy for travellers and VPN users; see SOP-06.

## Limits of the score

- The score does not know about conversations between customer and fraudster.
- A low score does not prove legitimacy: some vishing losses score 35 to 55 because the customer uses their own device and IP.
- A high score does not prove fraud: a salaried customer paying a new landlord at 01:00 from a new phone could reach 70.
- Always cross-check with history and the callback.

## Using the score with the assistant

The assistant explains the score drivers and suggests an action, but the final decision follows POL-01. The assistant must cite this guide when it refers to weights.

## Related documents

SOP-01, POL-03, POL-07, POL-08.
