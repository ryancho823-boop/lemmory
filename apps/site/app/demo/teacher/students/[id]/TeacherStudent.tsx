"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useStore } from "@/lib/store";
import { CLASS_NAME } from "@/lib/sim";
import { StudentAnalytics } from "@lemmory/ui/StudentAnalytics";
import { Skeleton } from "@lemmory/ui/ui";
import { FORMULA_BY_ID } from "@/lib/bank";

export function TeacherStudent({ id }: { id: string }) {
  const { ready, students, today } = useStore();
  const s = students.find((x) => x.id === id);
  if (!ready || !s) return <Skeleton className="h-96" />;
  return (
    <div>
      <Link href="/demo/teacher/students" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink/45 hover:text-ink">
        <ArrowLeft size={15} /> Students
      </Link>
      <div className="mb-6 flex items-center gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold leading-tight tracking-tight">{s.name}</h1>
          <p className="text-ink/55">
            {CLASS_NAME}
            {s.isYou && " · the student in the demo"}
          </p>
        </div>
      </div>
      <StudentAnalytics formulaById={FORMULA_BY_ID} student={s} today={today} formulaHref={(fid) => `/demo/teacher/formulas/${fid}`} />
    </div>
  );
}
