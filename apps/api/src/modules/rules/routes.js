import { Router } from "express";
import { RuleInput, ApprovalInput } from "@fraud/shared";
import { Rule } from "./model.js";
import { review } from "../../decision/service.js";
import { validate } from "../../middleware/validate.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { httpError } from "../../middleware/error.js";
import { audit } from "../../security/audit.js";

// ---------- rules (investigator only) ----------

export const rulesRouter = Router();
rulesRouter.use(requireAuth, requireRole("investigator"));

// active rules in evaluation order; ?all=true adds the old versions
rulesRouter.get("/", async (req, res) => {
  const filter = req.query.all === "true" ? {} : { active: true };
  res.json({ data: await Rule.find(filter).sort({ priority: 1, ruleId: 1, version: -1 }).lean() });
});

rulesRouter.get("/:ruleId", async (req, res) => {
  const versions = await Rule.find({ ruleId: req.params.ruleId }).sort({ version: -1 }).lean();
  if (!versions.length) throw httpError(404, "NOT_FOUND", "Rule not found");
  res.json({ data: versions });
});

rulesRouter.post("/", validate(RuleInput), async (req, res) => {
  const ruleId = `R-${req.body.name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24)}`;
  if (await Rule.exists({ ruleId }))
    throw httpError(409, "CONFLICT", `A rule named like this exists (${ruleId}); edit it instead`);
  const rule = await Rule.create({ ...req.body, ruleId, version: 1, createdBy: req.user.name });
  await audit.log({
    actor: req.user.name,
    action: "rule.created",
    entityType: "rule",
    entityId: ruleId,
    details: { version: 1 },
  });
  res.status(201).json({ data: rule });
});

// PUT never edits in place: it stores version + 1 and retires the old one
rulesRouter.put("/:ruleId", validate(RuleInput), async (req, res) => {
  const current = await Rule.findOne({ ruleId: req.params.ruleId }).sort({ version: -1 });
  if (!current) throw httpError(404, "NOT_FOUND", "Rule not found");
  const next = await Rule.create({
    ...req.body,
    ruleId: current.ruleId,
    version: current.version + 1,
    createdBy: req.user.name,
  });
  await Rule.updateMany({ ruleId: current.ruleId, version: { $ne: next.version } }, { active: false });
  await audit.log({
    actor: req.user.name,
    action: "rule.versioned",
    entityType: "rule",
    entityId: current.ruleId,
    details: { from: current.version, to: next.version },
  });
  res.json({ data: next });
});

rulesRouter.post("/:ruleId/disable", async (req, res) => {
  const out = await Rule.updateMany({ ruleId: req.params.ruleId }, { active: false });
  if (!out.matchedCount) throw httpError(404, "NOT_FOUND", "Rule not found");
  await audit.log({
    actor: req.user.name,
    action: "rule.disabled",
    entityType: "rule",
    entityId: req.params.ruleId,
  });
  res.json({ data: { ruleId: req.params.ruleId, active: false } });
});

// ---------- approvals: mounted under /cases ----------

export const approvalsRouter = Router();
approvalsRouter.use(requireAuth);

approvalsRouter.post(
  "/:id/approve",
  requireRole("investigator"),
  validate(ApprovalInput),
  async (req, res) => {
    res.json({ data: await review(req.params.id, true, req.user.name, req.body.comment) });
  },
);

approvalsRouter.post(
  "/:id/reject",
  requireRole("investigator"),
  validate(ApprovalInput),
  async (req, res) => {
    res.json({ data: await review(req.params.id, false, req.user.name, req.body.comment) });
  },
);
