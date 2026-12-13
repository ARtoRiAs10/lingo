import { ExitModal } from "@/components/modals/exit-modal";
import { HeartsModal } from "@/components/modals/hearts-modal";
import { PracticeModal } from "@/components/modals/practice-modal";
import { Toaster } from "@/components/ui/sonner";
import { AnalyticsInit } from "@/components/analytics-init";
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Noto_Sans, Sora } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { MotionProvider } from "@/lib/motion/components";
import { cookies } from "next/headers";
import { resolveLocale } from "@/lib/i18n";
import "./globals.css";

const notoSans = Noto_Sans({ subsets: ["latin"], variable: "--font-noto-sans", display: "swap" });
const displayFont = Sora({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: { default: "Lingo — Learn languages", template: "%s · Lingo" },
  description:
    "Interactive platform for language learning with lessons, quizzes, and progress tracking.",
  keywords: ["language learning", "spanish", "hindi", "japanese", "duolingo alternative"],
  openGraph: {
    title: "Lingo",
    description: "Learn languages with bite-size lessons.",
    images: ["/mascot.svg"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Lingo",
    description: "Learn languages with bite-size lessons.",
  },
  // /favicon.ico itself is served by the app/favicon.ico file convention
  // (Next auto-emits its <link>); declaring it again here only duplicated tags.
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = resolveLocale(cookies().get("NEXT_LOCALE")?.value, null);
  const dir = (locale as string) === "ur" ? "rtl" : "ltr";
  return (
    <ClerkProvider>
      <html lang={locale} dir={dir} suppressHydrationWarning>
        <body className={`${notoSans.variable} ${displayFont.variable} font-sans antialiased`}>
          <ThemeProvider>
            <MotionProvider>
              <Toaster richColors closeButton />
              <AnalyticsInit />
              <ExitModal />
              <HeartsModal />
              <PracticeModal />
              {children}
            </MotionProvider>
          </ThemeProvider>
          <script
            dangerouslySetInnerHTML={{
              __html:
                "if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}",
            }}
          />
        </body>
      </html>
    </ClerkProvider>
  );
}
