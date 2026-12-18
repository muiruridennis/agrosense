
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CircleHelp,
  Egg,
  Layers3,
  ShieldCheck,
  Sprout,
  Users,
  Warehouse,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Pricing | AgroSense",
  description:
    "Choose an affordable AgroSense plan for your poultry farm. Get flock management, production, inventory, sales and financial visibility in one connected platform.",
  openGraph: {
    title: "AgroSense Pricing",
    description:
      "One connected platform for better poultry farm management. Choose a plan that fits your operation.",
  },
};

type Plan = {
  name: string;
  description: string;
  price: string;
  farms: string;
  users: string;
  popular?: boolean;
  features: string[];
  cta: string;
  href: string;
};

const plans: Plan[] = [
  {
    name: "Starter",
    description: "The essentials for running an organized poultry farm.",
    price: "500",
    farms: "1 farm",
    users: "Up to 3 users",
    features: [
      "Flock and poultry house management",
      "Daily production records",
      "Health and vaccination records",
      "Inventory management",
      "Sales and dispatch management",
      "Financial tracking",
      "Record submission and approvals",
      "Basic farm reports",
    ],
    cta: "Start your free trial",
    href: "/register",
  },
  {
    name: "Growth",
    description: "More room to coordinate your team and understand performance.",
    price: "1,000",
    farms: "1 farm",
    users: "Up to 10 users",
    popular: true,
    features: [
      "Everything in Starter",
      "Larger team capacity",
      "Expanded operational reporting",
      "Production trends and insights",
      "More visibility into farm performance",
      "Priority support",
    ],
    cta: "Choose Growth",
    href: "/register",
  },
  {
    name: "Business",
    description: "One view of multiple farms and the people running them.",
    price: "1,500",
    farms: "Up to 3 farms",
    users: "Up to 20 users in total",
    features: [
      "Everything in Growth",
      "Manage up to 3 farms",
      "20 users shared across all farms",
      "Consolidated multi-farm dashboard",
      "Cross-farm reporting",
      "Centralized operational oversight",
    ],
    cta: "Choose Business",
    href: "/register",
  },
];

const coreModules = [
  {
    icon: Egg,
    title: "Flock management",
    description: "Keep flock information and population records organized.",
  },
  {
    icon: Sprout,
    title: "Production management",
    description: "Capture daily egg production and monitor farm activity.",
  },
  {
    icon: ShieldCheck,
    title: "Health management",
    description: "Maintain health observations and vaccination records.",
  },
  {
    icon: Layers3,
    title: "Inventory management",
    description: "Track farm supplies, stock movements and inventory.",
  },
  {
    icon: Warehouse,
    title: "Sales and dispatch",
    description: "Connect sales activity with the movement of farm products.",
  },
  {
    icon: Users,
    title: "Team and finance",
    description: "Coordinate farm users and keep financial activity visible.",
  },
];

const faqs = [
  {
    question: "Do I pay per bird?",
    answer:
      "No. AgroSense subscriptions are priced per farm, not per bird. You can manage your flock as it grows without a subscription charge for every additional bird.",
  },
  {
    question: "What counts as a farm?",
    answer:
      "A farm represents an operational farm location. Multiple poultry houses and flocks within that farm are managed under the same farm subscription.",
  },
  {
    question: "How does the Business plan work?",
    answer:
      "Business includes up to three farms under one monthly subscription of KSh 1,500. It also includes up to 20 user accounts shared across those farms.",
  },
  {
    question: "Are all the core modules included in every plan?",
    answer:
      "Yes. Every plan includes flock, production, health, inventory, sales, dispatch, finance and team-management capabilities. Higher plans provide additional capacity and broader reporting.",
  },
  {
    question: "What is included in the 30-day free trial?",
    answer:
      "You can explore the full AgroSense experience for 30 days before choosing a paid subscription. You do not need to provide payment details to start the trial.",
  },
  {
    question: "Can I change my plan later?",
    answer:
      "Yes. You can move to a plan that better matches your operation as your needs change. Any change should be reviewed against the farm and user limits of the new plan.",
  },
  {
    question: "Can I pay annually?",
    answer:
      "At launch, AgroSense offers monthly subscriptions only. Annual billing is not currently available.",
  },
  {
    question: "Are there limits on flocks or poultry houses?",
    answer:
      "There are no additional subscription charges based on the number of birds, flocks or poultry houses within your subscribed farm allowance.",
  },
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#9A7437]">
      <span className="h-px w-5 bg-[#C99A49]" />
      {children}
    </span>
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
    <div className="mx-auto max-w-2xl text-center">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-5 font-[var(--font-fraunces)] text-3xl font-medium tracking-tight text-[#17243A] sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 text-base leading-7 text-[#77766F]">
          {description}
        </p>
      )}
    </div>
  );
}

function CheckItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-sm leading-6 text-[#555A60]">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EDF3E9] text-[#55764B]">
        <Check size={12} strokeWidth={2.5} />
      </span>
      <span>{children}</span>
    </li>
  );
}

export default function PricingPage() {
  return (
    <main className="overflow-hidden bg-[#FAF9F6]">
      {/* Hero */}
      <section className="relative px-6 pb-16 pt-20 sm:pb-20 sm:pt-28">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#E8AD4A]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-32 h-80 w-80 rounded-full bg-[#6F8B60]/10 blur-3xl" />

        <div className="relative mx-auto max-w-5xl text-center">
          <Eyebrow>Simple, transparent pricing</Eyebrow>

          <h1 className="mx-auto mt-6 max-w-4xl font-[var(--font-fraunces)] text-4xl font-medium leading-[1.12] tracking-tight text-[#17243A] sm:text-5xl lg:text-6xl">
            Better farm management.
            <span className="block text-[#A47A39]">
              Without complicated pricing.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-[#77766F] sm:text-lg">
            Everything you need to manage your poultry operations in one
            connected platform. Choose a plan that fits your farm and grow
            with confidence.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-sm text-[#62645E]">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E8E4DA] bg-white/80 px-4 py-2">
              <Check size={15} className="text-[#648354]" />
              No per-bird charges
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E8E4DA] bg-white/80 px-4 py-2">
              <Check size={15} className="text-[#648354]" />
              All core modules included
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E8E4DA] bg-white/80 px-4 py-2">
              <Check size={15} className="text-[#648354]" />
              30-day free trial
            </span>
          </div>
        </div>
      </section>

      {/* Pricing cards */}
      <section className="px-6 pb-24">
        <div className="mx-auto grid max-w-6xl items-stretch gap-5 lg:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.name}
              className={`relative flex flex-col rounded-2xl border p-7 ${
                plan.popular
                  ? "border-[#C99A49] bg-white shadow-[0_20px_60px_rgba(23,36,58,0.09)] lg:-mt-3 lg:mb-3"
                  : "border-[#E9E5DC] bg-white/75"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#17243A] px-4 py-1.5 text-xs font-semibold text-white">
                  Most popular
                </div>
              )}

              <div>
                <p className="text-sm font-semibold text-[#9A7437]">
                  {plan.name}
                </p>
                <p className="mt-2 min-h-12 text-sm leading-6 text-[#77766F]">
                  {plan.description}
                </p>

                <div className="mt-7 flex items-baseline gap-1">
                  <span className="text-sm font-medium text-[#77766F]">
                    KSh
                  </span>
                  <span className="font-[var(--font-fraunces)] text-5xl font-medium tracking-tight text-[#17243A]">
                    {plan.price}
                  </span>
                  <span className="text-sm text-[#77766F]">/ month</span>
                </div>

                <p className="mt-2 text-xs text-[#89877F]">
                  Billed monthly per subscription
                </p>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#F7F6F1] p-3">
                  <p className="text-xs text-[#89877F]">Farm capacity</p>
                  <p className="mt-1 text-sm font-semibold text-[#17243A]">
                    {plan.farms}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F6F1] p-3">
                  <p className="text-xs text-[#89877F]">Team capacity</p>
                  <p className="mt-1 text-sm font-semibold text-[#17243A]">
                    {plan.users}
                  </p>
                </div>
              </div>

              <div className="mt-7">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#77766F]">
                  What's included
                </p>
                <ul className="mt-4 space-y-3">
                  {plan.features.map((feature) => (
                    <CheckItem key={feature}>{feature}</CheckItem>
                  ))}
                </ul>
              </div>

              <div className="mt-auto pt-8">
                <Link
                  href={plan.href}
                  className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${
                    plan.popular
                      ? "bg-[#17243A] text-white hover:bg-[#263A59]"
                      : "border border-[#DCD8CE] bg-white text-[#17243A] hover:border-[#C99A49] hover:bg-[#FBF8F0]"
                  }`}
                >
                  {plan.cta}
                  <ArrowRight size={16} />
                </Link>
                <p className="mt-3 text-center text-xs text-[#89877F]">
                  30 days free · No payment details required
                </p>
              </div>
            </article>
          ))}
        </div>

        <p className="mx-auto mt-7 max-w-3xl text-center text-xs leading-6 text-[#89877F]">
          Prices are in Kenyan Shillings (KES). Monthly subscriptions only.
          Business includes up to 3 farms and 20 users shared across those
          farms.
        </p>
      </section>

      {/* Core platform */}
      <section className="border-y border-[#EAE6DD] bg-white px-6 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Included in every plan"
            title="One connected platform for your entire operation."
            description="You shouldn't have to buy separate modules to understand and manage your poultry business. Every AgroSense plan includes the core tools that bring your farm operations together."
          />

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {coreModules.map((module) => {
              const Icon = module.icon;

              return (
                <div
                  key={module.title}
                  className="rounded-2xl border border-[#ECE8DF] bg-[#FAF9F6] p-6"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0EBDD] text-[#9A7437]">
                    <Icon size={21} strokeWidth={1.7} />
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-[#17243A]">
                    {module.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#77766F]">
                    {module.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Fair pricing principles */}
      <section className="px-6 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <Eyebrow>Pricing that grows with your operation</Eyebrow>
              <h2 className="mt-5 font-[var(--font-fraunces)] text-3xl font-medium leading-tight tracking-tight text-[#17243A] sm:text-4xl">
                Grow your flock.
                <span className="block text-[#A47A39]">
                  Not your subscription bill.
                </span>
              </h2>
              <p className="mt-5 max-w-lg text-base leading-8 text-[#77766F]">
                Your subscription is based on the number of farms and the
                capacity you need. We don't charge you for every additional
                bird, flock or poultry house.
              </p>
            </div>

            <div className="space-y-4">
              {[
                {
                  title: "No per-bird pricing",
                  description:
                    "Your flock can grow without an extra subscription charge for each bird.",
                },
                {
                  title: "Multiple flocks, one farm subscription",
                  description:
                    "Manage different flocks and poultry houses within the same subscribed farm.",
                },
                {
                  title: "A clear multi-farm option",
                  description:
                    "The Business plan brings up to three farms together under one subscription.",
                },
              ].map((item, index) => (
                <div
                  key={item.title}
                  className="flex gap-4 rounded-2xl border border-[#E9E5DC] bg-white p-5"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EDF3E9] text-sm font-semibold text-[#55764B]">
                    0{index + 1}
                  </div>
                  <div>
                    <h3 className="font-semibold text-[#17243A]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-[#77766F]">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Trial CTA */}
      <section className="px-6 pb-20 sm:pb-24">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[#17243A] px-7 py-14 text-center sm:px-12 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E8AD4A]">
            Start with 30 days
          </p>
          <h2 className="mx-auto mt-5 max-w-2xl font-[var(--font-fraunces)] text-3xl font-medium leading-tight text-white sm:text-4xl">
            See what a more connected farm operation feels like.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#D0D5DE] sm:text-base">
            Explore AgroSense, organize your farm and bring your daily
            operations together. Start your 30-day free trial without
            providing payment details.
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#E8AD4A] px-7 py-3 text-sm font-semibold text-[#17243A] transition hover:bg-[#F0BF68]"
          >
            Get started with AgroSense
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      {/* FAQs */}
      <section className="border-t border-[#EAE6DD] bg-white px-6 py-20 sm:py-24">
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            eyebrow="Questions and answers"
            title="A few things worth knowing."
            description="Clear answers about AgroSense subscriptions, farm limits and getting started."
          />

          <div className="mt-12 divide-y divide-[#ECE8DF] border-y border-[#ECE8DF]">
            {faqs.map((faq) => (
              <details key={faq.question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left">
                  <span className="text-sm font-semibold text-[#17243A] sm:text-base">
                    {faq.question}
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F3ED] text-[#77766F] transition group-open:rotate-45">
                    <CircleHelp size={17} />
                  </span>
                </summary>
                <p className="max-w-2xl pt-4 pr-10 text-sm leading-7 text-[#77766F]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>

          <div className="mt-10 rounded-2xl bg-[#FAF9F6] p-6 text-center">
            <p className="font-semibold text-[#17243A]">
              Still have questions?
            </p>
            <p className="mt-2 text-sm leading-6 text-[#77766F]">
              Learn more about AgroSense and how it supports poultry
              operations.
            </p>
            <Link
              href="/about"
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#9A7437] hover:text-[#17243A]"
            >
              Get to know AgroSense
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
