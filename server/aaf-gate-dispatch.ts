import type { GateStore } from "../shared/aaf-gate/store.ts";
import { classifyGateTool } from "./aaf-gate-tools.ts";

export const GATE_CHECK_PATH = "/api/internal/aaf-gate/check";
export const GATE_UNAVAILABLE = "AAF Gate blocked this tool call because the audit store is unavailable.";

const reasons: Record<string, string> = {
  gate_stopped: "Tool calls are stopped for this bot.",
  action_class_unknown: "This tool has no policy classification.",
  budget_unconfigured: "This tool class has no call limit configured.",
  budget_exceeded: "This bot has used its call allowance for this tool class.",
  approval_required: "This policy requires approval for this tool class.",
  level_L2: "The policy blocks this tool at the current permission level.",
  level_L1: "The policy blocks this tool at the current permission level.",
  level_L0: "The policy disables this tool class.",
};

export function gateRefusal(gate: () => GateStore, principal: string, unattended: boolean, name: unknown, args: unknown): string | null {
  try {
    const tool = typeof name === "string" && name.length <= 256 ? name : "";
    const decision = gate().check({ principal, unattended, tool, toolClass: classifyGateTool(tool, args), args: args ?? {} });
    if (decision.outcome === "allow") return null;
    return reasons[decision.reason] ? `AAF Gate: ${reasons[decision.reason]}` : GATE_UNAVAILABLE;
  } catch {
    return GATE_UNAVAILABLE;
  }
}
