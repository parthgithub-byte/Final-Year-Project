import { config } from "./config.js";
import { connectDB } from "./db.js";
import { createApp } from "./app.js";
import { ensureDemoUsers } from "./modules/users/demo-users.js";
import { ensureDefaultRules } from "./decision/default-rules.js";
import { embedOne } from "./rag/embed.js";

async function main() {
  await connectDB(config.MONGO_URI);
  await ensureDemoUsers();
  await ensureDefaultRules();
  createApp().listen(config.PORT, () => {
    console.log(`API listening on http://localhost:${config.PORT}`);
  });
  // Load the embedding model in the background so the first search does not pay for it.
  embedOne("warm up").catch((err) => console.warn("Embedding model not ready yet:", err.message));
}

main().catch((err) => {
  console.error("Failed to start API:", err.message);
  process.exit(1);
});
