import { createPortal } from "react-dom";
import { useModalDialog } from "@/hooks/use-modal-dialog";
import { useId, useMemo, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import { copyText } from "@/lib/copy-text";
import { Select } from "../Select";
import { HARNESS_TARGETS, changedLines, exportConflicts, exportPack, exportTemplate, type ExportFile, type HarnessTarget, type HarnessTemplate } from "../../../shared/template-harness-export.ts";

export function harnessFromDetail(detail: { id: string; title: string; purpose: string; systemPrompt: string; workflow: string; inputs: string[]; outputs: string[]; security: string; tools: readonly { name: string; why: string }[] }): HarnessTemplate {
  return { id: detail.id, title: detail.title, purpose: detail.purpose, systemPrompt: detail.systemPrompt, workflow: detail.workflow, inputs: detail.inputs, outputs: detail.outputs, security: detail.security, tools: detail.tools.map((tool) => ({ name: tool.name, why: tool.why })) };
}

type DirectoryHandle = {
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<DirectoryHandle>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<{ getFile(): Promise<{ text(): Promise<string> }>; createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }> }>;
};

async function readTree(root: DirectoryHandle, path: string): Promise<string | null> {
  const parts = path.split("/").filter(Boolean);
  const file = parts.pop();
  if (!file) return null;
  let dir = root;
  try {
    for (const part of parts) dir = await dir.getDirectoryHandle(part);
    const handle = await dir.getFileHandle(file);
    return await (await handle.getFile()).text();
  } catch {
    return null;
  }
}

async function writeTree(root: DirectoryHandle, path: string, contents: string): Promise<void> {
  const parts = path.split("/").filter(Boolean);
  const file = parts.pop();
  if (!file) return;
  let dir = root;
  for (const part of parts) dir = await dir.getDirectoryHandle(part, { create: true });
  const handle = await dir.getFileHandle(file, { create: true });
  const writable = await handle.createWritable();
  await writable.write(contents);
  await writable.close();
}

function bundle(files: readonly ExportFile[]): string {
  return files.map((file) => `# ${file.path}\n\n${file.contents}`).join("\n");
}

/** Copy, save, or install the generated files. Install uses the browser's folder picker and confirms a replacement. */
export function HarnessExport({ templates, onClose }: { templates: readonly HarnessTemplate[]; onClose: () => void }) {
  const dialogRef = useRef<HTMLElement>(null);
  const titleId = useId();
  useModalDialog(dialogRef, onClose);
  const [target, setTarget] = useState<HarnessTarget>("claude");
  const [note, setNote] = useState("");
  const [conflicts, setConflicts] = useState<{ path: string; before: string; after: string }[]>([]);
  const [folder, setFolder] = useState<DirectoryHandle | null>(null);
  const rendered = useMemo(() => templates.length > 1 ? exportPack(templates, target) : exportTemplate(templates[0]!, target), [templates, target]);
  const save = () => {
    for (const file of rendered.files) {
      const url = URL.createObjectURL(new Blob([file.contents], { type: "text/plain" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = file.path.split("/").pop() || "template.md";
      link.click();
      URL.revokeObjectURL(url);
    }
    setNote(t("provider.saved"));
  };
  const install = async (overwrite: boolean) => {
    const picker = (window as Window & { showDirectoryPicker?: () => Promise<DirectoryHandle> }).showDirectoryPicker;
    const root = folder ?? (picker ? await picker().catch(() => null) : null);
    if (!root) { setNote(t("provider.unavailable")); return; }
    setFolder(root);
    const existing = new Map<string, string>();
    for (const file of rendered.files) {
      const text = await readTree(root, file.path);
      if (text !== null) existing.set(file.path, text);
    }
    const next = exportConflicts(existing, rendered.files);
    if (next.length && !overwrite) { setConflicts(next); return; }
    for (const file of rendered.files) await writeTree(root, file.path, file.contents);
    setConflicts([]);
    setNote(t("provider.installed"));
  };
  return createPortal(
    <div className="ui-scrim fixed inset-0 z-[90] flex items-center justify-center p-4">
      <section ref={dialogRef} tabIndex={-1} data-harness-export="" role="dialog" aria-modal="true" aria-labelledby={titleId} className="ui-modal max-h-full w-full max-w-[540px] space-y-3 overflow-y-auto p-5 text-ink shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h3 id={titleId} className="text-[15px] font-semibold text-ink">{t("provider.exportTitle")}</h3>
          <button type="button" className="ui-button" onClick={onClose}>{t("provider.cancel")}</button>
        </div>
        <label className="text-[13px] text-ink-secondary">{t("provider.target")}
          <Select size="sm" className="ml-2 w-auto" value={target} aria-label={t("provider.target")} onChange={(event) => { setTarget(event.target.value as HarnessTarget); setConflicts([]); }}>
            {HARNESS_TARGETS.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
        </label>
        <div>
          <h4 className="text-[13px] font-medium text-ink">{t("provider.files")}</h4>
          <ul className="mt-1 space-y-1">
            {rendered.files.map((file) => <li key={file.path} className="font-mono text-[12px] text-ink-secondary">{file.path}</li>)}
          </ul>
        </div>
        <div>
          <h4 className="text-[13px] font-medium text-ink">{t("provider.tools")}</h4>
          <ul className="mt-1 space-y-1">
            {rendered.tools.map((tool) => <li key={tool.name} className="text-[12px] text-ink-secondary"><span className={tool.status === "unsupported" ? "text-danger" : "text-ink-tertiary"}>{tool.status === "unsupported" ? t("provider.unsupported") : t("provider.listed")}: </span>{tool.name}</li>)}
          </ul>
        </div>
        {conflicts.length > 0 && <div data-harness-diff="">
          <p className="text-[13px] text-ink">{t("provider.overwrite")}</p>
          <ul className="mt-1 space-y-2">
            {conflicts.map((item) => <li key={item.path}><p className="font-mono text-[12px] text-ink">{item.path}</p><pre className="mt-1 whitespace-pre-wrap font-mono text-[12px] text-ink-secondary">{changedLines(item.before, item.after).join("\n")}</pre></li>)}
          </ul>
          <button type="button" className="ui-button mt-2" onClick={() => void install(true)}>{t("provider.overwriteGo")}</button>
        </div>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="ui-button" onClick={() => { void copyText(bundle(rendered.files)).then(() => setNote(t("provider.copied"))); }}>{t("provider.copy")}</button>
          <button type="button" className="ui-button" onClick={save}>{t("provider.save")}</button>
          <button type="button" className="ui-button ui-button-primary" onClick={() => void install(false)}>{t("provider.install")}</button>
        </div>
        {note && <p role="status" className="text-[13px] text-ink-secondary">{note}</p>}
      </section>
    </div>,
    document.body,
  );
}
