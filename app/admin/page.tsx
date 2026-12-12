import { desc, eq, gte, ilike } from "drizzle-orm";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { getIsAdmin } from "@/lib/admin";
import db from "@/db/drizzle";
import { challengeProgress, mistakeReports, payments, userProgress } from "@/db/schema";
const App = dynamic(() => import("./app"), { ssr: false });
/** Server-gated admin shell: react-admin course builder (drag/order via `order` fields)
 *  plus analytics, content-review queue and user search. All checks server-side. */
const AdminPage = async ({ searchParams }: { searchParams: { q?: string } }) => {
  if (!(await getIsAdmin())) redirect("/");
  let stats = { users: 0, dau: 0, revenuePaise: 0, reports: 0 };
  let reports: { id:number; message:string; challengeId:number|null }[] = [];
  let found: { userId:string; userName:string; points:number }[] = [];
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const [users, dauRows, pays, pending] = await Promise.all([
      db.query.userProgress.findMany({ columns:{ userId:true } }),
      db.query.challengeProgress.findMany({ where: gte(challengeProgress.createdAt, today), columns:{ userId:true } }),
      db.query.payments.findMany({ where: eq(payments.status, "captured"), columns:{ amount:true } }),
      db.query.mistakeReports.findMany({ where: eq(mistakeReports.status, "pending"), orderBy:[desc(mistakeReports.createdAt)], limit: 20 }),
    ]);
    stats = { users: users.length, dau: new Set(dauRows.map(r=>r.userId)).size, revenuePaise: pays.reduce((s,p)=>s+p.amount,0), reports: pending.length };
    reports = pending;
    const q = (searchParams.q ?? "").trim();
    if (q) found = await db.query.userProgress.findMany({ where: ilike(userProgress.userName, `%${q}%`), limit: 10, columns:{ userId:true, userName:true, points:true } });
  } catch { /* DB unavailable in some envs — shell still renders for admins */ }
  return (<div>
    <section aria-label="Admin analytics" className="mx-auto max-w-4xl space-y-3 p-4">
      <h1 className="text-2xl font-bold">Admin dashboard</h1>
      <p>Users: {stats.users} · Active today: {stats.dau} · Captured revenue: ₹{(stats.revenuePaise/100).toFixed(2)} · Pending mistake reports: {stats.reports}</p>
      <form method="get" role="search"><label className="sr-only" htmlFor="admin-q">Search users</label><input id="admin-q" name="q" placeholder="Search users by name…" className="rounded-xl border-2 px-3 py-2" /><button className="ml-2 rounded-xl border-2 px-3 py-2 font-bold" type="submit">Search</button></form>
      {found.length>0 && <ul>{found.map(u=>(<li key={u.userId}>{u.userName} — {u.points} XP ({u.userId})</li>))}</ul>}
      <h2 className="text-lg font-bold">Content review queue</h2>
      {reports.length===0 ? <p>No pending reports. (Low-resource Beta courses: see docs/CONTENT_REVIEW.md.)</p> : <ul className="space-y-1">{reports.map(r=>(<li key={r.id}>#{r.id} challenge {r.challengeId ?? "-"}: {r.message}</li>))}</ul>}
      <p className="text-sm text-muted-foreground">Course builder below (react-admin): ordering is via the Order fields — set unit/lesson/challenge order values to reorder.</p>
    </section>
    <App />
  </div>);
};
export default AdminPage;
