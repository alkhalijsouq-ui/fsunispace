"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { startOnboardingTour } from "./onboarding-tour";

export function OnboardingTourStarter({ userId }: { userId: string }) {
  const router = useRouter();

  useEffect(() => {
    startOnboardingTour(userId, router);
  }, [userId, router]);

  return (
    <div className="flex items-center justify-center py-20 text-sm text-foreground-secondary">
      Starting guided tour...
    </div>
  );
}
