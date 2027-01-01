// Small building blocks shared by the main site's pages.
import Link from "next/link";
import { FREE_FOR_NOW, TRIAL_DAYS } from "@lemmory/core/plans";
import { cx } from "@lemmory/ui/ui";

/** The page's content width, centered with side padding. Every section lines up on it. */
export function Container({ as: Tag = "div", className, children, ...rest }: { as?: "div" | "section"; className?: string; children: React.ReactNode; id?: string }) {
  return (
    <Tag className={cx("mx-auto max-w-6xl px-5", className)} {...rest}>
      {children}
    </Tag>
  );
}

/** A section's main heading. */
export function SectionTitle({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <h2 className={cx("text-[28px] font-bold leading-[1.15] tracking-[-0.03em] text-balance sm:text-[34px]", className)}>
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

/** The quieter link that sits beside a CtaLink. */
export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center font-medium underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
      {children}
    </Link>
  );
}

/** The closing panel on a page: get started, or look around the demo first. */
export function StartCTA() {
  return (
    <Container as="section" className="pb-20 lg:pb-24">
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-xl bg-lemon px-6 py-8 sm:px-10">
        <div className="max-w-xl">
          <h2 className="text-2xl font-bold tracking-[-0.025em]">Start with this week&apos;s formulas</h2>
          <p className="mt-1.5 text-ink/80">{FREE_FOR_NOW ? "Free for now" : `Free for ${TRIAL_DAYS} days`}, for a class or on your own.</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <CtaLink href="/signup">Get started</CtaLink>
          <TextLink href="/demo">Try the demo</TextLink>
        </div>
      </div>
    </Container>
  );
}
