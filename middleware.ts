import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
const isPublicRoute = createRouteMatcher([
  "/", "/privacy", "/design-system", "/terms", "/refund-policy", "/manifest.webmanifest",
  "/api/razorpay/webhook", "/api/cron/(.*)", "/sitemap.xml", "/robots.txt", "/share/(.*)",
]);
export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) { await auth.protect(); }
  // Locale cookie for next-intl (custom locale resolution in lib/i18n.ts)
  const res = NextResponse.next();
  return res;
});
export const config = { matcher: ['/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)', '/(api|trpc)(.*)'] };
