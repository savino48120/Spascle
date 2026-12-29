import { describe, expect, it } from "vitest";
import { deleteAccountSchema, profileSettingsSchema } from "./profile";

const validSettings = { displayName: "  Ada  ", timeZone: "Africa/Accra", scientificContext: "chemistry" };

describe("profileSettingsSchema", () => {
  it("trims the name and reads an unticked checkbox as false", () => {
    expect(profileSettingsSchema.parse(validSettings)).toEqual({
      displayName: "Ada",
      timeZone: "Africa/Accra",
      scientificContext: "chemistry",
      isLeagueOptOut: false,
    });
  });

  it("reads a ticked checkbox as true", () => {
    expect(profileSettingsSchema.parse({ ...validSettings, isLeagueOptOut: "on" }).isLeagueOptOut).toBe(true);
  });

  it("rejects short names, unknown contexts and odd time zones", () => {
    expect(profileSettingsSchema.safeParse({ ...validSettings, displayName: "A" }).success).toBe(false);
    expect(profileSettingsSchema.safeParse({ ...validSettings, scientificContext: "astrology" }).success).toBe(false);
    expect(profileSettingsSchema.safeParse({ ...validSettings, timeZone: "Europe/London; drop" }).success).toBe(false);
    expect(profileSettingsSchema.safeParse({ ...validSettings, timeZone: "" }).success).toBe(false);
  });

  it("keeps links and email addresses out of display names (they show on leaderboards)", () => {
    for (const unsafeName of ["visit www.spam.example", "ada@example.test", "https://x.example", "buy cheap.com now"]) {
      expect(profileSettingsSchema.safeParse({ ...validSettings, displayName: unsafeName }).success).toBe(false);
    }
    expect(profileSettingsSchema.safeParse({ ...validSettings, displayName: "Dr. Ada Lovelace" }).success).toBe(true);
  });
});

describe("deleteAccountSchema", () => {
  it("needs the exact confirmation word", () => {
    expect(deleteAccountSchema.safeParse({ confirmation: "DELETE" }).success).toBe(true);
    expect(deleteAccountSchema.safeParse({ confirmation: "delete" }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({}).success).toBe(false);
  });
});
