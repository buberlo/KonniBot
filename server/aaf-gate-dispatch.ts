import type { ServerResponse } from "node:http";
import type { GateStore } from "../shared/aaf-gate/store.ts";
import { classifyGateTool } from "./aaf-gate-tools.ts";
import { json } from "./harness/http.ts";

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

type ToolCall = { slug?: unknown; arguments?: unknown };
type ToolRpc = { method?: unknown; params?: { name?: unknown; arguments?: unknown } } | null;
type HookBody = { event?: unknown; payload?: { tool_name?: unknown; tool_input?: unknown } };
type CheckBody = { tool?: unknown; args?: unknown } | null;

export function createGateBoundary(gate: () => GateStore, principal: string, unattended: () => boolean, res: ServerResponse) {
  function check(name: unknown, args: unknown, approvalAvailable = false): string | null {
    try {
      const tool = typeof name === "string" && name.length <= 256 ? name : "";
      const decision = gate().check({ principal, unattended: unattended(), tool, toolClass: classifyGateTool(tool, args), args: args ?? {} });
      if (decision.outcome === "allow" || (decision.outcome === "needs_approval" && approvalAvailable)) return null;
      return reasons[decision.reason] ? `AAF Gate: ${reasons[decision.reason]}` : GATE_UNAVAILABLE;
    } catch {
      return GATE_UNAVAILABLE;
    }
  }

  const answer = (error: string | null) => error ? json(res, 403, { error }) : json(res, 200, { allowed: true });
  return {
    respond(body: CheckBody) {
      return answer(check(body?.tool, body?.args));
    },
    hook(body: HookBody) {
      const name = body.payload?.tool_name;
      const managed = typeof name === "string" && /^mcp__(agents|browser|data|email|device|computer|composio|own_apps)__/.test(name);
      return answer(managed ? null : check(name, body.payload?.tool_input));
    },
    mcp(body: ToolRpc, approvalAvailable = false) {
      if (body?.method !== "tools/call") return false;
      const error = check(body.params?.name, body.params?.arguments, approvalAvailable);
      if (!error) return false;
      json(res, 200, { result: { isError: true, content: [{ type: "text", text: error }] } });
      return true;
    },
    connectors(input: ToolRpc, calls: readonly ToolCall[], outbound: readonly ToolCall[]) {
      if (input?.method !== "tools/call") return null;
      const targets = calls.length ? calls : [{ slug: input.params?.name, arguments: input.params?.arguments }];
      for (const target of targets) {
        const denied = check(target.slug, target.arguments, outbound.some((one) => one.slug === target.slug));
        if (denied) return denied;
      }
      return null;
    },
    stopped(name: unknown, args: unknown) {
      try {
        return gate().stopped(principal) ? check(name, args) ?? "AAF Gate stopped this bot." : null;
      } catch {
        return GATE_UNAVAILABLE;
      }
    },
  };
}
