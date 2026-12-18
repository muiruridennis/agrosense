
import type { ReactNode } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Egg,
  Layers3,
  Package,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

const capabilities = [
  {
    number: "01",
    icon: Layers3,
    title: "Flock management",
    description:
      "Keep track of your flocks, bird populations, mortality, health observations and daily activities.",
    detail: "Know your flocks",
  },
  {
    number: "02",
    icon: Egg,
    title: "Production management",
    description:
      "Record egg production and follow performance patterns to understand what is happening in your poultry houses.",
    detail: "Understand production",
  },
  {
    number: "03",
    icon: Package,
    title: "Inventory management",
    description:
      "Monitor feed, farm supplies and stock movements. Know what is available and what needs attention.",
    detail: "Stay ahead of stock",
  },
  {
    number: "04",
    icon: Wallet,
    title: "Sales and finance",
    description:
      "Bring sales, transactions and financial activity into a connected view of your poultry business.",
    detail: "Understand your business",
  },
];

const audiences = [
  {
    number: "01",
    title: "Farm owners",
    description:
      "Get a clearer picture of your farms, monitor performance and make informed business decisions.",
    icon: TrendingUp,
  },
  {
    number: "02",
    title: "Farm managers",
    description:
      "Coordinate daily activities, review records and keep farm operations moving.",
    icon: ClipboardCheck,
  },
  {
    number: "03",
    title: "Farm workers",
    description:
      "Record assigned farm activities and keep important operational information flowing.",
    icon: Users,
  },
];

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#8A6B3F]">
      <span className="h-px w-7 bg-[#D6A45D]" />
      {children}
    </div>
  );
}

function DashboardPreview() {
  const metrics = [
    {
      label: "Total birds",
      value: "3,373",
      detail: "Across 2 flocks",
      icon: Layers3,
    },
    {
      label: "Egg collection",
      value: "1,082",
      detail: "Illustrative eggs",
      icon: Egg,
    },
    {
      label: "Active flocks",
      value: "2",
      detail: "Across your farms",
      icon: Activity,
    },
    {
      label: "Pending reviews",
      value: "3",
      detail: "Awaiting approval",
      icon: ClipboardCheck,
    },
  ];

  const activities = [
    {
      title: "Flock record submitted",
      description: "Layer 001",
      status: "Submitted",
    },
    {
      title: "Production record approved",
      description: "Layer house",
      status: "Approved",
    },
    {
      title: "Inventory movement recorded",
      description: "Main store",
      status: "Recorded",
    },
  ];

  return (
    <div className="relative mx-auto w-full max-w-[680px]">
      <div className="absolute -inset-6 rounded-[40px] bg-[#DCE3D9]/60 blur-3xl" />

      <div className="relative overflow-hidden rounded-2xl border border-[#E7E5DF] bg-white shadow-[0_35px_100px_-35px_rgba(25,35,45,0.35)]">
        {/* Preview header */}
        <div className="flex items-center justify-between border-b border-[#EEECE7] bg-[#FCFBF9] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1E2A4A] text-white">
              <Sprout size={17} />
            </div>
            <div>
              <p className="text-[11px] font-extrabold tracking-tight text-[#1E2A4A]">
                AgroSense
              </p>
              <p className="text-[8px] text-[#96938B]">Farm workspace</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-[#E6E3DC] bg-white px-3 py-1.5 text-[9px] text-[#77736B] sm:inline-flex">
              Illustrative preview
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E9EBE5] text-[9px] font-bold text-[#385744]">
              FO
            </div>
          </div>
        </div>

        <div className="flex min-h-[390px]">
          {/* Sidebar */}
          <aside className="hidden w-[150px] shrink-0 border-r border-[#EEECE7] bg-[#FAF9F6] p-4 sm:block">
            <p className="mb-3 text-[8px] font-bold uppercase tracking-[0.16em] text-[#A5A198]">
              Workspace
            </p>

            {[
              ["Overview", true],
              ["Farms", false],
              ["Flocks", false],
              ["Production", false],
              ["Inventory", false],
              ["Sales", false],
              ["Finance", false],
            ].map(([label, active]) => (
              <div
                key={label as string}
                className={`mb-1 rounded-md px-2.5 py-2 text-[10px] ${
                  active
                    ? "bg-[#E9EBF0] font-semibold text-[#1E2A4A]"
                    : "text-[#77756E]"
                }`}
              >
                {label}
              </div>
            ))}

            <div className="mt-8 border-t border-[#E9E6DE] pt-4">
              <p className="text-[8px] leading-4 text-[#A19E95]">
                A connected workspace for everyday farm operations.
              </p>
            </div>
          </aside>

          {/* Main dashboard */}
          <div className="min-w-0 flex-1 p-3.5 sm:p-5">
            <div className="mb-5 flex items-center justify-between gap-2">
              <div>
                <p className="text-[9px] text-[#929087]">Overview</p>
                <h3 className="mt-1 text-sm font-bold text-[#24231F] sm:text-base">
                  Farm performance
                </h3>
              </div>

              <div className="rounded-md border border-[#E9E6DE] bg-white px-2.5 py-1.5 text-[9px] text-[#65635D]">
                All farms <span className="ml-1">⌄</span>
              </div>
            </div>

            {/* KPI cards */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {metrics.map(({ label, value, detail, icon: Icon }) => (
                <div
                  key={label}
                  className="min-w-0 rounded-lg border border-[#EEECE7] bg-white p-2.5 sm:p-3"
                >
                  <div className="flex items-center justify-between gap-1">
                    <p className="truncate text-[8px] text-[#929087] sm:text-[9px]">
                      {label}
                    </p>
                    <Icon
                      size={13}
                      className="shrink-0 text-[#7B8C78]"
                    />
                  </div>
                  <p className="mt-2 text-xl font-bold tracking-tight text-[#252B36] sm:text-2xl">
                    {value}
                  </p>
                  <p className="mt-1 truncate text-[8px] text-[#8C897F]">
                    {detail}
                  </p>
                </div>
              ))}
            </div>

            {/* Production chart */}
            <div className="mt-3 rounded-lg border border-[#EEECE7] bg-white p-3 sm:p-4">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold text-[#34332E]">
                    Production activity
                  </p>
                  <p className="mt-1 text-[8px] text-[#96938B]">
                    Illustrative weekly overview
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[8px] text-[#77736B]">
                  <span className="h-2 w-2 rounded-sm bg-[#53715C]" />
                  Egg collection
                </div>
              </div>

              <div className="relative flex h-[112px] items-end gap-1.5 border-b border-[#EEECE7] px-1 sm:gap-2">
                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                  {[0, 1, 2].map((line) => (
                    <div
                      key={line}
                      className="border-t border-dashed border-[#F0EEE9]"
                    />
                  ))}
                </div>

                {[38, 53, 45, 67, 57, 76, 64, 88, 70, 81, 72, 96].map(
                  (height, index) => (
                    <div
                      key={index}
                      className="relative flex-1 rounded-t-[3px] bg-[#53715C]/85 transition-colors hover:bg-[#1E2A4A]"
                      style={{ height: `${height}%` }}
                    />
                  ),
                )}
              </div>

              <div className="mt-2 flex justify-between text-[8px] text-[#A19E95]">
                <span>Week 1</span>
                <span>Week 2</span>
                <span>Week 3</span>
                <span>Week 4</span>
              </div>
            </div>

            {/* Activity and attention */}
            <div className="mt-3 grid gap-3 sm:grid-cols-[1.35fr_0.85fr]">
              <div className="rounded-lg border border-[#EEECE7] bg-white p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[10px] font-semibold text-[#34332E]">
                    Recent activity
                  </p>
                  <span className="text-[8px] text-[#96938B]">
                    Farm records
                  </span>
                </div>

                {activities.map((activity) => (
                  <div
                    key={activity.title}
                    className="flex items-center justify-between gap-2 border-t border-[#F1F0EC] py-2"
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6E9678]" />
                      <div className="min-w-0">
                        <p className="truncate text-[9px] font-medium text-[#55534D]">
                          {activity.title}
                        </p>
                        <p className="mt-0.5 text-[8px] text-[#99968E]">
                          {activity.description}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[8px] text-[#66836B]">
                      {activity.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-[#E8E7DD] bg-[#F8F8F3] p-3">
                <div className="flex items-center gap-1.5">
                  <AlertCircle size={12} className="text-[#A17B46]" />
                  <p className="text-[10px] font-semibold text-[#34332E]">
                    Needs attention
                  </p>
                </div>

                <p className="mt-3 text-lg font-bold text-[#1E2A4A]">03</p>
                <p className="text-[8px] leading-4 text-[#77736B]">
                  Illustrative records awaiting manager review.
                </p>

                <div className="mt-3 flex items-center gap-1 text-[8px] font-semibold text-[#53715C]">
                  Review workflow
                  <ArrowUpRight size={11} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Preview disclaimer */}
        <div className="border-t border-[#EEECE7] bg-[#FCFBF9] px-4 py-2">
          <p className="text-center text-[8px] text-[#96938B]">
            Illustrative interface preview — figures and activity are sample data.
          </p>
        </div>
      </div>

      {/* Floating notification */}
      <div className="absolute -bottom-5 -left-3 hidden items-center gap-3 rounded-xl border border-[#E8E5DD] bg-white p-3 shadow-xl sm:flex">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF3EC] text-[#477653]">
          <ShieldCheck size={18} />
        </div>
        <div>
          <p className="text-[10px] font-bold text-[#272821]">
            Structured operations
          </p>
          <p className="mt-0.5 text-[9px] text-[#8A887F]">
            Records with clear accountability.
          </p>
        </div>
      </div>
    </div>
  );
}

function OperationsPreview() {
  const steps = [
    {
      number: "01",
      title: "Capture",
      description: "A worker records daily farm activity.",
      icon: ClipboardCheck,
    },
    {
      number: "02",
      title: "Review",
      description: "A manager checks and approves the record.",
      icon: CheckCircle2,
    },
    {
      number: "03",
      title: "Connect",
      description: "Approved information updates relevant operations.",
      icon: Layers3,
    },
  ];

  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      <div className="absolute -inset-8 rounded-full bg-[#66856A]/20 blur-[90px]" />

      <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#F8F8F5] p-5 shadow-2xl shadow-black/30 sm:p-7">
        <div className="flex items-center justify-between border-b border-[#E9E6DE] pb-4">
          <div>
            <p className="text-[10px] font-semibold text-[#1E2A4A]">
              Farm record workflow
            </p>
            <p className="mt-1 text-[9px] text-[#96938B]">
              From daily activity to reviewed information
            </p>
          </div>
          <div className="rounded-lg bg-[#E9EBE5] p-2 text-[#53715C]">
            <Activity size={17} />
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {steps.map(({ number, title, description, icon: Icon }, index) => (
            <div key={number}>
              <div className="flex items-center gap-3 rounded-xl border border-[#E9E6DE] bg-white p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E9EBE5] text-[#53715C]">
                  <Icon size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[9px] text-[#A49E92]">
                      {number}
                    </span>
                    <p className="text-sm font-bold text-[#252B36]">
                      {title}
                    </p>
                  </div>
                  <p className="mt-1 text-[10px] leading-5 text-[#77736B]">
                    {description}
                  </p>
                </div>

                {index < 2 && (
                  <CheckCircle2
                    size={16}
                    className="shrink-0 text-[#6E9678]"
                  />
                )}
              </div>

              {index < 2 && (
                <div className="ml-8 h-3 border-l border-dashed border-[#B9C5B4]" />
              )}
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center gap-2 rounded-lg bg-[#E9EBE5] px-3 py-3">
          <ShieldCheck size={15} className="shrink-0 text-[#53715C]" />
          <p className="text-[10px] leading-5 text-[#435A47]">
            A structured process for more accountable farm operations.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="overflow-hidden bg-[#F6F5F1] text-[#1C1917]">
      {/* Hero */}
      <section className="relative px-5 pb-24 pt-16 lg:px-10 lg:pb-32 lg:pt-24">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[550px] w-[550px] rounded-full bg-[#E4E8DD]/70 blur-[100px]" />
        <div className="pointer-events-none absolute -left-40 bottom-0 h-[350px] w-[350px] rounded-full bg-[#EADCC5]/40 blur-[100px]" />

        <div className="relative mx-auto grid max-w-[1320px] items-center gap-14 lg:grid-cols-[0.88fr_1.12fr] lg:gap-12">
          <div className="max-w-[570px]">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#DCD8CD] bg-white/70 px-3.5 py-2">
              <span className="h-2 w-2 rounded-full bg-[#66896C]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#65665C]">
                Poultry business management
              </span>
            </div>

            <h1 className="font-sans text-[clamp(2.8rem,5.5vw,5.25rem)] font-extrabold leading-[1.04] tracking-[-0.065em] text-[#1E2A4A]">
              Run your poultry business with{" "}
              <span className="font-serif font-medium italic text-[#53715C]">
                clarity.
              </span>
            </h1>

            <p className="mt-7 max-w-[490px] text-base leading-8 text-[#68645C] sm:text-lg">
              Manage your flocks, track egg production, monitor poultry health,
              control inventory and follow your farm&apos;s financial activity
              — all from one connected platform.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-3 rounded-lg bg-[#1E2A4A] px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-[#1E2A4A]/15 transition hover:-translate-y-0.5 hover:bg-[#2C3B66]"
              >
                Get started
                <ArrowRight size={17} />
              </Link>

              <Link
                href="#platform"
                className="inline-flex items-center gap-2 rounded-lg border border-[#D8D4CA] bg-white/70 px-6 py-4 text-sm font-semibold text-[#3C3A35] transition hover:bg-white"
              >
                Explore the platform
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs text-[#77736A]">
              {[
                "Connected farm operations",
                "Role-based access",
                "Operational visibility",
              ].map((item) => (
                <span key={item} className="flex items-center gap-2">
                  <Check size={14} className="text-[#63856A]" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:pl-2">
            <DashboardPreview />
          </div>
        </div>
      </section>

      {/* Transition statement */}
      <section className="border-y border-[#E8E5DD] bg-white/60 px-5 py-9 lg:px-10">
        <div className="mx-auto flex max-w-[1100px] flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
          <p className="max-w-[660px] text-base font-medium leading-7 text-[#514F48] sm:text-lg">
            Your poultry business has many moving parts. AgroSense brings them
            into one connected view.
          </p>
          <Link
            href="#platform"
            className="flex shrink-0 items-center gap-2 text-sm font-bold text-[#1E2A4A] transition hover:gap-3"
          >
            Explore the platform <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* Problem */}
      <section className="px-5 py-24 lg:px-10 lg:py-32">
        <div className="mx-auto grid max-w-[1200px] gap-16 lg:grid-cols-2 lg:items-center">
          <div>
            <SectionLabel>The reality of poultry farming</SectionLabel>
            <h2 className="max-w-[540px] font-sans text-4xl font-bold leading-[1.13] tracking-[-0.055em] text-[#1E2A4A] sm:text-5xl">
              Running the farm is one thing. Keeping track of everything is
              another.
            </h2>
            <p className="mt-6 max-w-[490px] leading-8 text-[#716D65]">
              Flocks, production, inventory, workers, sales and finances all
              need attention. When information is scattered, getting a clear
              picture of the business becomes harder than it should be.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              {
                icon: Layers3,
                title: "Scattered records",
                description:
                  "Important farm information spread across notebooks and spreadsheets.",
              },
              {
                icon: BarChart3,
                title: "Limited visibility",
                description:
                  "Difficult to understand performance across different flocks and farms.",
              },
              {
                icon: Package,
                title: "Disconnected operations",
                description:
                  "Stock, production and sales information living in separate places.",
              },
              {
                icon: Wallet,
                title: "Unclear business picture",
                description:
                  "Harder to connect daily farm activities with business performance.",
              },
            ].map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-xl border border-[#E6E2D9] bg-white/70 p-6 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#1E2A4A]/5"
              >
                <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-lg bg-[#F0EFEA] text-[#1E2A4A]">
                  <Icon size={19} />
                </div>
                <h3 className="font-bold text-[#282721]">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#77736B]">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform */}
      <section
        id="platform"
        className="bg-[#EEEDE7] px-5 py-24 lg:px-10 lg:py-32"
      >
        <div className="mx-auto max-w-[1200px]">
          <div className="mx-auto mb-16 max-w-[680px] text-center">
            <SectionLabel>One connected platform</SectionLabel>
            <h2 className="font-sans text-4xl font-bold leading-tight tracking-[-0.055em] text-[#1E2A4A] sm:text-5xl">
              Every important part of your poultry business. In one place.
            </h2>
            <p className="mt-5 leading-7 text-[#706D65]">
              AgroSense connects the operational areas that keep your farm
              running, helping you manage activity with greater structure and
              visibility.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {capabilities.map(
              ({ number, icon: Icon, title, description, detail }) => (
                <div
                  key={number}
                  className="group rounded-2xl border border-[#E1DED5] bg-[#FAF9F6] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#C9CFC3] hover:shadow-xl hover:shadow-[#1E2A4A]/5 sm:p-9"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E9EBE5] text-[#385744]">
                      <Icon size={22} />
                    </div>
                    <span className="font-mono text-xs text-[#A49E92]">
                      {number}
                    </span>
                  </div>

                  <h3 className="mt-8 text-xl font-bold tracking-tight text-[#252820]">
                    {title}
                  </h3>
                  <p className="mt-3 max-w-[420px] text-sm leading-7 text-[#716E65]">
                    {description}
                  </p>

                  <div className="mt-7 flex items-center gap-2 text-xs font-bold text-[#3F6549]">
                    {detail}
                    <ArrowUpRight
                      size={15}
                      className="transition group-hover:translate-x-1 group-hover:-translate-y-1"
                    />
                  </div>
                </div>
              ),
            )}
          </div>
        </div>
      </section>

      {/* Product showcase */}
      <section className="overflow-hidden bg-[#1E2A4A] px-5 py-24 text-white lg:px-10 lg:py-32">
        <div className="mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <SectionLabel>Inside AgroSense</SectionLabel>
            <h2 className="font-sans text-4xl font-bold leading-tight tracking-[-0.055em] sm:text-5xl">
              A clearer picture of what is happening on your farms.
            </h2>
            <p className="mt-6 leading-8 text-white/65">
              Move beyond isolated records. Bring farm activity into a
              structured workspace where owners and managers can understand
              what is happening and what needs attention.
            </p>

            <div className="mt-9 space-y-4">
              {[
                "Organize multiple farms and flocks",
                "Keep daily operational records",
                "Review farm activity and performance",
                "Connect operational information",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-[#C5D9C5]">
                    <Check size={12} />
                  </span>
                  <span className="text-sm text-white/85">{item}</span>
                </div>
              ))}
            </div>

            <Link
              href="#platform"
              className="mt-10 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3.5 text-sm font-bold text-[#1E2A4A] transition hover:bg-[#EAECE5]"
            >
              Explore capabilities <ArrowRight size={16} />
            </Link>
          </div>

          <OperationsPreview />
        </div>
      </section>

      {/* Workflow */}
      <section
        id="how-it-works"
        className="px-5 py-24 lg:px-10 lg:py-32"
      >
        <div className="mx-auto max-w-[1200px]">
          <div className="max-w-[650px]">
            <SectionLabel>How it works</SectionLabel>
            <h2 className="font-sans text-4xl font-bold leading-tight tracking-[-0.055em] text-[#1E2A4A] sm:text-5xl">
              From everyday farm activity to a clearer business picture.
            </h2>
            <p className="mt-5 leading-7 text-[#716D65]">
              AgroSense brings structure to the information your team creates
              every day.
            </p>
          </div>

          <div className="mt-16 grid gap-8 md:grid-cols-4">
            {[
              {
                number: "01",
                title: "Capture",
                description:
                  "Record daily flock activities, production and farm operations.",
              },
              {
                number: "02",
                title: "Review",
                description:
                  "Managers review and approve submitted operational records.",
              },
              {
                number: "03",
                title: "Connect",
                description:
                  "Approved activity informs relevant areas of farm operations.",
              },
              {
                number: "04",
                title: "Understand",
                description:
                  "Owners and managers get a clearer view to guide decisions.",
              },
            ].map((step, index) => (
              <div key={step.number} className="relative">
                <div className="mb-6 flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-[#A17B46]">
                    {step.number}
                  </span>
                  <div className="h-px flex-1 bg-[#DDD9CE]" />
                  {index < 3 && (
                    <ChevronRight
                      size={14}
                      className="hidden text-[#A7A195] md:block"
                    />
                  )}
                </div>
                <h3 className="text-xl font-bold text-[#272720]">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-[#77736A]">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Audience */}
      <section
        id="who-its-for"
        className="bg-[#EEEDE7] px-5 py-24 lg:px-10 lg:py-32"
      >
        <div className="mx-auto max-w-[1200px]">
          <div className="mx-auto max-w-[650px] text-center">
            <SectionLabel>Designed around your team</SectionLabel>
            <h2 className="font-sans text-4xl font-bold tracking-[-0.055em] text-[#1E2A4A] sm:text-5xl">
              Everyone has a role. Everyone has a clearer view.
            </h2>
            <p className="mt-5 leading-7 text-[#716D65]">
              A poultry business works best when the people responsible for it
              can work together.
            </p>
          </div>

          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {audiences.map(({ number, icon: Icon, title, description }) => (
              <div
                key={number}
                className="rounded-2xl border border-[#E0DDD4] bg-[#FAF9F6] p-8"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8EAE3] text-[#3E6348]">
                    <Icon size={20} />
                  </div>
                  <span className="font-mono text-xs text-[#A49E92]">
                    {number}
                  </span>
                </div>
                <h3 className="mt-8 text-xl font-bold text-[#282720]">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-[#77736A]">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="px-5 py-24 lg:px-10 lg:py-28">
        <div className="mx-auto grid max-w-[1100px] gap-12 md:grid-cols-[0.7fr_1.3fr] md:items-center">
          <div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E9EBE5] text-[#42694D]">
              <ShieldCheck size={27} />
            </div>
            <h2 className="mt-7 font-sans text-3xl font-bold tracking-[-0.045em] text-[#1E2A4A] sm:text-4xl">
              Structure, accountability and control.
            </h2>
          </div>

          <div>
            <p className="text-base leading-8 text-[#716D65]">
              Farm information is important to your business. AgroSense is
              designed around organized farm workspaces, role-based access and
              structured operational records, helping teams work with greater
              accountability.
            </p>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              {[
                "Organized farm workspaces",
                "Role-based permissions",
                "Structured operational records",
                "Review and approval workflows",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2.5">
                  <Check size={16} className="text-[#557D5E]" />
                  <span className="text-sm font-medium text-[#4E4B44]">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section
        id="get-started"
        className="px-5 pb-20 lg:px-10 lg:pb-28"
      >
        <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-3xl bg-[#1E2A4A] px-7 py-16 text-center sm:px-14 sm:py-20">
          <div className="pointer-events-none absolute -right-20 -top-40 h-96 w-96 rounded-full bg-[#6C8668]/25 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-48 -left-20 h-96 w-96 rounded-full bg-[#D7A65B]/15 blur-[90px]" />

          <div className="relative mx-auto max-w-[680px]">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#D8C29B]">
              A clearer way forward
            </span>
            <h2 className="mt-6 font-sans text-4xl font-bold leading-tight tracking-[-0.055em] text-white sm:text-5xl">
              Bring your poultry business into focus.
            </h2>
            <p className="mx-auto mt-5 max-w-[510px] leading-7 text-white/65">
              Discover a more connected way to manage your farms, understand
              your operations and make informed decisions.
            </p>

            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-4 text-sm font-bold text-[#1E2A4A] transition hover:-translate-y-0.5 hover:bg-[#F0EFEA]"
              >
                Get started <ArrowRight size={16} />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-6 py-4 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                About AgroSense <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
