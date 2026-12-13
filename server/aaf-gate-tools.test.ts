import { expect, it } from "vitest";
import { WATCHER_OPTIONS_CARD_BOT_ID } from "../shared/options-card.ts";
import { classifyGateTool } from "./aaf-gate-tools.ts";
import { availableTools } from "./drivers/agents-catalog.ts";
import { CLOUD_COMPUTER_TOOLS } from "./cloud-computer-tools.ts";
import { TOOL_LIST as BROWSER_TOOLS } from "./browser/tools.ts";
import { EMAIL_TOOLS } from "./email/tools.ts";
import { DATA_TOOLS } from "./data/tools.ts";

it("classifies every tool in the built-in agents, cloud computer, browser, email, and data catalogs", () => {
  const agentProfile = {
    botId: WATCHER_OPTIONS_CARD_BOT_ID, chief: true, mausbot: true, team: true, skillAuthoring: true,
    sharedComputers: true, voiceNotes: true, speech: true, xResearch: true, research: true,
    cloudHome: false, computerSelection: true, board: true, imageGeneration: true, videoGeneration: true,
    meetings: true, appHosting: true,
  };
  const names = [
    ...availableTools(agentProfile),
    ...availableTools({ ...agentProfile, cloudHome: true, team: false }),
    ...CLOUD_COMPUTER_TOOLS, ...BROWSER_TOOLS, ...EMAIL_TOOLS, ...DATA_TOOLS,
  ].map((tool) => tool.name);
  expect([...new Set(names)].filter((name) => classifyGateTool(name, {}) === null)).toEqual([]);
});

it("classifies the resolved operation and denies tool names outside the catalog", () => {
  expect(classifyGateTool("mcp__browser__agent_browser_tab_list", {})).toBe("read");
  expect(classifyGateTool("EMAIL_READ_MESSAGE", { save_attachments: true })).toBe("internal_write");
  expect(classifyGateTool("EMAIL_SEND_MESSAGE", {})).toBe("send");
  expect(classifyGateTool("mcp__unregistered__Read", {})).toBeNull();
  expect(classifyGateTool("mcp_gmail_create_draft", {})).toBe("draft");
  expect(classifyGateTool("Bash", { command: "echo fixture" })).toBe("unrestricted");
});
