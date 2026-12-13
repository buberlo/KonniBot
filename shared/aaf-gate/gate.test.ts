import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { canonicalJson, hashValue } from "./canon.ts";
import { classify, decide, presetPolicy } from "./policy.ts";
import { GateStore, type GateCall } from "./store.ts";

const attended = { unattended: false, stopped: false, used: 0 };
const read: GateCall = { principal: "scout", tool: "Read", toolClass: "read", args: { path: "notes.txt" }, unattended: false };

it("matches an exact action first and denies unknown classes", () => {
  const mapping = { "mail:*": "read", "mail:send": "send" } as const;
  expect(classify(mapping, "mail", "send")).toBe("send");
  expect(classify(mapping, "mail", "search")).toBe("read");
  expect(decide(presetPolicy("balanced"), classify(mapping, "unknown", "send"), attended)).toMatchObject({
    outcome: "deny", reason: "action_class_unknown",
  });
});

it("applies Pilot 1 limits, class levels and unattended ceilings", () => {
  const pilot = presetPolicy("pilot-1");
  expect(decide(pilot, "read", { ...attended, unattended: true }).outcome).toBe("allow");
  expect(decide(pilot, "draft", { ...attended, unattended: true }).outcome).toBe("allow");
  expect(decide(pilot, "send", attended).outcome).toBe("deny");
  expect(decide(pilot, "internal_write", attended).outcome).toBe("allow");
  expect(decide(pilot, "internal_write", { ...attended, unattended: true })).toMatchObject({ outcome: "deny", level: 2 });
  const balanced = presetPolicy("balanced");
  expect(decide(balanced, "send", attended).outcome).toBe("needs_approval");
  expect(decide(balanced, "internal_write", { ...attended, unattended: true }).outcome).toBe("allow");
  expect(decide({ ...balanced, allowUnattendedInternalWrites: false }, "internal_write", { ...attended, unattended: true }).outcome).toBe("deny");
  expect(decide({ ...pilot, limits: {} }, "read", attended).reason).toBe("budget_unconfigured");
});

it("matches the reference canonical hash for JSON objects and orders numeric keys lexically", () => {
  expect(hashValue({ b: 2, a: 1 })).toBe("sha256:43258cff783fe7036d8a43033f830adfc60ec037382473548ac742b888292777");
  expect(canonicalJson({ "2": true, "10": false, "ä": "猫", "😀": 0 })).toBe('{"10":false,"2":true,"ä":"猫","😀":0}');
  expect(() => canonicalJson([Infinity])).toThrow("not_canonical");
});

it("counts admissions in a rolling per-bot window and replays idempotent decisions", () => {
  let now = 100_000;
  const gate = new GateStore(":memory:", () => now);
  try {
    gate.setPolicy({ ...presetPolicy("pilot-1"), limits: { read: { windowSeconds: 60, maxCalls: 1 } } });
    const first = gate.check(read, "one");
    expect(first.outcome).toBe("allow");
    expect(gate.check(read, "one")).toEqual(first);
    expect(gate.check({ ...read, args: {} }, "one").reason).toBe("idempotency_conflict");
    expect(gate.check(read).reason).toBe("budget_exceeded");
    expect(gate.check({ ...read, principal: "other" }).outcome).toBe("allow");
    now += 60_000;
    expect(gate.simulate(read).outcome).toBe("allow");
    expect(gate.used(read.principal, "read", 60)).toBe(0);
    expect(gate.check(read).outcome).toBe("allow");
    expect(gate.summary("scout")).toEqual({ total: 4, byOutcome: { allow: 2, deny: 2 }, byClass: { read: { allow: 2, deny: 2 } } });
  } finally { gate.close(); }
});

it("persists individual and global stops and detects edits and truncation", () => {
  const directory = mkdtempSync(join(tmpdir(), "konnibot-gate-test-"));
  const file = join(directory, "gate.sqlite");
  try {
    const gate = new GateStore(file);
    gate.setStopped("scout", true);
    expect(gate.check(read).reason).toBe("gate_stopped");
    expect(gate.simulate({ ...read, principal: "other" }).outcome).toBe("allow");
    gate.setStopped("*", true);
    gate.setStopped("scout", false);
    gate.close();

    const opened = new GateStore(file);
    expect(opened.stopped("scout")).toBe(true);
    opened.setStopped("*", false);
    expect(opened.check(read).outcome).toBe("allow");
    const verified = opened.verify();
    expect(verified).toMatchObject({ ok: true, count: 6 });
    expect(opened.verify(verified.head.hash)).toMatchObject({ ok: true, anchored: true });
    expect(opened.verify(hashValue("other chain"))).toMatchObject({ ok: false, anchored: false });
    const attacker = new DatabaseSync(file);
    try {
      expect(() => attacker.exec("UPDATE gate_audit SET body = '{}' WHERE sequence = 2")).toThrow("AUDIT_APPEND_ONLY");
      attacker.exec("DROP TRIGGER gate_no_delete; DELETE FROM gate_audit WHERE sequence = 6");
      expect(opened.verify()).toMatchObject({ ok: false, firstBreak: 6 });
      attacker.exec("DROP TRIGGER gate_no_update; UPDATE gate_audit SET body = '{}' WHERE sequence = 2");
      expect(opened.verify()).toMatchObject({ ok: false, firstBreak: 2 });
    } finally { attacker.close(); opened.close(); }
  } finally { rmSync(directory, { recursive: true, force: true }); }
});
