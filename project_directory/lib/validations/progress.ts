import { z } from "zod";

/** A roadmap node id, as built by `ROADMAP_NODE_ID` (matches the `course_nodes.id` check). */
export const roadmapNodeIdSchema = z
  .string()
  .max(200)
  .regex(/^[a-z0-9-]+(\/[a-z0-9-]+){1,2}$/);
