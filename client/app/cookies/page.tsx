
import type { Metadata } from "next";
import Link from "next/link";
import {
  Cookie,
  ChevronRight,
  ShieldCheck,
  Settings2,
  ExternalLink,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Cookie Policy | AgroSense",
  description:
    "Learn how AgroSense uses cookies and similar technologies to operate, secure and improve its poultry farm management platform.",
};

const sections = [
  { id: "introduction", title: "1. Introduction" },
  { id: "what-are-cookies", title: "2. What are cookies?" },
  { id: "how-we-use", title: "3. How we use cookies" },
  { id: "essential", title: "4. Essential cookies" },
  { id: "preferences", title: "5. Preference cookies" },
  { id: "analytics", title: "6. Analytics cookies" },
  { id: "marketing", title: "7. Marketing cookies" },
  { id: "third-party", title: "8. Third-party technologies" },
  { id: "duration", title: "9. How long cookies remain" },
  { id: "manage", title: "10. Managing your preferences" },
  { id: "browser", title: "11. Browser controls" },
  { id: "changes", title: "12. Changes to this policy" },
  { id: "contact", title: "13. Contact us" },
];

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-28 border-b border-[#EAE7E0] py-8 last:border-0"
    >
      <h2 className="text-xl font-semibold tracking-tight text-[#17243A] sm:text-2xl">
        {title}
      </h2>

      <div className="mt-4 space-y-4 text-[15px] leading-7 text-[#596477]">
        {children}
      </div>
    </section>
  );
}

function CookieType({
  title,
  description,
  examples,
  status,
}: {
  title: string;
  description: string;
  examples: string[];
  status: string;
}) {
  return (
    <div className="rounded-xl border border-[#EAE7E0] bg-[#FAF9F6] p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h3 className="font-semibold text-[#26364D]">{title}</h3>
        <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-medium text-[#7B8492]">
          {status}
        </span>
      </div>

      <p className="mt-3">{description}</p>

      <ul className="mt-3 list-disc space-y-1 pl-6">
        {examples.map((example) => (
          <li key={example}>{example}</li>
        ))}
      </ul>
    </div>
  );
}

export default function CookiesPage() {
  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#17243A]">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#EAE7E0]">
        <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-[#E8AD4A]/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-6 pb-14 pt-16 sm:px-8 lg:px-12 lg:pb-20 lg:pt-24">
          <div className="flex items-center gap-2 text-sm text-[#7B8492]">
            <Link href="/" className="transition hover:text-[#17243A]">
              Home
            </Link>
            <ChevronRight size={14} />
            <span className="text-[#17243A]">Cookie Policy</span>
          </div>

          <div className="mt-10 max-w-3xl">
            <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8AD4A]/15 text-[#A56C16]">
              <Cookie size={23} />
            </div>

            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#A56C16]">
              Legal
            </p>

            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-[#17243A] sm:text-5xl lg:text-6xl">
              Cookie Policy
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-[#667184]">
              Learn how AgroSense uses cookies and similar technologies
              to keep your account secure, remember preferences and
              improve your experience across the platform.
            </p>

            <p className="mt-8 text-sm text-[#7B8492]">
              Effective date:{" "}
              <span className="font-medium text-[#17243A]">
                01/01/2027
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 py-14 sm:px-8 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-20 lg:px-12 lg:py-20">
        {/* Table of contents */}
        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8A929E]">
            On this page
          </p>

          <nav className="mt-5 max-h-[65vh] space-y-1 overflow-y-auto pr-3">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="block rounded-lg px-3 py-2 text-sm leading-5 text-[#687386] transition hover:bg-white hover:text-[#17243A]"
              >
                {section.title}
              </a>
            ))}
          </nav>

          <div className="mt-8 rounded-2xl border border-[#EAE7E0] bg-white p-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8AD4A]/15 text-[#A56C16]">
              <ShieldCheck size={18} />
            </div>

            <p className="mt-3 text-sm font-semibold text-[#17243A]">
              Your privacy matters
            </p>

            <p className="mt-2 text-sm leading-6 text-[#7B8492]">
              Learn more about how we handle personal information in
              our Privacy Policy.
            </p>

            <Link
              href="/privacy"
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#A56C16] hover:text-[#85530D]"
            >
              Privacy Policy
              <ExternalLink size={14} />
            </Link>
          </div>
        </aside>

        {/* Policy content */}
        <article className="min-w-0 rounded-2xl border border-[#EAE7E0] bg-white px-6 py-4 shadow-[0_8px_40px_rgba(23,36,58,0.03)] sm:px-10">
          <div className="border-b border-[#EAE7E0] py-8">
            <p className="text-[15px] leading-7 text-[#596477]">
              This Cookie Policy explains how AgroSense uses cookies
              and similar technologies when you visit our website or
              use our poultry farm management platform.
            </p>

            <p className="mt-4 text-[15px] leading-7 text-[#596477]">
              This policy should be read together with our{" "}
              <Link
                href="/privacy"
                className="font-semibold text-[#A56C16] underline decoration-[#E8AD4A]/50 underline-offset-4 hover:text-[#85530D]"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>

          <Section id="introduction" title="1. Introduction">
            <p>
              AgroSense uses cookies and similar technologies to
              support the operation, security and functionality of
              our website and application.
            </p>

            <p>
              Some cookies are necessary for the Platform to work
              properly. Other technologies, such as analytics or
              marketing cookies, may be used only where implemented
              and where the required consent or other lawful basis
              has been established.
            </p>

            <p>
              This policy applies to visitors to our public website
              and users of the AgroSense application.
            </p>
          </Section>

          <Section id="what-are-cookies" title="2. What are cookies?">
            <p>
              Cookies are small text files that websites can store
              on your browser or device. They allow a website to
              recognise a browser, maintain a session or remember
              certain information between visits.
            </p>

            <p>
              Cookies may be:
            </p>

            <ul className="list-disc space-y-2 pl-6">
              <li>
                <strong className="font-semibold text-[#26364D]">
                  Session cookies:
                </strong>{" "}
                generally expire when you close your browser or when
                your session ends.
              </li>
              <li>
                <strong className="font-semibold text-[#26364D]">
                  Persistent cookies:
                </strong>{" "}
                remain on your device for a defined period or until
                you delete them.
              </li>
              <li>
                <strong className="font-semibold text-[#26364D]">
                  First-party cookies:
                </strong>{" "}
                are set by the website you are visiting.
              </li>
              <li>
                <strong className="font-semibold text-[#26364D]">
                  Third-party cookies:
                </strong>{" "}
                are set by a service provider other than the website
                you are visiting.
              </li>
            </ul>

            <p>
              Similar technologies may include local storage,
              session storage, pixels and other browser-based
              identifiers.
            </p>
          </Section>

          <Section id="how-we-use" title="3. How we use cookies">
            <p>
              Depending on the features implemented on the Platform,
              we may use cookies and similar technologies to:
            </p>

            <ul className="list-disc space-y-2 pl-6">
              <li>Keep users signed in and maintain authenticated sessions.</li>
              <li>Protect accounts and help detect suspicious activity.</li>
              <li>Remember relevant application preferences.</li>
              <li>Maintain the reliability and performance of the Platform.</li>
              <li>Understand how visitors interact with our public website, where analytics are enabled.</li>
              <li>Support optional marketing activities, where implemented and permitted.</li>
            </ul>

            <p>
              We do not assume that every category listed in this
              policy is currently active. The actual technologies
              used may change as AgroSense develops.
            </p>
          </Section>

          <Section id="essential" title="4. Essential cookies">
            <div className="mb-5 flex items-center gap-3 rounded-xl border border-[#EAE7E0] bg-[#FAF9F6] p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8AD4A]/15 text-[#A56C16]">
                <ShieldCheck size={20} />
              </div>
              <div>
                <p className="font-semibold text-[#26364D]">
                  Necessary for platform operation
                </p>
                <p className="text-sm text-[#7B8492]">
                  These technologies support core functionality.
                </p>
              </div>
            </div>

            <p>
              Essential cookies and similar technologies help
              AgroSense operate correctly and securely.
            </p>

            <p>They may support functions such as:</p>

            <ul className="list-disc space-y-2 pl-6">
              <li>Authentication and account sessions.</li>
              <li>Maintaining secure access to protected pages.</li>
              <li>Protecting against certain security threats.</li>
              <li>Remembering technical settings needed for the Platform to work.</li>
            </ul>

            <p>
              Disabling essential cookies may prevent some parts
              of AgroSense from working correctly, including
              account sign-in and access to protected features.
            </p>

            <p>
              Where a technology is strictly necessary to provide
              a service you have requested, it may be treated
              differently from optional cookies under applicable
              privacy and communications laws.
            </p>
          </Section>

          <Section id="preferences" title="5. Preference cookies">
            <p>
              Preference cookies and similar storage technologies
              allow the Platform to remember choices you make.
            </p>

            <p>Depending on the features available, these may include:</p>

            <ul className="list-disc space-y-2 pl-6">
              <li>Remembering certain interface preferences.</li>
              <li>Maintaining selected display or navigation settings.</li>
              <li>Remembering cookie consent choices.</li>
            </ul>

            <p>
              If these technologies are enabled, you may be able
              to manage them through the relevant preference
              controls or your browser settings.
            </p>
          </Section>

          <Section id="analytics" title="6. Analytics cookies">
            <p>
              Analytics technologies can help us understand how
              visitors use AgroSense, identify technical issues
              and improve the website and application experience.
            </p>

            <p>
              If we introduce analytics tools, they may collect
              information such as:
            </p>

            <ul className="list-disc space-y-2 pl-6">
              <li>Pages visited and general navigation patterns.</li>
              <li>Browser and device information.</li>
              <li>Approximate usage and performance information.</li>
              <li>Interactions with website features.</li>
            </ul>

            <p>
              We will identify relevant analytics technologies
              in our cookie preference information where they
              are implemented.
            </p>

            <p>
              Optional analytics cookies should not be activated
              before the appropriate consent has been obtained
              where required by applicable law.
            </p>
          </Section>

          <Section id="marketing" title="7. Marketing cookies">
            <p>
              Marketing cookies and similar technologies may be
              used to understand the effectiveness of marketing
              campaigns or support relevant advertising.
            </p>

            <p>
              AgroSense does not claim to use advertising or
              marketing cookies merely because this category
              is described in this policy.
            </p>

            <p>
              If such technologies are introduced, we will
              provide appropriate information and obtain
              consent where required before activating them.
            </p>
          </Section>

          <Section id="third-party" title="8. Third-party technologies">
            <p>
              Certain features may rely on third-party services
              that use cookies or similar technologies.
            </p>

            <p>
              These may include technology providers involved
              in website performance, application hosting,
              security, analytics or other integrated services.
            </p>

            <p>
              Third-party providers may process information
              according to their own privacy policies and
              contractual arrangements.
            </p>

            <p>
              Where applicable, we will identify relevant
              third-party technologies through our cookie
              preference information or other appropriate
              notices.
            </p>
          </Section>

          <Section id="duration" title="9. How long cookies remain">
            <p>
              The duration of a cookie depends on its purpose
              and technical configuration.
            </p>

            <p>
              Session cookies generally expire when a browser
              session ends. Persistent cookies remain until
              their configured expiry date or until they are
              deleted.
            </p>

            <p>
              The actual duration of each cookie depends on
              the specific technology used by AgroSense and
              its service providers.
            </p>
          </Section>

          <Section id="manage" title="10. Managing your preferences">
            <div className="rounded-xl border border-[#EAE7E0] bg-[#FAF9F6] p-5">
              <div className="flex items-center gap-3">
                <Settings2 size={20} className="text-[#A56C16]" />
                <h3 className="font-semibold text-[#26364D]">
                  Cookie preferences
                </h3>
              </div>

              <p className="mt-3">
                If AgroSense provides a cookie preference tool,
                you can use it to review and manage optional
                cookie categories.
              </p>

              <p className="mt-3 text-sm">
                A preference-management control should be
                connected to the actual consent mechanism
                before this section is published as an
                interactive feature.
              </p>
            </div>

            <p>
              Where consent is required, you should be able
              to change or withdraw your optional cookie
              preferences without affecting the lawfulness
              of processing carried out before withdrawal.
            </p>

            <p>
              Essential technologies may continue to operate
              where they are necessary to provide the service
              you have requested.
            </p>
          </Section>

          <Section id="browser" title="11. Browser controls">
            <p>
              Most modern browsers allow you to review, block
              or delete cookies through their settings.
            </p>

            <p>
              You can usually find cookie controls in your
              browser&apos;s privacy or security settings.
            </p>

            <p>
              If you block all cookies, some AgroSense features
              may not function as intended. In particular,
              authentication and session-based features may
              require essential browser storage.
            </p>
          </Section>

          <Section id="changes" title="12. Changes to this policy">
            <p>
              We may update this Cookie Policy when our
              technologies, services or legal obligations
              change.
            </p>

            <p>
              Any updated version will be published on this
              page with a revised effective date.
            </p>

            <p>
              Where changes materially affect how optional
              cookies or similar technologies are used,
              we will take appropriate steps to inform
              users and obtain consent where required.
            </p>
          </Section>

          <Section id="contact" title="13. Contact us">
            <p>
              If you have questions about this Cookie Policy
              or how AgroSense uses cookies and similar
              technologies, contact us using the details
              below.
            </p>

            <div className="mt-5 rounded-xl border border-[#EAE7E0] bg-[#FAF9F6] p-5">
              <p className="font-semibold text-[#17243A]">
                [AGROSENSE LEGAL OPERATOR NAME]
              </p>

              <p className="mt-2">
                Email: [OFFICIAL PRIVACY OR SUPPORT EMAIL ADDRESS]
              </p>

              <p>
                Address: [REGISTERED OR BUSINESS ADDRESS, KENYA]
              </p>

              <p>
                Website: [OFFICIAL AGROSENSE DOMAIN]
              </p>
            </div>
          </Section>

          {/* Bottom links */}
          <div className="flex flex-col gap-4 border-t border-[#EAE7E0] py-8 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#7B8492]">
              Transparency is part of a trusted platform.
            </p>

            <div className="flex flex-wrap gap-5 text-sm font-medium">
              <Link
                href="/privacy"
                className="text-[#687386] transition hover:text-[#A56C16]"
              >
                Privacy Policy
              </Link>

              <Link
                href="/terms"
                className="text-[#687386] transition hover:text-[#A56C16]"
              >
                Terms of Service
              </Link>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
