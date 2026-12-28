import { describe, expect, it } from "vitest";
import { getDisplayedStreak, getLocalDate, getReachedStreakMilestone } from "./streaks";

describe("getLocalDate", () => {
  it("uses the learner's time zone", () => {
    const lateUtc = new Date("2026-03-01T23:30:00Z");
    expect(getLocalDate(lateUtc, "UTC")).toBe("2026-03-01");
    expect(getLocalDate(lateUtc, "Asia/Tokyo")).toBe("2026-03-02");
    expect(getLocalDate(lateUtc, "America/New_York")).toBe("2026-03-01");
  });

  it("falls back to UTC for an unknown zone", () => {
    expect(getLocalDate(new Date("2026-03-01T23:30:00Z"), "Not/AZone")).toBe("2026-03-01");
  });
});

describe("getDisplayedStreak", () => {
  const now = new Date("2026-03-10T12:00:00Z");

  it("shows nothing before the first counted day", () => {
    expect(getDisplayedStreak({ currentStreak: 0, lastActiveDate: null }, "UTC", now)).toEqual({ currentStreak: 0, hasStreakToday: false });
  });

  it("marks today as counted", () => {
    expect(getDisplayedStreak({ currentStreak: 5, lastActiveDate: "2026-03-10" }, "UTC", now)).toEqual({ currentStreak: 5, hasStreakToday: true });
  });

  it("keeps yesterday's streak alive without the today flag", () => {
    expect(getDisplayedStreak({ currentStreak: 5, lastActiveDate: "2026-03-09" }, "UTC", now)).toEqual({ currentStreak: 5, hasStreakToday: false });
  });

  it("shows 0 once a full day is missed", () => {
    expect(getDisplayedStreak({ currentStreak: 5, lastActiveDate: "2026-03-08" }, "UTC", now)).toEqual({ currentStreak: 0, hasStreakToday: false });
  });

  it("keeps the streak while freezes cover every missed day", () => {
    const missedTwoDays = { currentStreak: 9, lastActiveDate: "2026-03-07" };
    expect(getDisplayedStreak({ ...missedTwoDays, streakFreezes: 2 }, "UTC", now).currentStreak).toBe(9);
    expect(getDisplayedStreak({ ...missedTwoDays, streakFreezes: 1 }, "UTC", now).currentStreak).toBe(0);
  });

  it("works out 'yesterday' in the learner's zone, across month ends and DST", () => {
    const tokyoMorning = new Date("2026-03-31T22:00:00Z"); // 1 April, 07:00 in Tokyo
    expect(getDisplayedStreak({ currentStreak: 2, lastActiveDate: "2026-03-31" }, "Asia/Tokyo", tokyoMorning).currentStreak).toBe(2);
    const londonAfterDst = new Date("2026-03-30T07:00:00Z"); // Monday 08:00 BST, the day after the clocks change
    expect(getDisplayedStreak({ currentStreak: 3, lastActiveDate: "2026-03-29" }, "Europe/London", londonAfterDst).currentStreak).toBe(3);
  });
});

describe("getReachedStreakMilestone", () => {
  it("returns a milestone only when the streak was just extended to it", () => {
    expect(getReachedStreakMilestone(7, true)).toBe(7);
    expect(getReachedStreakMilestone(7, false)).toBeNull();
    expect(getReachedStreakMilestone(8, true)).toBeNull();
  });
});
