import { maximumLevels, validPolicy } from "../../shared/aaf-gate/policy.ts";
import type { ToolClass } from "../../shared/aaf-gate/policy.ts";
import { join } from "node:path";
import { GateStore } from "../../shared/aaf-gate/store.ts";
import { classifyGateTool } from "../aaf-gate-tools.ts";
import { ownerOrAdmin } from "../request-auth.ts";
import { PASS, type RouteHandler } from "./pass.ts";

export function workspaceGate(dataDir: string) {
  let gate: GateStore | undefined;
  return () => (gate ??= new GateStore(join(dataDir, "aaf-gate.sqlite")));
}

export function createGateRoutes(gate: () => GateStore, bots: () => { id: string; name: string }[]): RouteHandler {
  return async ({ method, path, url, req, res, auth, json, readBody }) => {
    if (path !== "/api/aaf-gate") return PASS;
    if (!ownerOrAdmin(auth)) return json(res, 403, { error: "Only an administrator can manage AAF Gate." });
    const principal = url.searchParams.get("bot") ?? "*";
    const list = bots();
    if (principal !== "*" && !list.some((bot) => bot.id === principal)) return json(res, 404, { error: "Bot not found." });
    const store = gate();
    if (method === "GET") {
      const policy = store.policy();
      const meters = principal === "*" ? [] : (Object.keys(maximumLevels) as ToolClass[]).flatMap((toolClass) => {
        const limit = policy.limits[toolClass];
        return limit ? [{ toolClass, used: store.used(principal, toolClass, limit.windowSeconds), ...limit }] : [];
      });
      return json(res, 200, {
        bots: list.map(({ id, name }) => ({ id, name })), policy, stopped: store.stopped(principal), globallyStopped: store.stopped("*"), meters,
        events: store.audit(100, principal === "*" ? undefined : principal),
      });
    }
    if (method !== "POST") return json(res, 405, { error: "Expected GET or POST." });
    const body = await readBody(req);
    if (body?.operation === "stop" && typeof body.stopped === "boolean") {
      store.setStopped(principal, body.stopped);
      return json(res, 200, { ok: true });
    }
    if (body?.operation === "policy" && validPolicy(body.policy)) {
      store.setPolicy(body.policy);
      return json(res, 200, { ok: true });
    }
    if (body?.operation === "verify") return json(res, 200, store.verify());
    if (body?.operation === "simulate" && typeof body.tool === "string" && body.tool.length <= 256 &&
      body.tool.trim() && typeof body.unattended === "boolean") {
      const tool = body.tool.trim();
      return json(res, 200, store.simulate({
        principal, tool, toolClass: classifyGateTool(tool, body.args), args: body.args ?? {}, unattended: body.unattended,
      }));
    }
    return json(res, 400, { error: "Invalid AAF Gate request." });
  };
}
