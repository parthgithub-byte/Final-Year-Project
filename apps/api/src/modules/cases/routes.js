import { Router } from "express";
import { CaseInput, CaseUpdate } from "@fraud/shared";
import { Case } from "./model.js";
import { Customer } from "../customers/model.js";
import { Transaction } from "../transactions/model.js";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { httpError } from "../../middleware/error.js";
import { paginate, dateRange } from "../../lib/paginate.js";
import { audit } from "../../security/audit.js";

export const casesRouter = Router();
casesRouter.use(requireAuth);

// filters: status, priority, customerId, from, to
casesRouter.get("/", async (req, res) => {
  const filter = { ...dateRange(req.query) };
  for (const key of ["status", "priority", "customerId"]) {
    if (req.query[key]) filter[key] = req.query[key];
  }
  res.json(await paginate(Case, filter, req.query));
});

// the detail view gets the customer and transactions in one call
casesRouter.get("/:id", async (req, res) => {
  const doc = await Case.findById(req.params.id).populate("transactionIds").lean();
  if (!doc) throw httpError(404, "NOT_FOUND", "Case not found");
  const customer = await Customer.findOne({ customerId: doc.customerId }).lean();
  const { transactionIds, ...rest } = doc;
  res.json({ data: { ...rest, transactions: transactionIds, customer } });
});

casesRouter.post("/", validate(CaseInput), async (req, res) => {
  const found = await Transaction.countDocuments({ _id: { $in: req.body.transactionIds } });
  if (found !== req.body.transactionIds.length) throw httpError(400, "VALIDATION", "Some transactions do not exist");

  const doc = await Case.create({ ...req.body, source: "manual", createdBy: req.user.name });
  await audit.log({
    actor: req.user.name,
    action: "case.created",
    entityType: "case",
    entityId: doc._id,
    details: { ref: doc.ref, source: "manual" },
  });
  res.status(201).json({ data: doc });
});

casesRouter.patch("/:id", validate(CaseUpdate), async (req, res) => {
  const doc = await Case.findById(req.params.id);
  if (!doc) throw httpError(404, "NOT_FOUND", "Case not found");
  // a running investigation or a pending approval owns the status until it finishes
  if (req.body.status && ["investigating", "pending_approval"].includes(doc.status)) {
    throw httpError(409, "CONFLICT", `Case is ${doc.status}, its status cannot be changed by hand`);
  }
  const before = { status: doc.status, priority: doc.priority };
  doc.set(req.body);
  await doc.save();
  await audit.log({
    actor: req.user.name,
    action: "case.updated",
    entityType: "case",
    entityId: doc._id,
    details: { before, changes: req.body },
  });
  res.json({ data: doc });
});

casesRouter.delete("/:id", async (req, res) => {
  const doc = await Case.findByIdAndDelete(req.params.id);
  if (!doc) throw httpError(404, "NOT_FOUND", "Case not found");
  await Transaction.updateMany({ caseId: doc._id }, { caseId: null });
  await audit.log({ actor: req.user.name, action: "case.deleted", entityType: "case", entityId: doc._id, details: { ref: doc.ref } });
  res.status(204).end();
});
