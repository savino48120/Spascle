import type { Metadata } from "next";
import Link from "next/link";
import { LegalContactLink, LegalDocument, LegalList, LegalSection } from "@/components/legal/legal-document";
import { CookieSettingsButton } from "@/components/shared/cookie-consent";
import { LEGAL } from "@/lib/constants/legal";
import { ROUTES } from "@/lib/constants/routes";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What SPASCLE collects, why, who processes it, and the choices and rights you have.",
  alternates: { canonical: ROUTES.privacy },
};

const SECTIONS = [
  { id: "who-we-are", title: "Who we are" },
  { id: "what-we-collect", title: "What we collect" },
  { id: "how-we-use-it", title: "How we use it, and why" },
  { id: "cookies", title: "Cookies and storage on your device" },
  { id: "sharing", title: "Who processes your data" },
  { id: "transfers", title: "International transfers" },
  { id: "retention", title: "How long we keep it" },
  { id: "your-rights", title: "Your rights" },
  { id: "children", title: "Children" },
  { id: "security", title: "Security" },
  { id: "changes", title: "Changes to this policy" },
  { id: "contact", title: "Contact and complaints" },
] as const;

/** Privacy policy (also the link on Google's and GitHub's sign-in consent screens). */
export default function PrivacyPolicyPage() {
  return (
    <LegalDocument
      title="Privacy policy"
      summary={
        <p>
          SPASCLE is a free place to learn scientific Python. You can use every lesson without an account. If you create one,
          we keep only what we need to save your progress. We don&apos;t sell your data, we don&apos;t show ads, and analytics
          runs only if you allow it.
        </p>
      }
      sections={SECTIONS}
    >
      <LegalSection id="who-we-are" number={1} title="Who we are">
        <p>
          {LEGAL.operatorName} (&quot;we&quot;, &quot;us&quot;) runs the website at spascle.vercel.app and is the data
          controller for the personal data described here. We are based in {LEGAL.homeCountry}. You can reach us at{" "}
          <LegalContactLink /> about anything in this policy.
        </p>
        <p>
          This policy applies wherever you live. We follow Ghana&apos;s Data Protection Act, 2012 (Act 843) and give everyone
          the rights described in <a href="#your-rights" className="text-primary-emphasis underline underline-offset-2">section 8</a>,
          which are designed to meet the EU and UK General Data Protection Regulation (GDPR) and US state privacy laws such as
          California&apos;s. Where the law of your country gives you more protection, that protection applies.
        </p>
      </LegalSection>

      <LegalSection id="what-we-collect" number={2} title="What we collect">
        <p>
          <strong>If you use SPASCLE without an account</strong>, we don&apos;t ask for any personal details. Your progress
          isn&apos;t saved on our servers. Our hosting provider keeps short-lived technical logs (see below).
        </p>
        <p>
          <strong>If you create an account</strong>, we collect:
        </p>
        <LegalList>
          <li>
            <strong>Account details:</strong> your email address, the display name you choose, your time zone (so streaks follow
            your local day) and your password, which our authentication provider stores only as a secure hash. We never see it.
          </li>
          <li>
            <strong>If you sign in with Google or GitHub:</strong> the name, email address, profile picture link and account ID
            that the provider shares with us. We use the name as your starting display name. We don&apos;t get your password
            or access to anything else in that account.
          </li>
          <li>
            <strong>Learning activity:</strong> which lessons, exercises and labs you complete and when, whether you passed a
            knowledge check first time, the XP, crystals and streak you earn, and your settings (such as your scientific field).
          </li>
          <li>
            <strong>Sign-in records:</strong> when you sign in or reset your password, and the IP address and browser used, kept
            to protect your account.
          </li>
        </LegalList>
        <p>
          <strong>Code you write</strong> in the editors runs inside your own browser. It isn&apos;t sent to or stored on our
          servers.
        </p>
        <p>
          <strong>Technical data:</strong> like any website, our hosting provider records requests (IP address, browser type,
          page requested, time) to deliver pages and keep the service secure. <strong>Analytics</strong> data is collected only
          if you accept analytics cookies (see section 4).
        </p>
        <p>
          <strong>What others can see:</strong> when you earn XP, you join a weekly league: a leaderboard of up to 30
          learners. They see a short form of your display name (first name and last initial, e.g. &quot;Ada L.&quot;) and the
          XP you earned that week, nothing else. To stay off leaderboards, tick &quot;Keep me out of leagues&quot; on your
          Profile page; you leave this week&apos;s league straight away. We keep each week&apos;s final rank so we can show
          your result and move you between leagues.
        </p>
      </LegalSection>

      <LegalSection id="how-we-use-it" number={3} title="How we use it, and why">
        <LegalList>
          <li>
            <strong>To provide your account and save your progress</strong>: creating your account, signing you in, recording
            completed steps, and working out XP, levels, streaks and weekly leagues. We rely on this being necessary to provide
            the service you asked for (a contract with you).
          </li>
          <li>
            <strong>To send account emails</strong>: confirmation, sign-in links and password resets. Same basis. We don&apos;t
            send marketing emails.
          </li>
          <li>
            <strong>To keep SPASCLE secure and fair</strong>: preventing abuse, rate limiting, fixing errors and stopping XP
            cheating. We rely on our legitimate interest in running a safe service.
          </li>
          <li>
            <strong>To understand which lessons work</strong> (Google Analytics): only with your consent, which you can withdraw
            at any time.
          </li>
        </LegalList>
        <p>
          We don&apos;t sell or rent your personal data, we don&apos;t share it for advertising, and we don&apos;t make decisions
          about you by automated means that have legal or similarly significant effects.
        </p>
        <p>
          <strong>Google user data:</strong> SPASCLE&apos;s use and transfer of information received from Google APIs adheres to
          the{" "}
          <a
            href="https://developers.google.com/terms/api-services-user-data-policy"
            className="text-primary-emphasis underline underline-offset-2"
            rel="noopener noreferrer"
            target="_blank"
          >
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements. We use it only to sign you in and set up your profile.
        </p>
      </LegalSection>

      <LegalSection id="cookies" number={4} title="Cookies and storage on your device">
        <p>
          <strong>Strictly necessary</strong> (no consent needed, because the site can&apos;t work without them):
        </p>
        <LegalList>
          <li>Sign-in cookies set by our authentication provider (names start with &quot;sb-&quot;), which keep you signed in.</li>
          <li>
            Settings saved in your browser&apos;s local storage: light or dark theme, your scientific field, the editor theme, and
            your cookie choice. These never leave your device.
          </li>
        </LegalList>
        <p>
          <strong>Analytics</strong> (only if you click &quot;Accept analytics&quot;): Google Analytics sets cookies named
          &quot;_ga&quot; and &quot;_ga_&lt;ID&gt;&quot;, kept for up to 2 years, to count visits and see which pages are used.
          It records approximate location, device and browser type, and pages viewed. Google Analytics 4 doesn&apos;t store full
          IP addresses.
        </p>
        <p>
          You can change your choice at any time: <CookieSettingsButton className="font-medium text-primary-emphasis underline underline-offset-2" />.
          Declining doesn&apos;t limit anything on SPASCLE.
        </p>
      </LegalSection>

      <LegalSection id="sharing" number={5} title="Who processes your data">
        <p>These service providers process data for us, under contracts that limit them to doing so on our instructions:</p>
        <LegalList>
          <li>
            <strong>Supabase</strong>: database and sign-in. Your account and progress are stored in its data centre in
            Frankfurt, Germany (EU). It also sends our account emails.
          </li>
          <li>
            <strong>Vercel</strong>: hosts the website and keeps short-lived request logs.
          </li>
          <li>
            <strong>Google</strong>: Google Analytics, only if you accept analytics cookies.
          </li>
          <li>
            <strong>jsDelivr</strong>: delivers the Python runtime (Pyodide) that runs your code in your browser. It sees your
            IP address when your browser downloads those files.
          </li>
        </LegalList>
        <p>
          <strong>Google and GitHub</strong> act independently when you choose to sign in with them. Their own privacy policies
          cover what they do.
        </p>
        <p>
          We may also disclose data if the law requires it, to protect people&apos;s safety, or as part of a transfer of
          SPASCLE to a new operator. In that case, this policy would continue to protect your data, and we would tell you first.
        </p>
      </LegalSection>

      <LegalSection id="transfers" number={6} title="International transfers">
        <p>
          We operate from {LEGAL.homeCountry}, store account data in the EU, and some providers (such as Vercel and Google) process
          data in the United States and elsewhere. Where data leaves the country it came from, we rely on our providers&apos;
          safeguards, such as the European Commission&apos;s Standard Contractual Clauses and equivalent UK terms, so it stays
          protected to the same standard.
        </p>
      </LegalSection>

      <LegalSection id="retention" number={7} title="How long we keep it">
        <LegalList>
          <li>
            <strong>Account and progress:</strong> for as long as you have an account. You can delete your account yourself on
            your Profile page, which removes it and all linked progress straight away. If you ask us by email instead, we
            delete it within 30 days.
          </li>
          <li>
            <strong>Sign-in and request logs:</strong> kept by our providers for a short period (typically days to a few weeks)
            for security, then deleted.
          </li>
          <li>
            <strong>Analytics:</strong> Google Analytics keeps event data for up to 14 months.
          </li>
          <li>
            <strong>Emails you send us:</strong> as long as needed to answer you, and no longer than 2 years.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection id="your-rights" number={8} title="Your rights">
        <p>Wherever you live, you can ask us to:</p>
        <LegalList>
          <li>give you a copy of your personal data, in a portable format;</li>
          <li>correct data that is wrong or incomplete (you can also change your name and settings on your Profile page);</li>
          <li>delete your account and data;</li>
          <li>restrict or object to how we use your data, including anything based on our legitimate interests;</li>
          <li>withdraw consent (for analytics, use Cookie settings) without affecting what happened before.</li>
        </LegalList>
        <p>
          Email <LegalContactLink /> from the address on your account, and we&apos;ll reply within 30 days. We may ask you to
          confirm your identity. Making a request is free, and we&apos;ll never treat you differently for using your rights.
        </p>
        <p>
          <strong>California residents:</strong> you have the right to know, delete and correct personal information, and we do
          not sell or share personal information as those terms are defined in the California Consumer Privacy Act.
        </p>
      </LegalSection>

      <LegalSection id="children" number={9} title="Children">
        <p>
          You must be at least {LEGAL.minimumAge} to create an account. In some countries (including in the EU and UK) the age at
          which you can agree to this yourself is higher, up to 16. If you are younger than that age where you live, please get
          your parent or guardian&apos;s permission first. Lessons can be used without an account at any age.
        </p>
        <p>
          If we learn that a child under {LEGAL.minimumAge} has created an account, we will delete it. Parents can contact us at{" "}
          <LegalContactLink />.
        </p>
      </LegalSection>

      <LegalSection id="security" number={10} title="Security">
        <p>
          All traffic uses HTTPS. Passwords are stored only as secure hashes. Each learner&apos;s data is protected in the
          database by row-level security, so one account can&apos;t read another&apos;s, and XP and progress can only be changed
          through checked server functions. No system is perfectly secure. If a breach affects your data, we will tell you and
          the relevant authorities as the law requires.
        </p>
      </LegalSection>

      <LegalSection id="changes" number={11} title="Changes to this policy">
        <p>
          We&apos;ll update the date at the top when this policy changes. If a change matters to how your data is used, we&apos;ll
          tell signed-in learners on the site or by email before it takes effect.
        </p>
      </LegalSection>

      <LegalSection id="contact" number={12} title="Contact and complaints">
        <p>
          Questions, requests or concerns: <LegalContactLink />. Please contact us first, and we&apos;ll do our best to help.
        </p>
        <p>
          You can also complain to a data protection authority: in Ghana, the{" "}
          <a href="https://www.dataprotection.org.gh" className="text-primary-emphasis underline underline-offset-2" rel="noopener noreferrer" target="_blank">
            Data Protection Commission
          </a>
          ; in the EU, the authority in your country; in the UK, the{" "}
          <a href="https://ico.org.uk" className="text-primary-emphasis underline underline-offset-2" rel="noopener noreferrer" target="_blank">
            Information Commissioner&apos;s Office
          </a>
          ; elsewhere, your local authority.
        </p>
        <p>
          See also our <Link href={ROUTES.terms} className="text-primary-emphasis underline underline-offset-2">terms of service</Link>.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
