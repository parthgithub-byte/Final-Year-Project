import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { rrf, searchKb } from "../src/rag/search.js";
import { startDb, stopDb, tokenFor } from "./helpers.js";
import { makePdf } from "./pdf.js";

// T3: fuse two ranked lists with RRF (k = 60) and compare with values worked out by hand
describe("reciprocal rank fusion", () => {
  it("matches the hand-computed order and scores", () => {
    // vector: a, b, c   keyword: c, a, d
    // a = 1/61 + 1/62 = 0.032522   c = 1/63 + 1/61 = 0.032266
    // b = 1/62        = 0.016129   d = 1/63        = 0.015873
    const out = rrf([
      ["a", "b", "c"],
      ["c", "a", "d"],
    ]);
    expect(out.map((r) => r.id)).toEqual(["a", "c", "b", "d"]);
    expect(out[0].score).toBeCloseTo(0.032522, 6);
    expect(out[1].score).toBeCloseTo(0.032266, 6);
    expect(out[0].ranks).toEqual([1, 2]);
    expect(out[3].ranks).toEqual([null, 3]);
  });

  it("a document found by both searches beats one found by only one", () => {
    const out = rrf([["x", "both"], ["both", "y"]]);
    expect(out[0].id).toBe("both");
  });
});

describe("hybrid search", () => {
  const app = createApp();
  let inv;
  let user;
  const upload = (buffer, name) => request(app).post("/api/v1/policies").set("Authorization", inv).attach("file", buffer, name);
  const search = (q, mode = "hybrid") => request(app).get(`/api/v1/kb/search?q=${encodeURIComponent(q)}&mode=${mode}`).set("Authorization", user);

  beforeAll(async () => {
    await startDb();
    inv = await tokenFor(app, "investigator");
    user = await tokenFor(app, "user");
    await upload(
      Buffer.from("# Cooling Period\n\nPolicy code: POL-03 | Version: 1\n\n## New device\n\nAfter a new device is registered the daily transfer limit is reduced to INR 25,000 for 24 hours."),
      "policy-cooling.md",
    );
    await upload(
      Buffer.from("# Mule Accounts\n\nPolicy code: TYP-02 | Version: 1\n\n## Signs\n\nMany small credits from unrelated senders followed by a quick outflow to new beneficiaries."),
      "typology-mule.md",
    );
  });
  afterAll(stopDb);

  it("finds the right chunk in every mode", async () => {
    for (const mode of ["hybrid", "vector", "keyword"]) {
      const res = await search("daily transfer limit after new device", mode);
      expect(res.status).toBe(200);
      expect(res.body.data[0].source).toBe("policy-cooling.md");
    }
  });

  it("matches exact policy codes through the keyword side", async () => {
    const res = await search("TYP-02");
    expect(res.body.data[0].code).toBe("TYP-02");
    expect(res.body.data[0].keywordRank).toBe(1);
  });

  it("filters by document type", async () => {
    const out = await searchKb({ query: "transfer", filters: { docType: "typology" } });
    expect(out.every((c) => c.docType === "typology")).toBe(true);
  });

  // T8: upload a PDF, then search a phrase from it -> chunk returned with source and page
  it("returns a phrase from an uploaded PDF with its source and page", async () => {
    await upload(makePdf(["Intro page.", "Remote access apps like screen sharing tools are a red flag."]), "guidance-remote.pdf");
    const res = await search("screen sharing remote access red flag");
    expect(res.body.data[0]).toMatchObject({ source: "guidance-remote.pdf", page: 2 });
  });

  // T9: archive a policy file, then search -> its chunks no longer appear
  it("stops returning chunks of an archived file", async () => {
    await request(app).post("/api/v1/policies/policy-cooling/archive").set("Authorization", inv).expect(200);
    const res = await search("daily transfer limit after new device");
    expect(res.body.data.some((c) => c.source === "policy-cooling.md")).toBe(false);
  });

  it("validates the query", async () => {
    expect((await search("")).status).toBe(400);
    expect((await search("x", "magic")).status).toBe(400);
  });
});
