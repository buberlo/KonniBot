import { createHarnessClient, type HarnessClient } from "./agents-client.ts";

export type GateConnection = { url: string; token: string };

export function gateConnection(env?: Record<string, string>): GateConnection | undefined {
  return env?.OMB_AAF_GATE === "1" && env.OMB_HARNESS_URL && env.OMB_COMMS_TOKEN
    ? { url: env.OMB_HARNESS_URL, token: env.OMB_COMMS_TOKEN }
    : undefined;
}

export function gateManagedByProxy(server: string, env: Record<string, string> | undefined): boolean {
  if (!env) return false;
  switch (server) {
    case "agents": return env.OMB_AAF_GATE === "1";
    case "composio":
    case "own_apps": return Boolean(env.OMB_CONNECTOR_TOKEN);
    case "computer": return Boolean(env.OMB_MCP_TOKEN_COMPUTER || env.OMB_CONTROL_URL?.endsWith("&aaf=1"));
    case "browser":
    case "data":
    case "email":
    case "device": return Boolean(env[`OMB_MCP_TOKEN_${server.toUpperCase()}`]);
    default: return false;
  }
}

export function driverGate(connection: GateConnection | undefined) {
  const client = connection ? createHarnessClient(connection.url, connection.token) : undefined;
  return (tool: string, args: unknown, signal?: AbortSignal) =>
    client ? checkDriverTool(client, tool, args, signal) : Promise.resolve(null);
}

export async function checkDriverTool(client: HarnessClient, tool: string, args: unknown, signal?: AbortSignal, path = "/api/internal/aaf-gate/check"): Promise<string | null> {
  const timeout = AbortSignal.timeout(6000);
  try {
    const verdict = await client.apiResponse(path, {
      method: "POST",
      body: JSON.stringify({ tool, args }),
      signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
    });
    if (verdict.ok && verdict.body.allowed === true) return null;
    if (typeof verdict.body.error === "string") return verdict.body.error;
  } catch {
    // A runtime must fail closed when it cannot record the decision.
  }
  return "AAF Gate could not verify this tool call.";
}
