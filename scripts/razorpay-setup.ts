/** Create Razorpay Plans defined in config/plans.ts. Run once per env:
 *  npx tsx scripts/razorpay-setup.ts  → prints plan_ids to put in .env.
 *  Requires RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET (test keys first). */
import "dotenv/config";
import Razorpay from "razorpay";
import { PLANS } from "../config/plans";
async function main() {
  const key_id = process.env.RAZORPAY_KEY_ID; const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) { console.error("Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET first. See docs/PAYMENTS.md."); process.exit(1); }
  const rzp = new Razorpay({ key_id, key_secret });
  for (const plan of Object.values(PLANS)) {
    const created = await rzp.plans.create({
      period: plan.period, interval: plan.interval,
      item: { name: plan.name, amount: plan.amountPaise, currency: plan.currency, description: plan.description },
      notes: { planKey: plan.key },
    });
    console.log(`${plan.planIdEnv}=${created.id}  # ${plan.name} ${plan.amountPaise} paise`);
  }
}
main().catch((e)=>{ console.error(e instanceof Error? e.message : "razorpay-setup failed"); process.exit(1); });
