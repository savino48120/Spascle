import { BookOpen, PenLine } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonContextProvider } from "@/components/learning/context/lesson-context";
import { LessonBlocks } from "@/components/learning/lesson/lesson-blocks";
import { LessonPlayer, type RenderedLessonStage } from "@/components/learning/player/lesson-player";
import { playerAccountSlots } from "@/components/learning/player/player-account-slots";
import { PlayerTopBar } from "@/components/learning/player/player-top-bar";
import { PracticePanel } from "@/components/learning/player/practice-panel";
import { EmptyState } from "@/components/shared/empty-state";
import { UnderConstructionNotice } from "@/components/shared/under-construction-notice";
import { Button } from "@/components/ui/button";
import { getLessonContent } from "@/data/lessons";
import { PYTHON_COURSE } from "@/data/python-course";
import { LAB_SLUG, ROUTES } from "@/lib/constants/routes";
import { findLabLocation, findLessonLocation } from "@/lib/course";
import { NODE_XP_REWARD, ROADMAP_NODE_ID } from "@/lib/gamification/roadmap";
import { getLessonContexts } from "@/lib/lesson-content";
import { buildLessonStages, splitLessonIntoSteps } from "@/lib/lesson-steps";
import { LabView } from "./lab-view";

/**
 * Reads the URL params (inside the page's Suspense boundary), rejects slugs
 * that aren't in the course outline, then renders the cached lesson or lab.
 * A module without a lab shows the under-construction notice rather than a 404.
 */
export async function LessonFromParams({ params }: Pick<PageProps<"/learn/python/[moduleSlug]/[lessonSlug]">, "params">) {
  const { moduleSlug, lessonSlug } = await params;

  if (lessonSlug === LAB_SLUG) {
    if (findLabLocation(moduleSlug)) return <LabView moduleSlug={moduleSlug} accountMenu={playerAccountSlots.accountMenu} />;
    if (PYTHON_COURSE.modules.some((courseModule) => courseModule.slug === moduleSlug)) {
      return (
        <>
          <PlayerTopBar eyebrow="Lab" title="Module lab" accountMenu={playerAccountSlots.accountMenu} />
          <main id="main-content" className="flex-1 overflow-y-auto px-4 py-10 sm:px-6">
            <div className="mx-auto max-w-3xl">
              <UnderConstructionNotice headingLevel={1} />
            </div>
          </main>
        </>
      );
    }
    notFound();
  }

  if (!findLessonLocation(moduleSlug, lessonSlug)) notFound();
  return (
    <LessonView
      moduleSlug={moduleSlug}
      lessonSlug={lessonSlug}
      accountMenu={playerAccountSlots.accountMenu}
      accountPrompt={playerAccountSlots.accountPrompt}
    />
  );
}

/**
 * The rendered lesson for one module/lesson pair, split into player steps.
 * Cached so `<Link prefetch>` can resolve the whole lesson before the click;
 * the account menu and guest prompt are request-time slots passed through.
 */
async function LessonView({
  moduleSlug,
  lessonSlug,
  accountMenu,
  accountPrompt,
}: {
  moduleSlug: string;
  lessonSlug: string;
  accountMenu: React.ReactNode;
  accountPrompt: React.ReactNode;
}) {
  "use cache";

  const lessonLocation = findLessonLocation(moduleSlug, lessonSlug);
  if (!lessonLocation) return null;
  const { courseModule, lesson, nextLesson } = lessonLocation;
  const lessonContent = getLessonContent(moduleSlug, lessonSlug);
  const moduleLabel = `Module ${courseModule.displayOrder} · Lesson ${lesson.displayOrder}`;

  if (!lessonContent) {
    return (
      <>
        <PlayerTopBar eyebrow={moduleLabel} title={lesson.title} accountMenu={accountMenu} />
        <main id="main-content" className="flex-1 overflow-y-auto px-4 py-10 sm:px-6">
          <div className="mx-auto max-w-3xl">
            <EmptyState
              Icon={PenLine}
              title="This lesson is being written"
              description="Its explanations, examples and exercises are still going through review. Carry on with the other lessons in the meantime."
              actions={
                <Button asChild variant="secondary">
                  <Link href={ROUTES.journey}>
                    <BookOpen aria-hidden />
                    Back to your journey
                  </Link>
                </Button>
              }
            />
          </div>
        </main>
      </>
    );
  }

  const lessonStages = buildLessonStages(splitLessonIntoSteps(lessonContent.blocks), lessonContent.checkpoints);
  const renderedStages = lessonStages.map((lessonStage): RenderedLessonStage => {
    if (lessonStage.kind === "checkpoint") return { kind: "checkpoint", question: lessonStage.checkpoint.question };
    const { step } = lessonStage;
    return {
      kind: "step",
      title: step.title,
      content: <LessonBlocks blocks={step.blocks} hasTryItButtons={false} />,
      practicePanel: <PracticePanel practice={step.practice} stepTitle={step.title} />,
    };
  });

  return (
    <LessonContextProvider key={`${moduleSlug}/${lessonSlug}`} availableContexts={getLessonContexts(lessonContent)}>
      <LessonPlayer
        nodeId={ROADMAP_NODE_ID.lesson(moduleSlug, lessonSlug)}
        moduleLabel={moduleLabel}
        lessonTitle={lesson.title}
        learningObjectives={lessonContent.learningObjectives}
        stages={renderedStages}
        quizQuestions={lessonContent.exercises}
        xpReward={NODE_XP_REWARD.lesson}
        nextStep={nextLesson ? { href: nextLesson.href, title: nextLesson.title } : null}
        accountMenu={accountMenu}
        accountPrompt={accountPrompt}
      />
    </LessonContextProvider>
  );
}
