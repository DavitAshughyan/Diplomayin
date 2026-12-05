import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { AuthProvider } from "@/lib/auth-context";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Learn English with AI — Interactive Tracks from A0 to B2",
    template: "%s | Learn English with AI",
  },
  description:
    "Master English from A0 to B2 across Grammar, Vocabulary, Listening, Reading, Writing, Speaking, Songs, and comprehensive Exams with AI-powered guidance.",
  keywords: [
    "learn English",
    "English grammar",
    "English vocabulary",
    "English listening",
    "English reading",
    "English writing",
    "English speaking",
    "learn English through songs",
    "CEFR A0 B2",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Learn English with AI",
    title: "Learn English with AI — Interactive Tracks from A0 to B2",
    description:
      "Structured English learning across 6 core tracks, Songs, and Tests & Exams with personalized AI assistance.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Learn English with AI — Interactive Tracks from A0 to B2",
    description:
      "Structured English learning across 6 core tracks, Songs, and Tests & Exams.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
        <AuthProvider>
          <SiteHeader />
          <div className="flex flex-1 flex-col">{children}</div>
        </AuthProvider>
      </body>
    </html>
  );
}
