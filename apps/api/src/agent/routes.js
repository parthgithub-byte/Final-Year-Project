import { Router } from "express";
import { Investigation } from "./model.js";
import { startInvestigation } from "./investigate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { httpError } from "../middleware/error.js";

// Mounted under /cases next to the case CRUD routes.
export const investigationRouter = Router();
investigationRouter.use(requireAuth);

// 202 Accepted: the run continues in the background. Users cannot investigate (403).
investigationRouter.post("/:id/investigate", requireRole("investigator"), async (req, res) => {
  const { investigation } = await startInvestigation(req.params.id, req.user.name);
  res.status(202).json({ data: investigation });
});

// Latest run for the case, with its live steps.
investigationRouter.get("/:id/investigation", async (req, res) => {
  const inv = await Investigation.findOne({ caseId: req.params.id }).sort({ createdAt: -1 }).lean();
  if (!inv) throw httpError(404, "NOT_FOUND", "This case has not been investigated yet");
  res.json({ data: inv });
});

// Every run, newest first (re-investigations after a reopen).
investigationRouter.get("/:id/investigations", async (req, res) => {
  const runs = await Investigation.find({ caseId: req.params.id })
    .sort({ createdAt: -1 })
    .select(
      "status model assessment.fraudPattern assessment.recommendedAction createdAt finishedAt startedBy",
    )
    .lean();
  res.json({ data: runs });
});
