"use client";

/** Prints the page, for forms that need a signature. */
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="mt-4 inline-flex h-10 items-center rounded-lg border border-line-2 bg-white px-4 font-medium hover:border-ink/40 print:hidden">
      Print this form
    </button>
  );
}
