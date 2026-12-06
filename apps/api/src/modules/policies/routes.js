import { Router } from "express";
import multer from "multer";
import { PolicyFile, Chunk } from "./model.js";
import { ingestFile, addVersion, setArchived, reindex, findOr404 } from "./service.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { httpError } from "../../middleware/error.js";
import { paginate } from "../../lib/paginate.js";
import { escapeRegex } from "../../lib/text.js";

// files stay in memory: they are small and we only keep the extracted text
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const needFile = (req) => {
  if (!req.file) throw httpError(400, "VALIDATION", 'Attach the file as multipart field "file"');
  return req.file;
};
const investigatorOnly = requireRole("investigator");

export const policiesRouter = Router();
policiesRouter.use(requireAuth);

// ?status=active|archived&docType=sop&q=
policiesRouter.get("/", async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.docType) filter.docType = req.query.docType;
  if (req.query.q) {
    const re = new RegExp(escapeRegex(req.query.q), "i");
    filter.$or = [{ title: re }, { code: re }, { slug: re }];
  }
  res.json(await paginate(PolicyFile, filter, { limit: 100, ...req.query }, { sort: { docType: 1, slug: 1 }, select: "-versions.pages" }));
});

// one file with its version history and the chunks of the current version
policiesRouter.get("/:id", async (req, res) => {
  const doc = await findOr404(req.params.id);
  const chunks = await Chunk.find({ fileId: doc._id, version: doc.currentVersion }).sort({ page: 1, chunkId: 1 }).lean();
  const out = doc.toObject();
  out.versions = out.versions.map(({ pages, ...v }) => ({ ...v, pageCount: pages.length }));
  res.json({ data: { ...out, chunks } });
});

policiesRouter.post("/", investigatorOnly, upload.single("file"), async (req, res) => {
  res.status(201).json({ data: await ingestFile(needFile(req), req.user.name) });
});

policiesRouter.post("/:id/version", investigatorOnly, upload.single("file"), async (req, res) => {
  res.status(201).json({ data: await addVersion(req.params.id, needFile(req), req.user.name) });
});

policiesRouter.post("/:id/archive", investigatorOnly, async (req, res) => {
  res.json({ data: await setArchived(req.params.id, true, req.user.name) });
});

policiesRouter.post("/:id/restore", investigatorOnly, async (req, res) => {
  res.json({ data: await setArchived(req.params.id, false, req.user.name) });
});

policiesRouter.post("/:id/reindex", investigatorOnly, async (req, res) => {
  res.json({ data: await reindex(req.params.id, req.user.name) });
});
