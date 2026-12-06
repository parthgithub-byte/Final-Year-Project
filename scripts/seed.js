// Fills the database with synthetic demo data: 50 customers, ~30 days of ordinary
// payments, and a few planted fraud patterns (takeover, mule, beneficiary fraud).
// Everything comes from a fixed seed, so every run produces the same data.
//
//   npm run seed            wipes the demo collections and reseeds
//
// The fraud labels go to a separate "labels" collection: the scorer never sees them,
// they only exist so we can measure detection later.
import mongoose from "mongoose";
import { config } from "../apps/api/src/config.js";
import { connectDB, disconnectDB } from "../apps/api/src/db.js";
import { Customer } from "../apps/api/src/modules/customers/model.js";
import { Transaction } from "../apps/api/src/modules/transactions/model.js";
import { Case } from "../apps/api/src/modules/cases/model.js";
import { Event } from "../apps/api/src/events/model.js";
import { AuditEntry } from "../apps/api/src/modules/audit/model.js";
import { ensureDemoUsers } from "../apps/api/src/modules/users/demo-users.js";
import { Rule } from "../apps/api/src/modules/rules/model.js";
import { Investigation } from "../apps/api/src/agent/model.js";
import { ensureDefaultRules } from "../apps/api/src/decision/default-rules.js";
import { computeRisk } from "../apps/api/src/scoring/score.js";
import { audit } from "../apps/api/src/security/audit.js";
import { makeRandom, makeCustomers, normalHistory } from "./lib/synthetic.js";

const SEED = 2026;
const r = makeRandom(SEED);
const now = Date.now();

// ---------- planted patterns ----------

// Takeover: new phone, brand-new payee, a big transfer at night from another city.
function takeover(c, at) {
  const d = new Date(at);
  d.setUTCHours(20, r.int(0, 59)); // ~02:00 IST
  return [
    {
      customerId: c.customerId,
      amount: c.avgAmount * r.int(8, 15),
      channel: "NETBANKING",
      beneficiaryId: `BEN-ATO-${r.int(1000, 9999)}`,
      deviceId: `DEV-ATO-${r.int(100, 999)}`,
      ip: `103.21.${r.int(0, 255)}.${r.int(1, 254)}`,
      ipCity: "Kolkata",
      timestamp: d,
    },
  ];
}

// Mule: money comes in from many people and leaves fast, in many small hops to new payees.
// The account is usually run by a handler somewhere else, hence the different IP city.
function mule(c, at) {
  const start = new Date(at);
  start.setUTCHours(r.int(4, 14), 0);
  return Array.from({ length: 5 }, (_, i) => ({
    customerId: c.customerId,
    amount: r.int(9000, 19000),
    channel: "UPI",
    beneficiaryId: `BEN-MULE-${r.int(1000, 9999)}`,
    deviceId: c.devices[0],
    ip: `157.32.${r.int(0, 255)}.${r.int(1, 254)}`,
    ipCity: "Dhanbad",
    note: i === 0 ? "received from friends, sending ahead" : undefined,
    timestamp: new Date(start.getTime() + i * 90 * 1000),
  }));
}

// Beneficiary fraud: a "vendor changed bank details" payment to a new account, normal device.
function beneficiaryFraud(c, at) {
  const d = new Date(at);
  d.setUTCHours(r.int(5, 10), r.int(0, 59));
  return [
    {
      customerId: c.customerId,
      amount: c.avgAmount * r.int(5, 9),
      channel: "NETBANKING",
      beneficiaryId: `BEN-VND-${r.int(1000, 9999)}`,
      deviceId: c.devices[0],
      ip: `49.36.${r.int(0, 255)}.${r.int(1, 254)}`,
      ipCity: c.homeCity,
      note: "Vendor invoice, new bank account as per their email",
      timestamp: d,
    },
  ];
}

async function main() {
  await connectDB(config.MONGO_URI);
  console.log(`seeding ${mongoose.connection.name} ...`);

  await Promise.all(
    [Customer, Transaction, Case, Event, AuditEntry, Rule, Investigation].map((M) => M.deleteMany({})),
  );
  await mongoose.connection.collection("labels").deleteMany({});
  await ensureDemoUsers();
  await ensureDefaultRules();

  const customers = makeCustomers(50, r);
  // mule accounts are typically young, low-balance student accounts
  for (const i of [3, 25])
    Object.assign(customers[i], { segment: "student", avgAmount: 1500, accountAgeDays: 45 });
  await Customer.insertMany(customers);

  // ordinary history for everyone, planted patterns for a few
  const plan = [
    ...[0, 7, 19].map((i) => ({ i, pattern: "account_takeover", make: takeover })),
    ...[3, 25].map((i) => ({ i, pattern: "mule_account", make: mule })),
    ...[11, 33].map((i) => ({ i, pattern: "beneficiary_fraud", make: beneficiaryFraud })),
  ];
  const txns = [];
  const labels = [];
  for (const [i, c] of customers.entries()) {
    const list = normalHistory(c, 30, 2, now, r).map((t) => ({ ...t, label: "none" }));
    for (const p of plan.filter((p) => p.i === i)) {
      const at = now - r.int(1, 5) * 86400000;
      list.push(...p.make(c, at).map((t) => ({ ...t, label: p.pattern })));
    }
    list.sort((a, b) => a.timestamp - b.timestamp);

    // score in order, each payment seeing only the ones before it
    const done = [];
    for (const { label, ...t } of list) {
      const doc = new Transaction({ ...t, currency: "INR" });
      Object.assign(doc, computeRisk(doc, c, done));
      doc.flagged = doc.riskScore >= config.RISK_THRESHOLD;
      done.push(doc.toObject());
      txns.push(doc);
      if (label !== "none") labels.push({ txnId: doc._id, customerId: c.customerId, pattern: label });
    }
  }

  // one case per customer with flagged payments, like the live scorer would open
  const cases = [];
  const byCustomer = new Map();
  for (const t of txns.filter((t) => t.flagged)) {
    byCustomer.set(t.customerId, [...(byCustomer.get(t.customerId) ?? []), t]);
  }
  for (const [customerId, flagged] of byCustomer) {
    const top = Math.max(...flagged.map((t) => t.riskScore));
    const doc = new Case({
      customerId,
      transactionIds: flagged.map((t) => t._id),
      riskScore: top,
      priority: top >= 0.85 ? "high" : "medium",
      source: "auto",
      createdBy: "scoring",
      summary: `Auto-created from ${flagged.length} flagged payment(s), highest risk ${top}.`,
    });
    flagged.forEach((t) => (t.caseId = doc._id));
    cases.push(doc);
  }

  await Transaction.insertMany(txns);
  await Case.insertMany(cases);
  await mongoose.connection.collection("labels").insertMany(labels);
  await audit.log({
    actor: "seed",
    action: "system.seeded",
    entityType: "system",
    details: { customers: customers.length, transactions: txns.length, cases: cases.length },
  });

  console.log(
    `customers ${customers.length}, transactions ${txns.length}, flagged ${txns.filter((t) => t.flagged).length}, cases ${cases.length}`,
  );
  for (const pattern of new Set(labels.map((l) => l.pattern))) {
    const scores = labels
      .filter((l) => l.pattern === pattern)
      .map((l) => txns.find((t) => t._id.equals(l.txnId)));
    const caught = scores.filter((t) => t.flagged).length;
    console.log(
      `  ${pattern}: ${caught}/${scores.length} flagged, risk ${scores.map((t) => t.riskScore).join(" ")}`,
    );
  }
  console.log("demo logins: user@demo.bank / user123, investigator@demo.bank / invest123");
  await disconnectDB();
}

main().catch(async (err) => {
  console.error("seed failed:", err.message);
  await disconnectDB();
  process.exit(1);
});
