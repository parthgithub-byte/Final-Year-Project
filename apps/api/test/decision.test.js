import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { decide, DEFAULT_DECISION } from "../src/decision/decide.js";
import { DEFAULT_RULES } from "../src/decision/default-rules.js";
import { startDb, stopDb, tokenFor } from "./helpers.js";

const RULES = DEFAULT_RULES.map((r) => ({ ...r, version: 1, active: true }));

const facts = (assessment, kase = {}) => ({
  case: {
    riskScore: 0.75,
    signals: { newDevice: false, newBeneficiaryHighAmount: false, velocity: false },
    ...kase,
  },
  assessment: {
    fraudPattern: "unknown",
    evidenceSufficiency: "sufficient",
    recommendedAction: "escalate",
    ...assessment,
  },
});

describe("decide()", () => {
  // T4: same input twice -> same outcome, same rule version
  it("is deterministic", () => {
    const f = facts({ fraudPattern: "account_takeover" });
    expect(decide(f, RULES)).toEqual(decide(f, RULES));
    expect(decide(f, [...RULES].reverse())).toEqual(decide(f, RULES)); // rule order in the DB does not matter
  });

  // table-driven: every default rule, plus the default
  it.each([
    [
      "takeover signals",
      facts({ fraudPattern: "none" }, { signals: { newDevice: true, newBeneficiaryHighAmount: true } }),
      "R-ATO-SIGNALS",
      "hold",
      true,
    ],
    ["assessed takeover", facts({ fraudPattern: "account_takeover" }), "R-ATO-ASSESSED", "hold", true],
    ["beneficiary fraud", facts({ fraudPattern: "beneficiary_fraud" }), "R-FRAUD-HOLD", "hold", true],
    [
      "insufficient evidence",
      facts({ evidenceSufficiency: "insufficient" }),
      "R-INSUFFICIENT",
      "escalate",
      false,
    ],
    ["mule", facts({ fraudPattern: "mule_account" }), "R-MULE", "escalate", false],
    [
      "clear and low risk",
      facts({ fraudPattern: "none", recommendedAction: "close" }, { riskScore: 0.3 }),
      "R-CLEAR",
      "close",
      false,
    ],
  ])("%s", (_name, f, ruleId, outcome, requiresApproval) => {
    expect(decide(f, RULES)).toMatchObject({ ruleId, ruleVersion: 1, outcome, requiresApproval });
  });

  it("escalates by default when nothing matches", () => {
    expect(decide(facts({}), RULES)).toEqual(DEFAULT_DECISION);
  });

  it("never closes a high-risk case just because the model says so", () => {
    // what a successful injection would look like: the model claims "none / close"
    const fooled = facts({ fraudPattern: "none", recommendedAction: "close" }, { riskScore: 0.8 });
    expect(decide(fooled, RULES).outcome).not.toBe("close");
  });

  it("ignores disabled rules and unknown operators", () => {
    const rules = [
      {
        ruleId: "X",
        version: 1,
        name: "bad op",
        priority: 1,
        conditions: [{ field: "case.riskScore", op: "eval", value: 0 }],
        outcome: "close",
      },
      ...RULES.map((r) => (r.ruleId === "R-MULE" ? { ...r, active: false } : r)),
    ];
    expect(decide(facts({ fraudPattern: "mule_account" }), rules).ruleId).toBeNull();
  });
});

describe("rules and approvals API", () => {
  const app = createApp();
  let inv;
  let user;
  beforeAll(async () => {
    await startDb();
    inv = await tokenFor(app, "investigator");
    user = await tokenFor(app, "user");
  });
  afterAll(stopDb);

  it("keeps rules for investigators only", async () => {
    expect((await request(app).get("/api/v1/rules").set("Authorization", user)).status).toBe(403);
    const res = await request(app).get("/api/v1/rules").set("Authorization", inv);
    expect(res.body.data.map((r) => r.ruleId)).toContain("R-MULE");
  });

  it("editing a rule stores a new version and retires the old one", async () => {
    const body = {
      name: "Mule account: hold",
      priority: 40,
      conditions: [{ field: "assessment.fraudPattern", op: "eq", value: "mule_account" }],
      outcome: "hold",
      requiresApproval: true,
    };
    const res = await request(app).put("/api/v1/rules/R-MULE").set("Authorization", inv).send(body);
    expect(res.body.data).toMatchObject({ ruleId: "R-MULE", version: 2, outcome: "hold" });
    const versions = await request(app).get("/api/v1/rules/R-MULE").set("Authorization", inv);
    expect(versions.body.data.map((v) => [v.version, v.active])).toEqual([
      [2, true],
      [1, false],
    ]);
  });

  it("rejects a rule with an unknown operator", async () => {
    const res = await request(app)
      .post("/api/v1/rules")
      .set("Authorization", inv)
      .send({
        name: "Sneaky",
        priority: 1,
        conditions: [{ field: "x", op: "eval", value: "1" }],
        outcome: "close",
      });
    expect(res.status).toBe(400);
  });

  it("approve runs the simulated action and closes; reject reopens with no action", async () => {
    const { Case } = await import("../src/modules/cases/model.js");
    const pending = () =>
      Case.create({
        customerId: "C-1",
        status: "pending_approval",
        decision: {
          outcome: "hold",
          requiresApproval: true,
          ruleId: "R-ATO-SIGNALS",
          ruleVersion: 1,
          reasons: [],
        },
      });

    const a = await pending();
    const ok = await request(app)
      .post(`/api/v1/cases/${a._id}/approve`)
      .set("Authorization", inv)
      .send({ comment: "Customer confirmed no transfer" });
    expect(ok.body.data).toMatchObject({
      status: "closed",
      approval: { approved: true, comment: "Customer confirmed no transfer" },
    });
    expect(ok.body.data.resolution).toMatch(/held/);
    expect((await request(app).post(`/api/v1/cases/${a._id}/approve`).set("Authorization", inv)).status).toBe(
      409,
    );

    const b = await pending();
    const no = await request(app).post(`/api/v1/cases/${b._id}/reject`).set("Authorization", inv).send({});
    expect(no.body.data).toMatchObject({ status: "open", resolution: null, approval: { approved: false } });

    const log = await request(app).get("/api/v1/audit?action=decision.").set("Authorization", inv);
    expect(log.body.data.map((e) => e.action)).toEqual(
      expect.arrayContaining(["decision.approved", "decision.rejected"]),
    );
  });

  // T6 (approve half): a user calls approve -> 403
  it("lets only investigators approve", async () => {
    expect(
      (await request(app).post("/api/v1/cases/000000000000000000000000/approve").set("Authorization", user))
        .status,
    ).toBe(403);
    expect(
      (await request(app).post("/api/v1/cases/000000000000000000000000/approve").set("Authorization", inv))
        .status,
    ).toBe(404);
  });
});
