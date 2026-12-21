import Image from "next/image";
import Link from "next/link";
import { FORMULAS, LOCKED, TOPIC_COLOR, TOTAL_FORMULAS, type Topic } from "@/lib/bank";
import { Tex } from "@lemmory/ui/Tex";
import { Container, CtaLink, DemoCTA, SectionTitle } from "@/components/site/blocks";
import { TryIt } from "@/components/site/TryIt";
import { ForgettingCurve, RESEARCH } from "@/components/site/research";
import { ScrollReveal } from "@/components/site/ScrollReveal";
import { ProductTour } from "@/components/site/ProductTour";
import { ReviewCalendar, ReviewRoute, StepCard } from "@/components/site/HowItWorks";

// The homepage's wording, top to bottom. Lists of items (problems, steps, topics) follow below.
const TEXT = {
  hero: {
      body: "Flashcards with spaced repetition, built for competition math. Teachers assign the formulas they teach, students spend five minutes a day, and each formula returns right before it's forgotten.",
    button: "Try the student demo",
    second: "See the teacher view",
  },
  bank: { title: <>{TOTAL_FORMULAS} formulas, from AMC 8 to AIME and calculus rounds</>, link: "See the formula bank", linkNote: "Open it in the demo" },
  mission: {
    quote: "Every formula a student learns should still be there on contest day.",
    body: "We make review part of the course, so every student keeps what they're taught, not just the ones with perfect study habits.",
  },
  inside: { title: "A look inside", body: "Real screens from the app. The demo has all of them, with a sample class you can click around." },
  how: {
    schedulerTitle: "One formula, 90 days",
    schedulerBody: "Each right answer pushes the next review further out. A miss stays in that day's review until it's right, then the card comes back sooner. Two misses in a row on problems send it back to recall. Each square is a day:",
    fsrsTitle: "What is FSRS?",
    fsrsBody: "FSRS (Free Spaced Repetition Scheduler) is the open-source algorithm that decides when each card comes back. From a student's answers on a card, it estimates how strong that memory is, then schedules the next review for the day recall is predicted to drop to 90%. We use its published default settings, trained on hundreds of millions of real reviews.",
  },
  research: { title: "Built on how memory actually works" },
};

const PROBLEMS = [
  { title: "Formulas fade", body: "A week after studying, students who only re-read remembered 40%." },
  { title: "Classes move on", body: "A class learns a formula, then jumps straight into the next topic." },
  { title: "Sources are scattered across the internet", body: "AoPS Wiki, random PDFs, forum posts." },
];

// One well-known formula per topic, as a taste of the bank.
const TOPICS: { topic: Topic; sample: string; tex: string }[] = [
  { topic: "Algebra", sample: "Vieta's Formulas", tex: "r_1 + r_2 = -\\tfrac{b}{a}" },
  { topic: "Geometry", sample: "Power of a Point", tex: "PA \\cdot PB = PC \\cdot PD" },
  { topic: "Trigonometry", sample: "Law of Cosines", tex: "c^2 = a^2 + b^2 - 2ab\\cos C" },
  { topic: "Number Theory", sample: "Legendre's Formula", tex: "\\nu_p(n!) = \\sum_{i \\ge 1} \\left\\lfloor \\tfrac{n}{p^i} \\right\\rfloor" },
  { topic: "Combinatorics", sample: "Stars and Bars", tex: "\\binom{n+k-1}{k-1}" },
  { topic: "Probability", sample: "Bayes' Theorem", tex: "P(A \\mid B) = \\tfrac{P(B \\mid A)\\,P(A)}{P(B)}" },
  { topic: "Calculus", sample: "Power Rule", tex: "\\tfrac{d}{dx}\\, x^n = n x^{n-1}" },
];

const COUNTS = [...FORMULAS, ...LOCKED].reduce<Partial<Record<Topic, number>>>((m, f) => ({ ...m, [f.topic]: (m[f.topic] ?? 0) + 1 }), {});

const STEPS = [
  { title: "The teacher assigns", body: "Keep teaching your own curriculum. Each week, assign the formulas you covered, and they go into every student's deck." },
  { title: "Students review daily", body: "A few minutes a day: type each formula from memory, then, once it sticks, use it on real problems." },
  { title: "It comes back on time", body: "Each card returns right before it would be forgotten." },
];

export default function Overview() {
  return (
    <div>
      <ScrollReveal />
      <section className="overflow-x-clip border-b border-line">
        <Container className="grid items-center gap-12 pt-12 pb-10 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-16 lg:pt-20">
          <div>
            {/* Two lines, two voices: the promise in ink, then the harder part a step quieter. */}
            <h1 className="text-[37px] leading-[1.02] font-bold tracking-[-0.045em] sm:text-[60px]">
              <span className="block">Remember every formula.</span>
              <span className="block text-ink/40">Know when to use it.</span>
            </h1>
            <p className="mt-7 max-w-[34rem] text-lg leading-relaxed text-pretty text-ink/75">{TEXT.hero.body}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <CtaLink href="/student">{TEXT.hero.button}</CtaLink>
              <Link href="/teacher" className="font-medium underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
                {TEXT.hero.second}
              </Link>
            </div>
          </div>
          {/* The real card, recall then application, right where the product needs explaining. */}
          <TryIt />
        </Container>
        {/* Where that card goes next: its review days, drawn as a route to contest day. */}
        <Container className="pt-6 pb-14 lg:pb-16">
          <div className="border-t border-line pt-8">
            <ReviewRoute />
          </div>
        </Container>
      </section>

      <Container as="section" className="py-20 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle reveal className="max-w-xl">
            {TEXT.bank.title}
          </SectionTitle>
          <Link href="/student/bank" className="font-medium underline decoration-ink/25 underline-offset-4 hover:decoration-ink">
            {TEXT.bank.link}
          </Link>
        </div>
        {/* One row per topic, like a list in the app: the topic, a formula from it, and how many there are. */}
        <ul data-reveal className="mt-10 overflow-hidden rounded-xl border border-line bg-white">
          {TOPICS.map((t) => (
            <li key={t.topic} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 border-b border-line px-5 py-3.5 last:border-b-0 sm:grid-cols-[11rem_12rem_minmax(0,1fr)_3rem]">
              <p className="flex items-center gap-2.5 font-medium">
                <span className="size-2 rounded-full" style={{ background: TOPIC_COLOR[t.topic] }} />
                {t.topic}
              </p>
              <p className="tabular-nums text-right text-sm text-ink/55 sm:order-last">{COUNTS[t.topic] ?? 0}</p>
              <p className="col-span-2 text-sm text-ink/60 sm:col-span-1">{t.sample}</p>
              <Tex math={t.tex} className="math-scroll col-span-2 block text-[15px] sm:col-span-1" />
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-ink/55">{TEXT.bank.linkNote}: every formula has its recall card and practice problems.</p>
      </Container>

      {/* The photo is nearly black at its edges, so it runs straight into the dark section. */}
      <section className="bg-ink text-white">
        <div className="grid lg:grid-cols-2">
          {/* Photo by Kevin Yudhistira Alloni: unsplash.com/photos/WBU233kGI6g (Unsplash License). */}
          <div className="relative aspect-[21/9] lg:aspect-auto">
            <Image src="/photos/desk-at-night-large.jpg" alt="A student seen from behind, working late at a desk under a lamp, with a calendar and sticky notes on the wall" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="px-5 py-16 lg:px-16 lg:py-24">
            <h2 data-reveal className="max-w-2xl text-[30px] leading-[1.15] font-semibold tracking-[-0.03em] text-balance sm:text-[38px] lg:max-w-lg">
              Right now, no one actively helps students put formulas into long-term memory.
            </h2>
            <ol className="mt-10 grid gap-x-8 md:grid-cols-3 lg:max-w-lg lg:grid-cols-1">
              {PROBLEMS.map((p, i) => (
                <li key={p.title} data-reveal className="flex gap-5 border-t border-white/15 py-5">
                  <span className="tabular-nums text-lg leading-7 font-semibold text-lemon">{i + 1}</span>
                  <div>
                    <h3 className="text-lg font-medium tracking-[-0.015em]">{p.title}</h3>
                    <p className="mt-1 leading-relaxed text-white/65">{p.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="border-b border-line">
        <Container className="py-20 lg:py-28">
          <blockquote data-reveal className="max-w-3xl border-l-[5px] border-lemon pl-6 sm:pl-8">
            <p className="text-[28px] leading-[1.2] font-semibold tracking-[-0.03em] text-balance sm:text-[40px]">{TEXT.mission.quote}</p>
            <p className="mt-5 max-w-xl text-lg text-ink/65">{TEXT.mission.body}</p>
          </blockquote>
        </Container>
      </section>

      <section id="inside" className="scroll-mt-20 py-20 lg:py-24">
        <Container>
          <SectionTitle reveal>{TEXT.inside.title}</SectionTitle>
          <p data-reveal className="mt-3 max-w-2xl text-lg text-ink/65">
            {TEXT.inside.body}
          </p>
          <div data-reveal className="mt-10">
            <ProductTour />
          </div>
        </Container>
      </section>

      <section id="how" className="scroll-mt-20 overflow-x-clip border-y border-line bg-white py-20 lg:py-24">
        <Container>
          <h2 data-reveal className="text-[32px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[52px]">
            <span className="block">Five minutes a day.</span>
            <span className="block text-ink/40">The scheduling is automatic.</span>
          </h2>
          <ol className="mt-14 grid gap-x-10 gap-y-12 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} data-reveal>
                <StepCard step={i} />
                <p className="mt-6 flex items-center gap-2.5 text-lg font-semibold tracking-[-0.015em]">
                  <span className="tabular-nums grid size-6 place-items-center rounded-md bg-lemon text-sm">{i + 1}</span>
                  {s.title}
                </p>
                <p className="mt-1.5 leading-relaxed text-ink/65">{s.body}</p>
              </li>
            ))}
          </ol>

          <div data-reveal className="mt-20 lg:mt-24">
            <h3 className="text-[26px] leading-tight font-bold tracking-[-0.03em] sm:text-[30px]">{TEXT.how.schedulerTitle}</h3>
            <p className="mt-2 max-w-2xl leading-relaxed text-ink/65">{TEXT.how.schedulerBody}</p>
            <ReviewCalendar />
            <aside className="mt-12 max-w-3xl rounded-xl border border-line bg-canvas px-6 py-5">
              <p className="font-semibold">{TEXT.how.fsrsTitle}</p>
              <p className="mt-1.5 leading-relaxed text-ink/70">{TEXT.how.fsrsBody}</p>
            </aside>
          </div>
        </Container>
      </section>

      <section id="research" className="scroll-mt-20">
        <Container className="py-20 lg:py-24">
          <SectionTitle reveal>{TEXT.research.title}</SectionTitle>
          <div className="mt-10 grid items-start gap-12 lg:grid-cols-[1fr_1.15fr]">
            <div data-reveal>
              <ForgettingCurve />
            </div>
            <div className="divide-y divide-line">
              {RESEARCH.map((r) => (
                <article key={r.label} data-reveal className="py-5 first:pt-0">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className="tabular-nums text-2xl font-bold tracking-[-0.035em]">{r.stat}</span>
                    <span className="text-sm text-ink/55">{r.label}</span>
                  </p>
                  <p className="mt-1.5 leading-relaxed text-ink/70">{r.use}</p>
                  <a href={r.href} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm text-ink/55 underline decoration-ink/20 underline-offset-2 hover:text-ink">
                    {r.cite}
                  </a>
                </article>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <DemoCTA />
    </div>
  );
}
