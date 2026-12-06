import { Router } from "express";
import { CustomerInput } from "@fraud/shared";
import { Customer } from "./model.js";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { httpError } from "../../middleware/error.js";
import { paginate } from "../../lib/paginate.js";
import { escapeRegex } from "../../lib/text.js";
import { audit } from "../../security/audit.js";

export const customersRouter = Router();
customersRouter.use(requireAuth);

// ?q= matches name or customer id
customersRouter.get("/", async (req, res) => {
  const filter = {};
  if (req.query.q) {
    const re = new RegExp(escapeRegex(req.query.q), "i");
    filter.$or = [{ name: re }, { customerId: re }];
  }
  if (req.query.riskTier) filter.riskTier = req.query.riskTier;
  res.json(await paginate(Customer, filter, req.query, { sort: { customerId: 1 } }));
});

customersRouter.get("/:id", async (req, res) => {
  res.json({ data: await findOr404(req.params.id) });
});

customersRouter.post("/", validate(CustomerInput), async (req, res) => {
  const customer = await Customer.create(req.body);
  await audit.log({ actor: req.user.name, action: "customer.created", entityType: "customer", entityId: customer._id });
  res.status(201).json({ data: customer });
});

customersRouter.patch("/:id", validate(CustomerInput.partial()), async (req, res) => {
  const customer = await findOr404(req.params.id);
  customer.set(req.body);
  await customer.save();
  await audit.log({
    actor: req.user.name,
    action: "customer.updated",
    entityType: "customer",
    entityId: customer._id,
    details: { fields: Object.keys(req.body) },
  });
  res.json({ data: customer });
});

customersRouter.delete("/:id", async (req, res) => {
  const customer = await findOr404(req.params.id);
  await customer.deleteOne();
  await audit.log({ actor: req.user.name, action: "customer.deleted", entityType: "customer", entityId: customer._id });
  res.status(204).end();
});

// accepts either the Mongo _id or the bank's customerId (e.g. C-1001)
async function findOr404(id) {
  const customer = /^[a-f0-9]{24}$/i.test(id) ? await Customer.findById(id) : await Customer.findOne({ customerId: id });
  if (!customer) throw httpError(404, "NOT_FOUND", "Customer not found");
  return customer;
}
