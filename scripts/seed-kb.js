// Loads the synthetic knowledge base (scripts/kb-seed/*.md) through the same
// ingest code the upload route uses. Existing files are replaced.
//   npm run seed:kb
import { readdirSync, readFileSync } from "node:fs";
import { config } from "../apps/api/src/config.js";
import { connectDB, disconnectDB } from "../apps/api/src/db.js";
import { PolicyFile, Chunk } from "../apps/api/src/modules/policies/model.js";
import { ingestFile } from "../apps/api/src/modules/policies/service.js";

const DIR = new URL("./kb-seed/", import.meta.url);

async function main() {
  await connectDB(config.MONGO_URI);
  await Promise.all([PolicyFile.deleteMany({}), Chunk.deleteMany({})]);

  const files = readdirSync(DIR).filter((f) => f.endsWith(".md"));
  console.log(`embedding ${files.length} files with ${config.EMBEDDINGS === "hash" ? "hash embeddings" : config.EMBEDDING_MODEL} ...`);
  const started = Date.now();
  let chunks = 0;
  for (const name of files) {
    const buffer = readFileSync(new URL(name, DIR));
    const doc = await ingestFile({ buffer, originalname: name, mimetype: "text/markdown" }, "seed");
    chunks += doc.versions[0].chunkCount;
    process.stdout.write(".");
  }
  console.log(`\n${files.length} files, ${chunks} chunks in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  await disconnectDB();
}

main().catch(async (err) => {
  console.error("seed:kb failed:", err.message);
  await disconnectDB();
  process.exit(1);
});
