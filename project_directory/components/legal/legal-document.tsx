import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { LEGAL } from "@/lib/constants/legal";
import { cn } from "@/lib/utils";

export interface LegalSectionLink {
  id: string;
  title: string;
}

interface LegalDocumentProps {
  title: string;
  /** One or two sentences under the title: what the document is, in plain words. */
  summary: ReactNode;
  /** Section ids and titles for the "On this page" list, in order. */
  sections: readonly LegalSectionLink[];
  children: ReactNode;
}

/**
 * Page shell for the privacy policy and terms: title, last-updated date, an
 * "On this page" list (sticky beside the text on large screens) and the
 * numbered sections. Server Component; plain HTML so it reads well in print
 * and to screen readers.
 */
export function LegalDocument({ title, summary, sections, children }: LegalDocumentProps) {
  return (
    <Container className="py-12 sm:py-16">
      <header className="flex max-w-3xl flex-col gap-3 border-b border-divider pb-8">
        <h1 className="text-h1 text-foreground">{title}</h1>
        <p className="text-body-sm text-foreground-muted">Last updated: {LEGAL.lastUpdated}</p>
        <div className="text-body text-foreground-secondary">{summary}</div>
      </header>

      <div className="grid gap-10 pt-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 text-caption font-semibold tracking-wide text-foreground-muted uppercase">On this page</p>
          <ol className="flex flex-col gap-2 text-body-sm">
            {sections.map((section, sectionIndex) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="text-foreground-secondary hover:text-primary-emphasis hover:underline">
                  {sectionIndex + 1}. {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="flex max-w-3xl flex-col gap-10">{children}</div>
      </div>
    </Container>
  );
}

/** One numbered section of a legal document. `id` must match its entry in `sections`. */
export function LegalSection({ id, number, title, children }: { id: string; number: number; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="flex scroll-mt-24 flex-col gap-4">
      <h2 id={`${id}-heading`} className="text-h3 text-foreground">
        {number}. {title}
      </h2>
      <div className="flex flex-col gap-4 text-body text-foreground-secondary [&_strong]:font-semibold [&_strong]:text-foreground">
        {children}
      </div>
    </section>
  );
}

/** Bulleted list styled for legal text. */
export function LegalList({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cn("flex list-disc flex-col gap-2 pl-6 marker:text-foreground-muted", className)}>{children}</ul>;
}

/** Inline link to the contact email. */
export function LegalContactLink() {
  return (
    <a href={`mailto:${LEGAL.contactEmail}`} className="font-medium text-primary-emphasis underline underline-offset-2">
      {LEGAL.contactEmail}
    </a>
  );
}
