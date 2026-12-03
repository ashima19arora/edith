"use client";

import { useEffect, useState } from "react";
import { INSTALL_TEXT as TEXT } from "@/lib/labels";

// Chrome's install event; not in TypeScript's DOM types yet.
interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type State = "unknown" | "ready" | "installing" | "installed" | "ios" | "unsupported";

// One clear way to install EDITH. Chrome on Android offers both "Install app" and "Add to Home screen",
// which leads to two icons; this button asks for the proper install in one tap, then says it's done.
export function InstallButton({ className = "" }: { className?: string }) {
  const [state, setState] = useState<State>("unknown");
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    // Read on the device after mounting; the server render doesn't know any of this.
    Promise.resolve().then(() => {
      if (standalone) setState("installed");
      else if (ios) setState("ios");
      else setState((s) => (s === "unknown" ? "unsupported" : s));
    });
    const onPrompt = (e: Event) => {
      e.preventDefault(); // Keep Chrome's own banner away; this button is the one way in
      setPrompt(e as InstallPrompt);
      setState("ready");
    };
    const onInstalled = () => setState("installed");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!prompt) return;
    setState("installing");
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setPrompt(null);
    setState(outcome === "accepted" ? "installed" : "ready");
  }

  if (state === "unknown" || state === "unsupported") return null;
  if (state === "installed") return <p className={`install-done ${className}`}>{TEXT.installed}</p>;
  if (state === "ios") return <p className={`install-hint ${className}`}>{TEXT.ios}</p>;
  return (
    <button type="button" className={`install-btn ${className}`} onClick={install} disabled={state === "installing"}>
      {state === "installing" ? TEXT.installing : TEXT.install}
    </button>
  );
}
