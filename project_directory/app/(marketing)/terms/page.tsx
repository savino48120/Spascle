import type { Metadata } from "next";
import Link from "next/link";
import { LegalContactLink, LegalDocument, LegalList, LegalSection } from "@/components/legal/legal-document";
import { LEGAL } from "@/lib/constants/legal";
import { ROUTES } from "@/lib/constants/routes";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The rules for using SPASCLE: accounts, fair play, content, and our responsibilities to you.",
  alternates: { canonical: ROUTES.terms },
};

const SECTIONS = [
  { id: "agreement", title: "About these terms" },
  { id: "eligibility", title: "Who can use SPASCLE" },
  { id: "accounts", title: "Your account" },
  { id: "acceptable-use", title: "Fair play and acceptable use" },
  { id: "rewards", title: "XP, crystals and streaks" },
  { id: "content", title: "Our content and your code" },
  { id: "third-parties", title: "Other services" },
  { id: "availability", title: "Changes and availability" },
  { id: "ending", title: "Ending your use" },
  { id: "disclaimers", title: "Disclaimers" },
  { id: "liability", title: "Limits on our liability" },
  { id: "law", title: "Governing law and disputes" },
  { id: "changes", title: "Changes to these terms" },
  { id: "contact", title: "Contact" },
] as const;

const linkClassName = "text-primary-emphasis underline underline-offset-2";

/** Terms of service (also linked from Google's sign-in consent screen). */
export default function TermsOfServicePage() {
  return (
    <LegalDocument
      title="Terms of service"
      summary={
        <p>
          The short version: SPASCLE is free. Learn, be kind, don&apos;t cheat or attack the service. The lessons are ours, and
          the code you write is yours.
        </p>
      }
      sections={SECTIONS}
    >
      <LegalSection id="agreement" number={1} title="About these terms">
        <p>
          These terms are an agreement between you and {LEGAL.operatorName} (&quot;we&quot;, &quot;us&quot;) for using the
          website at spascle.vercel.app and its lessons, exercises and features (&quot;SPASCLE&quot;). By using SPASCLE or
          creating an account, you accept them. Our{" "}
          <Link href={ROUTES.privacy} className={linkClassName}>
            privacy policy
          </Link>{" "}
          explains how we handle your personal data.
        </p>
        <p>
          Nothing in these terms takes away rights you have as a consumer under the law of the country where you live.
        </p>
      </LegalSection>

      <LegalSection id="eligibility" number={2} title="Who can use SPASCLE">
        <p>
          Anyone can use the lessons without an account. To create an account you must be at least {LEGAL.minimumAge}, and if
          you are under the age of digital consent where you live (up to 16 in some countries), you need a parent or
          guardian&apos;s permission.
        </p>
      </LegalSection>

      <LegalSection id="accounts" number={3} title="Your account">
        <LegalList>
          <li>Give accurate details, and keep your password (or your Google or GitHub login) secure.</li>
          <li>An account is for one person. Don&apos;t share it or create accounts for others without their permission.</li>
          <li>
            Choose a display name that isn&apos;t offensive, misleading or someone else&apos;s identity. We may change a display
            name that breaks this rule.
          </li>
          <li>
            Tell us at <LegalContactLink /> if you think someone else has used your account.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection id="acceptable-use" number={4} title="Fair play and acceptable use">
        <p>Please don&apos;t:</p>
        <LegalList>
          <li>use scripts, bots or tampered requests to complete steps, earn XP or climb leaderboards;</li>
          <li>try to access other people&apos;s accounts or data, or get around security, rate limits or access controls;</li>
          <li>overload, disrupt or probe the service for weaknesses (if you find a security issue, please tell us privately);</li>
          <li>copy or scrape the lessons in bulk, or republish them as your own;</li>
          <li>use SPASCLE to break the law, harass anyone, or spread harmful code.</li>
        </LegalList>
      </LegalSection>

      <LegalSection id="rewards" number={5} title="XP, crystals and streaks">
        <p>
          XP, levels, crystals, streaks and badges are there to make learning fun. They have no money value, can&apos;t be bought,
          sold or transferred, and aren&apos;t property. We may adjust the rules, correct mistakes, or remove rewards earned by
          cheating or by exploiting a bug.
        </p>
      </LegalSection>

      <LegalSection id="content" number={6} title="Our content and your code">
        <p>
          <strong>Our content:</strong> the lessons, exercises, examples, illustrations, the Spascle mascot, and the SPASCLE name
          and design belong to us. All rights are reserved. You may use them for your own learning, including copying example
          code into your own projects. Please don&apos;t redistribute or sell the course itself.
        </p>
        <p>
          <strong>Your code:</strong> the code you write in SPASCLE is yours. It runs in your browser and we don&apos;t store it.
        </p>
        <p>
          <strong>Feedback:</strong> if you send us ideas or corrections, we may use them to improve SPASCLE without owing you
          anything, but we&apos;ll never claim your identity or personal content as ours.
        </p>
      </LegalSection>

      <LegalSection id="third-parties" number={7} title="Other services">
        <p>
          Signing in with Google or GitHub is also governed by those providers&apos; terms. Lessons may link to other websites,
          which we don&apos;t control and aren&apos;t responsible for.
        </p>
      </LegalSection>

      <LegalSection id="availability" number={8} title="Changes and availability">
        <p>
          SPASCLE is a free, evolving project. We may add, change or remove features and lessons, and the service may sometimes be
          unavailable. If we ever plan to shut SPASCLE down, we&apos;ll give signed-in learners reasonable notice and a way to
          get a copy of their data.
        </p>
      </LegalSection>

      <LegalSection id="ending" number={9} title="Ending your use">
        <p>
          You can stop using SPASCLE at any time and ask us to delete your account at <LegalContactLink />. We may suspend or
          close an account that seriously or repeatedly breaks these terms. Where reasonable, we&apos;ll warn you first and
          explain why.
        </p>
      </LegalSection>

      <LegalSection id="disclaimers" number={10} title="Disclaimers">
        <p>
          SPASCLE is for education. We work hard to keep lessons accurate, but we provide SPASCLE &quot;as is&quot;, without
          guarantees that it will be error-free or uninterrupted. Example code and scientific examples are teaching material,
          not professional, engineering or safety advice. Check results before relying on them in research or real work.
        </p>
      </LegalSection>

      <LegalSection id="liability" number={11} title="Limits on our liability">
        <p>
          SPASCLE is free. To the extent the law allows, we aren&apos;t liable for indirect or consequential losses, or for loss
          of data, profits or opportunities, arising from your use of SPASCLE. Nothing in these terms limits liability that
          can&apos;t legally be limited, such as for death or personal injury caused by negligence, for fraud, or under consumer
          protection laws that apply to you.
        </p>
      </LegalSection>

      <LegalSection id="law" number={12} title="Governing law and disputes">
        <p>
          These terms are governed by the laws of the Republic of {LEGAL.homeCountry}. If you live elsewhere, you keep the
          protection of the mandatory laws of your country, and you may bring a claim in your local courts.
        </p>
        <p>
          If something goes wrong, please contact us first at <LegalContactLink />. Most problems can be fixed quickly.
        </p>
      </LegalSection>

      <LegalSection id="changes" number={13} title="Changes to these terms">
        <p>
          We may update these terms as SPASCLE grows. We&apos;ll change the date at the top, and for important changes we&apos;ll
          tell signed-in learners before they take effect. If you keep using SPASCLE after that, the new terms apply. If you
          don&apos;t agree, you can stop and ask us to delete your account.
        </p>
      </LegalSection>

      <LegalSection id="contact" number={14} title="Contact">
        <p>
          Questions about these terms: <LegalContactLink />.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
