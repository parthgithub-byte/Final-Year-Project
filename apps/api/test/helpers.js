import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

// Each API test file gets a throwaway MongoDB, so tests never touch Atlas data.
let mongod;

export async function startDb() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}

export async function stopDb() {
  await mongoose.disconnect();
  await mongod?.stop();
}

export async function clearDb() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}
