import { describe, expect, it } from "vitest";
import { offlineEditionLicense, readEditionActivation, saveEditionActivation } from "./edition-license";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

describe("offline edition activation", () => {
  it.each([["pro", "  konni-pro-1234-abcd-56xy  "], ["team", "KONNI-TEAM-1234-ABCD-56XY"]])("recognizes %s keys", async (edition, key) => {
    expect(await offlineEditionLicense.activate(key)).toEqual({ edition, verification: "format-only" });
  });

  it.each(["", "KONNI-CORE-1234-ABCD-56XY", "KONNI-PRO-1234-ABCD", "KONNI-PRO-1234-ABCD-56X!", "prefix KONNI-PRO-1234-ABCD-56XY"])("rejects malformed keys", async (key) => {
    expect(await offlineEditionLicense.activate(key)).toBeNull();
  });

  it("persists only the validated state and lets the user clear it", async () => {
    const storage = memoryStorage();
    const activation = await offlineEditionLicense.activate("KONNI-PRO-1234-ABCD-56XY");
    saveEditionActivation(storage, activation);
    expect(readEditionActivation(storage)).toEqual(activation);
    expect([...storage.values.values()]).toEqual(['{"edition":"pro","verification":"format-only"}']);
    saveEditionActivation(storage, null);
    expect(readEditionActivation(storage)).toBeNull();
  });

  it.each(["not-json", '{"edition":"enterprise","verification":"format-only"}', '{"edition":"team","verification":"paid"}'])("ignores unsupported stored state", (value) => {
    const storage = memoryStorage();
    storage.setItem("konnibot.edition.v1", value);
    expect(readEditionActivation(storage)).toBeNull();
  });
});
