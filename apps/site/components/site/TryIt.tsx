"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { FORMULA_BY_ID } from "@/lib/bank";
import { RecallCard } from "@/components/review/RecallCard";
import { ApplyCard } from "@/components/review/ApplyCard";
import { Button, Segmented } from "@lemmory/ui/ui";

type Mode = "apply" | "recall";

// AM-GM: one short box to recall, then a classic contest problem where spotting it is the skill.
const FORMULA = "amgm";
// Not the first problem: that's the worked example on the formula's page.
const PROBLEM = FORMULA_BY_ID[FORMULA].problems[1];
const OPTIONS = ["vieta-quadratic", "amgm", "sfft", "arithmetic-series"];

/**
 * The real review cards, embedded so visitors can try them without opening the demo: one formula
 * from start to finish, recalled first, then used on a problem.
 */
export function TryIt() {
  const [mode, setMode] = useState<Mode>("recall");
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<boolean | null>(null);

  const reset = (m: Mode = mode) => {
    setMode(m);
    setResult(null);
    setRun((r) => r + 1);
  };

  return (
    <div className="rounded-xl border border-line-2 bg-white shadow-[0_1px_2px_rgba(17,17,16,.05),0_18px_40px_-12px_rgba(17,17,16,.18)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <Segmented
          value={mode}
          onChange={(m) => reset(m)}
          options={[
            { value: "recall", label: "1. Recall" },
            { value: "apply", label: "2. Application" },
          ]}
        />
      </div>
      {/* A fixed minimum height (step 2 with its feedback), so the card doesn't jump as it changes. */}
      <div className="min-h-[430px] p-6">
        {result !== null ? (
          <div className="flex min-h-[380px] flex-col items-center justify-center text-center">
            {result ? <CheckCircle2 size={44} className="mx-auto text-good" /> : <XCircle size={44} className="mx-auto text-bad" />}
            <p className="mt-3 text-xl font-bold tracking-[-0.02em]">{result ? "That's the whole card: recalled, then used." : "Not this time."}</p>
            <p className="mt-1 text-ink/55">{result ? "In the app, FSRS now picks the day it comes back." : "In the app, a missed card comes back until you get it, then sooner the next day."}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button href="/demo/student">
                Try the full student demo <ArrowRight size={16} />
              </Button>
              <Button variant="outline" onClick={() => reset("recall")}>
                <RotateCcw size={15} /> Try again
              </Button>
            </div>
          </div>
        ) : mode === "apply" ? (
          <ApplyCard key={run} problem={PROBLEM} options={OPTIONS} onDone={(ok) => setResult(ok)} />
        ) : (
          // Recall leads into step 2, the way a card graduates in the app.
          <RecallCard key={run} formula={FORMULA_BY_ID[FORMULA]} autoFocus={run > 0} onDone={() => reset("apply")} />
        )}
      </div>
    </div>
  );
}
