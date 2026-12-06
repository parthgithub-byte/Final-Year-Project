import { Router } from "express";
import { Event } from "./model.js";
import { requireAuth } from "../middleware/auth.js";
import { paginate } from "../lib/paginate.js";
import { escapeRegex } from "../lib/text.js";

export const eventsRouter = Router();
eventsRouter.use(requireAuth);

// ?type=txn. matches every txn.* event; ?since= returns only newer ones (for polling)
eventsRouter.get("/", async (req, res) => {
  const filter = {};
  if (req.query.type) filter.type = new RegExp(`^${escapeRegex(req.query.type)}`);
  if (req.query.since) filter.ts = { $gt: new Date(req.query.since) };
  res.json(await paginate(Event, filter, req.query, { sort: { ts: -1 } }));
});
