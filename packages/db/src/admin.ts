import "server-only";
import { count, desc, eq, max } from "drizzle-orm";
import { planState } from "./billing";
import { db } from "./client";
import { ADMIN_EMAIL } from "./admin-email";
import { NotFound } from "./teacher";
import { classes, enrollments, plans, reviews, users } from "./schema";

/**
 * Is this the Lemmory team's account? The address must be confirmed: anyone can type it into the
 * sign-up form, but only the team can click the link sent to that inbox.
 */
export const isAdmin = (user: { email: string | null; emailConfirmed: boolean }) => user.emailConfirmed && user.email === ADMIN_EMAIL;

/**
 * Everyone with an account, newest first. It checks the caller itself, so no page or action can
 * hand this to anyone else. Students' contact emails (often a parent's) and results are left out.
 */
export async function loadUsers(callerId: string) {
  const caller = await db.select({ role: users.role, email: users.email, confirmedAt: users.emailConfirmedAt }).from(users).where(eq(users.id, callerId)).get();
  if (!caller || caller.role !== "teacher" || !isAdmin({ email: caller.email, emailConfirmed: caller.confirmedAt !== null })) throw new NotFound();

  const [people, allClasses, enrolled, planRows, practice] = await Promise.all([
    db
      .select({ id: users.id, role: users.role, name: users.name, email: users.email, username: users.username, confirmedAt: users.emailConfirmedAt, createdAt: users.createdAt })
      .from(users)
      .orderBy(desc(users.createdAt)),
    db.select({ id: classes.id, name: classes.name, teacherId: classes.teacherId }).from(classes),
    db.select({ studentId: enrollments.studentId, classId: enrollments.classId }).from(enrollments),
    db.select().from(plans),
    db.select({ studentId: reviews.studentId, lastDay: max(reviews.day), cards: count() }).from(reviews).groupBy(reviews.studentId),
  ]);

  const classById = new Map(allClasses.map((c) => [c.id, c]));
  const classNames = new Map<string, string[]>();
  const studentsOf = new Map<string, Set<string>>();
  for (const e of enrolled) {
    const c = classById.get(e.classId);
    if (!c) continue;
    classNames.set(e.studentId, [...(classNames.get(e.studentId) ?? []), c.name]);
    studentsOf.set(c.teacherId, (studentsOf.get(c.teacherId) ?? new Set()).add(e.studentId));
  }
  const classesOf = new Map<string, string[]>();
  for (const c of allClasses) classesOf.set(c.teacherId, [...(classesOf.get(c.teacherId) ?? []), c.name]);
  const planOf = new Map(planRows.map((p) => [p.teacherId, p]));
  const practiceOf = new Map(practice.map((p) => [p.studentId, p]));

  return {
    classCount: allClasses.length,
    teachers: people
      .filter((u) => u.role === "teacher")
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email ?? "",
        emailConfirmed: u.confirmedAt !== null,
        createdAt: u.createdAt,
        classes: classesOf.get(u.id) ?? [],
        /** Each student once, even in two of this teacher's classes. */
        students: studentsOf.get(u.id)?.size ?? 0,
        planKind: planOf.get(u.id)?.kind ?? null,
        planState: planState(planOf.get(u.id) ?? null).state,
      })),
    students: people
      .filter((u) => u.role === "student")
      .map((u) => ({
        id: u.id,
        name: u.name,
        username: u.username ?? "",
        createdAt: u.createdAt,
        classes: classNames.get(u.id) ?? [],
        cardsDone: practiceOf.get(u.id)?.cards ?? 0,
        /** Day number of their latest review, or null if they haven't started. */
        lastDay: practiceOf.get(u.id)?.lastDay ?? null,
      })),
  };
}
