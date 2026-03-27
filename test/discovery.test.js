import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyProcess,
  cleanTty,
  deriveStatus,
  maybeNumber
} from "../src/discovery.js";

test("classifyProcess identifies openclaw before claw", () => {
  assert.equal(
    classifyProcess({
      comm: "node",
      args: "/usr/local/bin/openclaw agent",
      title: "",
      sessionName: ""
    }),
    "openclaw"
  );
});

test("classifyProcess identifies claude sessions", () => {
  assert.equal(
    classifyProcess({
      comm: "claude",
      args: "--model opus",
      title: "",
      sessionName: ""
    }),
    "claude"
  );
});

test("classifyProcess identifies codex sessions", () => {
  assert.equal(
    classifyProcess({
      comm: "node",
      args: "/bin/codex --model gpt-5.4",
      title: "",
      sessionName: ""
    }),
    "codex"
  );
});

test("classifyProcess falls back to unknown", () => {
  assert.equal(
    classifyProcess({
      comm: "python",
      args: "server.py",
      title: "plain shell",
      sessionName: "misc"
    }),
    "unknown"
  );
});

test("deriveStatus returns dead before anything else", () => {
  assert.equal(
    deriveStatus({
      dead: "1",
      active: "1",
      attached: "1",
      processInfo: { state: "Z" }
    }),
    "dead"
  );
});

test("deriveStatus returns zombie when process state includes Z", () => {
  assert.equal(
    deriveStatus({
      dead: "0",
      active: "0",
      attached: "1",
      processInfo: { state: "SZ" }
    }),
    "zombie"
  );
});

test("deriveStatus returns active for active panes", () => {
  assert.equal(
    deriveStatus({
      dead: "0",
      active: "1",
      attached: "0",
      processInfo: { state: "S" }
    }),
    "active"
  );
});

test("deriveStatus returns attached for attached inactive panes", () => {
  assert.equal(
    deriveStatus({
      dead: "0",
      active: "0",
      attached: "1",
      processInfo: { state: "S" }
    }),
    "attached"
  );
});

test("deriveStatus returns idle when nothing else matches", () => {
  assert.equal(
    deriveStatus({
      dead: "0",
      active: "0",
      attached: "0",
      processInfo: { state: "S" }
    }),
    "idle"
  );
});

test("cleanTty strips /dev prefix", () => {
  assert.equal(cleanTty("/dev/pts/3"), "pts/3");
});

test("cleanTty leaves regular tty values unchanged", () => {
  assert.equal(cleanTty("pts/9"), "pts/9");
});

test("cleanTty returns null for missing tty markers", () => {
  assert.equal(cleanTty(""), null);
  assert.equal(cleanTty("?"), null);
});

test("maybeNumber parses valid integers", () => {
  assert.equal(maybeNumber("42"), 42);
});

test("maybeNumber returns null for empty strings", () => {
  assert.equal(maybeNumber(""), null);
});

test("maybeNumber returns null for garbage", () => {
  assert.equal(maybeNumber("nope"), null);
});
