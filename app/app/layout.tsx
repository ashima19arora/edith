import type { ReactNode } from "react";
import { AppLoading } from "@/components/app-loading";
import { SampleBanner } from "@/components/sample-banner";
import { ClientOnly } from "@/lib/theme";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    // The launch screen is in the server's HTML, so a phone paints it before any JavaScript has loaded
    <ClientOnly fallback={<AppLoading />}>
      <SampleBanner />
      {children}
    </ClientOnly>
  );
}
