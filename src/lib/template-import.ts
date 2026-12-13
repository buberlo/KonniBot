import { templateImportUrl } from "../../shared/template-effort.ts";
import { savedFromAny, type SavedTemplate } from "./gallery-library";
import { serverFetch } from "./relay-server";

const MAX_TEMPLATE_BYTES = 1_000_000;

function parseTemplate(text: string): SavedTemplate {
  const template = savedFromAny(JSON.parse(text));
  if (!template) throw new Error("Invalid template");
  return template;
}

export async function readTemplateFile(file: Blob): Promise<SavedTemplate> {
  if (file.size > MAX_TEMPLATE_BYTES) throw new Error("Template is too large");
  return parseTemplate(await file.text());
}

export async function readTemplateUrl(value: string): Promise<SavedTemplate> {
  const url = templateImportUrl(value);
  if (!url) throw new Error("Invalid template address");

  const response = await serverFetch(url, {
    credentials: "omit",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok || !response.body) throw new Error("Template download failed");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value: chunk } = await reader.read();
      if (done) return parseTemplate(text + decoder.decode());
      bytes += chunk.byteLength;
      if (bytes > MAX_TEMPLATE_BYTES) {
        await reader.cancel();
        throw new Error("Template is too large");
      }
      text += decoder.decode(chunk, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}
