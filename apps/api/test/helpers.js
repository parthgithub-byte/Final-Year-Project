import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

// Each API test file gets a throwaway MongoDB, so tests never touch Atlas data.
let mongod;

export async function startDb() {
  // first start on a cold Windows machine can be slow
  mongod = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
  await mongoose.connect(mongod.getUri());
  const { ensureDefaultRules } = await import("../src/decision/default-rules.js");
  await ensureDefaultRules();
}

export async function stopDb() {
  await mongoose.disconnect();
  await mongod?.stop();
}

// Logs in as one of the demo accounts and returns the "Bearer ..." header value.
export async function tokenFor(app, role) {
  const request = (await import("supertest")).default;
  const { DEMO_USERS, ensureDemoUsers } = await import("../src/modules/users/demo-users.js");
  await ensureDemoUsers();
  const u = DEMO_USERS.find((d) => d.role === role);
  const res = await request(app).post("/api/v1/auth/login").send({ email: u.email, password: u.password });
  return `Bearer ${res.body.data.token}`;
}

export async function clearDb() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}
