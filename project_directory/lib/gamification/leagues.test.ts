import { describe, expect, it } from "vitest";
import { createStarterLeagueStanding, getLeagueTierName, getLeagueWeekEnd, getLeagueZone, toLeagueStanding } from "./leagues";

describe("getLeagueTierName", () => {
  it("names tiers from Copper to Palladium and clamps out-of-range values", () => {
    expect(getLeagueTierName(1)).toBe("Copper League");
    expect(getLeagueTierName(4)).toBe("Gold League");
    expect(getLeagueTierName(7)).toBe("Palladium League");
    expect(getLeagueTierName(0)).toBe("Copper League");
    expect(getLeagueTierName(9)).toBe("Palladium League");
  });
});

describe("getLeagueWeekEnd", () => {
  it("ends the week on the next Monday at 00:00 UTC", () => {
    expect(getLeagueWeekEnd(new Date("2026-12-29T15:00:00Z"))).toBe("2027-01-04T00:00:00.000Z");
    expect(getLeagueWeekEnd(new Date("2027-01-03T23:59:00Z"))).toBe("2027-01-04T00:00:00.000Z");
    expect(getLeagueWeekEnd(new Date("2027-01-04T00:00:00Z"))).toBe("2027-01-11T00:00:00.000Z");
  });
});

describe("getLeagueZone", () => {
  it("matches the rollover: top 7 up, bottom 5 down", () => {
    expect(getLeagueZone(7, 30, 3)).toBe("promotion");
    expect(getLeagueZone(8, 30, 3)).toBe("safe");
    expect(getLeagueZone(25, 30, 3)).toBe("safe");
    expect(getLeagueZone(26, 30, 3)).toBe("demotion");
  });

  it("never demotes from Copper or promotes from Palladium", () => {
    expect(getLeagueZone(30, 30, 1)).toBe("safe");
    expect(getLeagueZone(1, 30, 7)).toBe("safe");
  });

  it("promotes before demoting in small groups", () => {
    expect(getLeagueZone(3, 8, 2)).toBe("promotion");
    expect(getLeagueZone(8, 8, 2)).toBe("demotion");
  });
});

describe("toLeagueStanding", () => {
  it("maps the database reply and names the tiers", () => {
    expect(
      toLeagueStanding({
        tier: 2,
        week_ends_at: "2027-01-04T00:00:00+00:00",
        weekly_xp: 35,
        is_opted_out: false,
        rank: 1,
        leaderboard: [{ rank: 1, display_name: "Grace Hopper", weekly_xp: 35, is_me: true }],
        last_week: { tier: 1, rank: 3, outcome: "promoted" },
      }),
    ).toEqual({
      tier: 2,
      tierName: "Bronze League",
      rank: 1,
      weeklyXp: 35,
      isOptedOut: false,
      weekEndsAt: "2027-01-04T00:00:00.000Z",
      leaderboard: [{ rank: 1, displayName: "Grace Hopper", weeklyXp: 35, isMe: true }],
      lastWeek: { tierName: "Copper League", rank: 3, outcome: "promoted" },
    });
  });

  it("starts guests and new learners in Copper, unplaced", () => {
    expect(createStarterLeagueStanding(new Date("2026-12-29T00:00:00Z"))).toMatchObject({ tier: 1, rank: null, leaderboard: [] });
  });
});
