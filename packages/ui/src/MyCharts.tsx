"use client";

// A student's own charts, on their home page. `data` is classCharts() run on this one student, so
// nothing about classmates is ever sent to their browser.

import { useState } from "react";
import Link from "next/link";
import { type ClassCharts as Data, type Range, type Tally, rate } from "@lemmory/core/class-charts";
import { TOPIC_COLOR } from "@lemmory/core/content/types";
import { LOW_ACCURACY } from "@lemmory/core/points";
import { BarList } from "./charts";
import { DailyCards, Legend, RangePicker, STAGES, Trend, changeText } from "./ClassCharts";
import { Panel, PanelHeader, StatStrip, pct } from "./ui";

const SHOWN = 8;
const count = ([right, total]: Tally) => `${right} of ${total} right on the first try`;

export function MyCharts({ data, formulaHref }: { data: Data; formulaHref: string }) {
  const [range, setRange] = useState<Range>(28);
  const [all, setAll] = useState(false);
  const me = data.students[0];
  const m = me.ranges[range];
  const total = Object.values(me.deck).reduce((a, b) => a + b, 0);
  const value = (main: string, sub: string) => (
    <>
      {main}
      <span className="mt-0.5 block text-sm font-normal text-ink/70">{sub}</span>
    </>
  );
  const dot = (color: string) => <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />;
  const bar = (key: string, label: React.ReactNode, t: Tally) => ({ key, label, value: rate(t), n: t[1], hint: count(t) });
  const skills = ([["Recall", m.recall], ["Application", m.apply]] as const).filter(([, t]) => t[1]);
  const topics = data.topics.filter((t) => m.topics[t]);
  const formulas = data.formulas.filter((f) => m.formulas[f.id]).sort((a, b) => rate(m.formulas[a.id])! - rate(m.formulas[b.id])!);
  const none = <p className="text-sm text-ink/70">Nothing reviewed in this range.</p>;

  return (
    <section className="space-y-6" aria-label="My performance">
      <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line pt-6">
        <h2 className="text-[22px] font-extrabold leading-tight">My performance</h2>
        <RangePicker range={range} onChange={setRange} />
      </div>
      <StatStrip
        items={[
          { label: "Right on first try", value: value(pct(rate(m.all)), changeText(m.all, data.before[range], range) ?? `${m.all[0]} of ${m.all[1]} cards`) },
          { label: "Days finished", value: value(pct(rate(m.days)), `${m.days[0]} of ${m.days[1]} days`), hint: "Days with every card finished, not counting today." },
          { label: "Points", value: value(m.points.toLocaleString("en-US"), range === 7 ? "Last 7 days" : `Last ${range / 7} weeks`) },
          { label: "Mastered", value: value(`${me.deck.mastered} of ${total}`, "cards, as of today"), hint: "Cards that should stick for a month." },
        ]}
      />
      <div className="grid items-start gap-6 xl:grid-cols-2 [&>*]:min-w-0">
        <Trend data={data} range={range} picked={me} solo />
        <DailyCards data={data} range={range} picked={me} solo />
        <Panel>
          <PanelHeader title="By topic and skill" info="Right on the first try. Recall is writing the formula from memory; application is using it on a contest problem. Red means under 60%." />
          <div className="space-y-4 px-5 pb-5 pt-4">
            {topics.length ? (
              <>
                <BarList flagBelow={LOW_ACCURACY} rows={topics.map((t) => bar(t, <span className="flex items-center gap-2">{dot(TOPIC_COLOR[t])}{t}</span>, m.topics[t]!))} />
                <div className="border-t border-line pt-4">
                  <BarList flagBelow={LOW_ACCURACY} rows={skills.map(([label, t]) => bar(label, label, t))} />
                </div>
              </>
            ) : (
              none
            )}
          </div>
        </Panel>
        <Panel>
          <PanelHeader title="By formula" info="Right on the first try, lowest first. Click a formula to study it." />
          <div className="px-5 pb-5 pt-4">
            {formulas.length ? (
              <BarList
                flagBelow={LOW_ACCURACY}
                rows={(all ? formulas : formulas.slice(0, SHOWN)).map((f) =>
                  bar(
                    f.id,
                    <Link href={`${formulaHref}${f.id}`} className="flex items-center gap-2 hover:underline">
                      {dot(TOPIC_COLOR[f.topic])}
                      <span className="truncate">{f.name}</span>
                    </Link>,
                    m.formulas[f.id],
                  ),
                )}
              />
            ) : (
              none
            )}
            {formulas.length > SHOWN && (
              <button type="button" onClick={() => setAll(!all)} className="mt-3 text-sm text-link hover:underline">
                {all ? "Show fewer" : `Show all ${formulas.length} formulas`}
              </button>
            )}
          </div>
        </Panel>
      </div>
      <Panel>
        <PanelHeader title="Where my cards stand" info="As of today. A card starts in recall, moves up to application problems, and counts as mastered once it should stick for a month." />
        <div className="space-y-3 px-5 pb-5 pt-4">
          <div className="flex h-3.5 gap-[2px]" aria-hidden>
            {STAGES.map(({ key, color }) => me.deck[key] > 0 && <span key={key} className="rounded-[2px]" style={{ flexGrow: me.deck[key], flexBasis: 0, background: color }} />)}
          </div>
          <Legend items={STAGES.map(({ key, label, color }) => ({ label: `${label}: ${me.deck[key]}`, color }))} />
        </div>
      </Panel>
    </section>
  );
}
