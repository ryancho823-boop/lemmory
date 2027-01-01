import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Container, PageIntro } from "@/components/site/blocks";
import { STUDENT_URL, TEACHER_URL } from "@/lib/links";

export const metadata = { title: "Log in · Lemmory" };

const CHOICES = [
  { href: `${STUDENT_URL}/login`, title: "I'm a student", body: "Do today's review and check your stats" },
  { href: `${TEACHER_URL}/login`, title: "I'm a teacher", body: "Assign formulas and see how your class is doing" },
];

export default function LoginChooser() {
  return (
    <Container as="section" className="max-w-2xl py-14 sm:py-20">
      <PageIntro title="Log in" />
      <ul className="mt-8 overflow-hidden rounded-xl border border-line-2 bg-white">
        {CHOICES.map((c) => (
          <li key={c.title} className="border-b border-line last:border-b-0">
            <a href={c.href} className="flex items-center justify-between gap-4 px-5 py-5 hover:bg-lemon-soft sm:px-7">
              <span>
                <span className="block text-xl font-semibold tracking-[-0.02em]">{c.title}</span>
                <span className="mt-0.5 block text-ink/75">{c.body}</span>
              </span>
              <ChevronRight aria-hidden size={20} className="shrink-0 text-mute" />
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-ink/75">
        New to Lemmory?{" "}
        <Link href="/signup" className="font-semibold text-ink underline underline-offset-2">
          Get started
        </Link>
      </p>
    </Container>
  );
}
