"use client";

import { useState } from "react";
import { Panel, Segmented } from "@lemmory/ui/ui";

interface Teacher {
  id: string;
  name: string;
  email: string;
  emailConfirmed: boolean;
  classes: string[];
  students: number;
  plan: string;
  joined: string;
}
interface Student {
  id: string;
  name: string;
  username: string;
  classes: string[];
  cardsDone: number;
  last: string;
  joined: string;
}

/** The user tables: teachers or students, with a search over names, logins and classes. */
export function UserList({ teachers, students }: { teachers: Teacher[]; students: Student[] }) {
  const [tab, setTab] = useState<"teachers" | "students">("teachers");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const match = (...fields: string[]) => fields.some((f) => f.toLowerCase().includes(q));
  const foundTeachers = teachers.filter((t) => match(t.name, t.email, ...t.classes));
  const foundStudents = students.filter((s) => match(s.name, s.username, ...s.classes));
  const empty = (tab === "teachers" ? foundTeachers : foundStudents).length === 0;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "teachers", label: `Teachers (${foundTeachers.length})` },
            { value: "students", label: `Students (${foundStudents.length})` },
          ]}
        />
        <input
          type="search"
          aria-label="Search users"
          placeholder="Search name, login or class"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-ink sm:w-72"
        />
      </div>
      <Panel className="overflow-x-auto">
        {empty ? (
          <p className="px-5 py-8 text-center text-ink/60">{q ? "No one matches that search." : `No ${tab} yet.`}</p>
        ) : tab === "teachers" ? (
          <Table heads={["Teacher", "Classes", "Students", "Plan", "Joined"]}>
            {foundTeachers.map((t) => (
              <tr key={t.id}>
                <Person name={t.name} login={t.email} note={t.emailConfirmed ? undefined : "Email not confirmed"} />
                <Classes names={t.classes} />
                <td className="px-3 py-2.5 tabular-nums">{t.students}</td>
                <td className="px-3 py-2.5">{t.plan}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-ink/70">{t.joined}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <Table heads={["Student", "Classes", "Cards done", "Last practiced", "Joined"]}>
            {foundStudents.map((s) => (
              <tr key={s.id}>
                <Person name={s.name} login={s.username} />
                <Classes names={s.classes} />
                <td className="px-3 py-2.5 tabular-nums">{s.cardsDone.toLocaleString("en-US")}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-ink/70">{s.last}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-ink/70">{s.joined}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  );
}

function Table({ heads, children }: { heads: string[]; children: React.ReactNode }) {
  return (
    <table className="w-full min-w-[720px] text-sm">
      <thead className="border-b border-line text-left text-xs text-ink/60">
        <tr>
          {heads.map((h, i) => (
            <th key={h} className={i === 0 ? "px-5 py-3 font-semibold" : "px-3 py-3 font-semibold"}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-line">{children}</tbody>
    </table>
  );
}

function Person({ name, login, note }: { name: string; login: string; note?: string }) {
  return (
    <td className="px-5 py-2.5">
      <span className="block font-semibold">{name}</span>
      <span className="text-ink/60">{login}</span>
      {note && <span className="block text-xs font-semibold text-bad">{note}</span>}
    </td>
  );
}

function Classes({ names }: { names: string[] }) {
  return <td className="max-w-64 px-3 py-2.5">{names.length ? names.join(", ") : <span className="text-ink/45">None</span>}</td>;
}
