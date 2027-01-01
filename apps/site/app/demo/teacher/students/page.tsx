"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { TOPIC_COLOR, topicOf } from "@/lib/bank";
import { useStore } from "@/lib/store";
import { LOW_ACCURACY, competitionPoints, summary, todayProgress, weakestTopic } from "@lemmory/core/analytics";
import { PageHeader, Panel, Skeleton, cx, pct, relDay } from "@lemmory/ui/ui";

export default function StudentsPage() {
  const { ready, students, state, today } = useStore();
  if (!ready) return <Skeleton className="h-96" />;
  const rows = students
    .map((s) => {
      const m = summary(s, today);
      const weakTopic = weakestTopic(s, today, topicOf);
      return { s, m, weakTopic, progress: todayProgress(s, today), points: competitionPoints(s, state.competition, today) };
    })
    // Who needs a nudge first: students who haven't finished today (never started, then lowest accuracy), then the rest.
    .sort((a, b) => Number(a.m.doneToday) - Number(b.m.doneToday) || (a.m.accuracy ?? -1) - (b.m.accuracy ?? -1));

  return (
    <div>
      <PageHeader title="Students" info="Students who haven't finished today come first, lowest accuracy first, then everyone who has. Click a student for their full analytics." />
      <Panel className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-line text-left text-xs text-ink/45">
            <tr>
              <th className="px-5 py-3 font-semibold">Student</th>
              <th className="px-3 py-3 font-semibold">Today</th>
              <th className="px-3 py-3 font-semibold">Streak</th>
              <th className="px-3 py-3 font-semibold">First-try accuracy</th>
              <th className="px-3 py-3 font-semibold">Weakest topic</th>
              <th className="px-3 py-3 font-semibold">Points this round</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(({ s, m, weakTopic, progress, points }) => (
              <tr key={s.id} className="group hover:bg-canvas">
                <td className="px-5 py-2.5">
                  <Link href={`/demo/teacher/students/${s.id}`} className="flex items-center gap-3">
                    <span className="font-semibold group-hover:underline">{s.isYou ? `${s.name} (demo)` : s.name}</span>
                  </Link>
                </td>
                <td className="px-3 py-2.5">
                  {m.doneToday ? (
                    <span className="font-semibold text-good">Done</span>
                  ) : (
                    <span className="text-ink/70">
                      {progress.answered > 0
                        ? `${progress.answered} of ${progress.total}`
                        : m.lastActive === null
                          ? "Not started"
                          : `Last: ${relDay(m.lastActive, today).toLowerCase()}`}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <span className={cx("flex items-center gap-1 font-semibold", m.streak === 0 && "text-bad")}>
                    {m.streak}
                  </span>
                </td>
                <td className={cx("px-3 py-2.5 font-semibold tabular-nums", (m.accuracy ?? 1) < LOW_ACCURACY && "text-bad")}>{pct(m.accuracy)}</td>
                <td className="px-3 py-2.5">
                  {weakTopic ? (
                    <span className="flex items-center gap-1.5 text-ink/70">
                      <span className="size-2 rounded-full" style={{ background: TOPIC_COLOR[weakTopic.topic] }} />
                      {weakTopic.topic}
                    </span>
                  ) : (
                    "–"
                  )}
                </td>
                <td className="px-3 py-2.5 tabular-nums">{points.toLocaleString("en-US")}</td>
                <td className="pr-4">
                  <ChevronRight size={16} className="text-ink/25" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
