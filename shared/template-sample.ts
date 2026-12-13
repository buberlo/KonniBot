import type { GalleryDetail } from "./template-gallery.ts";

/** A first template that finishes on this computer, with no model and no API key. */
export const SAMPLE_TEMPLATE_ID = "konni-welcome-brief";

export function sampleTemplate(): GalleryDetail {
  return {
    id: SAMPLE_TEMPLATE_ID,
    version: "1.0.0",
    title: "Welcome brief",
    domain: "personal-lifestyle",
    category: "first-run",
    tags: ["sample", "offline"],
    risk: "low",
    updated: "2026-12-06",
    purpose: "Write a short brief from one sentence, on this computer, with no sign-in.",
    whenToUse: "The first run, before an AI is connected.",
    workflow: "1. Read the sentence.\n2. Write a three-part brief.\n3. Stop. Do not call a tool.",
    toolNames: [],
    targets: ["konnibot"],
    quality: 1,
    exampleLead: "A first week with KonniBot",
    screenshot: "sample",
    inputs: ["topic"],
    outputs: ["brief"],
    toolStack: "",
    systemPrompt: "Write a short brief from the person's sentence. Do not use tools.",
    definitionOfDone: "A brief with a line, three steps, and when to sign in.",
    security: "This sample stays on this computer. It does not send the sentence anywhere.",
    pitfalls: "It is a sample, not a live model.",
    examples: [{ title: "First week", label: "sample", kind: "synthetic", body: "A first week with KonniBot" }],
    tools: [],
    recommendedMcpIds: [],
    sourcePath: "built-in",
  };
}

export function runSample(prompt: string): { title: string; summary: string } {
  const topic = prompt.replace(/\s+/g, " ").trim().slice(0, 180) || "a first week with KonniBot";
  return {
    title: "Welcome brief",
    summary: [
      `Brief: ${topic}`,
      "1. Say the outcome in one line.",
      "2. List three steps you can do this week.",
      "3. Sign in to Claude, ChatGPT, or OpenCode when you want a bot to run a real template.",
    ].join("\n"),
  };
}
