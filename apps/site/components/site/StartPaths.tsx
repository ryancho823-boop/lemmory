import { INDIVIDUAL_SIGNUP_URL, JOIN_URL, SIGNUP_URL } from "@/lib/links";
import { FREE_FOR_NOW, PRICES, TRIAL_DAYS } from "@/lib/pricing";

// The three ways into Lemmory. Each one says what you need and goes straight to the right sign-up form.
const PATHS = [
  {
    title: "I teach a class or club",
    body: "Create a class, share its join code, and assign the formulas you teach.",
    cost: FREE_FOR_NOW ? `Free for now (later, from $${PRICES.club.perStudent} per student a month)` : `Free for ${TRIAL_DAYS} days, then from $${PRICES.club.perStudent} per student a month`,
    action: "Create a teacher account",
    href: SIGNUP_URL,
  },
  {
    title: "My teacher gave me a class code",
    body: "Join your class and start on the formulas already assigned to you.",
    cost: "Free for students, always",
    action: "Join my class",
    href: JOIN_URL,
  },
  {
    title: "I'm studying on my own",
    body: "Build your own deck from the formula bank and review it every day.",
    cost: FREE_FOR_NOW ? `Free for now (later, $${PRICES.student.monthly} a month)` : `Free for ${TRIAL_DAYS} days, then $${PRICES.student.monthly} a month`,
    action: "Create a student account",
    href: INDIVIDUAL_SIGNUP_URL,
  },
];

export function StartPaths() {
  return (
    <ul className="overflow-hidden rounded-xl border border-line-2 bg-white">
      {PATHS.map((p) => (
        <li key={p.title} className="border-b border-line last:border-b-0">
          <a href={p.href} className="group grid items-center gap-x-8 gap-y-4 px-5 py-6 hover:bg-lemon-soft sm:px-7 md:grid-cols-[minmax(0,1fr)_auto]">
            <span>
              <span className="block text-xl font-semibold tracking-[-0.02em]">{p.title}</span>
              <span className="mt-1 block text-ink/75">{p.body}</span>
              <span className="mt-1 block text-sm text-mute">{p.cost}</span>
            </span>
            <span className="inline-flex h-11 items-center justify-center rounded-lg bg-ink px-5 font-medium text-white group-hover:bg-ink/85 md:w-60">{p.action}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
