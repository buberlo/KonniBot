export function workflowSteps(workflow: string): string[] {
  return workflow
    .split("\n")
    .map((line) => line.replace(/^\s*\d+[.)]\s*/, "").replace(/^[-*]\s*/, "").trim())
    .filter((line) => line.length > 0)
    .slice(0, 8);
}
