
import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  ChevronRight,
  Mail,
  ExternalLink,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | AgroSense",
  description:
    "Learn how AgroSense collects, uses, stores and protects personal data in accordance with Kenya's Data Protection Act, 2019.",
};

const sections = [
  { id: "introduction", title: "1. Introduction" },
  { id: "who-we-are", title: "2. Who We Are" },
  { id: "information-we-collect", title: "3. Information We Collect" },
  { id: "how-we-use-data", title: "4. How We Use Your Information" },
  { id: "lawful-basis", title: "5. Lawful Basis for Processing" },
  { id: "roles", title: "6. Our Role as Controller and Processor" },
  { id: "sharing", title: "7. Sharing Your Information" },
  { id: "international-transfers", title: "8. International Data Transfers" },
  { id: "retention", title: "9. Data Retention" },
  { id: "security", title: "10. Data Security" },
  { id: "breaches", title: "11. Personal Data Breaches" },
  { id: "your-rights", title: "12. Your Data Protection Rights" },
  { id: "children", title: "13. Children's Privacy" },
  { id: "third-party", title: "14. Third-Party Services" },
  { id: "changes", title: "15. Changes to This Policy" },
  { id: "complaints", title: "16. Complaints and Regulatory Contact" },
  { id: "contact", title: "17. Contact Us" },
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
      className="scroll-mt-28 border-b border-[#EAE8E2] py-8 last:border-0"
    >
      <h2 className="mb-4 text-xl font-bold tracking-tight text-[#17243A] sm:text-2xl">
        {title}
      </h2>
      <div className="space-y-4 text-[14px] leading-7 text-[#5F6979] sm:text-[15px]">
        {children}
      </div>
    </section>
  );
}

function Subheading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="pt-2 text-base font-semibold text-[#25344B]">
      {children}
    </h3>
  );
}

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#FAFAF8]">
      {/* Hero */}
      <section className="border-b border-[#EAE8E2] bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-12 pt-32 sm:px-6 lg:px-8 lg:pb-16 lg:pt-40">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#E9E3D5] bg-[#F8F4EB] px-3 py-1.5 text-xs font-semibold text-[#98702C]">
              <ShieldCheck className="h-4 w-4" />
              Privacy & Data Protection
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-[#17243A] sm:text-5xl lg:text-[56px]">
              Privacy Policy
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-8 text-[#687386] sm:text-lg">
              Your information matters. This policy explains how AgroSense
              collects, uses, stores and protects personal information when
              you use our poultry farm management platform.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#87909D]">
              <span>
                Effective date:{" "}
                <strong className="text-[#465267]">
                  [PUBLICATION DATE]
                </strong>
              </span>
              <span>
                Last updated:{" "}
                <strong className="text-[#465267]">
                  18 December 2026
                </strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[260px_minmax(0,760px)] lg:gap-16 lg:px-8 lg:py-16">
        {/* Table of contents */}
        <aside className="lg:sticky lg:top-28 lg:h-fit">
          <div className="rounded-2xl border border-[#EAE8E2] bg-white p-5">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-[#87909D]">
              On this page
            </p>

            <nav aria-label="Privacy policy contents">
              <ul className="space-y-2.5">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="group flex items-start gap-2 text-[12px] leading-5 text-[#687386] transition-colors hover:text-[#B47B25]"
                    >
                      <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-40 transition-transform group-hover:translate-x-0.5" />
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="mt-5 rounded-2xl border border-[#E9E3D5] bg-[#F8F4EB] p-5">
            <Mail className="mb-3 h-5 w-5 text-[#A8792B]" />
            <h3 className="text-sm font-bold text-[#17243A]">
              Privacy questions?
            </h3>
            <p className="mt-2 text-xs leading-6 text-[#697385]">
              Contact our team for questions about your personal information
              or data protection rights.
            </p>
            <a
              href="mailto:privacy@[YOUR_DOMAIN]"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#A8792B] hover:text-[#17243A]"
            >
              Contact privacy team
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </aside>

        {/* Policy content */}
        <article className="min-w-0 rounded-2xl border border-[#EAE8E2] bg-white px-6 py-3 sm:px-10">
          <div className="border-b border-[#EAE8E2] py-8">
            <p className="text-sm leading-7 text-[#687386]">
              AgroSense is committed to respecting your privacy and protecting
              personal data. This policy describes our data handling practices
              in connection with our website and platform.
            </p>
          </div>

          <Section id="introduction" title="1. Introduction">
            <p>
              Welcome to AgroSense. AgroSense is a poultry farm management
              platform that helps poultry businesses manage flock records,
              production, inventory, sales, dispatch and financial operations.
            </p>
            <p>
              This Privacy Policy explains how we collect, use, store, share
              and protect personal data when you visit our website, register
              an account or use our services.
            </p>
            <p>
              We are committed to complying with the Constitution of Kenya,
              the Data Protection Act, 2019, and applicable data protection
              regulations.
            </p>
            <p>
              Where consent is required, we will obtain it separately.
              Simply using AgroSense does not constitute consent to every
              possible processing activity.
            </p>
          </Section>

          <Section id="who-we-are" title="2. Who We Are">
            <p>
              AgroSense is operated by the legal entity or individual
              identified below.
            </p>
            <div className="rounded-xl bg-[#FAFAF8] p-5">
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="font-semibold text-[#17243A]">
                    Legal operator
                  </dt>
                  <dd>[AGROSENSE LEGAL OPERATOR NAME]</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#17243A]">
                    Trading name
                  </dt>
                  <dd>AgroSense</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#17243A]">
                    Registration number
                  </dt>
                  <dd>[BUSINESS REGISTRATION NUMBER, IF APPLICABLE]</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#17243A]">
                    Business address
                  </dt>
                  <dd>[REGISTERED OR BUSINESS ADDRESS, KENYA]</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#17243A]">
                    Privacy contact
                  </dt>
                  <dd>[OFFICIAL PRIVACY EMAIL ADDRESS]</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#17243A]">Website</dt>
                  <dd>[OFFICIAL AGROSENSE DOMAIN]</dd>
                </div>
              </dl>
            </div>
            <p>
              Depending on the processing activity, AgroSense may act as a
              data controller or a data processor under the Data Protection
              Act, 2019.
            </p>
          </Section>

          <Section
            id="information-we-collect"
            title="3. Information We Collect"
          >
            <p>
              The information we collect depends on how you interact with
              AgroSense and the features you use.
            </p>

            <Subheading>3.1 Account and identity information</Subheading>
            <ul className="list-disc space-y-1 pl-5">
              <li>Full name and mobile phone number.</li>
              <li>Email address, where provided.</li>
              <li>Protected authentication credentials.</li>
              <li>Account roles, permissions and verification status.</li>
              <li>Account creation and relevant activity information.</li>
            </ul>

            <Subheading>3.2 Farm and business information</Subheading>
            <p>
              When using AgroSense, you may provide farm and operational
              information, including:
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Farm names, locations and poultry house information.</li>
              <li>Flock types, populations and flock records.</li>
              <li>Egg production and collection records.</li>
              <li>Mortality, culling and health observations.</li>
              <li>Vaccination and other farm health records.</li>
              <li>Feed, water and inventory information.</li>
              <li>Sales, customers, suppliers and dispatch records.</li>
              <li>Expenses, revenue and other financial records.</li>
            </ul>
            <p>
              Some of these records may contain personal information relating
              to workers, customers, suppliers and other identifiable
              individuals.
            </p>

            <Subheading>3.3 Farm members and employee information</Subheading>
            <p>
              Farm owners and authorised managers may invite workers and
              other members to access a farm workspace. Information may
              include names, phone numbers, account identifiers, membership
              details, assigned roles and audit records.
            </p>
            <p>
              The farm business is responsible for ensuring that it has an
              appropriate lawful basis for providing other people's personal
              information to AgroSense and for providing any required privacy
              information to those individuals.
            </p>

            <Subheading>3.4 Technical and usage information</Subheading>
            <ul className="list-disc space-y-1 pl-5">
              <li>IP address and connection information.</li>
              <li>Browser, device and operating system information.</li>
              <li>Login timestamps and authentication events.</li>
              <li>Security and application audit logs.</li>
              <li>Application errors and performance diagnostics.</li>
            </ul>

            <Subheading>3.5 Communications and support</Subheading>
            <p>
              We may collect information you provide when contacting us,
              including support requests, feedback and correspondence.
            </p>

            <Subheading>3.6 Payment information</Subheading>
            <p>
              If paid services or payment integrations are introduced, we
              may process transaction references, payment status and
              relevant billing information. External payment providers may
              separately process payment details under their own privacy
              terms.
            </p>
          </Section>

          <Section id="how-we-use-data" title="4. How We Use Your Information">
            <p>We may use personal data to:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>Create and administer user accounts.</li>
              <li>Verify phone numbers and authenticate users.</li>
              <li>Provide farm and poultry management functionality.</li>
              <li>Manage farm memberships, roles and access permissions.</li>
              <li>Support flock, production and inventory workflows.</li>
              <li>Support sales, dispatch and financial workflows.</li>
              <li>Send essential account and service notifications.</li>
              <li>Respond to support requests and enquiries.</li>
              <li>Maintain platform security and prevent misuse.</li>
              <li>Maintain audit records and system integrity.</li>
              <li>Diagnose technical issues and improve reliability.</li>
              <li>Comply with legal and regulatory obligations.</li>
              <li>Establish, exercise or defend legal claims.</li>
            </ul>
            <p>
              We will not process personal data for incompatible purposes
              without an appropriate lawful basis.
            </p>
          </Section>

          <Section id="lawful-basis" title="5. Lawful Basis for Processing">
            <p>
              We process personal data only where an applicable lawful basis
              exists under the Data Protection Act, 2019.
            </p>

            <Subheading>5.1 Contractual necessity</Subheading>
            <p>
              Processing necessary to create accounts, provide requested
              platform services and administer customer relationships.
            </p>

            <Subheading>5.2 Legal obligations</Subheading>
            <p>
              Processing necessary to comply with applicable legal,
              regulatory or record-keeping requirements.
            </p>

            <Subheading>5.3 Consent</Subheading>
            <p>
              Where consent is the appropriate basis, we will request it
              for the specified purpose. You may withdraw consent, subject
              to applicable law. Withdrawal does not affect processing
              carried out lawfully before withdrawal.
            </p>

            <Subheading>5.4 Legitimate interests</Subheading>
            <p>
              Where permitted by law, we may process information for
              legitimate interests such as platform security, fraud
              prevention, service reliability and business administration,
              while considering the rights and freedoms of affected
              individuals.
            </p>
          </Section>

          <Section id="roles" title="6. Our Role as Controller and Processor">
            <p>
              AgroSense may act as a data controller or a data processor
              depending on who determines the purposes and means of
              processing.
            </p>

            <Subheading>6.1 When AgroSense is the controller</Subheading>
            <p>
              We generally act as a data controller for account registration,
              authentication, platform administration, customer support,
              service communications and security operations that we
              determine for our own purposes.
            </p>

            <Subheading>6.2 When AgroSense is the processor</Subheading>
            <p>
              A farm business may act as the controller for personal
              information it enters about its workers, customers, suppliers
              and other contacts.
            </p>
            <p>
              Where AgroSense processes that information on the farm
              business's documented instructions, AgroSense may act as
              a data processor.
            </p>
            <p>
              The relevant farm business is responsible for determining
              the lawful purposes of that processing and providing required
              privacy information to the affected individuals. AgroSense
              will process the information in accordance with applicable
              law and the relevant data processing agreement.
            </p>
          </Section>

          <Section id="sharing" title="7. Sharing Your Information">
            <p>
              We do not sell personal data. We may share information where
              necessary for the operation of AgroSense, including:
            </p>

            <Subheading>7.1 Service providers</Subheading>
            <p>
              We may use third-party providers for cloud hosting,
              infrastructure, database operations, SMS verification,
              email delivery, technical diagnostics and other essential
              services.
            </p>
            <p>
              These providers may process personal information on our
              behalf under appropriate contractual and data protection
              safeguards.
            </p>

            <Subheading>7.2 Authorised farm members</Subheading>
            <p>
              Farm owners, managers and other authorised members may
              access information according to their assigned roles,
              permissions and the functionality of the platform.
            </p>

            <Subheading>7.3 Legal authorities</Subheading>
            <p>
              We may disclose information where required or authorised
              by applicable law, a valid court order or a lawful request
              from a competent authority.
            </p>

            <Subheading>7.4 Business transfers</Subheading>
            <p>
              Relevant information may be transferred as part of a merger,
              acquisition, restructuring or transfer of business assets,
              subject to applicable data protection requirements.
            </p>
          </Section>

          <Section
            id="international-transfers"
            title="8. International Data Transfers"
          >
            <p>
              Some third-party service providers may store or process
              personal data outside Kenya.
            </p>
            <p>
              Where personal data is transferred outside Kenya, AgroSense
              will comply with applicable requirements of the Data
              Protection Act, 2019, including requirements relating to
              appropriate safeguards, adequate protection and applicable
              consent requirements.
            </p>
            <p>
              We will assess relevant service providers and transfer
              arrangements before using them to process personal data.
            </p>
          </Section>

          <Section id="retention" title="9. Data Retention">
            <p>
              We retain personal data only for as long as necessary for
              the purposes for which it was collected, subject to
              applicable legal obligations.
            </p>
            <p>Retention may depend on:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Whether an account remains active.</li>
              <li>The type and purpose of the information.</li>
              <li>Legal, accounting and regulatory requirements.</li>
              <li>Dispute resolution and legal claims.</li>
              <li>Security, audit and backup requirements.</li>
            </ul>
            <p>
              When information is no longer required, we will take
              appropriate steps to delete, anonymise or securely dispose
              of it, subject to lawful retention requirements.
            </p>
            <p>
              Closing an account does not necessarily mean that all
              associated records can be immediately erased. Some
              information may need to be retained where required by law
              or necessary for legitimate security and legal purposes.
            </p>
          </Section>

          <Section id="security" title="10. Data Security">
            <p>
              We take reasonable technical and organisational measures
              to protect personal data against unauthorised access,
              disclosure, alteration, loss or destruction.
            </p>
            <p>These measures may include:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Authentication and access controls.</li>
              <li>Role-based farm permissions.</li>
              <li>Secure credential handling.</li>
              <li>Secure communication channels.</li>
              <li>Infrastructure and database security.</li>
              <li>Audit logging and security monitoring.</li>
              <li>Backups and recovery procedures.</li>
              <li>Access restrictions and security reviews.</li>
            </ul>
            <p>
              No internet-based service can guarantee absolute security.
              We continually review and improve our safeguards in response
              to identified risks.
            </p>
          </Section>

          <Section id="breaches" title="11. Personal Data Breaches">
            <p>
              If a personal data breach occurs, we will investigate and
              take appropriate steps to contain, assess and address it.
            </p>
            <p>
              Where AgroSense acts as a data controller, we will notify
              the Data Commissioner within the applicable statutory
              period where a breach presents a real risk of harm.
              Where required, affected individuals will also be notified
              within the applicable period.
            </p>
            <p>
              Where AgroSense acts as a data processor, we will notify
              the relevant controller without delay and, where reasonably
              practicable, within 48 hours of becoming aware of the breach.
            </p>
            <p>
              Notifications will contain information required by
              applicable law.
            </p>
          </Section>

          <Section id="your-rights" title="12. Your Data Protection Rights">
            <p>
              Under the Data Protection Act, 2019, you may have the right
              to:
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>Be informed about the use of your personal data.</li>
              <li>Access personal data held about you.</li>
              <li>Object to the processing of your personal data.</li>
              <li>
                Request correction of false, misleading, incomplete or
                inaccurate information.
              </li>
              <li>
                Request deletion or erasure where legally applicable.
              </li>
              <li>Withdraw consent where processing is based on consent.</li>
              <li>Exercise other rights provided by applicable law.</li>
            </ul>

            <Subheading>How to exercise your rights</Subheading>
            <p>
              Send your request to{" "}
              <strong className="text-[#25344B]">
                [OFFICIAL PRIVACY EMAIL ADDRESS]
              </strong>
              . Provide enough information for us to identify the relevant
              account and understand your request.
            </p>
            <p>
              We may need to verify your identity or authority before
              responding. We will respond within the timeframes required
              by applicable law.
            </p>
            <p>
              If you are a worker or another individual whose information
              was entered into AgroSense by a farm business, your request
              may need to be addressed to that farm business as the
              controller. We will assist the relevant controller where
              required by our legal obligations.
            </p>
          </Section>

          <Section id="children" title="13. Children's Privacy">
            <p>
              AgroSense is a business management platform and is not
              designed or intended for independent use by children.
            </p>
            <p>
              Where personal data relating to a child is processed,
              applicable requirements concerning parental or guardian
              involvement and the protection of children's data will apply.
            </p>
          </Section>

          <Section id="third-party" title="14. Third-Party Services">
            <p>
              AgroSense may contain links to third-party websites or
              services. We are not responsible for the privacy practices
              of external services that we do not operate.
            </p>
            <p>
              We encourage users to review the relevant privacy policies
              before providing personal information to third parties.
            </p>
          </Section>

          <Section id="changes" title="15. Changes to This Policy">
            <p>
              We may update this Privacy Policy when our services,
              processing activities or legal obligations change.
            </p>
            <p>
              Where a change materially affects how personal data is
              processed, we will take appropriate steps to communicate
              the change to affected users.
            </p>
            <p>
              The latest version will be published on the AgroSense
              website with its updated date.
            </p>
          </Section>

          <Section
            id="complaints"
            title="16. Complaints and Regulatory Contact"
          >
            <p>
              If you believe your personal data has been handled in a
              manner that violates applicable data protection law,
              you may contact AgroSense using the privacy contact details
              in this Policy.
            </p>
            <p>
              You also have the right to lodge a complaint with the
              Office of the Data Protection Commissioner in Kenya.
            </p>
            <div className="rounded-xl border border-[#EAE8E2] bg-[#FAFAF8] p-5">
              <p className="font-semibold text-[#17243A]">
                Office of the Data Protection Commissioner (ODPC)
              </p>
              <a
                href="https://www.odpc.go.ke/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-[#A8792B] hover:text-[#17243A]"
              >
                Visit ODPC website
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </Section>

          <Section id="contact" title="17. Contact Us">
            <p>
              For questions, concerns or requests relating to this
              Privacy Policy or your personal data, contact us:
            </p>

            <div className="rounded-xl bg-[#F8F4EB] p-5">
              <p className="font-bold text-[#17243A]">AgroSense</p>
              <div className="mt-3 space-y-2 text-sm">
                <p>
                  <strong>Legal operator:</strong>{" "}
                  [AGROSENSE LEGAL OPERATOR NAME]
                </p>
                <p>
                  <strong>Email:</strong>{" "}
                  [OFFICIAL PRIVACY EMAIL ADDRESS]
                </p>
                <p>
                  <strong>Address:</strong>{" "}
                  [REGISTERED OR BUSINESS ADDRESS, KENYA]
                </p>
                <p>
                  <strong>Website:</strong>{" "}
                  [OFFICIAL AGROSENSE DOMAIN]
                </p>
              </div>
            </div>
          </Section>

          {/* Related policies */}
          <div className="py-8">
            <h2 className="text-sm font-bold text-[#17243A]">
              Related legal documents
            </h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/terms"
                className="rounded-lg border border-[#EAE8E2] px-4 py-2 text-xs font-semibold text-[#536074] transition-colors hover:border-[#D9B978] hover:text-[#A8792B]"
              >
                Terms of Service
              </Link>
              <Link
                href="/cookies"
                className="rounded-lg border border-[#EAE8E2] px-4 py-2 text-xs font-semibold text-[#536074] transition-colors hover:border-[#D9B978] hover:text-[#A8792B]"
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
