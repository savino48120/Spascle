import { Check } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { LessonContextProvider } from "@/components/learning/context/lesson-context";
import { LessonContextSelect } from "@/components/learning/context/lesson-context-select";
import { CodingExerciseWorkspace } from "@/components/learning/exercise/coding-exercise-workspace";
import { ExerciseVariantSwitch } from "@/components/learning/exercise/exercise-variant-switch";
import { RichText } from "@/components/learning/lesson/rich-text";
import { ExercisePlayer } from "@/components/learning/player/exercise-player";
import { playerAccountSlots } from "@/components/learning/player/player-account-slots";
import { findExerciseLocation } from "@/lib/course";
import { NODE_XP_REWARD, ROADMAP_NODE_ID } from "@/lib/gamification/roadmap";
import type { ScientificContextSlug } from "@/types/content";
import type { CodingExerciseVariant } from "@/types/lesson";

/** Reads the URL params inside the page's Suspense boundary and rejects lessons without an exercise. */
export async function ExerciseFromParams({
  params,
}: Pick<PageProps<"/learn/python/[moduleSlug]/[lessonSlug]/exercise">, "params">) {
  const { moduleSlug, lessonSlug } = await params;
  if (!findExerciseLocation(moduleSlug, lessonSlug)) notFound();
  return (
    <ExerciseView
      moduleSlug={moduleSlug}
      lessonSlug={lessonSlug}
      accountMenu={playerAccountSlots.accountMenu}
      accountPrompt={playerAccountSlots.accountPrompt}
    />
  );
}

/**
 * The rendered exercise in the lesson player. Cached so the lesson's
 * prefetched "Continue" link resolves it before the click; the account menu
 * and guest prompt are request-time slots passed through.
 */
async function ExerciseView({
  moduleSlug,
  lessonSlug,
  accountMenu,
  accountPrompt,
}: {
  moduleSlug: string;
  lessonSlug: string;
  accountMenu: ReactNode;
  accountPrompt: ReactNode;
}) {
  "use cache";

  const exerciseLocation = findExerciseLocation(moduleSlug, lessonSlug);
  if (!exerciseLocation) return null;
  const { courseModule, lesson, lessonHref, codingExercise, nextLesson } = exerciseLocation;
  const exerciseVariants = Object.entries(codingExercise.variants) as [ScientificContextSlug, CodingExerciseVariant][];
  const renderedVariants: Partial<Record<ScientificContextSlug, ReactNode>> = {};
  for (const [contextSlug, exerciseVariant] of exerciseVariants) {
    renderedVariants[contextSlug] = (
      <ExerciseVariantContent exerciseVariant={exerciseVariant} lessonTitle={lesson.title} lessonHref={lessonHref} />
    );
  }

  return (
    <LessonContextProvider
      key={`${moduleSlug}/${lessonSlug}/exercise`}
      availableContexts={exerciseVariants.map(([contextSlug]) => contextSlug)}
    >
      <ExercisePlayer
        nodeId={ROADMAP_NODE_ID.exercise(moduleSlug, lessonSlug)}
        moduleLabel={`Module ${courseModule.displayOrder} · Exercise`}
        exerciseTitle={lesson.title}
        xpReward={NODE_XP_REWARD.exercise}
        nextStep={nextLesson ? { href: nextLesson.href, title: nextLesson.title } : null}
        accountMenu={accountMenu}
        accountPrompt={accountPrompt}
      >
        <ExerciseVariantSwitch renderedVariants={renderedVariants} />
      </ExercisePlayer>
    </LessonContextProvider>
  );
}

/** One scientific context's version of the exercise: the problem on the left, the workspace on the right. */
function ExerciseVariantContent({
  exerciseVariant,
  lessonTitle,
  lessonHref,
}: {
  exerciseVariant: CodingExerciseVariant;
  lessonTitle: string;
  lessonHref: string;
}) {
  return (
    <div className="grid grid-cols-1 lg:h-full lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section
        aria-labelledby="problem-heading"
        className="flex flex-col gap-5 border-border bg-surface px-4 py-6 sm:px-6 lg:overflow-y-auto lg:border-r lg:px-10 lg:py-8"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-secondary-subtle px-3 py-1 text-caption font-bold text-secondary-emphasis">
            Challenge
          </span>
          <Link href={lessonHref} className="text-body-sm font-medium text-primary-emphasis underline-offset-2 hover:underline">
            Review the lesson: {lessonTitle}
          </Link>
        </div>
        <h2 id="problem-heading" className="text-h1 text-balance text-foreground">
          {exerciseVariant.title}
        </h2>
        {exerciseVariant.problem.map((paragraph) => (
          <p key={paragraph} className="text-body text-foreground-secondary">
            <RichText text={paragraph} />
          </p>
        ))}

        <div className="rounded-lg border border-border bg-surface-secondary p-4 sm:p-5">
          <h3 className="text-h4 text-foreground">Your program should</h3>
          <ul className="mt-3 flex flex-col gap-2">
            {exerciseVariant.requirements.map((requirement) => (
              <li key={requirement} className="flex items-start gap-3 text-body-sm text-foreground-secondary">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary-subtle text-primary-emphasis">
                  <Check aria-hidden className="size-3.5" />
                </span>
                <span>
                  <RichText text={requirement} />
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-label text-foreground">Expected output</h3>
          <pre className="overflow-x-auto rounded-md border border-border bg-surface-secondary px-4 py-3 font-mono text-code whitespace-pre-wrap text-foreground">
            {exerciseVariant.expectedOutput}
          </pre>
        </div>

        <LessonContextSelect scope="exercise" />
      </section>

      <section aria-label="Your solution" className="bg-surface-secondary px-4 py-6 sm:px-6 lg:overflow-y-auto lg:px-10 lg:py-8">
        <CodingExerciseWorkspace codingExercise={exerciseVariant} />
      </section>
    </div>
  );
}
