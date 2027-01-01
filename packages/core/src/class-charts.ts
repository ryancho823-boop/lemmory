// The numbers behind the charts on the teacher's class page: the class average and every student,
// for each time range. Worked out on the server, so the page gets totals and not review logs.

import { type DayStatus, type Student, dayStatus, pointsBetween, streak } from "./analytics";
import { TOPICS, type Formula, type Topic } from "./content/types";
import type { LogEntry } from "./records";
import { isMastered, isNew } from "./srs";

export const RANGES = [7, 14, 28] as const;
export type Range = (typeof RANGES)[number];
/** The trend line counts this many days up to each day: a single day is too few cards to judge by. */
export const TREND_DAYS = 7;
/** A student needs this many reviews in those days to get a point on the trend. */
const TREND_MIN = 3;

/** Reviews right on the first try, and all reviews. */
export type Tally = [right: number, total: number];
export const rate = ([right, total]: Tally) => (total ? right / total : null);

export interface Metrics {
  all: Tally;
  recall: Tally;
  apply: Tally;
  /** Days with every card finished, out of days on record. Leaves out today, which isn't over. */
  days: Tally;
  points: number;
  topics: Partial<Record<Topic, Tally>>;
  formulas: Record<string, Tally>;
}

/** Where a student's cards stand today. */
export interface Deck {
  fresh: number;
  recall: number;
  apply: number;
  mastered: number;
}

export interface ChartStudent {
  id: string;
  name: string;
  streak: number;
  deck: Deck;
  ranges: Record<Range, Metrics>;
}

export interface ChartDay {
  day: number;
  /** First-try rate over the last TREND_DAYS days: the class, then each student in order. */
  trend: number | null;
  trends: (number | null)[];
  /** Cards reviewed that day, by student. */
  cards: number[];
  status: DayStatus[];
}

export interface ClassCharts {
  today: number;
  topics: Topic[];
  /** Assigned formulas, in the order they were assigned. */
  formulas: { id: string; name: string; topic: Topic }[];
  students: ChartStudent[];
  /** The whole class as one: every review counts once, the same rule as the formula pages. */
  klass: Record<Range, Metrics>;
  /** The class's first-try tally in the equal stretch before each range. Null where the log doesn't go back far enough. */
  before: Record<Range, Tally | null>;
  /** The longest range, oldest first, ending today. */
  days: ChartDay[];
}

const tally = (log: LogEntry[]): Tally => [log.filter((l) => l.firstTry).length, log.length];
const between = (log: LogEntry[], from: number, to: number) => log.filter((l) => l.day >= from && l.day <= to);

/** Past days on record from `from` through yesterday, and how many were finished. */
function finished(s: Student, from: number, today: number): Tally {
  let done = 0;
  let total = 0;
  for (let d = from; d < today; d++) {
    const st = dayStatus(s, d, today);
    if (st === "none") continue;
    total++;
    if (st === "done") done++;
  }
  return [done, total];
}

function metrics(students: Student[], log: LogEntry[], today: number, range: Range, formulaIds: string[], topicOf: (id: string) => Topic | undefined): Metrics {
  const from = today - range + 1;
  const l = between(log, from, today);
  const topics: Metrics["topics"] = {};
  for (const topic of TOPICS) {
    const t = tally(l.filter((x) => topicOf(x.formulaId) === topic));
    if (t[1]) topics[topic] = t;
  }
  const formulas: Metrics["formulas"] = {};
  for (const id of formulaIds) {
    const t = tally(l.filter((x) => x.formulaId === id));
    if (t[1]) formulas[id] = t;
  }
  return {
    all: tally(l),
    recall: tally(l.filter((x) => x.stage === "recall")),
    apply: tally(l.filter((x) => x.stage === "apply")),
    days: students.map((s) => finished(s, from, today)).reduce<Tally>((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]),
    points: students.reduce((n, s) => n + pointsBetween(s, from, today), 0),
    topics,
    formulas,
  };
}

function deck(s: Student): Deck {
  const d: Deck = { fresh: 0, recall: 0, apply: 0, mastered: 0 };
  for (const c of Object.values(s.cards)) d[isMastered(c) ? "mastered" : isNew(c) ? "fresh" : c.stage]++;
  return d;
}

/** `formulaById` is whichever bank the app has: the full one, or the demo's slice. */
export function classCharts(students: Student[], assignedIds: string[], today: number, formulaById: Record<string, Formula>): ClassCharts {
  const ids = [...new Set(assignedIds)].filter((id) => formulaById[id]);
  const topicOf = (id: string) => formulaById[id]?.topic;
  const all = students.flatMap((s) => s.log);
  const byRange = <T,>(f: (r: Range) => T) => Object.fromEntries(RANGES.map((r) => [r, f(r)])) as Record<Range, T>;
  const klass = byRange((r) => metrics(students, all, today, r, ids, topicOf));
  const longest = Math.max(...RANGES);

  const days: ChartDay[] = [];
  for (let day = today - longest + 1; day <= today; day++) {
    const from = day - TREND_DAYS + 1;
    const trends = students.map((s) => {
      const t = tally(between(s.log, from, day));
      return t[1] >= TREND_MIN ? rate(t) : null;
    });
    days.push({
      day,
      trend: rate(tally(between(all, from, day))),
      trends,
      cards: students.map((s) => s.log.filter((l) => l.day === day).length),
      status: students.map((s) => dayStatus(s, day, today)),
    });
  }

  return {
    today,
    topics: TOPICS.filter((t) => klass[longest as Range].topics[t]),
    formulas: ids.map((id) => ({ id, name: formulaById[id].name, topic: formulaById[id].topic })),
    students: students.map((s) => ({
      id: s.id,
      name: s.name,
      streak: streak(s.doneDays, today),
      deck: deck(s),
      ranges: byRange((r) => metrics([s], s.log, today, r, ids, topicOf)),
    })),
    klass,
    // Only 42 days of reviews are loaded, which covers the stretch before 7 and 14 days but not 28.
    before: byRange((r) => (r === 28 ? null : tally(between(all, today - 2 * r + 1, today - r)))),
    days,
  };
}
