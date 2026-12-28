import { describe, expect, it } from "vitest";
import { listCourseCatalogueNodes } from "@/lib/course-catalogue";
import { roadmapNodeIdSchema } from "./progress";

describe("roadmapNodeIdSchema", () => {
  it("accepts every node id in the course", () => {
    for (const catalogueNode of listCourseCatalogueNodes()) expect(roadmapNodeIdSchema.safeParse(catalogueNode.id).success).toBe(true);
  });

  it.each([
    "",
    "lesson-only",
    "a/b/c/d",
    "Module/Lesson",
    "../etc/passwd",
    "a/b'; drop table x; --",
    `${"a".repeat(200)}/b`,
    42,
    null,
  ])("rejects %j", (candidateId) => {
    expect(roadmapNodeIdSchema.safeParse(candidateId).success).toBe(false);
  });
});
