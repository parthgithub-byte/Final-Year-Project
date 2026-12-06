import { createHash } from "node:crypto";
import { PolicyFile, Chunk } from "./model.js";
import { parseFile, fileKind, readMeta } from "../../rag/parse.js";
import { chunkPages } from "../../rag/chunk.js";
import { embed } from "../../rag/embed.js";
import { invalidateIndex } from "../../rag/search.js";
import { httpError } from "../../middleware/error.js";
import { audit } from "../../security/audit.js";

// Upload -> parse pages -> chunk -> embed -> store. Used by the routes and by seed-kb.

export function slugOf(filename) {
  return filename
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function buildChunks(doc, version, pages) {
  const chunks = chunkPages(pages);
  // the title and section go into the embedded text too: "SOP: Account Takeover > Step 2"
  const vectors = await embed(chunks.map((c) => `${doc.title}${c.section ? ` > ${c.section}` : ""}\n${c.text}`));
  const ver = doc.versions.find((v) => v.version === version);
  const docs = chunks.map((c, i) => ({
    chunkId: `${doc.slug}-v${version}-p${c.page}-c${i + 1}`,
    fileId: doc._id,
    slug: doc.slug,
    version,
    source: ver.filename,
    title: doc.title,
    code: doc.code,
    docType: doc.docType,
    page: c.page,
    section: c.section,
    text: c.text,
    embedding: vectors[i],
    active: doc.status === "active",
  }));
  await Chunk.deleteMany({ fileId: doc._id, version });
  if (docs.length) await Chunk.insertMany(docs);
  return docs.length;
}

async function readUpload({ buffer, originalname, mimetype }) {
  if (!fileKind(originalname, mimetype)) {
    throw httpError(400, "VALIDATION", "Only PDF, Markdown or text files can be uploaded");
  }
  let pages;
  try {
    pages = await parseFile(buffer, originalname, mimetype);
  } catch (err) {
    throw httpError(400, "VALIDATION", `Could not read the file: ${err.message}`);
  }
  if (!pages.length) throw httpError(400, "VALIDATION", "The file has no readable text (scanned PDFs are not supported)");
  return {
    pages,
    filename: originalname,
    kind: fileKind(originalname, mimetype),
    size: buffer.length,
    sha256: createHash("sha256").update(buffer).digest("hex"),
  };
}

export async function ingestFile(file, actor) {
  const upload = await readUpload(file);
  const slug = slugOf(file.originalname);
  if (await PolicyFile.exists({ slug })) {
    throw httpError(409, "CONFLICT", `"${slug}" already exists; upload a new version of it instead`);
  }
  const meta = readMeta(upload.pages[0].text, file.originalname);
  const doc = await PolicyFile.create({ slug, ...meta, versions: [{ version: 1, ...upload, uploadedBy: actor }] });
  doc.versions[0].chunkCount = await buildChunks(doc, 1, upload.pages);
  await doc.save();
  invalidateIndex();
  await audit.log({ actor, action: "policy.uploaded", entityType: "policy", entityId: doc._id, details: { slug, version: 1, sha256: upload.sha256 } });
  return doc;
}

// A new version replaces the old one in search; the old chunks stay, marked inactive.
export async function addVersion(id, file, actor) {
  const doc = await findOr404(id);
  const upload = await readUpload(file);
  const version = doc.currentVersion + 1;
  Object.assign(doc, readMeta(upload.pages[0].text, doc.slug));
  doc.versions.push({ version, ...upload, uploadedBy: actor });
  doc.currentVersion = version;
  doc.versions.at(-1).chunkCount = await buildChunks(doc, version, upload.pages);
  await doc.save();
  await Chunk.updateMany({ fileId: doc._id, version: { $ne: version } }, { active: false });
  invalidateIndex();
  await audit.log({ actor, action: "policy.versioned", entityType: "policy", entityId: doc._id, details: { slug: doc.slug, version, sha256: upload.sha256 } });
  return doc;
}

export async function setArchived(id, archived, actor) {
  const doc = await findOr404(id);
  doc.status = archived ? "archived" : "active";
  await doc.save();
  // only the current version comes back when a file is restored
  await Chunk.updateMany({ fileId: doc._id }, { active: false });
  if (!archived) await Chunk.updateMany({ fileId: doc._id, version: doc.currentVersion }, { active: true });
  invalidateIndex();
  await audit.log({ actor, action: archived ? "policy.archived" : "policy.restored", entityType: "policy", entityId: doc._id, details: { slug: doc.slug } });
  return doc;
}

// Re-chunks and re-embeds the current version, e.g. after changing the chunker or the model.
export async function reindex(id, actor) {
  const doc = await findOr404(id);
  const ver = doc.versions.find((v) => v.version === doc.currentVersion);
  ver.chunkCount = await buildChunks(doc, ver.version, ver.pages);
  await doc.save();
  invalidateIndex();
  await audit.log({ actor, action: "policy.reindexed", entityType: "policy", entityId: doc._id, details: { slug: doc.slug, chunks: ver.chunkCount } });
  return doc;
}

export async function findOr404(id) {
  const doc = /^[a-f0-9]{24}$/i.test(id) ? await PolicyFile.findById(id) : await PolicyFile.findOne({ slug: id });
  if (!doc) throw httpError(404, "NOT_FOUND", "Policy file not found");
  return doc;
}
