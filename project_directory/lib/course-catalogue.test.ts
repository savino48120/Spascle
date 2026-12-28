import { describe, expect, it } from "vitest";
import { buildCourseCatalogueSql, listCourseCatalogueNodes } from "./course-catalogue";

describe("listCourseCatalogueNodes", () => {
  const catalogueNodes = listCourseCatalogueNodes();

  it("lists nodes in roadmap order with unique ids", () => {
    expect(catalogueNodes.map((catalogueNode) => catalogueNode.position)).toEqual(catalogueNodes.map((_, index) => index));
    expect(new Set(catalogueNodes.map((catalogueNode) => catalogueNode.id)).size).toBe(catalogueNodes.length);
  });

  it("starts with the first lesson and puts each exercise right after its lesson", () => {
    expect(catalogueNodes[0]).toEqual(
      expect.objectContaining({ id: "introduction-to-python/introduction-to-programming", nodeType: "lesson", isPublished: true }),
    );
    catalogueNodes.forEach((catalogueNode, index) => {
      if (catalogueNode.nodeType === "exercise") expect(`${catalogueNodes[index - 1].id}/exercise`).toBe(catalogueNode.id);
    });
  });

  it("uses ids the database accepts", () => {
    for (const catalogueNode of catalogueNodes) expect(catalogueNode.id).toMatch(/^[a-z0-9-]+(\/[a-z0-9-]+){1,2}$/);
  });

  it("keeps unwritten labs unpublished", () => {
    const labNodes = catalogueNodes.filter((catalogueNode) => catalogueNode.nodeType === "lab");
    expect(labNodes.length).toBeGreaterThan(0);
    expect(labNodes.every((labNode) => !labNode.isPublished)).toBe(true);
  });
});

describe("course_nodes seed", () => {
  // Fails when the outline changes and the seed wasn't regenerated: run `npm run db:catalogue`.
  it("matches the course outline", async () => {
    await expect(buildCourseCatalogueSql()).toMatchFileSnapshot("../supabase/seeds/course_nodes.sql");
  });
});
