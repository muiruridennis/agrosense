
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bird,
  Boxes,
  ChartNoAxesCombined,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Egg,
  HeartPulse,
  Layers3,
  Package,
  ShieldCheck,
  ShoppingBasket,
  Truck,
  Users,
  WalletCards,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Features | AgroSense",
  description:
    "Manage poultry flocks, egg production, health records, inventory, sales and farm finances with one connected poultry management platform.",
};

const capabilities = [
  {
    number: "01",
    eyebrow: "FLOCK MANAGEMENT",
    title: "Know what is happening with every flock.",
    description:
      "Keep flock information organized from placement through the production cycle. Understand population changes and maintain a reliable history of daily farm activity.",
    points: [
      "Organize flocks by farm and poultry house.",
      "Track bird populations and flock details.",
      "Record mortality and culling.",
      "Maintain a history of flock activity.",
    ],
    icon: Bird,
    visual: "flock",
  },
  {
    number: "02",
    eyebrow: "PRODUCTION MANAGEMENT",
    title: "Turn daily egg collection into useful information.",
    description:
      "Capture production consistently and understand what your flocks are producing. Keep egg collection records structured and accessible.",
    points: [
      "Record daily egg collection.",
      "Capture morning, afternoon and evening production.",
      "Track trays and loose eggs.",
      "Configure egg grades to match your farm's classification.",
    ],
    icon: Egg,
    visual: "production",
  },
  {
    number: "03",
    eyebrow: "HEALTH MANAGEMENT",
    title: "Keep important health information in one place.",
    description:
      "Give your team a consistent way to record health observations and vaccination activities, helping managers maintain better visibility of flock care.",
    points: [
      "Record flock health observations.",
      "Maintain vaccination records.",
      "Keep health information separate from daily production records.",
      "Make important observations visible to the responsible team.",
    ],
    icon: HeartPulse,
    visual: "health",
  },
  {
    number: "04",
    eyebrow: "INVENTORY MANAGEMENT",
    title: "Understand the supplies your farm depends on.",
    description:
      "Organize the inventory that supports daily poultry operations. Maintain clearer stock records and improve visibility into supplies that need attention.",
    points: [
      "Manage farm inventory items.",
      "Keep track of stock movements.",
      "Monitor feed and other essential supplies.",
      "Identify stock issues that need attention.",
    ],
    icon: Boxes,
    visual: "inventory",
  },
  {
    number: "05",
    eyebrow: "SALES & DISPATCH",
    title: "Connect what you sell with what leaves the farm.",
    description:
      "Bring sales and dispatch activities into a more structured workflow. Keep product quantities, customer details and dispatch activity connected.",
    points: [
      "Record farm sales.",
      "Work with farm-defined egg grades.",
      "Prepare and manage dispatches.",
      "Maintain visibility into dispatch status.",
    ],
    icon: Truck,
    visual: "sales",
  },
  {
    number: "06",
    eyebrow: "FINANCE & REPORTING",
    title: "Build a clearer picture of farm performance.",
    description:
      "Bring operational and financial activity closer together. Understand recorded revenue and expenses alongside the activities happening on your farm.",
    points: [
      "Maintain financial transaction records.",
      "Track recorded farm revenue and expenses.",
      "Connect sales activity with financial records.",
      "Use operational information to support better decisions.",
    ],
    icon: WalletCards,
    visual: "finance",
  },
];

function SectionLabel({
  children,
  light = false,
}: {
  children: ReactNode;
  light?: boolean;
}) {
  return (
    <div
      className={`mb-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] ${
        light ? "text-[#E8AD4A]" : "text-[#A77932]"
      }`}
    >
      <span className="h-px w-7 bg-current" />
      {children}
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  light = false,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  light?: boolean;
}) {
  return (
    <div className="max-w-2xl">
      <SectionLabel light={light}>{eyebrow}</SectionLabel>
      <h2
        className={`font-[var(--font-fraunces)] text-3xl leading-[1.12] tracking-tight sm:text-4xl lg:text-5xl ${
          light ? "text-white" : "text-[#17243A]"
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-5 max-w-xl text-base leading-8 ${
            light ? "text-white/65" : "text-[#6E716F]"
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}

function FeatureVisual({ type }: { type: string }) {
  const shell =
    "rounded-2xl border border-[#EAE8E1] bg-white p-5 shadow-[0_12px_40px_rgba(23,36,58,0.05)]";

  const smallLabel = "text-[10px] font-semibold uppercase tracking-wider text-[#92958F]";

  if (type === "flock") {
    return (
      <div className={`${shell} rotate-[1deg]`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={smallLabel}>Flock overview</p>
            <p className="mt-1 text-sm font-semibold text-[#17243A]">Layer Flock 001</p>
          </div>
          <span className="rounded-full bg-[#EEF4E9] px-3 py-1 text-[10px] font-semibold text-[#55774C]">
            Active
          </span>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#F8F7F3] p-4">
            <Bird className="mb-3 h-4 w-4 text-[#A77932]" />
            <p className="text-2xl font-semibold text-[#17243A]">1,373</p>
            <p className="mt-1 text-xs text-[#858982]">Current birds</p>
          </div>
          <div className="rounded-xl bg-[#F8F7F3] p-4">
            <Activity className="mb-3 h-4 w-4 text-[#A77932]" />
            <p className="text-2xl font-semibold text-[#17243A]">Daily</p>
            <p className="mt-1 text-xs text-[#858982]">Record keeping</p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-[#EEECE6] pt-4">
          <span className="text-xs text-[#858982]">Population history</span>
          <span className="text-xs font-medium text-[#55774C]">View records</span>
        </div>
      </div>
    );
  }

  if (type === "production") {
    return (
      <div className={`${shell} -rotate-[1deg]`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={smallLabel}>Egg collection</p>
            <p className="mt-1 text-sm font-semibold text-[#17243A]">Daily production</p>
          </div>
          <Egg className="h-5 w-5 text-[#A77932]" />
        </div>
        <div className="mt-5 space-y-3">
          {[
            ["Morning collection", "18 trays", 75],
            ["Afternoon collection", "12 trays", 52],
            ["Evening collection", "8 trays", 35],
          ].map(([label, value, width]) => (
            <div key={label as string}>
              <div className="mb-2 flex justify-between text-xs">
                <span className="text-[#6E716F]">{label}</span>
                <span className="font-semibold text-[#17243A]">{value}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#F0EEE8]">
                <div
                  className="h-full rounded-full bg-[#D8A34B]"
                  style={{ width: `${width}%` }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-5 border-t border-[#EEECE6] pt-4 text-[11px] text-[#92958F]">
          Illustrative production data
        </p>
      </div>
    );
  }

  if (type === "health") {
    return (
      <div className={shell}>
        <div className="flex items-center justify-between">
          <div>
            <p className={smallLabel}>Flock care</p>
            <p className="mt-1 text-sm font-semibold text-[#17243A]">Health records</p>
          </div>
          <HeartPulse className="h-5 w-5 text-[#A77932]" />
        </div>
        <div className="mt-5 space-y-3">
          {[
            ["Health observation", "Recorded"],
            ["Vaccination activity", "Documented"],
            ["Flock follow-up", "Review"],
          ].map(([label, status], index) => (
            <div
              key={label}
              className="flex items-center justify-between rounded-xl bg-[#F8F7F3] px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#A77932]">
                  {index === 0 ? <Activity size={15} /> : index === 1 ? <ShieldCheck size={15} /> : <ClipboardCheck size={15} />}
                </span>
                <span className="text-xs font-medium text-[#394453]">{label}</span>
              </div>
              <span className="text-[10px] text-[#7B8179]">{status}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "inventory") {
    return (
      <div className={`${shell} rotate-[1deg]`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={smallLabel}>Farm supplies</p>
            <p className="mt-1 text-sm font-semibold text-[#17243A]">Inventory snapshot</p>
          </div>
          <Package className="h-5 w-5 text-[#A77932]" />
        </div>
        <div className="mt-5 space-y-3">
          {[
            ["Layer feed", "Stock item"],
            ["Vaccination supplies", "Stock item"],
            ["Farm equipment", "Stock item"],
          ].map(([name, type]) => (
            <div
              key={name}
              className="flex items-center justify-between border-b border-[#EEECE6] pb-3 last:border-0 last:pb-0"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F7F4EC] text-[#A77932]">
                  <Boxes size={16} />
                </span>
                <span className="text-xs font-medium text-[#394453]">{name}</span>
              </div>
              <span className="text-[10px] text-[#92958F]">{type}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "sales") {
    return (
      <div className={shell}>
        <div className="flex items-center justify-between">
          <div>
            <p className={smallLabel}>Order fulfilment</p>
            <p className="mt-1 text-sm font-semibold text-[#17243A]">Dispatch workflow</p>
          </div>
          <Truck className="h-5 w-5 text-[#A77932]" />
        </div>
        <div className="mt-6 flex items-center gap-2">
          {[
            ["Sale", true],
            ["Prepare", true],
            ["Dispatch", false],
          ].map(([label, complete], index) => (
            <div key={label as string} className="flex flex-1 flex-col items-center gap-2">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full ${
                  complete ? "bg-[#EAF0E5] text-[#55774C]" : "bg-[#F5F2EA] text-[#A77932]"
                }`}
              >
                {complete ? <Check size={17} /> : <Truck size={17} />}
              </div>
              <span className="text-[10px] font-medium text-[#6E716F]">{label}</span>
              {index < 2 && <div className="hidden" />}
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-xl bg-[#F8F7F3] p-4">
          <p className="text-xs font-semibold text-[#17243A]">Connected operations</p>
          <p className="mt-1 text-xs leading-5 text-[#858982]">
            Keep sales and dispatch activity organized in one workflow.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`${shell} -rotate-[1deg]`}>
      <div className="flex items-center justify-between">
        <div>
          <p className={smallLabel}>Farm finances</p>
          <p className="mt-1 text-sm font-semibold text-[#17243A]">Financial activity</p>
        </div>
        <ChartNoAxesCombined className="h-5 w-5 text-[#A77932]" />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[#F8F7F3] p-4">
          <p className="text-[10px] text-[#858982]">Revenue records</p>
          <p className="mt-2 text-lg font-semibold text-[#17243A]">Sales</p>
        </div>
        <div className="rounded-xl bg-[#F8F7F3] p-4">
          <p className="text-[10px] text-[#858982]">Expense records</p>
          <p className="mt-2 text-lg font-semibold text-[#17243A]">Costs</p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#EAE8E1] p-3">
        <ChartNoAxesCombined size={16} className="text-[#55774C]" />
        <span className="text-xs text-[#6E716F]">Operational and financial visibility</span>
      </div>
    </div>
  );
}

function CapabilitySection({
  item,
  index,
}: {
  item: (typeof capabilities)[number];
  index: number;
}) {
  const Icon = item.icon;
  const reversed = index % 2 === 1;

  return (
    <section className="py-16 sm:py-20 lg:py-24">
      <div
        className={`grid items-center gap-12 lg:grid-cols-2 lg:gap-20 ${
          reversed ? "lg:[&>*:first-child]:order-2" : ""
        }`}
      >
        <div className="relative">
          <div className="absolute -left-5 -top-5 -z-10 h-32 w-32 rounded-full bg-[#F1EBDD]/60 blur-2xl" />
          <div className="mx-auto max-w-md">
            <FeatureVisual type={item.visual} />
          </div>
          <div className="mx-auto mt-4 max-w-md text-center text-[10px] text-[#A1A198]">
            Illustrative product concept — not live account data.
          </div>
        </div>

        <div className="max-w-xl">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F0E6] text-[#A77932]">
              <Icon size={21} strokeWidth={1.8} />
            </span>
            <span className="text-[11px] font-bold tracking-[0.18em] text-[#A77932]">
              {item.eyebrow}
            </span>
          </div>
          <p className="mb-3 text-xs font-semibold tracking-widest text-[#A1A198]">
            {item.number}
          </p>
          <h3 className="font-[var(--font-fraunces)] text-3xl leading-tight tracking-tight text-[#17243A] sm:text-4xl">
            {item.title}
          </h3>
          <p className="mt-5 text-[15px] leading-8 text-[#6E716F]">
            {item.description}
          </p>
          <ul className="mt-7 space-y-3">
            {item.points.map((point) => (
              <li key={point} className="flex items-start gap-3 text-sm text-[#454C50]">
                <CheckCircle2
                  size={17}
                  className="mt-0.5 shrink-0 text-[#728B62]"
                  strokeWidth={1.8}
                />
                <span className="leading-6">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const workflow = [
  {
    number: "01",
    title: "Capture",
    description:
      "Workers and managers record the daily activities and information happening on the farm.",
    icon: ClipboardCheck,
  },
  {
    number: "02",
    title: "Review",
    description:
      "Submitted records can be reviewed by the responsible manager before they affect approved farm data.",
    icon: ShieldCheck,
  },
  {
    number: "03",
    title: "Understand",
    description:
      "Owners and managers use connected operational information to understand what needs attention.",
    icon: ChartNoAxesCombined,
  },
];

export default function FeaturesPage() {
  return (
    <main className="overflow-hidden bg-[#FAFAF7]">
      {/* HERO */}
      <section className="relative isolate border-b border-[#EDEBE4]">
        <div className="absolute inset-0 -z-10">
          <div className="absolute -right-32 -top-20 h-[440px] w-[440px] rounded-full bg-[#F0E8D7]/50 blur-3xl" />
          <div className="absolute -bottom-40 left-0 h-[360px] w-[360px] rounded-full bg-[#E8EDE3]/60 blur-3xl" />
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.05fr_0.95fr] lg:px-12 lg:py-32">
          <div>
            <SectionLabel>THE AGROSENSE PLATFORM</SectionLabel>
            <h1 className="max-w-3xl font-[var(--font-fraunces)] text-5xl leading-[1.05] tracking-tight text-[#17243A] sm:text-6xl lg:text-[68px]">
              Your poultry business.
              <span className="block text-[#A77932]">Better connected.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-[#6E716F] sm:text-lg">
              From flock management and egg production to inventory, sales and
              finances, AgroSense brings the essential parts of your poultry
              operations into one organized platform.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-3 rounded-full bg-[#17243A] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#263B59]"
              >
                Get started
                <ArrowRight size={17} />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#DCD9D0] px-7 py-4 text-sm font-semibold text-[#394453] transition hover:border-[#A77932] hover:bg-white"
              >
                Discover AgroSense
                <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-[#858982]">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-[#728B62]" />
                Built around poultry operations
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-[#728B62]" />
                Connected farm workflows
              </span>
            </div>
          </div>

          {/* HERO PRODUCT COMPOSITION */}
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -right-6 top-8 h-40 w-40 rounded-full bg-[#E9D9B8]/40 blur-3xl" />
            <div className="relative rounded-[26px] border border-[#E7E4DB] bg-white p-4 shadow-[0_30px_80px_rgba(23,36,58,0.10)] sm:p-6">
              <div className="flex items-center justify-between border-b border-[#EEECE6] pb-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#17243A] text-[#E8AD4A]">
                    <Bird size={19} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#17243A]">AgroSense</p>
                    <p className="text-[10px] text-[#92958F]">Farm operations</p>
                  </div>
                </div>
                <span className="rounded-full bg-[#EEF3E9] px-3 py-1.5 text-[10px] font-semibold text-[#55774C]">
                  Connected view
                </span>
              </div>

              <div className="py-6">
                <p className="text-xs text-[#92958F]">Your farm at a glance</p>
                <p className="mt-1 font-[var(--font-fraunces)] text-2xl text-[#17243A]">
                  Operations overview
                </p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  {[
                    { icon: Bird, label: "Flocks", value: "Management" },
                    { icon: Egg, label: "Production", value: "Collection" },
                    { icon: Package, label: "Inventory", value: "Stock records" },
                    { icon: WalletCards, label: "Finance", value: "Transactions" },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="rounded-2xl border border-[#EEECE6] bg-[#FBFAF7] p-4"
                      >
                        <Icon size={18} className="text-[#A77932]" />
                        <p className="mt-4 text-xs font-semibold text-[#17243A]">
                          {item.label}
                        </p>
                        <p className="mt-1 text-[10px] text-[#92958F]">{item.value}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-[#17243A] p-5 text-white">
                <div className="flex items-center gap-2">
                  <Activity size={16} className="text-[#E8AD4A]" />
                  <p className="text-xs font-semibold">One connected operation</p>
                </div>
                <p className="mt-2 text-xs leading-6 text-white/65">
                  Bring daily farm records, team activity and business operations
                  together.
                </p>
              </div>
              <p className="mt-4 text-center text-[10px] text-[#A1A198]">
                Illustrative platform composition
              </p>
            </div>

            <div className="absolute -bottom-7 -left-5 hidden rounded-2xl border border-[#E7E4DB] bg-white px-5 py-4 shadow-lg sm:block">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF3E9] text-[#55774C]">
                  <Users size={18} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#17243A]">Your farm team</p>
                  <p className="mt-1 text-[10px] text-[#92958F]">Organized responsibilities</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="mx-auto max-w-7xl px-6 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24">
          <SectionHeading
            eyebrow="MORE THAN RECORD KEEPING"
            title="A better way to run the moving parts of your farm."
          />
          <div className="max-w-2xl">
            <p className="text-lg leading-9 text-[#59616A]">
              Poultry farming involves many connected activities. Bird
              populations affect production. Production connects to inventory
              and sales. Sales connect to dispatch and financial records.
            </p>
            <p className="mt-5 text-base leading-8 text-[#858982]">
              When these activities are managed separately, it becomes harder
              to see the bigger picture. AgroSense is designed to bring them
              closer together, giving your team a more consistent way to
              capture information and manage daily operations.
            </p>
          </div>
        </div>
      </section>

      {/* CAPABILITIES */}
      <section className="border-y border-[#EDEBE4] bg-white">
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
          <div className="max-w-2xl pt-20 sm:pt-24">
            <SectionHeading
              eyebrow="THE PLATFORM"
              title="Everything has a place. Every operation has a purpose."
              description="Explore the core capabilities that help bring your poultry operations together."
            />
          </div>

          <div className="divide-y divide-[#EEECE6]">
            {capabilities.map((item, index) => (
              <CapabilitySection key={item.number} item={item} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* WORKFLOW */}
      <section className="relative overflow-hidden bg-[#17243A] py-24 sm:py-28">
        <div className="absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full border border-white/[0.06]" />
        <div className="absolute -right-20 -top-20 h-[320px] w-[320px] rounded-full border border-white/[0.06]" />

        <div className="relative mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
          <SectionHeading
            eyebrow="HOW IT WORKS"
            title="From daily activity to better operational visibility."
            description="AgroSense supports a structured flow of information so farm teams can capture, review and use records more consistently."
            light
          />

          <div className="mt-16 grid gap-5 md:grid-cols-3">
            {workflow.map((step, index) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="relative rounded-2xl border border-white/10 bg-white/[0.045] p-7 transition hover:bg-white/[0.075]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-[var(--font-fraunces)] text-3xl text-[#E8AD4A]">
                      {step.number}
                    </span>
                    <Icon size={22} className="text-white/55" />
                  </div>
                  <h3 className="mt-9 text-xl font-semibold text-white">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-white/60">
                    {step.description}
                  </p>
                  {index < workflow.length - 1 && (
                    <div className="absolute -right-4 top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-[#17243A] text-[#E8AD4A] md:flex">
                      <ArrowRight size={15} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.04] p-6 sm:flex sm:items-center sm:justify-between sm:gap-8">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8AD4A]/15 text-[#E8AD4A]">
                <Layers3 size={21} />
              </div>
              <div>
                <h3 className="font-semibold text-white">Designed for multiple farms</h3>
                <p className="mt-2 max-w-xl text-sm leading-6 text-white/60">
                  Keep farm operations organized across your farms while
                  maintaining the appropriate access and responsibilities for
                  each team.
                </p>
              </div>
            </div>
            <span className="mt-5 inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-[#E8AD4A] sm:mt-0">
              Multi-farm management
              <Check size={15} />
            </span>
          </div>
        </div>
      </section>

      {/* TEAM MANAGEMENT */}
      <section className="mx-auto max-w-7xl px-6 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-24">
          <div>
            <SectionLabel>BUILT FOR YOUR TEAM</SectionLabel>
            <h2 className="font-[var(--font-fraunces)] text-4xl leading-tight tracking-tight text-[#17243A] sm:text-5xl">
              Give everyone a role. Keep everyone accountable.
            </h2>
            <p className="mt-6 text-base leading-8 text-[#6E716F]">
              Farm operations depend on people working together. AgroSense
              supports different responsibilities so the right people can
              contribute while farm owners and managers retain oversight.
            </p>
            <div className="mt-8 space-y-5">
              {[
                {
                  role: "Owner",
                  description: "Oversee farm operations and manage the farm team.",
                },
                {
                  role: "Manager",
                  description: "Coordinate activities and review submitted records.",
                },
                {
                  role: "Worker",
                  description: "Capture daily farm information and submit records.",
                },
              ].map((item) => (
                <div key={item.role} className="flex gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F2EEE4] text-[#A77932]">
                    <Users size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#17243A]">
                      {item.role}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-[#858982]">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative rounded-[28px] border border-[#EAE8E1] bg-white p-6 shadow-[0_24px_70px_rgba(23,36,58,0.07)] sm:p-9">
            <div className="flex items-center justify-between border-b border-[#EEECE6] pb-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#A77932]">
                  Record workflow
                </p>
                <h3 className="mt-2 text-lg font-semibold text-[#17243A]">
                  Daily flock record
                </h3>
              </div>
              <ClipboardCheck className="text-[#A77932]" size={23} />
            </div>
            <div className="mt-6 space-y-4">
              <div className="rounded-xl bg-[#F8F7F3] p-4">
                <p className="text-[10px] text-[#92958F]">Created by</p>
                <p className="mt-1 text-sm font-semibold text-[#17243A]">
                  Farm worker
                </p>
                <p className="mt-1 text-xs text-[#858982]">
                  Daily activity captured
                </p>
              </div>
              <div className="flex justify-center">
                <div className="h-5 w-px bg-[#DCD9D0]" />
              </div>
              <div className="rounded-xl border border-[#E7E4DB] p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-[#92958F]">Next step</p>
                    <p className="mt-1 text-sm font-semibold text-[#17243A]">
                      Submitted for review
                    </p>
                  </div>
                  <span className="rounded-full bg-[#F6F0E3] px-3 py-1 text-[10px] font-semibold text-[#A77932]">
                    Review
                  </span>
                </div>
              </div>
              <div className="flex justify-center">
                <div className="h-5 w-px bg-[#DCD9D0]" />
              </div>
              <div className="rounded-xl bg-[#EEF3E9] p-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="text-[#55774C]" size={19} />
                  <div>
                    <p className="text-sm font-semibold text-[#35533C]">
                      Manager approval
                    </p>
                    <p className="mt-1 text-xs text-[#6F856A]">
                      Approved records update relevant farm data.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <p className="mt-5 text-center text-[10px] text-[#A1A198]">
              Illustrative record workflow
            </p>
          </div>
        </div>
      </section>

      {/* CLOSING CTA */}
      <section className="px-6 pb-20 sm:px-8 lg:px-12 lg:pb-28">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-[#F0EBDD] px-7 py-16 sm:px-12 sm:py-20 lg:px-20">
          <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full border border-[#D9CCB2]/70" />
          <div className="absolute -right-8 -top-16 h-56 w-56 rounded-full border border-[#D9CCB2]/70" />

          <div className="relative max-w-2xl">
            <SectionLabel>TAKE THE NEXT STEP</SectionLabel>
            <h2 className="font-[var(--font-fraunces)] text-4xl leading-tight tracking-tight text-[#17243A] sm:text-5xl">
              Bring your poultry operations together.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-8 text-[#6E716F]">
              Give your farm a more organized way to manage daily activities,
              keep records and understand what is happening across your
              operations.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-3 rounded-full bg-[#17243A] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#263B59]"
              >
                Get started with AgroSense
                <ArrowRight size={17} />
              </Link>
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-full border border-[#D4C9B4] px-7 py-4 text-sm font-semibold text-[#394453] transition hover:bg-white/60"
              >
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
