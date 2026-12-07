import { Router } from "express";
import { z } from "zod";
import { searchKb } from "../../rag/search.js";
import { requireAuth } from "../../middleware/auth.js";

// GET /kb/search?q=&mode=hybrid|vector|keyword&k=5&docType=sop
// The retrieval tester in the UI, and a quick way to check what the agent will see.
const Query = z.object({
  q: z.string().trim().min(1).max(500),
  mode: z.enum(["hybrid", "vector", "keyword"]).default("hybrid"),
  k: z.coerce.number().int().min(1).max(50).default(5),
  docType: z.string().optional(),
  code: z.string().optional(),
});

export const kbRouter = Router();
kbRouter.use(requireAuth);

kbRouter.get("/search", async (req, res) => {
  const { q, mode, k, docType, code } = Query.parse(req.query);
  const started = Date.now();
  const data = await searchKb({ query: q, mode, k, filters: { docType, code } });
  res.json({ data, mode, tookMs: Date.now() - started });
});
