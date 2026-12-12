import { Skeleton } from "@/components/ui/skeleton";
export default function BillingLoading() {
  return (<main className="mx-auto max-w-2xl space-y-4 p-6" aria-busy="true"><Skeleton className="h-8 w-40" /><Skeleton className="h-40 w-full rounded-2xl" /><Skeleton className="h-24 w-full rounded-2xl" /><Skeleton className="h-24 w-full rounded-2xl" /></main>);
}
