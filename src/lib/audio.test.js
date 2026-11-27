import { describe, it, expect } from "vitest";
import {
  SOUND_PROFILES,
  getSoundProfile,
  playAlertSound,
  playFocusEnd,
  playBreakEnd,
  playStart,
  playPause,
} from "./audio.js";

describe("audio helper and sound profiles", () => {
  it("includes all expected sound profiles", () => {
    const ids = SOUND_PROFILES.map((p) => p.id);
    expect(ids).toContain("chime");
    expect(ids).toContain("bell");
    expect(ids).toContain("marimba");
    expect(ids).toContain("digital");
    expect(ids).toContain("gong");
    expect(ids).toContain("mute");
  });

  it("falls back to default chime if unknown profile is provided", () => {
    const profile = getSoundProfile("unknown-profile");
    expect(profile.id).toBe("chime");
  });

  it("does not throw when triggering sounds without AudioContext in test env", () => {
    expect(() => playAlertSound("bell", false)).not.toThrow();
    expect(() => playAlertSound("mute", false)).not.toThrow();
    expect(() => playFocusEnd("marimba")).not.toThrow();
    expect(() => playBreakEnd("digital")).not.toThrow();
    expect(() => playStart()).not.toThrow();
    expect(() => playPause()).not.toThrow();
  });
});
