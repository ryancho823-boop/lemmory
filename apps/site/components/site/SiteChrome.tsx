"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/shell/AppShell";
import { cx } from "@lemmory/ui/ui";
import { CONTACT_EMAIL } from "@/lib/links";

// `also` lists other pages that belong under a tab (Plan details sits under Pricing).
const TABS = [
  { href: "/", label: "Overview", also: [] as string[] },
  { href: "/pricing", label: "Pricing", also: ["/plans"] },
];
const isCurrent = (t: (typeof TABS)[number], path: string) => path === t.href || t.also.includes(path);

export function SiteHeader() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur print:hidden">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
        <Link href="/">
          <Logo />
        </Link>
        <nav className="hidden flex-1 gap-1 md:flex">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={isCurrent(t, path) ? "page" : undefined}
              className={cx(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                isCurrent(t, path) ? "bg-ink/[0.06] text-ink" : "text-ink/60 hover:bg-ink/[0.035] hover:text-ink",
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Link href="/student" className="hidden h-8 items-center rounded-md px-3 text-sm font-medium text-ink/70 hover:bg-ink/[0.035] hover:text-ink sm:inline-flex">
            Live demo
          </Link>
          {/* One way in: the login page sends people without an account to sign up. */}
          <Link href="/login" className="inline-flex h-8 items-center rounded-md bg-ink px-3.5 text-sm font-medium text-white hover:bg-ink/85">
            Log in
          </Link>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-4 pb-2.5 md:hidden">
        {TABS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={isCurrent(t, path) ? "page" : undefined}
            className={cx("shrink-0 rounded-md px-3 py-1.5 text-sm font-medium", isCurrent(t, path) ? "bg-ink/[0.06]" : "text-ink/60")}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

const FOOTER_LINKS = [
  { href: "/about", label: "About" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-ink/60">
        <Logo />
        <div className="sm:text-right">
          <p>Spaced-repetition practice for competition math. Not affiliated with the MAA or AoPS.</p>
          <p className="mt-1 flex flex-wrap gap-x-4 sm:justify-end">
            {FOOTER_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="font-medium text-ink hover:underline">
                {l.label}
              </Link>
            ))}
          </p>
          <p className="mt-1">
            Questions? Email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-ink underline underline-offset-2">
              {CONTACT_EMAIL}
            </a>
          </p>
          <p className="mt-1">© 2026 Lemmory</p>
        </div>
      </div>
    </footer>
  );
}
