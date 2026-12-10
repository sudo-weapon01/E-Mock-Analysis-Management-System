import Link from "next/link";
import {
  GraduationCap,
  BadgeCheck,
  Clock,
  TrendingUp,
  MousePointerClick,
  ShieldCheck,
  Calculator,
  FileSpreadsheet,
  FileCheck2,
  BrainCircuit,
  ArrowRight,
  Sparkles,
  School,
  Users,
  Lock,
  QrCode,
  WifiOff,
  Printer,
  LineChart as LineChartIcon,
  Table2,
  ScanSearch,
  CheckCircle2,
  Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { Container, Section, SectionHeading } from "@/components/site/section";
import { SkipLink } from "@/components/site/skip-link";
import { HeroPreview } from "@/components/landing/hero-preview";
import { FeatureCard, type Feature } from "@/components/landing/feature-card";
import { Faq, ScrollProgress, type FaqItem } from "@/components/landing/faq";
import { Reveal } from "@/components/motion/reveal";
import { CountUp } from "@/components/motion/count-up";
import { BarChart } from "@/components/charts/bar-chart";
import { LineChart } from "@/components/charts/line-chart";
import { RadialGauge } from "@/components/charts/radial-gauge";
import { Heatmap } from "@/components/charts/heatmap";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  // `absolute` keeps the root template from appending a second site name.
  title: { absolute: "E-Mock Analysis — SBA, Mock & Report Card Analysis for Ghanaian Schools" },
  description:
    "Automatic result computation, broadsheets, BECE-style report cards, rankings and predictive analytics for Ghanaian Basic/JHS schools. Lifetime licence — no renewal, no expiry.",
};

const VALUE_BADGES = [
  { label: "Accurate Results", icon: BadgeCheck, tone: "from-blue-600 to-blue-400" },
  { label: "Save Time", icon: Clock, tone: "from-emerald-600 to-emerald-400" },
  { label: "Improve Performance", icon: TrendingUp, tone: "from-violet-600 to-violet-400" },
  { label: "Easy to Use", icon: MousePointerClick, tone: "from-amber-500 to-amber-300" },
] as const;

const FEATURES: Feature[] = [
  {
    title: "Automatic result computation",
    body: "Enter class and exam marks — totals, grades, aggregates and positions are computed instantly with your school's own weightings and grading scale.",
    icon: Calculator,
    tone: "blue",
  },
  {
    title: "Neatly designed report cards",
    body: "Print-ready terminal reports with student photos, subject breakdowns, aggregate, position, both teachers' remarks, stamp and signature.",
    icon: FileCheck2,
    tone: "green",
  },
  {
    title: "Broadsheet & rankings",
    body: "A full students × subjects broadsheet with grade badges and summary rows, plus aggregate, raw-score and per-subject rankings that handle ties correctly.",
    icon: FileSpreadsheet,
    tone: "amber",
  },
  {
    title: "Predictive analytics",
    body: "Trend lines per student, most-improved lists, projected BECE aggregates with confidence levels and an automatically flagged at-risk watchlist.",
    icon: BrainCircuit,
    tone: "violet",
  },
  {
    title: "QR-verified report cards",
    body: "Every card carries a code that parents and employers can check online in seconds — no login needed, and only a safe summary is shown.",
    icon: QrCode,
    tone: "rose",
  },
  {
    title: "Multi-school, fully isolated",
    body: "One deployment serves many schools. Row Level Security guarantees each school only ever sees its own students, scores and reports.",
    icon: School,
    tone: "cyan",
    span: "wide",
  },
  {
    title: "Subject teacher performance",
    body: "See how each subject is performing, who improved most and where the gender gap sits — per class, per assessment.",
    icon: Users,
    tone: "blue",
  },
  {
    title: "Grades analysis",
    body: "Grade distributions, pass rates, standard deviation and a grade × subject matrix that makes weak spots obvious at a glance.",
    icon: Table2,
    tone: "green",
  },
  {
    title: "Lifetime licence",
    body: "No renewal, no expiry date, no activation server. Install once and keep it.",
    icon: Lock,
    tone: "amber",
  },
];

const STEPS = [
  {
    title: "Set up your school",
    body: "Add your profile, academic year, terms, classes and subjects. Import students with photos.",
    icon: School,
  },
  {
    title: "Enter scores",
    body: "Type marks in a live grid. Totals, grades and positions recalculate as you type, and everything autosaves.",
    icon: Table2,
  },
  {
    title: "Analyse instantly",
    body: "Open analysis, broadsheet, rankings and performance tracking — all computed the moment scores land.",
    icon: LineChartIcon,
  },
  {
    title: "Print & share",
    body: "Print report cards and broadsheets, export Excel/CSV, and issue QR codes parents can verify.",
    icon: Printer,
  },
] as const;

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How does result computation actually work?",
    answer:
      "Each subject total is your class-score weight (default 30%) plus the exam weight (default 70%), both configurable per school. That total maps to a grade on your school's grading scale, and the aggregate sums the core-subject grades plus the best electives. Positions use competition ranking, so students with identical results share a place and the next rank skips accordingly.",
  },
  {
    question: "Can several schools use one installation?",
    answer:
      "Yes. The system is multi-tenant: every school's data is separated at the database level with Row Level Security, so one school can never read or write another's records. A Super Admin area lets the software owner manage schools, suspend accounts and post announcements.",
  },
  {
    question: "Do parents need an account to verify a report card?",
    answer:
      "No. Scan the QR code on a report card or visit the Verify page and type the code. It shows only a summary — name, class, school, term, aggregate, average and position — never photos or other personal data, and requests are rate-limited.",
  },
  {
    question: "What happens to my data if I stop paying?",
    answer:
      "There is nothing to stop paying. The licence is lifetime: no renewal, no expiry, no activation server phoning home. Your data stays in your own database.",
  },
  {
    question: "Does it work offline?",
    answer:
      "Score entry is designed to queue edits and sync once you reconnect, and the app is installable to a device home screen. Full offline caching for the analysis screens is not shipped yet — we would rather tell you that plainly than let you discover it in an exam week.",
  },
  {
    question: "Which schools is it built for?",
    answer:
      "Ghanaian Basic and Junior High Schools first — SBA, terminal and mock assessments with BECE-style aggregates. The grading scales, weightings and remark templates are all configurable, so senior high schools can adapt it readily.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SkipLink />
      <ScrollProgress />
      <SiteHeader />

      <main id="main">

      {/* ================= HERO ================= */}
      <section className="relative isolate overflow-hidden">
        {/* Layered background: gradient wash + blueprint grid + floating orbs */}
        <div aria-hidden className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-gradient-to-b from-blue-50 via-background to-background dark:from-blue-950/40 dark:via-background dark:to-background" />
          <div className="absolute inset-0 opacity-[0.35] [background-image:linear-gradient(to_right,rgba(37,99,235,0.10)_1px,transparent_1px),linear-gradient(to_bottom,rgba(37,99,235,0.10)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />
          <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-blue-400/25 blur-3xl animate-float-slow" />
          <div className="absolute -right-20 top-32 h-80 w-80 rounded-full bg-violet-400/25 blur-3xl animate-float-slow" style={{ animationDelay: "2s" }} />
          <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-emerald-300/20 blur-3xl animate-float" />
        </div>

        <div className="container-page pb-10 pt-16 sm:pt-20">
          <div className="flex flex-col items-center text-center">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-accent/60 bg-accent/15 px-4 py-1.5 text-xs font-semibold text-accent-foreground shadow-sm sm:text-sm">
                <Sparkles className="h-4 w-4" />
                Complete solution for SBA, Mock &amp; Report Card analysis
              </span>
            </Reveal>

            <Reveal delay={80}>
              <h1 className="mt-6 max-w-4xl text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl">
                The smart choice for{" "}
                <span className="text-gradient">efficient assessment</span> and{" "}
                <span className="relative whitespace-nowrap">
                  <span className="text-gradient-gold">performance</span>
                </span>{" "}
                management
              </h1>
            </Reveal>

            <Reveal delay={140}>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Built for Ghanaian Basic/JHS schools. Enter marks once and get broadsheets, BECE-style
                report cards, rankings and predictive analytics — automatically, accurately, in
                seconds.
              </p>
            </Reveal>

            <Reveal delay={200}>
              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
                <Button size="lg" className="sheen w-full gap-2 sm:w-auto" asChild>
                  <Link href="/login">
                    Sign in to your school <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" className="w-full gap-2 sm:w-auto" asChild>
                  <Link href="#features">
                    Explore the features
                  </Link>
                </Button>
              </div>
            </Reveal>

            <Reveal delay={260}>
              <p className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Lifetime licence
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> No renewal, no expiry
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Multi-school &amp; secure
                </span>
              </p>
            </Reveal>
          </div>

          {/* Live 3D dashboard preview */}
          <Reveal delay={120} className="mt-14">
            <HeroPreview />
          </Reveal>

          {/* Value badges */}
          <div className="stagger mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {VALUE_BADGES.map((badge) => {
              const Icon = badge.icon;
              return (
                <div
                  key={badge.label}
                  className="group flex items-center gap-2.5 rounded-2xl border bg-card/80 p-3 shadow-soft backdrop-blur transition-transform duration-200 hover:-translate-y-1"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${badge.tone} text-white shadow-sm transition-transform duration-300 group-hover:rotate-6`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-semibold leading-tight sm:text-sm">{badge.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= STATS STRIP ================= */}
      <section className="border-y border-border bg-gradient-to-r from-slate-900 via-blue-900 to-violet-900 py-10 text-white">
        <div className="container-page grid grid-cols-2 gap-6 sm:grid-cols-4">
          {[
            { label: "Marks computed", value: 100, suffix: "%", caption: "automatically" },
            { label: "Report cards", value: 5, suffix: " min", caption: "whole class, printed" },
            { label: "Subjects analysed", value: 12, suffix: "+", caption: "core & electives" },
            { label: "Licence", value: 0, suffix: "", caption: "renewals, forever" },
          ].map((stat, i) => (
            <Reveal key={stat.label} delay={i * 70} className="text-center">
              <p className="text-2xl font-black tabular-nums sm:text-3xl">
                <CountUp value={stat.value} suffix={stat.suffix} />
              </p>
              <p className="eyebrow mt-1 text-on-dark">{stat.label}</p>
              <p className="text-caption text-on-dark-subtle">{stat.caption}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ================= FEATURES ================= */}
      <Section id="features">
        <Container>
          <SectionHeading
            eyebrow="Everything included"
            title="One system for the whole assessment cycle"
            description="From the first mark typed to the last report card signed — no spreadsheets, no manual tallies, no re-typing."
          />

          <div className="mt-12 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => (
              <Reveal key={feature.title} delay={Math.min(index, 8) * 55} className="h-full">
                <FeatureCard feature={feature} />
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* ================= ANALYTICS SHOWCASE ================= */}
      <section
        id="analytics"
        className="relative scroll-mt-20 overflow-hidden bg-slate-950 py-20 text-white"
      >
        <div aria-hidden className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(124,58,237,0.35),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(37,99,235,0.35),transparent_55%)]" />
          <div className="grid-bg absolute inset-0 opacity-30" />
        </div>

        <div className="container-page relative">
          <SectionHeading
            tone="dark"
            eyebrow="Live analytics"
            title="Charts that answer the questions heads actually ask"
            description="Which subject is dragging the average down? Who is improving? Who is at risk before the mock? It is all computed and drawn for you."
          />

          <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-3">
            <Reveal className="lg:col-span-2">
              <Card className="h-full border-white/15 bg-white/5 backdrop-blur">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base text-white">
                    <TrendingUp className="h-4 w-4 text-emerald-400" />
                    Performance tracking
                  </CardTitle>
                  <p className="text-caption text-on-dark-muted">
                    Cohort average from Mid-Term 1 to End of Term 2.
                  </p>
                </CardHeader>
                <CardContent className="chart-on-dark">
                  <LineChart
                    labels={["Mid-Term 1", "End Term 1", "Mid-Term 2", "End Term 2"]}
                    series={[
                      { label: "This cohort", points: [54, 61, 64, 72], colour: "#34d399" },
                      { label: "School target", points: [65, 65, 65, 65], colour: "#94a3b8", dashed: true },
                    ]}
                    min={30}
                    max={100}
                    suffix="%"
                    height={220}
                  />
                </CardContent>
              </Card>
            </Reveal>

            <Reveal delay={80}>
              <Card className="h-full border-white/15 bg-white/5 backdrop-blur">
                <CardHeader>
                  <CardTitle className="text-base text-white">Cohort projection</CardTitle>
                  <p className="text-caption text-on-dark-muted">Linear estimate with confidence.</p>
                </CardHeader>
                <CardContent className="chart-on-dark flex flex-col items-center justify-center gap-3">
                  <RadialGauge
                    value={76}
                    label="next average"
                    caption="Rising 5.4 pts per assessment"
                    ariaLabel="Projected next average: 76%, rising 5.4 points per assessment"
                    size={150}
                    colour="#a78bfa"
                    colourTo="#f0abfc"
                  />
                  <p className="text-center text-xs leading-relaxed text-on-dark-muted">
                    Projections are labelled estimates — never presented as facts.
                  </p>
                </CardContent>
              </Card>
            </Reveal>

            <Reveal delay={40} className="lg:col-span-2">
              <Card className="h-full border-white/15 bg-white/5 backdrop-blur">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base text-white">
                    <Table2 className="h-4 w-4 text-blue-300" />
                    Subject means &amp; grade spread
                  </CardTitle>
                  <p className="text-caption text-on-dark-muted">
                    Blue bars are core subjects, violet are electives.
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="chart-on-dark">
                    <BarChart
                      data={[
                        { label: "English", value: 78.4, colour: "#60a5fa" },
                        { label: "Maths", value: 71.2, colour: "#60a5fa" },
                        { label: "Science", value: 74.9, colour: "#60a5fa" },
                        { label: "Social", value: 82.1, colour: "#a78bfa" },
                        { label: "RME", value: 86.3, colour: "#a78bfa" },
                        { label: "ICT", value: 80.7, colour: "#a78bfa" },
                      ]}
                      primaryLabel="School mean"
                      suffix="%"
                      height={200}
                    />
                  </div>
                </CardContent>
              </Card>
            </Reveal>

            <Reveal delay={120}>
              <Card className="flex h-full flex-col border-white/15 bg-white/5 backdrop-blur">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base text-white">
                    <ScanSearch className="h-4 w-4 text-amber-300" />
                    At-risk watchlist
                  </CardTitle>
                  <p className="text-caption text-on-dark-muted">Flagged automatically each assessment.</p>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-2">
                  {[
                    { name: "Kofi Mensah", note: "2 failing · avg 38.4" },
                    { name: "Ama Boateng", note: "projected 41 · falling" },
                    { name: "Yaw Danso", note: "3 failing · avg 35.1" },
                    { name: "Esi Owusu", note: "projected 44 · falling" },
                  ].map((student, i) => (
                    <div
                      key={student.name}
                      className="flex items-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-2.5 py-1.5"
                      style={{ animation: "em-fade-up .5s ease both", animationDelay: `${i * 80}ms` }}
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                      <span className="min-w-0 flex-1 truncate text-caption font-medium text-white">
                        {student.name}
                      </span>
                      <span className="shrink-0 text-caption text-rose-200">{student.note}</span>
                    </div>
                  ))}
                  <Link
                    href="/login"
                    className="mt-auto inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] border border-white/25 px-3 py-2.5 text-caption font-semibold text-on-dark transition-colors hover:bg-white/10 hover:text-white"
                  >
                    View the full watchlist
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </CardContent>
              </Card>
            </Reveal>
          </div>

          <Reveal delay={60} className="mt-4">
            <Card className="border-white/15 bg-white/5 backdrop-blur">
              <CardHeader>
                <CardTitle className="text-base text-white">Grade × subject matrix</CardTitle>
                <p className="text-caption text-on-dark-muted">
                  Class means for every subject. Below-target classes are bold and marked †, so the
                  weak spots read even without colour.
                </p>
              </CardHeader>
              <CardContent className="chart-on-dark">
                <Heatmap
                  caption="Class × subject matrix: mean score per class and subject"
                  target={65}
                  columns={["English", "Maths", "Science", "Social", "RME", "ICT", "Arts"]}
                  rows={[
                    { label: "JHS 3A", cells: [78, 71, 75, 82, 86, 81, 74] },
                    { label: "JHS 3B", cells: [74, 68, 72, 79, 83, 77, 71] },
                    { label: "JHS 2A", cells: [81, 75, 78, 85, 88, 84, 77] },
                    { label: "JHS 2B", cells: [72, 64, 69, 77, 80, 74, 68] },
                    { label: "JHS 1A", cells: [69, 61, 66, 74, 78, 71, 65] },
                  ]}
                  compact
                />
              </CardContent>
            </Card>
          </Reveal>
        </div>
      </section>

      {/* ================= WORKFLOW ================= */}
      <Section id="workflow">
        <Container>
          <SectionHeading eyebrow="How it works" title="Four steps from marks to signed reports" />

          <div className="relative mt-14">
            {/* connector: runs through the centre of the 56px icon plates */}
            <div
              aria-hidden
              className="absolute inset-x-7 top-7 hidden h-px bg-gradient-to-r from-blue-500 via-violet-500 to-emerald-500 lg:block"
            />
            <ol className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <Reveal key={step.title} delay={index * 90} as="li" className="relative">
                    <div className="relative z-10 mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-card shadow-soft">
                      <Icon className="h-6 w-6 text-primary" aria-hidden />
                      <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow-sm">
                        {index + 1}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold">{step.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                  </Reveal>
                );
              })}
            </ol>
          </div>
        </Container>
      </Section>

      {/* ================= TRUST / SECURITY ================= */}
      <section className="border-y border-border bg-muted/40 py-20">
        <div className="container-page grid items-stretch gap-6 sm:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "School data isolation",
              body: "Postgres Row Level Security means one school physically cannot read another's data — enforced in the database, not just the interface.",
            },
            {
              icon: Lock,
              title: "Secure by default",
              body: "Role-based access, forced first-login password change, login rate limiting, optional two-factor for admins and hardened security headers.",
            },
            {
              icon: WifiOff,
              title: "Built to be honest",
              body: "No feature is advertised before it works. If a capability is still in progress, the system says so inside the app.",
            },
          ].map((item, i) => (
            <Reveal key={item.title} delay={i * 80} className="h-full">
              <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-soft transition-transform duration-200 hover:-translate-y-1">
                <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-[10px] bg-primary/10">
                  <item.icon className="h-5 w-5 text-primary" aria-hidden />
                </span>
                <h3 className="text-lg font-semibold">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <Section id="faq">
        <Container>
          <SectionHeading
            eyebrow="Questions"
            title="Straight answers"
            description="Including the ones most software pages avoid."
          />
          <Reveal delay={80} className="mt-10">
            <Faq items={FAQ_ITEMS} />
          </Reveal>
        </Container>
      </Section>

      {/* ================= CTA ================= */}
      <section className="pb-20 pt-4">
        <Reveal className="container-page">
          <div className="relative isolate overflow-hidden rounded-2xl px-6 py-12 text-center text-white shadow-lift sm:px-12">
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-blue-900 via-violet-800 to-blue-700 animate-gradient-x" />
            <div aria-hidden className="grid-bg absolute inset-0 -z-10 opacity-30" />
            <div aria-hidden className="absolute -right-16 -top-16 -z-10 h-64 w-64 rounded-full bg-white/15 blur-3xl animate-float-slow" />

            <GraduationCap className="mx-auto mb-4 h-10 w-10 animate-bob" />
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Better analysis, brighter future.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-on-dark sm:text-base">
              Sign in to your school&apos;s workspace, or verify a report card in seconds — no account
              needed.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" variant="gold" className="sheen w-full gap-2 sm:w-auto" asChild>
                <Link href="/login">
                  Sign in to your school <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="on-dark" className="w-full gap-2 sm:w-auto" asChild>
                <Link href="/verify">
                  <QrCode className="h-4 w-4" /> Verify a report card
                </Link>
              </Button>
            </div>
            <p className="mt-5 inline-flex items-center gap-1.5 text-caption text-on-dark-muted">
              <Phone className="h-3.5 w-3.5" /> Call or WhatsApp: 024 266 5367
            </p>
          </div>
        </Reveal>
      </section>

      </main>

      <SiteFooter />
    </div>
  );
}
