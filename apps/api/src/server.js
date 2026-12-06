import { config } from "./config.js";
import { connectDB } from "./db.js";
import { createApp } from "./app.js";
import { ensureDemoUsers } from "./modules/users/demo-users.js";
import { ensureDefaultRules } from "./decision/default-rules.js";

async function main() {
  await connectDB(config.MONGO_URI);
  await ensureDemoUsers();
  await ensureDefaultRules();
  createApp().listen(config.PORT, () => {
    console.log(`API listening on http://localhost:${config.PORT}`);
  });
}

main().catch((err) => {
  console.error("Failed to start API:", err.message);
  process.exit(1);
});
