import { PYTHON_COURSE } from "@/data/python-course";
import { getExerciseLessonKeys, getPublishedLabModuleSlugs, getPublishedLessonKeys } from "@/lib/course";
import { buildRoadmapSections } from "@/lib/gamification/roadmap";
import type { Course } from "@/types/content";
import type { RoadmapNodeType } from "@/types/gamification";

/** One row of the `course_nodes` table. */
export interface CourseCatalogueNode {
  id: string;
  courseSlug: string;
  moduleSlug: string;
  nodeType: RoadmapNodeType;
  /** Order on the roadmap, from 0. */
  position: number;
  isPublished: boolean;
}

/**
 * Lists every roadmap node of a course in order, as the database stores them.
 * It reuses the Journey's roadmap builder, so the server's idea of "the next
 * step" always matches what the learner sees.
 *
 * @param course - Course outline; defaults to the Python course.
 * @returns The nodes in roadmap order.
 */
export function listCourseCatalogueNodes(course: Course = PYTHON_COURSE): CourseCatalogueNode[] {
  const sections = buildRoadmapSections(course, {
    completedNodeIds: new Set(),
    publishedLessonKeys: new Set(getPublishedLessonKeys()),
    exerciseLessonKeys: new Set(getExerciseLessonKeys()),
    publishedLabModuleSlugs: new Set(getPublishedLabModuleSlugs()),
  });

  return sections
    .flatMap((section) => section.nodes.map((roadmapNode) => ({ roadmapNode, moduleSlug: section.moduleSlug })))
    .map(({ roadmapNode, moduleSlug }, position) => ({
      id: roadmapNode.id,
      courseSlug: course.slug,
      moduleSlug,
      nodeType: roadmapNode.type,
      position,
      isPublished: roadmapNode.state !== "coming-soon",
    }));
}

function toSqlText(text: string) {
  return `'${text.replaceAll("'", "''")}'`;
}

/**
 * Builds the idempotent SQL that syncs `course_nodes` with the course outline:
 * upserts every node, and unpublishes nodes that were removed from the outline
 * (they are kept so existing progress rows stay valid).
 *
 * @param course - Course outline; defaults to the Python course.
 * @returns The contents of `supabase/seeds/course_nodes.sql`.
 */
export function buildCourseCatalogueSql(course: Course = PYTHON_COURSE): string {
  const catalogueNodes = listCourseCatalogueNodes(course);
  const valueRows = catalogueNodes.map(
    (catalogueNode) =>
      `  (${[
        toSqlText(catalogueNode.id),
        toSqlText(catalogueNode.courseSlug),
        toSqlText(catalogueNode.moduleSlug),
        toSqlText(catalogueNode.nodeType),
        catalogueNode.position,
        catalogueNode.isPublished,
      ].join(", ")})`,
  );

  return [
    "-- Generated from data/python-course.ts by lib/course-catalogue.test.ts. Do not edit by hand:",
    "-- run `npm run db:catalogue` after changing the course outline, lessons, exercises or labs.",
    "",
    "insert into public.course_nodes (id, course_slug, module_slug, node_type, position, is_published)",
    "values",
    `${valueRows.join(",\n")}`,
    "on conflict (id) do update set",
    "  course_slug = excluded.course_slug,",
    "  module_slug = excluded.module_slug,",
    "  node_type = excluded.node_type,",
    "  position = excluded.position,",
    "  is_published = excluded.is_published,",
    "  updated_at = now()",
    "where (course_nodes.course_slug, course_nodes.module_slug, course_nodes.node_type, course_nodes.position, course_nodes.is_published)",
    "  is distinct from (excluded.course_slug, excluded.module_slug, excluded.node_type, excluded.position, excluded.is_published);",
    "",
    "update public.course_nodes",
    "set is_published = false, updated_at = now()",
    `where course_slug = ${toSqlText(course.slug)}`,
    "  and is_published",
    `  and id not in (${catalogueNodes.map((catalogueNode) => toSqlText(catalogueNode.id)).join(", ")});`,
    "",
  ].join("\n");
}
