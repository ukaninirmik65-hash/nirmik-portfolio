import test from "node:test";
import assert from "node:assert/strict";
import { appendCommandHistory, commandSuggestions, MAX_COMMAND_LENGTH, MAX_TERMINAL_HISTORY, runTerminalCommand, terminalCommands } from "../src/utils/terminal.js";

test("terminal commands are allowlisted and do not execute input or accept unexpected arguments", () => {
  for (const input of ["alert(1)", "<img src=x onerror=alert(1)>", "__proto__", "constructor", "help; whoami", "$(whoami)", "projects extra"])
    assert.equal(runTerminalCommand(input).action, undefined, input);
  assert.match(runTerminalCommand("help; whoami").lines[0], /not found/);
  assert.match(runTerminalCommand("projects extra").lines[0], /does not take/);
  assert.match(runTerminalCommand("x".repeat(MAX_COMMAND_LENGTH + 1)).lines[0], /under/);
  assert.deepEqual(runTerminalCommand("  ").lines, []);
});

test("terminal exposes real portfolio content and explicit valid actions", () => {
  assert.ok(runTerminalCommand("about").lines[0].includes("Gujarat"));
  assert.ok(runTerminalCommand("skills").lines.some((line) => line.includes("TypeScript") && line.includes("beginner")));
  assert.ok(runTerminalCommand("projects").lines.some((line) => line.includes("not a complete production ERP")));
  assert.equal(runTerminalCommand("contact").link.href, "#contact");
  for (const mode of ["dark", "light", "system"]) assert.deepEqual(runTerminalCommand(` THEME ${mode.toUpperCase()} `), { lines: [`Theme set to ${mode}.`], action: "theme", value: mode });
  for (const input of ["theme", "theme blue", "theme dark extra", "theme __proto__"]) assert.equal(runTerminalCommand(input).action, undefined);
  assert.equal(runTerminalCommand("clear").action, "clear");
  assert.equal(runTerminalCommand("exit").action, "exit");
  for (const command of terminalCommands) assert.ok(Array.isArray(runTerminalCommand(command).lines));
});

test("command completion and command history are bounded", () => {
  assert.deepEqual(commandSuggestions("proj"), ["projects"]);
  assert.deepEqual(commandSuggestions("theme d"), ["theme dark"]);
  assert.deepEqual(commandSuggestions("theme invalid"), []);
  assert.deepEqual(commandSuggestions("x".repeat(1000)), []);
  let history = [];
  for (let index = 0; index < 100; index++) history = appendCommandHistory(history, `command ${index}`);
  assert.equal(history.length, MAX_TERMINAL_HISTORY);
  assert.equal(history[0], "command 60");
  assert.deepEqual(appendCommandHistory(history, "command 99"), history);
  assert.deepEqual(appendCommandHistory(history, "a".repeat(161)), history);
});

