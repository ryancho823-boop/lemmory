import { test } from "node:test";
import assert from "node:assert/strict";
import type { Student } from "../src/analytics";
import { classCharts, rate } from "../src/class-charts";
import { FORMULAS, FORMULA_BY_ID } from "../src/formulas";
import { CLASSMATES, seedAssignments, simulate } from "../src/sim";
import { newCard } from "../src/srs";

const today = 20_000;
const assignments = seedAssignments(today);
const ids = assignments.map((a) => a.formulaId);
const bank = { formulas: FORMULAS, byId: FORMULA_BY_ID };
const students: Student[] = CLASSMATES.map((p) => ({ ...simulate(p, assignments, today - 1, bank), id: p.id, name: p.name, isYou: false }));

const student = (over: Partial<Student>): Student => ({ id: "a", name: "A", isYou: false, cards: {}, log: [], scored: {}, doneDays: [], missed: {}, ...over });

test("the class is every student's reviews added up, in every range", () => {
  const c = classCharts(students, ids, today, FORMULA_BY_ID);
  for (const r of [7, 14, 28] as const) {
    const sum = c.students.reduce((a, s) => [a[0] + s.ranges[r].all[0], a[1] + s.ranges[r].all[1]], [0, 0]);
    assert.deepEqual(c.klass[r].all, sum);
    const topics = Object.values(c.klass[r].topics).reduce((n, t) => n + t[1], 0);
    assert.equal(topics, c.klass[r].all[1]);
  }
});

test("a range counts its days exactly, and the stretch before it doesn't overlap", () => {
  const entry = (day: number, firstTry: boolean) => ({ day, formulaId: "heron", stage: "recall" as const, firstTry });
  const s = student({ log: [entry(today - 7, false), entry(today - 6, true), entry(today, true)] });
  const c = classCharts([s], ["heron"], today, FORMULA_BY_ID);
  assert.deepEqual(c.klass[7].all, [2, 2]);
  assert.deepEqual(c.before[7], [0, 1]);
  assert.equal(c.before[28], null);
  assert.deepEqual(c.klass[14].formulas.heron, [2, 3]);
});

test("finished days leave out today and days before the student joined", () => {
  const s = student({ doneDays: [today - 2, today], missed: { [today - 1]: 4, [today - 2]: 0 } });
  const c = classCharts([s], [], today, FORMULA_BY_ID);
  assert.deepEqual(c.klass[28].days, [1, 2]);
});

test("a deck counts each card once", () => {
  const s = student({ cards: { heron: newCard("heron", "teacher", today) } });
  assert.deepEqual(classCharts([s], ["heron"], today, FORMULA_BY_ID).students[0].deck, { fresh: 1, recall: 0, apply: 0, mastered: 0 });
  classCharts(students, ids, today, FORMULA_BY_ID).students.forEach((x, i) =>
    assert.equal(Object.values(x.deck).reduce((a, b) => a + b, 0), Object.keys(students[i].cards).length),
  );
});

test("an empty class, and a student with no reviews, have no averages rather than 0%", () => {
  assert.equal(rate(classCharts([], [], today, FORMULA_BY_ID).klass[28].all), null);
  const c = classCharts([student({})], [], today, FORMULA_BY_ID);
  assert.equal(c.days.at(-1)!.trend, null);
  assert.equal(c.days.length, 28);
});
