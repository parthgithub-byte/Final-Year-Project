import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { httpError } from "./error.js";

export function signToken(user) {
  return jwt.sign({ sub: String(user._id), name: user.name, role: user.role }, config.JWT_SECRET, {
    expiresIn: "12h",
  });
}

// Reads "Authorization: Bearer <token>" and puts { id, name, role } on req.user.
export function requireAuth(req, res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw httpError(401, "UNAUTHORIZED", "Please log in");
  try {
    const payload = jwt.verify(token, config.JWT_SECRET);
    req.user = { id: payload.sub, name: payload.name, role: payload.role };
    next();
  } catch {
    throw httpError(401, "UNAUTHORIZED", "Session expired, please log in again");
  }
}

// Only two roles exist. An investigator can do everything a user can, so most routes
// need just requireAuth; the investigator-only ones add requireRole("investigator").
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw httpError(403, "FORBIDDEN", "Your role is not allowed to do this");
    }
    next();
  };
}
