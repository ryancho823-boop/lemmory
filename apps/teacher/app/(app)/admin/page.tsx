import { DAY_MS, fmtDay } from "@lemmory/core/days";
import { loadUsers } from "@lemmory/db/admin";
import { StatStrip } from "@lemmory/ui/ui";
import { requireAdmin } from "@/lib/session";
import { SettingsFrame } from "../SettingsFrame";
import { UserList } from "./UserList";

export const metadata = { title: "Admin · Lemmory" };

const PLAN = { academy: "Academy", club: "Math club", pilot: "Old trial" };
const STATE = { none: "", trial: "free trial", expired: "trial ended", active: "active" };
const date = (day: number) => fmtDay(day, { month: "short", day: "numeric", year: "numeric" });
const dayOf = (d: Date) => Math.floor(d.getTime() / DAY_MS);

// Open whatever the team account's own plan says. requireAdmin sends everyone else to a 404,
// and loadUsers checks again before it reads anything.
export default async function AdminPage() {
  const me = await requireAdmin();
  const { teachers, students, classCount } = await loadUsers(me.id);
  const weekAgo = dayOf(new Date()) - 7;
  const practiced = students.filter((s) => s.lastDay !== null && s.lastDay > weekAgo).length;
  const joined = [...teachers, ...students].filter((u) => dayOf(u.createdAt) > weekAgo).length;

  return (
    <SettingsFrame active="/admin" title="Admin" sub="Everyone with a Lemmory account. Only the Lemmory team can see this page." back="Back to your classes">
      <div className="space-y-6">
        <StatStrip
          items={[
            { label: "Teachers", value: teachers.length },
            { label: "Students", value: students.length },
            { label: "Classes", value: classCount },
            { label: "Joined this week", value: joined },
            { label: "Practiced this week", value: practiced },
          ]}
        />
        <UserList
          teachers={teachers.map((t) => ({
            id: t.id,
            name: t.name,
            email: t.email,
            emailConfirmed: t.emailConfirmed,
            classes: t.classes,
            students: t.students,
            plan: t.planKind ? `${PLAN[t.planKind]}, ${STATE[t.planState]}` : "None yet",
            joined: date(dayOf(t.createdAt)),
          }))}
          students={students.map((s) => ({
            id: s.id,
            name: s.name,
            username: s.username,
            classes: s.classes,
            cardsDone: s.cardsDone,
            last: s.lastDay === null ? "Not started" : date(s.lastDay),
            joined: date(dayOf(s.createdAt)),
          }))}
        />
      </div>
    </SettingsFrame>
  );
}
