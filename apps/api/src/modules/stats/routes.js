import { Router } from "express";
import { Case } from "../cases/model.js";
import { Transaction } from "../transactions/model.js";
import { Customer } from "../customers/model.js";
import { requireAuth } from "../../middleware/auth.js";

export const statsRouter = Router();
statsRouter.use(requireAuth);

// Dashboard counters in one round trip.
statsRouter.get("/", async (_req, res) => {
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000);
  const [customers, transactions, flagged, txnsToday, byStatus] = await Promise.all([
    Customer.countDocuments(),
    Transaction.countDocuments(),
    Transaction.countDocuments({ flagged: true }),
    Transaction.countDocuments({ timestamp: { $gte: dayAgo } }),
    Case.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
  ]);
  const cases = Object.fromEntries(byStatus.map((s) => [s._id, s.n]));
  res.json({ data: { customers, transactions, flagged, txnsToday, cases } });
});
