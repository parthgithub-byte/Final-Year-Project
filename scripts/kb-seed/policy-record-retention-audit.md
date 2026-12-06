# Policy: Record Retention and Audit Trail

Policy code: POL-06 | Version: 1 | Owner: Fraud Operations with Internal Audit

## Purpose

This policy sets how long fraud-case records are kept, what must be logged, and how the audit trail is protected. Reliable records allow the bank to defend its decisions, support law enforcement and learn from past cases.

## Retention periods

| Record | Retention |
|---|---|
| Alert, risk score and rule breakdown | 8 years from alert date |
| Case notes, evidence and decisions | 8 years from case closure |
| Customer call recordings | 5 years, or 8 years if linked to a confirmed fraud |
| Suspicious transaction reports and related working papers | 10 years from filing |
| Hold and release logs | 8 years |
| Assistant prompts, retrieved passages and recommendations | 3 years |
| Knowledge-base document versions | Life of the document plus 5 years |
| Data-access logs | 3 years |

Where a legal hold, regulatory enquiry or litigation exists, retention is extended until the matter is closed, irrespective of the table.

## What must be in the audit trail

For every case action, the system records:

- Who: user ID and role.
- What: action type (view, hold, release, close, escalate, edit, export).
- When: timestamp in IST, with server time synchronised.
- Why: reason code and note.
- Before and after values for any change.
- For assistant outputs: model version, the passages retrieved with their document codes, the recommendation and the human decision.

## Integrity

- Audit logs are append-only. Nobody, including administrators, may edit or delete entries.
- Corrections are made by adding a new dated entry that refers to the original.
- Logs are backed up daily and tested for restore every quarter.
- Hash chaining or equivalent tamper-evidence is used for case-decision logs.

## Access to audit logs

Internal Audit and the Principal Officer have full read access. Investigators may read logs for their own cases. Any other access needs the Principal Officer's written approval. Log reads are themselves logged.

## Disposal

At the end of retention, records are securely deleted or irreversibly anonymised. A disposal register lists record type, date, method and approver. Records under a legal hold are never disposed of.

## Case reopening

A closed case may be reopened within the retention period if new evidence appears, such as a victim complaint or a link to a new ring. The reopening is logged and the original decision remains visible.

## Compliance monitoring

Internal Audit samples at least 25 closed cases per quarter to confirm that evidence, approvals and citations meet SOP-08 and POL-01. Findings are reported to the Risk Committee.

## Related documents

SOP-08, POL-05, GUI-04.
