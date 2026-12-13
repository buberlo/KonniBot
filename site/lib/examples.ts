import type { ExampleRecord } from "./types";

export interface ExampleCard {
  title: string;
  label: string;
  kind: string;
  prompt: string;
  output: string;
  sourceUrl?: string;
}

function fence(body: string, label: string): string {
  const match = new RegExp(`${label}:[\\s\\S]*?\`\`\`[a-z]*\\n([\\s\\S]*?)\`\`\``, "i").exec(body);
  return match?.[1]?.trim() ?? "";
}

export function exampleCards(examples: readonly ExampleRecord[]): ExampleCard[] {
  return examples.slice(0, 3).flatMap((example) => {
    const prompt = fence(example.body, "Prompt");
    const output = fence(example.body, "Expected result");
    if (!prompt && !output) return [];
    return [{
      title: example.title.replace(/^###\s*/, "").trim(),
      label: example.label,
      kind: example.kind,
      prompt,
      output,
      ...(example.sourceUrl ? { sourceUrl: example.sourceUrl } : {}),
    }];
  });
}
