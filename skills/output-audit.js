#!/usr/bin/env node
import { auditOutput } from "../src/skills/output-audit.js";

const args = process.argv.slice(2);
const hoursFlag = args.find((a) => a.startsWith("--hours="));
const hours = hoursFlag ? Number(hoursFlag.split("=")[1]) : 6;
const sinceMs = hours * 60 * 60 * 1000;

const result = auditOutput({ sinceMs });
process.stdout.write(JSON.stringify(result, null, 2) + "\n");

if (result.summary.shippingPct !== null && result.summary.shippingPct < 50) {
  process.exitCode = 1;
}
