import { z } from "zod";

/** A roadmap node id, as built by `ROADMAP_NODE_ID` (matches the `course_nodes.id` check). */
export const roadmapNodeIdSchema = z
  .string()
  .max(200)
  .regex(/^[a-z0-9-]+(\/[a-z0-9-]+){1,2}$/);

export const nodeCompletionOptionsSchema = z
  .object({ isKnowledgeCheckFirstTry: z.boolean().optional() })
  .optional();

const awardFieldsSchema = z.object({
  xp_awarded: z.number().int().nonnegative(),
  previous_total_xp: z.number().int().nonnegative(),
  total_xp: z.number().int().nonnegative(),
  crystals: z.number().int().nonnegative(),
  current_streak: z.number().int().nonnegative(),
  is_streak_extended: z.boolean(),
});

/** The jsonb returned by the `complete_node` database function. */
export const completeNodeResponseSchema = z.union([
  awardFieldsSchema.extend({ status: z.enum(["completed", "already_completed"]) }),
  // A concurrent duplicate call: the row appeared between the check and the insert, so nothing was awarded.
  z.object({ status: z.literal("already_completed"), xp_awarded: z.literal(0) }).strict(),
  z.object({ status: z.enum(["unknown_node", "locked", "rate_limited"]) }).strict(),
]);

export type CompleteNodeResponse = z.infer<typeof completeNodeResponseSchema>;
