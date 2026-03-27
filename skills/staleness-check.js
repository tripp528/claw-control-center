#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { takeSnapshot } from "../src/skills/fleet-snapshot.js";
import { checkStaleness } from "../src/skills/staleness-check.js";

const args = process.argv.slice(2);
const inputFile = args.find((a) => !a.startsWith("--"));

let snapshot;
if (inputFile) {
  snapshot = JSON.parse(readFileSync(inputFile, "utf8"));
} else {
  snapshot = takeSnapshot();
}

const result = checkStaleness(snapshot);
process.stdout.write(JSON.stringify(result, null, 2) + "\n");

if (result.violations.length > 0) {
  process.exitCode = 1;
}
