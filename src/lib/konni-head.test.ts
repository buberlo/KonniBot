import { describe, expect, it } from "vitest";
import { KONNI_HEADS, konniHeadForBot, konniHeadSrc } from "./konni-head";

describe("head assignment", () => {
  it("gives the helper the cream avatar and every other bot a stable variant", () => {
    expect(konniHeadSrc({ defaultBot: true, shape: "squircle", px: 48 })).toContain("default_avatar_squircle_128");
    expect(konniHeadSrc({ defaultBot: true, shape: "round", px: 96 })).toContain("default_avatar_round_512");
    const first = konniHeadForBot("scout");
    expect(KONNI_HEADS).toContain(first);
    expect(konniHeadForBot("scout")).toBe(first);
    expect(konniHeadSrc({ id: "ada", shape: "round", px: 32 })).toContain("/round/avatar_");
    expect(konniHeadSrc({ id: "ada", shape: "round", px: 32, chosen: "/konnibot/avatars/squircle/avatar_cool_A_sky_512.webp" })).toBe("/konnibot/avatars/round/avatar_cool_A_sky_128.webp");
  });
});
