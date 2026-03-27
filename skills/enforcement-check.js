#!/usr/bin/env node
import { checkEnforcement } from "../src/skills/enforcement-check.js";

const result = checkEnforcement();
process.stdout.write(JSON.stringify(result, null, 2) + "\n");

if (result.actions.length > 0) {
  process.exitCode = 1;
}
