import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { AuditEntry } from "../src/modules/audit/model.js";
import { audit, verifyChain } from "../src/security/audit.js";
import { startDb, stopDb, tokenFor } from "./helpers.js";

const app = createApp();
beforeAll(startDb);
afterAll(stopDb);

describe("auth", () => {
  it("logs in with the demo account and returns a token without the password hash", async () => {
    await tokenFor(app, "user");
    const res = await request(app).post("/api/v1/auth/login").send({ email: "user@demo.bank", password: "user123" });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe("user");
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it("rejects a wrong password", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({ email: "user@demo.bank", password: "nope" });
    expect(res.status).toBe(401);
  });

  it("requires a token for /me", async () => {
    expect((await request(app).get("/api/v1/auth/me")).status).toBe(401);
  });

  it("keeps the audit log for investigators only", async () => {
    const user = await tokenFor(app, "user");
    const inv = await tokenFor(app, "investigator");
    expect((await request(app).get("/api/v1/audit").set("Authorization", user)).status).toBe(403);
    expect((await request(app).get("/api/v1/audit").set("Authorization", inv)).status).toBe(200);
  });
});

describe("audit hash chain", () => {
  it("verifies an untouched chain, even with parallel writes", async () => {
    await Promise.all(
      Array.from({ length: 10 }, (_, i) => audit.log({ action: "test.write", entityType: "test", details: { i } })),
    );
    const result = await verifyChain();
    expect(result.valid).toBe(true);
  });

  // T5: edit one audit entry, run verifyChain() -> verification fails at that entry
  it("detects an edited entry", async () => {
    const victim = await AuditEntry.findOne({ action: "test.write" }).sort({ seq: 1 });
    await AuditEntry.updateOne({ _id: victim._id }, { $set: { "details.i": 999 } });
    const result = await verifyChain();
    expect(result.valid).toBe(false);
    expect(result.brokenAt).toBe(victim.seq);
  });
});
