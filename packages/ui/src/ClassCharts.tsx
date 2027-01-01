"use client";

// The charts on a teacher's class page. Everything shows the class average next to the students:
// picking a student (from the menu, or by clicking them in any chart) adds them to every chart.
// The class is always dark ink and a student is always blue, so the colors mean one thing.

import { useState } from "react";
import Link from "next/link";
import { type ChartStudent, type ClassCharts as Data, type Metrics, RANGES, type Range, type Tally, TREND_DAYS, rate } from "@lemmory/core/class-charts";
import { TOPIC_COLOR } from "@lemmory/core/content/types";
import { fmtDay } from "@lemmory/core/days";
import { LOW_ACCURACY } from "@lemmory/core/points";
import { STATUS_STYLE } from "./charts";
import { Panel, PanelHeader, Segmented, StatStrip, cx, pct } from "./ui";

const CLASS = "var(--color-ink)";
const STUDENT = "var(--color-seq-400)";
/** Under this many reviews a rate isn't flagged red: it's too few to judge by. */
const FEW = 5;
const SHOWN = 12;

const short = (day: number) => fmtDay(day, { month: "short", day: "numeric" });
const first = (name: string) => name.split(" ")[0];
const low = (t: Tally) => t[1] >= FEW && t[0] / t[1] < LOW_ACCURACY;
const one = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const mean = (ns: number[]) => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : 0);

// ── shared pieces ──

/** A box over a chart. `x` and `y` are percentages of the plot; it flips sides past the middle. */
function Tip({ x, y = 0, children }: { x: number; y?: number; children: React.ReactNode }) {
  return (
    <div
      className="pointer-events-none absolute z-20 w-max max-w-56 rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-sm"
      style={{ top: `${y}%`, ...(x > 50 ? { right: `calc(${100 - x}% + 10px)` } : { left: `calc(${x}% + 10px)` }) }}
    >
      {children}
    </div>
  );
}

function TipRow({ color, value, label }: { color?: string; value: string; label: string }) {
  return (
    <p className="flex items-center gap-2">
      {color && <span className="h-0.5 w-3 shrink-0" style={{ background: color }} />}
      <b className="tabular-nums">{value}</b>
      <span className="text-ink/65">{label}</span>
    </p>
  );
}

export function Legend({ items }: { items: { label: string; color: string; shape?: "line" | "dot" | "band" | "tick" }[] }) {
  const cls = { line: "h-0.5 w-4", dot: "size-2.5 rounded-full", band: "size-3 rounded-[3px]", tick: "h-3.5 w-[3px]" };
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/70">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className={cls[i.shape ?? "band"]} style={{ background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="py-6 text-sm text-ink/70">{children}</p>;

/** 0–100% gridlines with their labels in the left margin. The plot's parent must be relative. */
function PercentGrid({ ticks = [0, 25, 50, 75, 100] }: { ticks?: number[] }) {
  return ticks.map((t) => (
    <div key={t} className="absolute inset-x-0 h-px bg-ink/10" style={{ bottom: `${t}%` }}>
      <span className="absolute right-full -translate-y-1/2 pr-2 text-[11px] tabular-nums text-ink/60">{t}%</span>
    </div>
  ));
}

/** Date labels under a plot with one evenly spaced spot per day. `at` gives a day's center, in percent. */
function DateAxis({ days, at }: { days: number[]; at: (i: number) => number }) {
  const step = days.length <= 7 ? 2 : 7;
  return (
    <div className="relative h-5 text-[11px] text-ink/60">
      {days.map(
        (d, i) =>
          (days.length - 1 - i) % step === 0 && (
            <span key={d} className={cx("absolute top-1 whitespace-nowrap", i === days.length - 1 ? "-translate-x-full" : i === 0 ? "" : "-translate-x-1/2")} style={{ left: `${i === days.length - 1 ? 100 : at(i)}%` }}>
              {i === days.length - 1 ? "Today" : short(d)}
            </span>
          ),
      )}
    </div>
  );
}

/** SVG path through the points, broken wherever a day has no value. */
function path(values: (number | null)[]) {
  const x = (i: number) => (values.length > 1 ? (i / (values.length - 1)) * 100 : 50);
  let d = "";
  values.forEach((v, i) => {
    if (v !== null) d += `${i && values[i - 1] !== null ? "L" : "M"}${x(i).toFixed(2)} ${(100 - v * 100).toFixed(2)}`;
  });
  return d;
}

function Line({ values, color, width = 2 }: { values: (number | null)[]; color: string; width?: number }) {
  return <path d={path(values)} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
}

export function RangePicker({ range, onChange }: { range: Range; onChange: (r: Range) => void }) {
  return <Segmented value={String(range)} onChange={(v) => onChange(Number(v) as Range)} options={RANGES.map((r) => ({ value: String(r), label: r === 7 ? "7 days" : `${r / 7} weeks` }))} />;
}

/** "Up 4 points from the 14 days before", or null without enough reviews in both stretches. */
export function changeText(now: Tally, before: Tally | null, range: Range) {
  if (!before || before[1] < 20 || !now[1]) return null;
  const by = Math.round(rate(now)! * 100) - Math.round(rate(before)! * 100);
  if (by === 0) return `Same as the ${range} days before`;
  return `${by > 0 ? "Up" : "Down"} ${Math.abs(by)} ${Math.abs(by) === 1 ? "point" : "points"} from the ${range} days before`;
}

// ── charts ──

type Props = { data: Data; range: Range; picked: ChartStudent | null; pick: (id: string) => void };
/** `solo`: a student's own page, which shows their numbers and nothing about the class. */
type TimeProps = Omit<Props, "pick"> & { solo?: boolean };

/** First-try rate over time: the class line over the spread of its students. */
export function Trend({ data, range, picked, solo }: TimeProps) {
  const [hover, setHover] = useState<number | null>(null);
  const days = data.days.slice(-range);
  const n = days.length;
  const at = (i: number) => (i / (n - 1)) * 100;
  const spread = days.map((d) => {
    const v = d.trends.map((t, i) => ({ t, name: data.students[i].name })).filter((x): x is { t: number; name: string } => x.t !== null);
    if (!v.length) return null;
    return { hi: v.reduce((a, b) => (b.t > a.t ? b : a)), lo: v.reduce((a, b) => (b.t < a.t ? b : a)) };
  });
  const has = spread.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
  const area = has.length
    ? `M${has.map((i) => `${at(i)} ${100 - spread[i]!.hi.t * 100}`).join("L")}L${[...has].reverse().map((i) => `${at(i)} ${100 - spread[i]!.lo.t * 100}`).join("L")}Z`
    : "";
  const index = picked ? data.students.findIndex((s) => s.id === picked.id) : -1;
  const own = index >= 0 ? days.map((d) => d.trends[index]) : null;
  const h = hover !== null && hover < n ? hover : null;

  return (
    <Panel>
      <PanelHeader
        title="Accuracy over time"
        info={`Right on the first try. Each point counts the ${TREND_DAYS} days up to it, because one day is too few cards to judge by.${solo ? "" : " The shaded area runs from the lowest student to the highest."}`}
      />
      <div className="px-5 pb-4 pt-4">
        {!solo && (
          <Legend
            items={[
              { label: "Class average", color: CLASS, shape: "line" },
              ...(picked ? [{ label: picked.name, color: STUDENT, shape: "line" as const }] : []),
              { label: "Lowest to highest student", color: "rgb(57 135 229 / 0.18)" },
            ]}
          />
        )}
        {!days.some((d) => d.trend !== null) ? (
          <Empty>{solo ? "Nothing reviewed in this range." : "Shows up once students start reviewing."}</Empty>
        ) : (
          <div className="ml-9 mt-5">
            <div
              className="relative h-56 touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-link"
              tabIndex={0}
              role="group"
              aria-label="Accuracy over time. Use the left and right arrow keys to read each day."
              onPointerMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setHover(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1)))));
              }}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover((x) => x ?? n - 1)}
              onBlur={() => setHover(null)}
              onKeyDown={(e) => {
                const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
                if (!by) return;
                e.preventDefault();
                setHover((x) => Math.max(0, Math.min(n - 1, (x ?? n - 1) + by)));
              }}
            >
              <PercentGrid />
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
                {!solo && <path d={area} fill={STUDENT} fillOpacity={0.14} />}
                {!solo && <Line values={days.map((d) => d.trend)} color={CLASS} />}
                {own && <Line values={own} color={STUDENT} width={2.5} />}
              </svg>
              {h !== null && (
                <>
                  <div className="absolute inset-y-0 w-px bg-ink/30" style={{ left: `${at(h)}%` }} />
                  {[
                    [solo ? null : days[h].trend, CLASS] as const,
                    [own?.[h] ?? null, STUDENT] as const,
                  ].map(
                    ([v, c]) =>
                      v !== null && (
                        <span key={c} className="absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-white" style={{ left: `${at(h)}%`, bottom: `${v * 100}%`, background: c }} />
                      ),
                  )}
                  <Tip x={at(h)} y={4}>
                    <p className="mb-1 text-ink/65">
                      {TREND_DAYS} days to {short(days[h].day)}
                    </p>
                    {!solo && <TipRow color={CLASS} value={pct(days[h].trend)} label="Class average" />}
                    {picked && <TipRow color={STUDENT} value={own?.[h] == null ? "Too few" : pct(own[h])} label={solo ? "right on first try" : picked.name} />}
                    {!solo && spread[h] && (
                      <>
                        <TipRow value={pct(spread[h]!.hi.t)} label={`Highest, ${spread[h]!.hi.name}`} />
                        <TipRow value={pct(spread[h]!.lo.t)} label={`Lowest, ${spread[h]!.lo.name}`} />
                      </>
                    )}
                  </Tip>
                </>
              )}
            </div>
            <DateAxis days={days.map((d) => d.day)} at={at} />
          </div>
        )}
      </div>
    </Panel>
  );
}

const MEASURES = {
  accuracy: { label: "Accuracy", of: (m: Metrics) => rate(m.all), percent: true },
  days: { label: "Days finished", of: (m: Metrics) => rate(m.days), percent: true },
  reviews: { label: "Cards", of: (m: Metrics) => m.all[1], percent: false },
  points: { label: "Points", of: (m: Metrics) => m.points, percent: false },
} as const;
type Measure = keyof typeof MEASURES;

/** Every student ranked on one measure, with the class average as a line through the bars. */
function Ranking({ data, range, picked, pick }: Props) {
  const [measure, setMeasure] = useState<Measure>("accuracy");
  const [all, setAll] = useState(false);
  const m = MEASURES[measure];
  const fmt = (v: number | null) => (v === null ? "–" : m.percent ? pct(v) : Math.round(v).toLocaleString("en-US"));
  const rows = data.students.map((s) => ({ s, v: m.of(s.ranges[range]) })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
  const klass = m.percent ? m.of(data.klass[range]) : mean(rows.map((r) => r.v ?? 0));
  const max = m.percent ? 1 : Math.max(1, ...rows.map((r) => r.v ?? 0));
  const shown = all ? rows : rows.slice(0, SHOWN + 1);
  // A picked student further down the list is still shown.
  const below = !all && picked ? rows.slice(SHOWN + 1).filter((r) => r.s.id === picked.id) : [];

  return (
    <Panel>
      <PanelHeader title="Every student against the average" info="Click a student to add them to every chart. In accuracy, red means under 60%. The class average counts every review the class did; for cards and points it's the average per student." />
      <div className="px-5 pb-4 pt-4">
        <div className="max-w-full overflow-x-auto">
          <Segmented value={measure} onChange={setMeasure} options={(Object.keys(MEASURES) as Measure[]).map((k) => ({ value: k, label: <span className="whitespace-nowrap">{MEASURES[k].label}</span> }))} />
        </div>
        <p className="mb-2 mt-3 flex items-center gap-1.5 text-xs text-ink/70">
          <span className="h-3.5 border-l-2 border-dashed border-ink/70" />
          Class average: <b className="text-ink">{fmt(klass)}</b>
        </p>
        <ul>
          {[...shown, ...below].map(({ s, v }) => {
            const on = picked?.id === s.id;
            const flag = measure === "accuracy" && low(s.ranges[range].all);
            const t = s.ranges[range];
            const detail = measure === "accuracy" ? `${t.all[0]} of ${t.all[1]} cards right on the first try` : measure === "days" ? `${t.days[0]} of ${t.days[1]} days finished` : `${fmt(v)} ${measure === "points" ? "points" : "cards reviewed"}`;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => pick(s.id)}
                  title={`${s.name}: ${detail}`}
                  className={cx("grid w-full grid-cols-[104px_minmax(0,1fr)_48px] items-center gap-3 rounded-sm px-1.5 text-left text-sm hover:bg-paper sm:grid-cols-[136px_minmax(0,1fr)_48px]", on && "bg-paper font-bold")}
                >
                  <span className="truncate py-1">{s.name}</span>
                  <span className="relative block h-7">
                    <span className="absolute inset-y-2 left-0 rounded-r" style={{ width: `${((v ?? 0) / max) * 100}%`, background: flag ? "var(--color-bad)" : STUDENT }} />
                    {klass !== null && <span className="absolute inset-y-0 border-l-2 border-dashed border-ink/70" style={{ left: `${(klass / max) * 100}%` }} />}
                  </span>
                  <span className={cx("text-right font-semibold tabular-nums", flag && "text-bad")}>{fmt(v)}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {rows.length > SHOWN + 1 && (
          <button type="button" onClick={() => setAll(!all)} className="mt-2 px-1.5 text-sm text-link hover:underline">
            {all ? "Show fewer" : `Show all ${rows.length} students`}
          </button>
        )}
      </div>
    </Panel>
  );
}

/** One row per topic or skill: a dot for each student, a line for the class. */
function Spread({ data, range, picked, pick }: Props) {
  const [hover, setHover] = useState<{ row: string; id: string } | null>(null);
  const group = (key: string, label: string, get: (m: Metrics) => Tally | undefined, color?: string) => ({ key, label, get, color });
  const rows = [
    ...data.topics.map((t) => group(t, t, (m) => m.topics[t], TOPIC_COLOR[t])),
    group("recall", "Recall", (m) => m.recall),
    group("apply", "Application", (m) => m.apply),
  ].filter((r) => r.get(data.klass[range])?.[1]);

  return (
    <Panel>
      <PanelHeader title="By topic and skill" info="Right on the first try. Each dot is a student. Recall is writing the formula from memory; application is using it on a contest problem." />
      <div className="px-5 pb-4 pt-4">
        <Legend
          items={[
            { label: "Class average", color: CLASS, shape: "tick" },
            { label: "One student", color: "var(--color-seq-250)", shape: "dot" },
            ...(picked ? [{ label: picked.name, color: "var(--color-seq-550)", shape: "dot" as const }] : []),
          ]}
        />
        {!rows.length ? (
          <Empty>Nothing reviewed in this range.</Empty>
        ) : (
          <div className="mt-3">
            {rows.map((r, i) => {
              const klass = r.get(data.klass[range])!;
              const dots = data.students.map((s) => ({ s, t: r.get(s.ranges[range]) })).filter((x): x is { s: ChartStudent; t: Tally } => Boolean(x.t?.[1]));
              // The picked student is drawn last, on top.
              dots.sort((a, b) => Number(a.s.id === picked?.id) - Number(b.s.id === picked?.id));
              const tip = hover?.row === r.key ? dots.find((d) => d.s.id === hover.id) : undefined;
              return (
                <div key={r.key} className={cx("grid grid-cols-[112px_minmax(0,1fr)_40px] items-center gap-3 text-sm sm:grid-cols-[136px_minmax(0,1fr)_40px]", r.key === "recall" && i > 0 && "mt-2 border-t border-line pt-2")}>
                  <span className="flex items-center gap-2 truncate">
                    {r.color && <span className="size-2 shrink-0 rounded-full" style={{ background: r.color }} />}
                    {r.label}
                  </span>
                  <span
                    className="relative mx-2 block h-8"
                    // The closest dot wins, so nobody has to land on one exactly.
                    onPointerMove={(e) => {
                      const box = e.currentTarget.getBoundingClientRect();
                      const x = (e.clientX - box.left) / box.width;
                      const near = dots.reduce((a, b) => (Math.abs(rate(b.t)! - x) <= Math.abs(rate(a.t)! - x) ? b : a));
                      setHover({ row: r.key, id: near.s.id });
                    }}
                    onPointerLeave={() => setHover(null)}
                    onClick={() => hover && pick(hover.id)}
                  >
                    <span className="absolute inset-x-0 top-1/2 h-px bg-ink/10" />
                    {dots.map(({ s, t }) => {
                      const on = s.id === picked?.id;
                      return (
                        <span
                          key={s.id}
                          className={cx("absolute top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full ring-2 ring-white", on ? "size-3.5" : "size-2.5")}
                          style={{ left: `${rate(t)! * 100}%`, background: on ? "var(--color-seq-550)" : tip?.s.id === s.id ? STUDENT : "var(--color-seq-250)" }}
                        />
                      );
                    })}
                    <span className="absolute inset-y-1 w-[3px] -translate-x-1/2" style={{ left: `${rate(klass)! * 100}%`, background: CLASS }} />
                    {tip && (
                      <Tip x={rate(tip.t)! * 100} y={-70}>
                        <TipRow value={pct(rate(tip.t))} label={tip.s.name} />
                        <p className="text-ink/65">
                          {tip.t[0]} of {tip.t[1]} right in {r.label.toLowerCase()}
                        </p>
                        <p className="text-ink/65">Class average {pct(rate(klass))}</p>
                      </Tip>
                    )}
                  </span>
                  <span className="text-right font-semibold tabular-nums">{pct(rate(klass))}</span>
                </div>
              );
            })}
            <div className="grid grid-cols-[112px_minmax(0,1fr)_40px] gap-3 text-[11px] text-ink/60 sm:grid-cols-[136px_minmax(0,1fr)_40px]">
              <span />
              <span className="mx-2 flex justify-between">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </span>
              <span className="text-right">Class</span>
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}

/** Practice against results: who works hard and still misses, and who's coasting. */
function Effort({ data, range, picked, pick }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const dots = data.students
    .map((s) => ({ s, x: rate(s.ranges[range].days), y: rate(s.ranges[range].all) }))
    .filter((d): d is { s: ChartStudent; x: number; y: number } => d.x !== null && d.y !== null);
  const cx0 = rate(data.klass[range].days);
  const cy = rate(data.klass[range].all);
  const tip = dots.find((d) => d.s.id === hover);
  const me = dots.find((d) => d.s.id === picked?.id);

  return (
    <Panel>
      <PanelHeader title="Practice against accuracy" info="Across: days with every card finished. Up: right on the first try. The dashed lines are the class averages. Bottom right is practicing but still missing, so reteach. Left is skipping days." />
      <div className="px-5 pb-4 pt-5">
        {!dots.length ? (
          <Empty>Shows up after students&apos; first full day of reviews.</Empty>
        ) : (
          <div className="ml-9">
            <p className="-ml-9 mb-3 text-xs text-ink/70">Right on the first try</p>
            <div className="relative h-60 border-b border-ink/20">
              <PercentGrid />
              {cx0 !== null && <span className="absolute inset-y-0 border-l-[1.5px] border-dashed border-ink/50" style={{ left: `${cx0 * 100}%` }} />}
              {cy !== null && <span className="absolute inset-x-0 border-t-[1.5px] border-dashed border-ink/50" style={{ bottom: `${cy * 100}%` }} />}
              {dots.map(({ s, x, y }) => {
                const on = s.id === picked?.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`${s.name}: ${pct(x)} of days finished, ${pct(y)} right on the first try`}
                    aria-pressed={on}
                    onClick={() => pick(s.id)}
                    onPointerEnter={() => setHover(s.id)}
                    onPointerLeave={() => setHover(null)}
                    onFocus={() => setHover(s.id)}
                    onBlur={() => setHover(null)}
                    className={cx("absolute grid size-6 -translate-x-1/2 translate-y-1/2 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-link", (on || hover === s.id) && "z-10")}
                    style={{ left: `${x * 100}%`, bottom: `${y * 100}%` }}
                  >
                    <span className={cx("rounded-full ring-2 ring-white", on ? "size-3.5" : "size-2.5")} style={{ background: on ? "var(--color-seq-550)" : STUDENT }} />
                  </button>
                );
              })}
              {me && hover !== me.s.id && (
                <span className={cx("pointer-events-none absolute z-10 translate-y-1/2 bg-white/85 px-1 text-xs font-bold", me.x > 0.5 ? "-translate-x-full" : "")} style={{ left: `calc(${me.x * 100}% ${me.x > 0.5 ? "- 10px" : "+ 10px"})`, bottom: `${me.y * 100}%` }}>
                  {first(me.s.name)}
                </span>
              )}
              {tip && (
                <Tip x={tip.x * 100} y={Math.max(0, Math.min(65, 100 - tip.y * 100))}>
                  <p className="mb-1 font-bold">{tip.s.name}</p>
                  <TipRow value={pct(tip.y)} label="right on the first try" />
                  <TipRow value={pct(tip.x)} label="of days finished" />
                </Tip>
              )}
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-ink/60">
              <span>0%</span>
              <span className="text-xs text-ink/70">Days finished</span>
              <span>100%</span>
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}

const BANDS = [
  { label: "Under 60%", from: -1, to: 0.6 },
  { label: "60–69%", from: 0.6, to: 0.7 },
  { label: "70–79%", from: 0.7, to: 0.8 },
  { label: "80–89%", from: 0.8, to: 0.9 },
  { label: "90%+", from: 0.9, to: 2 },
];

/** How many students are in each accuracy band. */
function Distribution({ data, range, picked }: Props) {
  const rows = data.students.map((s) => ({ s, v: rate(s.ranges[range].all) })).filter((r): r is { s: ChartStudent; v: number } => r.v !== null);
  const bands = BANDS.map((b) => ({ ...b, in: rows.filter((r) => r.v >= b.from && r.v < b.to) }));
  const max = Math.max(1, ...bands.map((b) => b.in.length));
  return (
    <Panel>
      <PanelHeader title="How the class is spread out" info="Students grouped by how often they're right on the first try." />
      <div className="px-5 pb-4 pt-5">
        {!rows.length ? (
          <Empty>Nothing reviewed in this range.</Empty>
        ) : (
          <>
            <p className="mb-2 text-xs text-ink/70">Number of students</p>
            <ul className="grid grid-cols-5 gap-2">
              {bands.map((b, i) => {
                const mine = b.in.some((r) => r.s.id === picked?.id);
                return (
                  <li key={b.label} title={b.in.map((r) => r.s.name).join(", ") || "Nobody"}>
                    <div className="flex h-40 flex-col items-center justify-end border-b border-ink/20">
                      {mine && <span className="max-w-full truncate text-xs font-bold text-ink">{first(picked!.name)}</span>}
                      <span className={cx("mb-1 text-sm tabular-nums", mine ? "font-bold" : "font-semibold text-ink/75")}>{b.in.length}</span>
                      <span className="w-6 rounded-t" style={{ height: `${(b.in.length / max) * 70}%`, background: i === 0 ? "var(--color-bad)" : STUDENT }} />
                    </div>
                    <p className="mt-1.5 text-center text-[11px] leading-tight text-ink/70">{b.label}</p>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </Panel>
  );
}

/** Cards reviewed each day: the average student, and the picked one beside it. */
export function DailyCards({ data, range, picked, solo }: TimeProps) {
  const [hover, setHover] = useState<number | null>(null);
  const index = picked ? data.students.findIndex((s) => s.id === picked.id) : -1;
  const days = data.days.slice(-range).map((d) => ({ day: d.day, avg: mean(d.cards), own: index >= 0 ? d.cards[index] : null }));
  const top = Math.max(4, Math.ceil(Math.max(...days.map((d) => Math.max(d.avg, d.own ?? 0))) / 4) * 4);
  const at = (i: number) => ((i + 0.5) / days.length) * 100;
  return (
    <Panel>
      <PanelHeader title="Cards reviewed each day" info={`${solo ? "" : "The class average is cards per student, counting students who did none. "}Some days are lighter because fewer cards come due.`} />
      <div className="px-5 pb-4 pt-4">
        {!solo && <Legend items={[{ label: "Class average", color: CLASS }, ...(picked ? [{ label: picked.name, color: STUDENT }] : [])]} />}
        <div className="ml-6 mt-5">
          <div className={cx("relative", solo ? "h-56" : "h-40")}>
            {[0, 0.5, 1].map((t) => (
              <div key={t} className="absolute inset-x-0 h-px bg-ink/10" style={{ bottom: `${t * 100}%` }}>
                <span className="absolute right-full -translate-y-1/2 pr-2 text-[11px] tabular-nums text-ink/60">{top * t}</span>
              </div>
            ))}
            <div className="absolute inset-0 flex" onPointerLeave={() => setHover(null)}>
              {days.map((d, i) => (
                <div key={d.day} className={cx("flex h-full min-w-0 flex-1 items-end justify-center gap-[2px] px-[1px]", hover === i && "bg-ink/5")} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
                  {!solo && <span className="max-w-4 flex-1 rounded-t-[3px]" style={{ height: `${(d.avg / top) * 100}%`, background: CLASS }} />}
                  {d.own !== null && <span className="max-w-4 flex-1 rounded-t-[3px]" style={{ height: `${(d.own / top) * 100}%`, background: STUDENT }} />}
                </div>
              ))}
            </div>
            {hover !== null && days[hover] && (
              <Tip x={at(hover)}>
                <p className="mb-1 text-ink/65">{short(days[hover].day)}</p>
                {!solo && <TipRow color={CLASS} value={one(days[hover].avg)} label="Class average" />}
                {picked && <TipRow color={STUDENT} value={String(days[hover].own)} label={solo ? "cards" : picked.name} />}
              </Tip>
            )}
          </div>
          <DateAxis days={days.map((d) => d.day)} at={at} />
        </div>
      </div>
    </Panel>
  );
}

export const STAGES = [
  { key: "mastered", label: "Mastered", color: "var(--color-seq-700)" },
  { key: "apply", label: "Application", color: "var(--color-seq-400)" },
  { key: "recall", label: "Recall", color: "var(--color-seq-250)" },
  { key: "fresh", label: "Not started", color: "rgb(15 17 33 / 0.12)" },
] as const;

/** How far each student's cards have come, class average first. */
function Decks({ data, picked, pick }: Props) {
  const [all, setAll] = useState(false);
  const size = (d: ChartStudent["deck"]) => d.fresh + d.recall + d.apply + d.mastered;
  const score = (d: ChartStudent["deck"]) => (size(d) ? (d.mastered * 3 + d.apply * 2 + d.recall) / size(d) : 0);
  const rows = [...data.students].sort((a, b) => score(b.deck) - score(a.deck));
  const avg = Object.fromEntries(STAGES.map(({ key }) => [key, mean(rows.map((s) => s.deck[key]))])) as unknown as ChartStudent["deck"];
  const bar = (d: ChartStudent["deck"]) => (
    <span className="flex h-3.5 gap-[2px]">
      {STAGES.map(({ key, color }) => d[key] > 0 && <span key={key} className="rounded-[2px]" style={{ flexGrow: d[key], flexBasis: 0, background: color }} />)}
    </span>
  );
  const says = (d: ChartStudent["deck"]) => STAGES.filter(({ key }) => d[key] > 0).map(({ key, label }) => `${one(d[key])} ${label.toLowerCase()}`).join(", ");
  const grid = "grid w-full grid-cols-[104px_minmax(0,1fr)] items-center gap-3 rounded-sm px-1.5 py-1 text-left text-sm sm:grid-cols-[136px_minmax(0,1fr)]";
  const shown = all ? rows : rows.filter((s, i) => i <= SHOWN || s.id === picked?.id);
  return (
    <Panel>
      <PanelHeader title="Where everyone's cards stand" info="As of today, whatever range is picked. A card starts in recall, moves up to application problems, and counts as mastered once it should stick for a month." />
      <div className="px-5 pb-4 pt-4">
        <Legend items={STAGES.map(({ label, color }) => ({ label, color }))} />
        <div className={cx(grid, "mt-3 border-b border-line pb-2.5 font-bold")} title={says(avg)}>
          <span>Class average</span>
          {bar(avg)}
        </div>
        <ul className="mt-1.5">
          {shown.map((s) => (
            <li key={s.id}>
              <button type="button" aria-pressed={picked?.id === s.id} onClick={() => pick(s.id)} title={`${s.name}: ${says(s.deck)}`} className={cx(grid, "hover:bg-paper", picked?.id === s.id && "bg-paper font-bold")}>
                <span className="truncate">{s.name}</span>
                {size(s.deck) ? bar(s.deck) : <span className="text-xs font-normal text-ink/60">No cards yet</span>}
              </button>
            </li>
          ))}
        </ul>
        {rows.length > SHOWN + 1 && (
          <button type="button" onClick={() => setAll(!all)} className="mt-2 px-1.5 text-sm text-link hover:underline">
            {all ? "Show fewer" : `Show all ${rows.length} students`}
          </button>
        )}
      </div>
    </Panel>
  );
}

/** Each student's own trend over the class average, as small charts to scan. */
function SmallTrends({ data, range, picked, pick }: Props) {
  const [all, setAll] = useState(false);
  const days = data.days.slice(-range);
  const klass = days.map((d) => d.trend);
  const shown = data.students.map((s, i) => ({ s, i })).filter(({ s, i }) => all || i <= SHOWN + 2 || s.id === picked?.id);
  return (
    <Panel>
      <PanelHeader title="Each student over time" info={`Right on the first try, ${TREND_DAYS} days at a time, from 0% to 100%. The number covers the whole range. Click a student to add them to every chart.`} />
      <div className="px-5 pb-5 pt-4">
        <Legend
          items={[
            { label: "Student", color: STUDENT, shape: "line" },
            { label: "Class average", color: "rgb(15 17 33 / 0.45)", shape: "line" },
          ]}
        />
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map(({ s, i }) => {
            const t = s.ranges[range].all;
            const on = s.id === picked?.id;
            return (
              <li key={s.id}>
                <button type="button" aria-pressed={on} onClick={() => pick(s.id)} className={cx("w-full rounded-lg border p-3 text-left", on ? "border-ink" : "border-line hover:border-ink/40")}>
                  <span className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-semibold">{s.name}</span>
                    <span className={cx("font-bold tabular-nums", low(t) && "text-bad")}>{pct(rate(t))}</span>
                  </span>
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mt-2 h-12 w-full overflow-visible border-b border-ink/10" aria-hidden>
                    <Line values={klass} color="rgb(15 17 33 / 0.45)" width={1.5} />
                    <Line values={days.map((d) => d.trends[i])} color={STUDENT} />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
        {data.students.length > SHOWN + 3 && (
          <button type="button" onClick={() => setAll(!all)} className="mt-3 text-sm text-link hover:underline">
            {all ? "Show fewer" : `Show all ${data.students.length} students`}
          </button>
        )}
      </div>
    </Panel>
  );
}

// Red to blue around the page's own cutoffs, with gray for the middle. Every cell prints its number too.
const HEAT = [
  { label: "Under 40%", to: 0.4, bg: "#dd6b6b", ink: "var(--color-ink)" },
  { label: "40–59%", to: 0.6, bg: "#f4c4c1", ink: "var(--color-ink)" },
  { label: "60–79%", to: 0.8, bg: "#efefed", ink: "var(--color-ink)" },
  { label: "80–89%", to: 0.9, bg: "var(--color-seq-100)", ink: "var(--color-ink)" },
  { label: "90%+", to: 2, bg: "var(--color-seq-250)", ink: "var(--color-ink)" },
];
const heat = (v: number) => HEAT.find((h) => v < h.to)!;

/** Every student by every assigned formula, with the class on the first row. */
function Heatmap({ data, range, picked, pick, formulaHref }: Props & { formulaHref: string }) {
  const cell = (t: Tally | undefined, who: string, formula: string) => {
    const v = t ? rate(t) : null;
    if (!t || v === null) return <span className="grid h-8 place-items-center rounded-[3px] text-ink/40" title={`${who}, ${formula}: no reviews in this range`}>–</span>;
    const h = heat(v);
    return (
      <span className="grid h-8 place-items-center rounded-[3px] tabular-nums" style={{ background: h.bg, color: h.ink }} title={`${who}, ${formula}: ${t[0]} of ${t[1]} right on the first try`}>
        {Math.round(v * 100)}
      </span>
    );
  };
  return (
    <Panel>
      <PanelHeader title="Every student on every formula" info="Percent right on the first try. A dash means no reviews in this range. Most cells are only a few tries: hover for the count." />
      <div className="px-5 pb-5 pt-4">
        {!data.formulas.length ? (
          <Empty>Assign some formulas to get started.</Empty>
        ) : (
          <>
            <Legend items={HEAT.map(({ label, bg }) => ({ label, color: bg }))} />
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-separate border-spacing-[2px] text-xs">
                <thead className="!bg-transparent">
                  <tr>
                    <th className="sticky left-0 z-10 min-w-28 bg-white" />
                    {data.formulas.map((f) => (
                      <th key={f.id} className="h-36 min-w-9 p-0 align-bottom font-semibold">
                        <Link href={`${formulaHref}${f.id}`} title={f.name} className="mx-auto flex max-h-36 items-center gap-1.5 hover:underline [writing-mode:vertical-rl] rotate-180">
                          <span className="size-2 shrink-0 rounded-full" style={{ background: TOPIC_COLOR[f.topic] }} />
                          <span className="max-h-32 truncate">{f.name}</span>
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="font-bold">
                    <th className="sticky left-0 z-10 whitespace-nowrap bg-white pr-3 text-left text-sm">Class average</th>
                    {data.formulas.map((f) => (
                      <td key={f.id} className="p-0 pb-1.5">
                        {cell(data.klass[range].formulas[f.id], "Class average", f.name)}
                      </td>
                    ))}
                  </tr>
                  {data.students.map((s) => (
                    <tr key={s.id} className={cx(picked?.id === s.id && "font-bold")}>
                      <th className="sticky left-0 z-10 bg-white pr-3 text-left text-sm font-normal">
                        <button type="button" onClick={() => pick(s.id)} className={cx("max-w-36 truncate text-left hover:underline", picked?.id === s.id && "font-bold")}>
                          {s.name}
                        </button>
                      </th>
                      {data.formulas.map((f) => (
                        <td key={f.id} className={cx("p-0", picked?.id === s.id && "outline-2 -outline-offset-1 outline-ink")}>
                          {cell(s.ranges[range].formulas[f.id], s.name, f.name)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}

/** Who finished their review on which day, with the share of the class on the first row. */
function Attendance({ data, range, picked, pick }: Props) {
  const days = data.days.slice(-range);
  const share = (d: Data["days"][number]): Tally => [d.status.filter((s) => s === "done").length, d.status.filter((s) => s !== "none").length];
  const keys = ["done", "few", "some", "many", "none"] as const;
  return (
    <Panel>
      <PanelHeader title="Who finished each day" info="One square per student per day. The bars on top are the share of the class that finished. Today isn't over, so its bar is still growing." />
      <div className="px-5 pb-5 pt-4">
        <Legend items={keys.map((k) => ({ label: STATUS_STYLE[k].label, color: STATUS_STYLE[k].bg }))} />
        {/* On a narrow screen, open on the latest days. */}
        <div key={range} ref={(el) => void el?.scrollTo({ left: el.scrollWidth })} className="mt-3 overflow-x-auto">
          <table className="w-full table-fixed border-separate border-spacing-[2px] text-xs" style={{ minWidth: 144 + range * 20 }}>
            <thead className="!bg-transparent">
              <tr>
                <th className="sticky left-0 z-10 w-36 bg-white pr-3 text-left align-bottom text-sm">Class average</th>
                {days.map((d) => {
                  const t = share(d);
                  const v = rate(t) ?? 0;
                  return (
                    <th key={d.day} className="p-0" title={`${short(d.day)}: ${t[1] ? `${t[0]} of ${t[1]} students finished (${pct(v)})` : "no record"}`}>
                      <span className="flex h-16 items-end justify-center border-b border-ink/20">
                        <span className="w-full max-w-6 rounded-t-[3px]" style={{ height: `${v * 100}%`, background: CLASS }} />
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {data.students.map((s, i) => (
                <tr key={s.id}>
                  <th className="sticky left-0 z-10 bg-white pr-3 text-left text-sm font-normal">
                    <button type="button" onClick={() => pick(s.id)} className={cx("max-w-32 truncate text-left hover:underline", picked?.id === s.id && "font-bold")}>
                      {s.name}
                    </button>
                  </th>
                  {days.map((d) => {
                    const st = d.status[i];
                    const says = `${s.name}, ${short(d.day)}: ${st === "today" ? "not finished yet" : STATUS_STYLE[st].label.toLowerCase()}`;
                    return (
                      <td key={d.day} className="p-0">
                        <span role="img" aria-label={says} title={says} className={cx("block h-6 rounded-[3px]", st === "today" && "border border-dashed border-ink/40")} style={{ background: STATUS_STYLE[st].bg }} />
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td className="sticky left-0 bg-white" />
                {days.map((d, i) => (
                  <td key={d.day} className="whitespace-nowrap p-0 pt-0.5 text-[11px] text-ink/60">
                    {(days.length - 1 - i) % (range === 7 ? 1 : 7) === 0 && <span className="flex justify-center">{i === days.length - 1 ? "Today" : short(d.day)}</span>}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Panel>
  );
}

/** The same numbers as a table, for reading exactly or with a screen reader. */
function Numbers({ data, range }: { data: Data; range: Range }) {
  const count = data.students.length || 1;
  const row = (name: string, m: Metrics, mastered: number, per = 1) => (
    <tr key={name}>
      <th className="whitespace-nowrap px-3 py-2 text-left font-semibold">{name}</th>
      {[pct(rate(m.all)), pct(rate(m.recall)), pct(rate(m.apply)), ...data.topics.map((t) => pct(m.topics[t] ? rate(m.topics[t]!) : null)), pct(rate(m.days)), Math.round(m.all[1] / per).toLocaleString("en-US"), Math.round(m.points / per).toLocaleString("en-US"), one(mastered)].map((v, i) => (
        <td key={i} className="px-3 py-2 text-right tabular-nums">
          {v}
        </td>
      ))}
    </tr>
  );
  return (
    <details className="rounded-2xl border border-line bg-white">
      <summary className="cursor-pointer px-5 py-3 font-semibold hover:bg-paper">See all the numbers in a table</summary>
      <div className="overflow-x-auto border-t border-line">
        <table className="w-full text-sm">
          <thead className="text-xs">
            <tr>
              <th className="px-3 py-2 text-left">Student</th>
              {["Right first try", "Recall", "Application", ...data.topics, "Days finished", "Cards reviewed", "Points", "Mastered"].map((h) => (
                <th key={h} className="px-3 py-2 text-right font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {row("Class average", data.klass[range], mean(data.students.map((s) => s.deck.mastered)), count)}
            {data.students.map((s) => row(s.name, s.ranges[range], s.deck.mastered))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export function ClassCharts({ data, studentHref, formulaHref }: { data: Data; /** Everything before the student's id in their page's address. */ studentHref: string; formulaHref: string }) {
  const [range, setRange] = useState<Range>(28);
  const [id, setId] = useState("");
  const picked = data.students.find((s) => s.id === id) ?? null;
  const pick = (next: string) => setId((now) => (now === next ? "" : next));
  const props = { data, range, picked, pick };
  const klass = data.klass[range];
  const own = picked?.ranges[range];
  const n = data.students.length || 1;
  const deckSize = (s: ChartStudent) => Object.values(s.deck).reduce((a, b) => a + b, 0);
  const mastered = mean(data.students.map((s) => s.deck.mastered));
  const sub = (text: string) => <span className="mt-0.5 block text-sm font-normal text-ink/70">{text}</span>;

  const stat = (label: string, mine: string, theirs: string, extra: string, hint: string) => ({
    label,
    hint,
    value: (
      <>
        {picked ? mine : theirs}
        {sub(picked ? `Class average ${theirs}` : extra)}
      </>
    ),
  });

  return (
    <section className="space-y-6" aria-label="Class charts">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-line pt-6">
        <div>
          <h2 className="text-[22px] font-extrabold leading-tight">{picked ? `${picked.name} and the class` : "Class performance"}</h2>
          {picked ? (
            <p className="mt-1 flex gap-4 text-sm">
              <Link href={`${studentHref}${picked.id}`} className="text-link hover:underline">
                Open {first(picked.name)}&apos;s page
              </Link>
              <button type="button" onClick={() => setId("")} className="text-link hover:underline">
                Back to the whole class
              </button>
            </p>
          ) : (
            <p className="mt-1 text-sm text-ink/75">Pick a student to compare them with the class average in every chart.</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <RangePicker range={range} onChange={setRange} />
          <label className="text-sm">
            <span className="sr-only">Student</span>
            <select value={picked?.id ?? ""} onChange={(e) => setId(e.target.value)} className="h-9 max-w-52 border border-ink/25 bg-white px-2 font-semibold">
              <option value="">Whole class</option>
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <StatStrip
        items={[
          stat(
            "Right on first try",
            pct(own && rate(own.all)),
            pct(rate(klass.all)),
changeText(klass.all, data.before[range], range) ?? "Class average",
            "The class average counts every review the class did in this range.",
          ),
          stat("Days finished", pct(own && rate(own.days)), pct(rate(klass.days)), "Class average", "Days with every card finished, not counting today."),
          stat("Cards reviewed", own ? own.all[1].toLocaleString("en-US") : "", Math.round(klass.all[1] / n).toLocaleString("en-US"), "Average per student", "In this range, counting cards students added themselves."),
          stat("Mastered", picked ? `${picked.deck.mastered} of ${deckSize(picked)}` : "", one(Math.round(mastered * 10) / 10), "Average cards per student", "As of today: cards that should stick for a month."),
        ]}
      />

      <div className="grid items-start gap-6 xl:grid-cols-2 [&>*]:min-w-0">
        <div className="space-y-6">
          <Trend {...props} />
          <Spread {...props} />
          <DailyCards {...props} />
        </div>
        <div className="space-y-6">
          <Ranking {...props} />
          <Effort {...props} />
          <Distribution {...props} />
        </div>
      </div>
      <SmallTrends {...props} />
      <Heatmap {...props} formulaHref={formulaHref} />
      <Attendance {...props} />
      <Decks {...props} />
      <Numbers data={data} range={range} />
    </section>
  );
}
