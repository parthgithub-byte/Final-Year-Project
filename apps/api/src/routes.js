import { Router } from "express";
import { authRouter } from "./modules/users/routes.js";
import { auditRouter } from "./modules/audit/routes.js";
import { customersRouter } from "./modules/customers/routes.js";
import { transactionsRouter } from "./modules/transactions/routes.js";
import { casesRouter } from "./modules/cases/routes.js";
import { investigationRouter } from "./agent/routes.js";
import { rulesRouter, approvalsRouter } from "./modules/rules/routes.js";
import { statsRouter } from "./modules/stats/routes.js";
import { eventsRouter } from "./events/routes.js";
import { policiesRouter } from "./modules/policies/routes.js";
import { kbRouter } from "./modules/policies/kb-routes.js";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/customers", customersRouter);
apiRouter.use("/transactions", transactionsRouter);
apiRouter.use("/cases", casesRouter);
apiRouter.use("/cases", investigationRouter);
apiRouter.use("/cases", approvalsRouter);
apiRouter.use("/rules", rulesRouter);
apiRouter.use("/stats", statsRouter);
apiRouter.use("/events", eventsRouter);
apiRouter.use("/policies", policiesRouter);
apiRouter.use("/kb", kbRouter);
apiRouter.use("/audit", auditRouter);
