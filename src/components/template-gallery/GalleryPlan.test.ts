import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BadgePills, PlanCard, SetupWizard } from "./GalleryPlan";

describe("the plan before a template runs", () => {
  it("shows the steps, the example prompt, and Run", () => {
    const html = renderToStaticMarkup(createElement(PlanCard, {
      id: "notes", title: "Notes", purpose: "Keep a log", risk: "low", security: "It only writes the file you name.",
      workflow: "1. Ask what to keep.\n2. Write it down.",
      tools: [{ name: "filesystem MCP server", why: "Saves the log", access: "One folder" }],
      prompt: "Keep today's notes", setPrompt: () => {}, busy: false, onRun: () => {}, onNeedsSetup: () => {}, onEdit: () => {}, onConnect: () => {},
    }));
    expect(html).toContain("data-gallery-plan=\"notes\"");
    expect(html).toContain("Ask what to keep.");
    expect(html).toContain("Keep today");
    expect(html).toContain("data-gallery-run");
    expect(html).toContain("konnibot-portrait");
  });

  it("offers the next missing tool and a template that needs no setup", () => {
    const html = renderToStaticMarkup(createElement(SetupWizard, {
      id: "review", tools: [{ name: "GitHub Official MCP", why: "Reads the pull request", access: "Repos you allow" }, { name: "Slack MCP", why: "Posts the summary", access: "One channel" }],
      fallback: { id: "notes", title: "Notes" }, busy: false, onConnect: () => {}, onFallback: () => {}, onRun: () => {},
    }));
    expect(html).toContain("data-gallery-wizard");
    expect(html).toContain("GitHub Official MCP");
    expect(html).not.toContain("Slack MCP");
    expect(html).toContain("data-gallery-fallback=\"notes\"");
  });

  it("marks a local template ready and a pack template popular", () => {
    const html = renderToStaticMarkup(createElement(BadgePills, { entry: { risk: "low", toolNames: ["git"] }, popular: true }));
    expect(html).toContain("data-gallery-badges");
    expect(html).toContain("Easy");
    expect(html).toContain("No setup");
    expect(html).toContain("Popular");
  });
});