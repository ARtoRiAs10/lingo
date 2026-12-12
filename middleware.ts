import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
const isPublicRoute = createRouteMatcher([
  "/",
  "/privacy",
  "/design-system",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/sso-callback(.*)",
  "/terms",
  "/refund-policy",
  "/manifest.webmanifest",
  "/api/health",
  "/api/razorpay/webhook",
  "/api/cron/(.*)",
  "/sitemap.xml",
  "/robots.txt",
  "/share/(.*)",
]);
export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    const signIn = new URL("/sign-in", req.url);
    signIn.searchParams.set("redirect_url", `${req.nextUrl.pathname}${req.nextUrl.search}`);
    await auth.protect({ unauthenticatedUrl: signIn.toString() });
  }
  // Locale cookie for next-intl (custom locale resolution in lib/i18n.ts)
  const res = NextResponse.next();
  return res;
});
export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
