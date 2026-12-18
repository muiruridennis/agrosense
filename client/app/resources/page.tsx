
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bird,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Egg,
  GraduationCap,
  Lightbulb,
  Package,
  Search,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Users,
  WalletCards,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Poultry Farming Resources & Guides | AgroSense",
  description:
    "Explore practical learning topics for poultry farmers, from flock management and egg production to farm records, inventory and business operations.",
};

const resourceCategories = [
  {
    number: "01",
    title: "Flock management",
    description:
      "Learn about flock organization, bird population records, mortality tracking and managing poultry houses.",
    icon: Bird,
    topics: ["Flock records", "Bird population", "Mortality tracking"],
  },
  {
    number: "02",
    title: "Egg production",
    description:
      "Understand daily egg collection, production records, egg grading and the importance of consistent monitoring.",
    icon: Egg,
    topics: ["Egg collection", "Production records", "Egg classification"],
  },
  {
    number: "03",
    title: "Poultry health",
    description:
      "Explore general learning topics around flock health observations, vaccination planning and farm health records.",
    icon: ShieldCheck,
    topics: ["Health observations", "Vaccination records", "Farm hygiene"],
  },
  {
    number: "04",
    title: "Feed & inventory",
    description:
      "Understand inventory organization, feed management, stock monitoring and the role of good supply records.",
    icon: Package,
    topics: ["Feed management", "Stock records", "Inventory planning"],
  },
  {
    number: "05",
    title: "Farm business",
    description:
      "Learn about farm expenses, revenue records, sales activity and the business side of poultry farming.",
    icon: WalletCards,
    topics: ["Farm expenses", "Sales records", "Business planning"],
  },
  {
    number: "06",
    title: "Farm management",
    description:
      "Explore practical approaches to team responsibilities, daily workflows, record keeping and operational oversight.",
    icon: Users,
    topics: ["Team management", "Daily routines", "Farm records"],
  },
];

const learningPrinciples = [
  {
    icon: ClipboardList,
    title: "Keep useful records",
    description:
      "Consistent records help make everyday farm activities easier to understand and review.",
  },
  {
    icon: TrendingUp,
    title: "Look beyond individual activities",
    description:
      "Production, inventory, sales and costs are connected. Understanding those relationships gives a broader view of the business.",
  },
  {
    icon: Lightbulb,
    title: "Learn and improve",
    description:
      "Good farm management develops through observation, informed decisions and consistent improvement.",
  },
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#A77932]">
      <span className="h-px w-7 bg-current" />
      {children}
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="max-w-2xl">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="font-[var(--font-fraunces)] text-3xl leading-[1.12] tracking-tight text-[#17243A] sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      {description && (
        <p className="mt-5 text-base leading-8 text-[#6E716F]">
          {description}
        </p>
      )}
    </div>
  );
}

export default function ResourcesPage() {
  return (
    <main className="overflow-hidden bg-[#FAFAF7]">
      {/* HERO */}
      <section className="relative isolate border-b border-[#EDEBE4]">
        <div className="absolute inset-0 -z-10">
          <div className="absolute -right-32 -top-20 h-[430px] w-[430px] rounded-full bg-[#EEE5D3]/50 blur-3xl" />
          <div className="absolute -bottom-40 -left-20 h-[350px] w-[350px] rounded-full bg-[#E9EEE4]/60 blur-3xl" />
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.05fr_0.95fr] lg:px-12 lg:py-32">
          <div>
            <Eyebrow>AGROSENSE RESOURCES</Eyebrow>

            <h1 className="max-w-3xl font-[var(--font-fraunces)] text-5xl leading-[1.05] tracking-tight text-[#17243A] sm:text-6xl lg:text-[68px]">
              Knowledge for
              <span className="block text-[#A77932]">
                better farming.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-[#6E716F] sm:text-lg">
              Poultry farming is a continuous learning process. Explore
              practical topics covering flock management, production, health,
              inventory and the business of running a farm.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a
                href="#explore"
                className="inline-flex items-center justify-center gap-3 rounded-full bg-[#17243A] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#263B59]"
              >
                Explore topics
                <ArrowRight size={17} />
              </a>
              <Link
                href="/features"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#DCD9D0] px-7 py-4 text-sm font-semibold text-[#394453] transition hover:border-[#A77932] hover:bg-white"
              >
                Explore AgroSense
                <ArrowUpRight size={16} />
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-[#858982]">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-[#728B62]" />
                Practical learning topics
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-[#728B62]" />
                Poultry business focused
              </span>
            </div>
          </div>

          {/* EDITORIAL HERO COMPOSITION */}
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -right-6 -top-6 h-40 w-40 rounded-full bg-[#E9D9B8]/40 blur-3xl" />

            <div className="relative rounded-[26px] border border-[#E7E4DB] bg-white p-5 shadow-[0_30px_80px_rgba(23,36,58,0.09)] sm:p-7">
              <div className="flex items-center justify-between border-b border-[#EEECE6] pb-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#17243A] text-[#E8AD4A]">
                    <BookOpen size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#17243A]">
                      Learning hub
                    </p>
                    <p className="text-[10px] text-[#92958F]">
                      Poultry knowledge
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#EEF3E9] px-3 py-1.5 text-[10px] font-semibold text-[#55774C]">
                  Explore
                </span>
              </div>

              <div className="py-6">
                <p className="text-xs text-[#92958F]">Explore by subject</p>
                <h2 className="mt-1 font-[var(--font-fraunces)] text-2xl text-[#17243A]">
                  Understand your farm.
                </h2>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  {[
                    { icon: Bird, title: "Flock management" },
                    { icon: Egg, title: "Egg production" },
                    { icon: ShieldCheck, title: "Poultry health" },
                    { icon: Package, title: "Inventory" },
                    { icon: WalletCards, title: "Farm business" },
                    { icon: Users, title: "Team operations" },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="flex items-center gap-3 rounded-xl border border-[#EEECE6] bg-[#FBFAF7] p-3"
                      >
                        <Icon
                          size={17}
                          className="shrink-0 text-[#A77932]"
                        />
                        <span className="text-[11px] font-semibold leading-4 text-[#394453]">
                          {item.title}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-[#17243A] p-5 text-white">
                <div className="flex items-center gap-2">
                  <Lightbulb size={16} className="text-[#E8AD4A]" />
                  <p className="text-xs font-semibold">A practical mindset</p>
                </div>
                <p className="mt-2 text-xs leading-6 text-white/65">
                  Better decisions begin with useful information and a
                  willingness to keep learning.
                </p>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-4 hidden rounded-2xl border border-[#E7E4DB] bg-white px-5 py-4 shadow-lg sm:block">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F4F0E6] text-[#A77932]">
                  <GraduationCap size={19} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#17243A]">
                    Learn continuously
                  </p>
                  <p className="mt-1 text-[10px] text-[#92958F]">
                    Build stronger farm practices
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="mx-auto max-w-7xl px-6 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24">
          <SectionHeading
            eyebrow="A PLACE TO LEARN"
            title="Better farm management begins with better information."
          />

          <div className="max-w-2xl">
            <p className="text-lg leading-9 text-[#59616A]">
              Running a poultry business requires more than knowing how to
              raise birds. It also requires understanding production, keeping
              records, managing resources and making business decisions.
            </p>

            <p className="mt-5 text-base leading-8 text-[#858982]">
              Our resource hub is organized around these practical areas. The
              goal is to make relevant learning easier to find as we develop
              useful educational material for the poultry farming community.
            </p>
          </div>
        </div>
      </section>

      {/* TOPIC CATEGORIES */}
      <section
        id="explore"
        className="scroll-mt-20 border-y border-[#EDEBE4] bg-white"
      >
        <div className="mx-auto max-w-7xl px-6 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
          <SectionHeading
            eyebrow="EXPLORE BY TOPIC"
            title="The knowledge behind better farm operations."
            description="Explore the subjects that matter across the poultry business. These categories provide a foundation for practical guides and learning resources."
          />

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {resourceCategories.map((category) => {
              const Icon = category.icon;

              return (
                <article
                  key={category.number}
                  className="group rounded-2xl border border-[#EAE8E1] bg-[#FAFAF7] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#D8C8A8] hover:bg-white hover:shadow-[0_18px_45px_rgba(23,36,58,0.06)] sm:p-8"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F2EEE4] text-[#A77932] transition group-hover:bg-[#17243A] group-hover:text-[#E8AD4A]">
                      <Icon size={22} strokeWidth={1.7} />
                    </div>
                    <span className="font-[var(--font-fraunces)] text-2xl text-[#D6C6A8]">
                      {category.number}
                    </span>
                  </div>

                  <h3 className="mt-7 text-lg font-semibold text-[#17243A]">
                    {category.title}
                  </h3>

                  <p className="mt-3 min-h-[84px] text-sm leading-7 text-[#858982]">
                    {category.description}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {category.topics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-full border border-[#E6E2D8] bg-white px-3 py-1.5 text-[10px] font-medium text-[#73776F]"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>

                  <div className="mt-7 flex items-center justify-between border-t border-[#EAE8E1] pt-5">
                    <span className="text-xs font-semibold text-[#A77932]">
                      Learning category
                    </span>
                    <ArrowUpRight
                      size={17}
                      className="text-[#A77932] transition group-hover:translate-x-1 group-hover:-translate-y-1"
                    />
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-8 rounded-2xl border border-[#EAE8E1] bg-[#F8F6F0] p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div className="flex items-start gap-3">
              <BookOpen
                size={19}
                className="mt-0.5 shrink-0 text-[#A77932]"
              />
              <div>
                <p className="text-sm font-semibold text-[#17243A]">
                  Building a useful knowledge library
                </p>
                <p className="mt-1 text-xs leading-6 text-[#858982]">
                  These are learning categories, not published articles. More
                  educational content can be added as it becomes available.
                </p>
              </div>
            </div>
            <span className="mt-4 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[#A77932] sm:mt-0">
              More content to come
            </span>
          </div>
        </div>
      </section>

      {/* LEARNING APPROACH */}
      <section className="mx-auto max-w-7xl px-6 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-24">
          <div>
            <Eyebrow>OUR APPROACH TO LEARNING</Eyebrow>
            <h2 className="font-[var(--font-fraunces)] text-4xl leading-tight tracking-tight text-[#17243A] sm:text-5xl">
              Knowledge should lead to better everyday practices.
            </h2>
            <p className="mt-6 text-base leading-8 text-[#6E716F]">
              The most useful information is information that helps people
              understand their work and improve how they manage it.
            </p>
            <p className="mt-5 text-base leading-8 text-[#858982]">
              We approach farm management as a connected process: observe,
              record, understand and improve.
            </p>
          </div>

          <div className="space-y-3">
            {learningPrinciples.map((principle, index) => {
              const Icon = principle.icon;

              return (
                <div
                  key={principle.title}
                  className="flex gap-5 rounded-2xl border border-[#EAE8E1] bg-white p-6 sm:p-7"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F4F0E6] text-[#A77932]">
                    <Icon size={21} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.15em] text-[#A77932]">
                      0{index + 1}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-[#17243A]">
                      {principle.title}
                    </h3>
                    <p className="mt-2 text-sm leading-7 text-[#858982]">
                      {principle.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRODUCT CONNECTION */}
      <section className="border-y border-[#EDEBE4] bg-[#F4F2EB]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 sm:px-8 sm:py-24 lg:grid-cols-[1fr_0.8fr] lg:gap-20 lg:px-12 lg:py-28">
          <div>
            <Eyebrow>FROM KNOWLEDGE TO PRACTICE</Eyebrow>
            <h2 className="font-[var(--font-fraunces)] text-4xl leading-tight tracking-tight text-[#17243A] sm:text-5xl">
              Put better farm management into practice.
            </h2>
            <p className="mt-6 max-w-xl text-base leading-8 text-[#6E716F]">
              Learning is valuable. Having a practical system to organize
              everyday farm activities makes it easier to put that knowledge
              into action.
            </p>

            <Link
              href="/features"
              className="mt-8 inline-flex items-center gap-3 text-sm font-semibold text-[#A77932] transition hover:gap-4"
            >
              Discover what AgroSense can do
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="rounded-[24px] border border-[#E5E1D7] bg-white p-7 shadow-[0_20px_60px_rgba(23,36,58,0.05)] sm:p-9">
            <div className="flex items-center gap-3 border-b border-[#EEECE6] pb-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#17243A] text-[#E8AD4A]">
                <Sprout size={20} />
              </div>
              <div>
                <p className="text-sm font-bold text-[#17243A]">
                  AgroSense
                </p>
                <p className="text-[10px] text-[#92958F]">
                  Practical farm management
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {[
                ["Learn", "Understand the principles behind good practices."],
                ["Record", "Capture what happens on your farm."],
                ["Review", "Keep information organized and accountable."],
                ["Improve", "Use what you learn to guide better decisions."],
              ].map(([title, description], index) => (
                <div key={title} className="flex items-start gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F2EEE4] text-xs font-bold text-[#A77932]">
                    {index + 1}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#17243A]">
                      {title}
                    </p>
                    <p className="mt-1 text-xs leading-6 text-[#858982]">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-[#17243A] px-7 py-16 sm:px-12 sm:py-20 lg:px-20">
          <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-8 -top-16 h-56 w-56 rounded-full border border-white/10" />

          <div className="relative max-w-2xl">
            <div className="mb-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#E8AD4A]">
              <span className="h-px w-7 bg-current" />
              KEEP MOVING FORWARD
            </div>

            <h2 className="font-[var(--font-fraunces)] text-4xl leading-tight tracking-tight text-white sm:text-5xl">
              Build a better understanding of your farm.
            </h2>

            <p className="mt-5 max-w-xl text-base leading-8 text-white/60">
              Explore the AgroSense platform and discover a more organized way
              to manage your poultry operations.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-3 rounded-full bg-[#E8AD4A] px-7 py-4 text-sm font-semibold text-[#17243A] transition hover:bg-[#F1C36F]"
              >
                Get started with AgroSense
                <ArrowRight size={17} />
              </Link>

              <Link
                href="/features"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-7 py-4 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Explore features
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
