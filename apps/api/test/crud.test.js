import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { startDb, stopDb, tokenFor } from "./helpers.js";

const app = createApp();
let auth;

beforeAll(async () => {
  await startDb();
  auth = await tokenFor(app, "user");
});
afterAll(stopDb);

const api = {
  get: (url) => request(app).get(`/api/v1${url}`).set("Authorization", auth),
  post: (url, body) => request(app).post(`/api/v1${url}`).set("Authorization", auth).send(body),
  patch: (url, body) => request(app).patch(`/api/v1${url}`).set("Authorization", auth).send(body),
  del: (url) => request(app).delete(`/api/v1${url}`).set("Authorization", auth),
};

const customer = { customerId: "C-1001", name: "Meera Joshi", devices: ["dev-a"], knownBeneficiaries: ["BEN-1"] };
const txn = { customerId: "C-1001", amount: 2500, channel: "UPI", beneficiaryId: "BEN-1", deviceId: "dev-a" };

describe("customers", () => {
  it("creates, lists, searches and updates a customer", async () => {
    const created = await api.post("/customers", customer);
    expect(created.status).toBe(201);
    expect(created.body.data.segment).toBe("retail"); // default from the shared schema

    expect((await api.post("/customers", customer)).status).toBe(409); // duplicate customerId

    const list = await api.get("/customers?q=meera");
    expect(list.body.total).toBe(1);

    const patched = await api.patch("/customers/C-1001", { riskTier: "high" });
    expect(patched.body.data.riskTier).toBe("high");
    expect(patched.body.data.name).toBe("Meera Joshi");
  });

  it("rejects an invalid body with the error envelope", async () => {
    const res = await api.post("/customers", { name: "" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION");
  });

  it("needs a login", async () => {
    expect((await request(app).get("/api/v1/customers")).status).toBe(401);
  });
});

describe("transactions", () => {
  it("creates a transaction for a known customer only", async () => {
    expect((await api.post("/transactions", { ...txn, customerId: "C-NOPE" })).status).toBe(400);

    const res = await api.post("/transactions", txn);
    expect(res.status).toBe(201);
    expect(res.body.data.currency).toBe("INR");

    const detail = await api.get(`/transactions/${res.body.data._id}`);
    expect(detail.body.data.customer.customerId).toBe("C-1001");
  });

  it("filters by customer and paginates", async () => {
    await Promise.all([1, 2, 3].map((i) => api.post("/transactions", { ...txn, amount: 100 * i })));
    const res = await api.get("/transactions?customerId=C-1001&limit=2");
    expect(res.body.data).toHaveLength(2);
    expect(res.body.total).toBe(4);
  });
});

describe("cases", () => {
  it("runs the full create / read / update / delete cycle", async () => {
    const t = (await api.get("/transactions?limit=1")).body.data[0];
    const created = await api.post("/cases", { customerId: "C-1001", transactionIds: [t._id], priority: "high" });
    expect(created.status).toBe(201);
    expect(created.body.data.ref).toMatch(/^CR-/);
    const id = created.body.data._id;

    const detail = await api.get(`/cases/${id}`);
    expect(detail.body.data.transactions[0].amount).toBe(t.amount);
    expect(detail.body.data.customer.name).toBe("Meera Joshi");

    expect((await api.get("/cases?status=open&priority=high")).body.total).toBe(1);

    const closed = await api.patch(`/cases/${id}`, { status: "closed" });
    expect(closed.body.data.status).toBe("closed");
    // only open/closed may be set by hand
    expect((await api.patch(`/cases/${id}`, { status: "pending_approval" })).status).toBe(400);

    expect((await api.del(`/cases/${id}`)).status).toBe(204);
    expect((await api.get(`/cases/${id}`)).status).toBe(404);
  });

  it("returns 404 for a malformed id", async () => {
    expect((await api.get("/cases/not-an-id")).status).toBe(404);
  });

  it("counts things for the dashboard and writes audit entries", async () => {
    const stats = await api.get("/stats");
    expect(stats.body.data.customers).toBe(1);
    expect(stats.body.data.transactions).toBe(4);

    const inv = await tokenFor(app, "investigator");
    const log = await request(app).get("/api/v1/audit?action=case.").set("Authorization", inv);
    expect(log.body.data.map((e) => e.action)).toEqual(
      expect.arrayContaining(["case.created", "case.updated", "case.deleted"]),
    );
  });
});
