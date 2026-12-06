import bcrypt from "bcryptjs";
import { User } from "./model.js";

// The two demo accounts, one per role. Synthetic data only.
export const DEMO_USERS = [
  { name: "Riya Kulkarni", email: "user@demo.bank", password: "user123", role: "user" },
  { name: "Arjun Deshmukh", email: "investigator@demo.bank", password: "invest123", role: "investigator" },
];

// Creates the demo accounts if they are missing, so a fresh database is usable right away.
export async function ensureDemoUsers() {
  for (const u of DEMO_USERS) {
    const exists = await User.exists({ email: u.email });
    if (exists) continue;
    await User.create({ name: u.name, email: u.email, role: u.role, passwordHash: await bcrypt.hash(u.password, 10) });
  }
}
