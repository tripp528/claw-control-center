const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const config = {
  host: process.env.HOST || "127.0.0.1",
  port: toPositiveInt(process.env.PORT, 4317),
  authToken: process.env.CONTROL_CENTER_TOKEN || "",
  sessionPreviewLines: toPositiveInt(process.env.SESSION_PREVIEW_LINES, 24),
  logLinesDefault: toPositiveInt(process.env.LOG_LINES_DEFAULT, 120),
  logLinesMax: toPositiveInt(process.env.LOG_LINES_MAX, 400),
  requestTimeoutMs: toPositiveInt(process.env.REQUEST_TIMEOUT_MS, 3000)
};
