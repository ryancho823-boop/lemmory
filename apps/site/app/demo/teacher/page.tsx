"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { FORMULA_BY_ID, TOPIC_COLOR, topicOf } from "@/lib/bank";
import { useStore } from "@/lib/store";
import { CLASS_NAME } from "@/lib/sim";
import { LOW_ACCURACY, classFormulaHealth, isBehind, summary, weakestTopic } from "@lemmory/core/analytics";
import { classCharts } from "@lemmory/core/class-charts";
import { BarList } from "@lemmory/ui/charts";
import { ClassCharts } from "@lemmory/ui/ClassCharts";

/** Formulas under this first-try accuracy are listed under "What the class is forgetting". */
const FORGETTING = 0.8;
import { Button, PageHeader, Panel, PanelHeader, Skeleton, pct } from "@lemmory/ui/ui";

export default function TeacherOverview() {
  const { ready, students, state, today } = useStore();
  if (!ready) return <Skeleton className="h-96" />;

  const sums = students.map((s) => ({ s, m: summary(s, today) }));
  const done = sums.filter((x) => x.m.doneToday).length;
  const health = classFormulaHealth(students, state.assignments.map((a) => a.formulaId), today);
  // Only formulas the class is actually getting wrong: a 100% formula isn't being forgotten.
  const forgotten = health.filter((h) => (h.accuracy ?? 1) < FORGETTING);
  // Who's behind on reviews or struggling, with the specifics a teacher would act on.
  const attention = sums
    .filter((x) => isBehind(x.s, today) || (x.m.reviews14 >= 3 && (x.m.accuracy ?? 1) < 0.6))
    .map(({ s, m }) => {
      const waiting = Object.values(s.cards).filter((c) => c.source === "teacher" && c.memory.due <= today).length;
      const away = m.lastActive === null ? null : today - m.lastActive;
      const weak = weakestTopic(s, today, topicOf);
      const behind = isBehind(s, today);
      return {
        s,
        tag: behind ? "Behind" : "Struggling",
        detail: behind
          ? `${away === null ? "Never reviewed" : `No review in ${away}d`} · ${waiting} cards waiting`
          : `${pct(m.accuracy)} first try${weak ? ` · weak: ${weak.topic}` : ""}`,
        score: behind ? -waiting : (m.accuracy ?? 1),
      };
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, 5);
  const thisWeek = state.assignments.filter((a) => a.week === state.currentWeek);

  return (
    <div className="space-y-6">
      <PageHeader
        title={CLASS_NAME}
        sub={
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 size={16} className="text-good" />
            {done} of {students.length} {students.length === 1 ? "student" : "students"} finished today&apos;s review
          </span>
        }
        action={<Button href="/demo/teacher/assign">Assign formulas</Button>}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Panel>
          <PanelHeader
            title="What the class is forgetting"
            info="Right on the first try, last 4 weeks. Red means under 60%: reteach those."
            action={
              <Link href="/demo/teacher/formulas" className="text-sm font-semibold text-ink/50 hover:text-ink">
                All
              </Link>
            }
          />
          <div className="px-5 pb-5 pt-4">
            {forgotten.length === 0 ? (
              <p className="text-sm text-ink/50">Nothing to reteach: every formula is above 80% right.</p>
            ) : (
            <BarList
              flagBelow={LOW_ACCURACY}
              unit="right"
              rows={forgotten.slice(0, 8).map((h) => ({
                key: h.formulaId,
                label: (
                  <Link href={`/demo/teacher/formulas/${h.formulaId}`} className="flex items-center gap-2 hover:underline">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: TOPIC_COLOR[FORMULA_BY_ID[h.formulaId].topic] }} />
                    <span className="truncate">{FORMULA_BY_ID[h.formulaId].name}</span>
                  </Link>
                ),
                value: h.accuracy,
                hint: `${h.struggling} students below 60%`,
              }))}
            />
            )}
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel>
            <PanelHeader title="Needs attention" info="Students behind on reviews, or under 60% right on the first try." />
            <ul className="mt-2 divide-y divide-line">
              {attention.length === 0 && <li className="px-5 py-4 text-sm text-ink/50">Everyone is on track.</li>}
              {attention.map(({ s, tag, detail }) => (
                <li key={s.id}>
                  <Link href={`/demo/teacher/students/${s.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-canvas">
                    <span className="min-w-0 flex-1 truncate font-semibold" title={detail}>
                      {s.name}
                    </span>
                    <span className={`shrink-0 text-sm font-bold ${tag === "Behind" ? "text-bad" : "text-ink/70"}`}>
                      {tag}
                    </span>
                    <ArrowRight size={14} className="shrink-0 text-ink/30" />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel>
            <PanelHeader
              title={`Week ${state.currentWeek} homework`}
              action={
                <Link href="/demo/teacher/assign" className="text-sm font-semibold text-ink/50 hover:text-ink">
                  Edit
                </Link>
              }
            />
            <ul className="mt-2 divide-y divide-line">
              {thisWeek.length === 0 && <li className="px-5 py-4 text-sm text-ink/50">Nothing assigned yet.</li>}
              {thisWeek.map((a) => (
                <li key={a.formulaId}>
                  <Link href={`/demo/teacher/formulas/${a.formulaId}`} className="flex items-center gap-3 px-5 py-2.5 text-sm font-semibold hover:bg-canvas">
                    <span className="size-2 rounded-full" style={{ background: TOPIC_COLOR[FORMULA_BY_ID[a.formulaId].topic] }} />
                    {FORMULA_BY_ID[a.formulaId].name}
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <ClassCharts
        data={classCharts(students, state.assignments.map((a) => a.formulaId), today, FORMULA_BY_ID)}
        studentHref="/demo/teacher/students/"
        formulaHref="/demo/teacher/formulas/"
      />
    </div>
  );
}
