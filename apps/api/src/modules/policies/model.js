import mongoose from "mongoose";

// One knowledge-base document (policy, SOP, typology, guidance or past case) with its versions.
// The extracted page text of every version is kept, so we can reindex without the original file.
const versionSchema = new mongoose.Schema(
  {
    version: Number,
    filename: String,
    kind: String, // pdf | md | txt
    size: Number,
    sha256: String,
    pages: [{ page: Number, text: String, _id: false }],
    chunkCount: Number,
    uploadedBy: String,
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const policyFileSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true }, // file name without extension
    title: String,
    code: String, // e.g. SOP-02
    docType: { type: String, default: "other" },
    status: { type: String, enum: ["active", "archived"], default: "active", index: true },
    currentVersion: { type: Number, default: 1 },
    versions: [versionSchema],
  },
  { timestamps: true },
);

// Chunks carry their own embedding: the vector store is just this collection
// (cosine search runs in Node, see rag/search.js).
const chunkSchema = new mongoose.Schema({
  chunkId: { type: String, required: true, unique: true },
  fileId: { type: mongoose.Schema.Types.ObjectId, ref: "PolicyFile", index: true },
  slug: String,
  version: Number,
  source: String, // file name shown in citations
  title: String,
  code: String,
  docType: String,
  page: Number,
  section: String,
  text: String,
  embedding: { type: [Number], select: false }, // big, so only loaded when searching
  active: { type: Boolean, default: true, index: true }, // false for archived files and old versions
});

export const PolicyFile = mongoose.model("PolicyFile", policyFileSchema);
export const Chunk = mongoose.model("Chunk", chunkSchema);
