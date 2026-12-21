"use client";

import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { Tex } from "@lemmory/ui/Tex";
import { cx } from "@lemmory/ui/ui";
import { ACCENT } from "@/lib/accents";

/** A small plain card: a slice of the real screen for that step. */
function Printed({ children }: { children: React.ReactNode }) {
  return <div className="flex h-44 flex-col justify-center rounded-lg border border-line bg-white p-5">{children}</div>;
}

/** A glimpse of each step, drawn from the real screens. */
export function StepCard({ step }: { step: number }) {
  if (step === 0)
    return (
      <Printed>
        <ul className="divide-y divide-line">
          {["Vieta's Formulas", "Power of a Point"].map((name) => (
            <li key={name} className="flex items-center justify-between gap-3 py-2.5 font-medium">
              {name}
              <span className="flex items-center gap-1 text-sm text-good">
                <Check size={14} strokeWidth={3} /> Assigned
              </span>
            </li>
          ))}
          <li className="flex items-center justify-between gap-3 py-2.5 font-medium">
            Stars and Bars
            <span className="flex items-center gap-1 rounded-md bg-ink px-2 py-1 text-sm font-medium text-white">
              <Plus size={14} strokeWidth={3} /> Assign
            </span>
          </li>
        </ul>
      </Printed>
    );
  if (step === 1)
    return (
      <Printed>
        <p className="text-sm font-medium text-ink/55">Recall</p>
        <div className="mt-3 flex items-center gap-3 text-lg">
          <Tex math="r_1 + r_2 =" />
          <span className="flex-1 rounded-md border border-good bg-good/5 px-3 py-1.5">
            <Tex math="-\tfrac{b}{a}" />
          </span>
        </div>
        <p className="mt-3 flex items-center gap-1.5 font-semibold text-good">
          <Check size={16} strokeWidth={3} /> Correct
        </p>
      </Printed>
    );
  return (
    <Printed>
      <p className="font-medium">Vieta&apos;s Formulas</p>
      <p className="mt-0.5 text-sm text-ink/55">Next review</p>
      <p className="tabular-nums mt-2 text-4xl font-bold tracking-[-0.04em]">in 14 days</p>
    </Printed>
  );
}

// When one formula comes back, from packages/core/src/srs.ts (FSRS defaults, 90% target). Each list
// is review() run on that pattern of answers: "r" recall, "p" problem, "x" the review that was missed.
// Recheck these if the scheduler's settings change.
const SCENARIOS = [
  {
    id: "right",
    label: "Always right",
    days: { 2: "r", 3: "p", 5: "p", 16: "p", 62: "p" },
    note: "5 reviews in 62 days. Problems start the day after recall sticks, and from there each gap is longer than the last.",
  },
  {
    id: "recall",
    label: "Miss the recall",
    days: { 2: "x", 3: "r", 5: "r", 11: "r", 12: "p", 14: "p", 25: "p", 71: "p" },
    note: "It stays a recall card and comes back the next day. Problems wait until day 12, once it sticks.",
  },
  {
    id: "problem",
    label: "Miss a problem",
    days: { 2: "r", 3: "p", 5: "x", 6: "p", 8: "p", 14: "p", 29: "p", 62: "p" },
    note: "It comes back the next day, then the gaps start small and grow again.",
  },
  {
    id: "twice",
    label: "Miss two in a row",
    days: { 2: "r", 3: "p", 5: "x", 6: "x", 7: "r", 9: "r", 10: "p", 12: "p", 23: "p", 69: "p" },
    note: "Two misses in a row mean the formula itself has faded, so it goes back to recall. Problems return on day 10.",
  },
] as const;

// The same marks as the route in the hero: class in ink, recall as an ink ring, problems in lemon, a miss in red.
const KINDS = {
  r: { label: "Recall", color: "#ffffff", text: "var(--color-ink)", ring: true },
  p: { label: "Problem", color: "var(--color-lemon)", text: "var(--color-ink)", ring: true },
  x: { label: "Missed", color: ACCENT.rose, text: "#ffffff", ring: false },
};
const CLASS = { label: "Learned in class", color: "var(--color-ink)", text: "#ffffff", ring: false };
const DAYS = 90;

/** Every day to scale, so the gaps between reviews are the picture. Pick what happens to see them change. */
export function ReviewCalendar() {
  const [id, setId] = useState<(typeof SCENARIOS)[number]["id"]>("right");
  const scenario = SCENARIOS.find((s) => s.id === id)!;
  const days: Record<number, keyof typeof KINDS> = scenario.days;
  return (
    <figure className="mt-8">
      <div className="flex flex-wrap gap-2">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={s.id === id}
            onClick={() => setId(s.id)}
            className={cx("h-8 rounded-md border px-3 text-sm font-medium transition-colors", s.id === id ? "border-ink bg-ink text-white" : "border-line-2 bg-white text-ink/75 hover:border-ink/40 hover:text-ink")}
          >
            {s.label}
          </button>
        ))}
      </div>
      <ol aria-label={`Reviews on days ${Object.keys(days).join(", ")} after the class`} className="mt-5 grid grid-cols-[repeat(10,minmax(0,1fr))] gap-1 sm:grid-cols-[repeat(18,minmax(0,1fr))] sm:gap-1.5">
        {Array.from({ length: DAYS }, (_, day) => {
          const k = day === 0 ? CLASS : days[day] && KINDS[days[day]];
          return (
            <li
              key={day}
              className={cx("tabular-nums flex aspect-square items-center justify-center rounded-[4px] text-sm font-semibold transition-colors duration-200", !k && "bg-ink/[0.06]", k?.ring && "ring-1 ring-ink ring-inset")}
              style={k ? { background: k.color, color: k.text } : undefined}
            >
              {k ? day : null}
            </li>
          );
        })}
      </ol>
      <figcaption className="mt-4">
        <p aria-live="polite" className="text-lg font-medium">
          {scenario.note}
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink/70">
          {[CLASS, ...Object.values(KINDS)].map((k) => (
            <span key={k.label} className="flex items-center gap-2">
              <span className={cx("size-3 rounded-[3px]", k.ring && "ring-1 ring-ink ring-inset")} style={{ background: k.color }} />
              {k.label}
            </span>
          ))}
        </p>
      </figcaption>
    </figure>
  );
}

/**
 * The hero's route: the "Always right" days above, drawn as stops on a line from the class to contest
 * day (day 90). Positions use a log scale so the first few days have room; the gap written on each leg
 * keeps the real spacing honest.
 */
const ROUTE_END = 90;
export function ReviewRoute() {
  const days: Record<number, keyof typeof KINDS> = SCENARIOS[0].days;
  const stops = [
    { day: 0, k: CLASS, label: "Learned in class" },
    ...Object.entries(days).map(([d, kind]) => ({ day: Number(d), k: KINDS[kind], label: KINDS[kind].label })),
  ];
  const at = (day: number) => Math.log1p(day) / Math.log1p(ROUTE_END);
  const pct = (day: number) => `${(at(day) * 100).toFixed(2)}%`;
  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="font-medium">The formula in the card, from class to contest day</span>
        <span className="text-sm text-ink/55">If every answer is right: {stops.length - 1} reviews in the first {stops[stops.length - 1].day} days</span>
      </figcaption>

      {/* Wide screens: a horizontal line of stops. */}
      <div className="relative mt-9 hidden h-20 md:block" aria-hidden>
        <div className="absolute inset-x-0 top-[7px] h-px bg-ink/20" />
        <div className="route-leg absolute top-[5px] left-0 h-[5px] rounded-full bg-lemon" style={{ width: pct(stops[stops.length - 1].day) }} />
        {stops.slice(1).map((s, i) => {
          const prev = stops[i].day;
          return (
            <span key={`gap-${s.day}`} className="tabular-nums absolute -top-5 -translate-x-1/2 text-xs text-ink/45" style={{ left: `calc((${pct(prev)} + ${pct(s.day)}) / 2)` }}>
              +{s.day - prev}d
            </span>
          );
        })}
        {stops.map((s, i) => (
          <div key={s.day} className={cx("route-stop absolute top-0", i > 0 && "-translate-x-1/2")} style={{ left: pct(s.day), "--at": at(s.day).toFixed(3) } as React.CSSProperties}>
            <span className={cx("mx-auto block size-[15px] rounded-full", s.k.ring && "ring-[1.5px] ring-ink ring-inset")} style={{ background: s.k.color }} />
            <span className={cx("absolute top-6 whitespace-nowrap text-sm", i === 0 ? "left-0" : "left-1/2 -translate-x-1/2")}>
              <span className="tabular-nums block font-semibold">Day {s.day}</span>
              {/* A run of the same kind is named once, so the close early stops don't crowd. */}
              {stops[i - 1]?.label !== s.label && <span className="block text-ink/55">{s.label}</span>}
            </span>
          </div>
        ))}
        <div className="absolute top-0 right-0 text-right">
          <span className="ml-auto block size-[15px] rotate-45 rounded-[2px] bg-ink" />
          <span className="absolute top-6 right-0 text-sm whitespace-nowrap">
            <span className="tabular-nums block font-semibold">Day {ROUTE_END}</span>
            <span className="block text-ink/55">Contest day</span>
          </span>
        </div>
      </div>

      {/* Phones and screen readers: the same stops as a list. */}
      <ol className="mt-5 md:sr-only">
        {stops.map((s, i) => (
          <li key={s.day} className="relative flex items-center gap-3 pb-3 pl-0.5 last:pb-0">
            <span className={cx("relative z-10 size-3.5 shrink-0 rounded-full", s.k.ring && "ring-[1.5px] ring-ink ring-inset")} style={{ background: s.k.color }} />
            <span className="tabular-nums w-16 font-semibold">Day {s.day}</span>
            <span className="text-ink/65">{s.label}</span>
            {i > 0 && <span className="tabular-nums ml-auto text-xs text-ink/45">+{s.day - stops[i - 1].day} days</span>}
          </li>
        ))}
        <li className="flex items-center gap-3 pl-0.5">
          <span className="size-3.5 shrink-0 rotate-45 rounded-[2px] bg-ink" />
          <span className="tabular-nums w-16 font-semibold">Day {ROUTE_END}</span>
          <span className="text-ink/65">Contest day</span>
        </li>
      </ol>
    </figure>
  );
}
