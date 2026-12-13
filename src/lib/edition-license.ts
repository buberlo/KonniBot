export type PaidEdition = "pro" | "team";
export type EditionActivation = { edition: PaidEdition; verification: "format-only" };

/** Adapter for validating a key and returning the state that can be stored on this device. */
export interface EditionLicenseProvider {
  activate(key: string): Promise<EditionActivation | null>;
}

export const offlineEditionLicense: EditionLicenseProvider = {
  async activate(key) {
    const match = /^KONNI-(PRO|TEAM)(?:-[A-Z0-9]{4}){3}$/i.exec(key.trim());
    if (!match) return null;
    return { edition: match[1].toUpperCase() === "PRO" ? "pro" : "team", verification: "format-only" };
  },
};

const STORAGE_KEY = "konnibot.edition.v1";
type EditionStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function readEditionActivation(storage: EditionStorage): EditionActivation | null {
  try {
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) ?? "null");
    if (saved?.verification === "format-only" && (saved.edition === "pro" || saved.edition === "team")) {
      return { edition: saved.edition, verification: saved.verification };
    }
  } catch {
    return null;
  }
  return null;
}

export function saveEditionActivation(storage: EditionStorage, activation: EditionActivation | null): void {
  if (activation) storage.setItem(STORAGE_KEY, JSON.stringify(activation));
  else storage.removeItem(STORAGE_KEY);
}
