import express from "express";
import cors from "cors";
import helmet from "helmet";
import { randomUUID } from "node:crypto";
import { apiRouter } from "./routes.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { startConsumers } from "./events/consumers.js";

export function createApp() {
  startConsumers();
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "200kb" }));

  // a request id makes it easy to match a client error with the server log line
  app.use((req, res, next) => {
    req.id = req.get("x-request-id") || randomUUID();
    res.set("x-request-id", req.id);
    next();
  });

  app.get("/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/v1", apiRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
