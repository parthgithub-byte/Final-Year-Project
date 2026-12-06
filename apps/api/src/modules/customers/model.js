import mongoose from "mongoose";

// A bank customer. Devices, beneficiaries and the usual amount are the "normal behaviour"
// the scoring rules compare new transactions against.
const customerSchema = new mongoose.Schema(
  {
    customerId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: String,
    phone: String,
    accountNumber: String,
    segment: { type: String, enum: ["retail", "salaried", "business", "student"], default: "retail" },
    accountAgeDays: { type: Number, default: 365 },
    riskTier: { type: String, enum: ["low", "medium", "high"], default: "low" },
    homeCity: { type: String, default: "Pune" },
    avgAmount: { type: Number, default: 5000 },
    devices: { type: [String], default: [] },
    knownBeneficiaries: { type: [String], default: [] },
  },
  { timestamps: true },
);

export const Customer = mongoose.model("Customer", customerSchema);
