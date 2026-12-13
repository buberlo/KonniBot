// Adapted from aaf-gate by Konrad Kern. Licensed under Apache-2.0.
import { DatabaseSync } from "node:sqlite";
import { hashValue } from "./canon.ts";
import { decide, presetPolicy, validPolicy } from "./policy.ts";
import type { Decision, Policy, ToolClass } from "./policy.ts";
import type { GateAuditBody, GateAuditEvent } from "./wire.ts";

const genesis = "sha256:" + "0".repeat(64);

export type GateCall = {
  principal: string;
  tool: string;
  toolClass: ToolClass | null;
  args: unknown;
  unattended: boolean;
};

export class GateStore {
  readonly #db: DatabaseSync;

  readonly #clock: () => number;

  constructor(path: string, clock: () => number = Date.now) {
    this.#clock = clock;
    this.#db = new DatabaseSync(path);
    this.#db.exec(`
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS gate_policy (id INTEGER PRIMARY KEY CHECK(id = 1), body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS gate_stops (principal TEXT PRIMARY KEY, stopped INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS gate_audit (
        sequence INTEGER PRIMARY KEY, body TEXT NOT NULL, hash TEXT NOT NULL,
        principal TEXT NOT NULL, class TEXT, outcome TEXT NOT NULL, at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS gate_audit_window ON gate_audit(principal, class, at);
      CREATE TABLE IF NOT EXISTS gate_head (id INTEGER PRIMARY KEY CHECK(id = 1), sequence INTEGER NOT NULL, hash TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS gate_receipts (
        principal TEXT NOT NULL, key TEXT NOT NULL, hash TEXT NOT NULL, decision TEXT NOT NULL,
        PRIMARY KEY(principal, key)
      );
      CREATE TRIGGER IF NOT EXISTS gate_no_update BEFORE UPDATE ON gate_audit
        BEGIN SELECT RAISE(ABORT, 'AUDIT_APPEND_ONLY'); END;
      CREATE TRIGGER IF NOT EXISTS gate_no_delete BEFORE DELETE ON gate_audit
        BEGIN SELECT RAISE(ABORT, 'AUDIT_APPEND_ONLY'); END;
    `);
  }

  close() {
    this.#db.close();
  }

  #transaction<T>(run: () => T): T {
    this.#db.exec("BEGIN IMMEDIATE");
    try {
      const result = run();
      this.#db.exec("COMMIT");
      return result;
    } catch (error) {
      this.#db.exec("ROLLBACK");
      throw error;
    }
  }

  policy(): Policy {
    const row = this.#db.prepare("SELECT body FROM gate_policy WHERE id = 1").get();
    return row ? JSON.parse(String(row.body)) as Policy : presetPolicy("balanced");
  }

  #head() {
    const row = this.#db.prepare("SELECT sequence, hash FROM gate_head WHERE id = 1").get();
    return row ? { sequence: Number(row.sequence), hash: String(row.hash) } : { sequence: 0, hash: genesis };
  }

  #append(event: Record<string, unknown>, principal: string, outcome: string, at: number, toolClass: ToolClass | null = null) {
    const head = this.#head();
    const sequence = head.sequence + 1;
    const body = { version: 1, ...event, principal, outcome, at, toolClass, sequence, previousHash: head.hash };
    const hash = hashValue(body);
    this.#db.prepare("INSERT INTO gate_audit VALUES (?, ?, ?, ?, ?, ?, ?)").run(
      sequence, JSON.stringify(body), hash, principal, toolClass, outcome, at,
    );
    this.#db.prepare("INSERT INTO gate_head VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET sequence=excluded.sequence, hash=excluded.hash")
      .run(sequence, hash);
    return sequence;
  }

  setPolicy(policy: Policy) {
    if (!validPolicy(policy)) throw new TypeError("invalid_policy");
    this.#transaction(() => {
      this.#db.prepare("INSERT INTO gate_policy VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET body=excluded.body")
        .run(JSON.stringify(policy));
      this.#append({ operation: "policy", policyHash: hashValue(policy) }, "*", "updated", this.#clock());
    });
  }

  stopped(principal: string): boolean {
    return !!this.#db.prepare("SELECT 1 FROM gate_stops WHERE principal IN ('*', ?) AND stopped = 1").get(principal);
  }

  setStopped(principal: string, stopped: boolean) {
    if (!principal || typeof stopped !== "boolean") throw new TypeError("invalid_stop");
    this.#transaction(() => {
      this.#db.prepare("INSERT INTO gate_stops VALUES (?, ?) ON CONFLICT(principal) DO UPDATE SET stopped=excluded.stopped")
        .run(principal, Number(stopped));
      this.#append({ operation: "stop_switch" }, principal, stopped ? "stopped" : "resumed", this.#clock());
    });
  }

  used(principal: string, toolClass: ToolClass, windowSeconds: number, now = this.#clock()): number {
    return Number(this.#db.prepare(`
      SELECT count(*) AS used FROM gate_audit WHERE principal = ? AND class = ? AND at > ?
        AND outcome IN ('allow', 'needs_approval') AND json_extract(body, '$.reason') != 'gate_off'
    `).get(principal, toolClass, now - windowSeconds * 1000)?.used);
  }

  #evaluate(call: GateCall, policy: Policy, now: number): Decision {
    const limit = call.toolClass && policy.limits[call.toolClass];
    const used = limit && call.toolClass ? this.used(call.principal, call.toolClass, limit.windowSeconds, now) : 0;
    return decide(policy, call.toolClass, { unattended: call.unattended, stopped: this.stopped(call.principal), used });
  }

  simulate(call: GateCall): Decision {
    return this.#evaluate(call, this.policy(), this.#clock());
  }

  check(call: GateCall, key?: string): Decision & { sequence: number | null } {
    try {
      return this.#transaction(() => {
        const requestHash = hashValue(call);
        if (key) {
          const receipt = this.#db.prepare("SELECT * FROM gate_receipts WHERE principal = ? AND key = ?").get(call.principal, key);
          if (receipt) {
            if (receipt.hash !== requestHash) {
              const reason = "idempotency_conflict";
              const sequence = this.#append({ operation: "decide", tool: call.tool, reason, requestHash }, call.principal, "deny", this.#clock(), call.toolClass);
              return { outcome: "deny", reason, toolClass: call.toolClass, level: null, sequence };
            }
            const previous = JSON.parse(String(receipt.decision)) as Decision & { sequence: number };
            if (previous.outcome !== "allow" || !this.stopped(call.principal)) return previous;
          }
        }
        const now = this.#clock();
        const policy = this.policy();
        const decision = this.#evaluate(call, policy, now);
        const sequence = this.#append({
          operation: "decide", tool: call.tool, unattended: call.unattended, reason: decision.reason,
          level: decision.level, requestHash, policyHash: hashValue(policy),
        }, call.principal, decision.outcome, now, call.toolClass);
        const result = { ...decision, sequence };
        if (key) this.#db.prepare("INSERT OR IGNORE INTO gate_receipts VALUES (?, ?, ?, ?)")
          .run(call.principal, key, requestHash, JSON.stringify(result));
        return result;
      });
    } catch {
      return { outcome: "deny", reason: "audit_unavailable", toolClass: call.toolClass, level: null, sequence: null };
    }
  }

  audit(limit = 100, principal?: string): GateAuditEvent[] {
    return this.#db.prepare(`
      SELECT body, hash FROM gate_audit WHERE (? IS NULL OR principal = ?) ORDER BY sequence DESC LIMIT ?
    `).all(principal ?? null, principal ?? null, Math.max(1, Math.min(1000, limit))).map((row) =>
      ({ ...JSON.parse(String(row.body)) as GateAuditBody, hash: String(row.hash) }),
    );
  }

  summary(principal?: string) {
    const rows = this.#db.prepare(`
      SELECT class, outcome, count(*) AS count FROM gate_audit
      WHERE (? IS NULL OR principal = ?) AND json_extract(body, '$.operation') = 'decide'
      GROUP BY class, outcome
    `).all(principal ?? null, principal ?? null);
    const byClass: Record<string, Record<string, number>> = Object.create(null);
    const byOutcome: Record<string, number> = Object.create(null);
    let total = 0;
    for (const row of rows) {
      const toolClass = String(row.class ?? "unknown");
      const outcome = String(row.outcome);
      const count = Number(row.count);
      (byClass[toolClass] ??= Object.create(null))[outcome] = count;
      byOutcome[outcome] = (byOutcome[outcome] ?? 0) + count;
      total += count;
    }
    return { total, byClass, byOutcome };
  }

  verify(anchor?: string) {
    return this.#transaction(() => {
      const count = Number(this.#db.prepare("SELECT count(*) AS total FROM gate_audit").get()?.total);
      const head = this.#head();
      let previousHash = genesis;
      let anchored = !anchor || anchor === genesis;
      let sequence = 0;
      for (const row of this.#db.prepare("SELECT * FROM gate_audit ORDER BY sequence").iterate()) {
        sequence += 1;
        try {
          const body = JSON.parse(String(row.body));
          if (row.sequence === sequence && body.sequence === sequence && body.previousHash === previousHash &&
            body.principal === row.principal && body.toolClass === row.class && body.outcome === row.outcome &&
            body.at === row.at && hashValue(body) === row.hash) {
            previousHash = String(row.hash);
            anchored ||= previousHash === anchor;
            continue;
          }
        } catch {
          return { ok: false, count, firstBreak: sequence, head, anchored };
        }
        return { ok: false, count, firstBreak: sequence, head, anchored };
      }
      const intact = head.sequence === count && head.hash === previousHash;
      return { ok: intact && anchored, count, firstBreak: intact ? null : count + 1, head, anchored };
    });
  }
}
