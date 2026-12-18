
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bird,
  CheckCircle2,
  Compass,
  Eye,
  Heart,
  Layers3,
  Lightbulb,
  ShieldCheck,
  Sprout,
  Target,
  Users,
} from "lucide-react";

export const metadata: Metadata = {
  title: "About AgroSense | Technology for Better Poultry Operations",
  description:
    "Discover the thinking behind AgroSense and our vision for more organized, connected and informed poultry farming.",
};

const principles = [
  {
    number: "01",
    title: "Built around real operations",
    description:
      "Technology should reflect the realities of running a poultry business. We focus on practical workflows that help farm teams manage everyday activities.",
    icon: Sprout,
  },
  {
    number: "02",
    title: "Clarity over complexity",
    description:
      "Useful information should be easy to capture, understand and act on. We believe good software should simplify work, not create more of it.",
    icon: Eye,
  },
  {
    number: "03",
    title: "Connected by design",
    description:
      "Farm activities do not happen in isolation. Flock management, production, inventory, sales and finances should contribute to a clearer operational picture.",
    icon: Layers3,
  },
  {
    number: "04",
    title: "Built on accountability",
    description:
      "Good operations depend on reliable records, clear responsibilities and appropriate oversight. We believe the software supporting a farm should reinforce these practices.",
    icon: ShieldCheck,
  },
];

const audiences = [
  {
    role: "Farm owners",
    description:
      "Gain a broader view of farm activities, understand what needs attention and maintain oversight across your operations.",
    icon: Target,
  },
  {
    role: "Farm managers",
    description:
      "Coordinate daily activities, review team submissions and maintain more consistent farm records.",
    icon: Compass,
  },
  {
    role: "Farm workers",
    description:
      "Capture daily farm activities through structured workflows that make information easier to record and share.",
    icon: Users,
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

export default function AboutPage() {
  return (
    <main className="overflow-hidden bg-[#FAFAF7]">
      {/* HERO */}
      <section className="relative isolate border-b border-[#EDEBE4]">
        <div className="absolute inset-0 -z-10">
          <div className="absolute -right-32 -top-24 h-[460px] w-[460px] rounded-full bg-[#EEE5D3]/50 blur-3xl" />
          <div className="absolute -bottom-40 -left-24 h-[400px] w-[400px] rounded-full bg-[#E9EEE4]/60 blur-3xl" />
        </div>

        <div className="mx-auto max-w-7xl px-6 pb-20 pt-20 sm:px-8 sm:pb-28 sm:pt-28 lg:px-12 lg:pb-32">
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <div>
              <Eyebrow>ABOUT AGROSENSE</Eyebrow>

              <h1 className="max-w-3xl font-[var(--font-fraunces)] text-5xl leading-[1.05] tracking-tight text-[#17243A] sm:text-6xl lg:text-[68px]">
                Better farming starts with
                <span className="block text-[#A77932]">
                  better understanding.
                </span>
              </h1>

              <p className="mt-7 max-w-xl text-base leading-8 text-[#6E716F] sm:text-lg">
                We are building AgroSense around a simple idea: poultry
                businesses deserve technology that helps them organize their
                operations, understand their information and make more
                informed decisions.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/features"
                  className="inline-flex items-center justify-center gap-3 rounded-full bg-[#17243A] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#263B59]"
                >
                  Explore the platform
                  <ArrowRight size={17} />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#DCD9D0] px-7 py-4 text-sm font-semibold text-[#394453] transition hover:border-[#A77932] hover:bg-white"
                >
                  Get started
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>

            {/* Editorial image composition */}
            <div className="relative mx-auto w-full max-w-lg">
              <div className="absolute -right-6 -top-6 h-40 w-40 rounded-full bg-[#E9D9B8]/40 blur-3xl" />

              <div className="relative overflow-hidden rounded-[28px] border border-[#E7E4DB] bg-white p-3 shadow-[0_30px_80px_rgba(23,36,58,0.10)]">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-[#E8E5DA]">
                  <div className="absolute inset-0 bg-gradient-to-t from-[#17243A]/80 via-transparent to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="px-8 text-center">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/90 text-[#17243A] shadow-lg">
                        <Bird size={34} strokeWidth={1.5} />
                      </div>
                      <p className="mt-5 text-sm font-semibold text-[#17243A]">
                        Agriculture deserves thoughtful technology.
                      </p>
                      <p className="mt-2 text-xs leading-5 text-[#6E716F]">
                        Practical tools for everyday poultry operations.
                      </p>
                    </div>
                  </div>
                  <div className="absolute bottom-6 left-6 right-6">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E8AD4A]">
                      Our perspective
                    </p>
                    <p className="mt-2 font-[var(--font-fraunces)] text-2xl leading-tight text-white sm:text-3xl">
                      Technology should work for the people doing the work.
                    </p>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-5 -left-4 hidden rounded-2xl border border-[#E7E4DB] bg-white p-4 shadow-lg sm:block">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF3E9] text-[#55774C]">
                    <Sprout size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#17243A]">
                      Practical innovation
                    </p>
                    <p className="mt-1 text-[10px] text-[#92958F]">
                      Designed around farm operations
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* THE PROBLEM */}
      <section className="mx-auto max-w-7xl px-6 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24">
          <SectionHeading
            eyebrow="WHY AGROSENSE"
            title="Poultry farming is a business of many moving parts."
            description="Managing birds is only one part of running a poultry business."
          />

          <div className="max-w-2xl">
            <p className="text-lg leading-9 text-[#59616A]">
              Every day brings a collection of activities: monitoring flocks,
              recording egg production, managing supplies, looking after bird
              health, handling sales and keeping financial records.
            </p>

            <p className="mt-5 text-base leading-8 text-[#858982]">
              When information is spread across notebooks, disconnected
              spreadsheets and separate processes, keeping track of the bigger
              picture becomes difficult. Important details can be harder to
              find, and coordinating a team requires additional effort.
            </p>

            <p className="mt-5 text-base leading-8 text-[#858982]">
              We believe technology can help make these activities more
              organized and the information behind them more useful.
            </p>
          </div>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-3">
          {[
            {
              number: "01",
              title: "Scattered information",
              description:
                "Operational details can live in different places, making it harder to see the whole picture.",
            },
            {
              number: "02",
              title: "Disconnected activities",
              description:
                "Production, inventory, sales and finances influence each other but are often managed separately.",
            },
            {
              number: "03",
              title: "Limited visibility",
              description:
                "Without consistent records, owners and managers have a harder time understanding what needs attention.",
            },
          ].map((item) => (
            <div
              key={item.number}
              className="rounded-2xl border border-[#EAE8E1] bg-white p-7"
            >
              <p className="font-[var(--font-fraunces)] text-3xl text-[#C7A66D]">
                {item.number}
              </p>
              <h3 className="mt-6 text-base font-semibold text-[#17243A]">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-7 text-[#858982]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* PURPOSE */}
      <section className="border-y border-[#EDEBE4] bg-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-20 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-20 lg:px-12 lg:py-28">
          <div className="relative overflow-hidden rounded-[26px] bg-[#17243A] p-8 sm:p-12">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/10" />
            <div className="absolute -right-4 -top-4 h-40 w-40 rounded-full border border-white/10" />

            <div className="relative">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E8AD4A]/15 text-[#E8AD4A]">
                <Target size={23} />
              </div>
              <p className="mt-10 text-[10px] font-bold uppercase tracking-[0.2em] text-[#E8AD4A]">
                Our mission
              </p>
              <h2 className="mt-4 font-[var(--font-fraunces)] text-3xl leading-tight text-white sm:text-4xl">
                Make poultry business management more organized, connected and
                informed.
              </h2>
              <p className="mt-6 text-sm leading-7 text-white/60">
                We aim to give poultry businesses practical digital tools that
                help their people manage everyday operations with greater
                clarity.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-center py-3">
            <Eyebrow>OUR VISION</Eyebrow>
            <h2 className="font-[var(--font-fraunces)] text-4xl leading-tight tracking-tight text-[#17243A] sm:text-5xl">
              A more informed future for poultry farming.
            </h2>
            <p className="mt-6 text-base leading-8 text-[#6E716F]">
              We envision poultry businesses where important operational
              information is easier to capture, understand and use. Where
              decisions are supported by reliable records, teams work with
              clearer responsibilities and business activities are easier to
              coordinate.
            </p>
            <p className="mt-5 text-base leading-8 text-[#858982]">
              AgroSense is our contribution towards that future: a platform
              that brings essential poultry operations closer together.
            </p>
          </div>
        </div>
      </section>

      {/* PRINCIPLES */}
      <section className="mx-auto max-w-7xl px-6 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <SectionHeading
          eyebrow="WHAT GUIDES US"
          title="The thinking behind what we build."
          description="Good software is not only about features. It is about the decisions behind those features and the value they create in everyday work."
        />

        <div className="mt-14 grid gap-4 sm:grid-cols-2">
          {principles.map((principle) => {
            const Icon = principle.icon;

            return (
              <article
                key={principle.number}
                className="group rounded-2xl border border-[#EAE8E1] bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(23,36,58,0.06)] sm:p-9"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F4F0E6] text-[#A77932] transition group-hover:bg-[#17243A] group-hover:text-[#E8AD4A]">
                    <Icon size={22} strokeWidth={1.7} />
                  </div>
                  <span className="font-[var(--font-fraunces)] text-2xl text-[#D6C6A8]">
                    {principle.number}
                  </span>
                </div>

                <h3 className="mt-8 text-lg font-semibold text-[#17243A]">
                  {principle.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-[#858982]">
                  {principle.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* WHO WE BUILD FOR */}
      <section className="border-y border-[#EDEBE4] bg-[#F4F2EB]">
        <div className="mx-auto max-w-7xl px-6 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
            <SectionHeading
              eyebrow="PEOPLE FIRST"
              title="Better operations begin with the people behind them."
              description="A poultry business is a team effort. The people managing the farm, coordinating activities and recording daily work all contribute to its success."
            />

            <div className="space-y-3">
              {audiences.map((audience, index) => {
                const Icon = audience.icon;

                return (
                  <div
                    key={audience.role}
                    className="flex gap-5 rounded-2xl border border-[#E5E1D7] bg-white p-6 sm:p-7"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F4F0E6] text-[#A77932]">
                      <Icon size={20} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold tracking-[0.16em] text-[#A77932]">
                        0{index + 1}
                      </p>
                      <h3 className="mt-1 text-base font-semibold text-[#17243A]">
                        {audience.role}
                      </h3>
                      <p className="mt-2 text-sm leading-7 text-[#858982]">
                        {audience.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* CLOSING */}
      <section className="px-6 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-[#17243A] px-7 py-16 sm:px-12 sm:py-20 lg:px-20">
          <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-8 -top-16 h-56 w-56 rounded-full border border-white/10" />

          <div className="relative max-w-2xl">
            <div className="mb-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#E8AD4A]">
              <span className="h-px w-7 bg-current" />
              THE AGROSENSE JOURNEY
            </div>

            <h2 className="font-[var(--font-fraunces)] text-4xl leading-tight tracking-tight text-white sm:text-5xl">
              Let's build better poultry operations.
            </h2>

            <p className="mt-5 max-w-xl text-base leading-8 text-white/60">
              Whether you manage one poultry house or multiple farms, AgroSense
              is designed to help bring your everyday operations into better
              focus.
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
