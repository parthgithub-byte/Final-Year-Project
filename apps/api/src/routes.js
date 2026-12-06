import { Router } from "express";
import { authRouter } from "./modules/users/routes.js";
import { auditRouter } from "./modules/audit/routes.js";

// Every module mounts its router here, so this file is the map of the whole API.
export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/audit", auditRouter);
