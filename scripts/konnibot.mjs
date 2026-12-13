import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
if (args[0] === "templates") args.shift();
const script = join(dirname(fileURLToPath(import.meta.url)), "konnibot-templates.ts");
const child = spawn(process.execPath, ["--experimental-strip-types", script, ...args], { stdio: "inherit" });
child.on("exit", (code) => process.exit(code ?? 1));
