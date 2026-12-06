import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { ruleScore } from "../src/scoring/rules.js";
import { extractFeatures, FEATURES } from "../src/scoring/features.js";
import { train, score, c, rng } from "../src/scoring/isolationForest.js";
import { aggregate, computeRisk, setModel, loadModel } from "../src/scoring/score.js";
import { startDb, stopDb, tokenFor } from "./helpers.js";

describe("rule score", () => {
  it("matches the worked example in the report (R_rule = 0.75)", () => {
    // new device, new beneficiary + high amount, no velocity, 4x average, odd hour, home city
    const f = { amount: 40000, avgAmount: 10000, newDevice: 1, newBeneficiary: 1, txnsLast10m: 0, hourIST: 2, ipMismatch: 0 };
    expect(ruleScore(f).score).toBe(0.75);
  });

  it("aggregates only the scores that exist (R = 0.725 with s = 0.70)", () => {
    expect(aggregate({ rule: 0.75, anomaly: 0.7 })).toBe(0.725);
    expect(aggregate({ rule: 0.75, anomaly: null })).toBe(0.75); // rules-only mode
  });

  it("reads velocity, new device and IST hour from history", () => {
    const customer = { avgAmount: 1000, devices: ["d1"], knownBeneficiaries: ["b1"], homeCity: "Pune" };
    const at = new Date("2026-10-01T20:00:00Z"); // 01:30 IST
    const history = [1, 2, 3].map((m) => ({ timestamp: new Date(at - m * 60000), beneficiaryId: "b1", deviceId: "d1" }));
    const f = extractFeatures({ amount: 500, beneficiaryId: "b1", deviceId: "d9", timestamp: at, ipCity: "Delhi" }, customer, history);
    expect(f).toMatchObject({ txnsLast10m: 3, newDevice: 1, newBeneficiary: 0, hourIST: 1, ipMismatch: 1 });
  });
});

describe("isolation forest", () => {
  // a seeded Gaussian cloud of normal points around (0, 0)
  const r = rng(3);
  const gauss = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
  const data = Array.from({ length: 1000 }, () => [gauss(), gauss()]);

  it("c(256) is about 10.2, as in the report", () => {
    expect(c(256)).toBeCloseTo(10.24, 1);
  });

  // T2: same seed -> identical model and scores
  it("is deterministic for a fixed seed", () => {
    const a = train(data, { seed: 7 });
    const b = train(data, { seed: 7 });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(score(a, [3, 3])).toBe(score(b, [3, 3]));
    expect(JSON.stringify(train(data, { seed: 8 }))).not.toBe(JSON.stringify(a));
  });

  it("scores an injected outlier above normal points", () => {
    const model = train(data, { seed: 1 });
    const outlier = score(model, [5, -5]);
    const normal = score(model, [0, 0]);
    expect(normal).toBeLessThan(0.5);
    expect(outlier).toBeGreaterThan(0.65);
  });

  it("falls back to rules-only when the model is missing", () => {
    setModel(null);
    const risk = computeRisk({ amount: 100, beneficiaryId: "b", deviceId: "d" }, { avgAmount: 1000 }, []);
    expect(risk.anomalyScore).toBeNull();
    expect(risk.scoring.degraded).toBe(true);
    loadModel();
    expect(FEATURES).toHaveLength(7);
  });
});

describe("scoring pipeline", () => {
  const app = createApp();
  let auth;
  beforeAll(async () => {
    await startDb();
    loadModel();
    auth = await tokenFor(app, "user");
    await request(app)
      .post("/api/v1/customers")
      .set("Authorization", auth)
      .send({ customerId: "C-2001", name: "Rahul Shinde", avgAmount: 4000, devices: ["DEV-1"], knownBeneficiaries: ["BEN-1"], homeCity: "Pune" });
  });
  afterAll(stopDb);

  const post = (body) =>
    request(app)
      .post("/api/v1/transactions")
      .set("Authorization", auth)
      .send({ customerId: "C-2001", channel: "UPI", ip: "1.2.3.4", ipCity: "Pune", ...body });

  it("scores a usual payment low and opens no case", async () => {
    const res = await post({ amount: 3500, beneficiaryId: "BEN-1", deviceId: "DEV-1", timestamp: "2026-10-01T06:00:00Z" });
    expect(res.body.data.riskScore).toBeLessThan(0.7);
    expect(res.body.data.flagged).toBe(false);
    expect(res.body.data.caseId).toBeNull();
  });

  // T1: new device + new beneficiary + large amount -> R >= tau and a case
  it("opens a case for a takeover-style payment", async () => {
    const res = await post({ amount: 95000, beneficiaryId: "BEN-X", deviceId: "DEV-NEW", ipCity: "Delhi", timestamp: "2026-10-01T21:00:00Z" });
    const txn = res.body.data;
    expect(txn.riskScore).toBeGreaterThanOrEqual(0.7);
    expect(txn.flags).toEqual(expect.arrayContaining(["new_device", "new_beneficiary_high_amount"]));
    expect(txn.scoring.degraded).toBe(false);
    expect(txn.caseId).toBeTruthy();

    const kase = await request(app).get(`/api/v1/cases/${txn.caseId}`).set("Authorization", auth);
    expect(kase.body.data.source).toBe("auto");
    expect(kase.body.data.transactions[0]._id).toBe(txn._id);

    const events = await request(app).get("/api/v1/events").set("Authorization", auth);
    const types = events.body.data.map((e) => e.type);
    expect(types).toEqual(expect.arrayContaining(["txn.created", "txn.scored", "case.created"]));
  });

  it("adds a follow-up flagged payment to the same open case", async () => {
    const first = await request(app).get("/api/v1/transactions?flagged=true").set("Authorization", auth);
    const res = await post({ amount: 90000, beneficiaryId: "BEN-Y", deviceId: "DEV-NEW2", ipCity: "Delhi", timestamp: "2026-10-01T21:05:00Z" });
    expect(res.body.data.flagged).toBe(true);
    expect(res.body.data.caseId).toBe(first.body.data[0].caseId);
    const cases = await request(app).get("/api/v1/cases?customerId=C-2001").set("Authorization", auth);
    expect(cases.body.total).toBe(1);
    expect(cases.body.data[0].transactionIds).toHaveLength(2);
  });
});
