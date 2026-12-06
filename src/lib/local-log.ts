const KEY = "konnibot.crash-log";
const MAX = 20;

export interface CrashNote {
  at: string;
  message: string;
}

export function rememberCrash(message: string, at = new Date().toISOString(), read = readNotes, write = writeNotes): CrashNote[] {
  const note = { at, message: message.replace(/\s+/g, " ").trim().slice(0, 300) || "error" };
  const next = [note, ...read().filter((item) => item.at !== note.at || item.message !== note.message)].slice(0, MAX);
  write(next);
  return next;
}

export function readCrashes(): CrashNote[] {
  return readNotes();
}

export function crashLogText(notes: readonly CrashNote[]): string {
  return notes.map((note) => `${note.at} ${note.message}`).join("\n");
}

export function installCrashLog(): () => void {
  const onError = (event: ErrorEvent) => rememberCrash(event.message || "Window error");
  const onRejection = () => rememberCrash("Unhandled promise rejection");
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
  };
}

function readNotes(): CrashNote[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CrashNote[];
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.message === "string" && typeof item.at === "string") : [];
  } catch {
    return [];
  }
}

function writeNotes(notes: CrashNote[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch { /* a private window can refuse storage */ }
}
