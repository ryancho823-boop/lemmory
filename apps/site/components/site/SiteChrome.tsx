"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/shell/AppShell";
import { cx } from "@lemmory/ui/ui";
import { CONTACT_EMAIL } from "@/lib/links";

// `also` lists other pages that belong under a link (Plan details sits under Pricing).
const NAV: { href: string; label: string; also?: string[] }[] = [
  { href: "/#how", label: "How it works" },
  { href: "/#bank", label: "Formulas" },
  { href: "/pricing", label: "Pricing", also: ["/plans"] },
  { href: "/demo", label: "Demo" },
];
const isCurrent = (t: (typeof NAV)[number], path: string) => path === t.href || !!t.also?.includes(path);

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header
      className="sticky top-0 z-30 border-b border-line bg-white print:hidden"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
        <Link href="/" onClick={close} aria-label="Lemmory home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden flex-1 gap-1 md:flex">
          {NAV.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={isCurrent(t, path) ? "page" : undefined}
              className={cx("rounded-md px-3 py-2 text-[15px] font-medium", isCurrent(t, path) ? "bg-ink/[0.06] text-ink" : "text-ink/70 hover:bg-ink/[0.035] hover:text-ink")}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link href="/login" className="hidden h-10 items-center rounded-md px-3 text-[15px] font-medium text-ink/70 hover:bg-ink/[0.035] hover:text-ink md:inline-flex">
            Log in
          </Link>
          <Link href="/signup" onClick={close} className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[15px] font-medium text-white hover:bg-ink/85">
            Get started
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
            className="-mr-2.5 grid size-11 place-items-center rounded-md md:hidden"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="site-menu" aria-label="Main" className="absolute inset-x-0 top-full border-y border-line bg-white px-5 py-2 md:hidden">
          {[...NAV, { href: "/login", label: "Log in" }].map((t) => (
            <Link key={t.href} href={t.href} onClick={close} aria-current={isCurrent(t, path) ? "page" : undefined} className="block border-b border-line py-3.5 text-lg font-medium last:border-b-0">
              {t.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

const FOOTER = [
  {
    title: "Product",
    links: [
      { href: "/#how", label: "How it works" },
      { href: "/pricing", label: "Pricing" },
      { href: "/demo", label: "Demo" },
    ],
  },
  {
    title: "Your account",
    links: [
      { href: "/signup", label: "Get started" },
      { href: "/login", label: "Log in" },
    ],
  },
  {
    title: "Lemmory",
    links: [
      { href: "/about", label: "About" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white print:hidden">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[minmax(0,1fr)_auto] md:gap-20">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-4 text-ink/70">
            Questions? Email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-ink underline underline-offset-2">
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-12 gap-y-8 sm:grid-cols-3">
          {FOOTER.map((g) => (
            <div key={g.title}>
              <p className="font-semibold">{g.title}</p>
              <ul className="mt-2">
                {g.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-block py-1.5 text-ink/70 hover:text-ink hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="text-sm text-mute md:col-span-2">© 2026 Lemmory. Not affiliated with the MAA or AoPS.</p>
      </div>
    </footer>
  );
}
