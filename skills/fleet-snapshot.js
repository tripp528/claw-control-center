#!/usr/bin/env node
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { takeSnapshot } from "../src/skills/fleet-snapshot.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const persist = args.includes("--persist");

const snapshot = takeSnapshot();
process.stdout.write(JSON.stringify(snapshot, null, 2) + "\n");

if (persist) {
  const dir = join(root, "snapshots");
  mkdirSync(dir, { recursive: true });
  const filename = snapshot.generatedAt.replace(/[:.]/g, "-") + ".json";
  writeFileSync(join(dir, filename), JSON.stringify(snapshot, null, 2) + "\n");
}
