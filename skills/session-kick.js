#!/usr/bin/env node
import { runKick } from "../src/skills/session-kick.js";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");

const result = runKick({ dryRun });
process.stdout.write(JSON.stringify(result, null, 2) + "\n");

if (result.targets.length > 0) {
  const kicked = result.targets.filter((t) => t.action === "kicked").length;
  const skipped = result.targets.filter((t) => t.action === "skip").length;
  const dry = result.targets.filter((t) => t.action === "dry-run").length;
  process.stderr.write(
    `session-kick: ${kicked} kicked, ${skipped} skipped, ${dry} dry-run\n`
  );
}
