import Image from "next/image";
import Link from "next/link";
import { Container, PageIntro } from "@/components/site/blocks";
import { DEMO_MAX_DAYS } from "@/lib/demo";

export const metadata = { title: "Demo · Lemmory" };

const VIEWS = [
  { href: "/demo/student", title: "Open the student demo", body: "Do today's review, browse the formula bank, and check your streak.", src: "/shots/nov-student-home.png" },
  { href: "/demo/teacher", title: "Open the teacher demo", body: "See what the class is forgetting and assign this week's formulas.", src: "/shots/nov-teacher-overview.png" },
];

export default function DemoStart() {
  return (
    <Container as="section" className="py-14 sm:py-20">
      <PageIntro title="Try Lemmory with a sample class" sub="No account needed. Both views share one class, so a review you finish as a student shows up for the teacher." />
      <ul className="mt-10 grid gap-6 md:grid-cols-2">
        {VIEWS.map((v) => (
          <li key={v.href}>
            <Link href={v.href} className="group block h-full overflow-hidden rounded-xl border border-line-2 bg-white hover:border-ink">
              <Image src={v.src} width={1984} height={1150} alt="" sizes="(min-width: 768px) 560px, 100vw" className="h-auto w-full border-b border-line" />
              <span className="block px-5 py-5 sm:px-6">
                <span className="block text-xl font-semibold tracking-[-0.02em] group-hover:underline">{v.title}</span>
                <span className="mt-1 block text-ink/75">{v.body}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 max-w-2xl text-ink/75">
        Use the Next day button to jump ahead, up to {DEMO_MAX_DAYS} days, and watch cards come back. Everything stays in this browser, and Reset starts it over.
      </p>
    </Container>
  );
}
