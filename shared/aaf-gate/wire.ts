import type { Decision, Limit, Policy, ToolClass } from "./policy.ts";

export type GateAuditBody = {
  sequence: number;
  principal: string;
  at: number;
  operation: string;
  outcome: string;
  tool?: string;
  toolClass: ToolClass | null;
  reason?: string;
};

export type GateAuditEvent = GateAuditBody & { hash: string };

export type GateStatus = {
  policy: Policy;
  bots: { id: string; name: string }[];
  stopped: boolean;
  globallyStopped: boolean;
  meters: (Limit & { toolClass: ToolClass; used: number })[];
  events: GateAuditEvent[];
};

export type GateVerify = { ok: boolean; count: number; firstBreak: number | null };
export type GateCommand =
  | { operation: "stop"; stopped: boolean }
  | { operation: "policy"; policy: Policy }
  | { operation: "verify" }
  | { operation: "simulate"; tool: string; args: unknown; unattended: boolean };


/** The local desktop's authenticated connection to the AAF Gate route. */
export interface GateBridge {
  request(principal: string): Promise<GateStatus>;
  request(principal: string, command: GateCommand): Promise<Decision | GateVerify | { ok: true }>;
}
