import { SkipLink } from "@/components/layout/skip-link";

/**
 * Full-screen lesson player shell (decision D10): no site header or course
 * sidebar. Each lesson, exercise and lab page renders its own `PlayerTopBar`.
 */
export default function LessonPlayerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipLink />
      <div className="flex h-dvh flex-col bg-background">{children}</div>
    </>
  );
}
