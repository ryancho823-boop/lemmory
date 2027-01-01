import Image from "next/image";
import { Plus } from "lucide-react";
import { FORMULAS, LOCKED, TOPIC_COLOR, TOTAL_FORMULAS, type Topic } from "@/lib/bank";
import { FREE_FOR_NOW, PRICES, TRIAL_DAYS } from "@/lib/pricing";
import { Tex } from "@lemmory/ui/Tex";
import { Container, CtaLink, SectionTitle, StartCTA, TextLink } from "@/components/site/blocks";
import { TryIt } from "@/components/site/TryIt";
import { ForgettingCurve, RESEARCH } from "@/components/site/research";
import { ProductTour } from "@/components/site/ProductTour";
import { ReviewCalendar, ReviewRoute, StepCard } from "@/components/site/HowItWorks";

// The homepage's wording, top to bottom. Lists of items (steps, topics, questions) follow below.
const TEXT = {
  hero: {
    body: "Daily review for competition math. Teachers assign the formulas they teach, students spend five minutes a day, and each formula comes back right before it's forgotten.",
    button: "Get started",
    second: "Try the demo",
  },
  how: {
    title: "Five minutes a day, scheduled for you",
    calendarTitle: "One formula, 90 days",
    calendarBody: "Each right answer pushes the next review further out. A miss brings the card back sooner. Pick what happens and see the days change:",
    fsrsTitle: "How the schedule is worked out",
    fsrsBody:
      "Lemmory uses FSRS (Free Spaced Repetition Scheduler), an open-source algorithm. From a student's answers on a card, it estimates how strong that memory is, then schedules the next review for the day recall is predicted to drop to 90%. We use its published default settings.",
  },
  problem: {
    title: "Classes teach a formula once, then move on",
    body: "By contest day, the students who still know it are the ones with perfect study habits. Lemmory makes review part of the course, so everyone else keeps it too.",
  },
  inside: { title: "What students and teachers see" },
  bank: {
    title: <>{TOTAL_FORMULAS} formulas, from AMC 8 to AIME and calculus rounds</>,
    body: "Every formula has its recall card and practice problems. Here's one from each topic.",
    link: "Browse formulas in the demo",
  },
  research: { title: "Built on how memory works" },
  faq: { title: "Common questions" },
};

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
  { title: "The teacher assigns", body: "Keep your own curriculum. Each week, assign the formulas you covered, and they go into every student's deck." },
  { title: "Students review daily", body: "They type each formula from memory. Once it sticks, they use it on real contest problems." },
  { title: "It comes back on time", body: "Each card returns right before it would be forgotten, with longer and longer gaps." },
];

const QUESTIONS = [
  { q: "Do I have to change how I teach?", a: "No. Keep your own course and assign formulas as you cover them. Lemmory only handles the review." },
  { q: "What if a student types the formula a different way?", a: "Any equivalent form counts, and a one-letter typo gets a free retry." },
  {
    q: "What does it cost?",
    a: FREE_FOR_NOW
      ? `Nothing for now: Lemmory is free for classes, clubs and students on their own. Later, academies and clubs will pay $${PRICES.academy.perStudent} per student a month, with clubs capped at $${PRICES.club.classCap} a class, and students on their own will pay $${PRICES.student.monthly} a month. Students in a teacher's class never pay. We'll tell you before we start charging.`
      : `Teachers and students on their own start with ${TRIAL_DAYS} free days. After that, academies and clubs pay $${PRICES.academy.perStudent} per student a month, with clubs capped at $${PRICES.club.classCap} a class, and students on their own pay $${PRICES.student.monthly} a month. Students in a teacher's class never pay. Payments aren't connected yet, so nothing is charged for now.`,
  },
  { q: "Can students under 13 use it?", a: "Yes, once a parent or their school agrees. We ask for a parent's email at sign-up, and they can sign online." },
  { q: "Can I use it without a class?", a: "Yes. Sign up as a student on your own, pick formulas from the bank, and review them on the same schedule." },
];

export default function Home() {
  return (
    <div>
      <section className="border-b border-line">
        <Container className="grid items-center gap-12 pt-12 pb-10 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-16 lg:pt-20">
          <div>
            <h1 className="text-[40px] leading-[1.02] font-bold tracking-[-0.045em] sm:text-[60px]">
              <span className="block">Remember every formula.</span> <span className="block">Know when to use it.</span>
            </h1>
            <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-pretty text-ink/75">{TEXT.hero.body}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <CtaLink href="/signup">{TEXT.hero.button}</CtaLink>
              <TextLink href="/demo">{TEXT.hero.second}</TextLink>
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

      <section id="how" className="scroll-mt-16 border-b border-line bg-white py-20 lg:py-24">
        <Container>
          <SectionTitle>{TEXT.how.title}</SectionTitle>
          <ol className="mt-10 grid gap-x-10 gap-y-12 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <StepCard step={i} />
                <h3 className="mt-5 flex items-center gap-2.5 text-lg font-semibold">
                  <span className="tabular-nums grid size-6 place-items-center rounded-md bg-lemon text-sm">{i + 1}</span>
                  {s.title}
                </h3>
                <p className="mt-1.5 leading-relaxed text-ink/75">{s.body}</p>
              </li>
            ))}
          </ol>

          <div className="mt-20">
            <h3 className="text-2xl font-bold">{TEXT.how.calendarTitle}</h3>
            <p className="mt-2 max-w-2xl leading-relaxed text-ink/75">{TEXT.how.calendarBody}</p>
            <ReviewCalendar />
            <details className="mt-8 max-w-3xl">
              <summary className="cursor-pointer py-2 font-semibold hover:underline">{TEXT.how.fsrsTitle}</summary>
              <p className="mt-1 leading-relaxed text-ink/75">{TEXT.how.fsrsBody}</p>
            </details>
          </div>
        </Container>
      </section>

      {/* The photo is nearly black at its edges, so it runs straight into the dark section. */}
      <section className="bg-ink text-white">
        <div className="grid lg:grid-cols-2">
          {/* Photo by Kevin Yudhistira Alloni: unsplash.com/photos/WBU233kGI6g (Unsplash License). */}
          <div className="relative aspect-[16/9]">
            <Image src="/photos/desk-at-night-large.jpg" alt="A student seen from behind, working late at a desk under a lamp, with a calendar and sticky notes on the wall" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="self-center px-5 py-14 lg:px-16">
            <SectionTitle className="max-w-lg">{TEXT.problem.title}</SectionTitle>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/75">{TEXT.problem.body}</p>
          </div>
        </div>
      </section>

      <Container as="section" className="py-20 lg:py-24">
        <SectionTitle>{TEXT.inside.title}</SectionTitle>
        <div className="mt-10">
          <ProductTour />
        </div>
      </Container>

      <section id="bank" className="scroll-mt-16 border-y border-line bg-white py-20 lg:py-24">
        <Container>
          <SectionTitle className="max-w-xl">{TEXT.bank.title}</SectionTitle>
          <p className="mt-3 max-w-2xl text-lg text-ink/75">{TEXT.bank.body}</p>
          <ul className="mt-10 border-t border-line">
            {TOPICS.map((t) => (
              <li key={t.topic} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 border-b border-line py-3.5 sm:grid-cols-[11rem_12rem_minmax(0,1fr)_7rem]">
                <p className="flex items-center gap-2.5 font-semibold">
                  <span className="size-2.5 rounded-full" style={{ background: TOPIC_COLOR[t.topic] }} />
                  {t.topic}
                </p>
                <p className="tabular-nums text-right text-sm text-mute sm:order-last">{COUNTS[t.topic] ?? 0} formulas</p>
                <p className="col-span-2 text-ink/75 sm:col-span-1">{t.sample}</p>
                <Tex math={t.tex} className="math-scroll col-span-2 block sm:col-span-1" />
              </li>
            ))}
          </ul>
          <div className="mt-5">
            <TextLink href="/demo/student/bank">{TEXT.bank.link}</TextLink>
          </div>
        </Container>
      </section>

      <Container as="section" id="research" className="scroll-mt-16 py-20 lg:py-24">
        <SectionTitle>{TEXT.research.title}</SectionTitle>
        <div className="mt-10 grid items-start gap-12 lg:grid-cols-[1fr_1.15fr]">
          <ForgettingCurve />
          <div className="divide-y divide-line-2">
            {RESEARCH.map((r) => (
              <article key={r.label} className="py-5 first:pt-0">
                <h3 className="text-lg font-semibold">{r.use}</h3>
                <p className="mt-1 leading-relaxed text-ink/75">{r.body}</p>
                <a href={r.href} target="_blank" rel="noreferrer" className="mt-1.5 inline-block text-sm text-mute underline decoration-ink/25 underline-offset-2 hover:text-ink">
                  {r.cite}
                </a>
              </article>
            ))}
          </div>
        </div>
      </Container>

      <section className="border-t border-line">
        <Container className="grid gap-8 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16 lg:py-24">
          <SectionTitle>{TEXT.faq.title}</SectionTitle>
          <div className="border-t border-line-2">
            {QUESTIONS.map((x) => (
              <details key={x.q} className="group border-b border-line-2">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
                  {x.q}
                  <Plus aria-hidden size={20} className="shrink-0 text-mute transition-transform group-open:rotate-45 motion-reduce:transition-none" />
                </summary>
                <p className="max-w-2xl pb-5 leading-relaxed text-ink/75">{x.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      <StartCTA />
    </div>
  );
}
