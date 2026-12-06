import { ZodError } from "zod";

// Throw this from any route to send a clean error response.
export function httpError(status, code, message, details) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  err.details = details;
  return err;
}

export function notFound(req, res) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: `No route for ${req.method} ${req.path}` } });
}

// One place that turns every thrown error into the { error: { code, message } } envelope.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: { code: "VALIDATION", message: "Invalid input", details: err.flatten() } });
  }
  if (err.name === "CastError") {
    return res.status(404).json({ error: { code: "NOT_FOUND", message: "Not found" } });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: { code: "CONFLICT", message: "Already exists", details: err.keyValue } });
  }
  if (err.type === "entity.too.large" || err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: { code: "TOO_LARGE", message: "Request or file too large" } });
  }
  if (err.name === "MulterError") {
    return res.status(400).json({ error: { code: "VALIDATION", message: err.message } });
  }

  const status = err.status || 500;
  if (status >= 500) console.error(`[${req.id}]`, err);
  res.status(status).json({
    error: {
      code: err.code && typeof err.code === "string" ? err.code : "INTERNAL",
      message: status >= 500 ? "Something went wrong" : err.message,
      details: err.details,
    },
  });
}
