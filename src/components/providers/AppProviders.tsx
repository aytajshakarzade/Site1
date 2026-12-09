"use client";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { AuthProvider, type ClientProfile } from "./AuthProvider";
import { AuthModalProvider } from "@/components/auth/AuthModalProvider";

export function AppProviders({ children, initialProfile }: { children: React.ReactNode; initialProfile: ClientProfile | null }) {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider initialProfile={initialProfile}>
        <AuthModalProvider>
          {children}
          <Toaster position="bottom-center" offset={96} toastOptions={{ style: { borderRadius: 12, fontFamily: "inherit" } }} />
        </AuthModalProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
