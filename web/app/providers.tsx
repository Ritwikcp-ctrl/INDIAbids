// app/providers.tsx
"use client";

import { ThemeProvider } from "next-themes";
import { MotionConfig } from "framer-motion";
import { SWRConfig } from "swr";
import { AuthProvider } from "@/auth/auth-provider";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { ScrollToTop } from "@/components/ui/scroll-to-top";
import { api } from "@/api/client";

const fetcher = <T,>(path: string) => api.get<T>(path);

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} themes={["light", "dark"]}>
      <MotionConfig reducedMotion="user">
        <ScrollProgress />
        <AuthProvider>
          <SWRConfig value={{ fetcher, revalidateOnFocus: false }}>
            {children}
          </SWRConfig>
        </AuthProvider>
        <ScrollToTop />
      </MotionConfig>
    </ThemeProvider>
  );
}
