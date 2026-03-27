import { execFileSync } from "node:child_process";
import { config } from "./config.js";

export class ShellError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "ShellError";
    this.cause = cause;
  }
}

export const run = (command, args = []) => {
  try {
    return execFileSync(command, args, {
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
      timeout: config.requestTimeoutMs
    });
  } catch (error) {
    throw new ShellError(`Command failed: ${command} ${args.join(" ")}`.trim(), error);
  }
};

export const runSafe = (command, args = []) => {
  try {
    return run(command, args);
  } catch {
    return "";
  }
};
