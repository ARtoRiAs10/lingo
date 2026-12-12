import { ExitModal } from "@/components/modals/exit-modal";
import { HeartsModal } from "@/components/modals/hearts-modal";
import { PracticeModal } from "@/components/modals/practice-modal";
import { Toaster } from "@/components/ui/sonner";
import { AnalyticsInit } from "@/components/analytics-init";
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Noto_Sans } from "next/font/google";
import { cookies } from "next/headers";
import { resolveLocale } from "@/lib/i18n";
import "./globals.css";

const notoSans = Noto_Sans({ subsets: ["latin"], variable: "--font-noto-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: { default: "Lingo — Learn languages", template: "%s · Lingo" },
  description: "Interactive platform for language learning with lessons, quizzes, and progress tracking.",
  keywords: ["language learning","spanish","hindi","japanese","duolingo alternative"],
  openGraph: { title: "Lingo", description: "Learn languages with bite-size lessons.", images: ["/mascot.svg"], type: "website" },
  twitter: { card: "summary_large_image", title: "Lingo", description: "Learn languages with bite-size lessons." },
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
    <html lang={locale} dir={dir}>
      <body className={`${notoSans.variable} antialiased`}>
        <Toaster theme="light" richColors closeButton/>
        <AnalyticsInit />
        <ExitModal />
        <HeartsModal />
        <PracticeModal />
        {children}
        <script dangerouslySetInnerHTML={{ __html: "if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}" }} />
      </body>
    </html>
    </ClerkProvider>
  );
}
