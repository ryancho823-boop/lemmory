// Small building blocks shared by the main site's pages.
import Link from "next/link";
import { cx } from "@lemmory/ui/ui";
import { SIGNUP_URL } from "@/lib/links";

/** The page's content width, centered with side padding. Every section lines up on it. */
export function Container({ as: Tag = "div", className, children, ...rest }: { as?: "div" | "section"; className?: string; children: React.ReactNode; id?: string }) {
  return (
    <Tag className={cx("mx-auto max-w-6xl px-5", className)} {...rest}>
      {children}
    </Tag>
  );
}

/** A section's main heading. `reveal` fades it in on scroll. */
export function SectionTitle({ reveal, className, children }: { reveal?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <h2 data-reveal={reveal || undefined} className={cx("text-[28px] font-bold leading-[1.15] tracking-[-0.03em] text-balance sm:text-[34px]", className)}>
      {children}
    </h2>
  );
}

/** The main button: solid ink, the same everywhere on the site. */
export function CtaLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex h-11 items-center rounded-lg bg-ink px-5 font-medium text-white hover:bg-ink/85">
      {children}
    </Link>
  );
}

export function PageIntro({ title, sub }: { title: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="max-w-3xl">
      <h1 className="text-[40px] font-bold leading-[1.05] tracking-[-0.035em] text-balance sm:text-[52px]">{title}</h1>
      {sub && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink/75">{sub}</p>}
    </div>
  );
}

/** The closing panel on a page: one line of pitch and the demo button, in a plain box like the rest. */
export function DemoCTA({ title = "See it for yourself", sub = "Do a review as a student, then switch to the teacher view and watch your results show up." }) {
  return (
    <Container as="section" className="pb-20 lg:pb-24">
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-xl border border-line bg-white px-6 py-7 sm:px-8">
        <div className="max-w-xl">
          <h2 className="text-[22px] font-bold tracking-[-0.025em]">{title}</h2>
          <p className="mt-1.5 text-ink/70">{sub}</p>
          <p className="mt-3 text-sm text-ink/70">
            Ready for your own class?{" "}
            <a href={SIGNUP_URL} className="font-medium text-ink underline underline-offset-2">
              Start a free trial
            </a>
          </p>
        </div>
        <CtaLink href="/student">Open the live demo</CtaLink>
      </div>
    </Container>
  );
}
