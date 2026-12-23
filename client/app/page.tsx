import type { ReactNode } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bird,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Egg,
  HeartPulse,
  Layers3,
  Package,
  ShieldCheck,
  ShoppingBasket,
  TrendingUp,
  Users,
  Wallet,
  Boxes,
  Sprout,
} from "lucide-react";
import Image from "next/image";

const capabilities = [
  {
    icon: Bird,
    number: "01",
    title: "Flock management",
    description:
      "Organize your flocks, monitor bird populations and keep track of mortality and flock activity.",
    outcome: "Know the state of every flock.",
  },
  {
    icon: Egg,
    number: "02",
    title: "Egg production",
    description:
      "Record daily egg collection and follow production activity across your poultry houses.",
    outcome: "Understand your production.",
  },
  {
    icon: HeartPulse,
    number: "03",
    title: "Health management",
    description:
      "Keep health observations, mortality records and important flock health activities organized.",
    outcome: "Keep important health records.",
  },
  {
    icon: Package,
    number: "04",
    title: "Inventory",
    description:
      "Track feed, medicines and farm supplies, including stock movements and availability.",
    outcome: "Keep an eye on farm stock.",
  },
  {
    icon: ShoppingBasket,
    number: "05",
    title: "Sales and dispatch",
    description:
      "Manage sales and connect them to the movement of products leaving your farm.",
    outcome: "Keep sales and dispatch organized.",
  },
  {
    icon: Wallet,
    number: "06",
    title: "Finance",
    description:
      "Bring revenue and expenses into a more organized view of your poultry business.",
    outcome: "Understand business performance.",
  },
];

const roles = [
  {
    icon: TrendingUp,
    title: "Farm owners",
    description:
      "See what is happening across your farms, review performance and maintain oversight.",
  },
  {
    icon: ClipboardCheck,
    title: "Farm managers",
    description:
      "Coordinate operations, review submitted records and keep daily work moving.",
  },
  {
    icon: Users,
    title: "Farm workers",
    description:
      "Record assigned activities and submit operational information to the team.",
  },
];

const workflow = [
  {
    number: "01",
    title: "Record",
    description:
      "Workers capture daily farm activity, from flock records to egg collection.",
    icon: ClipboardCheck,
  },
  {
    number: "02",
    title: "Review",
    description:
      "Managers review submitted information and approve or flag records.",
    icon: CheckCircle2,
  },
  {
    number: "03",
    title: "Connect",
    description: "Approved records update relevant operational information.",
    icon: Layers3,
  },
  {
    number: "04",
    title: "Oversee",
    description:
      "Owners and managers use organized information to follow farm performance.",
    icon: TrendingUp,
  },
];

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#A17B46]">
      <span className="h-px w-7 bg-[#C69B5B]" />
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
      <h2 className="text-3xl font-bold leading-[1.12] tracking-[-0.045em] text-[#1E2A4A] sm:text-4xl lg:text-[3.25rem]">
        {title}
      </h2>
      <p className="mt-5 text-base leading-8 text-[#716D65]">{description}</p>
    </div>
  );
}

function DashboardPreview() {
  const metrics = [
    {
      label: "Birds under management",
      value: "3,373",
      detail: "Across 2 flocks",
      icon: Bird,
    },
    {
      label: "Egg collection",
      value: "1,082",
      detail: "Illustrative daily total",
      icon: Egg,
    },
    {
      label: "Tracked inventory",
      value: "24",
      detail: "Items in the store",
      icon: Boxes,
    },
    {
      label: "Pending reviews",
      value: "03",
      detail: "Awaiting manager review",
      icon: ClipboardCheck,
    },
  ];

  const activities = [
    ["Flock record submitted", "Layer 001", "Submitted"],
    ["Production record approved", "Layer house", "Approved"],
    ["Inventory movement recorded", "Main store", "Recorded"],
  ];

  return (
    <div className="relative mx-auto w-full max-w-[680px]">
      <div className="absolute -inset-8 rounded-full bg-[#DCE5D9]/70 blur-[75px]" />

      <div className="relative overflow-hidden rounded-2xl border border-[#E7E5DF] bg-white shadow-[0_30px_90px_-35px_rgba(25,35,45,0.35)]">
        <div className="flex items-center justify-between border-b border-[#EEECE7] bg-[#FCFBF9] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E2A4A] text-white">
              <Bird size={18} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#1E2A4A]">AgroSense</p>
              <p className="text-[9px] text-[#96938B]">Farm workspace</p>
            </div>
          </div>

          <span className="rounded-full border border-[#E6E3DC] bg-white px-3 py-1.5 text-[9px] text-[#77736B]">
            Illustrative dashboard
          </span>
        </div>

        <div className="flex min-h-[380px]">
          <aside className="hidden w-[145px] shrink-0 border-r border-[#EEECE7] bg-[#FAF9F6] p-4 sm:block">
            <p className="mb-4 text-[8px] font-bold uppercase tracking-[0.16em] text-[#A5A198]">
              Workspace
            </p>
            {[
              "Overview",
              "Farms",
              "Flocks",
              "Production",
              "Health",
              "Inventory",
              "Sales",
              "Finance",
            ].map((item, index) => (
              <div
                key={item}
                className={`mb-1 rounded-md px-2.5 py-2 text-[10px] ${
                  index === 0
                    ? "bg-[#E9EBF0] font-semibold text-[#1E2A4A]"
                    : "text-[#77756E]"
                }`}
              >
                {item}
              </div>
            ))}
          </aside>

          <div className="min-w-0 flex-1 p-3.5 sm:p-5">
            <div className="mb-5 flex items-center justify-between gap-2">
              <div>
                <p className="text-[9px] text-[#929087]">Farm overview</p>
                <h3 className="mt-1 text-sm font-bold text-[#24231F] sm:text-base">
                  Your farm at a glance
                </h3>
              </div>
              <span className="rounded-md border border-[#E9E6DE] bg-white px-2.5 py-1.5 text-[9px] text-[#65635D]">
                All farms
              </span>
            </div>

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
                    <Icon size={13} className="shrink-0 text-[#7B8C78]" />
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

            <div className="mt-3 rounded-lg border border-[#EEECE7] bg-white p-3 sm:p-4">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold text-[#34332E]">
                    Egg production
                  </p>
                  <p className="mt-1 text-[8px] text-[#96938B]">
                    Illustrative weekly activity
                  </p>
                </div>
                <Egg size={16} className="text-[#7B8C78]" />
              </div>

              <div className="relative flex h-[105px] items-end gap-1.5 border-b border-[#EEECE7] px-1 sm:gap-2">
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
                      className="relative flex-1 rounded-t-[3px] bg-[#64816A]/85"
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

            <div className="mt-3 rounded-lg border border-[#EEECE7] bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[10px] font-semibold text-[#34332E]">
                  Recent farm activity
                </p>
                <span className="text-[8px] text-[#96938B]">Team records</span>
              </div>

              {activities.map(([title, description, status]) => (
                <div
                  key={title}
                  className="flex items-center justify-between gap-2 border-t border-[#F1F0EC] py-2"
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6E9678]" />
                    <div className="min-w-0">
                      <p className="truncate text-[9px] font-medium text-[#55534D]">
                        {title}
                      </p>
                      <p className="mt-0.5 text-[8px] text-[#99968E]">
                        {description}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[8px] text-[#66836B]">
                    {status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-[#EEECE7] bg-[#FCFBF9] px-4 py-2">
          <p className="text-center text-[8px] text-[#96938B]">
            Illustrative interface. Figures and activity are sample data.
          </p>
        </div>
      </div>

      <div className="absolute -bottom-5 -left-3 hidden items-center gap-3 rounded-xl border border-[#E8E5DD] bg-white p-3 shadow-xl sm:flex">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF3EC] text-[#477653]">
          <ShieldCheck size={18} />
        </div>
        <div>
          <p className="text-[10px] font-bold text-[#272821]">
            Accountable operations
          </p>
          <p className="mt-0.5 text-[9px] text-[#8A887F]">
            Records with review workflows.
          </p>
        </div>
      </div>
    </div>
  );
}

function ProblemCard({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Layers3;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-[#E8E4DB] bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-[#1E2A4A]/5">
      <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0EFEA] text-[#1E2A4A]">
        <Icon size={20} />
      </div>
      <h3 className="font-bold text-[#282721]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-[#77736B]">{description}</p>
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="overflow-hidden bg-[#F8F7F3] text-[#24231F]">
      {/* HERO */}

      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-[#F7F6F1] px-5 pb-20 pt-14 lg:px-10 lg:pb-28 lg:pt-20">
        {/* Soft background accents */}
        <div className="pointer-events-none absolute -right-40 -top-40 -z-10 h-[550px] w-[550px] rounded-full bg-[#E4E8DD]/70 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-40 -left-40 -z-10 h-[450px] w-[450px] rounded-full bg-[#EADCC5]/35 blur-[110px]" />

        <div className="mx-auto grid max-w-[1320px] items-center gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14">
          {/* Hero copy */}
          <div className="relative z-10 max-w-[590px]">
            <div className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-[#DCDDD2] bg-white/75 px-3.5 py-2">
              <span className="h-2 w-2 rounded-full bg-[#66896C]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#62665B]">
                Poultry farm management software
              </span>
            </div>

            <h1 className="font-sans text-[clamp(3rem,5.6vw,5.4rem)] font-extrabold leading-[1.02] tracking-[-0.07em] text-[#1E2A4A]">
              Run your poultry farm.
              <span className="mt-1 block font-serif font-medium italic tracking-[-0.055em] text-[#53715C]">
                with the full picture.{" "}
              </span>
            </h1>

            <p className="mt-7 max-w-[490px] text-base leading-8 text-[#686A60] sm:text-lg">
              Feed used, eggs collected, birds lost, cash earned — all logged in the shed, checked by your manager, and turned into one clear brief every morning.
            </p>

            {/* Primary and secondary actions */}
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/register"
                className="group inline-flex min-h-14 items-center justify-center gap-3 rounded-lg bg-[#1E2A4A] px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-[#1E2A4A]/15 transition duration-200 hover:-translate-y-0.5 hover:bg-[#2C3B66] hover:shadow-xl"
              >
                Start your 30-day free trial
                <ArrowRight
                  size={17}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>

              <Link
                href="#how-it-works"
                className="inline-flex min-h-14 items-center justify-center gap-2 rounded-lg border border-[#D8D9D0] bg-white/75 px-6 py-4 text-sm font-semibold text-[#343D36] transition hover:border-[#AAB8A8] hover:bg-white"
              >
                See how it works
                <ArrowUpRight size={16} />
              </Link>
            </div>

            {/* Concise reassurance */}
            <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs font-medium text-[#77786E]">
              {[
                "Built for poultry operations",
                "One connected workspace",
                "Owner and team access",
              ].map((item) => (
                <span key={item} className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-[#63856A]" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          {/* Hero image and floating product preview */}
          <div className="relative mx-auto w-full max-w-[760px] lg:ml-auto">
            <div className="absolute -inset-5 rounded-[2rem] bg-[#DCE3D9]/60 blur-2xl" />

            <div className="relative aspect-[5/4] overflow-hidden rounded-[1.5rem] border border-white/70 bg-[#E6E6DC] shadow-[0_30px_80px_-30px_rgba(30,42,74,0.28)] sm:aspect-[1.25/1] lg:aspect-[1.12/1]">
              <Image
                src="/images/hero/poultry-farm.jpg"
                alt="Commercial poultry house with laying hens"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover"
              />

              {/* Image contrast and depth */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#17251D]/35 via-transparent to-black/5" />

              {/* Small image caption */}
              <div className="absolute right-5 top-5 rounded-full border border-white/30 bg-black/20 px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.13em] text-white shadow-sm backdrop-blur-md">
                Better visibility. Better decisions.
              </div>

              {/* Floating AgroSense preview */}
              <div className="absolute bottom-4 left-4 right-4 max-w-[340px] rounded-xl border border-white/80 bg-[#FCFCF9]/95 p-4 shadow-[0_18px_55px_-15px_rgba(0,0,0,0.35)] backdrop-blur-xl sm:bottom-6 sm:left-6 sm:p-5">
                <div className="flex items-center justify-between gap-3 border-b border-[#E9E8E1] pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1E2A4A] text-white">
                      <Sprout size={16} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#1E2A4A]">
                        AgroSense
                      </p>
                      <p className="mt-0.5 text-[9px] text-[#8B8D83]">
                        Your farm workspace
                      </p>
                    </div>
                  </div>

                  <span className="rounded-full bg-[#EAF0E8] px-2.5 py-1 text-[9px] font-semibold text-[#53715C]">
                    Connected
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {[
                    { icon: Layers3, label: "Flocks" },
                    { icon: Egg, label: "Production" },
                    { icon: Package, label: "Inventory" },
                    { icon: Wallet, label: "Sales & finance" },
                  ].map(({ icon: Icon, label }) => (
                    <div
                      key={label}
                      className="flex items-center gap-2.5 rounded-lg border border-[#ECEBE5] bg-white px-2.5 py-3"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#EDF0E9] text-[#53715C]">
                        <Icon size={15} />
                      </div>
                      <span className="text-[10px] font-semibold text-[#41463E]">
                        {label}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-[#E9E8E1] pt-3">
                  <ShieldCheck size={13} className="text-[#63856A]" />
                  <p className="text-[9px] leading-4 text-[#77786E]">
                    One place for your everyday farm operations.
                  </p>
                </div>
              </div>
            </div>

            {/* Decorative corner detail */}
            <div className="absolute -bottom-3 -right-3 -z-10 h-24 w-24 rounded-br-[2rem] border-b-[3px] border-r-[3px] border-[#C8D2C2]" />
          </div>
        </div>
      </section>

      {/* POSITIONING STRIP */}
      <section className="border-y border-[#E8E5DD] bg-white px-5 py-7 lg:px-10">
        <div className="mx-auto grid max-w-[1120px] gap-5 text-center sm:grid-cols-3 sm:text-left">
          {[
            ["Flock to production", "Follow the activity that drives output."],
            ["Stock to sales", "Keep operational information connected."],
            ["Workers to owners", "Give each team member a clear role."],
          ].map(([title, description]) => (
            <div
              key={title}
              className="sm:border-l sm:border-[#E8E5DD] sm:pl-6 first:sm:border-0 first:sm:pl-0"
            >
              <p className="text-sm font-bold text-[#1E2A4A]">{title}</p>
              <p className="mt-1 text-xs leading-5 text-[#817D74]">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* PROBLEM */}
      <section className="px-5 py-24 lg:px-10 lg:py-28">
        <div className="mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <Eyebrow>The reality of poultry farming</Eyebrow>
            <h2 className="text-3xl font-bold leading-[1.12] tracking-[-0.045em] text-[#1E2A4A] sm:text-4xl lg:text-5xl">
              Running the farm is hard enough. Keeping track shouldn't be.
            </h2>
            <p className="mt-6 max-w-[480px] leading-8 text-[#716D65]">
              Daily farm activity creates a lot of information. When records,
              stock, production and sales are disconnected, it becomes harder to
              understand what is happening across the business.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <ProblemCard
              icon={ClipboardCheck}
              title="Scattered records"
              description="Important information spread across notebooks, messages and spreadsheets."
            />
            <ProblemCard
              icon={TrendingUp}
              title="Limited visibility"
              description="Difficult to follow performance across different flocks and farms."
            />
            <ProblemCard
              icon={Package}
              title="Stock uncertainty"
              description="Harder to keep track of what is available and what has moved."
            />
            <ProblemCard
              icon={Wallet}
              title="Disconnected finances"
              description="Daily operational activity is difficult to connect to business performance."
            />
          </div>
        </div>
      </section>

      {/* A DAY ON YOUR FARM */}
      <section
        id="a-day-on-your-farm"
        className="bg-white px-5 py-24 lg:px-10 lg:py-28"
      >
        <div className="mx-auto max-w-[1200px]">
          <div className="grid items-end gap-8 md:grid-cols-[1fr_0.75fr]">
            <div>
              <Eyebrow>Inside a working poultry farm</Eyebrow>
              <h2 className="max-w-2xl text-3xl font-bold leading-[1.12] tracking-[-0.045em] text-[#1E2A4A] sm:text-4xl lg:text-5xl">
                A clearer picture of your farm, day by day.
              </h2>
            </div>
            <p className="max-w-lg leading-8 text-[#716D65]">
              Here is an example of how a layer farm team can use AgroSense to
              record daily activity, keep operations organized and give the
              owner a clearer view of the business.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                time: "MORNING",
                number: "01",
                title: "Record the day's activity",
                description:
                  "A worker records egg collection, feed usage, mortality and other flock observations.",
                detail: "Eggs · Feed · Flock records",
                icon: Egg,
              },
              {
                time: "DURING THE DAY",
                number: "02",
                title: "Keep operations moving",
                description:
                  "The manager follows stock, records sales and organizes product dispatches as work happens.",
                detail: "Inventory · Sales · Dispatch",
                icon: ShoppingBasket,
              },
              {
                time: "REVIEW",
                number: "03",
                title: "Check submitted records",
                description:
                  "The manager reviews submitted information and approves it or flags it for attention.",
                detail: "Review · Approve · Follow up",
                icon: ClipboardCheck,
              },
              {
                time: "AT A GLANCE",
                number: "04",
                title: "Understand the farm",
                description:
                  "The owner follows flock numbers, production, stock and financial activity from the farm workspace.",
                detail: "Flocks · Production · Finances",
                icon: TrendingUp,
              },
            ].map(
              ({ time, number, title, description, detail, icon: Icon }) => (
                <div
                  key={number}
                  className="flex h-full flex-col rounded-2xl border border-[#E8E5DD] bg-[#FAF9F6] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#C9CFC3] hover:shadow-xl hover:shadow-[#1E2A4A]/5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#A17B46]">
                      {time}
                    </span>
                    <span className="font-mono text-xs text-[#A49E92]">
                      {number}
                    </span>
                  </div>
                  <div className="mt-7 flex h-11 w-11 items-center justify-center rounded-xl bg-[#E9EBE5] text-[#385744]">
                    <Icon size={20} />
                  </div>
                  <h3 className="mt-5 text-lg font-bold tracking-tight text-[#252820]">
                    {title}
                  </h3>
                  <p className="mt-3 flex-1 text-sm leading-7 text-[#716E65]">
                    {description}
                  </p>
                  <div className="mt-6 border-t border-[#E8E5DD] pt-4">
                    <p className="text-[10px] font-semibold text-[#53715C]">
                      {detail}
                    </p>
                  </div>
                </div>
              ),
            )}
          </div>

          <div className="mt-7 flex flex-col gap-3 rounded-xl border border-[#E6E4DC] bg-[#F4F3ED] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#53715C]">
                <Layers3 size={17} />
              </div>
              <p className="max-w-3xl text-sm leading-6 text-[#625F57]">
                Instead of chasing updates across different places, your team
                can record, review and follow farm activity in one shared
                workspace.
              </p>
            </div>
            <Link
              href="#how-it-works"
              className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-[#1E2A4A] transition hover:gap-3"
            >
              See the workflow <ArrowRight size={16} />
            </Link>
          </div>

          <p className="mt-4 text-center text-[10px] leading-5 text-[#96938B]">
            Illustrative example of a layer farm workflow. Actual activities
            vary by farm and team.
          </p>
        </div>
      </section>

      {/* CAPABILITIES */}
      <section className="bg-[#EEEDE7] px-5 py-24 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-[1200px]">
          <SectionHeading
            eyebrow="One poultry management platform"
            title="The important parts of your farm. Working together."
            description="AgroSense brings your core poultry operations into one organized workspace, so your team can record activity and you can follow what is happening."
            centered
          />

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {capabilities.map(
              ({ icon: Icon, number, title, description, outcome }) => (
                <div
                  key={number}
                  className="group rounded-2xl border border-[#E1DED5] bg-[#FAF9F6] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#C9CFC3] hover:shadow-xl hover:shadow-[#1E2A4A]/5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E9EBE5] text-[#385744]">
                      <Icon size={22} />
                    </div>
                    <span className="font-mono text-xs text-[#A49E92]">
                      {number}
                    </span>
                  </div>

                  <h3 className="mt-7 text-lg font-bold tracking-tight text-[#252820]">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-[#716E65]">
                    {description}
                  </p>

                  <div className="mt-6 flex items-center gap-2 text-xs font-bold text-[#3F6549]">
                    <CheckCircle2 size={14} />
                    {outcome}
                  </div>
                </div>
              ),
            )}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/features"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#1E2A4A] transition hover:gap-3"
            >
              Explore all features <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* WORKFLOW */}
      <section id="how-it-works" className="px-5 py-24 lg:px-10 lg:py-28">
        <div className="mx-auto max-w-[1200px]">
          <div className="grid items-end gap-8 md:grid-cols-[1fr_0.7fr]">
            <SectionHeading
              eyebrow="How AgroSense works"
              title="From daily records to informed oversight."
              description="Farm information becomes more useful when the people recording it, reviewing it and acting on it work through a shared process."
            />
            <p className="max-w-md pb-1 text-sm leading-7 text-[#77736A]">
              Instead of relying on disconnected updates, your team can follow a
              more structured way of working.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {workflow.map(({ number, title, description, icon: Icon }) => (
              <div
                key={number}
                className="relative border-t border-[#DCD8CD] pt-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#A17B46]">
                    {number}
                  </span>
                  <Icon size={19} className="text-[#64816A]" />
                </div>
                <h3 className="mt-6 text-xl font-bold text-[#1E2A4A]">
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

      {/* TEAM */}
      <section className="bg-[#1E2A4A] px-5 py-24 text-white lg:px-10 lg:py-28">
        <div className="mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <Eyebrow>Your farm. Your team. Clear responsibilities.</Eyebrow>
            <h2 className="text-3xl font-bold leading-[1.12] tracking-[-0.045em] sm:text-4xl lg:text-5xl">
              Give everyone a role in running the farm.
            </h2>
            <p className="mt-6 max-w-lg leading-8 text-white/65">
              Farm owners, managers and workers have different responsibilities.
              AgroSense supports role-based access and record review workflows
              to help organize how the team works.
            </p>
            <Link
              href="/features"
              className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-white transition hover:gap-3"
            >
              Discover team management <ArrowRight size={16} />
            </Link>
          </div>

          <div className="space-y-3">
            {roles.map(({ icon: Icon, title, description }, index) => (
              <div
                key={title}
                className="flex gap-4 rounded-xl border border-white/10 bg-white/[0.06] p-5 sm:p-6"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#C5D9C5]">
                  <Icon size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold">{title}</h3>
                    <span className="font-mono text-[10px] text-white/35">
                      0{index + 1}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-white/60">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MULTI-FARM */}
      <section className="px-5 py-24 lg:px-10 lg:py-28">
        <div className="mx-auto grid max-w-[1100px] items-center gap-12 md:grid-cols-2">
          <div>
            <Eyebrow>More than one farm?</Eyebrow>
            <h2 className="text-3xl font-bold leading-[1.12] tracking-[-0.045em] text-[#1E2A4A] sm:text-4xl">
              Keep your farms under one view.
            </h2>
            <p className="mt-5 leading-8 text-[#716D65]">
              For poultry businesses managing multiple farms, AgroSense helps
              bring farm workspaces together so owners can move between
              operations and maintain oversight.
            </p>
            <Link
              href="/features"
              className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[#1E2A4A] hover:gap-3"
            >
              Explore multi-farm management <ArrowRight size={16} />
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E7E3D9] bg-[#F5F4EF] p-5 sm:p-7">
            <div className="flex items-center justify-between border-b border-[#E1DED5] pb-4">
              <div>
                <p className="text-xs font-bold text-[#1E2A4A]">
                  Farm portfolio
                </p>
                <p className="mt-1 text-[10px] text-[#8A867D]">
                  Illustrative workspace
                </p>
              </div>
              <Layers3 size={19} className="text-[#64816A]" />
            </div>

            {[
              ["Farm 01", "Layer operation", "Active"],
              ["Farm 02", "Broiler operation", "Active"],
              ["Farm 03", "Kienyeji operation", "Active"],
            ].map(([name, type, status]) => (
              <div
                key={name}
                className="mt-3 flex items-center justify-between rounded-xl border border-[#E7E3D9] bg-white p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E9EBE5] text-[#53715C]">
                    <Bird size={17} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#30302B]">{name}</p>
                    <p className="mt-1 text-[10px] text-[#8A867D]">{type}</p>
                  </div>
                </div>
                <span className="rounded-full bg-[#EEF3EC] px-2.5 py-1 text-[9px] font-semibold text-[#53715C]">
                  {status}
                </span>
              </div>
            ))}

            <p className="mt-4 text-center text-[9px] text-[#96938B]">
              Illustrative example. Farm names and statuses are sample data.
            </p>
          </div>
        </div>
      </section>

      {/* PRICING BRIDGE */}
      <section className="bg-[#EEEDE7] px-5 py-20 lg:px-10">
        <div className="mx-auto flex max-w-[1100px] flex-col items-start justify-between gap-7 md:flex-row md:items-center">
          <div className="max-w-xl">
            <Eyebrow>Simple, transparent pricing</Eyebrow>
            <h2 className="text-3xl font-bold tracking-[-0.04em] text-[#1E2A4A] sm:text-4xl">
              The right tools for your poultry business.
            </h2>
            <p className="mt-4 leading-7 text-[#716D65]">
              Choose a plan based on the number of farms and people in your
              team. Compare the plans and find the right fit for your
              operations.
            </p>
          </div>
          <Link
            href="/pricing"
            className="inline-flex shrink-0 items-center gap-3 rounded-lg bg-[#1E2A4A] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#2C3B66]"
          >
            Explore pricing <ArrowRight size={17} />
          </Link>
        </div>
      </section>

      {/* TRUST */}
      <section className="px-5 py-24 lg:px-10 lg:py-28">
        <div className="mx-auto grid max-w-[1100px] gap-12 md:grid-cols-[0.8fr_1.2fr] md:items-center">
          <div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E9EBE5] text-[#42694D]">
              <ShieldCheck size={27} />
            </div>
            <h2 className="mt-7 text-3xl font-bold tracking-[-0.045em] text-[#1E2A4A] sm:text-4xl">
              Farm operations deserve structure and accountability.
            </h2>
          </div>

          <div>
            <p className="leading-8 text-[#716D65]">
              AgroSense is built around organized farm workspaces, role-based
              access and structured operational records. This gives teams a
              clearer process for recording, reviewing and following farm
              activity.
            </p>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              {[
                "Organized farm workspaces",
                "Role-based permissions",
                "Structured operational records",
                "Record review workflows",
              ].map((item) => (
                <div key={item} className="flex items-center gap-2.5">
                  <Check size={16} className="text-[#557D5E]" />
                  <span className="text-sm font-medium text-[#4E4B44]">
                    {item}
                  </span>
                </div>
              ))}
            </div>

            <Link
              href="/privacy"
              className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#1E2A4A] hover:gap-3"
            >
              Read our privacy policy <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="px-5 pb-20 lg:px-10 lg:pb-28">
        <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-3xl bg-[#1E2A4A] px-7 py-16 text-center sm:px-14 sm:py-20">
          <div className="pointer-events-none absolute -right-20 -top-40 h-96 w-96 rounded-full bg-[#6C8668]/25 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-48 -left-20 h-96 w-96 rounded-full bg-[#D7A65B]/15 blur-[90px]" />

          <div className="relative mx-auto max-w-[680px]">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#D8C29B]">
              Bring your operations together
            </span>
            <h2 className="mt-6 text-4xl font-bold leading-tight tracking-[-0.055em] text-white sm:text-5xl">
              Spend less time chasing records. Get closer to your business.
            </h2>
            <p className="mx-auto mt-5 max-w-[510px] leading-7 text-white/65">
              Give your poultry team one organized place to record activity and
              manage the work that keeps your farm running.
            </p>

            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-4 text-sm font-bold text-[#1E2A4A] transition hover:-translate-y-0.5 hover:bg-[#F0EFEA]"
              >
                Get started <ArrowRight size={16} />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-6 py-4 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                View pricing <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
