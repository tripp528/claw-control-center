import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { nowIso } from "../utils.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const ROLES_DIR = path.join(ROOT, "roles");

const MODELS = {
  claude: { cmd: "claude", flags: "--model opus --effort max" },
  codex: { cmd: "codex", flags: "" }
};

const SESSION_PREFIXES = {
  claude: "claude-cc-",
  codex: "codex-cc-"
};

export const listRoles = () => {
  if (!fs.existsSync(ROLES_DIR)) return [];
  return fs.readdirSync(ROLES_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""));
};

export const loadRoleDefinition = (roleName) => {
  const filePath = path.join(ROLES_DIR, `${roleName}.md`);
  if (!fs.existsSync(filePath)) return null;
  return fs.readFileSync(filePath, "utf8");
};

export const parseRoleMeta = (definition) => {
  const meta = {};
  const modelMatch = definition.match(/^Model:\s*(\w+)/m);
  const sessionMatch = definition.match(/^Session:\s*`([^`]+)`/m);
  const typeMatch = definition.match(/^Type:\s*(\w+)/m);
  meta.model = modelMatch ? modelMatch[1].toLowerCase() : "codex";
  meta.sessionPattern = sessionMatch ? sessionMatch[1] : null;
  meta.type = typeMatch ? typeMatch[1] : "worker";
  return meta;
};

export const buildPrompt = (definition, context) => {
  let prompt = `You are operating as the role defined below. Follow it exactly.\n\n${definition}`;
  if (context) {
    prompt += `\n\n## Current Context (injected at spawn)\n\n${context}`;
  }
  prompt += `\n\n## Working Directory\n\n/home/tripp/projects/claw-control-center`;
  prompt += `\n\nBegin your first cycle now. Produce your first artifact within 15 minutes.`;
  return prompt;
};

const escapeForShell = (str) => str.replace(/'/g, "'\\''");

export const generateSpawnCommand = (roleName, { context, sessionName } = {}) => {
  const definition = loadRoleDefinition(roleName);
  if (!definition) return null;

  const meta = parseRoleMeta(definition);
  const modelKey = meta.model === "claude" ? "claude" : "codex";
  const model = MODELS[modelKey];
  const name = sessionName || meta.sessionPattern || `${SESSION_PREFIXES[modelKey]}${roleName}`;
  const prompt = buildPrompt(definition, context);
  const cwd = "/home/tripp/projects/claw-control-center";

  const lines = [
    `tmux new-session -d -s '${escapeForShell(name)}' -x 200 -y 50`,
    `tmux send-keys -t '${escapeForShell(name)}' 'cd ${cwd} && ${model.cmd} ${model.flags} -p \"$(cat <<'ROLE_EOF'\n${prompt}\nROLE_EOF\n)\"' Enter`
  ];

  return {
    roleName,
    sessionName: name,
    model: modelKey,
    type: meta.type,
    commands: lines,
    script: lines.join("\n"),
    generatedAt: nowIso()
  };
};

export const generateAllSpawnCommands = (options = {}) =>
  listRoles().map((role) => generateSpawnCommand(role, options)).filter(Boolean);
