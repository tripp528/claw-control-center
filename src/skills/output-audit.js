import { runSafe } from "../shell.js";
import { nowIso, splitLines } from "../utils.js";

const CODE_EXTENSIONS = new Set(["js", "mjs", "cjs", "ts", "json"]);
const TEST_EXTENSIONS = new Set(["test.js", "test.ts", "spec.js", "spec.ts"]);
const DOC_EXTENSIONS = new Set(["md", "txt", "yml", "yaml"]);

export const classifyFile = (filePath) => {
  const lower = filePath.toLowerCase();
  if (TEST_EXTENSIONS.has(lower.split("/").pop()?.split(".").slice(1).join("."))) return "test";
  const ext = lower.split(".").pop() || "";
  if (CODE_EXTENSIONS.has(ext)) return "code";
  if (DOC_EXTENSIONS.has(ext)) return "doc";
  return "other";
};

export const parseGitLog = (output) =>
  splitLines(output)
    .map((line) => {
      const [hash, epoch, subject] = line.split("|", 3);
      if (!hash || !epoch) return null;
      return { hash: hash.trim(), epoch: Number(epoch), subject: (subject || "").trim() };
    })
    .filter(Boolean);

export const getRecentCommits = (sinceMs) => {
  const sinceDate = new Date(Date.now() - sinceMs).toISOString();
  const output = runSafe("git", ["log", `--since=${sinceDate}`, "--format=%H|%at|%s"]);
  return parseGitLog(output);
};

export const getCommitFiles = (hash) => {
  const output = runSafe("git", ["diff-tree", "--no-commit-id", "-r", "--name-only", hash]);
  return splitLines(output);
};

export const getUncommittedFiles = () => {
  const staged = splitLines(runSafe("git", ["diff", "--cached", "--name-only"]));
  const unstaged = splitLines(runSafe("git", ["diff", "--name-only"]));
  const untracked = splitLines(runSafe("git", ["ls-files", "--others", "--exclude-standard"]));
  return { staged, unstaged, untracked };
};

export const classifyChanges = (files) => {
  const counts = { code: 0, test: 0, doc: 0, other: 0 };
  for (const f of files) counts[classifyFile(f)]++;
  return counts;
};

export const computeRatio = (counts) => {
  const shipping = counts.code + counts.test;
  const planning = counts.doc;
  if (shipping + planning === 0) return null;
  return Math.round((shipping / (shipping + planning)) * 100);
};

export const auditOutput = (options = {}) => {
  const sinceMs = options.sinceMs ?? 6 * 60 * 60 * 1000;
  const commits = getRecentCommits(sinceMs);

  const allCommittedFiles = new Set();
  const commitDetails = commits.map((c) => {
    const files = getCommitFiles(c.hash);
    for (const f of files) allCommittedFiles.add(f);
    const counts = classifyChanges(files);
    return { ...c, files: files.length, ...counts };
  });

  const uncommitted = getUncommittedFiles();
  const allUncommitted = [...new Set([...uncommitted.staged, ...uncommitted.unstaged, ...uncommitted.untracked])];
  const uncommittedCounts = classifyChanges(allUncommitted);

  const allFiles = [...allCommittedFiles, ...allUncommitted];
  const totalCounts = classifyChanges(allFiles);
  const shippingPct = computeRatio(totalCounts);

  const lastCommitEpoch = commits.length > 0 ? Math.max(...commits.map((c) => c.epoch)) : null;
  const msSinceLastCommit = lastCommitEpoch ? Date.now() - lastCommitEpoch * 1000 : null;

  return {
    generatedAt: nowIso(),
    window: { sinceMs, label: `${Math.round(sinceMs / 3600000)}h` },
    summary: {
      commits: commits.length,
      filesChanged: allFiles.length,
      ...totalCounts,
      shippingPct,
      msSinceLastCommit,
      minutesSinceLastCommit: msSinceLastCommit !== null ? Math.round(msSinceLastCommit / 60000) : null
    },
    commits: commitDetails,
    uncommitted: {
      staged: uncommitted.staged.length,
      unstaged: uncommitted.unstaged.length,
      untracked: uncommitted.untracked.length,
      total: allUncommitted.length,
      ...uncommittedCounts
    }
  };
};
