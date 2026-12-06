import { describe, expect, it } from "vitest";
import { konniBlink, konniFace, konniMouthOpen, konniPoseForState } from "./konni-poses";

describe("KonniBot head frames", () => {
  it("maps bot states onto the poses that should show", () => {
    expect(konniPoseForState("idle")).toBe("neutral");
    expect(konniPoseForState(undefined)).toBe("neutral");
    expect(konniPoseForState("thinking")).toBe("thinking");
    expect(konniPoseForState("working")).toBe("thinking");
    expect(konniPoseForState("success")).toBe("happy");
    expect(konniPoseForState("error")).toBe("surprised");
    expect(konniPoseForState("surprised")).toBe("surprised");
    expect(konniPoseForState("onboarding")).toBe("happy_formal");
    expect(konniPoseForState("cool")).toBe("cool");
    expect(konniPoseForState("funny")).toBe("neutral");
  });

  it("blinks for 120ms on a 3–6s gap and sometimes blinks twice", () => {
    const blinks: number[] = [];
    let open = false;
    for (let t = 0; t < 30_000; t += 40) {
      const on = konniBlink(t, "neutral");
      if (on && !open) blinks.push(t);
      open = on;
    }
    expect(blinks.length).toBeGreaterThanOrEqual(4);
    expect(blinks.length).toBeLessThanOrEqual(12);
    const gaps = blinks.slice(1).map((time, index) => time - blinks[index]!);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(120);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(6000);
    expect(konniBlink(0, "cool")).toBe(false);
  });

  it("flaps the mouth while talking and holds still when motion is reduced", () => {
    const open = Array.from({ length: 20 }, (_, index) => konniMouthOpen(index * 140));
    expect(open.some(Boolean)).toBe(true);
    expect(open.every(Boolean)).toBe(false);
    expect(konniFace(0, "neutral", true, true)).toBe("eyes_open__mouth_closed");
    const talking = konniFace(0, "thinking", true, false);
    expect(["eyes_open__mouth_open", "eyes_open__mouth_closed", "eyes_closed__mouth_open", "eyes_closed__mouth_closed"]).toContain(talking);
  });
});
