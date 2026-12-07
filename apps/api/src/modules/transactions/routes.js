import { Router } from "express";
import { TransactionInput, EVENT_TYPES } from "@fraud/shared";
import { publish } from "../../events/bus.js";
import { Transaction } from "./model.js";
import { Customer } from "../customers/model.js";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { httpError } from "../../middleware/error.js";
import { paginate, dateRange } from "../../lib/paginate.js";
import { audit } from "../../security/audit.js";

export const transactionsRouter = Router();
transactionsRouter.use(requireAuth);

// filters: customerId, channel, flagged=true|false, from, to
transactionsRouter.get("/", async (req, res) => {
  const filter = { ...dateRange(req.query, "timestamp") };
  if (req.query.customerId) filter.customerId = req.query.customerId;
  if (req.query.channel) filter.channel = req.query.channel;
  if (req.query.flagged) filter.flagged = req.query.flagged === "true";
  res.json(await paginate(Transaction, filter, req.query, { sort: { timestamp: -1 } }));
});

transactionsRouter.get("/:id", async (req, res) => {
  const txn = await Transaction.findById(req.params.id).lean();
  if (!txn) throw httpError(404, "NOT_FOUND", "Transaction not found");
  const customer = await Customer.findOne({ customerId: txn.customerId }).lean();
  res.json({ data: { ...txn, customer } });
});

transactionsRouter.post("/", validate(TransactionInput), async (req, res) => {
  const customer = await Customer.exists({ customerId: req.body.customerId });
  if (!customer)
    throw httpError(
      400,
      "VALIDATION",
      `No customer with id ${req.body.customerId}. Use an id from the Customers page, e.g. C-1001`,
    );

  const txn = await Transaction.create(req.body);
  await audit.log({
    actor: req.user.name,
    action: "transaction.created",
    entityType: "transaction",
    entityId: txn._id,
    details: { customerId: txn.customerId, amount: txn.amount, channel: txn.channel },
  });
  // the scorer listens for this; by the time publish returns the txn has its risk score
  await publish(EVENT_TYPES.TXN_CREATED, {
    txnId: String(txn._id),
    customerId: txn.customerId,
    amount: txn.amount,
  });
  res.status(201).json({ data: await Transaction.findById(txn._id) });
});

// Transactions are records of money movement, so there is no edit route, only delete for test data.
transactionsRouter.delete("/:id", async (req, res) => {
  const txn = await Transaction.findByIdAndDelete(req.params.id);
  if (!txn) throw httpError(404, "NOT_FOUND", "Transaction not found");
  await audit.log({
    actor: req.user.name,
    action: "transaction.deleted",
    entityType: "transaction",
    entityId: txn._id,
  });
  res.status(204).end();
});
