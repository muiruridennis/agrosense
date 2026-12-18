
import type { Metadata } from "next";
import Link from "next/link";
import {
  FileText,
  ChevronRight,
  Mail,
  ExternalLink,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service | AgroSense",
  description:
    "Read the terms and conditions governing access to and use of the AgroSense poultry farm management platform.",
};

const sections = [
  { id: "agreement", title: "1. Agreement to these Terms" },
  { id: "about", title: "2. About AgroSense" },
  { id: "eligibility", title: "3. Eligibility and authority" },
  { id: "accounts", title: "4. Accounts and account security" },
  { id: "farms", title: "5. Farms, teams and permissions" },
  { id: "acceptable-use", title: "6. Acceptable use" },
  { id: "customer-data", title: "7. Your farm and business data" },
  { id: "records", title: "8. Records, reports and decisions" },
  { id: "communications", title: "9. Notifications and communications" },
  { id: "subscriptions", title: "10. Plans, fees and payments" },
  { id: "availability", title: "11. Availability and changes" },
  { id: "intellectual-property", title: "12. Intellectual property" },
  { id: "third-party", title: "13. Third-party services" },
  { id: "suspension", title: "14. Suspension and termination" },
  { id: "data-after-termination", title: "15. Data after termination" },
  { id: "disclaimers", title: "16. Disclaimers" },
  { id: "liability", title: "17. Limitation of liability" },
  { id: "indemnity", title: "18. Your responsibility to us" },
  { id: "privacy", title: "19. Privacy and data protection" },
  { id: "changes", title: "20. Changes to these Terms" },
  { id: "law", title: "21. Governing law and disputes" },
  { id: "contact", title: "22. Contact us" },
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
    <section id={id} className="scroll-mt-28 border-b border-[#EAE7E0] py-8 last:border-0">
      <h2 className="text-xl font-semibold tracking-tight text-[#17243A] sm:text-2xl">
        {title}
      </h2>
      <div className="mt-4 space-y-4 text-[15px] leading-7 text-[#596477]">
        {children}
      </div>
    </section>
  );
}

function Subheading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="pt-2 text-base font-semibold text-[#26364D]">
      {children}
    </h3>
  );
}

export default function TermsPage() {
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
            <span className="text-[#17243A]">Terms of Service</span>
          </div>

          <div className="mt-10 max-w-3xl">
            <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8AD4A]/15 text-[#A56C16]">
              <FileText size={23} />
            </div>

            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#A56C16]">
              Legal
            </p>

            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-[#17243A] sm:text-5xl lg:text-6xl">
              Terms of Service
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-[#667184]">
              These Terms explain the rules and responsibilities that apply
              when you access or use AgroSense. Please read them carefully
              before creating an account or using the platform.
            </p>

            <p className="mt-8 text-sm text-[#7B8492]">
              Effective date: <span className="font-medium text-[#17243A]">[PUBLICATION DATE]</span>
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
            <p className="text-sm font-semibold text-[#17243A]">
              Have a question?
            </p>
            <p className="mt-2 text-sm leading-6 text-[#7B8492]">
              Contact our team about these Terms or your use of AgroSense.
            </p>
            <a
              href="mailto:[OFFICIAL SUPPORT EMAIL ADDRESS]"
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#A56C16] hover:text-[#85530D]"
            >
              Contact support
              <ExternalLink size={14} />
            </a>
          </div>
        </aside>

        {/* Legal content */}
        <article className="min-w-0 rounded-2xl border border-[#EAE7E0] bg-white px-6 py-4 shadow-[0_8px_40px_rgba(23,36,58,0.03)] sm:px-10">
          <div className="border-b border-[#EAE7E0] py-8">
            <p className="text-[15px] leading-7 text-[#596477]">
              These Terms of Service (&quot;Terms&quot;) govern your access
              to and use of the AgroSense website, applications and related
              services (collectively, the &quot;Platform&quot;). By creating
              an account, accessing or using the Platform, you agree to
              these Terms.
            </p>
            <p className="mt-4 text-[15px] leading-7 text-[#596477]">
              If you do not agree with these Terms, you must not use the
              Platform.
            </p>
          </div>

          <Section id="agreement" title="1. Agreement to these Terms">
            <p>
              These Terms form an agreement between you and
              [AGROSENSE LEGAL OPERATOR NAME] (&quot;AgroSense&quot;,
              &quot;we&quot;, &quot;us&quot; or &quot;our&quot;), the
              operator of the Platform.
            </p>
            <p>
              These Terms apply to account owners, farm managers, workers
              and other authorised users who access the Platform.
            </p>
            <p>
              Additional terms may apply to specific services, subscription
              plans or features. Where additional terms apply, they will be
              presented to you before you use or purchase the relevant
              service.
            </p>
          </Section>

          <Section id="about" title="2. About AgroSense">
            <p>
              AgroSense is a poultry farm management platform designed to
              help poultry businesses manage their farm operations and
              business information.
            </p>
            <p>The Platform may provide tools for:</p>
            <ul className="list-disc space-y-2 pl-6">
              <li>Managing farms, poultry houses and flocks.</li>
              <li>Recording daily flock activities and production.</li>
              <li>Monitoring mortality, culling and flock performance.</li>
              <li>Recording health observations and vaccination activities.</li>
              <li>Managing inventory and farm supplies.</li>
              <li>Recording egg production, sales and dispatch operations.</li>
              <li>Managing financial records and viewing reports.</li>
            </ul>
            <p>
              Features may change, be added or be discontinued as the
              Platform develops.
            </p>
          </Section>

          <Section id="eligibility" title="3. Eligibility and authority">
            <p>
              You may use AgroSense only if you can legally enter into
              these Terms and are authorised to use the Platform for the
              relevant farm or business.
            </p>
            <p>
              If you create an account or invite other people on behalf of
              a farm or business, you confirm that you have the authority
              to do so.
            </p>
            <p>
              You must provide accurate information during registration
              and keep your account information reasonably up to date.
            </p>
          </Section>

          <Section id="accounts" title="4. Accounts and account security">
            <p>
              Some Platform features require an account. You are
              responsible for:
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>Providing accurate registration information.</li>
              <li>Keeping your login credentials and verification codes confidential.</li>
              <li>Using reasonable measures to protect access to your account.</li>
              <li>Ensuring that people using your account are authorised.</li>
              <li>Notifying us promptly if you suspect unauthorised account access.</li>
            </ul>
            <p>
              You must not share verification codes or knowingly allow
              another person to access your account without authorisation.
            </p>
            <p>
              We may take reasonable steps to protect accounts and the
              Platform, including requiring identity or phone verification
              where appropriate.
            </p>
          </Section>

          <Section id="farms" title="5. Farms, teams and permissions">
            <p>
              AgroSense allows authorised users to work within farm
              accounts. Access and permissions may depend on the role
              assigned to each user.
            </p>

            <Subheading>Farm owners</Subheading>
            <p>
              A farm owner or authorised account administrator is
              responsible for managing farm access, assigning appropriate
              roles and ensuring that invited users have permission to
              access the farm&apos;s information.
            </p>

            <Subheading>Managers and workers</Subheading>
            <p>
              Managers and workers must use the Platform within the
              permissions assigned to them and follow the instructions
              of the relevant farm owner or administrator.
            </p>

            <Subheading>Farm access and ownership</Subheading>
            <p>
              A user&apos;s access to a farm does not automatically give
              that user ownership of the farm, its business, its records
              or its data. Access may be changed or withdrawn by an
              authorised farm administrator, subject to applicable law.
            </p>
            <p>
              You are responsible for resolving internal disputes about
              who is authorised to manage a farm account. We may request
              reasonable evidence of authority before acting on a disputed
              ownership or access request.
            </p>
          </Section>

          <Section id="acceptable-use" title="6. Acceptable use">
            <p>
              You agree to use AgroSense lawfully and responsibly. You
              must not:
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>Use the Platform for unlawful, fraudulent or deceptive activities.</li>
              <li>Access another user&apos;s account or farm without permission.</li>
              <li>Attempt to bypass security controls or access restrictions.</li>
              <li>Interfere with the Platform&apos;s availability, integrity or operation.</li>
              <li>Upload malicious software or harmful content.</li>
              <li>Use the Platform to infringe another person&apos;s rights.</li>
              <li>Reverse engineer, copy or exploit the Platform except where applicable law permits it.</li>
              <li>Use automated methods to access the Platform in a way that harms its operation or violates our reasonable usage restrictions.</li>
            </ul>
            <p>
              We may investigate suspected misuse and take appropriate
              action to protect users, farm data and the Platform.
            </p>
          </Section>

          <Section id="customer-data" title="7. Your farm and business data">
            <p>
              You retain your rights to the information and content you
              submit to AgroSense, including farm records, flock details,
              production information, inventory records, sales information
              and other business data (&quot;Customer Data&quot;).
            </p>
            <p>
              You grant us permission to host, store, process, transmit
              and display Customer Data as reasonably necessary to
              provide, maintain, secure and improve the Platform and
              deliver the services you request.
            </p>
            <p>
              You are responsible for ensuring that:
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>You have the right to submit the information you enter.</li>
              <li>You have an appropriate legal basis for entering personal information about employees, customers, suppliers or other individuals.</li>
              <li>Information submitted to the Platform is accurate to the best of your knowledge.</li>
              <li>You do not upload information that you are not authorised to share.</li>
            </ul>
            <p>
              You must not use AgroSense to store or process information
              in a way that violates applicable data protection or privacy
              laws.
            </p>
          </Section>

          <Section id="records" title="8. Records, reports and decisions">
            <p>
              AgroSense provides tools for recording and reviewing farm
              operations. The Platform is intended to support your
              management processes, not replace your professional
              judgement or operational responsibilities.
            </p>
            <p>
              You remain responsible for verifying the accuracy and
              completeness of records entered by you or your team.
              This includes flock counts, mortality, production,
              inventory, sales, dispatches and financial information.
            </p>
            <p>
              Reports, calculations, summaries and indicators generated
              by the Platform depend on the information entered and
              configured by users. They should be reviewed before being
              relied upon for important business decisions.
            </p>
            <p>
              AgroSense does not guarantee that records entered by users
              are accurate, complete or suitable for a particular
              business, veterinary, financial or regulatory purpose.
            </p>
            <p>
              You remain responsible for obtaining appropriate veterinary,
              financial, accounting, legal or other professional advice
              where required.
            </p>
          </Section>

          <Section id="communications" title="9. Notifications and communications">
            <p>
              We may send service-related communications to the contact
              details associated with your account. These may include
              verification messages, security notifications, account
              notices and important Platform updates.
            </p>
            <p>
              Depending on your settings and the services available,
              communications may be delivered by email, SMS or in-app
              notifications.
            </p>
            <p>
              You are responsible for keeping your contact information
              current and ensuring that you can receive important
              account-related communications.
            </p>
            <p>
              Service messages are different from optional promotional
              communications. Where required, we will provide appropriate
              choices for marketing communications.
            </p>
          </Section>

          <Section id="subscriptions" title="10. Plans, fees and payments">
            <p>
              Access to AgroSense may be offered under different plans
              or commercial arrangements. Any applicable fees, billing
              periods, usage limits and payment conditions will be
              communicated before you commit to a paid service.
            </p>
            <p>
              Where a paid plan applies, you agree to pay the fees
              disclosed to you in accordance with the applicable
              payment terms.
            </p>
            <p>
              We will not treat an unannounced fee or an unpublished
              pricing amount as agreed merely because you use the
              Platform.
            </p>
            <p>
              Taxes, where applicable, will be handled in accordance
              with the relevant laws and the payment information
              presented to you.
            </p>
            <p>
              Any plan-specific renewal, cancellation, refund or
              payment-failure terms will be disclosed as part of the
              relevant plan or purchase process.
            </p>
          </Section>

          <Section id="availability" title="11. Availability and changes">
            <p>
              We aim to keep AgroSense reliable and accessible, but
              uninterrupted availability cannot be guaranteed.
            </p>
            <p>
              The Platform may occasionally be unavailable because of
              maintenance, upgrades, technical issues, security incidents,
              third-party service interruptions or circumstances outside
              our reasonable control.
            </p>
            <p>
              We may update, improve, modify or discontinue features.
              Where a change materially affects how you use the Platform,
              we will take reasonable steps to communicate it.
            </p>
          </Section>

          <Section id="intellectual-property" title="12. Intellectual property">
            <p>
              The Platform, including its software, design, branding,
              interfaces, documentation, logos and original content,
              belongs to AgroSense or its respective licensors and is
              protected by applicable intellectual property laws.
            </p>
            <p>
              Subject to these Terms, we grant you a limited,
              non-exclusive, non-transferable and revocable right to
              access and use the Platform for its intended business
              purposes.
            </p>
            <p>
              This permission does not transfer ownership of the
              Platform or any of our intellectual property to you.
            </p>
            <p>
              You must not use AgroSense branding, logos or other
              protected materials without our prior written permission,
              except where permitted by law.
            </p>
          </Section>

          <Section id="third-party" title="13. Third-party services">
            <p>
              Some Platform features may rely on services provided by
              third parties, including hosting providers, communications
              providers, payment providers and other technology services.
            </p>
            <p>
              Third-party services may have their own terms, privacy
              policies and availability conditions. Your use of those
              services may be subject to their applicable terms.
            </p>
            <p>
              We are not responsible for independent third-party
              services that we do not operate, although we will take
              reasonable steps to manage third-party dependencies
              involved in delivering AgroSense.
            </p>
          </Section>

          <Section id="suspension" title="14. Suspension and termination">
            <p>
              You may stop using AgroSense at any time. Where account
              deletion or closure is available, you may request it
              through the applicable account process or by contacting us.
            </p>
            <p>
              We may restrict, suspend or terminate access where
              reasonably necessary, including when:
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>You materially breach these Terms.</li>
              <li>Your account is involved in suspected fraud, unlawful activity or misuse.</li>
              <li>Your use creates a security risk or threatens the operation of the Platform.</li>
              <li>We are required to do so by law or a lawful authority.</li>
              <li>A farm owner or authorised administrator removes your access to their farm.</li>
            </ul>
            <p>
              Where reasonably possible, we will provide notice and an
              opportunity to address the issue before taking action.
              Immediate action may be necessary to protect users, data
              or the Platform.
            </p>
          </Section>

          <Section id="data-after-termination" title="15. Data after termination">
            <p>
              Ending your use of AgroSense does not automatically mean
              that all information associated with your account is
              immediately deleted.
            </p>
            <p>
              Customer Data may be retained for a reasonable period to
              support account closure, data export, legal obligations,
              dispute resolution, security and legitimate business
              requirements.
            </p>
            <p>
              Where applicable, you may request access to or deletion
              of personal data in accordance with our Privacy Policy
              and applicable data protection laws.
            </p>
            <p>
              Farm data may be subject to the rights and instructions
              of the relevant farm owner or organisation. A worker
              leaving a farm does not automatically acquire ownership
              of the farm&apos;s records.
            </p>
          </Section>

          <Section id="disclaimers" title="16. Disclaimers">
            <p>
              AgroSense is provided on an &quot;as available&quot; basis,
              subject to applicable law.
            </p>
            <p>
              To the extent permitted by law, we do not warrant that
              the Platform will always be uninterrupted, error-free,
              completely secure or suitable for every business purpose.
            </p>
            <p>
              AgroSense is a farm management and record-keeping tool.
              It does not replace veterinary diagnosis, professional
              agricultural advice, accounting services or legal advice.
            </p>
            <p>
              You are responsible for operational decisions made using
              information available through the Platform.
            </p>
            <p>
              Nothing in these Terms excludes a consumer right,
              statutory protection or other legal obligation that
              cannot lawfully be excluded.
            </p>
          </Section>

          <Section id="liability" title="17. Limitation of liability">
            <p>
              To the extent permitted by applicable law, AgroSense
              will not be liable for indirect, incidental, special or
              consequential losses, including loss of profits, business
              opportunities, goodwill or anticipated savings arising
              from your use of or inability to use the Platform.
            </p>
            <p>
              We will not be responsible for losses resulting from
              inaccurate information entered by users, unauthorised
              actions by your team, your failure to protect account
              credentials or decisions made without independently
              verifying relevant information.
            </p>
            <p>
              Nothing in these Terms limits or excludes liability
              where doing so would be unlawful, including liability
              that cannot legally be excluded under Kenyan law.
            </p>
            <p>
              <strong className="font-semibold text-[#26364D]">
                [LEGAL REVIEW REQUIRED:
              </strong>{" "}
              If AgroSense intends to introduce a monetary liability
              cap, the amount and method of calculation must be
              reviewed and inserted here before publication. Do not
              publish an arbitrary cap.
              <strong className="font-semibold text-[#26364D]">]</strong>
            </p>
          </Section>

          <Section id="indemnity" title="18. Your responsibility to us">
            <p>
              To the extent permitted by law, you are responsible for
              losses, claims or reasonable costs arising directly from
              your unlawful use of the Platform, your material breach
              of these Terms or your infringement of another
              person&apos;s rights.
            </p>
            <p>
              This section does not apply to the extent that a claim
              results from our own breach of these Terms, negligence
              or other conduct for which we are legally responsible.
            </p>
          </Section>

          <Section id="privacy" title="19. Privacy and data protection">
            <p>
              Your use of AgroSense is also governed by our Privacy
              Policy, which explains how we collect, use, store and
              protect personal data.
            </p>
            <p>
              We handle personal data in accordance with applicable
              data protection laws, including the Kenya Data Protection
              Act, 2019, where applicable.
            </p>
            <p>
              Where a farm or business uses AgroSense to process
              personal data about its employees, customers, suppliers
              or other individuals, that organisation remains
              responsible for determining its obligations under
              applicable data protection laws.
            </p>
            <p>
              Read our{" "}
              <Link
                href="/privacy"
                className="font-semibold text-[#A56C16] underline decoration-[#E8AD4A]/50 underline-offset-4 hover:text-[#85530D]"
              >
                Privacy Policy
              </Link>{" "}
              for more information.
            </p>
          </Section>

          <Section id="changes" title="20. Changes to these Terms">
            <p>
              We may revise these Terms from time to time to reflect
              changes to the Platform, our business practices or
              applicable legal requirements.
            </p>
            <p>
              When we make material changes, we will take reasonable
              steps to notify users, such as displaying a notice on
              the Platform or sending an account-related communication.
            </p>
            <p>
              The updated Terms will include a revised effective date.
              Your continued use of AgroSense after the updated Terms
              take effect will be subject to those Terms, to the extent
              permitted by law.
            </p>
          </Section>

          <Section id="law" title="21. Governing law and disputes">
            <p>
              These Terms are governed by the laws of Kenya.
            </p>
            <p>
              If you have a concern or dispute relating to AgroSense,
              we encourage you to contact us first so that we can
              attempt to resolve the issue constructively.
            </p>
            <p>
              If the dispute cannot be resolved informally, it may
              be referred to the courts with appropriate jurisdiction
              in Kenya, subject to applicable law.
            </p>
            <p>
              Nothing in this section prevents you from exercising
              any statutory right or using a dispute resolution
              process available to you under applicable law.
            </p>
          </Section>

          <Section id="contact" title="22. Contact us">
            <p>
              If you have questions about these Terms, need help with
              your account or wish to raise a concern, contact us
              using the details below.
            </p>

            <div className="mt-5 rounded-xl border border-[#EAE7E0] bg-[#FAF9F6] p-5">
              <p className="font-semibold text-[#17243A]">
                [AGROSENSE LEGAL OPERATOR NAME]
              </p>
              <p className="mt-2">
                Email: [OFFICIAL SUPPORT EMAIL ADDRESS]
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
              Thank you for using AgroSense.
            </p>

            <div className="flex flex-wrap gap-5 text-sm font-medium">
              <Link
                href="/privacy"
                className="text-[#687386] transition hover:text-[#A56C16]"
              >
                Privacy Policy
              </Link>
              <Link
                href="/cookies"
                className="text-[#687386] transition hover:text-[#A56C16]"
              >
                Cookie Policy
              </Link>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
