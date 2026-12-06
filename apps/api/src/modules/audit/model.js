import mongoose from "mongoose";

// Append-only: there is no update or delete route for this collection.
const auditSchema = new mongoose.Schema({
  seq: { type: Number, required: true, unique: true },
  ts: { type: String, required: true },
  actor: { type: String, required: true },
  action: { type: String, required: true, index: true },
  entityType: { type: String, required: true },
  entityId: String,
  details: { type: Object, default: {} },
  prevHash: { type: String, required: true },
  hash: { type: String, required: true },
},
// keep empty {} details as-is; dropping them would change the hash
{ minimize: false });

export const AuditEntry = mongoose.model("AuditEntry", auditSchema, "audit");
