import { Router } from "express";
import { AuditEntry } from "./model.js";
import { verifyChain } from "../../security/audit.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";

export const auditRouter = Router();
auditRouter.use(requireAuth, requireRole("investigator"));

// read-only list, newest first; filter by action, entity or actor
auditRouter.get("/", async (req, res) => {
  const filter = {};
  if (req.query.action) filter.action = new RegExp(`^${escape(req.query.action)}`);
  if (req.query.entityType) filter.entityType = req.query.entityType;
  if (req.query.entityId) filter.entityId = req.query.entityId;
  if (req.query.actor) filter.actor = req.query.actor;

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, parseInt(req.query.limit) || 50);
  const [data, total] = await Promise.all([
    AuditEntry.find(filter)
      .sort({ seq: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    AuditEntry.countDocuments(filter),
  ]);
  res.json({ data, page, limit, total });
});

auditRouter.get("/verify", async (_req, res) => {
  res.json({ data: await verifyChain() });
});

function escape(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
