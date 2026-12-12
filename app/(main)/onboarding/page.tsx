import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { OnboardingForm } from "@/components/onboarding-form";
export default async function OnboardingPage() {
  const { userId } = await auth(); if (!userId) redirect("/");
  return (<main className="mx-auto max-w-2xl p-6"><h1 className="mb-4 text-2xl font-bold">Welcome to Lingo</h1><OnboardingForm /></main>);
}
