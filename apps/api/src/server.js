import { config } from "./config.js";
import { connectDB } from "./db.js";
import { createApp } from "./app.js";

async function main() {
  await connectDB(config.MONGO_URI);
  createApp().listen(config.PORT, () => {
    console.log(`API listening on http://localhost:${config.PORT}`);
  });
}

main().catch((err) => {
  console.error("Failed to start API:", err.message);
  process.exit(1);
});
