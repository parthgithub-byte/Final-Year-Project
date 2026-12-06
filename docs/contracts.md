# API and event contracts

Source of truth for shapes: `packages/shared/src/index.js` (Zod). Keep this file in sync with it and with the route table in `TEAM_RESPONSIBILITIES.md`.

## Conventions

- All routes live under `/api/v1`, except `GET /health`.
- Success: `{ data }`. Lists: `{ data: [...], page, limit, total }`.
- Error: `{ error: { code, message, details? } }`. Codes: `VALIDATION`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `INTERNAL`.
- Auth: `Authorization: Bearer <jwt>` on every route except `/auth/login` and `/health`.
- Roles: `user`, `investigator`. An investigator can do everything a user can.

## Routes

| Method | Path | Role | Owner | Purpose |
|---|---|---|---|---|
| POST | `/auth/login` | public | P4 | Email + password, returns `{ token, user }` |
| GET | `/auth/me` | any | P4 | Current user |
| GET/POST | `/customers`, `/customers/:id` (+ PATCH, DELETE) | user | P1 | Customer CRUD, `?q=&page=&limit=` |
| GET/POST | `/transactions`, `/transactions/:id` (+ DELETE) | user | P1 | Create triggers scoring; filters `customerId`, `flagged`, `from`, `to` |
| GET/POST | `/cases`, `/cases/:id` (+ PATCH, DELETE) | user | P1 | Filters `status`, `priority`, `from`, `to` |
| GET | `/events` | user | P1 | Feed, filters `type`, `since` |
| POST | `/cases/:id/investigate` | investigator | P3 | 202, starts the async investigation |
| GET | `/cases/:id/investigation` | user | P3 | Latest run: status, step trace, assessment, decision |
| GET | `/cases/:id/investigations` | user | P3 | All runs for the case, newest first |
| POST | `/cases/:id/approve`, `/cases/:id/reject` | investigator | P4 | Human decision on `pending_approval` cases |
| GET | `/policies`, `/policies/:id` | user | P2 | Files with versions |
| POST | `/policies` (multipart `file`), `/policies/:id/version`, `/policies/:id/archive`, `/policies/:id/restore`, `/policies/:id/reindex` | investigator | P2 | File lifecycle |
| GET | `/kb/search?q=&mode=hybrid\|vector\|keyword&k=` | user | P2 | Retrieval tester |
| GET/POST | `/rules` (`?all=true` adds old versions), `/rules/:ruleId` (PUT creates a new version), `/rules/:ruleId/disable` | investigator | P4 | Versioned decision rules |
| GET | `/audit`, `/audit/verify` | investigator | P4 | Read-only log and chain check |
| GET | `/stats` | user | P1 | Dashboard counters |

## Events

| Type | Payload | Published by |
|---|---|---|
| `txn.created` | `{ txnId, customerId, amount }` | transactions |
| `txn.scored` | `{ txnId, riskScore, ruleScore, anomalyScore, flags }` | scoring |
| `case.created` | `{ caseId, txnId, riskScore }` | scoring |
| `investigation.started` / `.completed` / `.failed` | `{ caseId, ... }` | agent |
| `decision.made` | `{ caseId, outcome, ruleId, ruleVersion }` | decision |
| `action.executed` | `{ caseId, action }` | decision |

## Public functions

- `publish(type, payload, source)`, `subscribe(type, handler)`: `apps/api/src/events/bus.js`
- `scoreTransaction(txn)`: `apps/api/src/scoring/score.js`
- `searchKb({ query, filters, k, mode })` returns `Chunk[]`: `apps/api/src/rag/search.js`
- `startInvestigation(caseId, actor)` returns `{ investigation, done }`, `onAssessment(fn)`: `apps/api/src/agent/investigate.js`
- `decide(facts, rules)` returns `Decision`, a pure function; `caseFactsForRules(caseDoc, txns, assessment)` builds the facts: `apps/api/src/decision/decide.js`
- `audit.log({ actor, action, entityType, entityId, details })`, `verifyChain()`: `apps/api/src/security/audit.js`
- `maskPII(text, map)`, `wrapUntrusted(text, label)`: `apps/api/src/security/`
