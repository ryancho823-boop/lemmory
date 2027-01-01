// Who can read the admin page's user list, against a real (temporary) SQLite file.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "lemmory-admin-"));
process.env.DATABASE_URL = `file:${join(dir, "admin.db")}`;

const { migrate } = await import("drizzle-orm/libsql/migrator");
const { eq } = await import("drizzle-orm");
const { db } = await import("../src/client");
const schema = await import("../src/schema");
const accounts = await import("../src/accounts");
const { loadUsers } = await import("../src/admin");
const { ADMIN_EMAIL } = await import("../src/admin-email");
const { outbox } = await import("../src/mail");
const { startTrial } = await import("../src/billing");
const { NotFound, createClass } = await import("../src/teacher");
const { joinClass } = await import("../src/student");

const confirm = async (id: string, role: "teacher" | "student", email: string) => {
  await accounts.sendConfirmation(id, role, email);
  await accounts.confirmEmail(/token=([\w-]+)/.exec(outbox.at(-1)!.text)![1]);
};
const emailOf = async (id: string) => (await db.select().from(schema.users).where(eq(schema.users.id, id)).get())!.email;

let admin: string, teacher: string, pat: string;

before(async () => {
  await migrate(db, { migrationsFolder: new URL("../drizzle", import.meta.url).pathname });
  admin = (await accounts.createTeacher("Lemmory Team", "Lemmory.Team@gmail.com", "correct-horse"))!;
  teacher = (await accounts.createTeacher("Teacher A", "a@test.test", "correct-horse"))!;
  await confirm(teacher, "teacher", "a@test.test");
  await startTrial(teacher, "academy", { email: "a@test.test", device: "da" });
  const settings = { contestName: null, contestDay: null, timezone: "UTC" };
  const one = await createClass(teacher, { name: "Class One", ...settings });
  const two = await createClass(teacher, { name: "Class Two", ...settings });
  pat = (await accounts.createStudent("Pat Test", "pat", "correct-horse", "UTC", "parent@test.test"))!;
  for (const c of [one, two]) await joinClass(pat, c);
});
after(() => rmSync(dir, { recursive: true, force: true }));

test("the team's address gets nothing until its inbox is confirmed", async () => {
  await assert.rejects(loadUsers(admin), NotFound);
  await confirm(admin, "teacher", ADMIN_EMAIL);
  assert.equal((await loadUsers(admin)).teachers.length, 2);
});

test("no other account can read the list", async () => {
  // Giving the team's address as a contact email doesn't count either.
  const sneaky = (await accounts.createStudent("Sneaky Test", "sneaky", "correct-horse", "UTC", ADMIN_EMAIL))!;
  await confirm(sneaky, "student", ADMIN_EMAIL);
  for (const id of [teacher, pat, sneaky, "nobody", ""]) await assert.rejects(loadUsers(id), NotFound);
});

test("another teacher can't move their account onto the team's address", async () => {
  await db.update(schema.users).set({ email: "renamed@test.test" }).where(eq(schema.users.id, admin));
  const sent = outbox.length;
  assert.match((await accounts.changeEmail(teacher, "teacher", " Lemmory.Team@Gmail.com", "correct-horse"))!, /can't be added/);
  assert.equal(outbox.length, sent, "no link is sent");
  assert.equal(await emailOf(teacher), "a@test.test");
  await db.update(schema.users).set({ email: ADMIN_EMAIL }).where(eq(schema.users.id, admin));
});

test("the list has everyone, counts a student once, and leaves out contact emails and passwords", async () => {
  const list = await loadUsers(admin);
  const a = list.teachers.find((t) => t.id === teacher)!;
  assert.deepEqual([a.students, a.classes.length, a.planKind, a.planState], [1, 2, "academy", "trial"]);
  const p = list.students.find((s) => s.id === pat)!;
  assert.deepEqual([p.username, p.classes.sort(), p.cardsDone, p.lastDay], ["pat", ["Class One", "Class Two"], 0, null]);
  assert.equal(list.classCount, 2);
  const text = JSON.stringify(list);
  assert.ok(!text.includes("parent@test.test") && !/hash/i.test(text));
});
