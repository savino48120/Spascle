import { describe, expect, it } from "vitest";
import { getSafeRedirectPath } from "./redirect";

describe("getSafeRedirectPath", () => {
  it.each(["/journey", "/quests", "/profile", "/leagues", "/learn/python/basics/variables", "/reset-password", "/learn?tab=1"])("allows %s", (path) => {
    expect(getSafeRedirectPath(path)).toBe(path);
  });

  it.each([
    undefined,
    null,
    42,
    "",
    "journey",
    "https://evil.example/journey",
    "//evil.example",
    "/\\evil.example",
    "/journeyman",
    "/admin",
    "/learn/../admin",
  ])("falls back for %s", (path) => {
    expect(getSafeRedirectPath(path)).toBe("/journey");
  });

  it("uses the given fallback", () => {
    expect(getSafeRedirectPath("/admin", "/learn/python")).toBe("/learn/python");
  });
});
