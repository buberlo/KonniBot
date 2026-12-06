import { describe, expect, it } from "vitest";
import { estimateRun, nextResultIndex, packFromFavourites, templateImportUrl } from "./template-effort.ts";

describe("template effort and library helpers", () => {
  it("estimates a short local run as free and a careful one as metered", () => {
    expect(estimateRun({ risk: "low", toolCount: 0, workflow: "1. Write the note." })).toEqual({ minutes: 6, cost: "none" });
    expect(estimateRun({ risk: "high", toolCount: 2, workflow: "1. Open it.\n2. Check it." }).cost).toBe("metered");
    expect(estimateRun({ risk: "low", toolCount: 1, workflow: "1. Draft." }).cost).toBe("low");
  });

  it("builds a pack from two favourites and refuses one", () => {
    expect(packFromFavourites(["a", "a", "b"])).toEqual({ slug: "favourites", title: "Favourites", templateIds: ["a", "b"] });
    expect(packFromFavourites(["only"])).toBeNull();
  });

  it("accepts an https template address", () => {
    expect(templateImportUrl(" https://example.com/brief.konnibot-template.json ")).toBe("https://example.com/brief.konnibot-template.json");
    expect(templateImportUrl("http://example.com/a.json")).toBeNull();
    expect(templateImportUrl("not a url")).toBeNull();
  });

  it("moves through a result list with the arrows, Home and End", () => {
    expect(nextResultIndex(4, 1, "ArrowDown")).toBe(2);
    expect(nextResultIndex(4, 0, "ArrowUp")).toBeNull();
    expect(nextResultIndex(4, 2, "Home")).toBe(0);
    expect(nextResultIndex(4, 0, "End")).toBe(3);
    expect(nextResultIndex(4, -1, "ArrowDown")).toBeNull();
  });
});
