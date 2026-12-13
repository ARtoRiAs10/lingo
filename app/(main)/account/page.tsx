"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { claimReferral } from "@/action/referral";
import { deleteAccount } from "@/action/account";
export default function AccountPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [confirm, setConfirm] = useState("");
  return (
    <main className="mx-auto max-w-2xl space-y-8 p-6">
      <h1 className="text-2xl font-bold">Account</h1>
      <section aria-label="Data export">
        <h2 className="text-lg font-bold">Your data</h2>
        <p className="my-2 text-muted-foreground">
          Download a JSON export of your profile, progress, payments and subscriptions.
        </p>
        <a href="/api/account/export">
          <Button>Download my data</Button>
        </a>
      </section>
      <section aria-label="Referral">
        <h2 className="text-lg font-bold">Referral</h2>
        <p className="my-2 text-muted-foreground">
          Have a friend&apos;s code? You both get 7 Pro days.
        </p>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            claimReferral({ code })
              .then(() => toast.success("7 Pro days added!"))
              .catch(() => toast.error("Invalid or already used code."));
          }}
        >
          <label className="sr-only" htmlFor="ref-code">
            Referral code
          </label>
          <input
            id="ref-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            className="rounded-xl border-2 px-3 py-2"
            placeholder="Referral code"
          />
          <Button type="submit">Claim</Button>
        </form>
      </section>
      <section aria-label="Delete account">
        <h2 className="text-lg font-bold text-danger">Delete account</h2>
        <p className="my-2 text-muted-foreground">
          Cancels your Razorpay subscription, deletes your Lingo data and your Clerk user. This
          cannot be undone.
        </p>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            deleteAccount({ confirm })
              .then(() => {
                toast.success("Account deleted.");
                router.push("/");
              })
              .catch(() => toast.error("Could not delete account."));
          }}
        >
          <label className="sr-only" htmlFor="del-confirm">
            Type DELETE to confirm
          </label>
          <input
            id="del-confirm"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            placeholder="Type DELETE"
            className="rounded-xl border-2 px-3 py-2"
          />
          <Button type="submit" variant="ghost">
            Delete everything
          </Button>
        </form>
      </section>
    </main>
  );
}
