import mongoose from "mongoose";

// Every published event is also stored, so the UI can show a live feed and
// we can see afterwards what happened to a transaction or case.
const eventSchema = new mongoose.Schema({
  type: { type: String, required: true, index: true },
  payload: { type: Object, default: {} },
  source: { type: String, default: "api" },
  ts: { type: Date, default: Date.now, index: true },
});

export const Event = mongoose.model("Event", eventSchema);
