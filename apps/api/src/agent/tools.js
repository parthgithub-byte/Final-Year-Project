import { z } from "zod";
import { Case } from "../modules/cases/model.js";
import { Customer } from "../modules/customers/model.js";
import { Transaction } from "../modules/transactions/model.js";
import { searchKb } from "../rag/search.js";

// The agent's tools. Every one is READ-ONLY: nothing here can change a case, move money
// or write to the database. Inputs are checked with Zod, like every other boundary.

const DAY = 86400000;

export const tools = {
  getCase: {
    description: "The case with its flagged transactions",
    input: z.object({ caseId: z.string() }),
    async run({ caseId }) {
      const doc = await Case.findById(caseId).populate("transactionIds").lean();
      if (!doc) throw new Error("case not found");
      const { transactionIds, ...rest } = doc;
      return { ...rest, transactions: transactionIds };
    },
  },

  getCustomer: {
    description: "Customer profile: segment, home city, usual amount, known devices and payees",
    input: z.object({ customerId: z.string() }),
    async run({ customerId }) {
      return Customer.findOne({ customerId }).lean();
    },
  },

  getHistory: {
    description: "Summary of the customer's payments in the last N days before the case",
    input: z.object({
      customerId: z.string(),
      before: z.coerce.date(),
      days: z.number().int().max(90).default(30),
    }),
    async run({ customerId, before, days }) {
      const txns = await Transaction.find({
        customerId,
        timestamp: { $gte: new Date(before - days * DAY), $lte: before },
      })
        .sort({ timestamp: -1 })
        .lean();
      const amounts = txns.map((t) => t.amount);
      return {
        days,
        count: txns.length,
        avgAmount: amounts.length ? Math.round(amounts.reduce((a, b) => a + b, 0) / amounts.length) : 0,
        maxAmount: amounts.length ? Math.max(...amounts) : 0,
        flagged: txns.filter((t) => t.flagged).length,
        channels: [...new Set(txns.map((t) => t.channel))],
        devices: [...new Set(txns.map((t) => t.deviceId))],
        cities: [...new Set(txns.map((t) => t.ipCity).filter(Boolean))],
        lastFive: txns.slice(0, 5).map((t) => ({
          amount: t.amount,
          beneficiaryId: t.beneficiaryId,
          deviceId: t.deviceId,
          ipCity: t.ipCity,
          riskScore: t.riskScore,
          timestamp: t.timestamp,
        })),
      };
    },
  },

  searchKb: {
    description: "Hybrid search over policies, SOPs, typologies and past cases",
    input: z.object({
      query: z.string().min(1),
      k: z.number().int().max(10).default(4),
      docType: z.string().optional(),
    }),
    async run({ query, k, docType }) {
      return searchKb({ query, k, filters: docType ? { docType } : {} });
    },
  },
};

export async function callTool(name, args) {
  const tool = tools[name];
  if (!tool) throw new Error(`unknown tool ${name}`);
  return tool.run(tool.input.parse(args));
}
