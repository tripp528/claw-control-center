#!/usr/bin/env node
import { listRoles, generateSpawnCommand, generateAllSpawnCommands } from "../src/skills/spawn-template.js";

const args = process.argv.slice(2);
const roleFlag = args.find((a) => a.startsWith("--role="));
const contextFlag = args.find((a) => a.startsWith("--context="));
const listFlag = args.includes("--list");
const scriptFlag = args.includes("--script");

const roleName = roleFlag?.split("=")[1] || args.find((a) => !a.startsWith("--"));
const context = contextFlag?.split("=").slice(1).join("=");

if (listFlag) {
  const roles = listRoles();
  process.stdout.write(JSON.stringify({ roles }, null, 2) + "\n");
  process.exit(0);
}

if (roleName) {
  const result = generateSpawnCommand(roleName, { context });
  if (!result) {
    process.stderr.write(`Role not found: ${roleName}\nAvailable: ${listRoles().join(", ")}\n`);
    process.exitCode = 1;
  } else if (scriptFlag) {
    process.stdout.write(result.script + "\n");
  } else {
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  }
} else {
  const results = generateAllSpawnCommands({ context });
  process.stdout.write(JSON.stringify(results, null, 2) + "\n");
}
