# Policy: False-Positive Handling and Case Closure

Policy code: POL-03 | Version: 1 | Owner: Fraud Operations

## Purpose

Most alerts are legitimate customers doing unusual but genuine things. This policy explains how to recognise a false positive, how much evidence is needed to close, and how to reduce friction for customers whose large payments are typical for them.

## Typical false-positive patterns

- **Salary and bonus days:** a salaried customer receives a credit between the 25th and 3rd of the month and pays rent, EMIs or an investment in a large amount. The beneficiary has been paid in at least 3 of the last 6 months.
- **Business vendor payments:** a proprietor pays a registered supplier INR 2,00,000 to INR 8,00,000 on a recurring cycle, from a registered device, in business hours.
- **Seasonal spending:** festival shopping, travel booking, school fees in April-June and July.
- **Property, gold or vehicle purchase:** one-off but supported by loan sanction or sale agreement.
- **New phone:** new device with same-city IP, customer confirms upgrade.
- **Odd-hour payments by night-shift workers or customers in other time zones:** pattern appears in earlier months.

## Evidence required to close

For a closure the analyst must record at least three of the following:

1. Beneficiary paid before, with dates (minimum two prior payments).
2. Amount within 2 times the customer's 90-day maximum, or supported by a known cycle.
3. Device registered for more than 30 days.
4. IP in the customer's usual city or ASN.
5. Customer confirmation by verified callback.
6. A document such as an invoice, sale deed or payslip, where the customer supplies it.

## Who may close

- Risk score below 40: analyst may close with two evidence items.
- Risk score 40 to 69: analyst may close with three evidence items.
- Risk score 70 or above: only an investigator may close, and must record all of the following: why the high score is explained, the evidence, and the callback outcome.

## Do not close when

- A new beneficiary was added in the same session as a new device and the amount is more than 5 times the customer average.
- The customer cannot be reached and the amount is above INR 1,00,000.
- There is a linked alert, a complaint against the beneficiary or a watchlist hit.
- The customer indicates being pressured by someone.

## Closure codes

FP-REG (regular payee), FP-SAL (salary cycle), FP-BUS (business vendor), FP-NEWDEV (confirmed new device), FP-TRAVEL, FP-OTHER. Each requires a note.

## Feedback to rules

Every false positive closed under FP-SAL or FP-BUS is flagged for rule tuning. Where the same customer produces three false positives in 60 days, the investigator may set a 90-day customer profile note, so that future alerts of the same pattern are scored lower. This never removes monitoring.

## Related documents

Case reports CR-2025-019 and CR-2025-024, GUI-01, GUI-02.
