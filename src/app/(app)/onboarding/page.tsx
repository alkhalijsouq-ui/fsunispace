import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { OnboardingTourStarter } from "@/components/onboarding/onboarding-tour-starter";

export default async function OnboardingPage() {
  const { user } = await getCurrentUser();

  if (!user) {
    redirect("/auth/login");
  }

  return <OnboardingTourStarter userId={user.id} />;
}
