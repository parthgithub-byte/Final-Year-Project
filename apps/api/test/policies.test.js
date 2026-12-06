import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { chunkPages } from "../src/rag/chunk.js";
import { Chunk } from "../src/modules/policies/model.js";
import { startDb, stopDb, tokenFor } from "./helpers.js";
import { makePdf } from "./pdf.js";

describe("chunker", () => {
  const sentence = (i) => `Sentence number ${i} explains one step of the procedure in plain words.`;

  it("keeps chunks near 700 characters with overlap, and never crosses pages", () => {
    const page1 = Array.from({ length: 40 }, (_, i) => sentence(i)).join(" ");
    const chunks = chunkPages([
      { page: 1, text: page1 },
      { page: 2, text: "Short second page about cooling periods." },
    ]);
    const p1 = chunks.filter((c) => c.page === 1);
    expect(p1.length).toBeGreaterThan(3);
    for (const c of p1) expect(c.text.length).toBeLessThanOrEqual(800);
    // the start of each chunk repeats the end of the previous one
    expect(p1[0].text.endsWith(p1[1].text.slice(0, 30))).toBe(false);
    expect(p1[0].text).toContain(p1[1].text.slice(0, 30));
    expect(chunks.at(-1)).toMatchObject({ page: 2, text: "Short second page about cooling periods." });
  });

  it("starts a new chunk at each heading and remembers it", () => {
    const md = "# SOP\n\n## Step 1: Freeze\n\nBuild a timeline of the last 48 hours.\n\n## Step 2: Compare\n\nCompare the device and IP with history.";
    const chunks = chunkPages([{ page: 1, text: md }]);
    expect(chunks.map((c) => c.section)).toEqual(["Step 1: Freeze", "Step 2: Compare"]);
    expect(chunks[1].text).toBe("Compare the device and IP with history.");
  });
});

describe("policy files", () => {
  const app = createApp();
  let inv;
  let user;
  beforeAll(async () => {
    await startDb();
    inv = await tokenFor(app, "investigator");
    user = await tokenFor(app, "user");
  });
  afterAll(stopDb);

  const md = (body) => Buffer.from(`# Test Policy\n\nPolicy code: POL-99 | Version: 1\n\n## Rule\n\n${body}`);
  const uploadAs = (auth, buffer, name, url = "/api/v1/policies") =>
    request(app).post(url).set("Authorization", auth).attach("file", buffer, name);

  it("lets only investigators upload", async () => {
    expect((await uploadAs(user, md("x"), "pol-test.md")).status).toBe(403);
  });

  it("uploads markdown, reads its code and title, and stores embedded chunks", async () => {
    const res = await uploadAs(inv, md("Transfers above INR 2 lakh need a callback."), "policy-test.md");
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ slug: "policy-test", code: "POL-99", title: "Test Policy", docType: "policy" });

    const chunk = await Chunk.findOne({ slug: "policy-test", text: /callback/ }).select("+embedding");
    expect(chunk.embedding).toHaveLength(384);
    expect(chunk.section).toBe("Rule");

    expect((await uploadAs(inv, md("again"), "policy-test.md")).status).toBe(409);
  });

  it("keeps PDF page numbers on the chunks", async () => {
    const pdf = makePdf(["Page one talks about device binding rules.", "Page two says SIM swap cases are held for 24 hours."]);
    const res = await uploadAs(inv, pdf, "guidance-pdf-test.pdf");
    expect(res.status).toBe(201);
    const detail = await request(app).get("/api/v1/policies/guidance-pdf-test").set("Authorization", user);
    const simSwap = detail.body.data.chunks.find((c) => c.text.includes("SIM swap"));
    expect(simSwap.page).toBe(2);
    expect(simSwap.source).toBe("guidance-pdf-test.pdf");
  });

  it("a new version replaces the old chunks in search", async () => {
    const res = await uploadAs(inv, md("Transfers above INR 5 lakh need a callback."), "x.md", "/api/v1/policies/policy-test/version");
    expect(res.status).toBe(201);
    expect(res.body.data.currentVersion).toBe(2);
    const active = await Chunk.find({ slug: "policy-test", active: true });
    expect(active.every((c) => c.version === 2)).toBe(true);
    expect(await Chunk.countDocuments({ slug: "policy-test", version: 1, active: false })).toBeGreaterThan(0);
  });

  it("archiving takes every chunk out of search, restoring brings the current version back", async () => {
    await request(app).post("/api/v1/policies/policy-test/archive").set("Authorization", inv).expect(200);
    expect(await Chunk.countDocuments({ slug: "policy-test", active: true })).toBe(0);
    await request(app).post("/api/v1/policies/policy-test/restore").set("Authorization", inv).expect(200);
    const active = await Chunk.find({ slug: "policy-test", active: true });
    expect(active.length).toBeGreaterThan(0);
    expect(active.every((c) => c.version === 2)).toBe(true);
  });

  it("rejects unsupported files", async () => {
    const res = await uploadAs(inv, Buffer.from("MZ..."), "virus.exe");
    expect(res.status).toBe(400);
  });
});
