import { PRICES, TRIAL_DAYS, getStudentPlan, studentPlanState } from "@lemmory/db/billing";
import { classCovers } from "@lemmory/db/student";
import { PageHeader, Panel } from "@lemmory/ui/ui";
import { getView } from "@/lib/session";
import { ClassList } from "./ClassList";
import { JoinClassForm } from "./JoinClassForm";
import { StudentPlan } from "./StudentPlan";

export const metadata = { title: "Your classes · Lemmory" };

const fmt = (d: Date | null) => d?.toLocaleDateString("en-US", { month: "long", day: "numeric" }) ?? null;

// The one page a student can always open: when nothing covers them, every other page sends them here.
export default async function ClassPage() {
  const v = await getView();
  const [plan, covered] = await Promise.all([getStudentPlan(v.me.id), classCovers(v.me.id)]);
  const { state, endsAt } = studentPlanState(plan);
  const inClass = v.classes.length > 0;
  // A class covers the student unless its teacher's trial ended unpaid.
  const classEnded = inClass && !covered;
  // A class covers the student: they never see the individual plan unless they were already paying for it.
  const planPanel =
    state === "free" && !v.canReview ? (
      // Only a child whose permission came from their school, outside the school's classes.
      <Panel className="border-2 border-lemon p-5">
        <h2 className="text-[17px] font-semibold">Join a class to keep going</h2>
        <p className="mt-1 text-ink/75">Your school&apos;s permission covers your school&apos;s classes. To study on your own, ask a parent to email support@lemmory.com. Your cards and progress are saved.</p>
      </Panel>
    ) : covered && state !== "active" ? (
      <Panel className="border-t-4 border-t-good p-5">
        <h2 className="text-[17px] font-semibold">Covered by your teacher</h2>
        <p className="mt-1 text-ink/75">There&apos;s nothing for you to pay.</p>
      </Panel>
    ) : (
      <Panel className="border-t-4 border-t-good p-5">
        <h2 className="text-[17px] font-semibold">{covered ? "Your plan" : "Individual plan"}</h2>
        <StudentPlan price={PRICES.student.monthly} body={PRICES.student.body} trialDays={TRIAL_DAYS} state={state} endsOn={fmt(endsAt)} />
      </Panel>
    );
  const joinPanel = (
    <Panel className="border-t-4 border-t-seq-400 p-5">
      <h2 className="text-[17px] font-semibold">{inClass ? "Join another class" : "Have a class code?"}</h2>
      <p className="mt-1 text-ink/75">Enter the code your teacher gave you. Your deck is shared across all your classes.</p>
      <JoinClassForm />
    </Panel>
  );
  // Students covered by a class see their classes first; everyone else sees the plan first.
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <PageHeader title={inClass ? (v.classes.length > 1 ? "Your classes" : "Your class") : "Plan & classes"} />
      {classEnded && !v.canReview && (
        <Panel className="border-2 border-lemon p-5">
          <p className="font-semibold">Your class&apos;s free trial has ended</p>
          <p className="mt-1 text-ink/75">Ask your teacher to pick a plan, or get the individual plan below. Your cards and progress are saved.</p>
        </Panel>
      )}
      {inClass && <ClassList classes={v.classes} current={v.klass?.id ?? null} />}
      {covered ? joinPanel : planPanel}
      {covered ? planPanel : joinPanel}
    </div>
  );
}
