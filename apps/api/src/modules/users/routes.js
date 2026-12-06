import { Router } from "express";
import bcrypt from "bcryptjs";
import { Login } from "@fraud/shared";
import { User } from "./model.js";
import { validate } from "../../middleware/validate.js";
import { requireAuth, signToken } from "../../middleware/auth.js";
import { httpError } from "../../middleware/error.js";
import { audit } from "../../security/audit.js";

export const authRouter = Router();

authRouter.post("/login", validate(Login), async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  const ok = user && (await bcrypt.compare(req.body.password, user.passwordHash));
  if (!ok) throw httpError(401, "UNAUTHORIZED", "Wrong email or password");

  await audit.log({ actor: user.email, action: "auth.login", entityType: "user", entityId: String(user._id) });
  res.json({ data: { token: signToken(user), user: user.toJSON() } });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw httpError(401, "UNAUTHORIZED", "Account no longer exists");
  res.json({ data: user.toJSON() });
});
