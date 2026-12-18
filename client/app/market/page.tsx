
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ElementType } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  Egg,
  ExternalLink,
  Factory,
  Info,
  MapPin,
  Newspaper,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Wheat,
  Bird,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Poultry Market Intelligence | AgroSense",
  description:
    "Explore poultry industry insights, market trends, pricing information, research and business opportunities across Kenya.",
  openGraph: {
    title: "AgroSense Market | Understand the Poultry Industry",
    description:
      "Explore insights, market trends and developments shaping Kenya's poultry industry.",
    type: "website",
  },
};

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type MarketArticle = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  publishedAt: string;
  readingTime: string;
  image: string;
  author: string;
};

type PriceCategory = {
  id: string;
  title: string;
  description: string;
  specification: string;
  icon: ElementType;
};

type PriceObservation = {
  id: string;
  category: string;
  productName: string;
  specification: string;
  price: number;
  currency: "KES";
  unit: string;
  location: string;
  observedAt: string;
  source: string;
  verificationStatus: "VERIFIED" | "REPORTED" | "ESTIMATED";
};

// --------------------------------------------------
// EDITORIAL CONTENT
// --------------------------------------------------

// Populate only when genuine, reviewed articles are available.
const featuredArticle: MarketArticle | null = null;

const latestArticles: MarketArticle[] = [];

// --------------------------------------------------
// PRICE INTELLIGENCE DATA
// --------------------------------------------------

const priceCategories: PriceCategory[] = [
  {
    id: "eggs",
    title: "Egg prices",
    description:
      "Explore prices across different egg categories and market specifications.",
    specification: "Tray size and egg classification",
    icon: Egg,
  },
  {
    id: "chicken",
    title: "Chicken prices",
    description:
      "Follow pricing across broilers, kienyeji and other poultry types.",
    specification: "Bird type, size and selling unit",
    icon: Bird,
  },
  {
    id: "feed",
    title: "Poultry feed prices",
    description:
      "Understand the cost of essential poultry production inputs.",
    specification: "Feed type, brand and bag weight",
    icon: Wheat,
  },
];

// Do not populate with invented or unverified market prices.
const priceObservations: PriceObservation[] = [];

// --------------------------------------------------
// MARKET CATEGORIES
// --------------------------------------------------

const categories = [
  {
    title: "Industry insights",
    description:
      "Understand the developments, challenges and changes shaping poultry farming in Kenya.",
    icon: Newspaper,
    label: "Industry",
  },
  {
    title: "Market trends",
    description:
      "Explore developments in poultry production, demand, supply and input costs.",
    icon: TrendingUp,
    label: "Trends",
  },
  {
    title: "Price intelligence",
    description:
      "Follow egg, chicken and poultry feed price observations across different markets.",
    icon: BarChart3,
    label: "Pricing",
  },
  {
    title: "Business opportunities",
    description:
      "Discover ideas and emerging opportunities across the poultry value chain.",
    icon: Sprout,
    label: "Opportunities",
  },
  {
    title: "Industry updates",
    description:
      "Keep up with relevant agricultural announcements, research and sector developments.",
    icon: Factory,
    label: "Updates",
  },
  {
    title: "Reports & research",
    description:
      "Explore research, industry publications and reports that support informed decisions.",
    icon: BookOpen,
    label: "Research",
  },
];

// --------------------------------------------------
// VALUE CHAIN
// --------------------------------------------------

const quickLinks = [
  {
    title: "Egg market",
    description:
      "Production, demand and pricing developments across the egg value chain.",
    icon: Egg,
  },
  {
    title: "Poultry production",
    description:
      "Developments across layers, broilers and kienyeji production.",
    icon: Bird,
  },
  {
    title: "Feed & inputs",
    description:
      "Understand the costs and developments behind poultry production.",
    icon: Wheat,
  },
];

// --------------------------------------------------
// BUSINESS OPPORTUNITIES
// --------------------------------------------------

const opportunityAreas = [
  {
    number: "01",
    title: "Value addition",
    description:
      "Explore ways poultry businesses can create additional value through product handling, processing, packaging and distribution.",
  },
  {
    number: "02",
    title: "Changing consumer demand",
    description:
      "Understand how consumer preferences and purchasing patterns can influence poultry products and business decisions.",
  },
  {
    number: "03",
    title: "Industry developments",
    description:
      "Follow relevant programmes, research, policy developments and events affecting the poultry sector.",
  },
];

// --------------------------------------------------
// CREDIBILITY
// --------------------------------------------------

const principles = [
  {
    number: "01",
    title: "Relevant to farmers",
    description:
      "We focus on information that connects to real poultry farming and business decisions.",
  },
  {
    number: "02",
    title: "Grounded in evidence",
    description:
      "Market information should have identifiable sources, dates and appropriate context.",
  },
  {
    number: "03",
    title: "Easy to understand",
    description:
      "Complex industry developments should be presented in clear, practical language.",
  },
];

// --------------------------------------------------
// SHARED COMPONENTS
// --------------------------------------------------

function Eyebrow({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#A9782E]">
      <span className="h-px w-7 bg-[#D9A44A]" />
      {children}
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  centered = false,
}: {
  eyebrow: string;
  title: string;
  description: string;
  centered?: boolean;
}) {
  return (
    <div className={centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <Eyebrow>{eyebrow}</Eyebrow>

      <h2 className="font-[var(--font-fraunces)] text-3xl font-medium leading-tight tracking-tight text-[#17243A] sm:text-4xl">
        {title}
      </h2>

      <p className="mt-4 text-[15px] leading-7 text-[#77766F]">
        {description}
      </p>
    </div>
  );
}

// --------------------------------------------------
// MARKET CATEGORY CARD
// --------------------------------------------------

function CategoryCard({
  title,
  description,
  icon: Icon,
  label,
}: {
  title: string;
  description: string;
  icon: ElementType;
  label: string;
}) {
  return (
    <div className="group flex h-full flex-col rounded-2xl border border-[#EAE7DF] bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#D9C9A8] hover:shadow-[0_16px_40px_rgba(23,36,58,0.06)]">
      <div className="flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7F3EA] text-[#A9782E] transition-colors group-hover:bg-[#F1E7D4]">
          <Icon size={21} strokeWidth={1.7} />
        </div>

        <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#AAA69B]">
          {label}
        </span>
      </div>

      <h3 className="mt-6 text-lg font-semibold tracking-tight text-[#17243A]">
        {title}
      </h3>

      <p className="mt-2 flex-1 text-sm leading-6 text-[#77766F]">
        {description}
      </p>
    </div>
  );
}

// --------------------------------------------------
// EDITORIAL ARTICLE CARD
// --------------------------------------------------

function ArticleCard({
  article,
}: {
  article: MarketArticle;
}) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-[#EAE7DF] bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(23,36,58,0.07)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#F1EFE8]">
        <Image
          src={article.image}
          alt={article.title}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      <div className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#A9782E]">
            {article.category}
          </span>

          <span className="text-xs text-[#99958A]">
            {article.readingTime}
          </span>
        </div>

        <h3 className="mt-4 font-[var(--font-fraunces)] text-xl font-medium leading-snug text-[#17243A]">
          {article.title}
        </h3>

        <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#77766F]">
          {article.excerpt}
        </p>

        <div className="mt-6 flex items-center justify-between border-t border-[#EAE7DF] pt-4">
          <div>
            <p className="text-xs font-medium text-[#17243A]">
              {article.author}
            </p>

            <p className="mt-1 text-[11px] text-[#99958A]">
              {article.publishedAt}
            </p>
          </div>

          <ArrowUpRight
            size={18}
            className="text-[#A9782E]"
            aria-hidden="true"
          />
        </div>
      </div>
    </article>
  );
}

// --------------------------------------------------
// EDITORIAL SECTION
// --------------------------------------------------

function EditorialSection() {
  const hasArticles = latestArticles.length > 0;

  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <Eyebrow>Market perspectives</Eyebrow>

            <h2 className="font-[var(--font-fraunces)] text-3xl font-medium leading-tight tracking-tight text-[#17243A] sm:text-4xl">
              Insights worth paying attention to.
            </h2>

            <p className="mt-4 text-[15px] leading-7 text-[#77766F]">
              Analysis, industry developments and practical perspectives
              to help you understand the changing poultry business landscape.
            </p>
          </div>

          <span className="inline-flex items-center gap-2 text-xs font-medium text-[#99958A]">
            <Newspaper size={15} />
            Editorial insights
          </span>
        </div>

        {featuredArticle && (
          <div className="mt-12">
            <ArticleCard article={featuredArticle} />
          </div>
        )}

        {hasArticles ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latestArticles.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        ) : (
          <div className="mt-12 rounded-3xl border border-dashed border-[#DCD6C9] bg-[#FAF9F6] px-6 py-16 text-center sm:px-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0E9DC] text-[#A9782E]">
              <BookOpen size={25} strokeWidth={1.6} />
            </div>

            <h3 className="mt-6 font-[var(--font-fraunces)] text-2xl font-medium text-[#17243A]">
              A growing library of market insights.
            </h3>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-[#77766F]">
              We're building a collection of useful poultry industry
              insights, research and market perspectives. New content
              will appear here as it becomes available.
            </p>

            <div className="mt-7 inline-flex items-center gap-2 text-xs font-semibold text-[#A9782E]">
              <CalendarDays size={15} />
              More insights coming as content is published
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// --------------------------------------------------
// PRICE CATEGORY CARD
// --------------------------------------------------

function PriceCategoryCard({
  category,
}: {
  category: PriceCategory;
}) {
  const Icon = category.icon;

  return (
    <div className="rounded-2xl border border-[#EAE7DF] bg-white p-5 transition-colors hover:border-[#D6C6A5]">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F7F3EA] text-[#A9782E]">
        <Icon size={21} strokeWidth={1.7} />
      </div>

      <h3 className="mt-5 font-semibold text-[#17243A]">
        {category.title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-[#77766F]">
        {category.description}
      </p>

      <div className="mt-5 border-t border-[#EAE7DF] pt-4">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A9782E]">
          Data specification
        </p>

        <p className="mt-1 text-xs text-[#77766F]">
          {category.specification}
        </p>
      </div>
    </div>
  );
}

// --------------------------------------------------
// PRICE OBSERVATION CARD
// --------------------------------------------------

function PriceObservationCard({
  observation,
}: {
  observation: PriceObservation;
}) {
  const status = {
    VERIFIED: {
      label: "Verified source",
      className: "bg-[#EAF1E7] text-[#54744B]",
    },
    REPORTED: {
      label: "Reported price",
      className: "bg-[#F7F0DF] text-[#98702F]",
    },
    ESTIMATED: {
      label: "Estimate",
      className: "bg-[#F0ECE6] text-[#77766F]",
    },
  }[observation.verificationStatus];

  return (
    <article className="rounded-2xl border border-[#EAE7DF] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#A9782E]">
          {observation.category}
        </span>

        <span className={`rounded-full px-3 py-1 text-[10px] font-semibold ${status.className}`}>
          {status.label}
        </span>
      </div>

      <h3 className="mt-4 text-lg font-semibold text-[#17243A]">
        {observation.productName}
      </h3>

      <p className="mt-1 text-xs text-[#77766F]">
        {observation.specification}
      </p>

      <div className="mt-5">
        <p className="text-2xl font-semibold tabular-nums text-[#17243A]">
          {new Intl.NumberFormat("en-KE", {
            style: "currency",
            currency: observation.currency,
            maximumFractionDigits: 2,
          }).format(observation.price)}

          <span className="ml-1 text-xs font-normal text-[#77766F]">
            / {observation.unit}
          </span>
        </p>
      </div>

      <div className="mt-5 space-y-3 border-t border-[#EAE7DF] pt-4 text-xs text-[#77766F]">
        <div className="flex items-center gap-2">
          <MapPin size={14} />
          {observation.location}
        </div>

        <div className="flex items-center gap-2">
          <CalendarDays size={14} />
          Observed {observation.observedAt}
        </div>

        <div className="flex items-center gap-2">
          <ShieldCheck size={14} />
          Source: {observation.source}
        </div>
      </div>
    </article>
  );
}

// --------------------------------------------------
// PRICE INTELLIGENCE SECTION
// --------------------------------------------------

function PriceIntelligenceSection() {
  const hasObservations = priceObservations.length > 0;

  return (
    <section className="bg-[#FAF9F6] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-2xl">
            <Eyebrow>Price intelligence</Eyebrow>

            <h2 className="font-[var(--font-fraunces)] text-3xl font-medium leading-tight tracking-tight text-[#17243A] sm:text-4xl">
              Know what is happening in the market.
            </h2>

            <p className="mt-4 text-[15px] leading-7 text-[#77766F]">
              Explore poultry product and input prices with useful context
              about location, product specifications and observation dates.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-[#77766F]">
            <MapPin size={15} className="text-[#A9782E]" />
            Kenya market focus
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {priceCategories.map((category) => (
            <PriceCategoryCard
              key={category.id}
              category={category}
            />
          ))}
        </div>

        <div className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold text-[#17243A]">
                Latest price observations
              </h3>

              <p className="mt-1 text-sm text-[#77766F]">
                Location-specific information with source attribution.
              </p>
            </div>

            <span className="rounded-full border border-[#E4DFD4] bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#77766F]">
              {hasObservations
                ? `${priceObservations.length} observations`
                : "Awaiting market data"}
            </span>
          </div>

          {hasObservations ? (
            <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {priceObservations.map((observation) => (
                <PriceObservationCard
                  key={observation.id}
                  observation={observation}
                />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-3xl border border-dashed border-[#DCD6C9] bg-white px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F7F3EA] text-[#A9782E]">
                <BarChart3 size={25} strokeWidth={1.6} />
              </div>

              <h4 className="mt-5 font-[var(--font-fraunces)] text-2xl font-medium text-[#17243A]">
                Reliable market data starts with good sources.
              </h4>

              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-[#77766F]">
                We are establishing a reliable foundation for poultry
                price information. Observations will appear here when
                their product specifications, locations, dates and
                sources can be properly identified.
              </p>

              <div className="mt-6 inline-flex items-start gap-2 rounded-xl bg-[#F7F5F0] px-4 py-3 text-left">
                <Info
                  size={16}
                  className="mt-0.5 shrink-0 text-[#A9782E]"
                />

                <p className="max-w-md text-xs leading-5 text-[#77766F]">
                  Prices vary by location, product quality, quantity
                  and transaction terms. Always consider the context
                  before comparing quotations.
                </p>
              </div>
            </div>
          )}
        </div>

        <p className="mt-6 text-[11px] leading-5 text-[#99958A]">
          Market observations are not guaranteed transaction prices.
          Each published observation should identify its source and
          the date on which the information was collected.
        </p>
      </div>
    </section>
  );
}

// --------------------------------------------------
// BUSINESS OPPORTUNITIES
// --------------------------------------------------

function BusinessOpportunitiesSection() {
  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <Eyebrow>Opportunities & developments</Eyebrow>

            <h2 className="font-[var(--font-fraunces)] text-3xl font-medium leading-tight tracking-tight text-[#17243A] sm:text-4xl">
              Look beyond today's challenges.
            </h2>

            <p className="mt-5 text-[15px] leading-7 text-[#77766F]">
              The poultry industry continues to evolve. Understanding
              developments across the value chain can help farmers
              recognize opportunities and make better-informed decisions.
            </p>

            <p className="mt-4 text-sm leading-7 text-[#77766F]">
              AgroSense Market brings together relevant industry
              developments, research and business perspectives in one place.
            </p>
          </div>

          <div className="space-y-4">
            {opportunityAreas.map((item) => (
              <div
                key={item.number}
                className="flex gap-5 rounded-2xl border border-[#EAE7DF] p-6 transition-colors hover:border-[#D6C6A5]"
              >
                <span className="font-[var(--font-fraunces)] text-3xl text-[#D9C8A5]">
                  {item.number}
                </span>

                <div className="flex-1">
                  <h3 className="text-base font-semibold text-[#17243A]">
                    {item.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#77766F]">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// --------------------------------------------------
// CREDIBILITY SECTION
// --------------------------------------------------

function CredibilitySection() {
  return (
    <section className="bg-[#F1EFE8] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Our approach"
          title="Useful information. Responsible reporting."
          description="Market information is only useful when people can understand where it comes from and how much confidence to place in it."
          centered
        />

        <div className="mt-14 grid gap-10 md:grid-cols-3">
          {principles.map((principle) => (
            <div key={principle.number}>
              <span className="font-[var(--font-fraunces)] text-4xl text-[#CBB98F]">
                {principle.number}
              </span>

              <h3 className="mt-4 text-lg font-semibold text-[#17243A]">
                {principle.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-[#77766F]">
                {principle.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// --------------------------------------------------
// RESOURCES CONNECTION
// --------------------------------------------------

function ResourcesConnectionSection() {
  return (
    <section className="bg-[#17243A] py-20 sm:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
        <div>
          <Eyebrow>Learn beyond the headlines</Eyebrow>

          <h2 className="font-[var(--font-fraunces)] text-3xl font-medium leading-tight tracking-tight text-white sm:text-4xl">
            Information is useful. Understanding makes it powerful.
          </h2>

          <p className="mt-5 max-w-lg text-[15px] leading-7 text-[#B7C0CC]">
            Market intelligence helps you understand what is happening.
            Practical learning helps you understand how to respond.
            Explore AgroSense Resources for educational guides and
            practical knowledge.
          </p>

          <Link
            href="/resources"
            className="mt-8 inline-flex h-12 items-center gap-3 rounded-full bg-[#E8AD4A] px-7 text-sm font-bold text-[#17243A] transition-colors hover:bg-[#F0C16E]"
          >
            Explore resources
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-7 sm:p-9">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8AD4A]/15 text-[#E8AD4A]">
              <BookOpen size={21} />
            </div>

            <div>
              <p className="text-sm font-semibold text-white">
                Two complementary perspectives
              </p>

              <p className="mt-1 text-xs text-[#AAB5C4]">
                Learn and stay informed
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-6">
            <div className="border-l-2 border-[#E8AD4A] pl-5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#E8AD4A]">
                Market
              </p>

              <p className="mt-2 font-[var(--font-fraunces)] text-2xl text-white">
                Understand what is happening.
              </p>
            </div>

            <div className="border-l-2 border-[#8CA77E] pl-5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#9DB894]">
                Resources
              </p>

              <p className="mt-2 font-[var(--font-fraunces)] text-2xl text-white">
                Learn how to improve.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// --------------------------------------------------
// FINAL CTA
// --------------------------------------------------

function MarketCTA() {
  return (
    <section className="bg-[#FAF9F6] px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-4xl text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1E8D8] text-[#A9782E]">
          <Sprout size={25} />
        </div>

        <h2 className="mt-7 font-[var(--font-fraunces)] text-3xl font-medium leading-tight tracking-tight text-[#17243A] sm:text-5xl">
          Build a better-informed poultry business.
        </h2>

        <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-[#77766F]">
          Combine better farm management with a clearer understanding
          of the industry around you.
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-4">
          <Link
            href="/register"
            className="inline-flex h-12 items-center gap-3 rounded-full bg-[#17243A] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#263A58]"
          >
            Get started with AgroSense
            <ArrowRight size={16} />
          </Link>

          <Link
            href="/features"
            className="inline-flex h-12 items-center gap-2 rounded-full border border-[#DEDAD0] px-7 text-sm font-semibold text-[#17243A] transition-colors hover:border-[#B9A77F]"
          >
            Explore the platform
            <ExternalLink size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}

// --------------------------------------------------
// PAGE
// --------------------------------------------------

export default function MarketPage() {
  return (
    <main className="overflow-hidden bg-[#FAF9F6] text-[#17243A]">

      {/* HERO */}

      <section className="relative isolate">
        <div className="absolute right-[-10%] top-[-20%] -z-10 h-[520px] w-[520px] rounded-full bg-[#E9D8B5]/20 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-28">
          <div>
            <Eyebrow>AgroSense Market · Kenya</Eyebrow>

            <h1 className="max-w-2xl font-[var(--font-fraunces)] text-5xl font-medium leading-[1.08] tracking-tight text-[#17243A] sm:text-6xl lg:text-[68px]">
              Understand the market.
              <span className="block text-[#A9782E]">
                See the bigger picture.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-[#77766F] sm:text-lg">
              Explore the insights, trends and developments shaping
              Kenya's poultry industry. Better information helps
              farmers make more informed business decisions.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <a
                href="#explore"
                className="inline-flex h-12 items-center justify-center gap-3 rounded-full bg-[#17243A] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#263A58]"
              >
                Explore the market
                <ArrowRight size={16} />
              </a>

              <Link
                href="/resources"
                className="inline-flex h-12 items-center gap-2 px-3 text-sm font-semibold text-[#17243A] transition-colors hover:text-[#A9782E]"
              >
                Visit resources
                <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-[#EAE7DF] pt-6">
              <div className="flex items-center gap-2 text-xs font-medium text-[#77766F]">
                <span className="h-2 w-2 rounded-full bg-[#78936D]" />
                Kenya-focused
              </div>

              <div className="flex items-center gap-2 text-xs font-medium text-[#77766F]">
                <span className="h-2 w-2 rounded-full bg-[#D9A44A]" />
                Industry insights
              </div>

              <div className="flex items-center gap-2 text-xs font-medium text-[#77766F]">
                <span className="h-2 w-2 rounded-full bg-[#78936D]" />
                Practical information
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[550px]">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-[#EDE5D5]/70 blur-2xl" />

            <div className="relative overflow-hidden rounded-[2rem] border border-[#EAE7DF] bg-white p-3 shadow-[0_30px_80px_rgba(23,36,58,0.12)]">
              <div className="relative overflow-hidden rounded-[1.5rem]">
                <div className="relative aspect-[4/3] bg-[#EDE5D5]">
                  <Image
                    src="/images/market/poultry-market-hero.jpg"
                    alt="Poultry farmer examining eggs at a farm"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 550px"
                    className="object-cover"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-[#17243A]/80 via-transparent to-transparent" />

                  <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F1C878]">
                      The bigger picture
                    </span>

                    <p className="mt-2 max-w-sm font-[var(--font-fraunces)] text-2xl leading-tight text-white sm:text-3xl">
                      Better insight begins with better information.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x divide-[#EAE7DF] py-5">
                <div className="px-3 text-center">
                  <Newspaper className="mx-auto text-[#A9782E]" size={19} />
                  <p className="mt-2 text-[11px] font-semibold text-[#17243A]">
                    Insights
                  </p>
                </div>

                <div className="px-3 text-center">
                  <TrendingUp className="mx-auto text-[#A9782E]" size={19} />
                  <p className="mt-2 text-[11px] font-semibold text-[#17243A]">
                    Trends
                  </p>
                </div>

                <div className="px-3 text-center">
                  <BarChart3 className="mx-auto text-[#A9782E]" size={19} />
                  <p className="mt-2 text-[11px] font-semibold text-[#17243A]">
                    Intelligence
                  </p>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-4 hidden rounded-2xl border border-[#EAE7DF] bg-white px-5 py-4 shadow-lg sm:block">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3F0E7] text-[#A9782E]">
                  <Sprout size={20} />
                </div>

                <div>
                  <p className="text-xs font-bold text-[#17243A]">
                    Built around agriculture
                  </p>

                  <p className="mt-1 text-[10px] text-[#99958A]">
                    Focused on poultry farming
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTRODUCTION */}

      <section className="border-y border-[#EAE7DF] bg-white py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-20">
          <div>
            <Eyebrow>Why market intelligence matters</Eyebrow>

            <h2 className="font-[var(--font-fraunces)] text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
              Your farm doesn't operate in isolation.
            </h2>
          </div>

          <div>
            <p className="text-base leading-8 text-[#77766F]">
              Poultry businesses are influenced by more than what
              happens inside the farm. Feed costs, changing demand,
              product prices, regulations and industry developments
              all shape the decisions farmers make.
            </p>

            <p className="mt-4 text-base leading-8 text-[#77766F]">
              AgroSense Market brings these wider developments into
              one place, helping farmers stay informed and understand
              the environment in which their businesses operate.
            </p>
          </div>
        </div>
      </section>

      {/* MARKET CATEGORIES */}

      <section
        id="explore"
        className="scroll-mt-24 py-20 sm:py-28"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading
            eyebrow="Explore the market"
            title="Information that moves the industry forward."
            description="Explore the areas that matter to poultry farmers, from industry developments and market movements to pricing information and new business opportunities."
          />

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <CategoryCard
                key={category.title}
                {...category}
              />
            ))}
          </div>
        </div>
      </section>

      {/* EDITORIAL INSIGHTS */}

      <EditorialSection />

      {/* PRICE INTELLIGENCE */}

      <PriceIntelligenceSection />

      {/* POULTRY VALUE CHAIN */}

      <section className="bg-[#F1EFE8] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div>
              <Eyebrow>Follow what matters</Eyebrow>

              <h2 className="font-[var(--font-fraunces)] text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
                A closer look at the poultry value chain.
              </h2>

              <p className="mt-5 max-w-lg text-[15px] leading-7 text-[#77766F]">
                Different parts of poultry farming face different
                market pressures. We organize information around
                the areas that influence production and business
                performance.
              </p>
            </div>

            <div className="grid gap-3">
              {quickLinks.map(({ title, description, icon: Icon }) => (
                <div
                  key={title}
                  className="flex items-center gap-5 rounded-2xl border border-[#E3DFD5] bg-white p-5 transition-colors hover:border-[#D6C6A5]"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F7F3EA] text-[#A9782E]">
                    <Icon size={21} strokeWidth={1.7} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-[#17243A]">
                      {title}
                    </h3>

                    <p className="mt-1 text-sm leading-6 text-[#77766F]">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BUSINESS OPPORTUNITIES */}

      <BusinessOpportunitiesSection />

      {/* CREDIBILITY */}

      <CredibilitySection />

      {/* RESOURCES CONNECTION */}

      <ResourcesConnectionSection />

      {/* FINAL CTA */}

      <MarketCTA />

    </main>
  );
}
