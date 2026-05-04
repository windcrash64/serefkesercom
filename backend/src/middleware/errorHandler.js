export function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const message = err.expose ? err.message : (status >= 500 ? "Internal server error" : err.message || "Error");
  if (status >= 500) console.error("[error]", err);
  res.status(status).json({ error: message });
}

export class HttpError extends Error {
  constructor(status, message, expose = true) {
    super(message);
    this.status = status;
    this.expose = expose;
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
