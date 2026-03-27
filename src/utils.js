export const splitLines = (text) =>
  text
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line, index, lines) => !(index === lines.length - 1 && line === ""));

export const parseTsv = (text, keys) =>
  splitLines(text)
    .map((line) => line.split("\t"))
    .filter((parts) => parts.length >= keys.length)
    .map((parts) =>
      Object.fromEntries(keys.map((key, index) => [key, parts[index] ?? ""]))
    );

export const nowIso = () => new Date().toISOString();

export const safeJson = (response, statusCode, payload) => {
  response.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload, null, 2));
};

export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export const textIncludesAny = (value, needles) => {
  const lowerValue = (value || "").toLowerCase();
  return needles.some((needle) => lowerValue.includes(needle));
};

export const parseEtime = (etime) => {
  if (!etime || typeof etime !== "string") return null;
  const trimmed = etime.trim();
  let days = 0;
  let rest = trimmed;
  if (rest.includes("-")) {
    const [d, r] = rest.split("-");
    days = Number.parseInt(d, 10) || 0;
    rest = r;
  }
  const parts = rest.split(":").map((p) => Number.parseInt(p, 10) || 0);
  let hours = 0, minutes = 0, seconds = 0;
  if (parts.length === 3) {
    [hours, minutes, seconds] = parts;
  } else if (parts.length === 2) {
    [minutes, seconds] = parts;
  } else {
    return null;
  }
  return ((days * 24 + hours) * 3600 + minutes * 60 + seconds) * 1000;
};
