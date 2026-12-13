import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { exportTemplate, isHarnessTarget, templateMcpHost } from "../shared/template-harness-export.ts";
import { galleryRoot, templateFromDetail } from "./konnibot-templates.ts";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { galleryIndexSchema } from "../shared/template-gallery.ts";

export const TEMPLATE_MCP_TOOLS = [
  { name: "list_templates", description: "List KonniBot templates by a plain-language query.", inputSchema: { type: "object", properties: { query: { type: "string" } } } },
  { name: "get_template", description: "Read one template by id.", inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "render_template", description: "Render a template for claude, codex, cursor, opencode, hermes, or generic.", inputSchema: { type: "object", properties: { id: { type: "string" }, target: { type: "string" } }, required: ["id", "target"] } },
];

function index() {
  return galleryIndexSchema.parse(JSON.parse(readFileSync(join(galleryRoot(), "index.json"), "utf8")));
}

export function callTemplateTool(name: string, args: Record<string, unknown>): unknown {
  if (name === "list_templates") {
    const query = String(args.query ?? "").trim().toLowerCase();
    return index().templates.filter((entry) => !query || `${entry.id} ${entry.title} ${entry.purpose}`.toLowerCase().includes(query)).map((entry) => ({ id: entry.id, title: entry.title, purpose: entry.purpose }));
  }
  if (name === "get_template") {
    const id = String(args.id ?? "");
    return templateFromDetail(JSON.parse(readFileSync(join(galleryRoot(), "templates", `${id}.json`), "utf8")));
  }
  if (name === "render_template") {
    const target = String(args.target ?? "");
    if (!isHarnessTarget(target)) throw new Error(`Unknown target ${target}`);
    const template = templateFromDetail(JSON.parse(readFileSync(join(galleryRoot(), "templates", `${String(args.id ?? "")}.json`), "utf8")));
    return exportTemplate(template, target);
  }
  throw new Error(`Unknown tool ${name}`);
}

export function templateMcpResponse(message: { id?: unknown; method?: string; params?: { name?: string; arguments?: Record<string, unknown> } }): { jsonrpc: "2.0"; id: unknown; result?: unknown; error?: { code: number; message: string } } {
  const id = message.id ?? null;
  try {
    if (message.method === "initialize") return { jsonrpc: "2.0", id, result: { protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "konnibot-templates", version: "1" } } };
    if (message.method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: TEMPLATE_MCP_TOOLS } };
    if (message.method === "tools/call") {
      const result = callTemplateTool(message.params?.name ?? "", message.params?.arguments ?? {});
      return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(result) }] } };
    }
    return { jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found" } };
  } catch (cause) {
    return { jsonrpc: "2.0", id, error: { code: -32000, message: cause instanceof Error ? cause.message : String(cause) } };
  }
}

function listen(host: string, port: number): void {
  const bound = templateMcpHost(host);
  const server = createServer((request, response) => {
    const remote = request.socket.remoteAddress ?? "";
    if (remote !== "127.0.0.1" && remote !== "::1" && remote !== "::ffff:127.0.0.1") {
      response.writeHead(403);
      response.end("localhost only");
      return;
    }
    let body = "";
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      const message = JSON.parse(body || "{}") as { id?: unknown; method?: string; params?: { name?: string; arguments?: Record<string, unknown> } };
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify(templateMcpResponse(message)));
    });
  });
  server.listen(port, bound);
}

const invoked = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (invoked) {
  const http = process.argv.indexOf("--http");
  if (http === -1) {
    process.stdin.setEncoding("utf8");
    let buffer = "";
    process.stdin.on("data", (chunk) => {
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        process.stdout.write(`${JSON.stringify(templateMcpResponse(JSON.parse(line)))}\n`);
      }
    });
  } else {
    const spec = process.argv[http + 1] ?? "127.0.0.1:3939";
    const [host, port] = spec.includes("]") ? [spec, "3939"] : [spec.slice(0, spec.lastIndexOf(":")), spec.slice(spec.lastIndexOf(":") + 1)];
    listen(host || "127.0.0.1", Number(port) || 3939);
  }
}
