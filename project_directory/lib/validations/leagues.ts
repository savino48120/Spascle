import { z } from "zod";

/** The jsonb returned by `get_my_league()`. */
export const myLeagueResponseSchema = z.object({
  tier: z.number().int().min(1).max(7),
  week_ends_at: z.string().max(40),
  weekly_xp: z.number().int().nonnegative(),
  is_opted_out: z.boolean(),
  rank: z.number().int().positive().nullable(),
  leaderboard: z
    .array(
      z.object({
        rank: z.number().int().positive(),
        display_name: z.string().max(40),
        weekly_xp: z.number().int().nonnegative(),
        is_me: z.boolean(),
      }),
    )
    .max(30),
  last_week: z
    .object({
      tier: z.number().int().min(1).max(7),
      rank: z.number().int().positive(),
      outcome: z.enum(["promoted", "stayed", "demoted"]),
    })
    .nullable(),
});

export type MyLeagueResponse = z.infer<typeof myLeagueResponseSchema>;
