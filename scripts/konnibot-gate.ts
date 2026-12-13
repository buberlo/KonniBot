import { statSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { GateStore } from "../shared/aaf-gate/store.ts";
import { maximumLevels, presetPolicy, type Preset, type ToolClass } from "../shared/aaf-gate/policy.ts";
import { classifyGateTool } from "../server/aaf-gate-tools.ts";

const help = `Usage: pnpm gate <status|stop|resume|audit|verify|preset|simulate|check> --data-dir DIR [--bot ID]
  audit [--summary] [--limit N]
  verify [--anchor sha256:HASH]
  preset <balanced|read-only|pilot-1|off>
  simulate|check <tool> [--args JSON] [--unattended]
Use --data-dir or OMB_DATA_DIR to select an existing workspace or harness directory.
A harness must dispatch a tool only when check returns allow and exits successfully.`;

function main(): number {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      "data-dir": { type: "string" },
      bot: { type: "string" },
      anchor: { type: "string" },
      args: { type: "string", default: "{}" },
      unattended: { type: "boolean" },
      summary: { type: "boolean" },
      limit: { type: "string", default: "100" },
      help: { type: "boolean" },
    },
  });
  const [command, argument, ...extra] = positionals;
  if (values.help || command === "help" || !command) {
    console.log(help);
    return 0;
  }
  if (extra.length || !["status", "stop", "resume", "audit", "verify", "preset", "simulate", "check"].includes(command)) {
    throw new Error(help);
  }
  const directory = values["data-dir"] ?? process.env.OMB_DATA_DIR;
  if (!directory || !statSync(directory).isDirectory()) throw new Error("Specify an existing directory with --data-dir.");
  const principal = values.bot ?? "*";
  if (!/^(?:\*|[\w-]{1,128})$/.test(principal)) throw new Error("Invalid bot ID.");
  const gate = new GateStore(join(directory, "aaf-gate.sqlite"));
  const print = (value: unknown) => console.log(JSON.stringify(value, null, 2));
  try {
    switch (command) {
      case "status": {
        const policy = gate.policy();
        const meters = principal === "*" ? [] : (Object.keys(maximumLevels) as ToolClass[]).flatMap((toolClass) => {
          const limit = policy.limits[toolClass];
          return limit ? [{ toolClass, ...limit, used: gate.used(principal, toolClass, limit.windowSeconds) }] : [];
        });
        print({ principal, stopped: gate.stopped(principal), policy, meters });
        return 0;
      }
      case "stop":
      case "resume":
        gate.setStopped(principal, command === "stop");
        print({ principal, stopped: gate.stopped(principal) });
        return 0;
      case "audit": {
        const limit = Number(values.limit);
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000) throw new Error("Use a limit between 1 and 1000.");
        const filter = principal === "*" ? undefined : principal;
        print(values.summary ? gate.summary(filter) : gate.audit(limit, filter));
        return 0;
      }
      case "verify": {
        if (values.anchor !== undefined && !/^sha256:[0-9a-f]{64}$/.test(values.anchor)) throw new Error("Provide a SHA-256 chain head.");
        const result = gate.verify(values.anchor);
        print(result);
        return result.ok ? 0 : 1;
      }
      case "preset":
        if (!argument || !["balanced", "read-only", "pilot-1", "off"].includes(argument)) throw new Error("Choose a valid preset.");
        gate.setPolicy(presetPolicy(argument as Preset));
        print(gate.policy());
        return 0;
      case "simulate":
      case "check": {
        if (!argument || argument.length > 256 || !values.bot || principal === "*") throw new Error("Specify a tool and a concrete bot ID.");
        const args: unknown = JSON.parse(values.args);
        const call = { principal, tool: argument, args, toolClass: classifyGateTool(argument, args), unattended: !!values.unattended };
        const result = command === "check" ? gate.check(call) : gate.simulate(call);
        print(result);
        return result.outcome === "allow" ? 0 : 1;
      }
    }
    return 1;
  } finally {
    gate.close();
  }
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
}
