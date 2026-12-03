"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { LOADING_TEXT as TEXT } from "@/lib/labels";

// Shown while EDITH signs you in and loads your home. It paints at once, so Android swaps its static
// launch splash for this, and the changing line shows something is happening.
export function AppLoading() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setStep((s) => s + 1), 1800);
    return () => clearInterval(timer);
  }, []);

  const message = TEXT.steps[Math.min(step, TEXT.steps.length - 1)];
  return (
    <main className="app-loading" role="status" aria-live="polite">
      <Image src="/brand/edith-icon.png" alt="" width={112} height={112} priority className="app-loading-icon" />
      <p className="app-loading-name">EDITH</p>
      <div className="app-loading-lights" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.15}s` }} />)}
      </div>
      <p className="app-loading-line">{message}</p>
      {step >= 5 && <p className="app-loading-slow">{TEXT.slow}</p>}
    </main>
  );
}
