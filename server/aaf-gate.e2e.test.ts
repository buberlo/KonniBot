import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { launchVerificationServer } from "../scripts/control-omb.ts";
import { presetPolicy } from "../shared/aaf-gate/policy.ts";
import { OWN_MCP_HTTP_PATH } from "./routes/own-mcp-http-path.ts";

it("blocks the real agents MCP dispatch, persists the decision, and allows a draft after resume", async () => {
  const key = "aaf-gate-isolated-fixture";
  const fixture = await launchVerificationServer({ ...process.env, OMB_TEST_INTERNAL_CAPABILITY_KEY: key });
  const request = async (path: string, value?: unknown, headers: Record<string, string> = {}) => {
    const response = await fetch(fixture.info.url + path, {
      method: value === undefined ? "GET" : "POST",
      headers: { "content-type": "application/json", origin: fixture.info.url, ...headers },
      ...(value === undefined ? {} : { body: JSON.stringify(value) }),
      signal: AbortSignal.timeout(10_000),
    });
    return { status: response.status, body: await response.json() as any };
  };

  try {
    const { body: { bots } } = await request("/api/bots");
    const { id: botId, threadId } = bots[0];
    const gatePath = `/api/aaf-gate?bot=${botId}`;
    const mint = await request("/api/testing/internal-capability", { botId, threadId }, { "x-openmausbot-test-capability": key });
    expect(mint.status).toBe(201);
    const callDraft = (text: string) => request(`${OWN_MCP_HTTP_PATH}agents`, {
      jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "show_draft", arguments: { text } },
    }, { authorization: `Bearer ${mint.body.token}` });

    expect(await request(gatePath, { operation: "policy", policy: presetPolicy("read-only") })).toMatchObject({ status: 200 });
    expect((await callDraft("draft-policy-denied")).body.result).toMatchObject({ isError: true, content: [{ text: expect.stringContaining("AAF Gate") }] });
    expect(await request(gatePath, { operation: "policy", policy: presetPolicy("pilot-1") })).toMatchObject({ status: 200 });
    expect(await request(gatePath, { operation: "stop", stopped: true })).toMatchObject({ status: 200 });
    expect((await callDraft("draft-switch-denied")).body.result).toMatchObject({ isError: true, content: [{ text: expect.stringContaining("stopped") }] });
    expect(await request(gatePath, { operation: "stop", stopped: false })).toMatchObject({ status: 200 });
    expect((await callDraft("draft-after-resume")).body.result).toMatchObject({ isError: false });
    const messages = JSON.stringify((await request(`/api/threads/${threadId}/messages?limit=100`)).body);
    expect(messages).toContain("draft-after-resume");
    expect(messages).not.toContain("draft-policy-denied");
    expect(messages).not.toContain("draft-switch-denied");
    const state = await request(gatePath);
    expect(state.body.events).toEqual(expect.arrayContaining([
      expect.objectContaining({ tool: "show_draft", outcome: "deny", reason: "level_L0" }),
      expect.objectContaining({ tool: "show_draft", outcome: "deny", reason: "gate_stopped" }),
      expect.objectContaining({ tool: "show_draft", outcome: "allow" }),
    ]));
    expect(JSON.stringify(state.body.events)).not.toContain("draft-after-resume");
    expect((await request(gatePath, { operation: "verify" })).body).toMatchObject({ ok: true, count: 7 });
    expect(existsSync(join(fixture.info.dataDir, "aaf-gate.sqlite"))).toBe(true);
  } finally { await fixture.close(); }
}, 60_000);
